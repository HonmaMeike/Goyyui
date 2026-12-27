import { regionalStops } from './radioStories.js'
import { realms, landmarks, greetings } from './meridian.js'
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
    boon: '冷凝回路 · 主炮冷却 −20%',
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
    boon: '地热蓄能 · 主炮威力 +40%',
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
// Local coordinates leave a row under each pin for its caption. The old
// eight stops and thirteen rail numbers must stay in their original order.
const positions = [
  [14, 18],
  [48, 12],
  [85, 18],
  [73, 43],
  [22, 49],
  [15, 79],
  [50, 73],
  [84, 80],
]
const regionBenefits = [
  '临时停靠 · 发车护盾 12%',
  '风轮储能 · 炮塔射速 +12%',
  '工房校准 · 炮击伤害 +12%',
  '低温蓄力 · 主炮冷却 −20%',
  '生态修复 · 每秒恢复 0.6% 耐久',
  '蓄能熔芯 · 主炮威力 +40%',
  '防线加固 · 承伤 −15%',
  '通信引导 · 集火伤害额外 +30%',
]
for (const [id, stop] of stations.entries())
  Object.assign(stop, {
    profile: id,
    realm: 0,
    landmark: landmarks[id],
    call: greetings[id],
  })
for (const [index, [name, short, profile, call, letter]] of regionalStops.entries()) {
  const realm = 1 + Math.floor(index / 8),
    [x, y] = positions[index % 8]
  const { icon, zone } = stations[profile]
  stations.push({
    name,
    short,
    profile,
    landmark: landmarks[8 + index],
    call,
    letter,
    realm,
    zone,
    x,
    y,
    icon,
    ink: realms[realm].color,
    boon: regionBenefits[profile],
  })
}
export const gateways = [2, 3, 6, 7]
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
export const mainTracks = 9 // Length of the original contiguous core.
export const crossings = new Set()
const sidings = new Set([9, 10, 11, 12])
for (const [idx, from] of gateways.entries()) {
  const first = 8 * (idx + 1)
  crossings.add(tracks.length)
  tracks.push([from, first])
  const curves = [
    'C24 8 39 16',
    'C64 11 74 22',
    'C89 31 77 27',
    'C57 40 42 54',
    'C11 57 18 66',
    'C29 86 36 71',
    'C64 75 72 85',
  ]
  for (const [i, c] of curves.entries()) tracks.push([first + i, first + i + 1, c])
}
for (const start of [8, 16, 24, 32]) {
  sidings.add(tracks.length)
  tracks.push([start, start + 4, 'C22 28 11 40'])
}
for (const [a, b] of [
  [15, 20],
  [23, 24],
  [31, 39],
]) {
  crossings.add(tracks.length)
  sidings.add(tracks.length)
  tracks.push([a, b])
}
// These IDs participate in routing but have their own five-bit save masks.
// Never shift them into lines or danger, which already occupy 52 bits.
export const expressNames = ['晨钟高架', '追潮海桥', '极光天堑', '熔日飞梁', '云冠栈道']
export const expressRoutes = [
  [1, 5, 'C78 25 66 50'],
  [8, 15, 'C42 25 39 60'],
  [16, 23, 'C55 18 37 65'],
  [24, 31, 'C31 38 65 48'],
  [32, 39, 'C49 32 34 55'],
]
export const allTracks = tracks.concat(expressRoutes)
export const isExpress = (i) => Number.isInteger(i) && i >= tracks.length && i < allTracks.length
export const expressDefaults = () => ({ bridges: 0, express: 0, redExpress: 0 })
const expressMask = 2 ** expressRoutes.length - 1
export const siding = (i) => sidings.has(i)
// JS bitwise ops truncate to 32 bits. Arithmetic on our <=52-bit integers
// stays exact in existing JSON saves, including the new high rail numbers.
export const hasBit = (mask, i) => i >= 0 && Math.floor(mask / 2 ** i) % 2 === 1
export const setBit = (mask, i) => (hasBit(mask, i) ? mask : mask + 2 ** i)
export function countBits(mask) {
  let n = 0
  for (let part of [mask >>> 0, Math.floor(mask / 4294967296)]) for (; part; part &= part - 1) n++
  return n
}
export const allLines = 2 ** tracks.length - 1
const isStop = (i) => Number.isInteger(i) && i >= 0 && i < stations.length
const lookup = stations.map(() => new Int16Array(stations.length).fill(-1))
const neighbors = stations.map(() => [])
for (const [i, [u, v]] of allTracks.entries()) {
  lookup[u][v] = lookup[v][u] = i
  neighbors[u].push([v, i])
  neighbors[v].push([u, i])
}
export const lineId = (a, b) => lookup[a]?.[b] ?? -1
let previousMask = null,
  previousStamps
export function explored(lines) {
  if (lines === previousMask) return previousStamps
  let bits = 1
  for (const [i, [u, v]] of tracks.entries()) if (hasBit(lines, i)) bits = setBit(setBit(bits, u), v)
  previousMask = lines
  previousStamps = bits
  return bits
}
export const visited = (s) => countBits(explored(s.network.lines))
export const stampsFor = (lines, realm) => Math.floor(explored(lines) / 2 ** (realm * 8)) % 256
export const completed = (lines, realm) => stampsFor(lines, realm) === 255
export function traversed(net, line, risk = false) {
  if (isExpress(line)) return hasBit(risk ? net.redExpress : net.express, line - tracks.length)
  return Number.isInteger(line) && line < tracks.length && hasBit(risk ? net.danger : net.lines, line)
}
function markTraversal(net, line, risk) {
  if (isExpress(line)) {
    net.express = setBit(net.express, line - tracks.length)
    if (risk) net.redExpress = setBit(net.redExpress, line - tracks.length)
  } else {
    net.lines = setBit(net.lines, line)
    if (risk) net.danger = setBit(net.danger, line)
  }
}
export function accessible(lines, index, bridges = 0) {
  if (!Number.isInteger(index) || index < 0 || index >= allTracks.length) return false
  if (isExpress(index)) {
    if (!Number.isInteger(bridges) || bridges > expressMask || !hasBit(bridges, index - tracks.length))
      return false
  } else if (!siding(index)) return true
  const bits = explored(lines),
    [a, b] = allTracks[index]
  return hasBit(bits, a) && hasBit(bits, b)
}
export function validPath(lines, path, bridges = 0) {
  return (
    Array.isArray(path) &&
    path.length >= 2 &&
    path.length <= stations.length &&
    !path.includes(undefined) &&
    new Set(path).size === path.length &&
    path.every((id, i) => isStop(id) && (!i || accessible(lines, lineId(path[i - 1], id), bridges)))
  )
}
let priorLines = -1,
  priorBridges = -1,
  graph
function railway(lines, bridges) {
  if (lines !== priorLines || bridges !== priorBridges) {
    priorBridges = bridges
    priorLines = lines
    graph = neighbors.map((list) => list.filter(([, rail]) => accessible(lines, rail, bridges)))
  }
  return graph
}
// A single BFS supplies all 40 previews. The station's automatic route uses
// the same tie-breaker as the full map, even for routes over several borders.
export function shortestPaths(lines, from, bridges = 0) {
  const open = railway(lines, bridges),
    result = [],
    queue = [from]
  result[from] = [from]
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i]
    for (const [next] of open[at])
      if (!result[next]) {
        result[next] = [...result[at], next]
        queue.push(next)
      }
  }
  return result
}
function spur(open, start, end, blocked, omitted) {
  const parent = new Int8Array(stations.length).fill(-1)
  for (const avoiding of blocked) parent[avoiding] = -2
  const queue = [start]
  parent[start] = start
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]
    for (const [next, rail] of open[here]) {
      if (parent[next] !== -1 || omitted.includes(rail)) continue
      parent[next] = here
      if (next === end) {
        const out = [end]
        for (let u = here; u !== start; u = parent[u]) out.push(u)
        out.push(start)
        return out.reverse()
      }
      queue.push(next)
    }
  }
}
// Yen's loopless k-shortest paths, k=3. A breadth-first walk of every
// partial itinerary would explode after unlocking the transcontinental links.
export function pathsBetween(lines, start, end, bridges = 0) {
  if (!isStop(start) || !isStop(end) || start === end) return []
  const open = railway(lines, bridges),
    first = spur(open, start, end, [], [])
  if (!first) return []
  const paths = [first],
    queue = [],
    seen = new Set([first.join()])
  while (paths.length < 3) {
    const path = paths.at(-1),
      root = []
    for (let j = 0; j < path.length - 1; j++) {
      const at = path[j]
      const remove = paths
        .filter((p) => p[j] === at && root.every((n, i) => p[i] === n))
        .map((p) => lineId(at, p[j + 1]))
      const branch = spur(open, at, end, root, remove)
      if (branch) {
        const candidate = root.concat(branch),
          key = candidate.join()
        if (!seen.has(key)) {
          seen.add(key)
          queue.push(candidate)
        }
      }
      root.push(at)
    }
    if (!queue.length) break
    queue.sort((a, b) => a.length - b.length)
    paths.push(queue.shift())
  }
  return paths
}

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
  storm: ['雷暴', '主炮威力 +50%，第 12 秒完成装填。', 'power'],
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
  // Preserve the old stream for every original leg, including journals.
  const channel = from < 8 && to < 8 ? from * 8 + to : 64 + from * 40 + to
  const { profile, realm } = stations[to]
  const draw = (stream) => drawSeed(net.seed, serial, channel, stream)
  let sky = skies[[profile, 1, 3, 6, 4][realm]][draw(0) % 5]
  let event = scenes[profile][draw(1) % 5]
  if (!risk && serial === 0 && from === 0 && to < 8) {
    event = [0, 0, 2, 4, 3, 5, 1, 3][to]
    sky = ['clear', 'rain', 'sand', 'snow', 'mist', 'storm', 'sand', 'storm'][to]
  }
  if (risk) {
    const roll = draw(2) % 12
    if (to === 7 || (to !== 6 && serial >= 6 && roll === 0)) event = 7
    else if (to === 6 || roll < 4) event = 6
    if (sky === 'clear') sky = realm === 2 || to === 3 ? 'snow' : realm === 3 || to === 6 ? 'sand' : 'storm'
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
    ...expressDefaults(),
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
    !validPath(net.lines, path, net.bridges) ||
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
  markTraversal(net, leg.line, p.risk)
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
    !['bridges', 'express', 'redExpress'].every((key) => whole(n[key]) && n[key] <= expressMask) ||
    n.express & ~n.bridges ||
    n.redExpress & ~n.express ||
    expressRoutes.some(
      (_, i) => hasBit(n.bridges, i) && !accessible(n.lines, tracks.length + i, n.bridges),
    ) ||
    n.legs > s.wins ||
    n.lines > allLines ||
    n.signals > 255 ||
    n.danger > allLines ||
    (n.danger && tracks.some((_, i) => hasBit(n.danger, i) && !hasBit(n.lines, i))) ||
    n.saved + n.victories + n.guards > n.legs ||
    (n.saved && !(n.signals & 1)) ||
    (n.victories && !(n.signals & 64)) ||
    (n.guards && !(n.signals & 128)) ||
    Math.max(countBits(n.signals), countBits(n.lines) + countBits(n.express)) > n.legs
  )
    return false
  const bits = explored(n.lines)
  // Reopened sidings cannot have been used to discover either end.
  let reached = 1
  const queue = [0]
  for (let i = 0; i < queue.length; i++) {
    for (const [next, index] of neighbors[queue[i]]) {
      if (isExpress(index) || siding(index) || !hasBit(n.lines, index) || hasBit(reached, next)) continue
      reached = setBit(reached, next)
      queue.push(next)
    }
  }
  if (reached !== bits || !hasBit(bits, n.at)) return false
  const p = n.plan
  if (p !== null) {
    if (
      !exact(p, ['path', 'index', 'risk', 'crew', 'loop', 'pick']) ||
      !validPath(n.lines, p.path, n.bridges) ||
      !whole(p.index, 1) ||
      p.index >= p.path.length ||
      p.path[p.index - 1] !== n.at ||
      ![p.crew, p.risk, p.loop].every(bool) ||
      (p.loop && !p.crew)
    )
      return false
    for (let i = 1; i < p.index; i++)
      if (!traversed(n, lineId(p.path[i - 1], p.path[i]), p.risk)) return false
    if (p.pick !== -2 && !(p.pick === -1 && !p.crew) && !validPick(currentLeg(s).event, p.pick, p.crew))
      return false
  }
  if (!Array.isArray(n.log) || n.log.length !== Math.min(n.legs, journalSize)) return false
  const history = { lines: 0, danger: 0, ...expressDefaults() }
  // A first crossing inside the retained window rules out any earlier
  // high-risk trip on that express, even when the older log has rolled off.
  let openedExpress = 0
  let end = n.at,
    stops = 1,
    events = 0,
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
      stops = setBit(stops, end)
    }

    if (
      line < 0 ||
      r.from !== end ||
      !traversed(n, line) ||
      !(n.signals & (1 << event)) ||
      (r.risk && !traversed(n, line, true)) ||
      !validPick(event, r.pick, r.crew) ||
      (r.opened && traversed(history, line)) ||
      (r.first && (!r.opened || hasBit(stops, r.to) || siding(line) || isExpress(line)))
    )
      return false
    if (
      n.legs <= journalSize &&
      (r.first === !!hasBit(stops, r.to) ||
        r.opened === !!traversed(history, line) ||
        !accessible(history.lines, line, n.bridges))
    )
      return false
    if (r.opened && isExpress(line)) openedExpress = setBit(openedExpress, line - tracks.length)
    markTraversal(history, line, r.risk)
    stops = setBit(stops, r.to)
    events |= 1 << event
    if (event === 0 && r.pick === 1) saved++
    if (event === 6 && r.pick === 2) victories++
    if (event === 7 && r.pick === 1) guards++
    end = r.to
  }
  if (openedExpress & n.redExpress & ~history.redExpress) return false
  if (
    n.legs <= journalSize &&
    (history.lines !== n.lines ||
      history.danger !== n.danger ||
      history.express !== n.express ||
      history.redExpress !== n.redExpress ||
      events !== n.signals ||
      saved !== n.saved ||
      victories !== n.victories ||
      guards !== n.guards)
  )
    return false
  return end === n.at && saved <= n.saved && victories <= n.victories && guards <= n.guards
}
