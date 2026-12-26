import { networkDefaults } from '../src/railNetwork.js'
import { newFleet } from '../src/fleetState.js'

// Preserve every previously recorded key, with only the new unowned types
// and their empty, level-one hardpoints added.
export function expanded(old) {
  const { line, tempest, lab, engineering, gear, hunt, home, arena } = newFleet(1)
  const next = structuredClone(old)
  next.format = 12
  next.tempest = tempest
  next.line = { ...line, origin: old.network?.legs || 0 }
  next.arena ??= arena
  next.home ??= home
  next.hunt ??= hunt
  next.network ??= networkDefaults(old.lastAt)
  next.lab = Object.assign(Object.fromEntries(Object.keys(lab).map((id) => [id, 0])), old.lab)
  if (old.engineering) {
    for (const k of ['mods', 'refits']) next.engineering[k] = { ...engineering[k], ...old.engineering[k] }
  }
  if (old.gear) {
    for (const k of ['car', 'gun']) next.gear[k].parts = { ...gear[k].parts, ...old.gear[k].parts }
    next.gear.levels = { ...gear.levels, ...old.gear.levels }
  }
  return next
}
