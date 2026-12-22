// Compare a quick-fit player who uses earned rewards between fights with a
// captain who only sets the pilot at departure. No wallet or save overrides.
import {
  newFleet,
  accrue,
  collect,
  trade,
  buyCar,
  carPrice,
  upgrade,
  research,
  labPrice,
  stats,
  countCrew,
  goals,
  takeGoal,
  posts,
  recruit,
  simulate,
} from '../src/fleetState.js'
import { carIds, chassis } from '../src/fleetCatalog.js'
import { quickFit } from '../src/fleetFormations.js'
import {
  rankOf,
  carRank,
  experience,
  ranks,
  specialize,
  ceiling,
  carLimit,
  setWish,
} from '../src/fleetProgress.js'
import { assist, afterBattle } from '../src/fleetPilot.js'
import { Expedition } from '../src/fleetBattle.js'
import { validFleet } from '../src/fleetSave.js'
import assert from 'node:assert/strict'
const epoch = Date.UTC(2026, 11, 22)
function sample(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function invest(s, rand, allowSimulation) {
  collect(s)
  if (allowSimulation) for (let i = 0; i < 3; i++) simulate(s, i)
  for (const id of ['welcome', 'morning']) trade(s, id, epoch)
  for (const { id } of goals) takeGoal(s, id)
  while (trade(s, 'ten')) {
    // Convert every available bundle before counting complete ten-pulls.
  }
  while (s.tickets >= 10) recruit(s, 10, rand)
  for (const id of carIds) buyCar(s, id)
  quickFit(s, 'engine')
  // Set aside the next carriage price only after every car has two mounts.
  const goal = carIds.find((k) => !s.cars.some((c) => c.id === k) && carRank(k) <= rankOf(s))
  if (goal && s.cars.every((c) => c.lv >= 3) && s.coins < chassis[goal].price) return
  // Prefer inexpensive improvements and fill new mounts immediately.
  while (true) {
    const choices = []
    for (const c of s.cars) {
      if (c.lv < carLimit(s, c))
        choices.push({ car: c.id, cost: carPrice(c), score: carPrice(c) / (c.id === 'engine' ? 2 : 1) })
      if (c.lv >= 3) specialize(s, 'car', c.id, c.id === 'guard' ? 2 : 1)
    }
    for (const g of new Set(
      posts(s)
        .map((t) => t.gun)
        .filter(Boolean),
    )) {
      const n = posts(s).filter((t) => t.gun === g).length
      if (s.lab[g] < ceiling(s, 'gun', s.lab[g]))
        choices.push({ gun: g, cost: labPrice(s, g), score: labPrice(s, g) / Math.sqrt(n) })
      if (s.lab[g] >= 3) specialize(s, 'gun', g, 1)
    }
    const best = choices.filter((x) => x.cost <= s.coins).sort((a, b) => a.score - b.score)[0]
    if (!best) break
    assert(best.car ? upgrade(s, best.car) : research(s, best.gun))
    quickFit(s, 'engine')
  }
}
function trial({
  speed = 2,
  seed = 57,
  active = true,
  packs = false,
  minutes = [1, 3, 5, 10, 20, 30, 45, 60, 90, 120],
} = {}) {
  const rand = sample(seed),
    s = newFleet(epoch)
  Object.assign(s.pilot, { on: true, team: false, priority: active ? 'off' : 'even', reserve: 0 })
  s.speed = speed
  const act = () => {
    if (active) invest(s, rand, packs)
  }
  if (active) setWish(s, 79)
  act()
  let ticks = 0,
    settled = 0
  const b = new Expedition(s, (name) => {
    if (name !== 'result') return
    accrue(s, epoch + Math.trunc((ticks * 1000) / (60 * speed)), b.kit.perMin)
    afterBattle(b, true)
    act()
    settled++
  })
  const rows = []
  for (const min of minutes) {
    for (; ticks < min * 3600 * speed; ticks++) {
      assist(b)
      b.tick(1 / 60)
    }
    assert(validFleet(s))
    assert(s.cars.every((c) => c.lv <= s.cars[0].lv))
    rows.push({
      min,
      won: s.wins,
      best: s.best,
      loss: settled - s.wins,
      xp: experience(s),
      rank: ranks[rankOf(s)].name,
      cars: s.cars.length,
      lv: s.cars[0].lv,
      guns: stats(s).turrets.length,
      draws: s.draws,
      crew: countCrew(s),
      stars: s.stars,
      tickets: s.tickets,
      posts: posts(s).filter((t) => t.person !== null).length,
      coins: s.coins,
    })
  }
  return rows
}

// Running the exact 60 Hz simulation permits reproducible comparisons, not
// a promise about player progress. Reading menus has zero cost in this model.
const seeds = [5, 17, 28, 44, 57, 79, 80]
const minutes = [1, 5, 10, 20, 30, 60]
function range(values) {
  const lo = Math.min(...values),
    hi = Math.max(...values)
  return lo === hi ? String(lo) : lo + '–' + hi
}
const sweep = process.argv.includes('--sweep')
if (sweep) {
  for (const speed of [1, 2]) {
    const rows = seeds.map((seed) => trial({ speed, seed, packs: true, minutes }))
    console.log(
      speed +
        'x, free offers, one-time test packs, ten-pulls, saving for next carriage, ' +
        seeds.length +
        ' seeds',
    )
    console.table(
      minutes.map((min, i) =>
        Object.fromEntries(
          ['min', 'best', 'cars', 'guns', 'draws', 'crew', 'posts'].map((k) => [
            k,
            range(rows.map((series) => series[i][k])),
          ]),
        ),
      ),
    )
  }
} else {
  for (const opt of [{ speed: 1 }, { speed: 2, packs: true }, { speed: 2, active: false }]) {
    console.log('nominal speed and choices', opt)
    console.table(trial(opt))
  }
}
