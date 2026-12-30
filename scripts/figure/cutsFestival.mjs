import { brush, backcomb, both, front, up, deep, violet, silk, light, tau } from './cutsShape.mjs'
import { parting, openBrow, diagonal } from './cutsFringe.mjs'
import { weave } from './cutsLength.mjs'
import { set, bead, cord, gilt, petals, white } from './jewels.mjs'

const pigments = [deep, violet, silk, violet]
export function knot(head, x, y, z, size) {
  const bun = set(head, x, y, z, 0.17, -0.26)
  bun.scale.setScalar(size)
  bead(bun, deep, 0, 0, 0, 63, 53, 60, 'hair', 0, 0, 0, 22)
  const h = brush(bun, 1, 2.6)
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13
    const path = []
    for (let n = 0; n <= 8; n++) {
      const f = n / 8,
        theta = a + f * 1.56
      const r = 63 * Math.sin(0.14 + 2.88 * f)
      path.push([
        Math.sin(theta) * r,
        54 * Math.cos(0.23 + 2.81 * f),
        Math.cos(theta) * r,
        10 + 10 * Math.sin(f * Math.PI),
      ])
    }
    h(pigments[i % 4], path, [Math.sin(a + 0.72), 0.11, Math.cos(a + 0.72)])
  }
  h(
    silk,
    [
      [8, 44, 13, 12],
      [-8, 55, 42, 17],
      [-46, 52, 38, 13],
      [-74, 25, 25, 9],
      [-74, -14, 47, 4],
      [-49, -32, 52],
    ],
    up,
  )
}

function curls(head, flyaway) {
  for (const s of both) {
    const h = brush(head, s, 3.18)
    h(deep, [
      [57, 79, 22, 27],
      [88, 43, 42, 29],
      [102, 6, 38, 21],
      [112, -33, 21, 19],
      [105, -60, 20, 14],
      [83, -68, 33, 7],
      [66, -63, 38],
    ])
    h(violet, [
      [57, 71, 33, 21],
      [71, 37, 67, 22],
      [93, 3, 67, 15],
      [99, -23, 58, 14],
      [87, -43, 64, 11],
      [71, -50, 64, 5],
      [60, -48, 56],
    ])
    h(silk, [
      [62, 60, 42, 9],
      [78, 33, 76, 12],
      [90, 9, 77, 9],
      [92, -14, 69, 6],
      [79, -31, 70, 4],
      [66, -33, 68],
    ])
    h(
      light,
      [
        [77, 29, 83, 4],
        [87, 8, 84, 4],
        [92, -7, 77, 3],
        [86, -25, 74],
      ],
      front,
      8,
    )
    h(
      silk,
      [
        [68, 83, 13, 11],
        [100, 49, 27, 21],
        [125, 17, 33, 16],
        [131, -8, 25, 11],
        [118, -29, 9, 8],
        [102, -45, 6],
      ],
      front,
    )
    h(violet, [
      [79, 51, 35, 12],
      [114, 36, 27, 13],
      [148, 11, 7, 9],
      [157, -26, -6, 6],
      [146, -49, -9, 4],
      [129, -56, -20],
    ])
    if (flyaway) {
      h(silk, [
        [90, 6, 21, 8],
        [126, -21, 14, 14],
        [133, -59, 22, 12],
        [117, -93, 40, 7],
        [121, -120, 32, 5],
        [139, -131, 21],
        [156, -120, 24],
      ])
      h(
        light,
        [
          [116, -16, 22, 4],
          [136, -46, 24, 5],
          [132, -73, 39, 3],
          [124, -89, 45],
        ],
        front,
        8,
      )
    }
  }
}

// A tapering waterfall of locks with an open back in the lower third.
// The outer loops are separated from the ribbons and the turning shoulder.
function train(head, swept) {
  for (let i = -5; i <= 5; i++) {
    const u = i / 5,
      t = i * 1.31,
      wave = Math.sin(t)
    const length = (swept ? 306 : 343) + wave * 20 - Math.abs(u) * 35
    const m = swept ? -65 : 15
    const x = 116 * u,
      z = -166 + 57 * u * u
    const h = brush(head, 1, 3.05)
    for (let j = 0; j < 2; j++) {
      const curve = []
      for (let n = 0; n <= 12; n++) {
        const f = n / 12,
          relief = Math.sin(f * 7 + t * 0.46 + j * 0.785)
        const dx =
          x * (0.68 + 0.72 * Math.sin(f * 2.343)) + m * f + relief * 31 * f + Math.sin(f * 14 + t) * 8
        const dy = 89 - (length + 89) * f + 9 * relief + 19 * j * f
        const dz = z * (0.31 + 0.72 * Math.sin(f * 2.25)) - 27 * f - j * 29 + 11 * relief
        const width = (29 - 6 * j) * Math.pow(1 - f, 0.29) * (0.91 + 0.23 * Math.sin(f * 4 + 0.73))
        curve.push([dx, dy, dz, Math.max(0.07, width), Math.max(0.1, width * 0.89)])
      }
      const tip = curve.at(-1)
      tip[0] += i % 2 === 0 ? -37 : 31
      tip[1] += 11
      tip[2] += 34
      h(pigments[(i + 5 + 2 * j) % 4], curve, [u * 0.65, 0, -1])
    }
  }
  for (const s of both) {
    const h = brush(head, s, 3.46)
    for (let j = 0; j < 3; j++) {
      const x = 133 + 11 * j
      h(pigments[j + 1], [
        [81, 66, 2, 18],
        [108, 28, -21, 22],
        [x, -17, -24 - j * 17, 24],
        [x - 6, -69, -41 - j * 20, 21],
        [x - 22, -116, -71 - j * 20, 19],
        [x, -148, -83 - j * 13, 16],
        [x + 24, -174, -94, 12],
        [x + 37, -205, -96, 11],
        [x + 30, -229, -107, 8],
        [x + 7, -244, -123, 5],
        [x - 13, -240, -127],
      ])
    }
    h(light, [
      [114, 11, 1, 4],
      [134, -36, -7, 6],
      [122, -75, -26, 5],
      [112, -105, -47, 4],
      [123, -136, -71],
    ])
  }
}

export function court(head) {
  backcomb(head, { trim: 4, count: 10 })
  parting(head, -1)
  openBrow(head, -1)
  curls(head, true)
  train(head, false)
  knot(head, -46, 111, -76, 0.947)
}
export function heron(head) {
  backcomb(head, { trim: 3, count: 10 })
  parting(head, 1)
  diagonal(head)
  curls(head, false)
  train(head, true)
  const h = brush(head, 1, 3.12)
  for (let i = -4; i <= 4; i++) {
    const f = i / 4,
      width = 21 + 5 * Math.cos(i)
    h(
      pigments[(i + 4) % 4],
      [
        [-25 + f * 23, 76, -59, 21],
        [-34 + f * 28, 141, -84, 21],
        [-57 + f * 35, 176, -107 - f * 20, width],
        [-103 + f * 39, 178, -131 + f * 22, width],
        [-153 + f * 36, 142, -156 + f * 41, width],
        [-170 + f * 46, 76, -162 + f * 48, width],
        [-155 + f * 43, 9, -162 + f * 51, 19],
        [-157 + f * 44, -48, -174 + f * 46, 14],
        [-192 + f * 33, -83, -142 + f * 43, 10],
        [-220 + f * 28, -85, -121 + f * 55],
      ],
      [f, -0.05, 1],
    )
  }
}
export function camellia(head) {
  backcomb(head, { trim: 1, count: 12 })
  parting(head, 1)
  openBrow(head, 1)
  curls(head, false)
  for (const s of both) knot(head, 88 * s, 60, -56, 0.684)
}
export function topknot(head) {
  knot(head, -31, 114, -83, 0.805)
}
export function silver(head) {
  knot(head, -46, 112, -73, 0.861)
  train(head, false)
}

export function plaits(head) {
  for (const s of both) {
    const a = set(head, 101 * s, -12, -37)
    a.name = 'braid' + (s === 1 ? 'R' : 'L')
    const center = (t) => [
      s * (72 * t + 14 * Math.sin(t * 3.27)),
      -277 * t,
      -46 * t + 19 * Math.sin(t * 5.72),
    ]
    weave(
      a,
      (t, u, v) => {
        const [x, y, z] = center(t)
        return [x + u * s, y + 0.286 * u, z + v]
      },
      front,
      22.4,
      2.44,
    )
    for (const f of [0.48, 0.912]) {
      const [x, y, z] = center(f)
      const brooch = set(a, x, y, z + 24, 0.19 * s, s * 0.287)
      petals(brooch, gilt, 17, white, 'gold', 6)
      petals(set(brooch, 1, 1, 5, 0.441), 'badge', 12, gilt, 'velvet')
    }
    const [x, y, z] = center(1)
    bead(a, 'accent', x, y, z, 19, 12, 20, 'velvet')
    const h = brush(a, 1)
    for (let i = -1; i <= 1; i++)
      h(pigments[i + 2], [
        [x + 5 * i, y, z, 9],
        [x + 9 * i, y - 18, z + i * 4, 12],
        [x + 10 * i - 8 * s, y - 38, z + i * 7, 10],
        [x + 13 * i - 23 * s, y - 55, z + 13, 6],
        [x + 17 * i - 36 * s, y - 49, z + 21],
      ])
    cord(
      a,
      gilt,
      Array.from({ length: 23 }, (_, i) => [
        x + 19 * Math.sin((i * tau) / 23),
        y,
        z + 20 * Math.cos((i * tau) / 23),
      ]),
      2,
      'gold',
      24,
      6,
      true,
    )
  }
}
