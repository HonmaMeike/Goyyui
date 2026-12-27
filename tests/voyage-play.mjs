// First departure on the shipped offline page. Advance the browser clock,
// never the simulation or its save. All actions are real pointer events.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { stations } from '../src/railNetwork.js'
import { realms } from '../src/meridian.js'

const { p, browser, state, touch, dir, errors } = await play()
const start = Date.UTC(2026, 11, 21, 12)
const shot = (name) => p.screenshot({ path: dir + '/voyage-' + name + '.jpg', quality: 96, timeout: 60000 })
const ride = (id) => '#lineRadio [data-f="ride"][data-id="' + id + '"]'
const radio = p.locator('#lineRadio')
const saved = () => p.evaluate(() => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data)
const advance = async (goal, frames = 220, ms = 121) => {
  let s
  for (let i = 0; i < frames; i++) {
    await p.clock.fastForward(ms)
    s = await state()
    assert.deepEqual(errors, [])
    if (goal(s)) return s
    if (s.result || s.warning || s.storage) break
  }
  assert.fail(
    String(goal) +
      ' at ' +
      JSON.stringify({ time: s.time, dialog: s.dialog, warning: s.warning, result: s.result }),
  )
}
const press = async (sel) => {
  const el = p.locator(sel + ':visible').first()
  const [ok, x, y] = await el.evaluate(
    (e) => {
      const r = e.getBoundingClientRect()
      const x = r.x + r.width / 2,
        y = r.y + r.height / 2
      return [!e.disabled && e.contains(document.elementFromPoint(x, y)), x, y]
    },
    undefined,
    { timeout: 9000 },
  )
  assert(ok, sel + ' blocked at ' + [x, y])
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
}
try {
  await p.clock.install({ time: new Date(start - 10000) })
  await p.clock.pauseAt(new Date(start))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  await advance((s) => s.depot?.view?.draws > 0, 80)
  await press('[data-ui="fleet"]')
  const early = await advance((s) => s.fleet && s.time >= 1.3)
  assert.equal(early.profile.network.legs, 0)
  assert.equal(early.leg.to, 1)
  assert.equal(early.stage, 1)
  assert.match(await p.locator('#fCount').innerText(), /\/75$/)
  assert.match(await p.locator('#fClock').innerText(), /\/66 km$/)
  assert(early.graphics.tris > 12000)
  await shot('early')
  console.log('first train', early.time, early.leg)
  await advance((s) => s.time >= 14.5)
  assert((await radio.innerText()).includes(realms[0].call))
  const before = await advance((s) => s.time >= 19.5)
  assert.match(await radio.innerText(), /沿途支援/)
  for (const [id, text] of [
    ['charge', '超载'],
    ['cover', '抢修'],
  ]) {
    const option = p.locator(ride(id))
    assert.equal(await option.innerText(), text)
    assert(await option.isEnabled())
  }
  await shot('relay')
  await press(ride(touch ? 'cover' : 'charge'))
  const boosted = await state()
  if (touch) {
    assert(before.hp < before.kit.hp)
    assert.equal(boosted.hp, Math.min(before.kit.hp, before.hp + before.kit.hp * 0.22))
    assert.equal(boosted.shield, Math.max(before.shield, before.kit.hp * 0.18))
    assert.match(await radio.innerText(), /抢修[\s\S]*22%[\s\S]*18%/)
  } else {
    assert(before.cool.pulse > 0)
    assert.equal(boosted.cool.pulse, 0)
    assert.match(await radio.innerText(), /超载[\s\S]*18 秒[\s\S]*25%/)
  }
  console.log('support', await radio.innerText(), boosted.time)
  await advance((s) => s.time >= 31.65)
  assert.match(await radio.innerText(), /6 秒内击破 3 个金标目标/)
  const seek = p.locator(ride('seek'))
  assert(await seek.isDisabled())
  assert.match(await seek.innerText(), /0\/3/)
  // The first three couriers enter at 33.6, 33.7 and 33.8 seconds. The
  // automatic cannon can already have erased this group before 34.5.
  const hunt = 33.6
  const runners = await advance((s) => s.time >= hunt + 0.24, 60, 63)
  const countdown = await radio
    .locator('.lr-deadline')
    .evaluate((el) => parseFloat(el.style.transform.slice(7)))
  assert(Math.abs(countdown - (hunt + 6 - runners.time) / 6) < 0.002)
  const markers = p.locator('.fEnemy.courier:visible')
  await shot('runners')
  assert.equal(await markers.count(), 3)
  for (const marker of await markers.all()) {
    assert.match(await marker.innerText(), /邮袋/)
    // An enemy can already be targetable a few pixels beyond a portrait
    // camera. Its label still needs to be entirely on the screen.
    const box = await marker.locator('em').boundingBox()
    const viewport = p.viewportSize()
    assert(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= viewport.width &&
        box.y + box.height <= viewport.height,
      'clipped courier ' + JSON.stringify(box),
    )
    const [red, green, blue] = await marker.evaluate((el) =>
      getComputedStyle(el.firstElementChild).backgroundColor.match(/\d+/g).map(Number),
    )
    assert(red >= 220 && green >= 165 && blue < 150 && red > green, 'expected a gold health bar')
  }
  assert(await seek.isEnabled())
  await press(ride('seek'))
  const focused = await state()
  assert(focused.focus > 0 && focused.targets.some((e) => e.id === focused.focus))
  console.log('three gold mail targets', runners.time, 'focus', focused.focus)
  let delivered = false
  for (let i = 0; i < 78; i++) {
    await p.clock.fastForward(80)
    const s = await state()
    if ((await radio.innerText()).includes('夺回邮袋 · 到站加奖')) {
      assert(s.time < hunt + 6)
      assert.match(await radio.innerText(), /25%/)
      delivered = true
      console.log('mail secured', s.time)
      break
    }
    if (s.focus === -1 && (await seek.isVisible()) && (await seek.isEnabled())) await press(ride('seek'))
  }
  assert(delivered, 'mail deadline expired')
  const win = await advance((s) => s.result?.win)
  // Let the arrival ribbon settle before taking the screenshot and
  // verifying that its controls are reachable, even on slow WebGL.
  for (let frame = 0; frame < 5; frame++) await p.clock.fastForward(110)
  assert.equal(await p.locator('#fCount').innerText(), '75/75')
  assert.equal(await p.locator('#fProgress').evaluate((el) => el.style.transform), 'scaleX(1)')
  await shot('arrival')
  const { row, mail } = win.result.arrival
  assert(row.first && mail)
  assert.equal(row.to, 1)
  assert.equal(row.bonus, Math.floor(win.result.reward.coins * (0.68 + 0.25)))
  assert.equal(win.profile.network.legs, 1)
  assert.equal(win.profile.network.at, 1)
  assert.match(await p.locator('#fResult').innerText(), /夺邮 \+25%/)
  const bank = await saved()
  assert(validFleet(bank))
  assert.deepEqual(bank.network, win.profile.network)
  console.log('first arrival banked', win.time, row)
  await press('#fResult .mdRead[data-f="netBook"][data-id="1"]')
  await p.clock.fastForward(210)
  await shot('letter')
  const book = await state()
  assert.equal(book.dialog, 'netBook')
  const selected = p.locator('.mdJournal [data-f="netPage"][aria-pressed="true"]')
  assert.equal(await selected.getAttribute('data-id'), '1')
  const letter = p.locator('.mdJournal .nwLetter')
  assert((await letter.innerText()).includes(stations[1].name))
  assert.equal(await letter.locator('p').innerText(), stations[1].letter)
  assert.deepEqual(book.profile.network, bank.network)
  await p.reload({ timeout: 95000 })
  const home = await advance((s) => s.depot?.view?.draws > 0, 80)
  assert.equal(home.depot.coins, bank.coins)
  assert.equal(await p.locator('.st-name span').textContent(), stations[1].name)
  const loaded = await saved()
  assert(validFleet(loaded))
  assert.deepEqual(loaded.network, bank.network)
  assert.equal(loaded.coins, bank.coins)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    touch ? 'touch' : 'desktop',
    'first journey, support, gold targets, recovered mail, letter and reload',
  )
} catch (error) {
  console.log(errors, await radio.innerText({ timeout: 1000 }).catch(() => ''))
  await shot('failed').catch(() => {})
  throw error
} finally {
  await browser.close()
}
