import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { passengers } from '../src/fleetCast.js'
import { archiveFleet } from './journey-fixture.mjs'
import { newFleet } from '../src/fleetState.js'

const { browser, p, ui, key, select, state, wait, touch, errors, dir } = await play({ actionTimeout: 60000 })
const mode = touch ? 'touch' : 'mouse'
const snap = (label) =>
  p.screenshot({ path: dir + '/exhibit-' + mode + '-' + label + '.jpg', quality: 96, timeout: 60000 })
const choose = (name, id) =>
  select('#fModal [data-f="cm' + name + '"]' + (id == null ? '' : '[data-id="' + id + '"]'))
try {
  const profile = newFleet()
  profile.copies.fill(1)
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript((raw) => {
    localStorage.setItem('goyyui.rail.fleet.progress', raw)
    localStorage.setItem('goyyui.rail.graphics', 'sharp')
  }, archiveFleet(profile))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  await ui('homeCar')
  await wait('s.tab==="cabin"', 40000)
  await select('[data-f="cmBook"][data-id="0"]')
  await wait('s.portrait?.id===0', 40000)
  const before = await state()
  await snap('journal')
  await choose('Exhibit')
  await wait('s.portrait?.exhibit')
  const canvas = p.locator('.cmExhibit .cmActor.painted canvas')
  const footprint = await canvas.elementHandle()
  await snap('wide')
  const screen = await canvas.boundingBox()
  const cx = screen.x + 0.5 * screen.width,
    cy = screen.y + 0.5 * screen.height
  const x = Math.min(screen.width * 0.247, screen.height * 0.287)
  if (touch) {
    const session = await p.context().newCDPSession(p)
    const send = (type, ...dx) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: dx.map((d, id) => ({ x: cx + d, y: cy, id })),
      })
    await send('touchStart', 0)
    await send('touchMove', x)
    await send('touchEnd')
    await send('touchStart', -24, 24)
    await send('touchMove', -51, 51)
    await send('touchEnd')
  } else {
    await p.mouse.move(cx, cy)
    await p.mouse.down()
    await p.mouse.move(cx + x, cy, { steps: 3 })
    await p.mouse.up()
    await key('Equal')
  }
  await wait('Math.abs(s.portrait.angle)>.5&&s.portrait.zoom>1')
  assert.equal(await p.locator('.cmChat').textContent(), '', 'drag also greeted')
  await snap('turn')
  await choose('Turn', 'reset')
  await wait('!s.portrait.angle&&s.portrait.zoom===1')
  await choose('Greet')
  assert.equal(await p.locator('.cmChat').textContent(), passengers[0].quote)
  await choose('Turn', 'compare')
  assert(await p.locator('.cmExhibit.paired .cmReference').isVisible())
  await choose('Step', 1)
  assert.equal((await state()).portrait.id, 1)
  assert.equal(await p.locator('.cmReference').getAttribute('aria-label'), '程野的原立绘')
  assert.equal(await p.locator('.cmCompare').getAttribute('aria-pressed'), 'true')
  await snap('paired')
  if (touch) await choose('Turn', 'compare')
  else await key('KeyC')
  assert(!(await p.locator('.cmReference').isVisible()))
  assert(await footprint.evaluate((el) => el.isConnected))
  await choose('Turn', 'in')
  await choose('Turn', 'in')
  await snap('close')
  const capture = p.waitForEvent('download', { timeout: 40000 })
  await choose('Snapshot')
  const item = await capture
  assert.match(item.suggestedFilename(), /^末日列车-程野-\d+\.png$/)
  const file = dir + '/figure-' + mode + '.png'
  await item.saveAs(file)
  const data = await readFile(file)
  assert.equal(data.toString('ascii', 1, 4), 'PNG')
  const alpha = await p.evaluate(async (data) => {
    const image = new Image()
    image.src = 'data:image/png;base64,' + data
    await image.decode()
    const c = document.createElement('canvas')
    c.width = c.height = 64
    const dc = c.getContext('2d')
    dc.drawImage(image, 0, 0, 64, 64)
    const pixels = dc.getImageData(0, 0, 64, 64).data
    return pixels.filter((v, i) => i % 4 === 3 && v > 64).length
  }, data.toString('base64'))
  assert.ok(alpha > 140 && alpha < 3650, 'missing figure or opaque output')
  await choose('Turn', 'reset')
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForFunction(() => document.querySelector('.cmExhibit')?.clientWidth > 240)
    const blocked = await p.locator('.cmExhibit .cmBtn').evaluateAll((buttons) =>
      buttons
        .filter((b) => {
          const { x, y, width: w, height: h } = b.getBoundingClientRect()
          return (
            w < 43 ||
            h < 43 ||
            b.scrollWidth > b.clientWidth + 1 ||
            !b.contains(document.elementFromPoint(x + w * 0.5, y + h * 0.5))
          )
        })
        .map((b) => b.dataset.f + '-' + b.dataset.id),
    )
    assert.deepEqual(blocked, [], width + 'x' + height)
    await snap(width)
    await choose('Turn', 'compare')
    const ref = await p.locator('.cmReference').boundingBox()
    const actor = await canvas.boundingBox()
    assert(ref.width > 52 && ref.x + ref.width < actor.x + 1, '3D canvas spans artwork at ' + width)
    await snap(width + '-paired')
    await choose('Turn', 'compare')
  }
  await select('.fDialogTop [data-f=back]')
  const after = await state()
  assert.equal(after.portrait.exhibit, false)
  assert.equal(after.portrait.id, 0)
  assert.equal(after.time, before.time)
  assert.deepEqual(after.profile.home, before.profile.home)
  assert.deepEqual(after.profile.cars, before.profile.cars)
  assert.deepEqual(errors, [])
  console.log('PASS', mode, '3D exhibit, gestures, greeting, resize, transparent PNG, return to journal')
} catch (e) {
  await snap('fail').catch(() => {})
  console.log(errors)
  throw e
} finally {
  await browser.close()
}
