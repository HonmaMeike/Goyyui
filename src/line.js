// The timetable is a view of the existing railway. No second currency,
// character list, map position or cleared-stage counter is kept here.
import {
  stations,
  shortestPaths,
  hasBit,
  allTracks,
  traversed,
  accessible,
  lineId,
  explored,
  setItinerary,
  copyNetwork,
  currentLeg,
  forecastLeg,
} from './railNetwork.js'
import { currentGiant, legTitles } from './cataclysm/catalog.js'
import { specialists } from './railRescue.js'
import { designs } from './mementos.js'
import { eligible, unlockedRivals } from './huntData.js'

export const lineDefaults = (origin = 0) => ({
  origin,
  active: false,
  auto: true,
  joins: 0,
  tickets: 0,
  forks: [0, 0],
  beacon: false,
  duel: null,
  escort: 0,
  standby: false,
})
export const branches = [
  [
    ['冰封湖', 'ice', '电工随车 · 进站前装填加快 12%', '湖面回响着求救信号，先把电工接上车。'],
    ['赤焰熔炉', 'flame', '烈焰弹 · 沿途炮塔增伤 12%', '沿废炉收集火药。把最后一盒留给前线。'],
  ],
  [
    ['长风高架', 'wind', '余电回收 · 主炮冷却缩短 30%', '风车重新转了起来。趁风还没停，给线圈充电。'],
    ['荆棘沼泽', 'herb', '苔甲 · 行驶中减伤 20%', '守桥人送来一卷苔甲，正好护住最后的车厢。'],
  ],
]
// The same two junctions carry extra supplies during a giant pursuit.
// The chosen rail still stamps its normal passenger ticket.
const pursuitBranches = [
  ['冰封湖', 'ice', '装填 +12% · 遇巨兽加盾 20%'],
  ['赤焰熔炉', 'flame', '火力 +12% · 部件伤害 +20%'],
]
export const branchOptions = (ride) => (ride.storm && ride.turn === 0 ? pursuitBranches : branches[ride.turn])
export const legCount = (s) => s.network.legs - s.line.origin
export const chapterAt = (s, offset = 0) => (legCount(s) + offset) % 5
export const journeyComplete = (s) => legCount(s) >= 5
export const signalCrew = (s, i) => !!(s.line.joins & (1 << i))
export const lineMarks = (s) => designs.rail.filter((_, i) => s.line.tickets & (1 << i)).map(([id]) => id)
export const returningCrew = (s) => specialists.filter((_, i) => signalCrew(s, i))
export function carryMemories(s, archive) {
  if (!archive || !s?.line) return
  const state = archive.run?.data?.state
  for (const [i, [id]] of designs.rail.entries()) if (archive.marks?.includes(id)) s.line.tickets |= 1 << i
  if (s.line.tickets & 32) s.line.joins = 7
  for (const [i, member] of specialists.entries())
    if (state?.escorts?.includes(member.id)) s.line.joins |= 1 << i
}
export function validLine(s, exact, whole) {
  const l = s.line
  if (
    !exact(l, Object.keys(lineDefaults())) ||
    !whole(l.origin) ||
    l.origin > s.network.legs ||
    ![l.active, l.auto, l.beacon, l.standby].every((v) => typeof v === 'boolean') ||
    !whole(l.joins) ||
    l.joins > 7 ||
    !whole(l.tickets) ||
    l.tickets > 63 ||
    (l.tickets & 32 && l.joins !== 7) ||
    !Array.isArray(l.forks) ||
    l.forks.length !== 2 ||
    l.forks.some((i) => !whole(i) || i > 2) ||
    !whole(l.escort) ||
    l.escort > 3
  )
    return false
  const d = l.duel
  return (
    d === null ||
    (exact(d, ['id', 'level', 'state']) &&
      eligible(s, d.id, d.level) &&
      ['trail', 'active', 'won', 'gone'].includes(d.state))
  )
}
// Visit an unseen platform first, then cross each unused open link.
// Choosing a specific target edge guarantees that the train will not orbit
// the hub indefinitely when only a distant shortcut remains.
export function suggestion(s) {
  const { at, lines, plan, log, bridges } = s.network
  if (plan) return plan.path[plan.index]
  const seen = explored(lines),
    paths = shortestPaths(lines, at, bridges)
  let best = Infinity,
    choice
  for (const id of stations.keys()) {
    if (hasBit(seen, id)) continue
    const path = paths[id],
      to = path[1]
    const score = path.length * 4 + (log[0]?.from === to ? 2 : 0)
    if (score < best) {
      best = score
      choice = to
    }
  }
  if (choice !== undefined) return choice
  for (const [i, [a, b]] of allTracks.entries()) {
    if (traversed(s.network, i) || !accessible(lines, i, bridges)) continue
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      const route = paths[from],
        cost = route.length
      if (cost < best) {
        best = cost
        choice = from === at ? to : route[1]
      }
    }
  }
  if (choice !== undefined) return choice
  for (const id of stations.keys()) {
    if (paths[id].length !== 2) continue
    const age = log.findIndex((row) => row.to === id)
    const score = (age < 0 ? 0 : 8 - age) + (log[0]?.from === id ? 2 : 0)
    if (score < best) {
      choice = id
      best = score
    }
  }
  return choice
}
export function nextLeg(s) {
  return currentLeg(s) || forecastLeg(s.network, s.network.at, suggestion(s), false)
}
// An itinerary under consideration must not change the live radio answer,
// direction, rescue record or orders. All previews use the same rail seed.
export function previewLeg(s, leg, stage = s.stage) {
  const network = copyNetwork(s.network)
  const sample = {
    ...s,
    stage,
    auto: false,
    line: { ...s.line, active: true, forks: s.line.forks.slice() },
    network,
  }
  network.plan = null
  network.legs = leg.serial
  network.at = leg.from
  setItinerary(sample, [leg.from, leg.to], leg.risk, true)
  if (leg.pick >= 0) {
    network.plan.pick = leg.pick
    network.plan.crew = leg.crew
  }
  return sample
}
export function startNext(s) {
  if (s.network.plan) return true
  return setItinerary(s, [s.network.at, suggestion(s)], false, true)
}
export function beginLine(s) {
  s.line.active = true
  startNext(s)
}
export function nextCaption(s, offset = 0) {
  const chapter = chapterAt(s, offset)
  const person = specialists.findIndex((p, i) => p.stage === chapter && !signalCrew(s, i))
  if (!offset && (s.line.duel?.state === 'trail' || s.line.duel?.state === 'active')) return '并轨 · 追踪敌车'
  if (currentGiant(s) && chapterAt(s) + offset < 5) return legTitles[chapter]
  if (person >= 0) return '救援 · ' + specialists[person].name
  if (chapter === 2 && (!s.line.duel || offset)) return '并轨预警'
  if (chapter === 4) return '护送火种'
  if (chapter === 1 || chapter === 3) return '前方道岔'
  return '沿途补给'
}
export function arrivalLabel(s) {
  const { legs, at } = s.network
  return '第 ' + (legs + 1) + ' 程 · ' + stations[at].short + ' → ' + stations[suggestion(s)].short
}
export function lineRival(s) {
  if (s.line.duel)
    return s.line.duel.state === 'trail' || s.line.duel.state === 'active' ? s.line.duel.id : -1
  if (currentGiant(s) || chapterAt(s) !== 2) return -1
  const n = unlockedRivals(s)
  return n === 6 ? Math.floor(legCount(s) / 5) % 6 : n - 1
}
export function switchAt(s) {
  return [1, 3].indexOf(chapterAt(s))
}
// Never rotate the switch under an existing fight or after a choice. It is
// reset only when the whole dispatch (five real arrivals) has finished.
export function setSwitch(s, side) {
  const i = switchAt(s)
  if (i < 0 || s.line.forks[i] || ![1, 2].includes(side)) return false
  s.line.forks[i] = side
  return true
}
export function settleLine(s, pickup = 0) {
  const l = s.line
  if (!l.active) return null
  const collected = pickup & ~l.joins
  l.joins |= pickup
  l.duel = null
  l.escort = 0
  const result = { collected, marks: [], finale: false }
  if (legCount(s) > 0 && chapterAt(s) === 0) {
    let marks = l.forks.reduce((bits, i, n) => bits | (i ? 1 << (2 * n + i - 1) : 0), 0)
    if (l.beacon) marks |= 16
    if (l.joins === 7) marks |= 32
    result.finale = true
    result.light = l.beacon
    result.reunion = l.joins === 7
    result.marks = designs.rail.filter((_, i) => marks & (1 << i) && !(l.tickets & (1 << i))).map((d) => d[2])
    l.tickets |= marks
    l.beacon = false
    l.forks = [0, 0]
  }
  return result
}
