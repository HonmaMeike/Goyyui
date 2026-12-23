import { basePlan, bossHit, bossPay } from '../src/arena/league.js'
import { actions, Contest } from '../src/arena/match.js'
import { heads } from '../src/arena/catalog.js'
import { rival, series } from '../src/arena/opponent.js'
const n = Number(process.argv[2] || 920)
if (!Number.isSafeInteger(n) || n <= 0 || n > 100000)
  throw Error('Expected a positive sample count up to 100000')
const seed = series(678282),
  roll = () => Math.floor(seed() * 2 ** 32)
for (const grade of [0, 2, 5]) {
  for (const plan of ['balanced', 'random', 'head']) {
    const stats = { win: 0, loss: 0, draw: 0, timeout: 0, seconds: 0 }
    const heads = Array.from({ length: 8 }, () => [0, 0, 0])
    for (let i = 0; i < n; i++) {
      const p = plan === 'balanced' ? basePlan() : rival(roll(), grade)
      const m = new Contest(
        { grade, seed: roll(), tick: 0, tier: 0, mode: 'fair', auto: true, inputs: [] },
        p,
      )
      if (plan === 'head') m.command(1)
      m.update(60.05)
      const res = m.end
      stats[res.outcome]++
      stats.seconds += m.t
      stats.timeout += Number(res.expired)
      const a = heads[p.head]
      a[0]++
      a[1] += Number(res.outcome === 'win')
      a[2] += res.damage
    }
    console.log({
      grade,
      plan,
      ...stats,
      seconds: +(stats.seconds / n).toFixed(2),
      winrate: +((stats.win / n) * 100).toFixed(2),
    })
    if (plan === 'random') console.log('by model', heads.map(([n, w]) => Math.round((100 * w) / n)).join(' '))
  }
}

// Hold the gun cars, captain and progression constant. The second run adds
// one boost input 800 ms before each impact. Both runs use automatic fire.
function ring(head, level, dodge) {
  const m = new Contest(
    { mode: 'boss', grade: 0, level, tier: 0, bonus: 0, seed: 0, inputs: [], auto: true, tick: 0 },
    { ...basePlan(true), head },
  )
  while (m.active) {
    const { remaining, boost } = m.forge
    if (dodge && !boost && remaining > 0 && remaining <= 0.8) m.command(actions.boost)
    m.next()
  }
  return { ...m.end, coins: bossPay(m.end.damage, level), repairs: m.forge.recoveries }
}
const comparison = heads.map(({ name }, head) => {
  const idle = ring(head, 1, false)
  const timed = ring(head, 1, true)
  return {
    name,
    idle: idle.damage,
    idlePay: idle.coins,
    dodges: timed.dodges,
    timed: timed.damage,
    timedPay: timed.coins,
  }
})
console.table(comparison)
console.table(
  [1, 2, 5, 10, 20].map((level) => {
    const { damage, repairs, coins } = ring(0, level, false)
    return { level, incoming: [0, 1, 2].map((i) => bossHit(level, i)).join('/'), damage, repairs, coins }
  }),
)
