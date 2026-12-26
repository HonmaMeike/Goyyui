import { giants, relics, wounded } from './catalog.js'

// No in-flight damage, timers, targets or pending draws are written here.
// A win commits its scar or loot alongside the network arrival, once.
export const afterAction = () => ({ kills: 0, bosses: 0, giants: 0, relics: 0, dodges: 0, ultimates: 0 })
export const effectKeys = ['shake', 'numbers', 'cinema', 'sparks']
export function stormDefaults() {
  return {
    quarry: -1,
    loop: false,
    scar: 0,
    seen: 0,
    wins: giants.map(() => 0),
    depth: giants.map(() => 0),
    artifacts: 0,
    dry: 0,
    socket: -1,
    lock: false,
    auto: 1,
    target: 0,
    fx: { shake: true, numbers: true, cinema: true, sparks: true },
    heads: [-1, -1, -1, -1],
    order: [],
    report: afterAction(),
  }
}
export const upgradeSteps = ['engine', 'coach', 'star', 'crew']
export const canHunt = (t, i) => i === 0 || t.wins[i - 1] > 0
export const ownsRelic = (t, i) => !!relics[i] && wounded(t.artifacts, i)
export function validStorm(s, exact, whole) {
  const t = s.tempest
  const list = (v, n) => Array.isArray(v) && v.length === n && Object.keys(v).length === n
  const limit = (i, n) => whole(i) && i < n
  if (
    !exact(t, Object.keys(stormDefaults())) ||
    !exact(t.fx, effectKeys) ||
    ![...Object.values(t.fx), t.lock, t.loop].every((v) => typeof v === 'boolean') ||
    !limit(t.auto, 3) ||
    !limit(t.target, 2) ||
    !limit(t.artifacts, 1 << relics.length) ||
    !limit(t.seen, 1 << giants.length) ||
    !limit(t.scar, 3) ||
    !limit(t.dry, 3) ||
    (t.socket !== -1 && !(limit(t.socket, relics.length) && ownsRelic(t, t.socket))) ||
    (t.lock && t.socket === -1) ||
    !list(t.wins, giants.length) ||
    !list(t.depth, giants.length) ||
    !t.depth.every((d, i) => whole(d) && (!d || t.wins[i] > d)) ||
    !t.wins.every((n, i) => whole(n) && (!n || (wounded(t.seen, i) && canHunt(t, i)))) ||
    (t.quarry !== -1 && !(limit(t.quarry, giants.length) && canHunt(t, t.quarry))) ||
    (t.scar && (t.quarry === -1 || !wounded(t.seen, t.quarry))) ||
    !list(t.heads, 4) ||
    !t.heads.every((i) => i === -1 || (limit(i, 8) && s.arena?.engines?.[i] > 0)) ||
    !Array.isArray(t.order) ||
    t.order.length > upgradeSteps.length ||
    t.order.length !== new Set(t.order).size ||
    !t.order.every((k) => upgradeSteps.includes(k)) ||
    !exact(t.report, Object.keys(afterAction())) ||
    !Object.values(t.report).every((n) => whole(n))
  )
    return false
  return true
}
export function selectGiant(s, id) {
  const t = s.tempest
  if (id !== -1 && (!Number.isInteger(id) || !giants[id] || !canHunt(t, id))) return false
  if (t.quarry !== id) t.scar = 0
  t.quarry = id
  if (id === -1) t.loop = false
  return true
}
export function equipRelic(s, i) {
  const t = s.tempest
  if (t.lock || !Number.isInteger(i) || !(i === -1 || ownsRelic(t, i))) return false
  t.socket = i
  return true
}
export function suggestedRelic(s) {
  const t = s.tempest
  if (t.lock) return t.socket
  // Stalled crews need a last stand. Boss marks take precedence over rate
  // of fire when pursuing a giant, including when the pilot is on duty.
  const pick = [s.pilot.loss ? 2 : -1, ...(t.quarry >= 0 ? [5, 1, 4, 2] : [3, 0, 1]), 0, 1, 2, 3, 4, 5]
  return pick.find((i) => ownsRelic(t, i)) ?? -1
}

// A network seed makes the award independent of frame rate, preview count,
// reloads or offline catch-up. First clear and every third attempt without
// a drop are guaranteed. Duplicates become regular workshop materials.
function salvage(t, id, seed) {
  const drops = t.artifacts === 0 || t.dry >= 2 || (seed >>> 0) % 100 < 35
  if (!drops) {
    t.dry++
    return null
  }
  t.dry = 0
  const missing = relics.map((_, i) => i).filter((i) => !ownsRelic(t, i))
  const index = missing.includes(id) || !missing.length ? id : missing[(seed >>> 9) % missing.length]
  const duplicate = ownsRelic(t, index)
  t.artifacts |= 1 << index
  const equipped = t.socket === -1 && !duplicate
  if (equipped) t.socket = index
  return { index, duplicate, equipped }
}
export function settleStorm(s, outcome, seed) {
  const t = s.tempest
  if (!outcome || t.quarry < 0 || outcome.id !== t.quarry) return null
  const { id, scar, chapter } = outcome
  const surprise = id === 0 && !wounded(t.seen, id)
  t.seen |= 1 << id
  if (chapter === 2) {
    t.scar = scar & 1 ? 1 : scar & 2
    return { id, scar: t.scar, surprise, final: false }
  }
  if (chapter !== 4) return null
  t.wins[id] = Math.min(Number.MAX_SAFE_INTEGER, t.wins[id] + 1)
  const depth = outcome.depth === t.depth[id] + 1 && t.wins[id] > outcome.depth ? outcome.depth : 0
  if (depth) t.depth[id] = depth
  const loot = salvage(t, id, seed)
  t.scar = 0
  t.quarry = t.loop ? (id + 1) % giants.length : -1
  return { id, scar, surprise, final: true, loot, depth }
}
