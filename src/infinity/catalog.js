// A run stores one checkpoint, never its monsters or a copy of the player's train.
// All gameplay randomness is addressed by run seed and wave, independent of rendering.
export function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
export const marks = [
  [100, 10, 1],
  [500, 20, 2],
  [1000, 30, 3],
  [3000, 50, 4],
  [5000, 80, 6],
  [10000, 150, 10],
]
export const reached = (kills) => marks.filter(([count]) => kills >= count).length
export const perks = [
  ['arc', '跃迁电弧', '雷', '弹射至多 6 / 10 / 14 个目标，冰缓敌人再受双倍电伤。'],
  ['frost', '零度脉冲', '冰', '每 4 秒发射冰环，减速 2 / 3 / 4 秒，圈内敌人更易被电弧击穿。'],
  ['meteor', '天火坠击', '火', '每 4 秒轰炸最密集的区域，爆心半径 5 / 7 / 9 米。'],
  ['aegis', '日冕护盾', '盾', '开波加盾 12 / 24 / 36%，打断母体蓄力时再补一层。'],
  ['boost', '过载弹链', '速', '全车炮塔装填加速 20 / 40 / 60%，也加快电弧触发。'],
  ['breach', '破晓重炮', '炮', '主炮冷却缩短 15 / 30 / 45%，对母体额外增伤。'],
  ['scrap', '再生装甲', '修', '每击破 20 只修复 2 / 4 / 6% 车体，紧急抢修也能补盾。'],
  ['ignition', '熔核点火', '燃', '炮塔命中附带 25 / 50 / 75% 灼烧，天火对燃烧目标伤害翻倍。'],
  ['hunt', '猎王准星', '瞄', '对精英和母体增伤 35 / 70 / 105%，集火时额外增伤 20%。'],
  ['power', '全弹增压', '力', '每层提升全车伤害 12%，包括主炮、觉醒和战术效果。'],
  ['armor', '叠层装甲', '甲', '每层增加 12% 等效耐久，抵御敌群和母体攻击。'],
  ['flux', '余烬回收', '能', '每层在开波时补充 12 点觉醒能量，觉醒伤害提升 15%。'],
].map(([id, name, glyph, text], i) => ({ id, name, glyph, text, max: i < 9 ? 3 : Infinity }))
export const infinityDefaults = () => ({
  bestKills: 0,
  bestWave: 0,
  bestCombo: 0,
  runs: 0,
  claimed: 0,
  last: null,
  run: null,
  auto: false,
  speed: 1,
})
export const emptyRun = (seed) => ({
  seed,
  cleared: 0,
  draft: false,
  picks: perks.map(() => 0),
  kills: 0,
  combo: 0,
  elite: 0,
  horns: 0,
  elapsed: 0,
  hull: 10000,
  charge: 0,
  bank: 0,
  loose: 0,
})
export const wavePrize = (wave) => 24 + Math.min(172, wave * 4) + (wave % 5 === 0 ? 60 : 0)
// Validate arbitrarily long histories in constant time. The saved bank is
// earned only at multiples of five. Each horn is worth exactly 24 more.
function coinsThrough(n) {
  const ramp = Math.min(n, 43)
  return 24 * n + 2 * ramp * (ramp + 1) + 172 * (n - ramp) + 60 * Math.floor(n / 5)
}
function validBank(r) {
  const n = r.cleared,
    secured = n - (n % 5)
  const packed = r.bank - coinsThrough(secured)
  const loose = r.loose - (coinsThrough(n) - coinsThrough(secured))
  return (
    packed >= 0 &&
    packed % 24 === 0 &&
    packed <= 24 * secured &&
    loose >= 0 &&
    loose <= 24 * (n % 5) &&
    packed + loose === 24 * r.horns
  )
}
function possibleKills(n, horns) {
  const ramp = Math.min(n, 36)
  const base = 88 * ramp + 14 * ramp * (ramp - 1) + 1080 * (n - ramp)
  return base + Math.floor(base / 10) + Math.min(base / 4, 270 * horns) + Math.floor(n / 5)
}
function validReceipt(l) {
  const first = marks.slice(reached(l.kills) - l.first, reached(l.kills))
  const stars = first.reduce((sum, m) => sum + m[1], 0)
  const alloy = first.reduce((sum, m) => sum + m[2], Math.floor(l.cleared / 5))
  const secured = coinsThrough(l.cleared - (l.cleared % 5))
  const full = coinsThrough(l.cleared) + 24 * l.horns
  return (
    l.stars === stars &&
    l.alloy === alloy &&
    (l.lost ? l.coins >= secured && l.coins <= full : l.coins === full && l.cleared > 0)
  )
}
const summary = ['cleared', 'kills', 'combo', 'elite', 'horns', 'elapsed']
const receipt = [...summary, 'coins', 'stars', 'alloy', 'first', 'lost']
export function validInfinity(s, exact, whole) {
  const a = s.infinity
  if (
    !exact(a, Object.keys(infinityDefaults())) ||
    !['bestKills', 'bestWave', 'bestCombo', 'runs', 'claimed'].every((k) => whole(a[k])) ||
    a.bestCombo > a.bestKills ||
    a.bestKills > s.kills ||
    a.claimed !== reached(a.bestKills) ||
    typeof a.auto !== 'boolean' ||
    ![1, 2, 3].includes(a.speed)
  )
    return false
  const scores = (r, lost) =>
    summary.every((k) => whole(r[k])) &&
    r.combo <= r.kills &&
    r.elite <= r.kills &&
    r.horns <= r.cleared + Number(lost) &&
    r.kills <= possibleKills(r.cleared + Number(lost), r.horns) &&
    r.kills >= r.cleared
  const l = a.last
  if (l !== null) {
    if (
      !exact(l, receipt) ||
      typeof l.lost !== 'boolean' ||
      !scores(l, l.lost) ||
      !['coins', 'stars', 'alloy', 'first'].every((k) => whole(l[k])) ||
      l.first > reached(l.kills) ||
      l.combo > a.bestCombo ||
      l.kills > a.bestKills ||
      l.cleared > a.bestWave ||
      !a.runs ||
      !validReceipt(l)
    )
      return false
  } else if (a.runs || a.bestKills || a.bestWave || a.bestCombo) return false
  const r = a.run
  if (r === null) return true
  return (
    exact(r, Object.keys(emptyRun(0))) &&
    scores(r, false) &&
    whole(r.seed) &&
    r.seed <= 0xffffffff &&
    typeof r.draft === 'boolean' &&
    Array.isArray(r.picks) &&
    r.picks.length === perks.length &&
    perks.every((p, i) => whole(r.picks[i]) && r.picks[i] <= p.max) &&
    r.picks.reduce((sum, n) => sum + n, 0) + Number(r.draft) === r.cleared &&
    whole(r.hull, 1) &&
    r.hull <= 10000 &&
    whole(r.charge) &&
    r.charge <= 100 &&
    whole(r.bank) &&
    r.bank <= Math.floor(r.cleared / 5) * 1500 &&
    whole(r.loose) &&
    r.loose <= (r.cleared % 5) * 300 &&
    validBank(r)
  )
}
