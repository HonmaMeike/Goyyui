import { earn, plus } from '../fleetState.js'
import { dutyExperience } from '../companions.js'
import { receiveSupplies } from '../fleetSupply.js'
import { mix } from '../infinity/routes.js'
import { freshTrip, stamp, planOK, rewardFor } from './catalog.js'

// A Bell sortie has its own timetable. Do not consume a railway leg, a
// patrol's retry clock or an unfinished endless draft when entering it.
export function beginTrip(s) {
  const a = s.bell
  const serial = a.clears.reduce((n, x) => n + x, 0)
  return (a.run ??= freshTrip(a.level, mix(s.network.seed ^ Math.imul(serial + 1, 0x58740ad3) ^ a.level)))
}
export const waitingFor = (s) => (s.bell.last ? 60 - s.bell.last.boarded : 0)
export function recordChoice(s, b) {
  const r = s.bell.run
  if (!r || b.checkpoint !== r || r.leg !== 2 || r.route !== null || !planOK(b.bell.route)) return false
  // Persist the lever position as soon as the player touches it. A reload
  // repeats the fight but cannot silently send the power the other way.
  r.route = b.bell.route
  return true
}
function totals(r, b) {
  const prev = r.log
  const l = { ...prev, scores: { ...prev.scores } }
  for (const field of ['dealt', 'taken']) l[field] = plus(l[field], Math.round(b[field]))
  l.elapsed += Math.round(b.time * 10)
  l.combo = Math.max(l.combo, b.tide.best)
  l.kills += b.defeated
  l.ultimates += b.drive.ultimates
  l.calls += b.bell.calls
  l.repairs += b.bell.repairs
  l.pulses += b.bell.pulses
  l.bestShot = Math.max(l.bestShot, Math.round(b.bell.peak))
  for (const [id, damage] of b.bell.crew) {
    const whole = Math.floor(damage)
    if (!whole) continue
    l.scores[id] = plus(l.scores[id] || 0, whole)
    if (l.scores[id] > l.highest) {
      l.highest = l.scores[id]
      l.champion = id
    }
  }
  return l
}
// A leg ticket is one-use, including after defeat/retry. Retry starts at the
// last safe platform, with the same resources and chosen circuit.
export function completeLeg(s, b) {
  const a = s.bell,
    r = a.run
  if (!r || r !== b.checkpoint || !b.result || b.bell.leg !== r.leg) return null
  if (!b.result.win) {
    a.run = { ...r }
    return { win: false, leg: r.leg, log: totals(r, b) }
  }
  const { boarded, route } = b.bell
  if ((r.leg >= 2 && !planOK(route)) || (r.leg >= 3 && boarded < 20)) return null
  const log = totals(r, b)
  if (r.leg < 5) {
    // Refit at the next stop is free; previous losses affect the next
    // approach but cannot strand a damaged train behind a checkpoint.
    const hull = Math.max(7200, Math.min(10000, Math.ceil((10000 * b.hp) / b.kit.hp) + 2400))
    const charge = Math.min(10000, Math.round(b.drive.charge * 100) + 2000)
    a.run = { ...r, leg: r.leg + 1, hull, charge, route, boarded, log }
    return { win: true, leg: r.leg, log }
  }
  if (!b.bell.boss?.dead || b.bell.boss.fall < 2.5) return null
  const level = r.level,
    first = a.clears[level - 1] === 0
  const prize = rewardFor(level, boarded, first)
  const rescued = Math.min(waitingFor(s), boarded)
  const bits = stamp(route, boarded)
  const unlocked = bits & ~a.seals
  const last = {
    level,
    route,
    boarded,
    rescued,
    first,
    ...prize,
    log,
    dodges: b.bell.dodges,
    errors: b.bell.errors,
    head: b.s.arena.owned.head,
  }
  a.run = null
  a.clears[level - 1] = plus(a.clears[level - 1], 1)
  a.saved = plus(a.saved, boarded)
  a.seals |= bits
  a.last = last
  s.kills = plus(s.kills, log.kills)
  earn(s, prize)
  receiveSupplies(s, prize)
  const duty = dutyExperience(s, log.elapsed / 10)
  return { win: true, leg: 5, last, unlocked, duty }
}
