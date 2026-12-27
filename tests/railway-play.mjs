// One uninterrupted departure, on the actual offline page. Only the wall
// clock (the save's seed) is pinned. All combat runs at the selected speed.
import assert from 'node:assert/strict'
import { validFleet } from '../src/fleetSave.js'
import { play } from './play.mjs'

const { p, browser, errors, touch, select, ui, wait, state, dir, key } = await play({ actionTimeout: 30000 })
const mode = touch ? 'touch' : 'desktop'
const shot = (name) =>
  p.screenshot({ path: dir + '/journey-' + mode + '-' + name + '.jpg', quality: 91, timeout: 50000 })
const cmd = (action, id) =>
  select('[data-f="' + action + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const radio = (id) => cmd('ride', id)
const valid = async () => {
  const s = await state()
  assert(validFleet(s.profile))
  assert(!s.warning && !s.storage)
  assert.equal(s.locomotive, s.profile.arena.owned.head)
  assert.equal(s.graphics.weapons.lightField.overflow, 0)
  return s
}
try {
  await p.clock.setFixedTime(new Date('2026-12-21T12:00:00Z'))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 85000 })
  await wait('s.depot?.view?.draws>0', 90000)
  const home = (await state()).depot
  for (const door of ['fleet', 'arena', 'boss'])
    assert.equal(await p.locator('[data-ui="' + door + '"]:visible').count(), 1)
  assert.equal(
    await p.locator('[data-ui=start-rail]:visible,[data-ui=hunt]:visible,[data-ui=sprint]:visible').count(),
    0,
  )
  await ui('fleet')
  await wait('s.ride?.call?.phase==="aim"', 66000)
  await cmd('pause')
  const frozen = await valid()
  assert.equal(frozen.ride.chapter, 0)
  assert(frozen.paused)
  assert.deepEqual(
    frozen.profile.cars.map((c) => c.id),
    home.order,
  )
  await shot('cable')
  await cmd('tab', 'garage')
  await cmd('tab', 'fight')
  const resumed = await valid()
  assert.deepEqual(resumed.ride.call, frozen.ride.call)
  assert.equal(resumed.time, frozen.time)
  assert.equal(resumed.leg.to, frozen.leg.to)
  if (touch) await radio('auto')
  else await key('a')
  assert(!(await state()).profile.line.auto)
  if (resumed.paused) await cmd('pause')
  // A target can enter before the HUD refreshes, or die while the tap
  // travels to the page. Never count an automatic shot as the manual one.
  for (let i = 0; i < 3; i++) {
    await wait(
      `s.cool.pulse===0 && s.firing===undefined && s.targets.some(e=>e.hp>0) &&
       document.querySelector('[data-f="skill"][data-id="pulse"]:enabled')`,
      45000,
    )
    if (touch) await cmd('skill', 'pulse')
    else await key('q')
    const battle = await valid()
    if (battle.cool.pulse > 0) break
    assert(!battle.targets.some((e) => e.hp > 0), 'manual shot should fire at a living target')
  }
  await wait('s.locomotive!==undefined && s.firing===s.locomotive && s.cool.pulse>0', 18000)
  await shot('cannon')
  await wait('s.graphics.weapons.lightField.peak>0')
  if (touch) await radio('auto')
  else await key('a')
  await cmd('speed')
  const moving = await valid()
  assert(moving.profile.line.auto)
  assert.equal(moving.profile.speed, 2)
  await wait('s.ride?.chapter===1', 114000)
  assert.equal((await valid()).profile.line.joins, 1)
  await radio(1)
  assert.equal((await state()).profile.line.forks[0], 1)
  console.log('PASS', mode, 'same train, cable, garage pause, dedicated cannon, 2×, fork')
  // The optional roster must leave the oncoming train warning actionable.
  if (!touch) await key('c')
  await wait('s.ride?.incoming&&!s.hunt', 138000)
  const road = await valid()
  assert.equal(road.ride.chapter, 2)
  assert(await p.locator('#lineRadio [data-id=evade]').isVisible())
  if (!touch) await radio('engage')
  await wait('s.hunt?.rolling && s.hunt.time>.5', 51000)
  const chase = await valid()
  assert.equal(chase.hunt.index, road.ride.incoming.id)
  assert.equal(chase.leg.serial, road.leg.serial)
  assert.equal(chase.profile.line.duel.state, 'active')
  await shot('pursuit')
  assert.equal((await state()).time, chase.time)
  await wait('!s.hunt && s.ride?.duel?.state==="won"', 195000)
  const rejoin = await valid()
  assert.equal(rejoin.leg.serial, road.leg.serial)
  assert.equal(rejoin.profile.network.legs, 2)
  assert.equal(rejoin.dialog, '')
  assert.equal(rejoin.tab, 'fight')
  assert.equal(rejoin.profile.speed, 2)
  assert(rejoin.time >= chase.time)
  if (!touch) await key('c')
  console.log('PASS', mode, 'pursuit and automatic return on leg', road.leg.serial)
  await wait('s.ride?.chapter===3', 129000)
  await radio(1)
  await wait('s.ride?.chapter===4', 146000)
  await radio('beacon')
  await radio('park')
  await wait('s.ride.enemy==="titan"', 52000)
  const last = await valid()
  assert(last.profile.line.beacon && last.profile.line.standby)
  assert.equal(last.profile.line.joins, 7)
  await shot('titan')
  await wait('s.profile?.network.legs===5', 113000)
  const end = await valid()
  assert(end.result.win)
  assert(end.result.arrival.story.reunion && end.result.arrival.story.finale)
  assert(end.result.arrival.story.beacon > 0)
  assert.equal(end.profile.wins, 5)
  assert.equal(end.profile.line.duel, null)
  await wait('s.depot?.view?.draws>0', 67000)
  const depot = (await state()).depot
  assert.equal(depot.coins, end.profile.coins)
  assert.deepEqual(depot.order, home.order)
  await p.reload({ timeout: 80000 })
  await wait('s.depot?.view?.draws>0', 68000)
  assert.equal((await state()).depot.coins, depot.coins)
  await ui('fleet')
  await wait('s.ride?.serial===5', 43000)
  const next = await valid()
  assert(!next.profile.line.standby)
  assert.equal(next.profile.line.tickets, end.profile.line.tickets)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    mode,
    'five uninterrupted legs, three escorts, lit beacon, automatic parking and reload',
  )
} catch (error) {
  await shot('failure').catch(() => {})
  const s = await state().catch(() => ({}))
  console.error({
    page: s.tab,
    dialog: s.dialog,
    time: s.time,
    stage: s.stage,
    ride: s.ride,
    life: s.hp,
    issue: s.warning,
    errors: errors.slice(0, 2).map((e) => e.slice(0, 380)),
  })
  throw error
} finally {
  await browser.close()
}
