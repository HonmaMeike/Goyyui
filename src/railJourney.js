import { validEscorts } from './railRescue.js'

// The entire campaign is described in five legs. Branch rewards are granted on
// safe arrival, once. Only station snapshots cross the save boundary.
export const routes = {
  rust: {
    name: '锈湾前哨',
    dest: '断桥营地',
    length: 30,
    title: '穿过锈谷',
    brief: '自动开火 · 点敌人集火',
    light: 0xffdb9a,
    sky: 0xffefda,
    ground: 0xa7abd1,
    sun: 2.32,
    ambient: 1.54,
    mist: 0xffbc81,
    first: 16,
    interval: 19,
  },
  lake: {
    dest: '冰湖救援站',
    length: 40,
    title: '冰封湖',
    brief: '飞翼成群，抵站增援一名电工',
    icon: 'ice',
    reward: '额外营救一名电工。',
    light: 0xfff2e4,
    sky: 0xd6f8ff,
    ground: 0xb0c1eb,
    sun: 2.2,
    ambient: 1.35,
    mist: 0xb4d6ed,
    first: 11,
    interval: 15,
  },
  forge: {
    dest: '熔炉货栈',
    length: 41,
    title: '赤焰熔炉',
    brief: '频繁落弹，抵站改装烈焰弹',
    icon: 'flame',
    reward: '烈焰弹使主炮伤害 +7。',
    light: 0xffa66b,
    sky: 0xffd0aa,
    ground: 0xe88973,
    sun: 2.05,
    ambient: 1.21,
    mist: 0xd67b5f,
    first: 6,
    interval: 9,
  },
  hive: {
    dest: '蜂巢关',
    length: 47,
    title: '巢穴围猎',
    brief: '击败母巢，留意孵化的虫群',
    light: 0xffa08b,
    sky: 0xffbed8,
    ground: 0xa27aaf,
    sun: 2.22,
    ambient: 1.25,
    mist: 0xd97f88,
    first: 8,
    interval: 12,
  },
  wind: {
    dest: '风塔电站',
    length: 45,
    title: '长风高架',
    brief: '空袭密集，抵站解锁余电回收',
    icon: 'wing',
    reward: '放电后返还 30% 电量。',
    light: 0xe2ecff,
    sky: 0x97cafb,
    ground: 0xa890c8,
    sun: 1.91,
    ambient: 1.4,
    mist: 0x92b4d3,
    first: 8,
    interval: 11,
  },
  marsh: {
    dest: '雾林岗哨',
    length: 46,
    title: '荆棘沼泽',
    brief: '重甲虫出没，抵站加装苔甲',
    icon: 'herb',
    reward: '苔甲增加 55 点车体与上限。',
    light: 0xe2f08d,
    sky: 0x95e9d9,
    ground: 0x8d95bb,
    sun: 1.81,
    ambient: 1.29,
    mist: 0x639e95,
    first: 9,
    interval: 14,
  },
  city: {
    dest: '曙光城',
    length: 60,
    title: '破晓前夜',
    brief: '巨兽蓄力时用电弧炮打断',
    light: 0xcddcfd,
    sky: 0x9cb4f5,
    ground: 0x929cd9,
    sun: 1.57,
    ambient: 1.09,
    mist: 0x717fa5,
    first: 10,
    interval: 12,
  },
}

export const legs = [['rust'], ['lake', 'forge'], ['hive'], ['wind', 'marsh'], ['city']]
export const upgrades = [
  { id: 'split', name: '钨芯弹头', icon: 'shot', desc: '主炮和支援炮伤害提高 25%' },
  { id: 'speed', name: '链式供弹', icon: 'cannon', desc: '主炮和支援炮射速提高 25%' },
  { id: 'battery', name: '超导线圈', icon: 'pulse', desc: '震荡波伤害翻倍，冷却缩短至 5 秒' },
  { id: 'wall', name: '复合装甲', icon: 'shield', desc: '车体上限提高 45，立刻修复 60 点' },
  { id: 'fuel', name: '余热回收', icon: 'speed', desc: '每次提速时修复 16 点车体' },
  { id: 'arc', name: '电容增幅', icon: 'power', desc: '电弧炮伤害提高 50%，每段多带 25% 电量' },
  { id: 'cryo', name: '冰裂弹匣', icon: 'ice', desc: '主炮与机炮攻击受减速的敌人，伤害额外提高 60%' },
  { id: 'guard', name: '防爆裙甲', icon: 'gear', desc: '每次落弹和巨兽重击伤害减半' },
]
export const uniforms = [
  { name: '炮手', icon: 'cannon', color: '#ffb550', ink: 0xef7228, desc: '全车射速 +8%' },
  { name: '机修', icon: 'gear', color: '#8aebae', ink: 0x37a867, desc: '每 6 秒修复 3 点' },
  { name: '电工', icon: 'power', color: '#7beaff', ink: 0x39cddd, desc: '每秒充能 +2%' },
]
export const crewNames = ['阿岚', '老蒋', '小满', '夏雨', '林叔', '七七']
export const stationName = (s) => (s.stage ? routes[s.path[s.stage - 1]].dest : routes.rust.name)
export const maxTier = 5
export function initial(seed) {
  return {
    stage: 0,
    hp: 125,
    maxHp: 125,
    scrap: 14,
    team: 0,
    jobs: [],
    escorts: [],
    cars: ['loco', 'coach'],
    built: false,
    level: 0,
    perks: [],
    pending: [],
    path: ['rust', null, 'hive', null, 'city'],
    kills: 0,
    seed,
  }
}
export function rewards(s, rnd) {
  const ids = upgrades.filter((u) => !s.perks.includes(u.id)).map((u) => u.id)
  for (let i = ids.length - 1; i > 0; i--) {
    const n = Math.floor(rnd(0, i + 1))
    ;[ids[i], ids[n]] = [ids[n], ids[i]]
  }
  return ids.slice(0, 3)
}
export function checkpoint(state, supplies) {
  return {
    version: 3,
    state: structuredClone(state),
    supplies: supplies.map(({ kind, slot, value }) => ({ kind, slot, value })),
  }
}

const list = (arr, limit) => Array.isArray(arr) && arr.length <= limit
const range = (n, low, high) => Number.isInteger(n) && n >= low && n <= high
const object = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
const distinct = (arr) => new Set(arr).size === arr.length
function keys(o, names) {
  return object(o) && Object.keys(o).length === names.length && names.every((k) => Object.hasOwn(o, k))
}
const stateKeys = Object.keys(initial(1))
const legacyKeys = stateKeys.filter((key) => key !== 'escorts')
export function restoreState(save) {
  const state = structuredClone(save.state)
  if (save.version === 2) state.escorts = []
  return state
}
export function validSave(save) {
  if (!keys(save, ['version', 'state', 'supplies']) || ![2, 3].includes(save.version)) return false
  const { state: s, supplies } = save
  const fields = save.version === 2 ? legacyKeys : stateKeys
  const beacon = object(s) && s.beacon === true
  if (beacon && s.stage !== 4) return false
  if (
    !keys(s, beacon ? [...fields, 'beacon'] : fields) ||
    !range(s.stage, 0, 4) ||
    (save.version === 3 && !validEscorts(s.escorts, s.stage)) ||
    !list(s.path, 5) ||
    s.path.length !== 5
  )
    return false
  for (let i = 0; i < 5; i++) {
    const choices = legs[i]
    if (choices.length === 1 || s.stage > i) {
      if (!choices.includes(s.path[i])) return false
    } else if (s.path[i] !== null && (i > s.stage || !choices.includes(s.path[i]))) return false
  }
  if (
    !range(s.seed, 1, 900000) ||
    !range(s.scrap, 0, 9999) ||
    !range(s.kills, 0, 9999) ||
    !range(s.team, 0, 6) ||
    !list(s.jobs, 6) ||
    s.team !== s.jobs.length ||
    s.team > s.stage + 1 + Number(s.stage > 1 && s.path[1] === 'lake') ||
    !s.jobs.every((j) => range(j, 0, 2))
  )
    return false
  if (
    !list(s.cars, 7) ||
    s.cars[0] !== 'loco' ||
    s.cars[1] !== 'coach' ||
    !s.cars.slice(2).every((c) => c === 'gun' || c === 'ice') ||
    typeof s.built !== 'boolean' ||
    s.cars.length > 2 + s.stage + Number(s.built) ||
    (s.built && s.cars.length < 3) ||
    !range(s.level, 0, maxTier)
  )
    return false
  if (
    !list(s.perks, 4) ||
    !list(s.pending, 3) ||
    (beacon && s.pending.length > 0) ||
    ![0, 3].includes(s.pending.length) ||
    s.perks.length + Number(s.pending.length > 0) !== s.stage
  )
    return false
  const upgradesHere = [...s.perks, ...s.pending]
  if (!distinct(upgradesHere) || !upgradesHere.every((id) => upgrades.some((u) => u.id === id))) return false
  const hp = 125 + (s.perks.includes('wall') ? 45 : 0) + (s.stage === 4 && s.path[3] === 'marsh' ? 55 : 0)
  if (s.maxHp !== hp || !range(s.hp, 1, hp)) return false
  if (
    !list(supplies, 3) ||
    !supplies.every(
      (it) =>
        keys(it, ['kind', 'slot', 'value']) &&
        range(it.slot, 0, 2) &&
        (it.slot === 2
          ? it.kind === 'help' && it.value === 1
          : it.kind === 'box' && range(it.value, 6 - it.slot, 10 - it.slot)),
    )
  )
    return false
  if (!distinct(supplies.map((it) => it.slot))) return false
  const rescued = s.stage + 1 + Number(s.stage > 1 && s.path[1] === 'lake')
  return s.team + Number(supplies.some((a) => a.kind === 'help')) <= rescued
}
