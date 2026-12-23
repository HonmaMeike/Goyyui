// Normal playable release, no time control over the running 3D scene.
// Change wall time only for a closed game, then read the live duty report.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { upload, ready } from './network-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
import { newFleet } from '../src/fleetState.js'
import { clockAt, forecastLeg, setItinerary } from '../src/railNetwork.js'
import { catchUp } from '../src/fleetPilot.js'

const tick = Date.parse('2026-12-22T13:03:00Z')
const h = await play({ actionTimeout: 25000 })
const { p, state, wait, dir, ui, key, browser, select, errors } = h
const cmd = (name, id) => select('[data-f="' + name + '"]' + (id == null ? '' : '[data-id="' + id + '"]'))
const snap = (name) => p.screenshot({ path: dir + '/' + name + '.jpg', quality: 94, animations: 'disabled' })

function sample(sky, to, wins) {
  const s = wins ? ready(tick, wins) : newFleet(tick)
  const n = s.network
  // Only past dispatches are the deterministic tutorial. Pick a forecast
  // while all past journal rows can still be checked by the importer.
  for (let i = 0; forecastLeg(n, n.at, to, false).sky !== sky; i++) {
    assert(i < 200)
    n.seed++
  }
  assert(setItinerary(s, [n.at, to], false, true))
  assert(validFleet(s))
  return s
}
try {
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  for (const [sky, to, wins] of [
    ['sand', 6, 2],
    ['mist', 4, 4],
    ['storm', 7, 5],
    ['clear', 0, 6],
    ['rain', 1, 0],
    ['snow', 3, 0],
  ]) {
    const s = sample(sky, to, wins)
    await upload(h, s)
    await wait('s.time > 6.6 && s.answered', 40000)
    await key('p')
    await wait('s.paused')
    const here = await state()
    assert(!here.dialog)
    assert.equal(here.leg.pick, 0)
    assert.equal(here.sky, sky)
    assert.equal(here.weather, sky !== 'clear')
    assert.equal(here.hour, clockAt(wins, here.time))
    assert.equal(here.leg.to, to)
    await snap('weather-' + sky)
    if (sky === 'storm' || sky === 'clear') {
      await key('h')
      await p.waitForTimeout(500)
      await snap('head-' + sky)
      for (let i = 0; i < 3; i++) await key('h')
    }
    const again = await state()
    for (const k of ['targets', 'cool', 'sky', 'hour', 'hp', 'time']) assert.deepEqual(again[k], here[k])
    console.log('PASS', sky, 'clock', here.hour.toFixed(2), 'frozen during pause', here.time.toFixed(2))
  }
  const plan = ready(tick)
  plan.pilot.on = true
  plan.pilot.team = false
  assert(setItinerary(plan, [5, 0, 1], false, true, true))
  await upload(h, plan)
  await cmd('home')
  const later = tick + 600000
  const simulated = structuredClone(plan)
  assert.equal(catchUp(simulated, later).report.wins, 2)
  await p.clock.setFixedTime(new Date(later))
  await p.reload()
  await ui('fleet')
  await wait('s.dialog==="idle"', 20000)
  const arrived = (await state()).profile
  assert(validFleet(arrived))
  assert.deepEqual(arrived.network, simulated.network)
  assert.equal(arrived.pilot.away.wins, 2)
  assert.deepEqual(arrived.network.plan.path, [1, 0, 5])
  await snap('completed-offline')
  await p.reload()
  await ui('fleet')
  await wait('s.leg?.from===1')
  const resumed = (await state()).profile
  for (const key of ['network', 'coins', 'tickets', 'freight', 'wins'])
    assert.deepEqual(resumed[key], arrived[key])
  assert.deepEqual(errors, [])
  console.log('PASS offline ten minutes, two station arrivals and reverse route after restarts')
} finally {
  console.log(errors)
  await browser.close()
}
