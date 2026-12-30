import { BufferGeometry, BufferAttribute, Mesh } from 'three'
import { glaze } from './glaze.js'

// One turned base, stepped brass edge and enamel compass inlays. Keeping
// it separate lets a transparent souvenir include the figure alone.
export function displayBase() {
  const positions = [],
    ink = [],
    style = [],
    triangles = []
  const brass = 0xffc04e,
    wine = 0x963a28,
    leather = 0x592c2b,
    stone = 0x2e2943,
    accent = 0xffebbb
  function point(r, y, a, c, finish, ao = 255) {
    positions.push(Math.sin(a) * r, y, Math.cos(a) * r)
    ink.push(c >> 16, (c >> 8) & 255, c & 255)
    style.push(finish, ao)
  }
  const n = 120
  function profile(c, finish, ...rows) {
    const first = positions.length / 3
    for (const [y, r, shade] of rows) {
      for (let i = 0; i < n; i++) point(r, y, (i * 2 * Math.PI) / n, c, finish, shade)
    }
    for (let k = 0; k < rows.length - 1; k++)
      for (let i = 0; i < n; i++) {
        const a = first + k * n + i,
          b = first + k * n + ((i + 1) % n)
        triangles.push(a, b, a + n, b, b + n, a + n)
      }
  }
  profile(leather, 2, [-0.188, 0.02], [-0.188, 0.706], [-0.175, 0.759], [-0.153, 0.773], [-0.109, 0.752])
  profile(brass, 6, [-0.155, 0.761], [-0.147, 0.775], [-0.136, 0.775], [-0.131, 0.768])
  profile(wine, 8, [-0.132, 0.769], [-0.123, 0.764], [-0.115, 0.743], [-0.069, 0.743], [-0.06, 0.764])
  profile(brass, 6, [-0.061, 0.757], [-0.053, 0.766], [-0.034, 0.766], [-0.029, 0.758], [-0.021, 0.726])
  profile(0xf9d898, 5, [-0.027, 0.755], [-0.017, 0.734], [-0.013, 0.707])
  profile(
    stone,
    1,
    [-0.013, 0.709],
    [-0.009, 0.68],
    [-0.009, 0.538],
    [-0.008, 0.495, 203],
    [-0.008, 0.373, 140],
    [-0.008, 0.18, 62],
    [-0.008, 0.001, 49],
  )
  for (const r of [0.53, 0.672]) profile(brass, 6, [-0.008, r + 0.005], [-0.006, r], [-0.008, r - 0.005])
  for (let i = 0; i < 60; i++) {
    const a = (i * Math.PI) / 30,
      k = positions.length / 3
    const l = i % 5 === 0 ? 0.056 : 0.023
    point(0.602 - l, -0.006, a, accent, 5)
    point(0.602, -0.006, a - l * 0.387, accent, 5)
    point(0.602 + l, -0.006, a, brass, 5)
    point(0.602, -0.006, a + l * 0.387, accent, 5)
    triangles.push(k, k + 1, k + 2, k, k + 2, k + 3)
    const b = k + 4
    point(0.744, -0.092 + l * 0.321, a, brass, 6)
    point(0.744, -0.092, a - 0.027, brass, 6)
    point(0.744, -0.092 - l * 0.321, a, brass, 6)
    point(0.744, -0.092, a + 0.027, brass, 6)
    triangles.push(b, b + 1, b + 2, b, b + 2, b + 3)
  }
  const geometry = new BufferGeometry()
  geometry.setIndex(triangles)
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3))
  geometry.setAttribute('color', new BufferAttribute(new Uint8Array(ink), 3, true))
  geometry.setAttribute('finish', new BufferAttribute(new Uint8Array(style), 2))
  geometry.computeVertexNormals()
  const model = new Mesh(geometry, glaze())
  model.name = 'Commemorative display stand'
  return model
}
