import { Batch, group, PI, vec, clamp } from '../scene.js'
import { trainModel, armament } from '../fleetModels.js'
import { bodyForm } from '../fleetCatalog.js'
import { souvenir } from '../fleetCharms.js'
import { locomotive, flexMain } from './models.js'
import { rankOfHead } from './league.js'
import { heads, types } from './catalog.js'

// The selected cab and its one roof weapon travel with the fleet. Old save
// files keep all their gunners and sockets, now on side platforms. The same
// mount keys drive the battle simulation, targeting, stats and damage numbers.
export function fleetModel(parent, s, c, x) {
  const refit = s.engineering.refits[c.id],
    rigs = s.hunt.rigs
  if (c.id !== 'engine') return trainModel(parent, c, x, s.charm, refit, s.lab, rigs)
  const k = s.arena.owned.head
  const rank = rankOfHead(s.arena.engines[k])
  const root = group(parent, x, 0, 0),
    towers = new Map()
  const main = locomotive(root, k, rank)
  main.index = k
  main.yaw.rotation.y = -0.19
  const plates = new Batch(),
    lights = new Batch()
  const { cycle } = bodyForm(c.lv)
  const color = [heads[k].trim, 0xffd674, 0x64fcff, 0xffab83, 0xc39cff][cycle % 5]
  for (let i = 0; i < c.mounts.length; i++) {
    const { gun, op } = c.mounts[i]
    const key = 'engine-' + i
    const side = i % 2 ? 1 : -1,
      px = i < 2 ? -1.8 : 0.34,
      z = side * 1.725,
      y = 1.851
    plates.box(0x1d3147, px, y - 0.126, side * 1.51, 1.36, 0.222, 1.437)
    plates.box(0x516a87, px, y - 0.324, side * 1.36, 0.742, 0.27, 1.076)
    lights.box(color, px, y - 0.114, side * 2.236, 1.07, 0.062, 0.053)
    plates.cyl(0x192c43, px, y, z, 0.446, 0.45, 0.121, 12)
    if (gun)
      towers.set(key, armament(root, gun, px, y, z, 0.566, op, -side * 0.83, s.lab[gun] || 1, rigs[key]))
    else {
      lights.box(0x8cffe7, px, y + 0.074, z, 0.475, 0.025, 0.119)
      lights.box(0x8cffe7, px, y + 0.074, z, 0.119, 0.025, 0.475)
    }
  }
  for (const side of [-1, 1]) {
    if (s.charm !== null) souvenir(root, s.charm, 1.655, 1.85, side * 1.36, 0.451, side < 0 ? PI : 0)
    if (cycle) lights.box(color, -0.61, 1.02, side * 1.366, 3.18, 0.067, 0.094)
    if (!refit) continue
    for (let j = -1; j <= 1; j++) {
      const xx = j * 1.023
      if (refit === 1) {
        plates.box(0x233047, xx, 1.348, side * 1.46, 0.325, 0.51, 0.214, 0.293)
        lights.box(0xffa04f, xx, 1.36, side * 1.585, 0.09, 0.414, 0.047, 0.293)
      } else {
        plates.box(0x415773, xx, 1.286, side * 1.537, 0.958, 0.606, 0.267)
        lights.box(0x88e5ff, xx, 1.299, side * 1.69, 0.615, 0.055, 0.063)
      }
    }
  }
  root.add(plates.build(), lights.build('light'))
  return { root, main, id: c.id, towers, top: 3.33 }
}

export function pointMain(arm, target) {
  const start = arm.pivot.getWorldPosition(vec()),
    to = target.clone().sub(start)
  arm.yaw.rotation.y = Math.atan2(-to.z, to.x)
  arm.pivot.rotation.z = clamp(Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.56, 0.64)
  return arm.tip.getWorldPosition(vec())
}

export function showMain(arm, time, age) {
  const rt = age - types[arm.index].wind
  flexMain(
    arm,
    time,
    Math.max(0, Math.min(1, age * 5, (1.2 - rt) * 2.2)),
    rt < 0 ? 0 : 0.428 * Math.max(0, 1 - rt / 0.28),
  )
}
