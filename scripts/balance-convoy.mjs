// Run the same seeds on three actual consist sizes. The legacy comparison
// in balance-arena.mjs exercises pre-1.2 tickets, which have no convoy.
import assert from 'node:assert/strict'
import { heads } from '../src/arena/catalog.js'
import { bossPay, enlist, recruitEngine, tickCalendar } from '../src/arena/league.js'
import { actions, Contest } from '../src/arena/match.js'
import { newFleet } from '../src/fleetState.js'
import { quoteUpgrade, commitUpgrade } from '../src/quickUpgrade.js'
import { huntTrain } from '../tests/hunt-fixture.mjs'

const n = Number(process.argv[2] || 128)
assert(Number.isInteger(n) && n > 0 && n <= 10000, 'Expected 1 to 10000 trials per cell')
const now = Date.UTC(2026, 11, 26, 8)
const fresh = () => newFleet(now)

function trial(s, mode, seed) {
  const ticket = enlist(s, mode, seed, now)
  assert(ticket.convoy && ticket.auto)
  // Every run starts from the unchanged train. No results, season rewards
  // or balances from the previous fight are folded into the next fight.
  s.arena.pending = null
  return new Contest(ticket)
}

function duel(formation, mode, grade) {
  const s = structuredClone(formation)
  tickCalendar(s.arena, now)
  s.arena[mode].score = 100 * grade
  const results = { win: 0, draw: 0, loss: 0 }
  let total = 0,
    damage = 0,
    low = 60,
    high = 0
  for (let i = 0; i < n; i++) {
    const battle = trial(s, mode, Math.imul(i, 0x9e3779b1) >>> 0)
    assert.equal(battle.ticket.grade, grade)
    assert.equal(battle.them.hp.length, battle.us.hp.length)
    battle.update(61)
    assert(Object.hasOwn(results, battle.end.outcome))
    results[battle.end.outcome]++
    total += battle.t
    damage += battle.us.damage
    assert(Number.isFinite(damage))
    low = Math.min(low, battle.t)
    high = Math.max(high, battle.t)
  }
  return {
    cars: s.cars.length,
    mode,
    grade,
    ...results,
    winRate: ((100 * results.win) / n).toFixed(1) + '%',
    meanTime: +(total / n).toFixed(2),
    meanDamage: Math.round(damage / n),
    minimum: +low.toFixed(2),
    maximum: +high.toFixed(2),
  }
}

// Keep the same three cars, guns and crew. One fixed seed and three
// control patterns make the main gun and the timing bonus measurable.
function ring(head, evade, upgrade) {
  const s = fresh()
  if (head) {
    s.arena.grants = 1
    assert.equal(recruitEngine(s.arena, () => (head + 0.5) / heads.length).id, head)
    s.arena.owned.head = head
  }
  if (upgrade) assert(commitUpgrade(s, quoteUpgrade(s, { reserve: '25%' })))
  const battle = trial(s, 'boss', 0)
  while (battle.active) {
    const { remaining, boost } = battle.forge
    if (evade && !boost && remaining > 0 && remaining <= 0.8) battle.command(actions.boost)
    battle.next()
  }
  const { damage, dodges } = battle.end
  return { damage, dodges, pay: bossPay(damage, battle.ticket.level) }
}

console.table(
  heads.map(({ name }, head) => {
    const idle = ring(head, false, false),
      dodge = ring(head, true, false),
      improved = ring(head, true, true)
    return {
      name,
      idle: idle.damage,
      dodge: dodge.damage,
      dodges: dodge.dodges,
      pay: dodge.pay,
      afterUpgrade: improved.damage,
      upgradedPay: improved.pay,
    }
  }),
)
const rows = []
for (const s of [fresh(), huntTrain(7), huntTrain(15)])
  for (const mode of ['fair', 'peak']) for (const grade of [0, 5]) rows.push(duel(s, mode, grade))
console.table(rows)
console.log('Total simulated duels', rows.length * n)
