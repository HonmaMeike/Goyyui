import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { piece } from './clay.mjs'
import { set, lathe, seal, tau, sides, tint } from './jewels.mjs'
import { lattice, pt } from './turning.mjs'

// Match the 300-unit grid of the other pieces in the sculpting workshop.
export { T, piece, set, lathe, tau, sides, tint, lattice, pt }
export const gold = 0xffc546,
  honey = 0xdc801d,
  ivory = 0xfff6de,
  white = 0xfffcf7,
  ink = 0x251c35,
  blue = 0x24315e,
  plum = 0x5f2558,
  red = 0xdd2539,
  rose = 0xff6f97,
  teal = 0x18d8cc,
  ice = 0xb1fbff,
  steel = 0xbbc4d5,
  walnut = 0x793825,
  amber = 0xde843b
const finish = (c) => (c === gold || c === honey ? 'gold' : 'enamel')
export function put(parent, g, c, x = 0, y = 0, z = 0, kind = finish(c), angle = 0) {
  const m = piece(parent, g, c, kind)
  m.position.copy(pt(x, y, z))
  m.rotation.z = angle
  return m
}
export function orb(parent, c, x, y, z, w, h = w, d = w, kind = finish(c), angle = 0, n = 10) {
  const m = put(
    parent,
    new T.SphereGeometry(1, n, Math.max(5, Math.round(n * 0.65))),
    c,
    x,
    y,
    z,
    kind,
    angle,
  )
  m.scale.copy(pt(w, h, d))
  return m
}
export function box(parent, c, x, y, z, w, h, d, r = 1, kind = finish(c), angle = 0) {
  const geo = r
    ? new RoundedBoxGeometry(w / 300, h / 300, d / 300, 1, Math.min(r, 0.45 * Math.min(w, h, d)) / 300)
    : new T.BoxGeometry(w / 300, h / 300, d / 300)
  return put(parent, mergeVertices(geo), c, x, y, z, kind, angle)
}
export function disc(parent, c, x, y, z, r, width = 2, kind = finish(c), n = 18) {
  const g = new T.CylinderGeometry(r / 300, r / 300, width / 300, n).rotateX(Math.PI / 2)
  return put(parent, g, c, x, y, z, kind)
}
export function rim(parent, c, x, y, z, r, w = 1.6, n = 18, kind = finish(c)) {
  return put(parent, new T.TorusGeometry(r / 300, w / 300, 6, n), c, x, y, z, kind)
}
export function edge(parent, c, y, r, w = 1.6, n = 22, kind = finish(c)) {
  const m = rim(parent, c, 0, y, 0, r, w, n, kind)
  m.rotation.x = Math.PI / 2
  return m
}
export function plate(parent, c, x, y, z, outline, thick = 2, bevel = 0.7, kind = finish(c), angle = 0) {
  const m = seal(parent, c, outline, thick, kind, bevel)
  m.geometry = mergeVertices(m.geometry)
  m.position.copy(pt(x, y, z - thick * 0.5))
  m.rotation.z = angle
  return m
}
export function burst(parent, c, x, y, z, r, points = 5, ratio = 0.5, angle = 0, thickness = 2) {
  return plate(
    parent,
    c,
    x,
    y,
    z,
    Array.from({ length: points * 2 }, (_, i) => {
      const a = (tau * i) / (2 * points)
      const d = i % 2 ? ratio * r : r
      return [d * Math.sin(a), d * Math.cos(a)]
    }),
    thickness,
    r * 0.045,
    finish(c),
    angle,
  )
}
export function line(parent, c, points, r, n = 10, sides = 6, kind = finish(c), loop = false) {
  const path = new T.CatmullRomCurve3(
    points.map((p) => pt(...p)),
    loop,
  )
  return put(parent, new T.TubeGeometry(path, n, r / 300, sides, loop), c, 0, 0, 0, kind)
}
// A turned tube with changing section, from the bell of a brass instrument
// to the spout of a teapot. The first and last ring can be left open.
export function tube(parent, c, points, n = 14, sides = 10, kind = finish(c)) {
  const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => pt(x, y, z)))
  const rows = Array.from({ length: n + 1 }, (_, i) => {
    const f = i / n,
      u = f * (points.length - 1),
      j = Math.min(Math.floor(u), points.length - 2)
    const p = path.getPoint(f)
    const r = T.MathUtils.lerp(points[j][3], points[j + 1][3], u - j) / 300
    return { p, r, t: path.getTangent(f) }
  })
  let across = new T.Vector3(0, 0, 1)
  const rings = rows.map(({ p, r, t }) => {
    if (Math.abs(across.dot(t)) > 0.999) across.set(1, 0, 0)
    across = across.clone().addScaledVector(t, -across.dot(t)).normalize()
    const side = t.clone().cross(across)
    return Array.from({ length: sides }, (_, i) =>
      p
        .clone()
        .addScaledVector(across, Math.cos((tau * i) / sides) * r)
        .addScaledVector(side, Math.sin((tau * i) / sides) * r),
    )
  })
  return piece(parent, lattice(rings), c, kind)
}
export function gem(parent, c, x, y, z, r) {
  rim(parent, gold, x, y, z, r, Math.max(0.8, r * 0.2), 12)
  orb(parent, c, x, y, z, r * 0.88, r * 0.88, r * 0.7, 'glass', 0, 8)
}
export function tassel(parent, x, y, z, r, c) {
  const g = set(parent, x, y, z)
  orb(g, gold, 0, 0, 0, r * 0.64)
  lathe(
    g,
    c,
    [
      [-4.4 * r, 0.1],
      [-4.1 * r, 1.24 * r],
      [-2.3 * r, 0.87 * r],
      [-r, 0.59 * r],
      [-0.5 * r, 0.17 * r],
    ],
    'velvet',
    12,
  )
  for (let i = -1; i <= 1; i++)
    line(
      g,
      gold,
      [
        [i * r * 0.28, -r, 0.5 * r],
        [i * r * 0.47, -2.8 * r, 0.79 * r],
        [i * r * 0.62, -4 * r, 1.02 * r],
      ],
      r * 0.08,
      5,
      4,
    )
  edge(g, gold, -1.1 * r, 0.61 * r, r * 0.19, 12)
  return g
}
export function flower(parent, c, x, y, z, r, center = gold) {
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    orb(
      parent,
      c,
      x + Math.sin(a) * r * 0.57,
      y + Math.cos(a) * r * 0.57,
      z,
      r * 0.366,
      r * 0.519,
      r * 0.28,
      'pearl',
      -a,
      7,
    )
  }
  orb(parent, center, x, y, z + r * 0.2, 0.32 * r)
}
