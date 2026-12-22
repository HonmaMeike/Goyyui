// Compare a quick-fit player who uses earned rewards between fights with a
// captain who only sets the pilot at departure. No wallet or save overrides.
import {
  newFleet,
  accrue,
  collect,
  trade,
  carPrice,
  upgrade,
  upgradeSlot,
  slotPrice,
  stats,
  countCrew,
  goals,
  takeGoal,
  posts,
  recruit,
  simulate,
} from '../src/fleetState.js'
import { gunIds } from '../src/fleetCatalog.js'
import { pools, gearTickets, availableGear, gearStars, focusGear, supply, promote } from '../src/fleetGear.js'
import { quickFit } from '../src/fleetFormations.js'
import { rankOf, experience, ranks, specialize, carLimit, setWish } from '../src/fleetProgress.js'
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
  while (gearTickets(s)) {
    const next = (kind) => pools[kind].ids.find((id) => !gearStars(s, kind, id) && availableGear(s, kind, id))
    const kind = next('car')
      ? 'car'
      : next('gun')
        ? 'gun'
        : s.gear.car.draws <= s.gear.gun.draws
          ? 'car'
          : 'gun'
    focusGear(s, kind, next(kind) || (kind === 'car' ? 'guard' : 'rocket'))
    assert(supply(s, kind, 1, rand))
  }
  quickFit(s, 'engine')
  // Put duplicate cards into their own chassis/gun, then improve specific
  // hardpoints in order of cost. The locomotive raises all their caps.
  while (true) {
    for (const c of s.cars) {
      while (promote(s, 'car', c.id)) quickFit(s, c.id)
      if (c.lv >= 3) specialize(s, 'car', c.id, c.id === 'guard' ? 2 : 1)
    }
    for (const gun of gunIds) {
      while (promote(s, 'gun', gun)) {
        /* apply every earned star */
      }
      if (s.lab[gun] >= 3) specialize(s, 'gun', gun, 1)
    }
    const engine = s.cars[0]
    const choices = []
    if (engine.lv < carLimit(s, engine)) choices.push({ cost: carPrice(engine), weight: 2 })
    for (const { car, slot, gun } of posts(s)) {
      if (!gun) continue
      const lv = s.gear.levels[car][slot]
      if (lv < engine.lv) choices.push({ car, slot, cost: slotPrice(lv), weight: 1 })
    }
    const best = choices
      .filter((x) => x.cost <= s.coins)
      .sort((a, b) => a.cost / a.weight - b.cost / b.weight)[0]
    if (!best) break
    assert(best.car ? upgradeSlot(s, best.car, best.slot) : upgrade(s, 'engine'))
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
      gear: s.gear.gun.draws + s.gear.car.draws,
      maxStar: Math.max(...s.cars.slice(1).map((c) => c.lv)),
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
        'x, free offers, one-time test packs, ten-pulls, targeted gear pulls, ' +
        seeds.length +
        ' seeds',
    )
    console.table(
      minutes.map((min, i) =>
        Object.fromEntries(
          ['min', 'best', 'cars', 'guns', 'gear', 'maxStar', 'draws', 'crew', 'posts'].map((k) => [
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
