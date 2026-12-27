// A complete storm departure from a fresh station. The page is the real
// offline release. Only the clock used to seed the route is fixed.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'

const { p, browser, dir, state, wait, key, ui, select, touch, errors } = await play({ actionTimeout: 35000 })
const mode = touch ? 'touch' : 'desktop'
const url = 'http://127.0.0.1/?inspect'
const shot = (tag) =>
  p.screenshot({ path: dir + '/storm-' + mode + '-' + tag + '.jpg', quality: 95, timeout: 60000 })
const cmd = (action, id) =>
  select('[data-f="' + action + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const ok = async () => {
  const a = await state()
  assert(!a.warning && !a.storage)
  assert(validFleet(a.profile))
  assert.equal(a.graphics.weapons.lightField.overflow, 0)
  assert.deepEqual(errors, [])
  return a
}
const drive = async () => {
  await ui('fleet')
  await wait('s.fleet && s.time>0', 65000)
  return ok()
}
const prepareTap = async (el) => {
  const rect = await p
    .locator(el + ':visible')
    .first()
    .boundingBox()
  assert(rect, 'Expected touch target ' + el)
  return () => p.touchscreen.tap(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5)
}
const phase = (n) => wait('s.ride?.chapter===' + n, 195000)
try {
  await p.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'))
  await p.goto(url, { timeout: 85000 })
  await wait('s.depot?.view?.draws>0', 90000)
  const home = (await state()).depot
  assert.equal(home.tempest.quarry, -1)
  await ui('st-haul')
  const supply = (await state()).depot
  assert(supply.coins >= home.coins)
  await ui('st-haul')
  assert.equal((await state()).depot.coins, supply.coins)
  await ui('st-storm')
  await shot('select')
  await ui('st-giant5')
  await ui('showroom-giant5')
  await wait("s.inspection?.key==='giant-arbiter'&&s.inspection?.detail", 65000)
  await ui('unview')
  assert.equal((await state()).depot.sheet, 'storm')
  assert(await p.locator('[data-ui=st-track5]').isDisabled())
  await ui('st-links')
  await ui('st-style2')
  await shot('engineer')
  if (await p.locator('[data-ui=st-apply]').isEnabled()) {
    await ui('st-apply')
    await ui('st-undo')
    assert.deepEqual((await state()).depot.order, home.order)
  }
  await ui('st-storm')
  await ui('st-giant0')
  await ui('st-aim1')
  await ui('st-track0')
  assert.equal((await state()).depot.tempest.quarry, 0)
  const leg = await drive()
  assert.equal(leg.siege.id, 0)
  await cmd('tactics')
  await cmd('autoCast', 0)
  assert.equal((await ok()).profile.tempest.auto, 0)
  await shot('command')
  await cmd('close')
  await cmd('settings')
  await cmd('motion', 'numbers')
  assert.equal((await ok()).profile.tempest.fx.numbers, false)
  await cmd('motion', 'numbers')
  await cmd('close')
  await cmd('pilot')
  await cmd('pilotTab', 'supply')
  await cmd('taskOrder', 'coach')
  await cmd('taskOrder', 'engine')
  assert.deepEqual((await ok()).profile.tempest.order, ['coach', 'engine'])
  await shot('pilot')
  await cmd('policy', 'priority-0')
  assert.deepEqual((await ok()).profile.tempest.order, [])
  await cmd('close')
  await cmd('speed')
  assert.equal((await ok()).profile.speed, 2)
  console.log('PASS', mode, 'dispatch, free collection, link plan/undo, captain, accessibility')
  await phase(1)
  await cmd('ride', 2)
  await phase(2)
  await cmd('speed')
  // Leave the third encounter to the player. Otherwise the conductor
  // can dodge between reading a touch target and tapping it on slow GPUs.
  await cmd('ride', 'auto')
  assert.equal((await ok()).profile.line.auto, false)
  await wait('s.siege.active', 72000)
  const g = await ok()
  assert.equal(g.siege.aim, 1)
  assert.equal(g.beast.length, 3)
  if (touch) await cmd('giant', 0)
  else await key('7')
  assert.equal((await state()).siege.aim, 0)
  // Resolve the touch target before the warning. Waiting for layout stability
  // after the warning can use up most of the dodge window on software GPUs.
  const pause = touch ? await prepareTap('[data-f="pause"]') : () => cmd('pause')
  await wait('s.siege.canDrift', 60000)
  await pause()
  const paused = await ok()
  await shot('lock')
  assert.equal(paused.time, (await state()).time)
  const dodge = touch ? await prepareTap('[data-id="drift"]') : () => key('d')
  assert(paused.siege.canDrift)
  await pause()
  await dodge()
  await wait('s.siege.dodged||s.drive.dodges>0||s.drive.linked>0', 33000)
  await wait('s.drive.charge===100&&s.targets.length>0', 85000)
  if (touch) await (await prepareTap('[data-id="awaken"]'))()
  else await key('s')
  await wait('s.drive.ultimates>0', 45000)
  assert(!(await state()).camera?.free)
  await shot('cast')
  await cmd('ride', 'auto')
  assert.equal((await ok()).profile.line.auto, true)
  await wait('s.profile.network.legs>=3', 105000)
  const third = await ok()
  assert.equal(third.profile.tempest.scar, 1)
  console.log('PASS', mode, 'real part change, dodge, pause, manual awakening, right cannon severed')
  // Reopen the application after the third arrival. A completed injury
  // survives, but no in-flight shots, angle or temporary charge do.
  await p.reload({ timeout: 90000 })
  await wait('s.depot?.view?.draws>0', 90000)
  const reloaded = (await state()).depot
  assert.equal(reloaded.tempest.scar, 1)
  await ui('st-storm')
  await ui('st-cancel')
  assert(await p.locator('.ct-warn').isVisible())
  await ui('st-close')
  assert.equal((await state()).depot.tempest.quarry, 0)
  const fourth = await drive()
  assert.equal(fourth.ride.chapter, 3)
  await cmd('tactics')
  await cmd('autoCast', 1)
  await cmd('close')
  await wait('s.siege.canDrift', 92000)
  assert(!(await state()).ride.call)
  await shot('danger')
  await wait('s.drive.dodges>0', 45000)
  await phase(4)
  await cmd('ride', 'park')
  await wait('s.siege.active', 92000)
  const core = await ok()
  assert.equal(core.siege.inherited, 1)
  assert.equal(core.siege.parts[0], 0)
  assert(await p.locator('[data-f=giant][data-id="0"]').isDisabled())
  await cmd('giant', 2)
  assert.equal((await state()).siege.aim, 2)
  await shot('rematch')
  await wait('s.profile?.network.legs===5', 175000)
  const final = await ok()
  assert.equal(final.result.arrival.story.storm.loot.equipped, true)
  assert.equal(final.profile.tempest.wins[0], 1)
  assert.equal(final.profile.tempest.socket, 0)
  assert.equal(final.profile.tempest.quarry, -1)
  await shot('victory')
  await wait('s.depot?.view?.draws>0', 85000)
  await ui('st-storm')
  await ui('st-giant1')
  assert(await p.locator('[data-ui=st-track1]').isEnabled())
  await ui('st-vault')
  await shot('loot')
  await ui('st-protect')
  assert(await p.locator('[data-ui=st-equip]').isDisabled())
  await ui('st-protect')
  await ui('st-equip')
  assert.equal((await state()).depot.tempest.socket, -1)
  await ui('st-smart')
  assert.equal((await state()).depot.tempest.socket, 0)
  assert.deepEqual(errors, [])
  console.log('PASS', mode, 'saved scar, fourth-leg dodge, finale, next giant, lock/unlock and auto-fit')
} catch (e) {
  const a = await state().catch(() => ({}))
  console.log(
    'FAILED',
    errors,
    mode,
    a.time,
    a.ride,
    a.siege,
    a.drive,
    a.depot?.sheet,
    a.dialog,
    a.warning,
    a.storage,
  )
  await shot('error').catch(() => {})
  throw e
} finally {
  await browser.close()
}
