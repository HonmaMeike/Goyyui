import { vec, Batch, group } from '../scene.js'
import { pointMain } from '../arena/convoy.js'
import { flexMain } from '../arena/models.js'
import { types } from '../arena/catalog.js'
import { at, flares } from './fireworks.js'

const { sin, cos, min, max } = Math
const sat = (x) => max(0, min(x, 1))
const warm = 0xffbf49,
  blue = 0x60ecff,
  red = 0xff4b27,
  white = 0xfff7cc
function armor(arm) {
  if (arm.rails) return arm.rails
  const glow = types[arm.index].beam
  const distance = arm.pivot.worldToLocal(arm.tip.getWorldPosition(vec())).x
  // The two leaves follow the elevation pivot and recoil independently.
  arm.rails = [-1, 1].map((side) => {
    const g = group(arm.pivot, distance * 0.42, 0, side * 0.28)
    const steel = new Batch(),
      light = new Batch()
    steel.box(0x182e47, 0.15, 0, 0, 1.97, 0.39, 0.26)
    steel.box(0xe9c283, 0.91, 0, 0, 0.41, 0.421, 0.31)
    steel.box(0x52657a, 0.65, 0.13, side * 0.12, 1.78, 0.23, 0.22)
    light.box(glow, 0.35, 0.03, side * 0.245, 2.04, 0.096, 0.135)
    for (let i = 0; i < 5; i++) light.box(glow, -0.42 + 0.226 * i, 0.215, 0, 0.114, 0.061, 0.28)
    g.add(steel.build(), light.build('light'))
    return g
  })
  return arm.rails
}
export function stageWeapon(arm, age, target) {
  const f = sat(age * 3.47) * sat((2.35 - age) * 2.7)
  for (const [j, p] of armor(arm).entries()) {
    const s = j === 0 ? -1 : 1
    p.visible = f > 0
    p.scale.setScalar(f)
    p.rotation.set(-s * 0.52 * f, -s * 0.27 * f, f * 0.08)
    p.position.z = s * (0.26 + f * 0.5)
    p.position.y = 0.26 * f
  }
  flexMain(arm, age, f * 1.45, 0.57 * max(0, 1 - Math.abs(age - 0.59) * 4.3))
  return pointMain(arm, target)
}
export function debris(g, row, t, f) {
  const a = row.from
  const n = g.busy ? 11 : 31
  for (let i = 0; i < n; i++) {
    const u = i * 2.399
    const speed = 1.28 + (i % 7) * 0.93
    const y = speed * t * 1.73 - 8.73 * t * t
    if (a.y + y < 0) continue
    const p = at(a, speed * cos(u) * t - t * 1.5, y, speed * sin(u) * t)
    const angle = t * (2.49 + (i % 6)) + u
    g.dash(
      p,
      at(p, 0.77 * cos(angle), 0.73 * sin(angle), 0.35),
      i % 5 === 0 ? row.ink : i % 2 ? 0x384c64 : 0x8d604d,
      0.24 * f,
    )
    if (i % 3 === 0) g.glow(p, red, f)
  }
  flares(g, a, row.ink, 7.85, sat(t * 1.37))
  g.field.disk(6, at(a, 0, -2.44), warm, 11 * sat(t * 1.83), f, 0, t)
}
export function wind(g, b, a, p, lean) {
  const charge = 1 - sat(a.e.wait / (a === b.ambush ? 2.65 : 1.85))
  const c = a.dodge === 2 ? blue : a.dodge ? warm : 0xff4531
  const r = 0.63 + charge * 1.58
  g.field.plate(7, p, c, 1.67, 1.67, 0.92, charge, 0)
  g.glow(p, c, r * 1.92)
  g.orb(p, white, charge * 0.37)
  const target = vec(a.e.goal || 0, 1.86, a.dodge ? 2.7 : 0)
  g.field.disk(7, target, c, 2.36 + 0.28 * sin(b.time * 4), 1, 0, charge)
  if (lean) return
  for (let i = 0; i < 15; i++) {
    const dot = vec().lerpVectors(p, target, ((b.time * 1.47 + i) * 0.0667) % 1)
    g.orb(dot, c, 0.043 + charge * 0.028)
  }
}
