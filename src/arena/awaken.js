import { impactTimes } from '../cataclysm/catalog.js'
import { hz } from './league.js'

// The ring and the road share the eight impact patterns. Combat clocks
// remain independent. Resolve only against the live, fixed-step simulation.
// Extra energy, casts, haste and healing are recomputed on replay.
export const awakenOrder = 0x1000
export function ringDrive(ticket) {
  if (ticket.mode !== 'boss' || !ticket.convoy || ticket.drive === undefined) return null
  return { mode: ticket.drive, charge: 0, cast: null, ultimates: 0, bonus: 0 }
}
export const canAwaken = (m) =>
  !!m.drive && m.drive.charge === 100 && !m.drive.cast && !m.forge.stunned && !m.end
export function raiseEnergy(m, n) {
  const d = m.drive
  if (!d || d.cast || d.charge === 100) return
  d.charge = Math.min(100, d.charge + n)
  if (d.charge === 100) m.send('charged', { side: 0 })
}
export function fireUltimate(m) {
  if (!canAwaken(m)) return false
  const d = m.drive
  d.charge = 0
  d.ultimates++
  d.cast = { k: m.us.p.head, born: m.tick, age: 0, index: 0 }
  m.send('awaken', { side: 0, k: d.cast.k })
  return true
}
// Defenses have a lower direct hit. The drone salvo tracks through
// core openings. Delayed fire and ice can be timed for a second impact.
const weights = [
  [362],
  [285],
  [80, 80, 80, 80, 80],
  [148, 223],
  [282, 40, 40, 40, 40],
  Array(10).fill(42),
  [265],
  [148, 148, 148],
]
function detonate(m, c) {
  const { index: i, k } = c,
    u = m.us
  if (!i) {
    if (k === 0) u.haste = Math.max(5, u.haste)
    if (k === 1) {
      const barrier = Math.round(u.max[0] * 0.34)
      u.ward[0] = Math.max(u.ward[0], barrier)
      u.shields++
    }
    if (k === 2) u.mark = Math.max(4, u.mark)
    if (k === 3) m.forge.open = Math.max(2.38, m.forge.open)
    if (k === 6) m.heal(u, Math.round((u.max[0] * 0.3) / u.health))
  }
  const before = u.damage
  m.resolve({ u, id: 0, type: 'awaken', n: weights[k][i] })
  m.drive.bonus += u.damage - before
  m.send('overload', { side: 0, k, index: i })
}
export function stepUltimate(m) {
  const d = m.drive,
    c = d.cast
  if (c) {
    const tick = m.tick - c.born
    c.age = tick / hz
    const times = c.k === 4 ? [0.98, 1.38, 1.78, 2.18, 2.58] : impactTimes[c.k]
    while (c.index < times.length && tick >= Math.round(times[c.index] * hz)) {
      detonate(m, c)
      c.index++
    }
    if (c.age >= 3.18 || (c.k !== 3 && c.k !== 4 && c.age >= 2.58)) d.cast = null
    return
  }
  if (m.forge.stunned) return
  if (m.tick % hz === 0) raiseEnergy(m, 4)
  if (m.auto && d.mode && (d.mode === 2 || m.forge.open || m.left < 3.6)) fireUltimate(m)
}
