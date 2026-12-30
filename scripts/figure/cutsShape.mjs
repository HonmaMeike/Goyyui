import * as T from 'three'
import { lock } from './hair.mjs'
import { piece } from './clay.mjs'
import { pt, dots, lattice } from './turning.mjs'

// Author in the neutral sailor palette. These are tonal differences in the
// paint, not dye choices. Actual dye is applied when the actor is assembled.
export const ink = 0x3c2b55,
  deep = 0x4e386d,
  violet = 0x5a447a,
  silk = 0x674f88,
  light = 0x725994
export const front = [0, 0, 1],
  back = [0, 0, -1],
  up = [0, 1, 0],
  flank = [1, 0, 0],
  tau = Math.PI * 2
export const both = [-1, 1]
const origin = new T.Vector3()
export function brush(parent, mirror = 1, steps = 2.7) {
  // x, y, z in portrait grid units around the eye bridge. Missing width
  // indicates the pin tip, missing depth gives a near-circular section.
  return function sweep(tone, points, normal = front, resolution = 10) {
    const path = points.map(([x, y, z, w = 0.1, d = w * 0.86]) => [x + 380, 240 - y, z, w, d])
    return lock(parent, tone, path, { mirror, steps, sides: resolution, normal, offset: origin })
  }
}

// A dark undercut plugs the gaps between the sweeps. Its hairline clears
// the cheeks, stays high at the temple and curls under behind the ears.
export function scalp(parent, h = 1, w = 1) {
  const g = new T.SphereGeometry(1, 28, 14)
  const a = g.attributes.position
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      y = a.getY(i),
      z = a.getZ(i)
    const shade = Math.max(0, z)
    const lower = Math.min(1, Math.max(0, 0.47 - y))
    const xx = 108 * w * x * (1 - 0.11 * lower)
    const yy = 32 + 86 * y * h + (1 - h) * 7 + lower * shade * 53
    const zz = -19 + 96 * z - (20 * lower + 12) * shade
    a.setXYZ(i, xx / 300, yy / 300, zz / 300)
  }
  g.computeVertexNormals()
  smoothPoles(g)
  return piece(parent, g, ink, 'hair')
}

function smoothPoles(g) {
  if (g.type !== 'SphereGeometry') return
  const n = g.attributes.normal
  const segments = g.parameters.widthSegments
  n.setXYZ(segments, 0, 1, 0)
  n.setXYZ(n.count - segments - 1, 0, -1, 0)
}

// Sculpted cascades start from a radial part. Two rings of overlapping
// blades conceal their roots at oblique angles and leave a scalloped nape.
export function backcomb(
  head,
  { trim = 0, flare = 0, height = 1, sweep = 1, width = 1, flow = 0, count = 12 } = {},
) {
  scalp(head, height, width)
  for (let i = 0; i <= count; i++) {
    const a = (i / count - 0.5) * 3.18
    const x = Math.sin(a),
      z = -Math.cos(a)
    const t = Math.sin(i * 4.15 + 0.88)
    const rad = (radius, y, bend, w = 0.1, d) => [
      x * radius * width - z * bend,
      y,
      z * radius + x * bend - 12,
      w,
      d,
    ]
    const end = -64 + trim + 10 * Math.abs(x) + t * 6
    const curl = t * 15 + flow - 9 * x
    const normal = [x, 0.24, z]
    const blade = brush(head, 1, 2.8)
    blade(
      i % 3 === 0 ? violet : deep,
      [
        rad(12, 95 * height, -9, 19, 17),
        rad(61, 94 * height, 2 * sweep, 31, 26),
        rad(90, 61 * height, 8 * sweep, 34, 26),
        rad(99, 16, 9 * sweep + curl * 0.22, 31, 24),
        rad(96 + flare * 0.15, end * 0.48, 8 * sweep + curl * 0.7, 26, 23),
        rad(79 + flare * 0.39, end + 7, 5 * sweep + curl * 1.02, 13, 11),
        rad(55 + flare * 0.42, end - 4, 3 * sweep + curl * 1.14, 6, 5),
        rad(40 + flare * 0.37, end - 5, 2 * sweep + curl * 1.26),
      ],
      normal,
    )
    const jag = flow > 7
    if (i % 2 === 1 || jag)
      blade(
        i % 4 === 1 ? silk : violet,
        [
          rad(12, 96 * height, -13, 12, 12),
          rad(59, 106 * height, 3 * sweep, 23, 20),
          rad(100, 79 * height, 19 * sweep, 22, 17),
          rad(116, 41 + t * 7, 21 * sweep, 20, 16),
          rad(120 + flare * 0.17, 14 + t * 6, 14 * sweep + curl * 0.5, 16, 14),
          rad((jag ? 130 : 109) + flare * 0.2, end * 0.27 + t * 7, 6 * sweep + curl * 0.96, 9, 8),
          rad((jag ? 146 : 91) + flare * 0.22, end * 0.78 + t * 9 + (jag ? 12 : 0), curl * 1.37),
        ],
        normal,
      )
    if (i % 3 === 1 || (jag && i % 3 === 0))
      blade(
        silk,
        [
          rad(42, 89 * height, 8 * sweep, 8),
          rad(84, 102 * height, 27 * sweep, 8),
          rad(114, 77 * height, 32 * sweep, 7),
          rad(132, 43 + t * 12, 28 * sweep, 6),
          rad(139, 15 + t * 14, 11 * sweep + curl * 0.8, 4),
          rad(jag ? 151 : 130, end * 0.39 + t * 9, curl * 1.28),
        ],
        normal,
        8,
      )
  }
}

export function fitCap(group) {
  for (const part of group.children) {
    if (!part.geometry || part.userData.finish !== 'hair') continue
    part.updateMatrix()
    const a = part.geometry.attributes.position
    const inv = part.matrix.clone().invert()
    const p = new T.Vector3()
    for (let j = 0; j < a.count; j++) {
      p.fromBufferAttribute(a, j).applyMatrix4(part.matrix).multiplyScalar(300)
      if (p.y < -27) continue
      const radius = Math.hypot(p.x, p.z)
      const t = Math.min(1, (p.y + 27) / 74)
      if (p.y > 68) p.y = 68 + 42 * Math.tanh((p.y - 68) / 42)
      const limit = 125 - 0.426 * (p.y - 53)
      if (radius > limit - 12) {
        const compress = (limit - 12 + 12 * Math.tanh((radius - limit + 12) / 12)) / radius
        const scale = 1 + (compress - 1) * t * t * (3 - 2 * t)
        p.x *= scale
        p.z *= scale
      }
      p.multiplyScalar(1 / 300).applyMatrix4(inv)
      a.setXYZ(j, p.x, p.y, p.z)
    }
    part.geometry.computeVertexNormals()
    smoothPoles(part.geometry)
  }
}

// The two folded loops are continuous through the turn at their outer
// edges. The vertical pinch catches the light on both sides of the knot.
export function ribbon(parent, x, y, z, size = 1, roll = 0, yaw = 0, colour = 0xffffff) {
  const bow = new T.Group()
  bow.position.copy(pt(x, y, z))
  bow.scale.setScalar(size)
  bow.rotation.set(-0.241, yaw, roll, 'YXZ')
  parent.add(bow)
  for (const s of both) {
    const rows = [
      [2, 11, 7],
      [11, 16, 13],
      [21, 21, 17],
      [34, 25, 16],
      [48, 28, 10],
      [54, 29, 3],
      [55, 28, -6],
      [52, 27, -14],
      [43, 24, -20],
      [31, 21, -22],
      [17, 16, -18],
      [5, 10, -8],
    ]
    const geo = lattice(
      rows.map(([u, h, d]) =>
        Array.from({ length: 14 }, (_, i) => {
          const v = (2 * i) / 13 - 1
          const fold = 3.8 * Math.sin(4.5 * v) + 1.2 * Math.sin(7.6 * v)
          return pt(s * (u - (6.5 * v * v * u) / 55), v * h + u * 0.25, d + fold)
        }),
      ),
      s > 0,
      false,
    )
    const m = piece(bow, geo, colour, 'velvet', 'accent')
    const rgb = []
    for (const [u, , d] of rows)
      for (let i = 0; i < 14; i++) {
        const value =
          0.75 + 0.23 * Math.sin((Math.PI * u) / 80) + (0.19 * d) / 18 + (i === 0 || i === 13 ? 0.19 : 0)
        rgb.push(value, value, value)
      }
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    m.material.vertexColors = true
  }
  const knot = dots(bow, colour, 'velvet', 0, 0, 3, 13, 16, 17, -0.13)
  knot.userData.slot = 'accent'
  return bow
}
