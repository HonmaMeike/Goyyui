import { allowedGuns } from '../src/loadout.js'
import { weapons, sockets, carIds } from '../src/fleetCatalog.js'
// A pre-1.3.1 profile for simulations that start on an older format.
export function legacyOf(original) {
  const s = structuredClone(original)
  delete s.bell
  delete s.infinity
  delete s.tide
  delete s.works
  if (s.network) {
    delete s.network.bridges
    delete s.network.express
    delete s.network.redExpress
  }
  delete s.reserve
  delete s.vouchers
  for (const id of carIds.slice(15)) {
    delete s.gear.car.parts[id]
    delete s.gear.levels[id]
    delete s.engineering.refits[id]
  }
  for (const c of s.cars)
    while (c.mounts.length < sockets(c.lv)) c.mounts.push({ gun: null, op: null, aim: 'close' })
  return s
}
export function relayed(old) {
  const { bell, infinity, tide, works } = newFleet(1)
  return {
    ...old,
    format: 19,
    bell,
    infinity,
    tide,
    works: old.works || works,
    network: { ...networkDefaults(old.lastAt), ...old.network },
  }
}
import { networkDefaults } from '../src/railNetwork.js'
import { newFleet } from '../src/fleetState.js'

// Preserve every previously recorded key, with only the new unowned types
// and their empty, level-one hardpoints added.
export function expanded(old) {
  const { bell, infinity, tide, line, tempest, lab, engineering, gear, hunt, home, arena } = newFleet(1)
  const next = structuredClone(old)
  next.format = 19
  next.bell = bell
  next.infinity = infinity
  next.tide = tide
  next.tempest = tempest
  next.line = { ...line, origin: old.network?.legs || 0 }
  next.arena ??= arena
  next.home ??= home
  next.hunt ??= hunt
  next.network = { ...networkDefaults(old.lastAt), ...next.network }
  next.works = newFleet(1).works
  next.lab = Object.assign(Object.fromEntries(Object.keys(lab).map((id) => [id, 0])), old.lab)
  if (old.engineering) {
    for (const k of ['mods', 'refits']) next.engineering[k] = { ...engineering[k], ...old.engineering[k] }
  }
  if (old.gear) {
    for (const k of ['car', 'gun']) next.gear[k].parts = { ...gear[k].parts, ...old.gear[k].parts }
    next.gear.levels = { ...gear.levels, ...old.gear.levels }
  }
  next.reserve = []
  next.vouchers = 0
  for (const cars of [next.cars, ...(next.plans || []), next.previous]) {
    if (!cars) continue
    for (const c of cars) {
      const allowed = allowedGuns(c.id)
      if (!allowed.length) {
        c.mounts = []
        if (cars === next.cars && next.hunt) for (let j = 0; j < 4; j++) delete next.hunt.rigs[c.id + '-' + j]
      } else
        for (const m of c.mounts)
          if (m.gun && !allowed.includes(m.gun)) {
            m.gun = allowed.find((g) => next.lab[g]) || null
            m.aim = weapons[m.gun]?.aim || 'close'
            if (!m.gun) m.op = null
          }
    }
  }
  return next
}
