// The original seven patrol biomes still own the enemies and the old station
// stories. A destination chooses the biome; the patrol counter owns difficulty.
export const stations = [
  {
    name: '中央车站',
    short: '中央',
    zone: 'rust',
    x: 50,
    y: 36.4,
    ink: '#ffcd75',
    icon: 'train',
    boon: '车站护送 · 发车护盾 12%',
    letter: '钟楼停了十七年。今天六点，扳道工让它和第一班车一起出发。',
  },
  {
    name: '幸存者都市',
    short: '都市',
    zone: 'wind',
    x: 50.5,
    y: 11.2,
    ink: '#b1f8a3',
    icon: 'sun',
    boon: '风车供电 · 炮塔射速 +12%',
    letter: '屋顶的水箱改成了菜园。临走时，孩子们往车窗里塞了一袋沉甸甸的种子。',
  },
  {
    name: '废弃工厂',
    short: '工厂',
    zone: 'hive',
    x: 15,
    y: 36,
    ink: '#ffb181',
    icon: 'gear',
    boon: '重铸炮管 · 炮击伤害 +12%',
    letter: '吊车缓慢地放下一段新轨。油污下的白漆，还是老师傅当年的笔迹。',
  },
  {
    name: '冰封矿区',
    short: '矿区',
    zone: 'lake',
    x: 84,
    y: 36.5,
    ink: '#9de6ff',
    icon: 'ice',
    boon: '冷凝回路 · 脉冲冷却 −20%',
    letter: '冰川下还有人在用矿灯打信号。隔着山，我们用车头的灯回了一声平安。',
  },
  {
    name: '感染禁区',
    short: '禁区',
    zone: 'marsh',
    x: 15.5,
    y: 60.5,
    ink: '#efa1ff',
    icon: 'herb',
    boon: '菌丝贴片 · 每秒恢复 0.6% 耐久',
    letter: '防护服的靴底粘了一朵紫色小花。回站后，医生确认它没有感染。',
  },
  {
    name: '火山隧道',
    short: '隧道',
    zone: 'forge',
    x: 50,
    y: 62,
    ink: '#ff956d',
    icon: 'flame',
    boon: '地热蓄能 · 脉冲威力 +40%',
    letter: '隧道尽头的温室刚收第一茬麦子。熔岩还在翻滚，面包倒是先烤好了。',
  },
  {
    name: '荒原要塞',
    short: '要塞',
    zone: 'rust',
    x: 84,
    y: 60.5,
    ink: '#ffd88b',
    icon: 'shield',
    boon: '复合装甲 · 承伤 −15%',
    letter: '城门边重新挂起了时刻表。哨兵说，好多年没听见站台上有人喊让一让了。',
  },
  {
    name: '终焉之城',
    short: '终焉',
    zone: 'city',
    x: 50.5,
    y: 84,
    ink: '#ff93a3',
    icon: 'power',
    boon: '旧城扫描 · 集火伤害额外 +30%',
    letter: '黑塔每晚广播一次末日警报。今夜，收音机里传来了另一座城市的早安。',
  },
]
// Stable edge ids for the save file. The last four are reopened when the
// player has physically reached both ends via the main line.
export const tracks = [
  [0, 1, 'C47 30 55 21'],
  [0, 2, 'C39 39 29 30'],
  [0, 3, 'C61 31 73 42'],
  [0, 5, 'C53 48 43 50'],
  [2, 4, 'C10 45 21 51'],
  [4, 5, 'C31 52 35 66'],
  [3, 6, 'C80 50 91 45'],
  [5, 6, 'C60 55 71 65'],
  [5, 7, 'C45 70 53 73'],
  [1, 2, 'C30 10 38 24'],
  [1, 3, 'C71 12 70 23'],
  [4, 7, 'C19 77 40 72'],
  [6, 7, 'C81 79 62 70'],
]
export const mainTracks = 9
export const lineId = (a, b) => tracks.findIndex(([u, v]) => (a === u && b === v) || (a === v && b === u))
export function countBits(mask) {
  let n = 0
  for (let x = mask; x; x &= x - 1) n++
  return n
}
export function explored(lines) {
  let bits = 1
  for (const [i, [u, v]] of tracks.entries()) if (lines & (1 << i)) bits |= (1 << u) | (1 << v)
  return bits
}
export const visited = (s) => countBits(explored(s.network.lines))
export function accessible(lines, index) {
  if (index < 0 || index >= tracks.length) return false
  if (index < mainTracks) return true
  const bits = explored(lines)
  const [a, b] = tracks[index]
  return !!(bits & (1 << a) && bits & (1 << b))
}
const isStop = (i) => Number.isInteger(i) && i >= 0 && i < stations.length
export function validPath(lines, path) {
  return (
    Array.isArray(path) &&
    path.length >= 2 &&
    path.length <= stations.length &&
    new Set(path).size === path.length &&
    path.every((id, i) => isStop(id) && (!i || accessible(lines, lineId(path[i - 1], id))))
  )
}
// Breadth-first in declared track order. For a direct route show a scenic
// alternative too. Editing a path manually is not limited to those suggestions.
export function pathsBetween(lines, start, end) {
  if (!isStop(start) || !isStop(end) || start === end) return []
  const queue = [[start]],
    found = []
  for (let i = 0; i < queue.length && found.length < 3; i++) {
    const path = queue[i],
      here = path.at(-1)
    if (here === end) {
      found.push(path)
      continue
    }
    for (const [j, [u, v]] of tracks.entries()) {
      if (here !== u && here !== v) continue
      const next = here === u ? v : u
      if (!path.includes(next) && accessible(lines, j)) queue.push([...path, next])
    }
  }
  return found
}
// Stateless streams keep the forecast independent of camera, effects, crew
// draws and button presses. The same rail and completed-leg index replay.
export function drawSeed(seed, serial, line, stream) {
  let x =
    (seed ^
      Math.imul(serial + 1, 0x9e3779b9) ^
      Math.imul(line + 13, 0x85ebca6b) ^
      Math.imul(stream + 37, 0xc2b2ae35)) >>>
    0
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d)
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b)
  return (x ^ (x >>> 16)) >>> 0
}
export const signalTime = 5.2
export const journalSize = 8
export const weatherTypes = {
  clear: ['晴朗', '日照稳定，炮塔照常开火。', 'sun'],
  rain: ['阵雨', '电弧和电磁武器伤害 +35%。', 'rain'],
  snow: ['暴风雪', '敌人移动减慢 25%，炮塔射速降低 10%。', 'ice'],
  sand: ['沙尘暴', '远处敌人减伤 25%，集火或雷达可穿透。', 'sand'],
  storm: ['雷暴', '脉冲威力 +50%，第 12 秒补满脉冲。', 'power'],
  mist: ['浓雾', '敌人攻击减慢 18%，抢修冷却缩短 25%。', 'cloud'],
}
const skies = [
  ['clear', 'rain', 'mist', 'clear', 'storm'],
  ['rain', 'clear', 'storm', 'rain', 'clear'],
  ['sand', 'storm', 'clear', 'rain', 'mist'],
  ['snow', 'snow', 'mist', 'snow', 'clear'],
  ['mist', 'rain', 'mist', 'storm', 'rain'],
  ['storm', 'sand', 'clear', 'storm', 'rain'],
  ['sand', 'clear', 'sand', 'storm', 'sand'],
  ['rain', 'storm', 'mist', 'storm', 'storm'],
]
export const dawn = (wins) => (5 + 3 * (wins % 8)) % 24
export const clockAt = (wins, seconds = 0) => (dawn(wins) + Math.min(3, seconds / 6)) % 24
export function clockText(hour) {
  const show = (n) => String(n).padStart(2, '0')
  const minute = Math.floor(hour * 60) % 1440
  return show(Math.floor(minute / 60)) + ':' + show(minute % 60)
}
export const night = (hour) => hour < 6 || hour >= 18
// 0 survivors, 1 merchant, 2 armory, 3 lab, 4 collapse, 5 weather station,
// 6 parallel-train ambush, 7 the hidden sun engine. The first dispatch
// teaches free responses, while optional danger lines make both bosses findable.
const scenes = [
  [0, 1, 2, 4, 0],
  [0, 1, 0, 1, 3],
  [2, 4, 2, 1, 0],
  [4, 5, 0, 3, 2],
  [3, 0, 3, 2, 4],
  [5, 4, 2, 1, 5],
  [2, 1, 4, 0, 1],
  [3, 4, 1, 0, 2],
]
export function forecastLeg(net, from, to, risk, offset = 0) {
  const line = lineId(from, to),
    serial = net.legs + offset
  const draw = (stream) => drawSeed(net.seed, serial, from * 8 + to, stream)
  let sky = skies[to][draw(0) % 5]
  let event = scenes[to][draw(1) % 5]
  if (!risk && serial === 0 && from === 0) {
    event = [0, 0, 2, 4, 3, 5, 1, 3][to]
    sky = ['clear', 'rain', 'sand', 'snow', 'mist', 'storm', 'sand', 'storm'][to]
  }
  if (risk) {
    const roll = draw(2) % 12
    if (to === 7 || (to !== 6 && serial >= 6 && roll === 0)) event = 7
    else if (to === 6 || roll < 4) event = 6
    if (sky === 'clear') sky = to === 3 ? 'snow' : to === 6 ? 'sand' : 'storm'
  }
  if (event === 5 && sky !== 'sand' && sky !== 'snow') sky = 'storm'
  if (event === 7) sky = 'storm'
  return { from, to, line, risk, serial, sky, event, variant: draw(3), region: stations[to].zone }
}
export function currentLeg(s) {
  const net = s.network,
    p = net?.plan
  if (!p) return null
  return { ...forecastLeg(net, net.at, p.path[p.index], p.risk), pick: p.pick, crew: p.crew }
}
export function networkDefaults(now) {
  return {
    seed: drawSeed(Math.trunc(now), 1, 0, 9),
    at: 0,
    legs: 0,
    lines: 0,
    danger: 0,
    signals: 0,
    saved: 0,
    victories: 0,
    guards: 0,
    plan: null,
    log: [],
  }
}
export function setItinerary(s, path, risk, crew, loop = false) {
  const net = s.network
  if (
    net.plan ||
    !validPath(net.lines, path) ||
    path[0] !== net.at ||
    ![risk, crew, loop].every((v) => typeof v === 'boolean') ||
    (loop && !crew)
  )
    return false
  net.plan = { path: [...path], index: 1, risk, crew, loop, pick: -2 }
  return true
}
export function cancelItinerary(s) {
  if (!s.network.plan) return false
  s.network.plan = null
  return true
}
export function moveTrain(net, leg) {
  const p = net.plan
  net.at = leg.to
  net.lines |= 1 << leg.line
  if (p.risk) net.danger |= 1 << leg.line
  net.signals |= 1 << leg.event
  net.legs = Math.min(Number.MAX_SAFE_INTEGER, net.legs + 1)
  p.pick = -2
  if (++p.index === p.path.length) {
    if (!p.loop) net.plan = null
    else {
      p.index = 1
      p.path.reverse()
    }
  }
}
// Copy only the mutable routing branch for trial battles. Neither a rehearsal
// nor an offline forecast can consume a signal, clear a rail or claim loot.
export function copyNetwork(n) {
  const p = n.plan
  return { ...n, plan: p ? { ...p, path: p.path.slice() } : null, log: n.log.slice() }
}

export function entryAt(net, i) {
  const item = net.log[i]
  return { ...forecastLeg(net, item.from, item.to, item.risk, -i - 1), ...item }
}
const bool = (v) => typeof v === 'boolean'
const validPick = (event, pick, crew) =>
  Number.isInteger(pick) && pick >= 0 && pick <= (crew ? 0 : [1, 2, 1, 1, 2, 1, 2, 1][event])
export function validNetwork(s, exact, whole) {
  const n = s.network
  if (!exact(n, Object.keys(networkDefaults(1))) || !isStop(n.at) || !whole(n.seed) || n.seed > 0xffffffff)
    return false
  if (
    !['legs', 'lines', 'signals', 'danger', 'saved', 'victories', 'guards'].every((key) => whole(n[key])) ||
    n.legs > s.wins ||
    n.lines >= 1 << tracks.length ||
    n.signals > 255 ||
    n.danger >= 1 << tracks.length ||
    n.danger & ~n.lines ||
    n.saved + n.victories + n.guards > n.legs ||
    (n.saved && !(n.signals & 1)) ||
    (n.victories && !(n.signals & 64)) ||
    (n.guards && !(n.signals & 128)) ||
    Math.max(countBits(n.signals), countBits(n.lines)) > n.legs
  )
    return false
  const bits = explored(n.lines)
  // Reopened sidings cannot have been used to discover either end.
  let reached = 1
  for (let turn = 0; turn < stations.length; turn++)
    for (let i = 0; i < mainTracks; i++) {
      const [a, b] = tracks[i],
        pair = (1 << a) | (1 << b)
      if (n.lines & (1 << i) && reached & pair) reached |= pair
    }
  if (reached !== bits || !(bits & (1 << n.at))) return false
  const p = n.plan
  if (p !== null) {
    if (
      !exact(p, ['path', 'index', 'risk', 'crew', 'loop', 'pick']) ||
      !validPath(n.lines, p.path) ||
      !whole(p.index, 1) ||
      p.index >= p.path.length ||
      p.path[p.index - 1] !== n.at ||
      ![p.crew, p.risk, p.loop].every(bool) ||
      (p.loop && !p.crew)
    )
      return false
    for (let i = 1; i < p.index; i++) if (!(n.lines & (1 << lineId(p.path[i - 1], p.path[i])))) return false
    if (p.pick !== -2 && !(p.pick === -1 && !p.crew) && !validPick(currentLeg(s).event, p.pick, p.crew))
      return false
  }
  if (!Array.isArray(n.log) || n.log.length !== Math.min(n.legs, journalSize)) return false
  let end = n.at,
    links = 0,
    stops = 1,
    events = 0,
    risky = 0,
    saved = 0,
    victories = 0,
    guards = 0
  for (let i = n.log.length - 1; i >= 0; i--) {
    const r = n.log[i]
    if (
      !exact(r, ['from', 'to', 'risk', 'crew', 'pick', 'stage', 'first', 'opened', 'bonus']) ||
      !isStop(r.from) ||
      !isStop(r.to) ||
      ![r.risk, r.crew, r.first, r.opened].every(bool) ||
      !whole(r.stage, 1) ||
      r.stage > s.best ||
      !whole(r.bonus, 1)
    )
      return false
    const { line, event } = entryAt(n, i)
    if (i === n.log.length - 1) {
      if (n.legs <= journalSize && r.from !== 0) return false
      end = r.from
      stops |= 1 << end
    }
    const edge = 1 << line
    if (
      line < 0 ||
      r.from !== end ||
      !(n.lines & edge) ||
      !(n.signals & (1 << event)) ||
      (r.risk && !(n.danger & edge)) ||
      !validPick(event, r.pick, r.crew) ||
      (r.opened && links & edge) ||
      (r.first && (!r.opened || stops & (1 << r.to) || line >= mainTracks))
    )
      return false
    if (
      n.legs <= journalSize &&
      (r.first === !!(stops & (1 << r.to)) || r.opened === !!(links & edge) || !accessible(links, line))
    )
      return false
    links |= edge
    stops |= 1 << r.to
    events |= 1 << event
    if (r.risk) risky |= edge
    if (event === 0 && r.pick === 1) saved++
    if (event === 6 && r.pick === 2) victories++
    if (event === 7 && r.pick === 1) guards++
    end = r.to
  }
  if (
    n.legs <= journalSize &&
    (links !== n.lines ||
      risky !== n.danger ||
      events !== n.signals ||
      saved !== n.saved ||
      victories !== n.victories ||
      guards !== n.guards)
  )
    return false
  return end === n.at && saved <= n.saved && victories <= n.victories && guards <= n.guards
}
