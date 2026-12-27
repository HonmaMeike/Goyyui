// Compare a player rotating combat cars who uses earned rewards between fights with a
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
import { policy, stock, useFuel, useRepair, alloyDiscount } from '../src/fleetSupply.js'
import { carIds, gunIds } from '../src/fleetCatalog.js'
import { pools, gearTickets, availableGear, gearStars, focusGear, supply, promote } from '../src/fleetGear.js'
import { availableGun, switchCar, allowedGuns } from '../src/loadout.js'
import { bestFit } from '../src/autoFit.js'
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
function invest(s, rand, allowSimulation, useStock, costs) {
  collect(s)
  if (allowSimulation) for (let i = 0; i < 3; i++) simulate(s, i)
  for (const id of ['welcome', 'morning']) trade(s, id, epoch)
  for (const { id } of goals) takeGoal(s, id)
  if (useStock) {
    while (s.freight.fuel) {
      const converted = useFuel(s, stats(s).perMin)
      if (!converted) break
      costs.converted += converted
    }
  }
  trade(s, 'express')
  while (trade(s, 'equipmentFive')) {
    // Use earned stars on gear first.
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
  // Rotate an armed car in for a support car when a suitable blueprint drops.
  for (const c of s.reserve.slice()) {
    if (!availableGun(s, c.id)) continue
    const out = s.cars.findLast((x) => x.id !== 'engine' && !allowedGuns(x.id).length)
    if (out) assert(switchCar(s, c.id, out.id))
  }
  bestFit(s)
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
      if (lv < engine.lv) {
        const price = slotPrice(lv)
        const alloy = useStock && s.freight.alloy >= stock.alloyCost
        const saved = alloy ? alloyDiscount(price) : 0
        choices.push({ car, slot, cost: price - saved, saved, alloy, weight: 1 })
      }
    }
    const best = choices
      .filter((x) => x.cost <= s.coins)
      .sort((a, b) => a.cost / a.weight - b.cost / b.weight)[0]
    if (!best) break
    assert(best.car ? upgradeSlot(s, best.car, best.slot, 1, best.alloy) : upgrade(s, 'engine'))
    costs.spent += best.cost
    costs.discount += best.saved || 0
    quickFit(s, 'engine')
  }
}
function trial({
  speed = 2,
  seed = 57,
  active = true,
  packs = false,
  useStock = false,
  minutes = [1, 3, 5, 10, 20, 30, 45, 60, 90, 120],
} = {}) {
  const rand = sample(seed),
    s = newFleet(epoch)
  Object.assign(s.pilot, { on: true, team: false, priority: active ? 'off' : 'even', reserve: 0 })
  s.speed = speed
  const costs = { spent: 0, converted: 0, discount: 0, repairs: 0 }
  const act = () => {
    if (active) invest(s, rand, packs, useStock, costs)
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
      if (useStock && b.hp > 0 && b.hp < 0.45 * b.kit.hp && useRepair(s, b)) costs.repairs++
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
      collected: s.cars.length + s.reserve.length,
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
      funds: s.coins + costs.spent,
      ...costs,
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
if (process.argv.includes('--supplies')) {
  // Upper bound from the price list, no ad requests, simulated views or ledger writes.
  // Excludes repair kits (no coin exchange). Assumes every fuel and alloy use
  // hits its maximum and all eligible absences reach the bonus ceiling.
  const ceiling = Object.entries(policy.placements)
    .flatMap(([key, rule]) => {
      const r = rule.reward
      const equivalent =
        (key === 'offline' ? rule.coinCap : r.coins || 0) +
        (r.fuel || 0) * stock.fuelCoinCap +
        ((r.alloy || 0) / stock.alloyCost) * stock.alloyCoinCap
      return Array(policy.enabled && rule.enabled ? rule.dailyLimit : 0).fill(equivalent)
    })
    .sort((a, b) => b - a)
    .slice(0, policy.dailyLimit)
    .reduce((v, n) => v + n, 0)
  console.log('Daily maximum coin equivalent excluding repair packs', ceiling)
  console.log(
    'Free play · no ads, no simulated packs, 2x, 7 seeds · funds include start and all upgrade costs',
  )
  for (const useStock of [false, true]) {
    const checkpoints = [...minutes, 90, 120]
    const rows = seeds.map((seed) => trial({ speed: 2, seed, useStock, minutes: checkpoints }))
    console.log(useStock ? 'Free fuel, alloy and manual repairs' : 'Coin-only upgrades, no supply items')
    console.table(
      checkpoints.map((min, i) =>
        Object.fromEntries(
          [
            'min',
            'best',
            'cars',
            'collected',
            'xp',
            'guns',
            'gear',
            'crew',
            'funds',
            'converted',
            'discount',
            'repairs',
          ].map((k) => [k, range(rows.map((series) => series[i][k]))]),
        ),
      ),
    )
    const hour = rows.map((series) => series[minutes.indexOf(60)])
    // Measure active slots separately from the garage. A full train should
    // still have room to progress towards the final rank and its four cars.
    const twoHours = rows.map((series) => series.at(-1))
    const unlocked = carIds.filter((id) => pools.car.rank(id) <= 2).length
    const share = (group) => Math.max(...group.map((r) => (100 * ceiling) / r.funds))
    console.log(
      'Daily ceiling / minimum free funds at 60 and 120 min',
      share(hour).toFixed(2) + '%',
      share(twoHours).toFixed(2) + '%',
    )
    assert(hour.every((r) => r.best >= 25 && r.xp >= ranks[2].xp && r.cars === 8 && r.collected >= unlocked))
    assert(twoHours.every((r) => r.best >= 35 && r.xp >= ranks.at(-1).xp && r.collected === carIds.length))
    // A full day's five optional rewards buy at most twelve minutes of
    // average early progress, including the less lucrative first hour.
    assert(share(hour) <= 20 && share(twoHours) <= 10, 'Review optional rewards before releasing')
  }
} else if (sweep) {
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
