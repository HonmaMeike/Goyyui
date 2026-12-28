// The world forms a loop of seven five-stop lines. The station art and the
// battle use exactly the same section ids, including on subsequent circuits.
export const sectors = ['rust', 'lake', 'forge', 'marsh', 'wind', 'hive', 'city']
export const stops = 5
export const circuit = sectors.length * stops
export const zone = (n) => sectors[Math.floor((n - 1) / stops) % sectors.length]
export const isBoss = (n) => n % stops === 0
export const lapOf = (n) => Math.floor((n - 1) / circuit)
export const startOf = (n, key = zone(n)) => lapOf(n) * circuit + sectors.indexOf(key) * stops + 1
export const validStage = (n) => Number.isSafeInteger(n) && n > 0
export function parseStage(text) {
  if (typeof text !== 'string' || !/^\d+$/.test(text.trim())) return null
  const n = Number(text)
  return validStage(n) ? n : null
}
// A shortcut to the next record, independent of the chosen difficulty.
export const lastStop = (s) => Math.min(s.best + 1, Number.MAX_SAFE_INTEGER)
export const regions = {
  rust: {
    name: '锈湾前哨',
    ink: '#ffb460',
    icon: 'sun',
    x: 16,
    y: 79,
    weather: '晴沙',
    climate: '风沙平缓，炮塔可正常射击。',
    boss: '锈谷母巢',
    trick: '红光亮起后 1.6 秒重击。可用主炮打断。',
    enemy: 'bug',
    danger: '沙虫成群从两侧接近。',
    advice: '用流星火箭或雷暴线圈清群。',
    preset: 0,
  },
  lake: {
    name: '冰封湖',
    ink: '#99efff',
    icon: 'ice',
    x: 18.4,
    y: 44,
    weather: '风雪',
    climate: '雪幕中飞行敌人靠近速度 +35%。',
    boss: '霜羽女王',
    trick: '空中首领。重击会让所有炮塔多装填 0.6 秒。',
    enemy: 'rime',
    danger: '霜翎飞得低，能在远处发射冰刺。',
    advice: '装猎空双联，优先拦截飞翼。',
    preset: 1,
  },
  forge: {
    name: '赤焰熔炉',
    ink: '#ff926f',
    icon: 'flame',
    x: 36.4,
    y: 23,
    weather: '焰雨',
    climate: '热浪中火焰和灼烧伤害 +65%。',
    boss: '熔钳暴君',
    trick: '每打出一次重击，下一击伤害增加 30%，最多三层。',
    enemy: 'coal',
    danger: '炭火虫结队冲锋，移动很快。',
    advice: '冰冻聚怪，再用熔岩喷火或连锁炮。',
    preset: 0,
  },
  marsh: {
    name: '荆棘沼泽',
    ink: '#90f5ae',
    icon: 'herb',
    x: 68.1,
    y: 24,
    weather: '绿雾',
    climate: '绿雾中苔甲虫每秒恢复 4% 生命，点燃可阻止。',
    boss: '披棘巨螯',
    trick: '厚甲减伤 36%。磁轨无视厚甲，点燃也能化解。',
    enemy: 'moss',
    danger: '苔甲虫身披重甲，在雾中自愈。',
    advice: '用破晓磁轨穿甲，配一门喷火炮。',
    preset: 2,
  },
  wind: {
    name: '长风高架',
    ink: '#baebff',
    icon: 'wing',
    x: 85,
    y: 41.5,
    weather: '强风',
    climate: '顺风时飞翼攻击频率 +50%，防空炮威力 +25%。',
    boss: '掠风隼王',
    trick: '空中首领。重击间隔仅 3 秒，宜集火速攻。',
    enemy: 'swift',
    danger: '疾风隼比普通飞翼更早发起俯冲。',
    advice: '切到防空优先，猎空双联能连击。',
    preset: 1,
  },
  hive: {
    name: '蜂巢关',
    ink: '#ffa2d7',
    icon: 'power',
    x: 83.9,
    y: 79,
    weather: '晶尘',
    climate: '晶尘中电弧伤害 +35%。',
    boss: '紫晶巢后',
    trick: '有护巢虫存活时减伤 55%，先打掉粉色护卫。',
    enemy: 'brood',
    danger: '护巢虫大量拥来，替巢后支撑晶盾。',
    advice: '用火箭和雷暴线圈扫掉护卫。',
    preset: 0,
  },
  city: {
    name: '曙光城',
    ink: '#ffdb87',
    icon: 'star',
    x: 49.4,
    y: 73.3,
    weather: '电暴',
    climate: '带电时激光和磁轨伤害 +30%。',
    boss: '钟楼铁卫',
    trick: '力场减伤 45%，点选集火可穿透，主炮能短暂破防。',
    enemy: 'drone',
    danger: '铁翼侦察机同时属于飞翼与重甲。',
    advice: '用磁轨和猎空双联交替拦截。',
    preset: 2,
  },
}
export const regionAt = (n) => regions[zone(n)]
export const airborne = (e) =>
  ['fly', 'rime', 'swift', 'drone', 'wingbeast'].includes(e.kind) ||
  (e.kind === 'queen' && !e.warden && (e.region === 'lake' || e.region === 'wind'))
export const armored = (e) => ['brute', 'moss', 'drone', 'ironhide'].includes(e.kind)
export const forecast = (n) =>
  isBoss(n) && !['lake', 'wind', 'hive'].includes(zone(n)) ? 2 : regionAt(n).preset
export const weatherHigh = (time) => time % 8 >= 4
export const hazards = {
  rime: {
    name: '霜翎',
    life: 55,
    damage: 14,
    speed: 3.47,
    reach: 5.2,
    attack: 2.35,
    size: 0.84,
    base: 'fly',
    color: 0x79edff,
  },
  coal: {
    name: '炭火虫',
    life: 46,
    damage: 16,
    speed: 4.26,
    reach: 2.05,
    attack: 1.55,
    size: 0.73,
    base: 'bug',
    color: 0xff6a38,
  },
  moss: {
    name: '苔甲虫',
    life: 142,
    damage: 24,
    speed: 2.08,
    reach: 2.45,
    attack: 2.45,
    size: 1.13,
    base: 'brute',
    color: 0x9fe879,
  },
  swift: {
    name: '疾风隼',
    life: 44,
    damage: 13,
    speed: 4.61,
    reach: 4.18,
    attack: 1.97,
    size: 0.79,
    base: 'fly',
    color: 0xc2ecff,
  },
  brood: {
    name: '护巢虫',
    life: 52,
    damage: 11,
    speed: 3.21,
    reach: 2.03,
    attack: 1.72,
    size: 0.71,
    base: 'bug',
    color: 0xff7cda,
  },
  drone: {
    name: '铁翼侦察机',
    life: 92,
    damage: 21,
    speed: 3.11,
    reach: 4.91,
    attack: 2.33,
    size: 0.94,
    base: 'fly',
    color: 0xffcb62,
  },
}
export function localEnemy(region, kind, row, slot) {
  if (region === 'rust') return kind
  if (region === 'forge' && (slot === 0 || kind === 'brute' || (row === 3 && slot === 1))) return 'coal'
  if (region === 'marsh' && (kind === 'brute' || !slot)) return 'moss'
  if ((region === 'lake' || region === 'wind') && (!slot || (kind === 'fly' && row % 2 === 1)))
    return regions[region].enemy
  if (region === 'hive' && (slot === 1 || slot === 3)) return 'brood'
  if (region === 'city' && (slot === 0 || (kind === 'fly' && row % 2 === 1))) return 'drone'
  return kind
}
export function barrier(b, e) {
  if (e.warden) return b.enemies.some((a) => a.wing && a.hp > 0) ? 0.8 : 0
  if (e.kind !== 'queen' || e.exposed > 0) return 0
  if (e.region === 'marsh' && !e.burn && !e.embers.length) return 0.36
  if (e.region === 'hive' && b.enemies.some((a) => a.kind === 'brood' && a.hp > 0)) return 0.55
  if (e.region === 'city' && b.focus !== e.id) return 0.45
  return 0
}
export function weatherPower(region, kind, time) {
  if (!weatherHigh(time)) return 1
  if (region === 'forge' && kind === 'ember') return 1.65
  if (region === 'wind' && kind === 'flak') return 1.25
  if (region === 'hive' && kind === 'arc') return 1.35
  if (region === 'city' && (kind === 'laser' || kind === 'rail')) return 1.3
  return 1
}
