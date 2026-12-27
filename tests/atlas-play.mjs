import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { stations, tracks, expressRoutes, expressNames, pathsBetween } from '../src/railNetwork.js'
import { tripDistance } from '../src/meridianUI.js'
const { browser, p, ui, wait, dir, select, state, touch, errors } = await play({ actionTimeout: 30000 })
const cmd = (name, id) =>
  select('#fModal [data-f="net' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const shot = (id) => p.screenshot({ path: dir + '/' + id + '.jpg', quality: 94, animations: 'disabled' })
const button = (id, i) => select('[data-ra="' + id + '"]' + (i === undefined ? '' : '[data-id="' + i + '"]'))
const stage = p.locator('.raStage'),
  sheet = p.locator('.raCanvas')
const scale = () => sheet.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a)
const sizes = touch
  ? [
      [390, 844],
      [320, 568],
      [568, 320],
      [844, 390],
      [412, 914],
    ]
  : [
      [1280, 760],
      [1024, 768],
      [1920, 1080],
    ]
try {
  await p.goto('http://127.0.0.1/?inspect')
  await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] })
  await ui('network')
  await cmd('Atlas')
  await wait('s.dialog==="netAtlas"')
  const n = (await state()).profile.network
  assert.equal(await p.locator('.raPin').count(), stations.length)
  assert.equal(await p.locator('.raRails g').count(), tracks.length + expressRoutes.length)
  assert.equal(await p.locator('.raRails .closed').count(), 11 + expressRoutes.length)
  assert.equal(await p.locator('.raRails .expressRail.closed').count(), expressRoutes.length)
  assert.deepEqual(await p.locator('.raCanvas .expressSign b').allTextContents(), expressNames)
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(125)
    await button('train')
    await shot('global-' + width)
    const hidden = await p.evaluate(() =>
      [...document.querySelectorAll('.raTools button,.raJump button,.raReadout button,.raPin.here')]
        .filter((b) => {
          const r = b.getBoundingClientRect()
          return (
            r.x < -0.5 ||
            r.y < -0.5 ||
            r.right > innerWidth + 0.5 ||
            r.bottom > innerHeight + 0.5 ||
            !b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
          )
        })
        .map((b) => b.outerHTML.slice(0, 80)),
    )
    assert.deepEqual(hidden, [], JSON.stringify(hidden))
  }
  await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] })
  await p.waitForTimeout(160)
  const r = await stage.boundingBox(),
    x = r.x + r.width / 2,
    y = r.y + r.height / 2
  await button('plus')
  assert((await scale()) > 1.15)
  await button('minus')
  assert(Math.abs((await scale()) - 1) < 0.01)
  const pos = await sheet.boundingBox()
  if (touch) {
    const dev = await p.context().newCDPSession(p)
    const input = (type, ...touchPoints) => dev.send('Input.dispatchTouchEvent', { type, touchPoints })
    const points = (d) => [
      { x: x - d, y, id: 1 },
      { x: x + d, y, id: 2 },
    ]
    await input('touchStart', ...points(40))
    await input('touchMove', ...points(80))
    await input('touchEnd')
    await p.waitForTimeout(150)
    assert((await scale()) > 1.6)
    await button('train')
    await input('touchStart', { x, y, id: 1 })
    await input('touchMove', { x: x + 78, y: y - 20, id: 1 })
    await input('touchEnd')
  } else {
    await p.mouse.move(x, y)
    await p.mouse.wheel(0, -190)
    await p.waitForTimeout(180)
    assert((await scale()) > 1.2)
    await button('train')
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x + 78, y - 20, { steps: 5 })
    await p.mouse.up()
  }
  await p.waitForTimeout(120)
  assert((await sheet.boundingBox()).x > pos.x + 49, 'drag displaced world')
  assert.match(await p.locator('.raReadout b').innerText(), /所在站/)
  // Iterate using real DOM button activation to inspect even off-screen stops.
  // Pin 23 below is selected with a positioned mouse/touch, not DOM activation.
  const values = await p.evaluate(() =>
    [...document.querySelectorAll('.raPin')].map((b) => {
      b.click()
      return [
        document.querySelector('.raReadout').innerText,
        document.querySelectorAll('.raRails .lit').length,
      ]
    }),
  )
  for (const [id, a] of stations.entries()) {
    const [text, lines] = values[id]
    assert(text.includes(a.name), a.name)
    const path = pathsBetween(n.lines, n.at, id)[0] ?? [n.at]
    assert.equal(lines, path.length - 1)
    if (id) assert(text.includes(tripDistance(n, path) + ' km'))
  }
  await button('jump', 2)
  if (touch) await button('minus')
  const pin = p.locator('.raPin[data-id="23"]')
  const a = await pin.boundingBox(),
    v = await stage.boundingBox()
  if (a.x + a.width > v.x + v.width - 14) {
    const off = Math.ceil(a.x + a.width - v.x - v.width + 46)
    await p.mouse.move(x + 60, y)
    await p.mouse.down()
    await p.mouse.move(x + 60 - off, y, { steps: 4 })
    await p.mouse.up()
  }
  await button('pin', 23)
  assert.match(await p.locator('.raReadout small').innerText(), /9 段 · 684 km/)
  await shot('global-north')
  await cmd('Plot')
  await wait('s.dialog==="netMap"')
  assert.match(await p.locator('.nwNames').innerText(), /极光星台/)
  assert.deepEqual((await state()).profile.network, n)
  await cmd('Edit')
  await cmd('World')
  await cmd('Atlas')
  await button('jump', 1)
  assert.match(await p.locator('.raReadout').innerText(), /手动编排/)
  await cmd('Plot')
  await wait('s.dialog==="netWorld"')
  await cmd('Land', 0)
  await cmd('Realm', 0)
  assert.equal(await p.locator('.nwSegments button').count(), 0)
  assert.deepEqual((await state()).profile.network, n)
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline interactive atlas at',
    sizes.length,
    'viewport sizes, zoom, drag, 40 stops, 52 regular and 5 express rails, draft, 684km.',
    touch,
  )
} catch (e) {
  console.log('Page errors', errors.slice(0, 1))
  await shot('error')
  throw e
} finally {
  await browser.close()
}
