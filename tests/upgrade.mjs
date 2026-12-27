import test from 'node:test'
import assert from 'node:assert/strict'
import {
  newFleet,
  stats,
  upgrade,
  upgradeSlot,
  install,
  carPrice,
  slotPrice,
  sendTrip,
} from '../src/fleetState.js'
import { quoteUpgrade, commitUpgrade, protectedCoins } from '../src/quickUpgrade.js'
import { fieldExperience, dutyExperience, promoteMember } from '../src/companions.js'
import { partCost, promote } from '../src/fleetGear.js'
import { reserves } from '../src/fleetOrders.js'
import { validFleet, FleetSlot } from '../src/fleetSave.js'
import { rollCard, earnCopies } from './gear-fixture.mjs'
import { enlist } from '../src/arena/league.js'
import { Contest } from '../src/arena/match.js'
import { Expedition } from '../src/fleetBattle.js'
import { advanceMain } from '../src/mainCannon.js'
import { types } from '../src/arena/catalog.js'

const stamp = Date.UTC(2026, 11, 23, 8)
const fresh = () => newFleet(stamp)
function portable(s) {
  assert(validFleet(s))
  const slot = new FleetSlot(null)
  assert(slot.persist(s))
  assert.deepEqual(slot.parse(slot.serialize()).value.run.data, s)
}
function geared() {
  const s = fresh()
  s.wins = 1600
  s.coins = 2e6
  assert(rollCard(s, 'car', 'frost'))
  assert(rollCard(s, 'gun', 'plasma'))
  for (const kind of ['car', 'gun']) earnCopies(s, kind, 'frost', partCost(1, 11))
  dutyExperience(s, 60000)
  portable(s)
  return s
}
function equivalent(s, request) {
  const individual = structuredClone(s)
  const q = quoteUpgrade(s, request)
  assert.deepEqual(s, individual)
  assert(q.items.length)
  for (const { kind, id, index, before, after } of q.items) {
    for (let step = before; step < after; step++) {
      if (kind === 'engine') assert(upgrade(individual, id))
      if (kind === 'slot') assert(upgradeSlot(individual, id, index))
      if (kind === 'member') assert(promoteMember(individual, id))
      if (kind === 'gun' || kind === 'car') assert(promote(individual, kind, id))
    }
  }
  assert(commitUpgrade(s, q))
  assert.deepEqual(s, individual)
  assert.equal(q.balance, individual.coins)
  assert(!commitUpgrade(s, q))
  assert.deepEqual(s, individual)
  portable(s)
  return q
}

test('one order pays exactly for the advertised levels and opens real sockets without auto-equipping or drawing', () => {
  const s = fresh()
  const q = equivalent(s, { reserve: '25%' })
  assert.equal(s.coins, 651)
  assert.equal(s.cars[0].lv, 4)
  assert.equal(q.sockets, 0)
  assert.deepEqual(q.after, [145, 356, 336])
  assert.deepEqual(q.before, [105, 317, 245])
  assert.equal(s.gear.levels.guard[0], 4)
  assert.equal(s.gear.levels.engine[0], 1)
  equivalent(s, { scope: 'engine' })
  assert.equal(s.cars[0].lv, 5)
  assert.equal(quoteUpgrade(s, { scope: 'engine' }).items.length, 0)
})

test('whole-train spending follows traction, star materials, separate names, rank and promotion gates', () => {
  const s = geared()
  const old = structuredClone(s)
  assert(!quoteUpgrade(s, { scope: 'cars' }).items.length)
  const only = equivalent(s, { scope: 'gun', id: 'frost' })
  assert.equal(only.coins, 0)
  assert.equal(s.lab.frost, 12)
  assert.equal(s.gear.car.parts.frost, partCost(1, 11))
  assert.equal(s.cars.at(-1).lv, 1)
  equivalent(s, { scope: 'engine' })
  const body = equivalent(s, { scope: 'car', id: 'frost' })
  assert.equal(body.coins, 0)
  assert.equal(body.sockets, 0)
  assert.equal(s.cars.at(-1).lv, 12)
  equivalent(s, { scope: 'member', id: 12 })
  assert.equal(s.home.crew[12].tier, 3)
  assert.equal(s.home.crew[4].tier, 0)
  const next = equivalent(old, { scope: 'all' })
  assert(next.items.some((t) => t.kind === 'engine'))
  assert.equal(old.lab.frost, 12)
  assert.equal(old.cars.at(-1).lv, 12)
  assert.equal(next.cards, partCost(1, 11) * 2)
  assert.equal(old.gear.gun.draws, s.gear.gun.draws)
  assert.equal(old.gear.car.draws, s.gear.car.draws)
})
test('workshop can target one slot, one rack, all mounted slots, or one class only', () => {
  const s = fresh()
  s.coins = 80000
  assert(upgrade(s, 'engine', 4))
  earnCopies(s, 'car', 'guard', 2)
  assert(promote(s, 'car', 'guard', 2))
  assert(install(s, 'guard', 1, 'burst'))
  equivalent(s, { scope: 'slot', id: 'guard', index: 1 })
  assert.deepEqual(s.gear.levels.guard, [1, 5, 1, 1])
  equivalent(s, { scope: 'rack', id: 'guard' })
  assert.deepEqual(s.gear.levels.guard, [5, 5, 1, 1])
  assert(rollCard(s, 'car', 'sprayer'))
  assert.deepEqual(s.gear.levels.sprayer, [1, 1, 1, 1])
  equivalent(s, { scope: 'slots' })
  assert.deepEqual(s.gear.levels.sprayer, [5, 1, 1, 1])
  assert.equal(quoteUpgrade(s, { scope: 'slot', id: 'cargo', index: 3 }).items.length, 0)
  assert.equal(quoteUpgrade(s, { scope: 'bad' }), null)
})
test('a stale, altered or double-submitted order cannot make a partial purchase', () => {
  const s = geared()
  const initial = structuredClone(s)
  for (const key of ['balance', 'coins', 'sockets', 'cards']) {
    const q = quoteUpgrade(s)
    q[key]++
    assert(!commitUpgrade(s, q))
  }
  const q = quoteUpgrade(s)
  q.items[0].after++
  assert(!commitUpgrade(s, q))
  assert.deepEqual(s, initial)
  const real = quoteUpgrade(s)
  s.coins--
  const reduced = structuredClone(s)
  assert(!commitUpgrade(s, real))
  assert.deepEqual(s, reduced)
  assert(!commitUpgrade(s, quoteUpgrade(s, { reserve: 5000, scope: 'car', id: 'bad' })))
})
test('reserve protects the original balance, including locked resources and late saves', () => {
  const max = Number.MAX_SAFE_INTEGER
  for (const reserve of reserves) {
    const s = fresh()
    s.coins = 32561
    s.pilot.on = true
    s.pilot.reserve = reserve
    s.wins = 640
    s.freight.alloy = 120
    const before = structuredClone(s)
    const q = equivalent(s, {})
    assert.equal(q.request.reserve, reserve)
    assert(q.balance >= protectedCoins(before.coins, reserve))
    assert.deepEqual(s.freight, before.freight)
    assert.deepEqual(s.pilot, before.pilot)
    for (const coins of [1, 23, 111, 9999, max]) {
      const expected =
        typeof reserve === 'number'
          ? Math.min(coins, reserve)
          : Number((BigInt(coins) * BigInt(parseInt(reserve)) + 99n) / 100n)
      assert.equal(protectedCoins(coins, reserve), expected)
    }
  }
  const s = fresh()
  s.wins = 640
  s.coins = max
  const q = quoteUpgrade(s, { reserve: '10%' })
  assert(commitUpgrade(s, q))
  assert(s.cars[0].lv > 1000000)
  assert(Number.isSafeInteger(s.coins))
  assert.equal(
    max - s.coins,
    carPrice({ id: 'engine', lv: 1 }, s.cars[0].lv - 1) +
      s.cars.reduce((total, c) => total + slotPrice(1, s.gear.levels[c.id][0] - 1), 0),
  )
  portable(s)
})

test('bulk crew promotion skips trips and never rewrites a deployed arena ticket', () => {
  const s = fresh()
  s.coins = 120000
  dutyExperience(s, 60000)
  for (let i = 0; i < 20; i++) fieldExperience(s, 3, 30)
  assert(sendTrip(s, 0, 3))
  const pending = enlist(s, 'boss', 319, stamp)
  const old = structuredClone(pending)
  equivalent(s, { scope: 'crew' })
  assert.equal(s.home.crew[3].tier, 0)
  assert.equal(s.home.crew[1].tier, 3)
  assert.deepEqual(s.arena.pending, old)
  const recorded = new Contest(old),
    resume = new Contest(pending)
  recorded.update(61)
  resume.update(61)
  assert.deepEqual(resume.end, recorded.end)
})

test('charge improves rail damage and both duel sides without buffing turrets, healing or legacy replays', () => {
  const s = fresh(),
    kit = stats(s)
  assert.equal(kit.pulse, kit.dps * 1.55 * 1.5)
  const b = new Expedition(s)
  for (let n = 0; n < 400 && !b.enemies.length; n++) b.tick(1 / 60)
  assert(b.use('pulse'))
  assert.equal(b.mainRound.damage, kit.pulse)
  advanceMain(b, types[0].wind + types[0].travel)
  assert.equal(b.mainRound, null)
  for (const mode of ['fair', 'peak', 'boss']) {
    const ticket = enlist(fresh(), mode, 5637, stamp)
    for (const legacy of [false, true])
      for (const side of mode === 'boss' ? [0] : [0, 1]) {
        const fight = new Contest(ticket)
        if (legacy) fight.ticket = { ...ticket, convoy: undefined }
        const u = side ? fight.them : fight.us
        // Pure damage comparison before exposure or an armor interaction.
        u.power = u.health = 1
        u.cars = []
        u.pair = null
        if (!fight.ring) (side ? fight.us : fight.them).ward.fill(0)
        fight.resolve({ u, id: 1, type: 'main', n: 80, part: 0 })
        const charged = legacy ? 80 : mode === 'boss' ? 120 : 100
        assert.equal(u.damage, charged)
        fight.resolve({ u, id: 1, type: 'chain', n: 80, part: 2 })
        assert.equal(u.damage, charged * 2)
        fight.resolve({ u, id: 1, type: 'aux', n: 80, part: 1 })
        assert.equal(u.damage, charged * 2 + 80)
        u.hp[0] -= 200
        const hp = u.hp[0]
        fight.resolve({ u, id: 1, type: 'repair', n: 60 })
        assert.equal(u.hp[0], hp + 60)
      }
  }
})
