import { expanded } from './catalog-fixture.mjs'
import { stormDefaults } from '../src/cataclysm/records.js'
import { freshLeague } from '../src/arena/league.js'
import test from 'node:test'
import { lineDefaults } from '../src/line.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { company, swapActivity, arrange } from '../src/fleetActivities.js'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import {
  newFleet,
  stats,
  assign,
  efficiency,
  posts,
  endTrip,
  sendTrip,
  errands,
  accrue,
} from '../src/fleetState.js'
import { passengers } from '../src/fleetCast.js'
import {
  assignLead,
  leadOf,
  dutyExperience,
  memberBonus,
  offerGift,
  wear,
  remember,
  giftHearts,
  training,
  top,
  thresholds,
  gates,
  bond,
  recordOf,
  side,
  chapter,
  levelOf,
  promoteMember,
  homeDefaults,
  quickMind,
} from '../src/companions.js'
import { DormPlan, berths, openItem, finishedNotes } from '../src/dormPlan.js'
import { memories, storyGraph, lineAt } from '../src/personalLines.js'
import { callSupport, autoSupport, flourish, moveText, rapidRate } from '../src/crewSupport.js'
import { Expedition } from '../src/fleetBattle.js'
import { StoryTrain } from '../src/storyTrain.js'
import { Pursuit } from '../src/huntBattle.js'
import { catchUp, dispatch, rehearsal } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'
const roundTrip = (s) => {
  const slot = new FleetSlot(null)
  assert(validFleet(s))
  assert(slot.persist(s))
  const next = slot.parse(slot.serialize())
  assert(!next.migrated && !next.problem)
  assert.deepEqual(next.value.run.data, s)
  return next.value.run.data
}
function greet(s, id, reply = 0) {
  s.copies[id] ||= 1
  assert(offerGift(s, id, memories[id].likes))
  assert(remember(s, id, reply))
  assert(assignLead(s, id))
}
test('0.9.0 unmodified release save keeps every train and network field, never writes over a future version', () => {
  const raw = readFileSync('tests/fixtures/rail-fleet-0.9.0.json', 'utf8')
  const old = JSON.parse(raw).run.data
  assert.equal(old.format, 8)
  const slot = new FleetSlot(null)
  const { value, migrated, sourceFormat } = slot.parse(raw)
  assert(migrated && sourceFormat === 8)
  const s = value.run.data
  assert.deepEqual(s, {
    ...expanded(old),
    format: 16,
    tempest: stormDefaults(),
    line: lineDefaults(old.network.legs),
    home: homeDefaults(),
    arena: freshLeague(),
  })
  assert.equal(migrateFleet(s), s)
  assert.deepEqual(roundTrip(s), s)
  const future = JSON.parse(raw)
  future.run.data.format = 17
  assert.equal(slot.parse(JSON.stringify(future)).problem, 'newer')
  assert(!validFleet(migrateFleet({ ...old, home: s.home })))
  assert(!validFleet({ ...s, home: undefined }))
})
test('80 original passengers, 160 permanent replies, 80 distinct supports, no unreachable or dangling scenes', () => {
  assert.equal(memories.length, 80)
  for (const key of ['name', 'title', 'item', 'call'])
    assert.equal(new Set(memories.map((m) => m[key])).size, 80, key)
  const moves = new Set(),
    lines = new Set()
  for (const m of memories) {
    const { id, likes, style } = m
    assert.equal(m.name, passengers[id].name)
    assert(flourish(id) >= 0 && flourish(id) < 12)
    moves.add(style + '-' + flourish(id))
    assert(!moveText(id).includes('undefined'))
    const intro = lineAt(id, storyGraph.start)
    assert.equal(intro.choices.length, 2)
    assert.equal(new Set(Object.values(m.text)).size, 7)
    for (const [i, c] of intro.choices.entries()) {
      const second = lineAt(id, c.to)
      const last = lineAt(id, second.next)
      for (const line of [intro, second, last]) {
        assert(line.text.length >= 5 && line.text.trim() === line.text, line.id)
        assert(!/[<>]/.test(line.text))
        lines.add(line.id)
      }
      assert(last.end && !last.choices && !last.next && c.label)
      const s = newFleet()
      s.copies[id] = 1
      assert(!remember(s, id, i))
      assert(!wear(s, id, true) && !assignLead(s, id))
      greet(s, id, i)
      assert.equal(bond(s, id), 8)
      assert.equal(giftHearts(id, likes), 8)
      assert.equal(memberBonus(s, id, false), 5)
      assert.equal(side(recordOf(s, id)), i)
      assert.equal(chapter(recordOf(s, id)), 1)
      assert(!remember(s, id, i) && !remember(s, id, 1 - i) && !remember(s, id, 2))
      assert(wear(s, id, false))
      assert(!wear(s, id, false))
      assert.equal(memberBonus(s, id, true), 0)
      dutyExperience(s, 1440)
      assert.equal(bond(s, id), 20)
      assert(remember(s, id, 2))
      assert(!remember(s, id, 2))
      assert.equal(recordOf(s, id).worn, false)
      assert.equal(side(recordOf(s, id)), i)
      const before = memberBonus(s, id, true)
      assert(wear(s, id, true))
      assert.equal(memberBonus(s, id, true) - before, 10)
      assert.equal(chapter(recordOf(s, id)), 2)
      assert.equal(side(recordOf(roundTrip(s), id)), i)
    }
  }
  assert.equal(lines.size, 400)
  assert.equal(moves.size, 80)
})
test('keepsakes only affect their owner, every item can be detached without stat drift', () => {
  for (const { id } of passengers) {
    const s = newFleet()
    s.copies[id] = 1
    const target = posts(s).find((t) => t.gun)
    if (target.person !== id) assert(assign(s, target.car, target.slot, id))
    const base = stats(s),
      before = efficiency(s, target, id)
    greet(s, id)
    assert.equal(efficiency(s, target, id) - before, 5)
    assert(stats(s).dps > base.dps)
    for (let j = 0; j < 3; j++) {
      assert(wear(s, id, false))
      assert.deepEqual(stats(s), base)
      assert(wear(s, id, true))
    }
  }
})
test('XP banks across three gates, no charge until a valid breakthrough, 30 levels over ten hours', () => {
  const s = newFleet()
  const id = 4
  assert.equal(top, 30)
  assert.equal(thresholds[top], 36000)
  assert.equal(thresholds[gates[0]], 900)
  greet(s, id)
  assert.deepEqual(
    dutyExperience(s, 899).levels.sort((a, b) => a - b),
    [0, 1, 4, 12],
  )
  assert.equal(leadOf(s).ready, 7)
  assert(!promoteMember(s, id))
  dutyExperience(s, 1)
  assert.equal(levelOf(recordOf(s, id)), 5)
  s.coins = 239
  assert(!promoteMember(s, id))
  assert.equal(s.coins, 239)
  s.coins = training.reduce((sum, t) => sum + t[2], 0)
  assert(promoteMember(s, id))
  assert.equal(memberBonus(s, id, true) - memberBonus(s, id, false), 6)
  assert.equal(quickMind(s, id), 0)
  dutyExperience(s, 1e9)
  assert.equal(recordOf(s, id).xp, 36000)
  assert.equal(bond(s, id), 100)
  assert.equal(levelOf(recordOf(s, id)), 15)
  assert(promoteMember(s, id))
  assert.equal(quickMind(s, id), 1)
  assert.equal(levelOf(recordOf(s, id)), 25)
  assert(promoteMember(s, id))
  assert.equal(levelOf(recordOf(s, id)), 30)
  assert.equal(leadOf(s).ready, 5)
  assert.equal(s.coins, 0)
  assert(!promoteMember(s, id))
  assert(!offerGift(s, id, 0))
  roundTrip(s)
})
test('existing room visits and letters count, gifts cannot be spammed, recalls never count as completed errands', () => {
  const s = newFleet(10),
    id = 3
  const wallet = s.coins
  s.visits[id] = 5
  assert.equal(bond(s, id), 4)
  assert(!offerGift(s, 54, 0) && !offerGift(s, id, -1) && !offerGift(s, id, 6))
  assert.deepEqual(offerGift(s, id, (memories[id].likes + 1) % 6), { points: 5, price: 0, favourite: false })
  assert(remember(s, id, 0) && assignLead(s, id))
  assert(!offerGift(s, id, 2))
  assert(sendTrip(s, 0, id))
  assert(!leadOf(s) && !wear(s, id, false))
  dutyExperience(s, 120)
  assert.equal(recordOf(s, id).xp, 0)
  assert(endTrip(s, id, true).recalled)
  assert.equal(recordOf(s, id).gift, 2)
  assert.equal(s.coins, wallet)
  assert.equal(leadOf(s).id, id)
  assert(sendTrip(s, 0, id))
  accrue(s, 10 + errands[0].ms)
  assert(endTrip(s, id).fresh)
  assert.equal(bond(s, id), 14)
  assert.equal(recordOf(s, id).gift, 0)
  const xp = recordOf(s, id).xp
  assert.equal(xp, 30)
  assert.equal(offerGift(s, id, memories[id].likes).price, 90)
  dutyExperience(s, 110)
  assert(!offerGift(s, id, 0))
  dutyExperience(s, 200, true)
  assert.equal(recordOf(s, id).xp, xp + 510)
  assert.equal(recordOf(s, id).gift, 0)
  s.coins = 89
  assert(!offerGift(s, id, 0))
  s.pilot.on = true
  s.pilot.jobs = 1
  dispatch(s)
  assert(s.trips.every((t) => t.id !== id))
  roundTrip(s)
})
test('all 80 active abilities cast once in every mode, preserve cargo and apply real effects', () => {
  const modes = [
    (s, event) => new Expedition(s, event),
    (s, event) => new Pursuit(s, 0, 1, event, false),
    (s, event) =>
      new StoryTrain(
        {
          state: { hp: 300, maxHp: 600 },
          elapsed: 0,
          enemies: [{ id: 1, kind: 'bug', hp: 1000, slow: 0, embers: [], attack: 1, exposed: 0 }],
          heal(n) {
            this.state.hp += n
          },
          hit(e, n) {
            e.hp -= n
          },
          castSupport(data) {
            event('support', data)
          },
        },
        s,
        () => {},
      ),
  ]
  for (const build of modes)
    for (const { id, style } of memories) {
      const s = newFleet()
      greet(s, id)
      let casts = 0
      const b = build(s, (kind, data) => {
        if (kind === 'support') {
          assert.equal(data.id, id)
          assert.equal(data.style, style)
          assert(!callSupport(b))
          casts++
        }
      })
      assert(!callSupport(b))
      if (b.game) b.game.elapsed = 7
      else b.time = 7
      if (b.hull) b.hull[0].hp /= 2
      else if (!b.game) b.hp /= 2
      const cargo = b.enemies.find((e) => e.section === 'cargo')
      if (cargo) b.focus = cargo.id
      const stored = cargo?.hp
      const first = b.enemies.find((e) => e.kind === 'queen') || b.enemies.find((e) => e.section !== 'cargo')
      first.hp = first.max = 1e5
      const before = first.hp,
        hp = b.hp,
        wait = first.attack || first.wait
      s.home.auto = false
      assert(!autoSupport(b))
      assert(callSupport(b))
      assert.equal(cargo?.hp, stored)
      if (style === 1) assert(b.shield > 0)
      else if (style === 2) assert(b.hp > hp)
      else if (style === 5) {
        assert(rapidRate(b) > 1)
        if (b.game) b.game.elapsed += 10
        else b.time += 10
        assert.equal(rapidRate(b), 1)
      } else assert(first.hp < before, b.constructor.name + id + first.section)
      if (style === 3) assert(first.slow >= 6)
      if (style === 6) assert(first.exposed >= 8)
      if (style === 7) assert((first.attack || first.wait) > wait)
      assert(!callSupport(b))
      s.home.auto = true
      assert(!autoSupport(b))
      assert.equal(casts, 1)
    }
})
test('signal and result gate casts, changing leads does not reset the cost, automatic support waits for a valid target', () => {
  const s = newFleet()
  greet(s, 0)
  const b = new Expedition(s)
  b.time = 7
  b.waiting = true
  assert(!callSupport(b))
  b.waiting = false
  const enemies = b.enemies
  b.enemies = []
  assert(!autoSupport(b))
  b.enemies = enemies
  assert(autoSupport(b))
  greet(s, 1)
  b.refit()
  assert(!autoSupport(b))
  const before = structuredClone(s.home)
  b.finish(false)
  assert.deepEqual(s.home, before)
  assert(!callSupport(b))
  b.start()
  assert(!b.usedSupport)
  for (let i = 0; i < 60 * 10; i++) b.tick(1 / 60)
  assert.equal(b.usedSupport.id, 1)
  b.finish(true)
  assert(b.result.duty.earned === 10)
  b.start()
  b.finish(false)
  assert(!callSupport(b))
})
test('rehearsal has no side effects and unbroken and segmented patrols grant the same XP without duplication', () => {
  const s = newFleet(1)
  greet(s, 0)
  s.pilot.on = true
  s.pilot.team = false
  s.auto = false
  s.home.crew[0].affection = 47
  const original = structuredClone(s)
  const prediction = rehearsal(s)
  assert.deepEqual(s, original)
  assert(prediction.win)
  const part = structuredClone(s)
  catchUp(part, 1 + dutyInterval)
  assert.equal(recordOf(part, 0).xp, Math.round(prediction.seconds))
  assert.equal(recordOf(part, 0).gift, 1)
  for (let i = 2; i <= 96; i++) catchUp(part, 1 + i * dutyInterval)
  catchUp(s, 1 + 96 * dutyInterval)
  assert.deepEqual(s.home, part.home)
  assert.equal(s.pilot.stats.wins, 96)
  const home = structuredClone(s.home)
  catchUp(s, 1 + 96 * dutyInterval)
  assert.deepEqual(s.home, home)
  roundTrip(s)
})
test('18 real positions swap, undo and redo including finish changes, discard and commit, locks follow completed stories', () => {
  const s = newFleet()
  const p = new DormPlan(s)
  assert(!p.arrange(s, -1, 1) && !p.arrange(s, 18, 1) && !p.arrange(s, 0, 9))
  assert(!p.tint(4) && !p.tint(0))
  assert(p.arrange(s, 0, 7))
  assert(p.arrange(s, 17, 1, 0))
  assert.equal(p.room.slots[0], 5)
  assert.equal(p.room.slots[17], 7)
  assert(p.tint(3))
  assert(p.step(false) && p.step(false))
  assert.equal(p.room.finish, 0)
  assert.equal(p.room.slots[0], 7)
  assert(p.step(true) && p.step(true))
  assert(p.arrange(s, 0, 0))
  assert(!p.step(true))
  assert.deepEqual(s.home.room, berths())
  for (let id = 0; id < 6; id++) {
    greet(s, id)
    s.home.crew[id].affection = 20
    assert(remember(s, id, 2))
    assert.equal(finishedNotes(s), id + 1)
    for (const [i, n] of [1, 2, 4, 6].entries()) assert.equal(openItem(s, 9 + i), id + 1 >= n)
  }
  for (let i = 1; i <= 12; i++) assert(p.arrange(s, i, i) || p.room.slots[i] === i)
  assert(p.commit(s))
  assert.deepEqual(s.home.room, p.room)
  p.arrange(s, 17, 0)
  assert.equal(s.home.room.slots[17], 7)
  roundTrip(s)
})
test('corrupted records, locked items, forged leads, unknown keys and partial upgrades never replace valid data', () => {
  const s = newFleet()
  greet(s, 0)
  const cases = [
    (h) => delete h.room,
    (h) => (h.seats[0] = 1),
    (h) => (h.seats[1] = 3),
    (h) => h.seats.pop(),
    (h) => delete h.auto,
    (h) => (h.auto = 1),
    (h) => (h.lead = -1),
    (h) => (h.lead = 1),
    (h) => (h.lead = 15),
    (h) => h.room.slots.pop(),
    (h) => (h.room.slots[0] = 12),
    (h) => (h.room.slots[0] = 0.5),
    (h) => (h.room.slots[0] = 13),
    (h) => (h.room.finish = -1),
    (h) => h.crew.pop(),
    (h) => h.crew.push(null),
    (h) => (h.crew[15] = h.crew[0]),
    (h) => (h.crew[0].xp = 36001),
    (h) => (h.crew[0].xp = -1),
    (h) => (h.crew[0].tier = 1),
    (h) => (h.crew[0].tier = 4),
    (h) => (h.crew[0].worn = 1),
    (h) => (h.crew[0].story = 0),
    (h) => (h.crew[0].story = 4),
    (h) => (h.crew[0].affection = 101),
    (h) => (h.crew[0].affection = -1),
    (h) => (h.crew[0].gift = 3),
    (h) => (h.crew[0].gift = -2),
    (h) => (h.hack = 1),
  ]
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  for (const change of cases) {
    const clone = structuredClone(s)
    change(clone.home)
    assert(!validFleet(clone), String(change))
    assert(!slot.persist(clone))
    assert.deepEqual(slot.snapshot(), s)
  }
})
test('every passenger can change their off-duty activity, keep the same post and return to it after a trip', () => {
  const s = newFleet()
  const before = structuredClone(s.cars)
  for (const { id } of passengers) {
    s.copies[id] ||= 1
    for (const room of [0, 1, 2]) {
      assert(arrange(s, room, id))
      assert.equal(company(s, room)[0], id)
      assert(swapActivity(s, room, id))
      assert.equal(company(s, room)[room === 1 ? 1 : 2], id)
      assert.equal(new Set(company(s, room)).size, 3)
      assert.deepEqual(s.cars, before)
      assert(validFleet(s))
    }
  }
  assert(sendTrip(s, 0, 79))
  assert(!swapActivity(s, 0, 79))
  assert(!company(s, 0).includes(79))
  endTrip(s, 79, true)
  assert.equal(company(roundTrip(s), 0)[2], 79)
})
