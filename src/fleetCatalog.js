// Public, stable ids. They are also used by the save format and the 3D workshop.
export const chassis = {
  engine: {
    name: '星火机车',
    icon: 'train',
    paint: 0xff7c39,
    start: 'burst',
    role: '列车长',
    trait: '全列增伤',
    text: '牵引全列。每级强化所有炮塔。',
  },
  guard: {
    name: '铁壁战车',
    icon: 'shield',
    paint: 0xe98740,
    start: 'rocket',
    role: '装甲师',
    trait: '坚固装甲',
    text: '额外提供车体耐久，适合硬扛首领。',
  },
  cargo: {
    name: '拾荒货仓',
    icon: 'chest',
    paint: 0x5ed1a2,
    start: 'frost',
    role: '回收员',
    trait: '巡航增收',
    text: '回收轨道边的零件，增加每分钟收益。',
  },
  forge: {
    name: '流火工坊',
    icon: 'gear',
    paint: 0xff6364,
    start: 'ember',
    role: '机修师',
    trait: '途中修复',
    text: '在战斗中持续焊补列车装甲。',
  },
  frost: {
    name: '雪线冷舱',
    icon: 'ice',
    paint: 0x66e9ff,
    start: 'frost',
    role: '制冷师',
    trait: '碎冰追击',
    text: '全列对减速的目标造成额外伤害。',
  },
  volt: {
    name: '雷鸣电站',
    icon: 'power',
    paint: 0xb290ff,
    start: 'arc',
    role: '电气师',
    trait: '超频供电',
    text: '加速全列炮塔装填，缩短脉冲冷却。',
  },
  sky: {
    name: '游隼天台',
    icon: 'wing',
    paint: 0xffb4d7,
    start: 'flak',
    role: '领航员',
    trait: '空中校准',
    text: '为全列标记飞翼和首领的弱点。',
  },
}
export const carIds = Object.keys(chassis)
export const weapons = {
  burst: {
    name: '蜂群机炮',
    icon: 'cannon',
    paint: 0xffbf55,
    hit: 9,
    cd: 0.33,
    aim: 'close',
    text: '速射近敌，补刀效率高。',
  },
  frost: {
    name: '极寒喷射',
    icon: 'ice',
    paint: 0x6eeaff,
    hit: 13,
    cd: 0.84,
    aim: 'close',
    text: '冻结一小片区域，减速 48% 持续 2 秒。',
  },
  rocket: {
    name: '流星火箭',
    icon: 'rocket',
    paint: 0xff7654,
    hit: 31,
    cd: 1.55,
    aim: 'strong',
    text: '爆炸波及周围 3.8 米，擅长清理虫群。',
  },
  arc: {
    name: '雷暴线圈',
    icon: 'power',
    paint: 0xb597ff,
    hit: 21,
    cd: 1.1,
    aim: 'close',
    text: '电弧在附近最多 4 个目标间跳跃。',
  },
  rail: {
    name: '破晓磁轨',
    icon: 'shot',
    paint: 0x70fcc8,
    hit: 55,
    cd: 1.89,
    aim: 'strong',
    text: '射穿甲壳，重甲和首领受伤提高 70%。',
  },
  flak: {
    name: '猎空双联',
    icon: 'wing',
    paint: 0xfcc8e7,
    hit: 14,
    cd: 0.55,
    aim: 'air',
    text: '对空主击 200%、追击 130%。对地主击 74%、追击 32%。',
  },
  ember: {
    name: '熔岩喷火',
    icon: 'flame',
    paint: 0xff5442,
    hit: 7,
    cd: 0.42,
    aim: 'close',
    text: '点燃附近虫群，持续灼烧 2.4 秒。',
  },
  laser: {
    name: '日冕激光',
    icon: 'sun',
    paint: 0xffee8e,
    hit: 10,
    cd: 0.52,
    aim: 'strong',
    text: '持续锁定同一目标，伤害最多提升 150%。',
  },
}
export const gunIds = Object.keys(weapons)
export const starBonus = (stars) => Number(stars >= 2) + Number(stars >= 5) + Number(stars >= 8)
export const starPerks = {
  burst: '射速 +4%',
  rocket: '爆炸半径 +0.3 米',
  frost: '减速 +0.25 秒',
  arc: '跳电距离 +0.6 米',
  rail: '对重甲和首领倍率 +0.1',
  flak: '对空主击倍率 +0.15',
  ember: '灼烧 +0.3 秒',
  laser: '连续增伤上限 +15%',
}
// One visual change for each early star milestone, then a different
// livery every ten stars. The same model appears on both journeys.
export const gunStage = (lv) => (lv >= 10 ? Math.floor(lv / 10) + 2 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0)
export function gunAppearance(lv) {
  const stage = gunStage(lv)
  return stage < 3 ? ['原型', '瞄具', '护板'][stage] : '翼片 ' + (stage - 2)
}
export const aims = { close: '近车优先', strong: '重甲优先', air: '防空优先', weak: '残血优先' }
export const grades = ['R', 'SR', 'SSR']
export const lines = [
  '锈湾前哨',
  '雷鸣海峡',
  '极光雪岭',
  '赤焰熔炉',
  '荆棘花谷',
  '长风高架',
  '琥珀沙海',
  '午夜剧院',
  '曙光工坊',
  '灯火长街',
]
export function tint(number) {
  return '#' + number.toString(16).padStart(6, '0')
}
export function compact(num) {
  if (num >= 1e12) return (num / 1e12).toFixed(2) + '兆'
  if (num >= 1e8) return (num / 1e8).toFixed(2) + '亿'
  if (num >= 1e5) return (num / 1e4).toFixed(2) + '万'
  return Math.floor(num).toLocaleString('en-US')
}
export const sockets = (lv) => 1 + Number(lv >= 3) + Number(lv >= 6) + Number(lv >= 10)
export function bodyForm(lv) {
  const count = sockets(lv),
    cycle = Math.floor(lv / 10)
  const name =
    cycle > 0
      ? ['星海', '辉光', '极夜', '赤金', '翡翠', '苍穹'][(cycle - 1) % 6] + ' · ' + cycle
      : ['原型', '重装', '破阵'][count - 1]
  return { count, cycle, name, next: cycle > 0 ? (cycle + 1) * 10 : [3, 6, 10][count - 1] }
}

// Each pair on duty from a district adds one tier to its train-wide effect.
export const links = [
  ['同舟共济', 'damage', '全列伤害', 4],
  ['逆风飞行', 'antiAir', '对飞翼伤害', 14],
  ['冰下回声', 'shatter', '对减速目标伤害', 12],
  ['千锤百炼', 'armor', '列车耐久', 8],
  ['开花结果', 'rate', '巡航收益', 10],
  ['风车之歌', 'haste', '装填速度', 5],
  ['沙海探灯', 'heavy', '对重甲伤害', 12],
  ['终幕齐奏', 'pulse', '脉冲威力', 18],
  ['零点校准', 'elite', '对首领伤害', 12],
  ['万家灯火', 'prize', '战斗铆币', 10],
].map(([name, key, stat, buff], i) => ({ name, key, stat, buff, line: lines[i] }))
export const idLabel = (id) => String(id + 1).padStart(2, '0')
export const lineIndex = (id) => Math.floor(id / 8)
export const personBonus = (p, copies = 1) =>
  12 + p.rank * 6 + Math.round(Math.sqrt(Math.max(0, copies - 1)) * 6)
export const affinity = 30
export const exchangeCost = (p) => [12, 40, 120][p.rank]
