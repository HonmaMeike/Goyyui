// Departure orders are independent of the player's normal itinerary and its
// difficulty. The numbers below are fixed for the whole trip, even after a refit.
export const passage = [
  ['越过海堤', '穿过第一波怪潮，直抵旧港。', '海面下的轨道在发光。'],
  ['一线电力', '为灯塔或岸防炮接通电力。', '潮汐灯站只有一条能用的电缆。'],
  ['最后的站台', '守住登车口，带走等候的居民。', '每盏灯后面，都有一队人在等我们。'],
  ['穿浪撤离', '呼叫岸上支援，冲出包围。', '去时救下的港口，正在为我们开路。'],
  ['钟楼之心', '击退噬钟者，护送居民回家。', '海上传来的第十三声，是它的心跳。'],
]
export const channels = {
  light: ['重启灯塔', '照出真核', '照亮返程敌群，使其减速、易伤。决战直接标出真核。'],
  gun: ['修好岸炮', '齐射破甲', '岸炮定时轰击怪群和噬钟者。留意真核的金色心跳。'],
}
export const policies = {
  early: ['稳妥', '首批 20 人登车后撤离'],
  watch: ['应变', '根据秒伤和耐久，接 20、40 或 60 人'],
  all: ['全员', '鸣笛接最后一批，等 60 人全部上车'],
}
export const seas = [
  {
    name: '初潮',
    power: 180,
    shore: 100,
    alarm: 1.64,
    wave: 108,
    life: 1.56,
    force: 1.17,
    core: 8660,
    coins: 380,
  },
  {
    name: '暗涌',
    power: 400,
    shore: 320,
    alarm: 1.32,
    wave: 172,
    life: 2.18,
    force: 1.38,
    core: 29500,
    coins: 630,
  },
  {
    name: '风暴',
    power: 1050,
    shore: 900,
    alarm: 1.07,
    wave: 300,
    life: 3.12,
    force: 1.6,
    core: 129000,
    coins: 960,
  },
  {
    name: '怒海',
    power: 2650,
    shore: 2400,
    alarm: 1.08,
    wave: 510,
    life: 9.1,
    force: 2.26,
    core: 540000,
    coins: 1360,
  },
  {
    name: '灭世',
    power: 5900,
    shore: 6000,
    alarm: 1.08,
    wave: 870,
    life: 21.6,
    force: 3.46,
    core: 2250000,
    coins: 1950,
  },
]
// These are captain's orders, never a gate on manual departure or a
// multiplier on enemy stats. Both the HUD and the driver use this decision.
export function rescueTarget(policy, level, dps, hull = 1) {
  if (policy === 'early') return 20
  if (policy === 'all') return 60
  const full = seas[level - 1].power
  if (dps < full * 0.7 || hull < 0.45) return 20
  return dps < full || hull <= 0.6 ? 40 : 60
}
export const shapes = [
  ['星火战神', '电磁轨道贯通全车，炮塔同步装填齐射。'],
  ['移动要塞', '两翼重盾偏转冲击，受击反射伤害。'],
  ['天罚雷神', '加速环连续放电，击穿重甲。'],
  ['极寒猎手', '冰雾扩散，冻住两翼并引爆冰晶。'],
  ['地狱熔炉', '打开反应炉，烈焰反复灼烧追兵。'],
  ['空中母舰', '蜂群分批出击，优先追猎空中目标。'],
  ['圣光方舟', '光翼周期修复车身，清除酸蚀。'],
  ['星轨主宰', '天线标记最强目标，轨道炮接力轰击。'],
]
export const stages = ['破轨触须', '失声钟鸣', '倒映迷阵', '天穹葬钟']
export const seals = [
  ['灯塔守望', '灯塔照亮了十七年前就消失的航线。涟音在最高的一扇窗里朝你挥手。'],
  ['同袍齐射', '最后一座炮台用空了弹药。一位老炮手说，这回他亲眼看见了回家的车。'],
  ['满载而归', '六十盏灯挤在车窗边。汐月把钟绳递给最后上车的人，请他替全车报一次平安。'],
]
export const stamp = (route, boarded) => (route === 'light' ? 1 : 2) | (boarded === 60 ? 4 : 0)
export const levelOK = (n) => Number.isInteger(n) && n >= 1 && n <= seas.length
export const planOK = (x) => x === 'gun' || x === 'light'
export const policyOK = (x) => typeof x === 'string' && Object.hasOwn(policies, x)
export const rewardFor = (level, boarded, first) => ({
  coins: Math.round(seas[level - 1].coins * (0.55 + (boarded / 60) * 0.75)),
  stars: first ? 30 * level : 0,
  alloy: (first ? 2 * level : 0) + (boarded === 60 ? level : 0),
})
export const bellDefaults = () => ({
  level: 1,
  auto: true,
  repeat: false,
  route: 'light',
  policy: 'watch',
  speed: 1,
  clears: seas.map(() => 0),
  saved: 0,
  seals: 0,
  last: null,
  run: null,
})
export const emptyLog = () => ({
  kills: 0,
  combo: 0,
  dealt: 0,
  taken: 0,
  ultimates: 0,
  elapsed: 0,
  calls: 0,
  pulses: 0,
  repairs: 0,
  bestShot: 0,
  champion: null,
  highest: 0,
  scores: {},
})
export const freshTrip = (level, seed) => ({
  seed,
  level,
  leg: 1,
  route: null,
  boarded: 0,
  hull: 10000,
  charge: 6500,
  log: emptyLog(),
})
const logKeys = Object.keys(emptyLog())
const numbers = logKeys.filter((k) => k !== 'champion' && k !== 'scores')
function validLog(s, log, legs, exact, whole) {
  if (!exact(log, logKeys) || !numbers.every((k) => whole(log[k]))) return false
  if (log.champion !== null && (!whole(log.champion) || !s.copies[log.champion])) return false
  if ((log.champion === null) !== (log.highest === 0) || log.highest > log.dealt || log.bestShot > log.dealt)
    return false
  if (!log.scores || typeof log.scores !== 'object' || Array.isArray(log.scores)) return false
  let highest = 0,
    credited = 0
  for (const [key, amount] of Object.entries(log.scores)) {
    if (!/^([0-9]|[1-7][0-9])$/.test(key) || !s.copies[Number(key)] || !whole(amount, 1)) return false
    highest = Math.max(highest, amount)
    credited += amount
  }
  if (highest !== log.highest || (highest && log.scores[log.champion] !== highest) || credited > log.dealt)
    return false
  if (!legs) return numbers.every((k) => log[k] === 0)
  return (
    log.combo <= log.kills &&
    log.kills <= legs * 5000 &&
    log.elapsed >= legs * 10 &&
    log.elapsed <= legs * 1800 &&
    log.ultimates <= legs * 20 &&
    log.calls <= legs * 45 &&
    log.pulses <= legs * 80 &&
    log.repairs <= legs * 30
  )
}
const boardedOK = (n, whole) => whole(n, 20) && n <= 60
export function validBell(s, exact, whole) {
  const a = s.bell
  if (
    !exact(a, Object.keys(bellDefaults())) ||
    !levelOK(a.level) ||
    !planOK(a.route) ||
    !policyOK(a.policy) ||
    typeof a.auto !== 'boolean' ||
    typeof a.repeat !== 'boolean' ||
    (a.repeat && !a.auto) ||
    ![1, 2].includes(a.speed) ||
    !Array.isArray(a.clears) ||
    a.clears.length !== seas.length ||
    !a.clears.every((n) => whole(n)) ||
    !whole(a.saved) ||
    !whole(a.seals) ||
    a.seals > 7
  )
    return false
  const runs = a.clears.reduce((v, n) => v + n, 0)
  const l = a.last
  if (!runs) {
    if (l !== null || a.saved || a.seals) return false
  } else {
    if (
      !exact(l, [
        'level',
        'route',
        'boarded',
        'rescued',
        'first',
        'coins',
        'stars',
        'alloy',
        'log',
        'dodges',
        'errors',
        'head',
      ]) ||
      !levelOK(l.level) ||
      !a.clears[l.level - 1] ||
      !planOK(l.route) ||
      !boardedOK(l.boarded, whole) ||
      !whole(l.rescued) ||
      l.rescued > Math.min(40, l.boarded) ||
      typeof l.first !== 'boolean' ||
      l.first !== (a.clears[l.level - 1] === 1) ||
      !whole(l.dodges) ||
      l.dodges > 100 ||
      !whole(l.errors) ||
      l.errors > 120 ||
      !whole(l.head) ||
      l.head >= 8 ||
      !validLog(s, l.log, 5, exact, whole)
    )
      return false
    const bits = stamp(l.route, l.boarded)
    if (
      (a.seals & bits) !== bits ||
      a.saved < Math.min(Number.MAX_SAFE_INTEGER, (runs - 1) * 20 + l.boarded) ||
      a.saved > (runs - 1) * 60 + l.boarded ||
      (runs === 1 && (l.rescued || a.seals !== bits))
    )
      return false
    const payout = rewardFor(l.level, l.boarded, l.first)
    if (!Object.keys(payout).every((k) => payout[k] === l[k])) return false
  }
  const r = a.run
  if (r === null) return true
  if (
    !exact(r, Object.keys(freshTrip(1, 0))) ||
    r.level !== a.level ||
    !whole(r.seed) ||
    r.seed > 0xffffffff ||
    !whole(r.leg, 1) ||
    r.leg > 5 ||
    !whole(r.hull, 7200) ||
    r.hull > 10000 ||
    !whole(r.charge, 2000) ||
    r.charge > 10000 ||
    !validLog(s, r.log, r.leg - 1, exact, whole)
  )
    return false
  if (r.leg === 1 && (r.hull !== 10000 || r.charge !== 6500)) return false
  if (r.route === null ? r.leg > 2 : r.leg < 2 || !planOK(r.route)) return false
  return r.leg <= 3 ? r.boarded === 0 : boardedOK(r.boarded, whole)
}
export function bellSummary({ bell }) {
  if (!bell?.saved && !bell?.run) return ''
  const saved = '接回 ' + bell.saved.toLocaleString('zh-CN') + ' 人次'
  return bell.run ? saved + ' · 待续第 ' + bell.run.leg + ' 程' : saved
}
