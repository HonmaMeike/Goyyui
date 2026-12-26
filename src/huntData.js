// Public IDs and record order are part of the portable save. A contract has
// no separate wallet, inventory of trains or copy of the player's team.
export const rivals = [
  {
    id: 'raider',
    name: '荒原掠夺号',
    accent: 0xff7843,
    icon: 'speed',
    subtitle: '荒原高架 · 高速劫掠',
    threat: '抢走货箱',
    counter: '先打动力车',
    intel: '掠夺钩会拖走敌车上的货箱。打掉动力车可切断绞索，并大幅降低它的射速。',
    order: ['drive', 'command', 'battery', 'ammo', 'cargo', 'repair'],
    hull: 940,
    shell: 14,
    armorRate: 0.018,
    interval: 3.4,
    seconds: 68,
  },
  {
    id: 'bastion',
    name: '铁甲巨兽号',
    accent: 0xffc15c,
    icon: 'shield',
    subtitle: '炼钢厂 · 重装防线',
    threat: '复合装甲',
    counter: '集中击穿',
    intel: '每节车厢都有独立装甲。集中命中同一节更快破甲，磁轨与穿甲进化尤其有效。弹药殉爆无视装甲。',
    order: ['drive', 'battery', 'repair', 'command', 'ammo', 'cargo', 'battery'],
    hull: 1620,
    shell: 22,
    armorRate: 0.018,
    interval: 3.25,
    seconds: 80,
  },
  {
    id: 'hive',
    name: '蜂巢母舰号',
    accent: 0x7be6ac,
    icon: 'drone',
    subtitle: '毒雾栈桥 · 蜂群空袭',
    threat: '无人机与机械虫',
    counter: '拆除机库',
    intel: '机库轮流投放飞行无人机与机械虫。防空炮会先拦截飞行器，也能手动集火机库断掉增援。',
    order: ['drive', 'hangar', 'repair', 'command', 'battery', 'ammo', 'cargo', 'hangar'],
    hull: 2750,
    shell: 29,
    armorRate: 0.018,
    interval: 3.05,
    seconds: 90,
  },
  {
    id: 'ghost',
    name: '极寒幽灵号',
    accent: 0x76dcff,
    icon: 'ice',
    subtitle: '冰川峡谷 · 低温封锁',
    threat: '冻结炮位',
    counter: '主炮解冻',
    intel: '冷凝车持续冻结我方炮塔，装填减慢。用主炮为全列解冻，或者提前摧毁冷凝车。',
    order: ['drive', 'frost', 'battery', 'command', 'ammo', 'cargo', 'repair', 'frost'],
    hull: 4450,
    shell: 40,
    armorRate: 0.0145,
    salvo: 0.87,
    interval: 2.85,
    seconds: 92,
  },
  {
    id: 'apocalypse',
    name: '天启歼灭号',
    accent: 0xec8bff,
    icon: 'shot',
    subtitle: '断层隧道 · 蓄能贯穿',
    threat: '巨型轨道炮',
    counter: '蓄力时打断',
    intel: '轨道炮蓄力后贯穿多节车厢。蓄力时发射主炮或击毁炮车可以打断它，失能车厢能用抢修救回。',
    order: ['drive', 'battery', 'railgun', 'repair', 'command', 'ammo', 'cargo', 'battery', 'railgun'],
    hull: 7350,
    shell: 52,
    armorRate: 0.012,
    salvo: 0.72,
    interval: 2.7,
    seconds: 105,
  },
  {
    id: 'ark',
    name: '终焉方舟号',
    accent: 0xff516c,
    icon: 'hex',
    subtitle: '永夜天堑 · 三段决战',
    threat: '相位护盾',
    counter: '先拆盾阵',
    intel: '护盾车独立供能，阶段切换时会重建护盾。先拆盾阵，再拆机库和重炮。最终阶段指挥车会全力反击。',
    order: [
      'drive',
      'shield',
      'hangar',
      'battery',
      'ammo',
      'command',
      'railgun',
      'repair',
      'cargo',
      'frost',
      'shield',
      'battery',
    ],
    hull: 12500,
    shell: 63,
    armorRate: 0.008,
    salvo: 0.55,
    interval: 2.4,
    seconds: 126,
  },
]
export const targetTypes = {
  drive: ['动力车', 'speed', '切断牵引，减速并降低敌方攻速'],
  battery: ['炮击车', 'cannon', '消除一门重炮的齐射威胁'],
  ammo: ['弹药车', 'flame', '连锁殉爆，震伤其他战斗车厢'],
  repair: ['维修车', 'gear', '停止修复受损的敌车'],
  command: ['指挥车', 'flag', '扰乱指挥，延迟并削弱敌方火力'],
  cargo: ['物资车', 'chest', '保住它，胜利时可缴获组件'],
  hangar: ['机库车', 'drone', '切断一条无人机与机械虫补给线'],
  frost: ['冷凝车', 'ice', '减少冻结炮塔的冷凝脉冲'],
  railgun: ['轨道炮', 'shot', '打断蓄能，摧毁一门轨道炮'],
  shield: ['护盾车', 'shield', '削减护盾并阻止下一阶段再生'],
  drone: ['无人机', 'wing', '拦截空中威胁'],
  bug: ['机械虫', 'paw', '消灭近身威胁'],
}
export const tactics = [
  ['拆解', '优先盾阵、特殊武器和弹药，主动打断威胁。'],
  ['夺货', '先切动力，远离货箱，尽量避免波及物资车。'],
  ['压制', '先拆指挥与维修，再压制敌人的炮火。'],
]
export const maxThreat = 99
export function huntDefaults() {
  return {
    tactic: 0,
    records: rivals.map(() => ({ wins: 0, recovered: 0, level: 0, time: 0, cleared: [], intact: false })),
    rigs: {},
  }
}
export const unlockedRivals = (s) => Math.min(rivals.length, 1 + beaten(s))
export const beaten = (s) => s.hunt.records.filter((r) => r.level).length
export const recovered = (s) => s.hunt.records.reduce((n, r) => n + r.recovered, 0)
// Veteran trains can skip ahead without collecting any skipped prizes.
export function threatLimit(s, i) {
  return Math.min(maxThreat, Math.max(1 + 3 * (s.cars[0].lv - 1), s.hunt.records[i].level + 1))
}
export function eligible(s, i, level) {
  return (
    Number.isInteger(i) &&
    i >= 0 &&
    i < unlockedRivals(s) &&
    Number.isInteger(level) &&
    level > 0 &&
    level <= threatLimit(s, i)
  )
}
