import { validStage } from './fleetRoutes.js'

// Persist only settings and settled counters. No live targets or cooldowns.
export const dutyInterval = 5 * 60000
export const repairLevels = [0, 40, 60, 75]
export const reserves = [0, 1000, 5000, 20000, '10%', '25%', '50%', '75%']
// A percentage protects that share of the balance immediately before each
// purchase. The preview, active patrol and offline simulator share one gate.
export function requiredBalance(reserve, price) {
  if (typeof reserve === 'number') return price + reserve
  if (!reserves.includes(reserve)) return Infinity
  return Math.ceil((price * 100) / (100 - Number.parseInt(reserve, 10)))
}
export const priorities = ['off', 'even', 'engine', 'guard', 'gun', 'recovery']
export const orderSwitches = ['on', 'team', 'pulse', 'retry', 'offline', 'eco']
export function totals() {
  return {
    wins: 0,
    losses: 0,
    swaps: 0,
    pulses: 0,
    repairs: 0,
    upgrades: 0,
    spent: 0,
    started: 0,
    returned: 0,
    letters: 0,
  }
}
export function newOrders() {
  return {
    on: false,
    team: true,
    pulse: true,
    repair: 60,
    retry: true,
    offline: true,
    priority: 'recovery',
    reserve: 1000,
    jobs: 0,
    eco: false,
    retryIn: 0,
    carry: 0,
    stats: totals(),
    away: null,
    loss: null,
    used: -1,
  }
}
// Before 1.6.1 the master switch suppressed retry even when the player
// left it enabled. Only recover the old frontier-loss pattern on migration.
export function recoverLegacyPatrol(s) {
  const o = s.pilot
  if (
    s.auto === false &&
    o?.on === false &&
    o.retry === true &&
    o.retryIn === 0 &&
    o.loss?.stage === s.best + 1 &&
    s.stage === Math.max(1, s.best)
  )
    return { ...s, pilot: { ...o, retryIn: 3 } }
  return s
}

// Jump challenges fall back to a known stop. If that too is unsafe,
// back off geometrically instead of losing once per skipped stage.
export function retreat(s, stage) {
  if (!s.auto && !s.pilot.retryIn) return
  if (stage > s.best) s.stage = Math.max(1, s.best)
  else if (s.pilot.retryIn) s.stage = Math.max(1, Math.floor(stage * 0.8))
  else if (s.auto) s.stage = Math.max(1, stage - 1)
  s.auto = false
}

export const reportKeys = [
  ...Object.keys(totals()),
  'from',
  'to',
  'elapsed',
  'coins',
  'stars',
  'tickets',
  'medals',
]
export function validOrders(s, whole, exact) {
  const o = s.pilot
  if (!exact(o, Object.keys(newOrders())) || !orderSwitches.every((k) => typeof o[k] === 'boolean'))
    return false
  if (
    !repairLevels.includes(o.repair) ||
    !reserves.includes(o.reserve) ||
    !priorities.includes(o.priority) ||
    !whole(o.jobs) ||
    o.jobs > 3 ||
    !whole(o.retryIn) ||
    o.retryIn > 3 ||
    !whole(o.carry) ||
    o.carry >= dutyInterval ||
    ![-1, 0, 1, 2].includes(o.used)
  )
    return false
  if (o.retryIn && (!o.retry || s.auto)) return false
  const numbers = (v, keys) => exact(v, keys) && keys.every((k) => whole(v[k]))
  if (
    !numbers(o.stats, Object.keys(totals())) ||
    o.stats.wins > s.wins ||
    o.stats.upgrades > o.stats.wins ||
    o.stats.letters > o.stats.returned ||
    o.stats.letters > s.mail.length
  )
    return false
  if (o.away !== null) {
    const r = o.away
    if (
      !numbers(r, reportKeys) ||
      r.from > r.to ||
      r.to > s.best ||
      r.elapsed > 12 * 3600000 ||
      r.wins + r.losses > Math.ceil(r.elapsed / dutyInterval) ||
      (r.to > r.from && !r.wins) ||
      r.letters > r.returned ||
      r.upgrades > r.wins ||
      r.swaps > r.wins ||
      !Object.keys(o.stats).every((k) => r[k] <= o.stats[k])
    )
      return false
  }
  if (o.loss !== null) {
    const v = o.loss
    if (
      !exact(v, ['stage', 'defeated', 'count', 'timeout', 'air', 'heavy', 'boss', 'hits', 'damage']) ||
      typeof v.timeout !== 'boolean' ||
      !validStage(v.stage) ||
      !whole(v.count, 1) ||
      (v.count > 256 && (!s.tide?.last || v.count > 8192)) ||
      !whole(v.defeated) ||
      v.defeated > v.count ||
      !['air', 'heavy', 'boss', 'hits', 'damage'].every((k) => whole(v[k])) ||
      v.air + v.heavy + v.boss > v.damage
    )
      return false
  }
  return true
}
