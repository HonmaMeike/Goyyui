// A single device preference spans station, expedition and both combat menus.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { browser, p, dir, errors, touch, ui, select, state, wait } = await play({ actionTimeout: 60000 })
const key = 'goyyui.rail.graphics'
const url = 'http://127.0.0.1/?inspect'
const tag = touch ? 'touch' : 'mouse'
const row = p.locator('.rigGraphics:visible')
const saved = () => p.evaluate((k) => localStorage.getItem(k), key)
const capture = async (label) => {
  await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await p.screenshot({
    path: dir + '/graphics-' + tag + '-' + label + '.jpg',
    quality: 95,
    animations: 'disabled',
    timeout: 60000,
  })
}

async function verify(id) {
  const buttons = row.locator('button')
  assert.deepEqual(await buttons.allTextContents().then((a) => a.map((s) => s.trim())), [
    '流畅',
    '高清',
    '极致',
    '电影',
  ])
  assert.equal(await row.locator('[aria-pressed=true]').getAttribute('data-id'), id)
  assert(
    (await row.getByRole('status').innerText()).includes(
      await row.locator('[aria-pressed=true]').getAttribute('title'),
    ),
  )
  await row.evaluate((el) => {
    el.scrollIntoView({ block: 'center', behavior: 'instant' })
    if (el.scrollWidth > el.clientWidth + 1) throw Error('quality row overflow')
    for (const b of el.querySelectorAll('button')) {
      const r = b.getBoundingClientRect()
      if (
        Math.min(r.height, r.width) < 44 ||
        b.clientWidth + 1 < b.scrollWidth ||
        b.clientHeight + 1 < b.scrollHeight
      )
        throw Error('clipped ' + b.dataset.id)
      if (!b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)))
        throw Error('covered ' + b.dataset.id)
    }
  })
}

async function change(id, expected = id) {
  const b = row.locator('[data-id="' + id + '"]')
  if (touch) await b.tap()
  else {
    await b.focus()
    await p.keyboard.press('Enter')
    assert(await b.evaluate((el) => el === document.activeElement))
  }
  await verify(id)
  assert.equal(await saved(), expected)
}

const station = async () => {
  await wait('s.depot?.failed || s.depot?.view?.draws > 0', 90000)
  await ui('settings')
}
try {
  // Freeze idle income while verifying that the profile stays untouched.
  await p.clock.setFixedTime(new Date(Date.UTC(2026, 11, 15, 12)))
  await p.goto(url, { timeout: 90000 })
  await station()
  await verify('sharp')
  assert.equal(await saved(), null)
  await p.evaluate((k) => localStorage.setItem(k, 'auto'), key)
  await p.reload({ timeout: 90000 })
  await station()
  await verify('sharp')
  for (const [theme, id] of [
    ['sunset', 'lite'],
    ['orchid', 'ultra'],
    ['carbon', 'cinema'],
  ]) {
    await select('[data-f=livery][data-id=' + theme + ']')
    await change(id)
    await capture('station-' + theme)
  }
  const start = p.viewportSize()
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [740, 410],
  ]) {
    await p.setViewportSize({ width, height })
    await verify('cinema')
  }
  await p.setViewportSize(start)
  await p.reload({ timeout: 90000 })
  await station()
  await verify('cinema')
  await ui('console-close')
  await ui('fleet')
  await wait('s.fleet', 90000)
  if ((await state()).dialog === 'idle') await select('#fModal [data-f=close]')
  await select('.fTopTools [data-f=settings]')
  await verify('cinema')
  const before = (await state()).profile
  for (const id of ['lite', 'sharp', 'ultra', 'cinema']) {
    await change(id)
    // The settings dialog covers a cached frame. Verify the underlying
    // battle viewport actually repaints before unpausing, on both inputs.
    await wait('s.graphics?.finish === ' + JSON.stringify(id) + ' && s.graphics.draws > 0', 60000)
    const { graphics, paused } = await state()
    assert.equal(graphics.detail, id)
    assert(paused)
    assert.equal(graphics.mirror, false, 'Station reflections must be released when leaving the yard')
    const high = id === 'ultra' || id === 'cinema'
    if (!high) assert.equal(graphics.hdr, false)
    assert.equal(graphics.surface, id === 'lite' ? 'enamel' : graphics.hdr ? 'pbr' : 'polished')
    assert(graphics.tris > 0 && graphics.scale > 0)
    console.log('PASS paused battle frame', tag, id, graphics.surface, 'HDR', graphics.hdr)
  }
  assert.deepEqual((await state()).profile, before)
  await capture('train')
  // A full device can still read stale values. Preserve the live choice until reload.
  await p.evaluate((k) => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === k) throw new DOMException('Full', 'QuotaExceededError')
      set.call(this, name, value)
    }
  }, key)
  await change('ultra', 'cinema')
  await select('#fModal [data-f=home]')
  await station()
  await verify('ultra')
  assert.match(await row.getByRole('status').innerText(), /仅本次/)
  await capture('temporary')
  await p.reload({ timeout: 90000 })
  await station()
  await verify('cinema')
  assert.deepEqual(errors, [])
  console.log('PASS', tag, 'graphics settings, migration, reload, blocked writes, focus and themes')
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser.close()
}
