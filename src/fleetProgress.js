import { carIds, gunIds } from './fleetCatalog.js'
import { passengers } from './fleetCast.js'

// Progress is earned from completed fights, including the identical wins
// settled by the idle pilot. It can never be bought or spent.
export const ranks = [
  { name: 'I', xp: 0, car: 5, gun: 3, unlock: '流火工坊 · 双炮位 · 车体改装和炮塔专精' },
  { name: 'II', xp: 40, car: 9, gun: 6, unlock: '雪线冷舱 · 三炮位 · 破晓磁轨' },
  { name: 'III', xp: 160, car: 14, gun: 10, unlock: '雷鸣电站 · 四炮位 · 日冕激光' },
  { name: 'IV', xp: 600, car: Infinity, gun: Infinity, unlock: '游隼天台 · 车厢与武器可持续升级' },
]
export const carRank = (id) => ({ frost: 1, volt: 2, sky: 3 })[id] || 0
export const gunRank = (id) => ({ rail: 1, laser: 2 })[id] || 0
export const packRanks = [0, 2, 3]
export const storyCredit = { story: 35, saved: 10, rush: 10 }
export const experience = (s) =>
  Math.min(
    Number.MAX_SAFE_INTEGER,
    s.best * 4 + s.wins + s.claimed.reduce((sum, id) => sum + (storyCredit[id] || 0), 0),
  )
export function rankOf(s) {
  const xp = experience(s)
  for (let i = ranks.length - 1; i > 0; i--) if (xp >= ranks[i].xp) return i
  return 0
}
export function lockInfo(s, required) {
  const grade = ranks[required]
  const gap = grade.xp - experience(s)
  return gap > 0 ? `工程 ${grade.name} · 还差 ${gap} 经验` : ''
}
export function upgradeRank(type, level) {
  return ranks.findIndex((r) => level <= r[type])
}
export function ceiling(s, type, lv) {
  // A legacy save already above a threshold keeps the corresponding level
  // band on that item, without bypassing the unlocks on new equipment.
  return ranks[Math.max(rankOf(s), upgradeRank(type, lv))][type]
}
// Slot zero is always the locomotive, including legacy imports. A car already
// above the limit stays in service. Only a new purchase has to clear both gates.
export function carLimit(s, car) {
  const engineering = ceiling(s, 'car', car.lv)
  return car.id === 'engine' ? engineering : Math.min(engineering, s.cars[0].lv)
}
export function carGate(s, car, target) {
  if (target <= carLimit(s, car)) return null
  if (target > ceiling(s, 'car', car.lv) || target > ceiling(s, 'car', s.cars[0].lv)) return 'engineering'
  return 'traction'
}
export const workshops = [
  { name: '标准', icon: 'gear', desc: '保留标准车体。' },
  { name: '速装', icon: 'power', desc: '本车炮塔装填速度 +25%，单次伤害 −8%。' },
  { name: '重甲', icon: 'shield', desc: '本车基础耐久 +60%，本车对重甲、首领增伤 20%。' },
]
export const designs = {
  burst: ['跳弹', '追击另一个目标，造成 45% 伤害。'],
  rocket: ['集束弹', '爆炸半径从 3.8 米扩大到 5.4 米。'],
  frost: ['深寒', '减速从 2 秒延长至 3.2 秒。'],
  arc: ['超导', '最多在 6 个目标间跳电。'],
  rail: ['破片', '弹着点 2.8 米内的其他敌人承受 45% 伤害。'],
  flak: ['交叉火力', '额外拦截第三个空中目标，造成 130% 伤害。'],
  ember: ['余烬', '持续灼烧从 2.4 秒延长至 3.6 秒。'],
  laser: ['聚能', '连续命中每次增伤 60%，最多 150%。'],
}
export const focusDesign = ['狙击', '对手动锁定目标或首领的直接伤害 +35%。']
export const designList = (gun) => [['标准', '保留原始弹药。'], designs[gun], focusDesign]
export function progressDefaults(lastPack = -1) {
  return {
    refits: Object.fromEntries(carIds.map((id) => [id, 0])),
    mods: Object.fromEntries(gunIds.map((id) => [id, 0])),
    wish: null,
    guaranteed: false,
    packs: packRanks.map((_, i) => i === lastPack),
  }
}

export function validProgress(s, exact) {
  const p = s.engineering
  if (!exact(p, Object.keys(progressDefaults()))) return false
  if (!exact(p.refits, carIds) || !exact(p.mods, gunIds)) return false
  const allowed = (choice, lv) => choice === 0 || ((choice === 1 || choice === 2) && lv >= 3)
  if (!carIds.every((id) => allowed(p.refits[id], s.cars.find((c) => c.id === id)?.lv))) return false
  if (!gunIds.every((id) => allowed(p.mods[id], s.lab[id]))) return false
  if (p.wish !== null && (!Number.isInteger(p.wish) || passengers[p.wish]?.rank !== 2)) return false
  if (typeof p.guaranteed !== 'boolean' || (p.guaranteed && (p.wish === null || s.draws === s.sinceSSR)))
    return false
  return (
    Array.isArray(p.packs) &&
    p.packs.length === packRanks.length &&
    p.packs.every((x) => typeof x === 'boolean') &&
    p.packs.filter(Boolean).length <= s.orders
  )
}
export function specialize(s, kind, id, choice) {
  if (![0, 1, 2].includes(choice)) return false
  if (kind === 'car' && s.cars.some((c) => c.id === id && c.lv >= 3)) {
    if (s.engineering.refits[id] === choice) return false
    s.engineering.refits[id] = choice
    return true
  }
  if (kind === 'gun' && gunIds.includes(id) && s.lab[id] >= 3) {
    if (s.engineering.mods[id] === choice) return false
    s.engineering.mods[id] = choice
    return true
  }
  return false
}
export function setWish(s, id) {
  const p = s.engineering
  if (p.wish === id || (id === null ? p.guaranteed : !Number.isInteger(id) || passengers[id]?.rank !== 2))
    return false
  p.wish = id
  return true
}
export function chooseSSR(s, pool, roll) {
  const p = s.engineering
  if (p.wish === null) return pool[Math.floor(roll * pool.length)]
  if (p.guaranteed || roll < 0.5) {
    p.guaranteed = false
    return passengers[p.wish]
  }
  p.guaranteed = true
  const others = pool.filter((x) => x.id !== p.wish)
  return others[Math.floor((roll - 0.5) * 2 * others.length)]
}
