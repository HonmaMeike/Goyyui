import { BufferAttribute } from 'three'
import { piece } from './clay.mjs'
import { dots, lattice, pt, sample } from './turning.mjs'
import { faceMap } from '../../src/figure/porcelain.js'

// Cross sections through the jaw, zygoma, temples and forehead. The front
// half has a larger radius of curvature so the face can be read in profile.
const jaw = [
  [-75, 0.13, 44.5, 44, 0.86],
  [-74.3, 10, 55, 32, 0.87],
  [-72, 25, 62, 19, 0.93],
  [-68, 43, 69, 3, 0.9],
  [-63, 58, 73, -21, 0.86],
  [-54, 72, 77, -48, 0.77],
  [-43, 82, 79, -65, 0.69],
  [-31, 89, 78.2, -73, 0.64],
  [-17, 93, 76, -78, 0.65],
  [-4, 95, 75.8, -82, 0.63],
  [9, 96, 77, -84, 0.64],
  [23, 95, 78.7, -85, 0.7],
  [43, 90, 77, -82, 0.83],
  [58, 84, 70, -76, 0.9],
  [77, 68, 58, -68, 1],
  [92, 43, 41, -48, 1],
  [99, 20, 16, -24, 1],
  [101, 0.1, -3, -4, 1],
]
function relief(x, y) {
  const eye = Math.abs(x) - 42
  return (
    9.6 * Math.exp(-((x / 10.8) ** 2 + ((y + 21) / 8.1) ** 2)) +
    2.1 * Math.exp(-((x / 8.4) ** 2 + ((y + 8) / 20) ** 2)) -
    2.5 * Math.exp(-((eye / 24) ** 2 + ((y + 4) / 14) ** 2)) +
    2.9 * Math.exp(-((eye / 22) ** 2 + ((y + 34) / 17) ** 2)) +
    1.3 * Math.exp(-((x / 23) ** 2 + ((y + 46) / 8) ** 2))
  )
}
function cheeks() {
  const rows = []
  for (let i = 0; i + 1 < jaw.length; i++) {
    const y0 = jaw[i][0],
      dh = jaw[i + 1][0] - y0
    const count = Math.max(1, Math.ceil(dh / (y0 < -9 && y0 >= -54 ? 3.2 : 7)))
    for (let j = 0; j < count; j++) rows.push(sample(jaw, y0 + (dh * j) / count))
  }
  rows.push(jaw.at(-1))
  const angles = Array.from({ length: 92 }, (_, i) =>
    i < 70 ? (i / 70 - 0.5) * Math.PI : Math.PI * (0.5 + (i - 70) / 22),
  )
  const g = lattice(
    rows.map(([y, w, face, back, power]) =>
      angles.map((a) => {
        const x = w * Math.sin(a)
        const d = Math.cos(a)
        const taper = d > 0 ? Math.pow(d, power) : d
        const z = (face + back) * 0.5 + taper * (face - back) * 0.5 + Math.max(0, d) * relief(x, y)
        return pt(x, y, z)
      }),
    ),
  )
  const position = g.attributes.position
  const uv = new Float32Array(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    uv[2 * i] = position.getZ(i) > 0.0 ? 0.5 + position.getX(i) * 1.5 : 0.003
    uv[2 * i + 1] = 0.5 + position.getY(i) * 1.5
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
}

export function sculptFace(head) {
  const face = piece(head, cheeks(), 0xffffff, 'cheek')
  if (typeof document !== 'undefined') {
    face.material.map = faceMap()
    face.material.emissive.set(0xffffff)
    face.material.emissiveMap = face.material.map
    face.material.emissiveIntensity = 0.16
  }
  for (const side of [-1, 1]) {
    dots(head, 0xffdbca, 'skin', side * 88, -33, 9, 14, 19, 12, side * -0.26, 0, 0, 20)
    dots(head, 0xf19e94, 'skin', side * 90, -33, 19, 8, 12, 3, side * -0.18)
    dots(head, 0xffdcc6, 'skin', side * 86, -38, 21, 6, 7, 3)
  }
}
