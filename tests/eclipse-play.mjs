// Fight both optional encounters on the release build at a fixed clock.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { ready, upload } from './network-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
const h = await play({ actionTimeout: 20000 })
const { p, dir, wait, ui, key, select, errors, browser, state, touch } = h
const cmd = (name, id) => select(`[data-f="${name}"]` + (id != null ? `[data-id="${id}"]` : ''))
async function snap(key) {
  await p.screenshot({ path: dir + '/' + key + '.jpg', quality: 94, animations: 'disabled' })
  const s = await state()
  console.log(
    key,
    s.dialog,
    s.profile.network.legs,
    'legs',
    s.time.toFixed(2),
    s.hp.toFixed(2),
    JSON.stringify(errors),
  )
  assert(validFleet(s.profile) && !s.warning)
}
const tick = Date.parse('2026-12-22T13:03:00Z')
const prepare = async (to) => {
  const s = ready(tick)
  s.pilot.on = to === 6
  s.pilot.team = false
  s.line.auto = to === 6
  await upload(h, s)
  await cmd('netMap')
  await wait('s.dialog==="netWorld"', 27000)
  await cmd('netRealm', 0)
  await wait('s.dialog==="netMap"', 27000)
  await cmd('netCancel')
  await cmd('netStop')
  // Stopping an active itinerary returns to the five-region map.
  await wait('s.dialog==="netWorld"', 27000)
  assert.equal((await state()).profile.network.plan, null)
  await cmd('netRealm', 0)
  await wait('s.dialog==="netMap"', 27000)
  await cmd('netStation', to)
  await cmd('netRisk', 1)
  await snap(to === 7 ? 'eclipse-route' : 'ambush-route')
  await cmd('netGo')
  await wait('s.waiting', 40000)
  const st = await state()
  assert.equal(st.leg.event, to)
  assert.equal(st.dialog, 'netSignal')
  assert.equal(st.leg.from, 5)
  await snap(to === 7 ? 'eclipse-call' : 'ambush-call')
  await cmd('netReply', 1)
}
try {
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await prepare(7)
  await wait('s.targets.some(e=>e.warden)', 20000)
  await cmd('pause')
  await snap('eclipse')
  const eye = (await state()).targets.find((e) => e.warden)
  assert(eye && eye.hp > 0)
  await cmd('pause')
  if (touch) await cmd('skill', 'pulse')
  else await key('q')
  await wait('s.cool.pulse>0')
  await wait('s.time>=8', 18000)
  await snap('eye')
  if ((await state()).hp < (await state()).kit.hp) await cmd('skill', 'repair')
  await wait('s.time>=12&&s.cool.pulse===0', 26000)
  await cmd('skill', 'pulse')
  await cmd('speed')
  await wait('s.result', 170000)
  await snap('eclipse-result')
  const survived = await state()
  assert(survived.result.win)
  assert.equal(survived.result.arrival.loot.stars, 18)
  assert.equal(survived.profile.network.guards, 1)
  assert.equal(survived.profile.network.at, 7)
  await prepare(6)
  await wait('s.hunt&&s.hunt.time>.12', 30000)
  assert((await state()).hunt.intercept)
  await cmd('htSpeed')
  await snap('ambush')
  await wait('s.hunt?.result', 140000)
  await snap('duel-end')
  const duel = await state()
  assert(duel.hunt.result.win)
  assert.equal(duel.profile.network.plan.pick, 2)
  assert.equal(duel.profile.network.legs, 1)
  assert(duel.hunt.rolling)
  assert.equal(duel.dialog, '')
  await wait('!s.hunt&&!s.dialog&&s.leg.pick===2', 30000)
  await snap('duel-resume')
  assert.equal((await state()).profile.speed, 2)
  await wait('s.result', 170000)
  await snap('ambush-result')
  const victory = await state()
  assert(victory.result.win)
  assert.equal(victory.profile.network.at, 6)
  assert.equal(victory.profile.network.victories, 1)
  assert.equal(victory.result.arrival.loot.medals, 2)
  assert.equal(victory.profile.hunt.records[0].wins, 1)
  assert.deepEqual(errors, [])
  console.log('PASS hidden sun, parallel attack and preserved patrol', touch ? 'touch' : 'keyboard')
} finally {
  console.log(errors)
  await browser.close()
}
