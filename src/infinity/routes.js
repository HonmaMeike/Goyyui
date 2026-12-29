import { emptyDamage, validDamage } from './fusion.js'

// Use distinct streams for a hand, a junction and an encounter. Neither the
// order of taps nor a retry can reroll an offer.
export function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
export const routes = {
  lava: {
    name: '熔岩工业区',
    art: 0,
    region: 'forge',
    boss: 'furnace',
    tone: '#ff945a',
    danger: '重甲洪流',
    benefit: '火系伤害 +35%',
    tag: '熔火',
    targets: ['meteor', 'ignition'],
    packs: [3, 2, 3, 7, 2],
  },
  ice: {
    name: '极寒冻土',
    art: 1,
    region: 'lake',
    boss: 'leviathan',
    tone: '#87eaff',
    danger: '暴雪突袭',
    benefit: '冰系伤害 +35%',
    tag: '冰霜',
    targets: ['frost', 'arc'],
    packs: [0, 6, 1, 0, 7],
  },
  storm: {
    name: '雷暴峡谷',
    art: 2,
    region: 'wind',
    boss: 'thunder',
    tone: '#dfb2ff',
    danger: '机械空袭',
    benefit: '电系伤害 +35%',
    tag: '闪电',
    targets: ['arc', 'boost'],
    packs: [1, 3, 1, 2, 3],
  },
  rot: {
    name: '腐化禁区',
    art: 3,
    region: 'marsh',
    boss: 'decay',
    tone: '#e2f681',
    danger: '敌群 +25%',
    benefit: '首领额外掉落 1 合金',
    tag: '密集',
    targets: ['meteor', 'arc'],
    packs: [4, 5, 6, 4, 5],
  },
  city: {
    name: '遗落都市',
    art: 4,
    region: 'city',
    boss: 'eclipse',
    tone: '#ffe096',
    danger: '废墟伏兵',
    benefit: '进站修复 20% · 每波再修 3%',
    tag: '补给',
    targets: ['scrap', 'aegis'],
    packs: [0, 2, 7, 0, 1],
  },
  abyss: {
    name: '深渊裂谷',
    art: 5,
    region: 'hive',
    boss: 'whale',
    tone: '#ff9edc',
    danger: '敌攻血 +15%',
    benefit: '首领额外掉落 2 合金',
    tag: '高危',
    targets: ['hunt', 'breach'],
    packs: [7, 3, 6, 1, 3],
  },
}
export const policies = {
  smart: ['智能选路', '优先探索，耐久低时寻找补给'],
  safe: ['稳健补给', '优先维修，回避增援和高危区'],
  loot: ['追击稀有', '优先深渊、腐化与救援'],
  frost: ['冰雷优先', '优先冰、雷路线与极寒雷狱'],
  fire: ['熔火优先', '优先熔岩路线与灭世陨星'],
}
export const upgrades = {
  coil: ['增幅线圈', '炮塔伤害 +12%'],
  armor: ['反应装甲', '等效耐久 +15%'],
  drive: ['推进涡轮', '装填速度 +10% · 开波觉醒 +8'],
}
export const bossKeys = ['eclipse', 'furnace', 'leviathan', 'thunder', 'decay', 'whale', 'night']
export const extraAlloy = ({ wins, saved }) => wins.decay + wins.whale * 2 + wins.night * 3 + saved
export const isFork = (n) => n % 5 === 3
export const isIncident = (n) => n >= 6 && n % 5 === 1
export const isHorde = (wave) => wave % 10 === 7
const forkBefore = (n) => (n < 3 ? 0 : n - ((n - 3) % 5))
const stopBefore = (n) => (n < 6 ? 0 : n - ((n - 6) % 5))
export function emptyFate(origin = 0) {
  const wins = Object.fromEntries(bossKeys.map((k) => [k, 0]))
  wins.eclipse = Math.floor(origin / 5)
  // Only retain the last pair of points, aggregate results and the active
  // encounter. Memory stays bounded even for a high three-digit wave.
  return {
    origin,
    front: -1,
    route: '',
    side: 0,
    at: 0,
    boss: 'eclipse',
    visit: 0,
    answer: 0,
    saved: 0,
    fitting: '',
    mods: { coil: 0, armor: 0, drive: 0 },
    wins,
    damage: emptyDamage(),
  }
}
// The three consecutive junctions of a circuit offer all six regions. Every
// dangerous option has a way around it. Never put the same stop on both sides.
export function pairAt(seed, n) {
  const number = Math.floor((n - 3) / 5)
  const circuit = Math.floor(number / 3)
  const draw = mix(seed ^ Math.imul(circuit + 3, 0x4a3c2197))
  const primary = ['lava', 'ice', 'storm']
  if (circuit) primary.push(...primary.splice(0, draw % 3))
  const hazards = draw & (circuit ? 8 : 16) ? ['rot', 'abyss'] : ['abyss', 'rot']
  const options = [
    [primary[0], primary[1]],
    [primary[2], hazards[0]],
    ['city', hazards[1]],
  ][number % 3]
  return (draw >>> ((number % 3) + 5)) & 1 ? options.reverse() : options
}
export function incidentAt(seed, n) {
  const index = Math.floor((n - 6) / 5)
  const ticket = mix(seed ^ Math.imul(Math.floor(index / 3) + 1, 0xa11ce0d))
  return ['merchant', 'arsenal', 'rescue'][((ticket % 3) + (ticket & 64 ? 2 : 1) * index) % 3]
}
function rescueCount(seed, first, count) {
  let n = 0
  // Validate the range before calling this helper. Even an invalid, negative
  // count must not turn a damaged file into an unbounded loop.
  if (!Number.isSafeInteger(count) || count <= 0) return 0
  const match = (i) => Number(incidentAt(seed, 6 + i * 5) === 'rescue')
  while (first % 3 && count > 0) {
    n += match(first++)
    count--
  }
  n += Math.floor(count / 3)
  first += count - (count % 3)
  for (let i = 0; i < count % 3; i++) n += match(first + i)
  return n
}
export function between(r) {
  if (!r?.draft) return ''
  const f = r.fate,
    n = r.cleared
  if (n > f.origin && isFork(n) && f.at < n) return 'junction'
  if (f.at && isIncident(n) && f.visit < n) return 'incident'
  return 'draft'
}
export function rescuePending(r) {
  const f = r.fate
  return !!f.visit && f.visit === r.cleared && f.answer === 1 && incidentAt(r.seed, f.visit) === 'rescue'
}
// Origin is the old checkpoint on migration. Its pre-fork bosses and loot are
// retained exactly. A pre-upgrade player gets the first decision ahead of them.
export function validFate(r, exact, whole, receipt = false) {
  const f = r.fate
  if (
    !exact(f, Object.keys(emptyFate())) ||
    !whole(f.front, -1) ||
    f.front > 7 ||
    !whole(f.origin) ||
    f.origin > r.cleared ||
    !whole(f.at) ||
    !whole(f.visit) ||
    !whole(f.saved) ||
    !validDamage(f.damage) ||
    !exact(f.wins, bossKeys) ||
    !bossKeys.every((id) => whole(f.wins[id])) ||
    !exact(f.mods, Object.keys(upgrades)) ||
    !Object.values(f.mods).every((k) => whole(k) && k <= 3)
  )
    return false
  const n = r.cleared
  if (
    typeof f.route !== 'string' ||
    !['', 'armor', 'drive', 'coil', 'shells', 'guard'].includes(f.fitting) ||
    (f.fitting && (!f.visit || !(f.mods[f.fitting] || Object.values(f.mods).every((v) => v === 3)))) ||
    (n > f.origin && f.front < 0) ||
    (n === f.origin && f.front !== -1)
  )
    return false
  const unchosen = r.draft || (receipt && !r.lost)
  const gates = Math.floor(n / 5),
    past = Math.floor(f.origin / 5)
  const current = forkBefore(n - Number(unchosen && isFork(n) && f.at !== n))
  if (
    f.at !== (current > f.origin ? current : 0) ||
    f.wins.eclipse < past ||
    Object.values(f.wins).reduce((a, b) => a + b, 0) !== gates ||
    (f.wins.night && !f.wins.whale)
  )
    return false
  const first = 3 + Math.max(0, Math.ceil((f.origin - 2) / 5)) * 5
  const arrival = stopBefore(n - Number(unchosen && isIncident(n) && f.visit !== n))
  const visits = f.visit ? 1 + (f.visit - first - 3) / 5 : 0
  const done = visits - Number(f.visit === n && n > 0)
  // Each set of three encounters contains one rescue. A partial set on
  // migration can straddle the seam. Count full sets and examine the edges.
  const firstEvent = (first - 3) / 5
  const rescueLimit = receipt
    ? Math.min(done, Math.ceil(((firstEvent % 3) + done) / 3))
    : rescueCount(r.seed, firstEvent, done)
  const era = Math.max(0, Math.floor((n - (first + 2)) / 5) + 1)
  const regions = Math.ceil(((((first - 3) / 5) % 3) + era) / 3)
  if (
    f.saved > rescueLimit ||
    f.wins.whale + f.wins.night > regions ||
    bossKeys.slice(1).some((k) => f.wins[k] > regions) ||
    f.wins.eclipse < gates - era ||
    f.wins.eclipse > gates - era + regions
  )
    return false
  if (
    f.visit !== (arrival >= first + 3 ? arrival : 0) ||
    (f.visit ? ![1, 2].includes(f.answer) : f.answer !== 0) ||
    (!receipt &&
      f.visit &&
      incidentAt(r.seed, f.visit) === 'rescue' &&
      f.answer === 1 &&
      f.visit < n &&
      !f.saved) ||
    Object.values(f.mods).reduce((a, b) => a + b, 0) > visits
  )
    return false
  if (!f.at) return f.route === '' && f.boss === 'eclipse' && f.side === 0 && f.wins.eclipse === gates
  if (
    ![-1, 1].includes(f.side) ||
    !Object.hasOwn(routes, f.route) ||
    !bossKeys.includes(f.boss) ||
    (f.boss === 'night' ? f.route !== 'abyss' || !f.wins.whale : routes[f.route].boss !== f.boss) ||
    (n >= f.at + 2 && !f.wins[f.boss])
  )
    return false
  return receipt || pairAt(r.seed, f.at)[f.side === 1 ? 1 : 0] === f.route
}
