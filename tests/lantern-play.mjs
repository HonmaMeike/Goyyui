// Exercise the shipped, disconnected WebGL client. The time override only
// stabilises the save's date. All draws and gifts go through game controls.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
const { browser, p, state, ui, wait, select, touch, errors, dir } = await play({ actionTimeout: 40000 })
const cmd = (name, id) =>
  select('[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const shot = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({
    path: dir + '/lantern-' + name + (touch ? '-phone' : '') + '.jpg',
    animations: 'disabled',
    quality: 94,
    timeout: 60000,
  })
  console.log(name)
}
const visible = async (selector) => {
  const target = p.locator(selector).first()
  await target.waitFor({ state: 'visible', timeout: 50000 })
  assert(await target.evaluate((e) => e.clientWidth >= e.scrollWidth - 1), selector + ' horizontal overflow')
}
const close = () => select('#fModal .fDialogTop [data-f="close"]')
const finishReveal = () => p.locator('#arShow').waitFor({ state: 'detached', timeout: 30000 })
try {
  await p.clock.setFixedTime(new Date('2026-12-27T08:00:00Z'))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  await ui('supply')
  await cmd('gearTab', 'crew')
  await visible('.rrRecruit')
  await shot('radio')
  const original = p.viewportSize()
  if (touch) {
    for (const [width, height] of [
      [320, 568],
      [380, 460],
      [460, 320],
      [844, 390],
      [568, 320],
      [768, 1024],
    ]) {
      await p.setViewportSize({ width, height })
      await shot('radio-' + width)
      for (const el of ['.rrRecruit', '.rrCounter', '.rrDrawButtons', '.rrTools', '.fWishlist'])
        await visible(el)
    }
    await p.setViewportSize(original)
  }
  await cmd('wishlist')
  await wait('s.dialog==="wishlist"')
  await cmd('wish', 79)
  await wait('!s.dialog')
  await shot('wish')
  assert.equal((await state()).profile.engineering.wish, 79)
  assert((await p.locator('.fWishlist .fArt').boundingBox()).width <= 48)
  const before = (await state()).profile
  await cmd('recruit', 10)
  await wait('s.dialog==="results"')
  await finishReveal()
  await shot('tickets')
  await cmd('reveal', 0)
  await finishReveal()
  await cmd('revealAll')
  await finishReveal()
  await shot('welcome')
  await close()
  const after = (await state()).profile
  assert.equal(after.tickets, before.tickets - 10)
  assert.equal(after.draws, before.draws + 10)
  await cmd('tab', 'crew')
  await shot('roster')
  await cmd('cmIndex')
  await shot('album')
  await cmd('cmBook', 0)
  await visible('.cmSpread')
  await shot('lounge')
  await cmd('cmTab', 1)
  await visible('.cmMilestone')
  await shot('growth')
  await cmd('cmTab', 2)
  await shot('support')
  await cmd('cmStep', 1)
  assert(validFleet((await state()).profile))
  assert.deepEqual(errors, [])
  console.log('PASS recruitment, pity UI, ten tickets, album, companion, growth and support')
} catch (error) {
  await shot('error').catch(() => {})
  throw error
} finally {
  await browser.close()
}
