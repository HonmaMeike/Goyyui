// Purchases use the same prices and gates as the individual buttons. Compute
// the entire order on a private copy first. Only the confirmed order can write.
import { carPrice, slotPrice, upgrade, upgradeSlot, stats } from './fleetState.js'
import { gearStars, pools, partCost, promote } from './fleetGear.js'
import { carLimit, ceiling } from './fleetProgress.js'
import { aboard, readyToTrain, recordOf, promoteMember, training } from './companions.js'
import { rankOfHead } from './arena/league.js'
import { reserves } from './fleetOrders.js'

const max = Number.MAX_SAFE_INTEGER
export const scopes = [
  'all',
  'engine',
  'cars',
  'guns',
  'slots',
  'crew',
  'car',
  'gun',
  'rack',
  'slot',
  'member',
]
export function quickReserve(s) {
  return s.pilot.on || !['off', 'recovery'].includes(s.pilot.priority) ? s.pilot.reserve : 0
}
// Percentages protect a share of the initial balance for the whole order.
// Dividing before multiplying also keeps the calculation safe for old saves.
export function protectedCoins(balance, reserve) {
  if (!reserves.includes(reserve)) return balance
  if (typeof reserve === 'number') return Math.min(balance, reserve)
  const pct = parseInt(reserve, 10)
  return Math.floor(balance / 100) * pct + Math.ceil(((balance % 100) * pct) / 100)
}
function affordable(upper, fits) {
  // Never iterate up to a player level. Both costs and level counts can
  // exceed a million on old or long-running trains.
  let low = 0,
    high = upper
  while (low < high) {
    const mid = low + Math.ceil((high - low) / 2)
    if (fits(mid)) low = mid
    else high = mid - 1
  }
  return low
}
function draft(s) {
  const copyPool = (p) => ({ ...p, parts: { ...p.parts } })
  return {
    ...s,
    cars: s.cars.map((c) => ({ ...c, mounts: c.mounts.slice() })),
    lab: { ...s.lab },
    gear: {
      car: copyPool(s.gear.car),
      gun: copyPool(s.gear.gun),
      levels: Object.fromEntries(Object.entries(s.gear.levels).map(([id, levels]) => [id, levels.slice()])),
    },
    home: { ...s.home, crew: s.home.crew.slice() },
  }
}
function build(s, { scope = 'all', id = null, index = null, reserve = quickReserve(s) } = {}) {
  if (!scopes.includes(scope) || !reserves.includes(reserve)) return null
  const a = draft(s),
    head = a.cars[0],
    cap = carLimit(a, head)
  const floor = protectedCoins(a.coins, reserve)
  const budget = () => a.coins - floor
  const items = []
  // Buy one common level across the train at a time, then spend the
  // remainder in train order. The head must always pull the new load first.
  const engine = scope === 'engine' || scope === 'all'
  if (engine || scope === 'slots' || scope === 'rack' || scope === 'slot') {
    const places = []
    if (scope !== 'engine')
      for (const car of a.cars) {
        if ((scope === 'rack' || scope === 'slot') && car.id !== id) continue
        for (const [i, m] of car.mounts.entries()) {
          if (scope === 'slot' ? i !== index : !m.gun) continue
          places.push({ id: car.id, i, level: a.gear.levels[car.id][i] })
        }
      }
    const cost = (target) => {
      let sum = engine && head.lv < target ? carPrice(head, target - head.lv) : 0
      for (const p of places) if (p.level < target) sum += slotPrice(p.level, target - p.level)
      return sum
    }
    const low = Math.min(head.lv, ...places.map((p) => p.level))
    const limit = engine ? Math.min(max, cap) : head.lv
    const ceilingLevel = Math.min(limit - low, Math.floor(budget() / 70))
    const target = low + affordable(ceilingLevel, (n) => cost(low + n) <= budget())
    let rest = budget() - cost(target)
    if (engine) {
      const before = head.lv
      let goal = Math.max(before, target)
      if (goal === target && goal < limit && carPrice({ id: 'engine', lv: goal }) <= rest) {
        rest -= carPrice({ id: 'engine', lv: goal })
        goal++
      }
      if (goal > before) {
        const coins = a.coins
        if (!upgrade(a, 'engine', goal - before)) return null
        items.push({ kind: 'engine', id: 'engine', before, after: goal, coins: coins - a.coins })
      }
    }
    for (const p of places) {
      let goal = Math.max(p.level, target)
      if (goal === target && goal < head.lv && slotPrice(goal) <= rest) {
        rest -= slotPrice(goal)
        goal++
      }
      if (goal === p.level) continue
      const coins = a.coins
      if (!upgradeSlot(a, p.id, p.i, goal - p.level)) return null
      items.push({ kind: 'slot', id: p.id, index: p.i, before: p.level, after: goal, coins: coins - a.coins })
    }
  }
  for (const kind of ['car', 'gun']) {
    if (!['all', kind, kind + 's'].includes(scope)) continue
    const list = kind === 'car' ? a.cars.slice(1).map((c) => c.id) : pools.gun.ids
    for (const key of list) {
      if (scope === kind && key !== id) continue
      const before = gearStars(a, kind, key)
      if (!before) continue
      const parts = a.gear[kind].parts[key]
      if (!parts) continue
      const stop =
        kind === 'car'
          ? carLimit(
              a,
              a.cars.find((c) => c.id === key),
            )
          : ceiling(a, kind, before)
      const n = affordable(
        Math.max(0, Math.min(parts, stop - before, max - before)),
        (v) => partCost(before, v) <= parts,
      )
      if (n) {
        if (!promote(a, kind, key, n)) return null
        items.push({ kind, id: key, before, after: before + n, parts: parts - a.gear[kind].parts[key] })
      }
    }
  }
  if (['all', 'crew', 'member'].includes(scope)) {
    // Working passengers first, then everyone else aboard. Never recall
    // an expedition or spend medals, gifts or recruitment tickets.
    const people = new Set()
    for (const c of a.cars) {
      people.add(c.work)
      for (const m of c.mounts) people.add(m.op)
    }
    for (const i of a.copies.keys()) people.add(i)
    for (const person of people) {
      if (!aboard(a, person) || (scope === 'member' && person !== id)) continue
      const before = recordOf(a, person).tier,
        coins = a.coins
      let after = before
      while (readyToTrain(a, person) && training[after][2] <= budget()) {
        if (!promoteMember(a, person)) return null
        after++
      }
      if (after > before) items.push({ kind: 'member', id: person, before, after, coins: coins - a.coins })
    }
  }
  if (a.coins < floor) return null
  const request = { scope, id, index, reserve }
  const receipt = {
    request,
    items,
    floor,
    coins: s.coins - a.coins,
    balance: a.coins,
    cards: items.reduce((n, e) => n + (e.parts || 0), 0),
    sockets: a.cars.reduce((n, c, i) => n + c.mounts.length - s.cars[i].mounts.length, 0),
  }
  const read = (data) => {
    const k = stats(data)
    const rank = rankOfHead(data.arena.engines[data.arena.owned.head])
    return [k.dps, k.hp, k.pulse * (1 + 0.05 * rank)].map(Math.round)
  }
  receipt.before = read(s)
  receipt.after = items.length ? read(a) : receipt.before
  return { receipt, draft: a }
}
export const quoteUpgrade = (s, spec) => build(s, spec)?.receipt ?? null

export function commitUpgrade(s, quote) {
  if (!quote?.items?.length || !quote.request) return false
  const checked = build(s, quote.request)
  if (!checked || JSON.stringify(checked.receipt) !== JSON.stringify(quote)) return false
  const next = checked.draft
  // Keep all live car, mount and crew references valid. A frozen match
  // snapshot and previously saved formations are deliberately left alone.
  for (const item of checked.receipt.items) {
    const { kind, id, index, after } = item
    if (kind === 'member') s.home.crew[id] = next.home.crew[id]
    if (kind === 'engine' || kind === 'car') {
      const j = s.cars.findIndex((c) => c.id === id),
        c = s.cars[j]
      c.lv = after
      c.mounts.push(...next.cars[j].mounts.slice(c.mounts.length))
    }
    if (kind === 'slot') s.gear.levels[id][index] = after
    if (kind === 'gun') s.lab[id] = after
    if (kind === 'car' || kind === 'gun') s.gear[kind].parts[id] = next.gear[kind].parts[id]
  }
  s.coins = next.coins
  return true
}
