import { Group, TorusGeometry, Shape, ExtrudeGeometry, Color, Float32BufferAttribute } from 'three'
import { piece } from './clay.mjs'
import { dots, fillet, lattice, pt } from './turning.mjs'

export const tau = Math.PI * 2,
  sides = [-1, 1],
  gilt = 0xfebc35,
  midnight = 0x302744,
  bronze = 0xb46438,
  white = 0xfff9ec
export function dye(obj, swatch) {
  if (typeof swatch === 'string') obj.userData.slot = swatch
  return obj
}
export const hex = (c) => (typeof c === 'string' ? 0xffffff : c)
export const set = (parent, x = 0, y = 0, z = 0, rz = 0, ry = 0, rx = 0) => {
  const g = new Group()
  g.position.copy(pt(x, y, z))
  g.rotation.set(rx, ry, rz, 'YXZ')
  parent.add(g)
  return g
}
export const bead = (parent, c, x, y, z, w, h = w, d = w, kind = 'pearl', rz = 0, ry = 0, rx = 0, n = 12) =>
  dye(dots(parent, hex(c), kind, x, y, z, w, h, d, rz, ry, rx, n), c)
export const cord = (parent, c, path, r = 2, kind = 'velvet', count = 20, k = 6, loop = false) =>
  dye(fillet(parent, hex(c), kind, path, r, count, k, loop), c)
export function ring(parent, c, x, y, z, r, w, kind = 'gold', n = 24, ry = 0, rx = 0) {
  const o = dye(piece(parent, new TorusGeometry(r / 300, w / 300, 7, n), hex(c), kind), c)
  o.position.copy(pt(x, y, z))
  o.rotation.set(rx, ry, 0)
  return o
}
export function lathe(parent, c, rows, kind = 'cloth', n = 32, fn) {
  const rings = rows.map(([y, rx, rz = rx, z = 0, x = 0], j) =>
    Array.from({ length: n }, (_, i) => {
      const a = (tau * i) / n
      const point = pt(x + rx * Math.sin(a), y, z + rz * Math.cos(a))
      return fn ? fn(point, a, j) : point
    }),
  )
  return dye(piece(parent, lattice(rings), hex(c), kind), c)
}
export function seal(parent, c, coordinates, thickness = 2, kind = 'gold', bevel = 0.6) {
  const s = new Shape()
  for (const [i, [x, y]] of coordinates.entries()) s[i ? 'lineTo' : 'moveTo'](x / 300, y / 300)
  s.closePath()
  return dye(
    piece(
      parent,
      new ExtrudeGeometry(s, {
        depth: thickness / 300,
        steps: 1,
        bevelEnabled: true,
        bevelThickness: bevel / 300,
        bevelSize: bevel / 300,
        bevelSegments: 2,
        curveSegments: 5,
      }),
      hex(c),
      kind,
    ),
    c,
  )
}
export function star(parent, radius, c = gilt, gem = 'accent', points = 5) {
  const nodes = []
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points
    const r = radius * (i % 2 ? 0.507 : 1)
    nodes.push([Math.sin(a) * r, Math.cos(a) * r])
  }
  seal(parent, c, nodes, radius * 0.15, 'gold', radius * 0.067)
  bead(parent, gem, 0, 0, 0.21 * radius, 0.34 * radius, 0.34 * radius, 0.19 * radius, 'glass')
}
export function petals(parent, c, r, center = gilt, kind = 'velvet', num = 5, segments = 12) {
  for (let i = 0; i < num; i++) {
    const a = (tau * i) / num
    bead(
      parent,
      c,
      Math.sin(a) * r * 0.57,
      Math.cos(a) * r * 0.57,
      0,
      r * (num > 6 ? 0.275 : 0.35),
      r * 0.505,
      r * 0.211,
      kind,
      -a,
      0,
      0.27,
      segments,
    )
  }
  bead(parent, center, 0, 0, r * 0.17, r * 0.35, r * 0.35, r * 0.337, 'gold', 0, 0, 0, segments)
}
export function tint(geo, paint) {
  const pos = geo.attributes.position
  const colors = new Float32Array(3 * pos.count)
  for (let j = 0; j < pos.count; j++) {
    const c = paint(pos.getX(j) * 300, pos.getY(j) * 300, pos.getZ(j) * 300, j)
    new Color(c).toArray(colors, j * 3)
  }
  geo.setAttribute('color', new Float32BufferAttribute(colors, 3))
}
export const axis = (t, p = 0.66) => Math.sign(t) * Math.pow(Math.abs(t), p)
