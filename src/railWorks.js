import {
  stations,
  countBits,
  stampsFor,
  explored,
  hasBit,
  setBit,
  expressRoutes,
  shortestPaths,
} from './railNetwork.js'

// Each district has one station, one freight house and one foundry. No
// construction currency or per-building real-time timer. A shift lasts at most
// 12 wall-clock hours and extends the existing accrue() high-water mark.
export const shiftLength = 12 * 3600000
export const coinUnit = 2 * 60000
export const alloyUnit = 2 * 6 * 3600000
export const hubs = ['铜钟总站', '潮汐灯站', '观星总站', '聚日总站', '花冠总站']
export const depots = ['钟楼货场', '海邮货场', '雪岭货场', '赤砂货场', '树顶货场']
export const forges = ['机车工坊', '船坞工坊', '暖炉工坊', '熔日工坊', '藤桥工坊']
export const worksNames = [hubs, depots, forges]
export const passLabels = ['发车护盾', '沿线伤害', '主炮冷却', '主炮伤害', '沿线承伤']
export const supportValues = [
  [0, 6, 10, 14],
  [0, 3, 5, 8],
  [0, 4, 7, 10],
  [0, 6, 11, 16],
  [0, 3, 5, 8],
]
export const depotsRate = [0, 3, 6, 10]
const prices = [
  [0, 480, 1800],
  [120, 640, 2240],
  [200, 800, 2600],
]
export const thresholds = [
  [1, 3, 6],
  [2, 4, 7],
  [3, 5, 8],
]
export const worksDefaults = () => ({
  priority: -1,
  yards: Array.from({ length: 5 }, () => ({ level: [0, 0, 0], elapsed: 0, coins: 0, alloy: 0 })),
})
const district = (i) => Number.isInteger(i) && i >= 0 && i < 5
const building = (i) => Number.isInteger(i) && i >= 0 && i < 3
export const stops = (s, i) => countBits(stampsFor(s.network.lines, i))
export const repaired = (s, i) => hasBit(s.network.bridges, i)
export const lights = (s) => s.works.yards.filter((y) => y.level[0]).length
export const worksLevel = (yard) => yard.level.reduce((a, b) => a + b, 0)
export const income = (level) => level[0] + depotsRate[level[1]]
export const supportLabel = (realm, level) =>
  passLabels[realm] + ' ' + ([2, 4].includes(realm) ? '−' : '+') + supportValues[realm][level] + '%'
export function departureAid(s, leg) {
  if (!leg) return null
  const i = stations[leg.from].realm
  const level = s.works.yards[i].level[0]
  return level ? { realm: i, level, value: supportValues[i][level] / 100 } : null
}
export const aidFor = (b, i) => (b.aid?.realm === i ? b.aid.value : 0)

export function validWorks(s, exact, whole) {
  const w = s.works
  if (!exact(w, ['yards', 'priority']) || !Array.isArray(w.yards) || w.yards.length !== 5) return false
  for (const [i, y] of w.yards.entries()) {
    if (
      !exact(y, ['level', 'elapsed', 'coins', 'alloy']) ||
      !Array.isArray(y.level) ||
      y.level.length !== 3 ||
      !whole(y.elapsed) ||
      y.elapsed > shiftLength ||
      !whole(y.coins) ||
      !whole(y.alloy)
    )
      return false
    const count = stops(s, i)
    for (const [k, lv] of y.level.entries()) {
      if (
        !whole(lv) ||
        lv > 3 ||
        lv > y.level[0] ||
        (lv && count < thresholds[k][lv - 1]) ||
        (!lv && repaired(s, i))
      )
        return false
    }
    // A claim keeps only sub-unit remainders. A tier can only increase.
    if (
      (!y.level[0] && (y.elapsed || y.coins || y.alloy)) ||
      (!y.level[2] && y.alloy) ||
      y.coins > y.elapsed * income(y.level) * 3 + coinUnit - 1 ||
      y.alloy > y.elapsed * y.level[2] * 3 + alloyUnit - 1
    )
      return false
  }
  if (!w.yards[0].level[0]) return w.priority === -1 && !lights(s)
  return district(w.priority) && w.yards[w.priority].level[0] > 0
}
export function workShift(s, elapsed) {
  const w = s.works
  if (w.priority < 0 || !(elapsed > 0)) return
  for (const [i, y] of w.yards.entries()) {
    if (!y.level[0]) continue
    const ms = Math.min(shiftLength - y.elapsed, elapsed)
    if (ms <= 0) continue
    const effective = ms * (i === w.priority ? 3 : 2)
    y.elapsed += ms
    y.coins += effective * income(y.level)
    y.alloy += effective * y.level[2]
  }
}
export function available(y) {
  return { coins: Math.floor(y.coins / coinUnit), alloy: Math.floor(y.alloy / alloyUnit) }
}
export function summary(s) {
  const total = { coins: 0, alloy: 0, perHour: 0, perSix: 0 }
  for (const [i, y] of s.works.yards.entries()) {
    const amount = available(y)
    const factor = s.works.priority === i ? 1.5 : 1
    total.coins += amount.coins
    total.alloy += amount.alloy
    total.perHour += income(y.level) * factor * 60
    total.perSix += y.level[2] * factor
  }
  return total
}
export function collectWorks(s) {
  const amount = summary(s)
  if (!amount.coins && !amount.alloy) return null
  // An all-or-nothing delivery avoids losing material at the wallet limit.
  if (!Number.isSafeInteger(s.coins + amount.coins) || !Number.isSafeInteger(s.freight.alloy + amount.alloy))
    return null
  s.coins += amount.coins
  s.freight = { ...s.freight, alloy: s.freight.alloy + amount.alloy }
  for (const y of s.works.yards) {
    y.coins %= coinUnit
    y.alloy %= alloyUnit
    y.elapsed = 0
  }
  return { coins: amount.coins, alloy: amount.alloy }
}
export function setPriority(s, i) {
  if (!district(i) || !s.works.yards[i].level[0] || s.works.priority === i) return false
  s.works.priority = i
  return true
}
export function project(s, i, k, level = s.works.yards[i]?.level) {
  if (!district(i) || !building(k)) return null
  const now = level[k],
    need = thresholds[k][now],
    count = stops(s, i)
  const reason =
    now === 3
      ? 'max'
      : i !== 0 && !s.works.yards[0].level[0]
        ? 'start'
        : count < need
          ? 'visit'
          : k && level[0] <= now
            ? 'hub'
            : ''
  return { i, k, now, need, count, reason, cost: prices[k][now] ?? 0 }
}
// A batch consists of at most one level of each facility, in dependency order.
// Free commissioning is a separate story action. No batch can skip the tutorial.
export function workOrder(s, i, part) {
  if (!district(i) || !(building(part) || part === 3)) return null
  const level = s.works.yards[i].level.slice()
  const rows = []
  let cost = 0
  for (const k of part === 3 ? [0, 1, 2] : [part]) {
    const row = project(s, i, k, level)
    if (row.reason || !row.cost) continue
    level[k]++
    cost += row.cost
    rows.push(row)
  }
  if (!rows.length) return null
  return { i, part, cost, rows, level }
}
export function buildWorks(s, order) {
  if (!order) return false
  const live = workOrder(s, order.i, order.part)
  if (!live || live.cost > s.coins || JSON.stringify(live) !== JSON.stringify(order)) return false
  s.works.yards[live.i].level = live.level.slice()
  s.coins -= live.cost
  return true
}
export function lightHub(s, i) {
  const row = project(s, i, 0)
  if (!row || row.reason || row.now || row.cost) return false
  s.works.yards[i].level[0] = 1
  if (!i) s.works.priority = 0
  return true
}
export function bridgePlan(s, i) {
  if (!district(i)) return null
  const ends = expressRoutes[i].slice(0, 2)
  const seen = explored(s.network.lines)
  const missing = ends.filter((n) => !hasBit(seen, n))
  const part = s.works.yards[i].level.indexOf(0)
  return { i, ends, missing, part, ready: !missing.length && part < 0, done: repaired(s, i) }
}
export function commission(s, i) {
  const p = bridgePlan(s, i)
  if (!p?.ready || p.done) return false
  s.network.bridges = setBit(s.network.bridges, i)
  return true
}
// Pick the closest unseen stop, with tie breaks in favor of a bridge end.
// Every proposal is only a draft. An itinerary in progress is left intact.
export function serviceStop(s, i, endsOnly = false) {
  if (!district(i)) return
  const p = bridgePlan(s, i)
  const { lines, at, bridges } = s.network
  const paths = shortestPaths(lines, at, bridges)
  const candidates = endsOnly
    ? p.missing
    : stations.flatMap((a, id) => (a.realm === i && !hasBit(explored(lines), id) ? [id] : []))
  return candidates.sort(
    (a, b) =>
      paths[a].length - paths[b].length || Number(p.ends.includes(b)) - Number(p.ends.includes(a)) || a - b,
  )[0]
}
export function bridgePath(s, i) {
  if (!district(i) || !repaired(s, i)) return null
  const { lines, at, bridges } = s.network
  const [a, b] = expressRoutes[i]
  const paths = shortestPaths(lines, at, bridges)
  const end = paths[a].length <= paths[b].length ? [a, b] : [b, a]
  return [...paths[end[0]], end[1]]
}
