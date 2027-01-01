// Late-game rematch using a migrated train and the actual offline page.
// Pause the browser clock so even slow software rendering can capture
// the half-health transformation and each of the two interrupt windows.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { resizeGame, stormSizes, turnDuringWarning } from './storm-sizes.mjs'
import { rematch } from './abyss-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
import { giants } from '../src/cataclysm/catalog.js'

const id = Number(process.env.GIANT_ID ?? 5)
const depth = Number(process.env.ABYSS_LEVEL ?? 1)
assert(Number.isSafeInteger(depth) && depth > 0)
const profile = rematch(id, depth - 1)
const { p, dir, browser, touch, state, errors } = await play({ actionTimeout: 45000 })
const mode = touch ? 'touch' : 'pc'
const shot = (label) =>
  p.screenshot({
    path: dir + '/deep-' + giants[id].id + '-' + mode + '-' + label + '.jpg',
    quality: 94,
    timeout: 59000,
  })
const advance = async (fn, n = 430, ms = 114) => {
  let s
  for (let i = 0; i < n; i++) {
    await p.clock.fastForward(ms)
    s = await state()
    if (fn(s)) return s
    if (s.result && !s.result.win) break
    if (errors.length) throw Error(errors.join('\n'))
  }
  assert.fail(
    'failed to reach ' +
      String(fn) +
      ' at ' +
      JSON.stringify({ time: s.time, dialog: s.dialog, ride: s.ride, siege: s.siege, result: s.result }),
  )
}
const press = async (selector) => {
  const el = p.locator(selector + ':visible').first()
  await el.evaluate((e) => e.scrollIntoView({ block: 'nearest', behavior: 'instant' }))
  const pt = await el.evaluate((e) => {
    const r = e.getBoundingClientRect()
    const x = r.x + r.width / 2,
      y = r.y + r.height / 2
    return [e.contains(document.elementFromPoint(x, y)), x, y, e.disabled]
  })
  assert(pt[0] && !pt[3], selector + JSON.stringify(pt))
  if (touch) await p.touchscreen.tap(pt[1], pt[2])
  else await p.mouse.click(pt[1], pt[2])
  await p.clock.fastForward(44)
}
// On the 40th stop the escorts can now overrun this unmodified legacy
// formation between seals. Use the two open damage windows. Keep the main
// cannon loaded for the second lock, even if another target is in range.
async function fireAwakening(snapshot) {
  if (snapshot.siege.locked || snapshot.drive.charge < 100 || snapshot.drive.cast) return
  if (touch) await press('[data-id=awaken]')
  else await p.keyboard.press('s')
  await advance((s) => s.drive.ultimates === snapshot.drive.ultimates + 1, 8, 42)
}
try {
  const start = profile.lastAt
  await p.clock.install({ time: new Date(start - 18000) })
  await p.clock.pauseAt(new Date(start))
  await p.addInitScript((raw) => {
    const key = 'goyyui.rail.fleet.progress'
    if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
  }, archiveFleet(profile))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await p.evaluate(() => document.fonts.ready)
  const home = await advance((s) => s.depot?.view?.draws > 0, 80)
  assert.equal(home.depot.tempest.quarry, id)
  await press('[data-ui="st-storm"]')
  await press('[data-ui="st-step2"]')
  await press('[data-ui="st-step4"]')
  if (depth > 3) {
    const next = giants[id].skills[(depth - 3) % 3]
    const clue = await p.locator('.ct-hero p').innerText()
    assert(clue.includes('下层首招「' + next + '」'), clue)
  }
  await shot('select')
  await press('[data-ui="st-close"]')
  await press('[data-ui="fleet"]')
  await advance((s) => s.fleet && s.time > 0.4)
  await shot('offer')
  await press('[data-f=ride][data-id=abyss]')
  assert.equal((await state()).ride.depth, depth)
  await press('[data-f=ride][data-id=park]')
  const first = await advance((s) => s.siege?.active && s.siege?.intro <= 0)
  assert.equal(first.siege.depth, depth)
  assert.equal(first.siege.attack, depth > 3 ? (depth - 3) % 3 : 0)
  assert.equal(first.siege.plates, 2)
  await shot('rise')
  await fireAwakening(first)
  await advance((s) => s.siege.locked && s.siege.canDrift)
  await shot('gate')
  await turnDuringWarning(p, touch, press, state, shot)
  if (process.argv.includes('--sizes')) {
    await advance((s) => s.siege.wait <= 1.4, 12, 92)
    await stormSizes(p, shot, state)
  }
  if (touch) {
    await p.keyboard.press('p')
    await p.clock.fastForward(52)
    assert((await state()).paused)
  }
  await press('[data-f="tactics"]')
  await shot('advice')
  const t = (await state()).time
  const order = 'dialog[open] [data-f="ride"][data-id="park"]'
  assert.match(await p.locator('#vWeatherPin').getAttribute('aria-label'), /第5程/)
  assert.equal((await p.locator(order).innerText()).trim(), '取消停车')
  await press(order)
  assert.equal((await p.locator(order).innerText()).trim(), '到站停车')
  await press(order)
  assert.equal((await p.locator(order).innerText()).trim(), '取消停车')
  assert.equal((await state()).siege.dodged, 0)
  await p.clock.fastForward(550)
  assert.equal((await state()).time, t)
  await press('[data-f="close"]')
  if (touch) {
    assert((await state()).paused)
    await press('[data-f="pause"]')
  }
  await advance((s) => s.siege.locked && s.siege.canDrift && s.siege.wait <= 0.46, 80, 75)
  if (touch) await press('[data-f=skill][data-id=drift]')
  else await p.keyboard.press('d')
  const dodge = await advance((s) => s.drive?.dodges === 1, 8, 42)
  assert.equal(dodge.siege.dodged, 2)
  await shot('dodge')
  await advance((s) => s.siege.plates === 1)
  const exposed = await advance((s) => s.siege.locked || (s.drive.charge === 100 && !s.drive.cast))
  await fireAwakening(exposed)
  const second = await advance((s) => s.siege.canDrift && s.siege.locked)
  if (id === 5) assert.equal(second.siege.phase, 2)
  if (touch) await resizeGame(p, { width: 844, height: 390 }, 96)
  else await p.clock.fastForward(96)
  await shot('second')
  if (touch) await press('[data-f=skill][data-id=pulse]')
  else await p.keyboard.press('q')
  const release = await advance((s) => s.siege.plates === 0 && s.drive?.interrupts === 1, 12, 38)
  assert.equal(release.siege.locked, false)
  assert.equal(release.graphics.weapons.lightField.overflow, 0)
  const win = await advance((s) => s.result?.arrival?.story?.storm)
  assert.equal(win.result.arrival.story.storm.depth, depth)
  assert.equal(win.profile.tempest.depth[id], depth)
  assert(validFleet(win.profile))
  const live = await p.evaluate(() => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data)
  assert.equal(live.tempest.depth[id], depth)
  await shot('win')
  if (touch) {
    // Returning to portrait before parking must keep the same claim and totals.
    for (const [width, height] of [
      [320, 640],
      [390, 844],
    ]) {
      await resizeGame(p, { width, height }, 135)
      const receipt = p.locator('strong:visible').filter({ hasText: '深渊 ' + depth + ' 层 · ' })
      const rect = await receipt.boundingBox()
      assert(
        rect && rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width && rect.y + rect.height <= height,
      )
      assert.deepEqual((await state()).result.arrival.story.storm, win.result.arrival.story.storm)
      const after = await p.evaluate(
        () => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data,
      )
      assert.deepEqual(after.tempest, live.tempest)
      assert.equal(after.coins, live.coins)
      await shot('receipt-' + width)
    }
  }
  await p.reload({ timeout: 95000 })
  const saved = await advance((s) => s.depot?.view?.draws > 0, 80)
  assert.equal(saved.depot.tempest.depth[id], depth)
  assert.equal(saved.depot.tempest.wins[id], depth + 1)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    mode,
    giants[id].name,
    'abyss rematch layer ' + depth + ' with 8 cars, both seals, dodge, interrupt, bank, reload',
  )
} catch (e) {
  console.log(errors)
  await shot('failed').catch(() => {})
  throw e
} finally {
  await browser.close()
}
