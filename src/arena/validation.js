import { expeditionGrowth, validManifest } from './manifest.js'
import { rankOfHead, freshLeague, modes, eligible, rosterStats, basePlan, tierAt, limit } from './league.js'

// Only input edges and a seed are persisted. A restored game must rebuild all
// timers, damage queues and AI intentions, never trust a serialized winner.
export function validArena(s, exact, whole) {
  const a = s.arena
  const uint = (v, hi = Number.MAX_SAFE_INTEGER) => whole(v) && v <= hi
  const isMode = (v) => typeof v === 'string' && Object.hasOwn(modes, v)
  if (
    !exact(a, Object.keys(freshLeague())) ||
    !['played', 'record', 'serial', 'daily', 'best', 'paid', 'bossRuns'].every((k) => uint(a[k])) ||
    !uint(a.day, 100000001) ||
    a.daily > a.best ||
    a.played > a.serial ||
    a.bossRuns > a.played ||
    typeof a.auto !== 'boolean' ||
    typeof a.decor !== 'boolean'
  )
    return false
  if (
    !Array.isArray(a.engines) ||
    a.engines.length !== 8 ||
    !a.engines[0] ||
    !a.engines.every((n) => uint(n, 8)) ||
    !uint(a.miss, 4) ||
    !uint(a.grants, Math.min(a.played, 63)) ||
    !uint(a.weekly, 3) ||
    a.engines.reduce((n, x) => n + x, 0) > a.grants + 1 ||
    (a.engines.every((n) => n === 8) ? a.target !== -1 : !uint(a.target, 7) || a.engines[a.target] === 8)
  )
    return false
  for (const k of ['fair', 'peak']) {
    const stat = a[k]
    if (
      !exact(stat, Object.keys(rosterStats())) ||
      !Object.values(stat).every((v) => uint(v)) ||
      stat.score > stat.top ||
      stat.top > a.record ||
      stat.win + stat.loss + stat.draw > a.serial
    )
      return false
  }
  if (![a.plan, a.owned].every((p, i) => exact(p, Object.keys(basePlan())) && eligible(s, p, i === 0)))
    return false
  if (!Array.isArray(a.logs) || a.logs.length > 12 || a.logs.length > a.serial) return false
  for (const r of a.logs) {
    if (
      !exact(r, ['mode', 'seed', 'day', 'damage', 'outcome', 'delta', 'coins']) ||
      !isMode(r.mode) ||
      !uint(r.seed, 4294967295) ||
      !uint(r.damage) ||
      !uint(r.day, a.day) ||
      !(r.mode === 'boss' ? ['time', 'retreat'] : ['win', 'loss', 'draw', 'retreat']).includes(r.outcome) ||
      !Number.isInteger(r.delta) ||
      r.delta < -22 ||
      r.delta > 30 ||
      !uint(r.coins)
    )
      return false
  }
  const p = a.pending
  if (p === null) return true
  if (!p || typeof p !== 'object') return false
  // A pending 1.1.0 match has no convoy. Keep its original lockstep rules
  // until it has settled, including its old seed and command bit layout.
  const current = Object.hasOwn(p, 'convoy')
  const powered = Object.hasOwn(p, 'drive')
  if (powered && (!current || p.mode !== 'boss' || !uint(p.drive, 2))) return false
  if (
    current &&
    (!validManifest(s, p.convoy, exact, whole) ||
      (p.mode !== 'fair' &&
        (p.level !== p.convoy.cars[0].lv ||
          p.tier !== rankOfHead(p.convoy.count) ||
          p.bonus > expeditionGrowth(s, p.convoy, p.tier).bonus)))
  )
    return false
  if (
    !a.serial ||
    !a.day ||
    !exact(p, [
      'mode',
      'seed',
      'level',
      'tier',
      'bonus',
      'grade',
      'tick',
      'inputs',
      'auto',
      ...(current ? ['convoy'] : []),
      ...(powered ? ['drive'] : []),
    ]) ||
    !isMode(p.mode) ||
    !uint(p.seed, 4294967295) ||
    !whole(p.level, 1) ||
    !uint(p.tier, 3) ||
    !uint(p.bonus, 1800) ||
    !uint(p.tick, limit - 1) ||
    typeof p.auto !== 'boolean' ||
    p.grade !== (p.mode === 'boss' ? 0 : tierAt(a[p.mode].score)) ||
    (p.mode === 'fair' && (p.level !== 1 || p.bonus || p.tier)) ||
    !Array.isArray(p.inputs) ||
    p.inputs.length > p.tick + 1
  )
    return false
  let last = -1
  for (const q of p.inputs) {
    if (
      !Array.isArray(q) ||
      q.length !== 2 ||
      !uint(q[0], p.tick) ||
      q[0] <= last ||
      !whole(q[1], 1) ||
      q[1] > (powered ? 0x10d8 : current ? 0xbdf : 95) ||
      (q[1] & 96) === 96 ||
      ((q[1] & 0xf00) > 0 &&
        (!current || p.mode === 'boss' || q[1] & 7 || ((q[1] & 0xf00) >> 8) + 3 >= p.convoy.cars.length)) ||
      (current && (q[1] & 7) === 4 && p.convoy.cars.length < 4) ||
      (q[1] & 7) > 5 ||
      (p.mode === 'boss' ? q[1] & 7 : q[1] & 16)
    )
      return false
    last = q[0]
  }
  return true
}
