import { ownedCars, trainLimit, capacityOf, fits, availableGun, allowedGuns } from './loadout.js'
import { carIds, gunIds, chassis, weapons } from './fleetCatalog.js'
import { rankOf, carRank, gunRank, experience, carLimit, ceiling } from './fleetProgress.js'

// Crew tickets and their two guarantees never enter this ledger. XP is
// cumulative, so returning players receive credit for their earlier journeys.
export const supplyXP = 8
export const supplyPity = 5
export const pools = {
  car: { title: '车厢', ids: carIds.slice(1), rank: carRank, catalog: chassis, focus: 'forge' },
  gun: { title: '炮塔', ids: gunIds, rank: gunRank, catalog: weapons, focus: 'arc' },
}
export function gearDefaults() {
  const pool = ({ ids, focus }) => ({
    focus,
    draws: 0,
    misses: 0,
    parts: Object.fromEntries(ids.map((id) => [id, 0])),
  })
  return {
    car: pool(pools.car),
    gun: pool(pools.gun),
    // Indexed by chassis and physical hardpoint, never by gun or formation.
    levels: Object.fromEntries(carIds.map((id) => [id, [1, 1, 1, 1]])),
    log: [],
  }
}
export const gearTickets = (s) =>
  10 + (s.vouchers || 0) + Math.floor(experience(s) / supplyXP) - s.gear.car.draws - s.gear.gun.draws
export function gearStars(s, kind, id) {
  if (typeof kind !== 'string' || !Object.hasOwn(pools, kind) || !pools[kind].ids.includes(id)) return 0
  return kind === 'gun' ? s.lab[id] : ownedCars(s).find((c) => c.id === id)?.lv || 0
}
export function availableGear(s, kind, id) {
  return (
    typeof kind === 'string' &&
    Object.hasOwn(pools, kind) &&
    pools[kind].ids.includes(id) &&
    pools[kind].rank(id) <= rankOf(s)
  )
}
export function focusGear(s, kind, id) {
  if (!availableGear(s, kind, id) || s.gear[kind].focus === id) return false
  s.gear[kind].focus = id
  return true
}
// Return exactly what the next draw can pick, all entries equiprobable.
// Changes of target keep misses. The first draw can never collide with pity.
export function gearOdds(s, kind) {
  const pool = s.gear[kind]
  if (pool.misses === supplyPity - 1) return { rule: 'focus', ids: [pool.focus] }
  const ids = pools[kind].ids.filter((id) => availableGear(s, kind, id))
  if (!pool.draws) {
    const fresh = ids.filter((id) => !gearStars(s, kind, id))
    if (fresh.length) return { rule: 'new', ids: fresh }
  }
  return { rule: 'even', ids }
}
export function createCar(id, work = null, op = null, gun = allowedGuns(id)[0]) {
  const mounts = capacityOf(id, 1)
    ? [fits(id, gun) ? { gun, op, aim: weapons[gun].aim } : { gun: null, op: null, aim: 'close' }]
    : []
  return { id, lv: 1, work, mounts }
}
export function supply(s, kind, count = 1, random = Math.random) {
  if (
    typeof kind !== 'string' ||
    !Object.hasOwn(pools, kind) ||
    ![1, 5, 10].includes(count) ||
    count > gearTickets(s)
  )
    return null
  const pool = s.gear[kind]
  const rolls = Array.from({ length: count }, () => random())
  if (!rolls.every((roll) => Number.isFinite(roll) && roll >= 0 && roll < 1)) return null
  const results = []
  for (const roll of rolls) {
    const { ids } = gearOdds(s, kind)
    const id = ids[Math.floor(roll * ids.length)]
    const first = !gearStars(s, kind, id)
    if (!first) pool.parts[id]++
    else if (kind === 'gun') s.lab[id] = 1
    else {
      // A chassis never grants a second card or a new type of weapon.
      const line = s.cars.length < trainLimit ? s.cars : s.reserve
      line.push(createCar(id, null, null, availableGun(s, id)))
    }
    pool.draws++
    const targeted = id === pool.focus
    pool.misses = targeted ? 0 : pool.misses + 1
    results.push({ kind, id, first, targeted })
  }
  s.gear.log = [...results].reverse().concat(s.gear.log).slice(0, 40)
  return results
}
export function partCost(stars, n = 1) {
  // One, two, three, then four copies per step. O(1) even for a long batch.
  const extra = (threshold) => Math.max(0, Math.min(n, stars + n - threshold))
  return n + extra(3) + extra(6) + extra(10)
}
export function promote(s, kind, id, n = 1) {
  const stars = gearStars(s, kind, id)
  if (!stars || !Number.isSafeInteger(n) || n < 1 || !Number.isSafeInteger(stars + n)) return false
  const car = kind === 'car' && s.cars.find((c) => c.id === id)
  if (kind === 'car' && !car) return false
  if (stars + n > (car ? carLimit(s, car) : ceiling(s, 'gun', stars))) return false
  const cost = partCost(stars, n)
  if (cost > s.gear[kind].parts[id]) return false
  s.gear[kind].parts[id] -= cost
  if (car) {
    car.lv += n
    while (car.mounts.length < capacityOf(id, car.lv)) car.mounts.push({ gun: null, op: null, aim: 'close' })
  } else s.lab[id] += n
  return true
}
export const slotPower = (lv) => 1 + 0.07 * (lv - 1)
export function slotLevel(s, id, index) {
  return Number.isInteger(index) && ownedCars(s).find((c) => c.id === id)?.mounts[index]
    ? s.gear.levels[id][index]
    : 0
}
export function validGear(s, exact, whole) {
  const gear = s.gear
  if (!exact(gear, ['car', 'gun', 'levels', 'log']) || !exact(gear.levels, carIds)) return false
  for (const id of carIds) {
    const levels = gear.levels[id]
    const open = ownedCars(s).find((c) => c.id === id)?.mounts.length || 0
    if (
      !Array.isArray(levels) ||
      levels.length !== 4 ||
      !levels.every((v, i) => whole(v, 1) && v <= (i < open ? s.cars[0].lv : 1))
    )
      return false
  }
  for (const kind of Object.keys(pools)) {
    const p = gear[kind]
    if (
      !exact(p, ['focus', 'draws', 'misses', 'parts']) ||
      !availableGear(s, kind, p.focus) ||
      !whole(p.draws) ||
      !whole(p.misses) ||
      p.misses >= supplyPity ||
      p.misses > p.draws ||
      !exact(p.parts, pools[kind].ids)
    )
      return false
    let copies = 0
    for (const id of pools[kind].ids) {
      const n = p.parts[id]
      if (!whole(n) || (n && !gearStars(s, kind, id))) return false
      copies += n
    }
    if (copies > p.draws) return false
  }
  if (
    gearTickets(s) < 0 ||
    !Array.isArray(gear.log) ||
    gear.log.length !== Math.min(40, gear.car.draws + gear.gun.draws)
  )
    return false
  const seen = new Set()
  const counts = { car: 0, gun: 0 },
    misses = { car: 0, gun: 0 }
  for (const r of gear.log) {
    if (
      !exact(r, ['kind', 'id', 'first', 'targeted']) ||
      !availableGear(s, r.kind, r.id) ||
      !gearStars(s, r.kind, r.id) ||
      typeof r.first !== 'boolean' ||
      typeof r.targeted !== 'boolean'
    )
      return false
    const key = r.kind + '-' + r.id
    if (seen.has(key)) return false
    if (r.first) seen.add(key)
    if (counts[r.kind] === misses[r.kind] && !r.targeted) misses[r.kind]++
    if (++counts[r.kind] > gear[r.kind].draws) return false
  }
  return Object.keys(pools).every((kind) => misses[kind] === Math.min(gear[kind].misses, counts[kind]))
}
