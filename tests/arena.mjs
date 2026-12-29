import { legacyOf } from './catalog-fixture.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newFleet } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { FleetSlot, migrateFleet, validFleet } from '../src/fleetSave.js'
import { gunIds } from '../src/fleetCatalog.js'
import { advanceMain } from '../src/mainCannon.js'
import { combat, heads, types, support } from '../src/arena/catalog.js'
import { Contest, actions, protection, judge } from '../src/arena/match.js'
import { rival, series } from '../src/arena/opponent.js'
import { plus } from '../src/arena/desk.js'
import {
  lineOf,
  basePlan,
  linkage,
  eligible,
  enlist,
  tickCalendar,
  dayAt,
  daysLeft,
  applyResult,
  bossPay,
  bossHit,
  hz,
  limit,
  tierAt,
  rankOfHead,
  freeRolls,
  focusHead,
  recruitEngine,
} from '../src/arena/league.js'
const monday = Date.parse('2026-12-21T00:00:00+08:00')
const day = 86400000
const fleet = () => newFleet(monday)
const clone = (data) => JSON.parse(JSON.stringify(data))
const enter = (s, mode = 'fair', seed = 753, stamp = monday) => {
  const t = enlist(s, mode, seed, stamp)
  assert(t)
  return new Contest(t, mode === 'fair' ? s.arena.plan : s.arena.owned)
}
function record(s, mode, outcome, damage = 3000, when = monday) {
  const t = enlist(s, mode, 27, when)
  const r = applyResult(s, t, { outcome, damage })
  assert(r)
  assert(validFleet(s))
  return r
}
test('migration preserves existing equipment, passengers, homes and radio progress and yields a playable roster', () => {
  const { arena, line, tempest, ...fresh } = fleet()
  const nine = { ...legacyOf(fresh), format: 9 }
  for (const v of [nine, '0.4', '0.5', '0.6', '0.7.0', '0.7.1', '0.7.2', '0.7.3', '0.8.0', '0.9.0']) {
    const original =
      typeof v === 'string'
        ? JSON.parse(readFileSync(new URL('./fixtures/rail-fleet-' + v + '.json', import.meta.url))).run.data
        : v
    const before = clone(original)
    const s = migrateFleet(original)
    assert(validFleet(s))
    assert.equal(s.format, 17)
    assert.deepEqual(s.arena, arena)
    assert.deepEqual(before, original)
    if (original === nine) assert.deepEqual(s, { ...fresh, format: 17, arena, line, tempest })
    assert.deepEqual(migrateFleet(s), s)
    for (const mode of ['fair', 'peak', 'boss']) {
      const one = clone(s)
      const m = enter(one, mode)
      assert(validFleet(one))
      m.update(60.1)
      assert(applyResult(one, m.ticket, m.end))
      assert(validFleet(one))
      for (const k of ['cars', 'lab', 'gear', 'network', 'copies', 'home']) assert.deepEqual(one[k], s[k])
    }
  }
})

test('eight inseparable main weapons and all sixteen turrets have legal positions, support has no gun', () => {
  assert.equal(types.length, 8)
  assert.equal(new Set(heads.map((h) => h.name)).size, 8)
  assert.equal(new Set(types.map((h) => h.name)).size, 8)
  assert.deepEqual(combat.flatMap((c) => c.allowed).sort(), [...gunIds].sort())
  assert.equal(support.length, 10)
  const s = fleet(),
    p = s.arena.owned
  for (const choice of [{ head: 7 }, { captain: 79 }, { coach: 'medic' }, { first: 'orbit' }]) {
    assert(!eligible(s, { ...p, ...choice }))
    assert(eligible(s, { ...p, ...choice }, true))
  }
  for (const choice of [
    { head: 8 },
    { captain: 80 },
    { first: 'frost', second: 'acid' },
    { position: 3 },
    { coach: 'guard' },
  ]) {
    assert(!eligible(s, { ...p, ...choice }, true))
  }
  for (const c of support)
    for (let position = 0; position < 3; position++) {
      const a = lineOf({ ...basePlan(), coach: c.id, position })
      assert.equal(a[position].gun, null)
      const link = linkage(a)
      assert.equal(link.bonus, position === 1 ? 30 : 50)
    }
})
test('seeded local AI creates legal, diverse player profiles and the same result across frame rates', () => {
  const rng = series(46298321),
    styles = new Set(),
    engines = new Set()
  for (let i = 0; i < 180; i++) {
    const seed = Math.floor(rng() * 2 ** 32)
    const grade = i % 6
    const bot = rival(seed, grade)
    assert.deepEqual(rival(seed, grade), bot)
    assert(eligible(null, bot, true))
    styles.add(bot.style)
    engines.add(bot.head)
    if (i >= 32) continue
    const t = { auto: true, tick: 0, inputs: [], seed, grade, bonus: 0, tier: 0, mode: 'fair', level: 1 }
    const a = new Contest(clone(t), basePlan())
    const b = new Contest(clone(t), basePlan())
    a.update(63)
    for (let j = 0; j < 600 && !b.end; j++) b.update(0.105)
    assert.deepEqual(a.end, b.end)
    assert.deepEqual(a.us.hp, b.us.hp)
    assert.deepEqual(a.them.hp, b.them.hp)
    assert(a.end.elapsed > 0 && a.end.elapsed <= 60)
  }
  assert.equal(styles.size, 5)
  assert.equal(engines.size, 8)
})
test('fair duel ignores permanent investment, peak and the foundry lock owned upgrades at entry', () => {
  const a = fleet(),
    b = fleet()
  b.cars[0].lv = 64
  b.arena.engines[0] = 8
  b.lab.rocket = 4
  for (const s of [a, b]) {
    const m = enter(s)
    m.update(61)
    assert.equal(m.us.power, 1)
    assert.equal(m.us.p.rank, 0)
    assert.deepEqual([m.ticket.bonus, m.ticket.level], [0, 1])
    applyResult(s, m.ticket, m.end)
  }
  assert.deepEqual(a.arena.logs, b.arena.logs)
  for (const mode of ['boss', 'peak']) {
    const s = clone(b),
      m = enter(s, mode)
    assert(m.us.power > 1 && m.us.p.rank === 3)
    s.cars[0].lv = 65
    const copy = new Contest(clone(m.ticket), s.arena.owned)
    assert.deepEqual(copy.us.max, m.us.max)
    assert.equal(copy.ticket.level, 64)
  }
})
test('same-tick orders survive suspension, unlocking focus preserves manual fire and inputs replay silently', () => {
  const s = fleet()
  const m = enter(s)
  assert(!m.command(actions.boost))
  assert(!m.command(actions.fire))
  assert(m.command(actions.manual))
  assert(m.command(2))
  assert(m.command(1))
  assert.deepEqual(m.ticket.inputs, [[0, 65]])
  m.update(1.4)
  assert(m.us.locked && !m.auto)
  assert.equal(m.us.shots, 0)
  m.command(actions.release)
  m.command(actions.fire)
  assert(validFleet(s))
  const notices = []
  const restore = new Contest(clone(m.ticket), s.arena.plan, (k) => notices.push(k))
  assert.deepEqual(notices, [])
  for (const round of [m, restore]) {
    round.update(0.1)
    assert(!round.us.locked && !round.auto)
    assert.equal(round.us.shots, 1)
    round.command(actions.auto)
    round.update(60)
  }
  assert.deepEqual(m.end, restore.end)
  assert.deepEqual(m.us.hp, restore.us.hp)
  assert.deepEqual(m.them.hp, restore.them.hp)
  assert(!m.command(1))
  assert(!enlist(s, 'peak', 1, monday))
  const result = applyResult(s, m.ticket, m.end)
  assert(result)
  assert.equal(applyResult(s, m.ticket, m.end), null)
  assert.equal(s.arena.logs.length, 1)
  assert(validFleet(s))
})
test('destroying active gun cars lowers protection, simultaneous kills resolve to a draw', () => {
  const s = fleet(),
    m = enter(s)
  assert.equal(protection(m.us), 70)
  m.us.hp[1] = 0
  assert.equal(protection(m.us), 0)
  assert.equal(m.us.hp.length, s.cars.length)
  m.us.hp[2] = 0
  assert.equal(protection(m.us), 0)
  assert.equal(judge(m.us, m.them), 'loss')
  assert.equal(judge(m.them, m.us), 'win')
  for (const side of m.sides) m.later(1 / hz, side, 0, 'aux', 1e6, 1)
  m.update(1 / hz)
  assert.equal(m.end.outcome, 'draw')
  assert.equal(m.us.hp[0] + m.them.hp[0], 0)
  assert.deepEqual([m.us.damage, m.them.damage], [m.them.max[0], m.us.max[0]])
})
test('foundry runs exactly 1,800 ticks, cycles three telegraphed attacks and survives all incoming fire', () => {
  const s = fleet(),
    events = []
  const m = enter(s, 'boss')
  m.send = (kind, detail) => events.push([kind, detail.kind])
  for (const cmd of [1, 4, actions.release]) assert(!m.command(cmd))
  m.update(59)
  assert(!m.end)
  assert(m.us.damage > 0 && m.forge.exposed > 0)
  assert(m.forge.recoveries >= 1)
  assert.deepEqual(
    events.filter(([k]) => k === 'warning').map((e) => e[1]),
    [0, 1, 2, 0, 1, 2, 0, 1],
  )
  assert.deepEqual(
    events.filter(([k]) => k === 'strike').map((e) => e[1]),
    [0, 1, 2, 0, 1, 2, 0, 1],
  )
  assert.equal(m.forge.hits, 8)
  m.update(1)
  assert.equal(m.tick, limit)
  assert.deepEqual([m.left, m.end.outcome, m.end.expired, m.t], [0, 'time', true, 60])
  assert(m.end.damage > m.us.max[0])
  assert.equal(
    m.end.damage,
    m.us.done.reduce((n, d) => n + d, 0),
  )
  assert(bossHit(10, 0) > bossHit(1, 0))
  assert(bossPay(5500, 10) > bossPay(5500, 1))
})
test('boost timing avoids the telegraphed strike, keeps a cooldown and works after reload', () => {
  const s = fleet(),
    m = enter(s, 'boss')
  m.update(4.15)
  assert(m.forge.warn > 0)
  assert(m.command(actions.boost))
  m.update(0.28)
  assert(!m.command(actions.boost))
  assert(validFleet(s))
  const copy = new Contest(clone(m.ticket), s.arena.owned)
  for (const battle of [m, copy]) {
    battle.update(1)
    assert.equal(battle.forge.miss, 1)
    assert.equal(battle.forge.hits, 0)
    assert(battle.forge.open > 0 && battle.forge.boost > 0)
    assert.equal(battle.us.hp[0], battle.us.max[0])
    battle.update(61)
  }
  assert.deepEqual(m.end, copy.end)
  assert.deepEqual(m.us.hp, copy.us.hp)
})

test('calendar rolls at UTC+8 midnight, protects pending results, and never reopens a past reward day', () => {
  const s = fleet(),
    a = s.arena
  assert.equal(dayAt(monday - 1) + 1, dayAt(monday))
  record(s, 'peak', 'win')
  assert.equal(daysLeft(a, 'peak'), 7)
  record(s, 'fair', 'win')
  record(s, 'boss', 'time', 4200)
  const score = a.fair.score
  const t = enlist(s, 'boss', 33, monday)
  assert(!tickCalendar(a, monday + 8 * day))
  assert.equal(a.peak.win, 1)
  assert.equal(applyResult(s, t, { outcome: 'time', damage: 4200 }).coins, 0)
  assert(tickCalendar(a, monday + day))
  assert(!tickCalendar(a, monday - day))
  assert.equal(a.paid, 0)
  assert.equal(a.daily, 0)
  assert.equal(a.best, 4200)
  assert.equal(a.fair.score, score)
  assert(tickCalendar(a, monday + 7 * day))
  assert.equal(a.peak.win, 0)
  assert.equal(a.weekly, 0)
  assert(tickCalendar(a, monday + 29 * day))
  assert.equal(a.fair.score, 0)
  assert.equal(a.record, score)
  assert(validFleet(s))
})
test('payouts use the highest daily entitlement, cap safely and never reward withdrawals or duplicated commits', () => {
  const s = fleet()
  const before = s.coins
  const cash = (damage, when) => record(s, 'boss', 'time', damage, when).coins
  assert.equal(cash(4800), 300)
  assert.equal(cash(4800), 0)
  assert.equal(cash(1600), 0)
  assert.equal(cash(6400), 100)
  assert.equal(record(s, 'boss', 'retreat', 7500).coins, 0)
  assert.equal(s.coins - before, 400)
  assert.equal(s.arena.best, 6400)
  assert.equal(s.arena.bossRuns, 4)
  assert.equal(cash(4800, monday + day), 300)
  s.coins = Number.MAX_SAFE_INTEGER - 2
  assert.equal(cash(8200, monday + day), 2)
  assert.equal(cash(9200, monday + day), 0)
  assert.equal(s.coins, Number.MAX_SAFE_INTEGER)
  assert(validFleet(s))
})
test('real matches award two starter permits then three a week, the fifth non-target roll is guaranteed', () => {
  const s = fleet(),
    a = s.arena
  for (let i = 0; i < 7; i++) {
    const m = enter(s, 'fair', 87 + i)
    assert(!recruitEngine(a))
    assert(!focusHead(a, 3))
    if (!i) m.retire()
    else m.update(60)
    const r = applyResult(s, m.ticket, m.end)
    assert.equal(r.pulls, i === 0 || i === 6 ? 0 : 1)
  }
  assert.equal(a.played, 6)
  assert.equal(a.weekly, 3)
  assert.equal(freeRolls(a), 5)
  assert(focusHead(a, 7))
  for (let i = 0; i < 4; i++) {
    assert.equal(recruitEngine(a, () => 0).id, 0)
    assert.equal(a.miss, i + 1)
    assert(validFleet(s))
  }
  assert(focusHead(a, 3))
  assert.equal(recruitEngine(a, () => 0).id, 3)
  assert.equal(a.miss, 0)
  assert.equal(recruitEngine(a), null)
  assert.equal(record(s, 'boss', 'time', 3400, monday + 7 * day).pulls, 1)
  assert.equal(freeRolls(a), 1)
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8].map(rankOfHead), [0, 0, 1, 1, 2, 2, 2, 2, 3])
})
test('a loss at the score floor shows zero and round-trips without changing the battle log', () => {
  const s = fleet()
  for (const mode of ['fair', 'peak']) {
    for (const outcome of ['loss', 'draw', 'retreat']) {
      const r = record(s, mode, outcome, 0)
      assert.equal(r.delta, 0)
      assert.equal(plus(r.delta), '0')
      assert.equal(r.score, 0)
      assert.deepEqual(clone(s.arena.logs), s.arena.logs)
    }
    assert.equal(plus(record(s, mode, 'win').delta), '+30')
    assert.equal(plus(record(s, mode, 'loss').delta), '-12')
    assert.equal(record(s, mode, 'loss').score, 6)
    assert.equal(record(s, mode, 'loss').delta, -6)
    assert.equal(record(s, mode, 'loss').delta, 0)
  }
  assert.equal(plus(-0), '0')
})
test('a complete collection cannot roll more copies, seasonal score caps the title not the points', () => {
  const s = fleet(),
    a = s.arena,
    next = series(22)
  let when = monday
  for (let week = 0; week <= 21; week++) {
    when = monday + week * 7 * day
    for (let i = 0; i < 5; i++) record(s, 'fair', 'win', 2000, when)
    while (freeRolls(a)) {
      assert(recruitEngine(a, next))
      assert(validFleet(s))
    }
  }
  assert.deepEqual(a.engines, new Array(8).fill(8))
  assert.equal(a.target, -1)
  assert.equal(a.logs.length, 12)
  for (let i = 0; i < 20; i++) record(s, 'fair', 'win', 3000, when)
  assert.equal(tierAt(a.fair.score), 5)
  const points = a.fair.score
  const loss = record(s, 'fair', 'retreat', 0, when)
  assert.equal(loss.delta, -22)
  assert.equal(loss.pulls, 0)
  assert.equal(a.fair.score, points - 22)
  assert.equal(a.fair.top, points)
  assert.equal(recruitEngine(a), null)
  assert(validFleet(s))
})
test('bad seeds, invalid ownership, forged outcomes and corrupted or reordered input masks fail validation', () => {
  const s = fleet()
  for (const value of [-1, NaN, Infinity, 1.5, 4294967296, null]) assert.equal(enlist(s, 'fair', value), null)
  assert.equal(enlist(s, 'prototype', 1), null)
  const m = enter(s)
  m.command(actions.manual)
  m.update(0.8)
  assert(validFleet(s))
  const bad = (edit) => {
    const v = clone(s)
    edit(v.arena, v.arena.pending)
    assert(!validFleet(v), String(edit))
  }
  bad((a) => (a.engines[0] = 0))
  bad((a) => (a.engines[7] = 1))
  bad((a) => (a.owned.head = 1))
  bad((a) => (a.owned.first = 'orbit'))
  bad((a) => (a.owned.captain = 80))
  bad((a) => (a.target = 10))
  bad((a, p) => (p.level = 5))
  bad((a, p) => (p.tick = limit))
  bad((a, p) => (p.grade = 3))
  bad((a, p) => (p.outcome = 'win'))
  bad(
    (a, p) =>
      (p.inputs = [
        [0, 5],
        [0, 8],
      ]),
  )
  bad((a, p) => (p.inputs = [[25, 8]]))
  for (const mask of [-1, 0, 6, 7, 16, 96, 99, 32768]) bad((a, p) => (p.inputs = [[1, mask]]))
  bad((a, p) => {
    p.mode = 'boss'
    p.inputs = [[1, 1]]
  })
})

test('the full 60 s command stream fits a real fleet save even if the player acts every frame', () => {
  const s = fleet(),
    m = enter(s, 'boss'),
    slot = new FleetSlot(null)
  for (let tick = 0; tick < limit; tick++) {
    assert(m.command(tick % 2 ? actions.manual : actions.auto))
    if (tick < limit - 1) m.next()
  }
  assert.equal(s.arena.pending.inputs.length, 1800)
  assert(slot.persist(s))
  const restored = slot.parse(slot.serialize()).value.run.data
  assert.deepEqual(restored.arena, s.arena)
  const copy = new Contest(restored.arena.pending, restored.arena.owned)
  copy.next()
  m.next()
  assert.deepEqual(m.end, copy.end)
  const raw = JSON.parse(slot.serialize())
  raw.run.data.arena.pending.inputs.push([limit, actions.auto])
  assert(!slot.parse(JSON.stringify(raw)).value)
})

test('all eight owned engines power the cruise main weapon while retaining the saved side guns', () => {
  for (let k = 0; k < 8; k++) {
    const s = fleet()
    const before = clone(s.cars)
    if (k) {
      record(s, 'boss', 'time')
      focusHead(s.arena, k)
      recruitEngine(s.arena, () => (k + 0.02) / 8)
      s.arena.owned.head = k
    }
    const events = []
    const b = new Expedition(s, (key, data) => events.push([key, data]))
    b.hp = b.kit.hp * 0.5
    const e = b.enemies[0]
    assert(e)
    e.max = e.hp = 12000
    b.focus = e.id
    for (const cannon of b.cannons.values()) cannon.reload = 1
    assert(b.use('pulse'))
    assert(!b.use('pulse'))
    assert.equal(e.hp, e.max)
    const span = types[k].wind + types[k].travel
    advanceMain(b, span - 0.001)
    assert.equal(e.hp, e.max)
    advanceMain(b, 0.001)
    assert.equal(events.filter(([key]) => key === 'salvoHit').length, 1)
    assert(e.hp < e.max)
    assert.equal(events.find(([key]) => key === 'pulse')[1].target, e)
    if (k === 0) assert([...b.cannons.values()].every((c) => c.reload === 0.7))
    if (k === 1) assert(b.shield > 0)
    if (k === 2) assert(e.exposed > 0)
    if (k === 3) assert(e.slow > 0)
    if (k === 4) assert(e.embers.length)
    if (k === 5) assert(e.max - e.hp > b.kit.pulse)
    if (k === 6) assert(b.hp > b.kit.hp * 0.5)
    assert.deepEqual(s.cars, before)
    assert(validFleet(s))
  }
})

test('ring drive is exclusive to new boss runs, with no change in pre-1.3 replays or ranked action masks', () => {
  for (const mode of ['fair', 'peak', 'boss']) {
    const s = fleet(),
      m = enter(s, mode)
    if (mode === 'boss') {
      assert(m.drive)
      delete m.ticket.drive
    } else assert(!m.drive)
    const old = new Contest(m.ticket, s.arena.owned)
    assert.equal(old.drive, null)
    assert(!old.command(actions.awaken))
    old.update(27)
    assert(validFleet(s))
    const restored = new Contest(clone(old.ticket), s.arena.owned)
    assert.equal(restored.drive, null)
    old.update(61)
    restored.update(61)
    assert.deepEqual(old.end, restored.end)
    if (mode === 'boss') {
      assert(old.us.damage > 0)
      assert.deepEqual(old.ticket.inputs, [])
    }
  }
})
test('manual ring awakening shares a tick with a boost and survives an exact silent replay on all eight engines', () => {
  for (let i = 0; i < 8; i++) {
    const s = fleet()
    if (i) {
      s.arena.serial = s.arena.played = s.arena.grants = 1
      s.arena.engines[i] = 1
      s.arena.owned.head = i
    }
    s.tempest.auto = 0
    const m = enter(s, 'boss')
    assert.equal(m.ticket.drive, 0)
    assert(!m.command(actions.awaken))
    m.update(19)
    assert.equal(m.drive.charge, 100)
    assert.equal(m.drive.ultimates, 0)
    assert(m.command(actions.awaken))
    assert(m.command(actions.boost))
    assert.equal(m.ticket.inputs.at(-1)[1], actions.awaken | actions.boost)
    assert(validFleet(s), 'boss ticket ' + i)
    m.update(0.86)
    assert.equal(m.drive.cast.k, i)
    assert(!m.command(actions.awaken))
    const emitted = []
    const r = new Contest(clone(m.ticket), s.arena.owned, (k) => emitted.push(k))
    assert.deepEqual(emitted, [])
    assert.deepEqual(r.drive, m.drive)
    assert.deepEqual(r.us.hp, m.us.hp)
    m.update(43)
    r.update(43)
    assert(m.drive.bonus > 0)
    assert.deepEqual(r.drive, m.drive)
    assert.deepEqual(r.end, m.end)
    assert.equal(m.drive.ultimates, 1)
    assert.equal(m.end.elapsed, 60)
  }
})
test('automatic ring awakenings use their ticket setting and cannot add targeting bits to boss orders', () => {
  const s = fleet()
  const m = enter(s, 'boss')
  assert.equal(m.ticket.drive, 1)
  const blasts = []
  m.send = (name) => {
    if (name === 'awaken') blasts.push(m.forge.open)
  }
  m.update(53)
  assert(blasts.length >= 2 && blasts.every((n) => n > 0))
  const a = m.ticket
  assert(validFleet(s))
  for (const field of [-1, null, 3, '1', false]) {
    a.drive = field
    assert(!validFleet(s))
  }
  a.drive = 1
  for (const mode of ['fair', 'peak']) {
    a.mode = mode
    assert(!validFleet(s))
  }
  a.mode = 'boss'
  for (const mask of [4096 | 1, 4096 | 256, 4096 | 96, 8192]) {
    a.inputs = [[0, mask]]
    assert(!validFleet(s))
  }
  a.inputs = [[2, actions.awaken]]
  assert(validFleet(s))
  const attempt = new Contest(clone(a), s.arena.owned)
  assert.deepEqual(attempt.drive, m.drive)
  assert.equal(attempt.us.damage, m.us.damage)
})
