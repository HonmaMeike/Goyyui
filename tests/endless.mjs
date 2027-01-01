import { outfitForDeparture } from './gear-fixture.mjs'
import { legacyOf } from './catalog-fixture.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { newFleet, travel, stats } from '../src/fleetState.js'
import { archiveFleet } from './journey-fixture.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import { FleetSlot, validFleet, migrateFleet } from '../src/fleetSave.js'
import { Expedition } from '../src/fleetBattle.js'
import { trial, comparePlans } from '../src/fleetFormations.js'
import { dutyInterval } from '../src/fleetOrders.js'
import { catchUp, rehearsal } from '../src/fleetPilot.js'
import { currentLeg, forecastLeg, setItinerary, validPath, explored, tracks } from '../src/railNetwork.js'
import { chart, estimate } from '../src/itinerary.js'
import { beginLine, carryMemories, chapterAt, legCount, lineMarks, suggestion, nextLeg } from '../src/line.js'
import { crossing, clearCrossing, grip, updateOrder, lineDamage, leaderTitle } from '../src/lineBattle.js'
import { boardParallel, rejoin } from '../src/crossing.js'
import { Pursuit, recommendedThreat } from '../src/huntBattle.js'
import { Contest, actions, focusOrder, strength } from '../src/arena/match.js'
import { enlist, applyResult } from '../src/arena/league.js'
import { dispatchPlan, manifest, equipment, hardpoints, captainOf } from '../src/arena/manifest.js'
import { heads, types } from '../src/arena/catalog.js'
import { advanceMain } from '../src/mainCannon.js'

const day = Date.parse('2026-12-21T12:00:00Z')
const fresh = () => newFleet(day)
const check = (s) => {
  assert(validFleet(s))
  const copy = new FleetSlot(null).parse(archiveFleet(s)).value.run.data
  assert.deepEqual(copy, s)
  return copy
}
const until = (b, goal, seconds = 90) => {
  for (let n = 0; n < seconds * 60 && !goal(); n++) b.tick(1 / 60)
  assert(goal(), 'blocked at ' + b.time + 's')
}
const complete = (b) => {
  until(b, () => b.result)
  assert(b.result.win)
  return b.result.arrival
}
const next = (b) => {
  const stops = b.s.network.legs
  b.tick(b.breakTime + 0.001)
  assert(!b.result)
  assert.equal(b.leg.serial, stops)
  assert.equal(b.leg.from, b.s.network.at)
  assert.deepEqual(b.leg, currentLeg(b.s))
}

for (const speed of [1, 2])
  test(
    'five continuous railway legs at ' +
      speed +
      '× carry the rescues, parallel pursuit and finale; no extra launch',
    () => {
      const s = outfitForDeparture(newFleet(10100))
      s.speed = speed
      beginLine(s)
      const b = new Expedition(s)
      const old = s.coins
      for (let i = 0; i < 5; i++) {
        const leg = currentLeg(s)
        assert.equal(b.ride.chapter, i)
        assert.equal(b.stage, i + 1)
        assert.equal(leg.to, suggestion(s))
        if (i === 1 || i === 3) {
          assert(updateOrder(b, 1))
          assert(!updateOrder(b, 2))
        }
        if (i === 2) {
          until(b, () => b.ride.incoming)
          const a = b.ride.incoming
          assert.equal(a.id, 0)
          assert.equal(a.left, 3.8)
          const time = b.time
          until(b, () => a.left === 0)
          assert(Math.abs((b.time - time) / s.speed - 3.8) < 0.02)
          assert(crossing(b, recommendedThreat(s, a.id)))
          assert(!crossing(b, 1))
          const frozen = b.time,
            entered = structuredClone(b.leg)
          const duel = new Pursuit(s, a.id, s.line.duel.level)
          boardParallel(b, duel)
          assert.equal(duel.assist, s.line.auto)
          assert.equal(duel.kit.hp, b.kit.hp)
          assert.deepEqual(duel.kit.turrets, b.kit.turrets)
          b.tick(0.2)
          assert.equal(b.time, frozen)
          until(duel, () => duel.result)
          assert(duel.result.win)
          assert(rejoin(b, duel))
          assert(!rejoin(b, duel))
          assert(Math.abs(duel.hp - b.hp) < 0.001)
          assert.equal(b.time, frozen)
          assert.equal(b.cool.pulse, duel.cool.pulse)
          assert.deepEqual(b.leg, entered)
          assert.equal(s.line.duel.state, 'won')
          assert(lineDamage(b) > 1)
          const money = s.coins
          duel.finish(true)
          assert.equal(s.coins, money)
          const reload = new Expedition(check(s))
          until(reload, () => reload.time > 3)
          assert.equal(reload.ride.incoming, null)
          assert.equal(reload.s.coins, money)
          assert.equal(
            leaderTitle(
              b.wave.find((e) => e.kind === 'queen'),
              leg.region,
            ),
            '荒原母巢',
          )
        }
        if (i === 4) {
          assert(updateOrder(b, 'beacon'))
          assert(!updateOrder(b, 'beacon'))
          assert.equal(
            leaderTitle(
              b.wave.find((e) => e.kind === 'queen'),
              leg.region,
            ),
            '铁脊巨兽',
          )
        }
        const arrival = complete(b)
        assert.equal(legCount(s), i + 1)
        assert.equal(s.wins, i + 1)
        assert.equal(arrival.leg.to, leg.to)
        assert.equal(arrival.story.collected, [1, 2, 0, 4, 0][i])
        assert.equal(s.network.log[0].stage, i + 1)
        assert.equal(s.line.duel, null)
        assert(!s.line.escort)
        if (i === 4) {
          assert(arrival.story.finale && arrival.story.reunion && arrival.story.light)
          assert.equal(arrival.story.beacon, Math.ceil(b.result.reward.coins * 0.5))
          assert.deepEqual(s.line.forks, [0, 0])
          assert.equal(s.line.beacon, false)
          assert.equal(lineMarks(s).length, 4)
        }
        check(s)
        next(b)
      }
      assert(s.coins > old)
      assert.equal(s.line.joins, 7)
      assert.equal(b.ride.chapter, 0)
      assert.equal(b.ride.member, -1)
    },
  )

test('radio pause and a manual cable have independent clocks, a completed pickup survives a restart', () => {
  const s = fresh()
  assert(setItinerary(s, [0, 1], false, false))
  beginLine(s)
  const b = new Expedition(s)
  until(b, () => b.waiting)
  const saved = structuredClone(b.ride)
  for (let i = 0; i < 90; i++) b.tick(1 / 60)
  assert.deepEqual(b.ride, saved)
  assert(!grip(b))
  assert(b.choose(0))
  until(b, () => b.ride.call?.inside)
  assert(grip(b))
  until(b, () => s.line.escort === 1)
  const resumed = new Expedition(check(s))
  assert.equal(resumed.leg.pick, 0)
  assert.equal(resumed.ride.pickup, 1)
  until(resumed, () => resumed.time > 6)
  assert.equal(resumed.ride.call, null)
  assert.equal(complete(resumed).story.collected, 1)
  assert.equal(resumed.s.line.joins, 1)
  assert.equal(resumed.s.network.legs, 1)
})
test('declining an encounter, arresting the train and reopening the timetable never duplicate cargo', () => {
  const s = fresh()
  beginLine(s)
  const b = new Expedition(s)
  for (let i = 0; i < 2; i++) {
    complete(b)
    next(b)
  }
  until(b, () => b.ride.incoming)
  const { coins } = s
  assert(crossing(b, 1, true))
  assert.equal(s.line.duel.state, 'gone')
  assert(!crossing(b, 1))
  assert(!clearCrossing(b, true))
  const again = new Expedition(check(s))
  until(again, () => again.time > 5)
  assert.equal(again.ride.incoming, null)
  assert.equal(again.s.coins, coins)
  again.s.line.standby = true
  complete(again)
  const after = check(again.s)
  again.tick(8)
  again.tick(8)
  assert.deepEqual(again.s, after)
  assert.equal(after.network.legs, 3)
})
test('a detached chase keeps cooldowns, support and remaining reloads without restoring lost HP', () => {
  const s = fresh()
  s.line.auto = false
  s.pilot.on = true
  beginLine(s)
  s.line.duel = { state: 'active', id: 0, level: 1 }
  const b = new Expedition(s)
  until(b, () => b.ride.incoming)
  assert(crossing(b, 1))
  b.hp = b.kit.hp * 0.61
  b.usedSupport = { at: b.time }
  b.shield = 6
  b.cool.repair = 9
  b.cool.pulse = 3
  b.hasteUntil = b.time + 2
  b.nextTalent.set(3, b.time + 5)
  const duel = new Pursuit(s, 0, 1)
  boardParallel(b, duel)
  assert(!duel.assist)
  assert(Math.abs(duel.hp / duel.maxHp - 0.61) < 1e-10)
  assert(duel.usedSupport)
  assert.equal(duel.shield, 6)
  assert.equal(duel.cool.repair, 9)
  assert.equal(duel.cool.pulse, 3)
  assert.equal(duel.hasteUntil, 2)
  assert.equal(duel.nextTalent.get(3), 5)
  for (const [key, c] of duel.cannons) assert.equal(c.reload, b.cannons.get(key).reload)
  duel.tick(1 / 60)
  duel.finish(false)
  assert(rejoin(b, duel))
  assert.equal(b.cool.repair, duel.cool.repair)
  assert.equal(s.line.duel.state, 'gone')
})

test('a complete trip forecasts weather, threat and estimated losses on the drafted railway without mutating the active slot', () => {
  const s = fresh()
  beginLine(s)
  const b = new Expedition(s)
  complete(b)
  assert(!s.network.plan)
  const m = chart(s)
  m.risk = true
  m.advance = false
  m.difficulty = 1
  const before = check(s)
  const first = estimate(s, m)
  assert.deepEqual(first.leg, forecastLeg(s.network, m.path[0], m.path[1], true))
  assert.strictEqual(estimate(s, m), first)
  const withPlan = comparePlans(s, 1, first.leg)
  const sample = trial(s, 1, s.cars, first.leg)
  assert.deepEqual(withPlan.current, sample)
  assert.equal(first.won, sample.win)
  assert.equal(first.stage, 1)
  m.difficulty = 2
  const second = estimate(s, m)
  assert.equal(second.stage, 2)
  assert.deepEqual(second.leg, first.leg)
  assert.deepEqual(s, before)
  assert(setItinerary(s, m.path, m.risk, true))
  assert(travel(s, 1, false))
  assert.equal(nextLeg(s).sky, first.leg.sky)
  const sim = check(s)
  const actual = new Expedition(sim)
  assert.equal(actual.region, first.leg.region)
  rehearsal(s)
  assert.deepEqual(s, sim)
  complete(actual)
  assert.equal(sim.stage, 1)
  assert.equal(sim.network.legs, 2)
})
test('manual plans and stops do not burn an offline interval, continuous duty changes the actual network once', () => {
  const s = fresh()
  assert(travel(s, 1))
  s.pilot.on = true
  assert(setItinerary(s, [0, 1], false, false))
  beginLine(s)
  assert.equal(catchUp(s, s.lastAt + 2 * dutyInterval).report, null)
  assert.equal(s.network.legs, 0)
  s.network.plan.crew = true
  s.line.standby = true
  assert.equal(catchUp(s, s.lastAt + 2 * dutyInterval).report, null)
  s.line.standby = false
  s.line.duel = { state: 'active', id: 0, level: 1 }
  assert.equal(catchUp(s, s.lastAt + 2 * dutyInterval).report, null)
  s.line.duel = null
  const time = s.lastAt + 5 * dutyInterval
  const { report } = catchUp(s, time)
  assert.equal(report.wins, 5)
  assert.equal(s.network.legs, 5)
  assert.equal(s.network.log[0].to, s.network.at)
  assert.equal(s.line.joins, 0, 'a survivor is never claimed by a dry run')
  assert.equal(s.line.tickets, 0)
  const saved = check(s)
  assert.equal(catchUp(s, time).report, null)
  assert.deepEqual(s, saved)
  beginLine(s)
  assert(validPath(s.network.lines, s.network.plan.path))
  assert.equal(s.network.plan.path[0], s.network.at)
  assert.equal(chapterAt(s), 0)
})
test('suggested routes visit every station and honor a manually selected stop and reverse trip', () => {
  const s = huntTrain(7, 0)
  assert(travel(s, 1))
  beginLine(s)
  const b = new Expedition(s)
  for (let j = 0; j < 90; j++) {
    assert(validPath(s.network.lines, s.network.plan.path))
    until(b, () => b.result || b.ride.incoming)
    if (b.ride.incoming) assert(crossing(b, 1, true))
    complete(b)
    if (j !== 89) next(b)
  }
  assert.equal(explored(s.network.lines), 2 ** 40 - 1)
  assert.equal(s.network.lines, 2 ** tracks.length - 1)
  const here = s.network.at,
    there = suggestion(s)
  assert(setItinerary(s, [here, there], false, true, true))
  next(b)
  complete(b)
  assert.deepEqual(s.network.plan.path, [there, here])
  assert.equal(suggestion(s), here)
  check(s)
})

test('eight cab weapons retain their unique effects on the parallel track and avoid the salvage car', () => {
  assert.equal(heads.length, 8)
  for (const [k] of heads.entries()) {
    const s = fresh()
    s.arena.engines[k] = 1
    s.arena.owned.head = k
    const messages = []
    const duel = new Pursuit(s, 0, 1, (kind, data) => messages.push({ kind, data }), false)
    const lead = duel.powerCars[0]
    const cargo = duel.parts.find((e) => e.section === 'cargo')
    const goods = cargo.hp
    const mount = [...duel.cannons.values()][0]
    mount.reload = 1
    duel.hull[0].hp *= 0.8
    const hp = duel.hp
    const full = lead.hp
    const damage = Math.min(
      duel.max * 1.5 * Math.min(0.022, 0.11 / duel.powerCars.length),
      duel.kit.pulse * 0.47,
    )
    if (k === 7) lead.kind = 'queen'
    assert(duel.use('pulse'))
    assert.equal(duel.mainRound.damage, damage)
    assert(!duel.use('pulse'))
    assert.equal(cargo.hp, goods)
    assert.equal(messages.filter((data) => data.kind === 'pulse').length, 1)
    assert.equal(messages.at(-1).data.target, lead)
    if (k === 0) assert.equal(mount.reload, 0.7)
    if (k === 1) assert(duel.shield > 0)
    assert.equal(lead.hp, full)
    const span = types[k].wind + types[k].travel
    advanceMain(duel, span - 0.001)
    assert.equal(lead.hp, full)
    advanceMain(duel, 0.001)
    assert(lead.hp < full)
    assert.equal(cargo.hp, goods)
    const after = lead.hp
    advanceMain(duel, span)
    assert.equal(lead.hp, after)
    assert.equal(messages.filter((e) => e.kind === 'salvoHit').length, 1)
    if (k === 2) assert.equal(lead.exposed, 2)
    if (k === 3) assert.equal(lead.slow, 2.4)
    if (k === 4) assert(lead.embers[0].rate > 0)
    if (k === 5 || k === 7) assert(full - lead.hp > damage)
    if (k === 6) assert(duel.hp > hp)
  }
})
test('version 10 saves keep the exact route, radio answer, crew, selected engine and manual preference', () => {
  const s = fresh()
  beginLine(s)
  const b = new Expedition(s)
  complete(b)
  next(b)
  until(b, () => b.answered)
  const old = legacyOf(s)
  old.arena.auto = false
  old.format = 10
  delete old.line
  delete old.tempest
  const v = migrateFleet(old)
  assert.equal(v.format, 19)
  assert.equal(v.line.origin, old.network.legs)
  assert.equal(v.line.auto, false)
  assert.equal(chapterAt(v), 0)
  for (const key of Object.keys(s)) if (!['line', 'arena'].includes(key)) assert.deepEqual(v[key], s[key])
  assert.equal(old.format, 10)
  assert(!Object.hasOwn(old, 'line'))
  const first = check(v)
  beginLine(first)
  carryMemories(first, { marks: ['reunion', 'wind', 'lake'] })
  assert.equal(first.line.joins, 7)
  assert.deepEqual(lineMarks(first).sort(), ['lake', 'reunion', 'wind'])
  check(first)
  const invalid = [
    { origin: -1 },
    { origin: first.network.legs + 1 },
    { active: 1 },
    { tickets: 64 },
    { joins: 8 },
    { forks: [3, 1] },
    { escort: -1 },
    { standby: 'yes' },
    { auto: 0 },
    { duel: { state: 'won', id: -1, level: 1 } },
    { freeReward: 1 },
    { duel: { state: 'won', id: 0, level: 99 } },
    { duel: { state: 'paid', id: 0, level: 1 } },
  ]
  for (const data of invalid)
    assert(!validFleet({ ...first, line: { ...first.line, ...data } }), JSON.stringify(data))
})

test('three, seven and eight cars have identical ordered mounts and trained operators in the live roster and every challenge', () => {
  for (const s of [fresh(), huntTrain(7, 0), huntTrain()]) {
    const kit = stats(s)
    const road = new Map(kit.turrets.map((t) => [t.key, t]))
    const v = manifest(s)
    const art = equipment(v)
    assert.equal(art.arena.owned.head, s.arena.owned.head)
    for (const mode of ['fair', 'peak', 'boss']) {
      const copy = structuredClone(s)
      const ticket = enlist(copy, mode, 728, day)
      const fired = new Set()
      const fight = new Contest(ticket, copy.arena.plan, (k, data) => {
        if (k === 'aux' && data.side === 0) fired.add(data.key)
      })
      assert.deepEqual(ticket.convoy, v)
      assert.equal(fight.us.hp.length, s.cars.length)
      assert.deepEqual(
        fight.us.cars.map((c) => c.id),
        s.cars.slice(1).map((c) => c.id),
      )
      assert.equal(fight.us.guns.length, road.size)
      for (const g of fight.us.guns) {
        const source = road.get(g.key)
        assert(source, g.key)
        assert.equal(g.gun, source.gun)
        assert.equal(g.op, source.person)
        assert.equal(
          g.index,
          s.cars.findIndex((c) => c.id === source.car),
        )
        assert(g.damage > 0 && g.cd > 0)
      }
      assert.equal(dispatchPlan(v, mode === 'fair').head, fight.us.p.head)
      if (mode === 'fair') {
        assert.equal(fight.us.power, 1)
        assert.deepEqual(strength(ticket), [1, 1])
      }
      if (mode !== 'boss') {
        assert.equal(fight.them.hp.length, s.cars.length)
        assert.equal(fight.them.guns.length, road.size)
      }
      check(copy)
      fight.update(1.7)
      assert.deepEqual(fired, new Set(road.keys()))
      check(copy)
    }
  }
})

test('the last carriage remains addressable in a resumed 8-on-8 fight, and the result cannot be claimed twice', () => {
  const s = huntTrain()
  const t = enlist(s, 'peak', 49611, day)
  const m = new Contest(t, s.arena.owned)
  assert(m.command(actions.manual))
  assert(!m.command(focusOrder(8)))
  assert(m.command(focusOrder(7)))
  m.update(0.1)
  assert.equal(m.us.focus, 7)
  assert(!m.auto)
  m.update(4)
  assert(m.command(actions.fire))
  assert(m.command(focusOrder(6)))
  assert(m.command(focusOrder(7)))
  if (m.us.hp.some((hp, i) => hp > 0 && hp < m.us.max[i])) assert(m.command(actions.repair))
  const copy = check(s)
  const replay = new Contest(copy.arena.pending, copy.arena.owned)
  assert.deepEqual(replay.us.hp, m.us.hp)
  for (const fight of [m, replay]) {
    fight.update(0.1)
    assert.equal(fight.us.focus, 7)
    assert(fight.command(actions.auto))
    fight.update(60)
  }
  assert.deepEqual(m.end, replay.end)
  assert.deepEqual(m.us.hp, replay.us.hp)
  assert.deepEqual(m.them.hp, replay.them.hp)
  assert(applyResult(s, t, m.end, day))
  assert.equal(applyResult(s, t, m.end, day), null)
  check(s)
})
test('suspended runs reject substituted hardware, duplicates, impossible targets and unearned power', () => {
  const s = fresh()
  enlist(s, 'boss', 5637, day)
  check(s)
  for (const edit of [
    (p) => (p.convoy.cars[1].id = p.convoy.cars[0].id),
    (p) => p.convoy.cars[0].lv++,
    (p) => (p.convoy.cars[1].mounts[0].stars += 20),
    (p) => (p.convoy.cars[1].work = p.convoy.cars[0].work ?? p.convoy.cars[1].mounts[0].op),
    (p) => (p.convoy.head = 91),
    (p) => p.convoy.cars.unshift(p.convoy.cars.at(-1)),
    (p) => p.convoy.count++,
    (p) => (p.convoy.cars[1].mounts[0].route = 4),
    (p) => (p.convoy.forged = true),
    (p) => p.inputs.push([0, focusOrder(7)]),
    (p) => (p.bonus += 1),
    (p) => p.level++,
  ]) {
    const copy = structuredClone(s)
    edit(copy.arena.pending)
    assert(!validFleet(copy), String(edit))
  }
  const carrier = s.arena.pending.convoy
  for (const c of carrier.cars) {
    c.work = null
    for (const m of c.mounts) m.op = null
  }
  assert.equal(captainOf(carrier), null)
  assert(hardpoints(carrier, false).every((g) => !g.trained))
})
test('a legacy four-car input recording has the original sides and outcome after migration', () => {
  const s = fresh()
  const ticket = enlist(s, 'fair', 315, day)
  delete ticket.convoy
  const m = new Contest(ticket, s.arena.plan)
  assert(m.command(4))
  m.update(4)
  const old = legacyOf(s)
  old.format = 10
  delete old.line
  delete old.tempest
  const resumed = check(migrateFleet(old))
  const continued = new Contest(resumed.arena.pending, resumed.arena.plan)
  assert.equal(continued.us.hp.length, 4)
  assert(!continued.command(actions.repair))
  m.update(60)
  continued.update(60)
  assert.deepEqual(continued.end, m.end)
  assert.deepEqual(continued.us.hp, m.us.hp)
  assert.deepEqual(continued.them.hp, m.them.hp)
  assert(applyResult(resumed, resumed.arena.pending, continued.end, day))
  assert(enlist(resumed, 'fair', 315, day).convoy)
  check(resumed)
})

test('road impact follows its target, respects radio pause and never hits the next wave or the next trip', () => {
  const s = fresh()
  s.line.auto = false
  beginLine(s)
  let events = 0
  const b = new Expedition(s, (k) => {
    if (k === 'salvoHit') events++
  })
  const e = b.enemies[0]
  e.max = e.hp = 10000
  for (const mount of b.cannons.values()) mount.reload = 9
  assert(b.use('pulse'))
  const pending = b.mainRound
  const late = { ...e, id: 9393 }
  b.enemies.push(late)
  b.tick(0.05)
  b.waiting = true
  b.tick(2)
  assert.equal(pending.age, 0.05)
  b.waiting = false
  b.tick(pending.impact - 0.052)
  assert.equal(events, 0)
  assert.equal(e.hp, e.max)
  b.tick(0.003)
  assert.equal(events, 1)
  assert(e.hp < e.max)
  assert.equal(late.hp, late.max)
  assert.equal(b.mainRound, null)
  b.cool.pulse = 0
  assert(b.use('pulse'))
  b.start()
  assert.equal(b.mainRound, null)
  b.tick(1)
  assert.equal(events, 1)
})
