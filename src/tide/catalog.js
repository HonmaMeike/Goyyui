// Threat counts are additional, individually simulated opponents. The existing
// route (mail, rival encounter, passengers, bridge) is always played as well.
export const hornRates = [0, 20, 45, 75]
export const threats = [
  { rank: 'I', name: '零散袭击', count: 64, burst: 16, pressure: 1.27, core: 4120, coins: 32, dps: 100 },
  { rank: 'II', name: '感染扩散', count: 240, burst: 42, pressure: 2.26, core: 15400, coins: 48, dps: 320 },
  { rank: 'III', name: '尸潮来袭', count: 560, burst: 96, pressure: 3.95, core: 73000, coins: 72, dps: 900 },
  {
    rank: 'IV',
    name: '城市沦陷',
    count: 1440,
    burst: 225,
    pressure: 6.4,
    core: 290000,
    coins: 110,
    dps: 2400,
  },
  {
    rank: 'V',
    name: '天灾降临',
    count: 3000,
    burst: 450,
    pressure: 9.6,
    core: 1160000,
    coins: 160,
    dps: 5900,
  },
]

// Scale the scheduled route once. At higher threats more of the pressure
// already comes from density, extra elites and the size of the boss.
export const tideScale = (level, scale) => 1 + Math.min(2.25, Math.log(scale) * 0.65) * ((6 - level) / 5)

function foe(name, life, damage, speed, reach, attack, size, color, tip) {
  return { name, life, damage, speed, reach, attack, size, color, tip }
}
export const swarms = {
  infected: foe('感染者', 13, 3.8, 1.8, 1.9, 2.4, 0.88, 0xff5435, '成群扑向列车，火焰和范围武器清场更快。'),
  runner: foe('狂奔者', 10, 4, 4.3, 2, 1.96, 0.82, 0xff9c36, '始终追赶车头，冰冻或机炮可拦截。'),
  climber: foe('攀爬者', 15, 6.5, 2.5, 1.3, 2, 0.77, 0xff587c, '登车后咬穿装甲，雷暴线圈可以连锁反击。'),
  bomber: foe('爆裂者', 17, 15, 2.23, 2.55, 0.9, 1.02, 0xff641f, '靠近后点燃引信，尽早集火避免自爆。'),
  spitter: foe(
    '酸液兽',
    20,
    7,
    2.15,
    6.2,
    3.35,
    0.92,
    0xc7ec48,
    '远处喷吐酸液，降低维修效率。抢修能清除腐蚀。',
  ),
  burrow: foe('地穴虫', 16, 6.4, 2.5, 1.98, 2.2, 0.89, 0xffc243, '潜地减伤，破土前可用爆炸武器或主炮攻击。'),
  wingbeast: foe('飞翼兽', 16, 5.5, 3.2, 3.5, 2.75, 0.87, 0xba98ff, '俯冲攻击，防空武器有额外伤害。'),
  ironhide: foe('重甲兽', 48, 12, 1.5, 2.7, 3.3, 1.29, 0xff853d, '正面装甲抵御轻弹，用磁轨炮或等离子重炮。'),
  leech: foe('寄生体', 13, 4.5, 3.32, 1.33, 2.45, 0.76, 0x6ef5cb, '贴车后干扰装填，抢修可以清除寄生体。'),
  caller: foe('召唤者', 39, 4, 1.6, 6.6, 4, 1.15, 0xed65ff, '在后排呼叫小队，优先击破可阻止增援。'),
}
export const breeds = Object.keys(swarms)
export const traits = {
  rage: '狂暴',
  plate: '装甲',
  regen: '再生',
  split: '分裂',
  guard: '护卫',
  jam: '干扰',
  leader: '统领',
}
export const mutations = Object.keys(traits)
export const partLabels = ['左肩导弹架', '右肩轨道炮', '机械臂', '动力支腿', '胸口装甲']
export const partBenefits = ['停止导弹齐射', '封锁轨道重炮', '解除抓取', '减慢攻击', '暴露核心']
export const partCoords = [
  [-4, 8, -8],
  [4, 8, -8],
  [-5, 4, -7],
  [4, 2, -7],
  [0, 5.5, -7],
]
export const tideDefaults = () => ({
  level: 0,
  limit: 0,
  repeat: false,
  clears: [0, 0, 0, 0, 0],
  best: 0,
  parts: 0,
  last: null,
})
// A saved order or first clear may start at any rank, including on the first leg.
export const unlocked = (_s, level) => Number.isInteger(level) && level >= 1 && level <= threats.length
const recordFields = ['level', 'horns', 'kills', 'best', 'elite', 'parts', 'coins', 'stars', 'alloy']
export function validTide(s, exact, whole) {
  const t = s.tide
  if (
    !exact(t, Object.keys(tideDefaults())) ||
    !whole(t.limit) ||
    t.limit > 3 ||
    (t.level !== 0 && !unlocked(s, t.level)) ||
    typeof t.repeat !== 'boolean' ||
    !whole(t.parts) ||
    t.parts > 31 ||
    !whole(t.best) ||
    t.best > 8192 ||
    !Array.isArray(t.clears) ||
    t.clears.length !== threats.length ||
    !t.clears.every((n) => whole(n)) ||
    t.clears.reduce((a, n) => a + n, 0) > s.wins ||
    (t.level && s.tempest?.quarry >= 0)
  )
    return false
  const r = t.last
  if (!r) return r === null && !t.clears.some(Boolean) && !t.best && !t.parts
  return (
    exact(r, ['win', ...recordFields]) &&
    typeof r.win === 'boolean' &&
    recordFields.every((k) => whole(r[k])) &&
    unlocked(s, r.level) &&
    r.horns <= 3 &&
    r.kills <= 8192 &&
    r.kills <= s.kills &&
    r.best <= r.kills &&
    r.best <= t.best &&
    r.elite <= r.kills &&
    r.parts <= 31 &&
    (r.parts & t.parts) === r.parts &&
    (r.win
      ? t.clears[r.level - 1] > 0 &&
        r.kills > 0 &&
        r.stars === (t.clears[r.level - 1] === 1 ? 30 * r.level : 0) &&
        r.alloy === (t.clears[r.level - 1] === 1 ? 2 * r.level : Number(r.level >= 3))
      : !r.coins && !r.stars && !r.alloy)
  )
}
