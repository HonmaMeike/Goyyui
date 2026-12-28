import assert from 'node:assert/strict'
import { journey } from './journey-ui.mjs'
import { firstCircuit, patrol } from './journey-fixture.mjs'
import { arrive } from './network-fixture.mjs'
import { stations, setItinerary, forecastLeg, pathsBetween } from '../src/railNetwork.js'
import { travel } from '../src/fleetState.js'
import { sectors, regions, circuit } from '../src/fleetRoutes.js'

await journey(async ({ p, cmd, key, touch, load, stamp, data, modal, state, wait, shot }) => {
  const focus = async () => {
    const target = (await state()).targets.find((e) => e.kind === 'queen')
    assert(target?.visible)
    const { x, y, id } = target
    if (touch) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    assert.equal((await state()).focus, id)
  }
  const map = async () => {
    if (touch) {
      await cmd('routes', undefined, '.fBattleTop ')
      await cmd('netSeven')
    } else await key('m')
    await modal('route')
  }
  await map()
  await cmd('station', 'lake')
  assert.equal((await state()).selection, 6)
  assert(await p.locator('[data-f=travel]').isEnabled())
  await cmd('pickStop', 10)
  await shot('preview')
  await cmd('formations', 10)
  await cmd('drill')
  assert.equal(await p.locator('.vTrial').count(), 4)
  assert.equal((await data()).wins, 0)
  await shot('trials')
  await cmd('back')
  assert.equal((await state()).selection, 10)
  await cmd('episodeDetail', 2)
  await modal('episodeDetail')
  assert(await p.locator('[data-f=readChapter]').isDisabled())
  await cmd('close')
  const s = firstCircuit(stamp)
  assert.equal(s.best, circuit)
  let cityDeparture
  for (const [i, zone] of sectors.entries()) {
    // Pick the destination independently of difficulty. Reach an adjacent
    // station first, then switch difficulty without cancelling this ticket.
    const n = (i + 1) * 5
    const guest = structuredClone(s)
    assert(travel(guest, 1))
    const destination = stations.findIndex((station) => station.zone === zone)
    const path = destination === 0 ? [0, 1, 0] : pathsBetween(guest.network.lines, 0, destination)[0]
    if (path.length > 2) {
      assert(setItinerary(guest, path.slice(0, -1), false, true))
      while (guest.network.plan) arrive(guest)
    }
    const from = guest.network.at
    for (let i = 0; i < 500; i++) {
      if (forecastLeg(guest.network, from, destination, false).sky !== 'clear') break
      guest.network.seed = (guest.network.seed + 1) >>> 0
    }
    assert(setItinerary(guest, [from, destination], false, true))
    guest.line.auto = false
    guest.speed = zone === 'rust' ? 1 : 2
    await load(patrol(guest))
    await map()
    await cmd('station', zone)
    assert.equal((await state()).selection, n)
    const msg = await p.locator('.vBoss').innerText()
    assert(msg.includes(regions[zone].boss))
    if (zone === 'city') await shot('city-details')
    // A veteran guard now kills the first queen before its first charge.
    // Select a stronger queen on the same route to exercise the interrupt.
    if (zone === 'rust') {
      await cmd('more')
      await cmd('pickStop', 10)
    }
    const combatLevel = zone === 'rust' ? 10 : n
    await cmd('travel', combatLevel)
    await modal('netCancel')
    await cmd('netStop')
    assert.equal((await state()).leg.to, destination)
    if (zone === 'city') cityDeparture = await data()
    // The local vanguard is allowed to die before the boss arrives.
    if (zone !== 'rust')
      await wait('s.stage===' + n + ' && s.targets.some(e=>e.kind==="' + regions[zone].enemy + '")', 18000)
    await wait('s.stage===' + combatLevel + ' && s.time>5.25', 50000)
    const b = await state()
    assert.equal(b.region, zone)
    assert(b.weather)
    assert(b.targets.some((e) => e.kind === 'queen'))
    if (zone !== 'rust') {
      assert(await p.locator('#vWeatherPin.active').isVisible())
    }
    // Focus and pulse can kill the boss. Read the live badge before either
    // action, while the target is still present, even on a slow renderer.
    const label = await p.locator('.fEnemy.large:visible em').textContent()
    if (zone === 'marsh') assert.match(label, /36%/)
    if (zone === 'hive') assert.match(label, /55%/)
    if (zone === 'city') {
      assert.match(label, /点选破盾/)
      await focus()
    }
    if (zone === 'rust') {
      await wait('s.targets.some(e=>e.mark)', 18000)
      await cmd('skill', 'pulse')
      assert((await state()).cool.pulse > 0)
      assert(!(await state()).targets.some((e) => e.mark))
    }
    await cmd('pause')
    await shot('boss-' + zone)
    assert.equal((await data()).best, circuit)
    console.log(zone, n, (await state()).time.toFixed(2), label)
  }
  // A defeat during the shield exercise can end the last ticket. Test the
  // difficulty switch against the saved departure, while it is still active.
  assert(cityDeparture.network.plan)
  assert.equal(cityDeparture.stage, circuit)
  await load(cityDeparture)
  await map()
  await cmd('frontier')
  assert.equal((await state()).selection, circuit + 1)
  await cmd('lap', -1)
  assert.equal((await state()).selection, 1)
  if (!touch) {
    await key('ArrowRight')
    assert.equal((await state()).selection, 2)
  }
  await cmd('locate')
  assert.equal((await state()).selection, circuit)
  await cmd('frontier')
  await cmd('pioneer')
  await modal('netCancel')
  await cmd('netStop')
  await wait('s.stage===36 && s.region==="city"')
  assert((await data()).auto)
})
