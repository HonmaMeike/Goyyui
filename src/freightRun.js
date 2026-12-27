import { isExpress } from './railNetwork.js'

// Salvos are scheduled in simulation time. Neither presentation frames, a
// paused clock nor a delayed pointer event can give the same crate twice.
export const impactTimes = [29, 31.4, 33.8]
export const warning = 2.05
export const pinpoint = 0.78
export const arrivalAt = 25
export const clearAt = 36
const autoAt = 0.24
export function startFreighter(leg) {
  return leg && isExpress(leg.line)
    ? {
        crates: 3,
        index: 0,
        guarded: false,
        guardAt: -100,
        guardedAt: -100,
        hitAt: -100,
        perfect: 0,
        aim: false,
      }
    : null
}
export function guardStatus(b) {
  const f = b.freighter
  if (!f || b.waiting || b.result || b.time < arrivalAt || b.time >= clearAt) return null
  const left = (impactTimes[f.index] ?? 0) - b.time
  const open = !f.guarded && left > 0 && left <= warning
  return {
    open,
    left,
    precise: open && left <= pinpoint,
    automatic: autoGuard(b),
  }
}
function autoGuard(b) {
  return Boolean(b.preview || !b.ride || b.s.line.auto || b.s.pilot.on || radioBusy(b))
}
export function radioBusy(b) {
  const r = b.ride
  return !!(
    b.ambush?.active ||
    b.siege?.e?.hp > 0 ||
    r?.incoming ||
    r?.call ||
    (r?.message && b.time < r.until)
  )
}
export function guardTrain(b) {
  const status = guardStatus(b)
  if (!status?.open || !b.ride || radioBusy(b)) return false
  const f = b.freighter
  f.guardAt = b.time
  f.guarded = true
  f.aim = status.precise
  b.notify('guardTrain', f.aim)
  return true
}
export function stepFreighter(b) {
  const f = b.freighter
  if (!f || b.time < arrivalAt || b.result || b.waiting) return
  while (f.index < impactTimes.length) {
    const at = impactTimes[f.index]
    if (!f.guarded && b.time >= at - autoAt && autoGuard(b)) {
      f.guarded = true
      f.guardAt = at - autoAt
    }
    if (b.time < at) return
    if (f.guarded) {
      f.guardedAt = at
      if (f.aim) f.perfect++
    } else {
      f.hitAt = at
      f.crates--
    }
    f.guarded = f.aim = false
    f.index++
    b.notify('convoyHit', f.guardedAt === at)
  }
}
export function freightBonus(f) {
  if (
    !f ||
    f.index !== impactTimes.length ||
    !Number.isInteger(f.crates) ||
    f.crates < 0 ||
    f.crates > impactTimes.length ||
    !Number.isInteger(f.perfect) ||
    f.perfect < 0 ||
    f.perfect > f.crates
  )
    return 0
  return 10 * f.crates + 5 * f.perfect
}
