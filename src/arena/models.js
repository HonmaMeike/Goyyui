import { T, Batch, group, glow } from '../scene.js'
import { trainModel } from '../fleetModels.js'
import { fitStock } from '../foundry.js'
import { heads } from './catalog.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const sides = [-1, 1]
const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x3e485c })
const pure = new T.MeshBasicMaterial({ vertexColors: true })
const corners = new Map()
class Armor extends Batch {
  box(c, x, y, z, w, h, d, rz, ry, rx) {
    const small = Math.min(w, h, d)
    if (small < 0.22 || w + h + d < 1.35) return super.box(c, x, y, z, w, h, d, rz, ry, rx)
    const id = [w, h, d].join('_')
    if (!corners.has(id)) corners.set(id, new RoundedBoxGeometry(w, h, d, 1, Math.min(0.092, small * 0.176)))
    return this.part(corners.get(id), c, x, y, z, 1, 1, 1, rz, ry, rx)
  }
}
function put(root, b, l, mat = paint, shadow = true) {
  if (b?.p.length) {
    const solid = b.build(mat)
    solid.receiveShadow = true
    solid.castShadow = shadow
    root.add(solid)
  }
  if (l?.p.length) root.add(l.build(pure))
}
const black = 0x132135,
  brass = 0xf3b14b,
  graphite = 0x212b43

function rankArt(root, index, level) {
  if (!root.userData.plating) root.userData.plating = []
  const layers = root.userData.plating
  for (const [i, r] of layers.entries()) r.visible = i < level
  for (let tier = layers.length + 1; tier <= level; tier++) {
    const r = group(root),
      b = new Armor(),
      l = new Armor(),
      tone = heads[index].trim
    {
      for (const s of sides) {
        const x = 1.18 - (tier - 1) * 0.383
        if (tier === 1) {
          b.box(black, 0.736, 1.667, 1.444 * s, 1.578, 0.71, 0.391)
          for (const sign of sides) b.box(brass, 0.736, 1.672 + sign * 0.353, 1.508 * s, 1.641, 0.087, 0.278)
          b.box(brass, 0, 3.28, 1.178 * s, 2.228, 0.14, 0.271)
          l.box(tone, 0, 3.33, 1.32 * s, 2.02, 0.055, 0.061)
        }
        if (tier === 2) {
          b.box(graphite, -1.067, 1.622, 1.341 * s, 1.642, 0.724, 0.509)
          for (const d of [-1, 0, 1]) {
            b.box(brass, -0.56 + 0.465 * d - 0.45, 1.633, 1.633 * s, 0.292, 0.682, 0.131, 0.254)
            l.box(tone, -0.56 + 0.465 * d - 0.45, 1.644, 1.709 * s, 0.116, 0.527, 0.031, 0.254)
          }
          for (const j of [-1, 1]) b.box(brass, -1.086, 1.61 + j * 0.36, 1.591 * s, 1.727, 0.061, 0.191)
        }
        if (tier === 3) {
          b.box(graphite, -1.665, 3.359, 1.199 * s, 1.841, 0.444, 0.238)
          for (const j of [0, 1, 2]) {
            const u = -1.37 - j * 0.367,
              h = 3.515 + j * 0.082
            b.box(brass, u, h, 1.322 * s, 0.245, 0.728 + 0.136 * j, 0.193, 0.551)
            l.box(tone, u - 0.026, h + 0.036, 1.429 * s, 0.101, 0.492 + 0.137 * j, 0.024, 0.551)
          }
          b.box(brass, 2.347, 1.142, 1.375 * s, 1.684, 0.231, 0.195, -0.47)
          l.box(tone, 2.34, 1.137, 1.496 * s, 1.559, 0.079, 0.049, -0.47)
        }
        for (const sign of sides)
          l.box(
            tier === 3 ? 0xffe69a : tone,
            x,
            1.67 + sign * 0.113,
            1.666 * s,
            0.135,
            0.325,
            0.065,
            sign * 0.656,
          )
      }
    }
    put(r, b, l, paint)
    layers.push(r)
  }
}
// The sockets are authoritative at both distances. Switching detail must
// never replace a reference already held by the simulation or a tracer.
const headlights = [
  [3.436, 1.554, 1.025],
  [3.39, 1.552, 0.95],
  [3.255, 1.715, 0.786],
  [3.251, 1.771, 0.69],
  [3.318, 1.461, 1.094],
  [3.093, 1.697, 0.967],
  [3.5, 1.758, 0.851],
  [3.27, 2.741, 0.968],
]
export function flexMain(arm, t, open = 0, kick = 0) {
  arm.slide.position.x = -kick
  arm.rig.pressure = open
}

export function locomotive(root, k, rank = 0) {
  const rig = fitStock(root, 'head-' + k, 6.78)
  const { Traverse: yaw, Elevation: pivot, Slide: slide } = rig.joints
  const ports = Object.entries(rig.joints)
    .filter(([key]) => key.startsWith('Muzzle'))
    .map(([, node]) => node)
  const tip = ports[k === 3 ? 1 : 0]
  if (rank) rankArt(rig.frame, k, rank)
  const [x, y, z] = headlights[k]
  for (const side of sides) {
    const color = [2, 3, 6].includes(k) ? heads[k].trim : 0xffb349
    rig.accents.push(glow(rig.frame, color, x, y, z * side, 1.42, 0.53))
  }
  return { index: k, yaw, pivot, slide, tip, ports, rig }
}

export function carriage(root, c, gun) {
  const obj = trainModel(
    root,
    { id: c.body, model: c.id, lv: 1, mounts: c.allowed ? [{ gun, op: 1 }] : [] },
    0,
  )
  return obj.towers.get(c.body + '-0')
}
