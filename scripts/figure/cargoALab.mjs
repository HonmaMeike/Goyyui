// Model in millimetres. All fittings stay in the holder's local batch.
import * as T from 'three'
import { piece } from './clay.mjs'
import { joint, oval, cord, tau } from './limbsClay.mjs'

export { tau }
export const sides = [-1, 1]
export const gold = 0xffbf42,
  brass = 0xbc6e25,
  cream = 0xfff7df,
  ivory = 0xfffcfc,
  dark = 0x2c263a,
  steel = 0xc2c1d8,
  iron = 0x59556d,
  oak = 0x985034,
  teal = 0x2b999a,
  sky = 0x43dfff,
  ice = 0xc8faff,
  navy = 0x203d65,
  flame = 0xff9e13,
  pink = 0xff7e93,
  red = 0xe8383a
export const row = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
export const loop = (n, fn) => row(n, (i) => fn((i * tau) / n, i))
export const at = (g, x = 0, y = 0, z = 0, turn = 0, yaw = 0, pitch = 0) => {
  const f = joint(g, '', x, y, z)
  f.rotation.set(pitch, yaw, turn, 'ZYX')
  return f
}
export const finish = (c) =>
  c === gold || c === brass ? 'gold' : c === iron || c === steel || c === ice ? 'pearl' : 'enamel'
export function orb(g, c, x, y, z, a, b = a, d = a, n = 10, k = finish(c)) {
  return oval(g, c, k, x, y, z, a, b, d, n)
}
export function line(g, c, pts, r, n = pts.length * 2, m = 6, closed = false, k = finish(c)) {
  return cord(g, c, k, pts, r, n, m, closed)
}
export function ring(g, c, x, y, z, r, w, n = 18, m = 6) {
  const f = piece(g, new T.TorusGeometry(r, w, m, n), c, finish(c))
  f.position.set(x, y, z)
  return f
}

// Profiles run bottom to top along Y, with optional elliptical sections
// and offset centres for a bent bill, a swept wing or a windsock.
export function spin(g, c, sections, n = 16, k = finish(c), open = false) {
  const points = [],
    ix = []
  for (const [j, [y, r, d = r, x = 0, z = 0]] of sections.entries()) {
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n,
        p = j * n + i,
        q = j * n + ((i + 1) % n)
      points.push(x + r * Math.cos(a), y, z + d * Math.sin(a))
      if (j + 1 < sections.length) ix.push(p, p + n, q, q, p + n, q + n)
    }
  }
  const start = (sections.length - 1) * n
  if (!open) for (let i = 1; i < n - 1; i++) ix.push(0, i, i + 1, start, start + i + 1, start + i)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(ix)
  return piece(g, geo, c, k)
}
export function drum(g, c, x, y, z, r, h, b = Math.min(4, h * 0.2), n = 16) {
  const u = h / 2
  const m = spin(
    g,
    c,
    [
      [-u, r - b],
      [-u + b, r],
      [u - b, r],
      [u, r - b],
    ],
    n,
  )
  m.position.set(x, y, z)
  return m
}
export function rod(g, c, a, b, r, n = 10, k = finish(c)) {
  const axis = new T.Vector3(...b).sub(new T.Vector3(...a))
  const m = piece(g, new T.CylinderGeometry(r, r, axis.length(), n), c, k)
  m.position.set(...a).addScaledVector(axis, 0.5)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize())
  return m
}
export const disc = (g, c, x, y, z, r, h = 6, b = Math.min(1.7, h * 0.2), n = 14) => {
  const m = drum(g, c, x, y, z, r, h, b, n)
  m.rotation.x = Math.PI / 2
  return m
}

// Closed bevelled relief with distinct normals on the two flat caps.
// Triangulation handles concave open-end spanners, blades and stars.
export function cut(g, c, path, z, h, b = 0.09, k = finish(c)) {
  let pts = path.map(([x, y]) => new T.Vector2(x, y))
  if (!T.ShapeUtils.isClockWise(pts)) pts.reverse()
  const f = T.ShapeUtils.triangulateShape(pts, [])
  const n = pts.length,
    v = [],
    ix = []
  const ctr = pts.reduce((p, q) => p.add(q), new T.Vector2()).multiplyScalar(1 / n)
  const bevel = Math.min(h * 0.25, 4)
  for (const [s, d] of [
    [1 - b, -h / 2],
    [1, -h / 2 + bevel],
    [1, h / 2 - bevel],
    [1 - b, h / 2],
  ]) {
    const start = v.length / 3
    for (const p of pts) v.push(ctr.x + s * (p.x - ctr.x), ctr.y + s * (p.y - ctr.y), z + d)
    if (start)
      for (let i = 0; i < n; i++) {
        const a = i + start - n,
          j = ((i + 1) % n) + start - n
        ix.push(a, a + n, j, j, a + n, j + n)
      }
  }
  const bottom = v.length / 3,
    top = bottom + n
  v.push(...v.slice(0, 3 * n), ...v.slice(-3 * n))
  for (const [a, b, c] of f) ix.push(bottom + c, bottom + b, bottom + a, top + a, top + b, top + c)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  geo.setIndex(ix)
  return piece(g, geo, c, k)
}
export function box(g, c, x, y, z, w, h, d, r = 4, k = finish(c)) {
  const points = []
  const b = Math.min(r, w * 0.47, h * 0.47)
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI * 0.5,
      cx = Math.sign(Math.cos(a + 0.3)) * (w * 0.5 - b),
      cy = Math.sign(Math.sin(a + 0.3)) * (h * 0.5 - b)
    for (let j = 0; j < 3; j++)
      points.push([cx + b * Math.cos(a + (j * Math.PI) / 4), cy + b * Math.sin(a + (j * Math.PI) / 4)])
  }
  const m = cut(g, c, points, 0, d, Math.min(0.24, 6 / Math.min(w, h)), k)
  m.position.set(x, y, z)
  return m
}
export function star(g, c, x, y, z, r, h = 7, count = 5) {
  const m = cut(
    g,
    c,
    loop(count * 2, (a, i) => {
      const t = r * (i % 2 ? 0.49 : 1)
      return [Math.sin(a) * t, Math.cos(a) * t]
    }),
    0,
    h,
    0.17,
  )
  m.position.set(x, y, z)
  return m
}
export function smile(g, x, y, z, w = 1) {
  const f = at(g, x, y, z)
  f.scale.setScalar(w)
  for (const s of sides) {
    line(
      f,
      dark,
      [
        [18 * s, 0, 0],
        [25 * s, 8, 1],
        [34 * s, 10, 0],
        [44 * s, 1, -2],
      ],
      4,
      8,
    )
    orb(f, pink, 39 * s, -13, -1, 10, 5, 3, 8)
  }
  cut(
    f,
    0x742837,
    [
      [-12, -10],
      [0, -12],
      [12, -10],
      [10, -22],
      [4, -28],
      [-5, -28],
      [-10, -21],
    ],
    2,
    4,
  )
  orb(f, pink, 0, -22, 5, 7, 5, 2, 8)
}
