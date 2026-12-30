import {
  BufferGeometry,
  Float32BufferAttribute,
  Vector3,
  SphereGeometry,
  CatmullRomCurve3,
  TubeGeometry,
} from 'three'
import { piece } from './clay.mjs'

// The studio sheet is dimensioned at 300 pixels per world unit. Only use
// these coordinates in the sculpt tools. Game animation is in metres.
export const pt = (x, y, z) => new Vector3(x / 300, y / 300, z / 300)
export function dots(parent, hex, kind, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0, n = 15) {
  const o = piece(parent, new SphereGeometry(1, n, Math.max(8, n >> 1)), hex, kind)
  o.position.copy(pt(x, y, z))
  o.scale.copy(pt(w, h, d))
  o.rotation.set(rx, ry, rz, 'YXZ')
  return o
}

export function fillet(parent, hex, kind, points, radius, segments = 20, sides = 8, closed = false) {
  const spline = new CatmullRomCurve3(
    points.map((p) => pt(...p)),
    closed,
    'centripetal',
  )
  return piece(parent, new TubeGeometry(spline, segments, radius / 300, sides, closed), hex, kind)
}

export function lattice(rings, flip = false, closed = true) {
  const position = [],
    indices = []
  const n = rings[0].length
  for (let i = 0; i < rings.length; i++) {
    for (let j = 0; j < n; j++) {
      const v = rings[i][j]
      position.push(v.x, v.y, v.z)
      if (!i || (!closed && j === n - 1)) continue
      const a = (i - 1) * n + j,
        b = (i - 1) * n + ((j + 1) % n)
      if (!flip) indices.push(a, b, a + n, b, b + n, a + n)
      else indices.push(a, a + n, b, b, a + n, b + n)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

export function sample(rows, y) {
  let j = 0
  while (j + 2 < rows.length && y > rows[j + 1][0]) j++
  const lo = rows[j],
    hi = rows[j + 1],
    h = hi[0] - lo[0]
  const a = rows[Math.max(j - 1, 0)],
    d = rows[Math.min(rows.length - 1, j + 2)]
  const t = Math.max(0, Math.min(1, (y - lo[0]) / h))
  return lo.map((v, i) => {
    const left = (hi[i] - a[i]) / (hi[0] - a[0])
    const right = (d[i] - v) / (d[0] - lo[0])
    return (
      v * (1 - t) ** 2 * (1 + 2 * t) +
      t * t * (3 - 2 * t) * hi[i] +
      t * (1 - t) * h * (left * (1 - t) - right * t)
    )
  })
}
