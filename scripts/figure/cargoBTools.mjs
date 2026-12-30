// Small painted die-cast parts for the passenger accessories. Measurements
// here, in the artist's space around the prop centre, are all in metres.
import * as T from 'three'
import { piece } from './clay.mjs'
import {
  v,
  at,
  bead,
  box,
  cloth,
  ring,
  seam,
  emblem,
  steps,
  cycle,
  mix,
  tau,
  sides,
} from './outfitTailor.mjs'
export { v, at, box, cloth, ring, seam, emblem, steps, cycle, mix, tau, sides }
export const gold = 0xffba3e,
  pale = 0xffe998,
  copper = 0xb66634,
  mahogany = 0x803f28,
  wood = 0xb37446,
  cork = 0xd99b62
export const ivory = 0xfff0d4,
  white = 0xfffbfa,
  steel = 0xbccde7,
  iron = 0x534968,
  black = 0x211632,
  sky = 0x51c6ff
export const rose = 0xff6a78,
  red = 0xe6313c,
  mint = 0x6cd584,
  aqua = 0x26faff,
  navy = 0x282c59,
  yellow = 0xffce33

export function oval(g, c, x, y, z, w, h = w, d = w, kind = 'enamel', n = 12, m = 7) {
  return bead(g, c, v(x, y, z), w, h, d, kind, n, m)
}
export function drum(g, c, x, y, z, r, h, kind = 'gold', n = 14, r2 = r) {
  const p = piece(g, new T.CylinderGeometry(r, r2, h, n), c, kind)
  p.position.set(x, y, z)
  return p
}
export function face(g, c, x, y, z, r, d, kind = 'gold', n = 20) {
  const p = drum(g, c, x, y, z, r, d, kind, n)
  p.rotation.x = Math.PI / 2
  return p
}
export function hoop(g, c, y, r, w, kind = 'gold', n = 20) {
  const p = ring(g, c, v(0, y, 0), r, w, kind, n)
  p.rotation.x = Math.PI / 2
  return p
}
export function wire(g, c, points, r, count = points.length * 2, kind = 'gold', sides = 5) {
  return seam(
    g,
    c,
    points.map((p) => (Array.isArray(p) ? v(...p) : p)),
    r,
    count,
    kind,
    false,
    sides,
  )
}
// A closed turned profile. The tips are inset instead of coincident,
// so that after quantisation the normals still shade correctly.
export function turn(g, c, profile, kind = 'enamel', n = 22) {
  return cloth(
    g,
    c,
    n,
    profile.length - 1,
    (u, t, i, j) => {
      const [y, r, depth = r] = profile[j]
      return v(r * Math.sin(tau * u), y, depth * Math.cos(tau * u))
    },
    { wrapU: true },
    kind,
  )
}
export function star(g, c, x, y, z, r, k = 5, kind = 'gold') {
  const a = at(g, v(x, y, z))
  emblem(
    a,
    c,
    cycle(k * 2, (t) => [
      r * Math.sin(t) * (0.723 + 0.277 * Math.cos(t * k)),
      r * Math.cos(t) * (0.723 + 0.277 * Math.cos(t * k)),
    ]),
    0,
    kind,
    Math.min(0.003, r * 0.09),
    0.005,
  )
  return a
}
export function flower(g, c, x, y, z, r, n = 5) {
  const a = at(g, v(x, y, z))
  for (let i = 0; i < n; i++) {
    const t = (tau * i) / n
    oval(
      a,
      c,
      r * 0.55 * Math.sin(t),
      r * 0.55 * Math.cos(t),
      0,
      r * 0.358,
      r * 0.518,
      r * 0.21,
      'velvet',
      8,
      5,
    ).rotation.z = -t
  }
  oval(a, yellow, 0, 0, r * 0.144, r * 0.33, r * 0.33, r * 0.226, 'enamel', 8, 5)
  return a
}
export function leaf(g, c, x, y, z, d, w, l) {
  const f = at(g, v(x, y, z), 0, 0, d)
  oval(f, c, 0, l * 0.5, 0, w, l * 0.55, w * 0.38, 'velvet', 8, 5)
  wire(
    f,
    0xc3f36a,
    [
      [0, 0.002, 0],
      [0, l * 0.526, w * 0.38],
      [0, l * 0.873, w * 0.265],
    ],
    0.0025,
    4,
    'velvet',
  )
  return f
}
export function eye(g, x, y, z, r) {
  oval(g, black, x, y, z, r, r * 1.27, r * 0.663, 'glass', 10, 6)
  oval(g, white, x - 0.276 * r, y + 0.355 * r, z + 0.515 * r, 0.334 * r, 0.351 * r, 0.269 * r, 'enamel', 7, 4)
}
export function smile(g, x, y, z, r, c = black) {
  wire(
    g,
    c,
    [
      [x - r, y, z - 0.002],
      [x, y - 0.561 * r, z],
      [x + r, y, z - 0.002],
    ],
    0.0034,
    7,
    'enamel',
  )
}
export function rod(g, c, a, b, r, kind = 'gold', n = 10, r2 = r) {
  const d = b.clone().sub(a)
  const p = drum(g, c, 0, 0, 0, r2, d.length(), kind, n, r)
  p.position.copy(a).lerp(b, 0.5)
  p.quaternion.setFromUnitVectors(v(0, 1, 0), d.normalize())
  return p
}
