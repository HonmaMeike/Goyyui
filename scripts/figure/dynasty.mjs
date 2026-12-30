import { set, bead, cord, ring, star, petals, gilt, white, sides, lathe, seal } from './jewels.mjs'
import { silver, topknot, plaits } from './cutsFestival.mjs'

const red = 0xb41536,
  jade = 0x60d9b2,
  butter = 0xffdf88,
  rose = 0xea4758

export function pendant(group, h = 40, c = red) {
  cord(
    group,
    gilt,
    [
      [0, 0, 0],
      [0, -h - 3, 0],
    ],
    1.36,
    'gold',
    5,
  )
  const f = set(group, 0, -h, 0)
  for (let j = 1; j < h / 8; j++)
    bead(group, j % 3 ? butter : white, 0, -j * 8, 0, 2.61, 3.4, 2.61, j % 3 ? 'gold' : 'pearl', 0, 0, 0, 8)
  const boundary = [
    [0, 12],
    [-7, 0],
    [0, -13],
    [7, 0],
  ]
  seal(f, gilt, boundary, 3, 'gold', 1.43)
  seal(
    set(f, 0, 0, 3),
    c,
    boundary.map(([x, y]) => [x * 0.72, y * 0.768]),
    2.19,
    'glass',
    0.86,
  )
  bead(f, white, -1, 2, 6, 1.3, 2.31, 1.3)
  bead(f, gilt, 0, -15, 1, 3.36, 3.84, 3.36, 'gold')
}
export function fringe(g, c = red, n = 52) {
  lathe(
    g,
    c,
    [
      [-n, 6, 7, 0, 5],
      [-n + 2, 10, 9, 0, 4],
      [-n * 0.46, 7, 7],
      [-5, 5, 6],
      [-1, 1, 1],
    ],
    'velvet',
    17,
  )
  for (let i = -2; i <= 2; i++) {
    cord(
      g,
      i === -2 || i === 2 ? butter : c,
      [
        [i * 2, -6, 5],
        [i * 3, -n * 0.48, 6],
        [5 + i * 4, -n + 2, 8],
      ],
      0.98,
      'velvet',
      11,
      5,
    )
  }
  bead(g, gilt, 0, -3, 0, 7.4, 5, 7.4, 'gold')
  bead(g, c, 0, 3, 0, 5.8, 6, 5.8, 'glass')
}
export function phoenixWing(g, s = 1, size = 1) {
  const wing = set(g, 0, 0, 0)
  wing.scale.setScalar(size)
  for (let j = 0; j < 5; j++) {
    const p = set(wing, (1 + 2 * j) * s, j * 4.36, -3 * j, s * (0.083 + 0.102 * j))
    // A curved outer feather, a second ivory vane and the raised central shaft.
    const a = 56 + 10 * j,
      b = 18 + j * 5
    const shape = [
      [-3, -5],
      [a * 0.26, -7],
      [a * 0.63, -5],
      [a * 0.88, b * 0.3],
      [a, b],
      [a * 0.824, b * 0.49],
      [a * 0.59, b * 0.37],
      [a * 0.32, 11],
      [7, 7],
    ]
    seal(
      p,
      gilt,
      shape.map(([x, y]) => [s * x, y]),
      3.6,
      'gold',
      1.64,
    )
    cord(
      p,
      0xffdfa2,
      [
        [3 * s, 1, 5.6],
        [a * 0.3 * s, 1, 5.6],
        [a * 0.67 * s, b * 0.146, 5.6],
        [a * 0.932 * s, b * 0.7, 5.6],
      ],
      1.56,
      'pearl',
      12,
    )
    bead(p, 0xffde84, 19 * s, 4, 5, 17, 5, 4, 'gold', s * 0.16)
  }
  for (let j = 0; j < 3; j++) {
    const p = set(wing, 10 * s, j * 7, 9 - j * 3)
    bead(p, white, s * (6 + 4 * j), 0, 0, 13 + j * 3.26, 4.5, 4.34, 'pearl', s * (0.135 + 0.25 * j))
  }
}
function earrings(head, hue) {
  for (const s of sides) {
    const g = set(head, 87 * s, -40, 71)
    g.name = 'drop' + (s === 1 ? 'R' : 'L')
    bead(g, gilt, 0, 0, 0, 7.89, 7.89, 6.9, 'gold')
    ring(g, gilt, 0, -12, 1, 8.1, 1.82)
    petals(set(g, 0, -21, 5), gilt, 12.6, hue, 'gold', 6)
    bead(g, white, 0, -34, 4, 3.93)
    bead(g, hue, 0, -46, 4, 5.85, 9.74, 5.86, 'glass')
  }
}
function clasp(head, hue, x = -42) {
  const h = set(head, x, 134, 7, 0.17, -0.236, -0.247)
  cord(
    h,
    gilt,
    [
      [-89, 5, -17],
      [-35, 4, 8],
      [0, 5, 10],
      [59, 8, 0],
      [88, 12, -36],
    ],
    3.6,
    'gold',
    18,
    7,
  )
  bead(h, gilt, -98, 5, -16, 14, 8, 8, 'gold')
  for (const s of sides) {
    const g = set(h, s * 29, 7, 11, -s * 0.4)
    petals(g, gilt, 17, hue, 'gold', 5)
    ring(g, gilt, 0, 0, 0, 17.5, 1.56)
  }
  star(set(h, 0, 10, 14), 28, gilt, hue, 4)
  ring(h, gilt, 0, 10, 20, 12.4, 2.16)
  bead(h, hue, 0, 10, 20, 10.3, 11.8, 7.6, 'glass')
  bead(h, white, -3, 14, 26, 2.4)
  for (let j = 0; j < 7; j++) {
    const g = set(h, -48 + 16 * j, -5, 7, j * 0.84)
    bead(g, j % 2 ? hue : white, 0, 0, 0, 4.1)
  }
}
function diadem(head) {
  clasp(head, red, -35)
  const f = set(head, -92, 63, 86, 0.141, -0.284, -0.069)
  // The phoenix and hanging beads are supported by a comb tucked into the bun.
  bead(f, red, 0, 1, -4, 21, 16, 11, 'velvet')
  for (const x of [-12, 0, 12]) {
    cord(
      f,
      gilt,
      [
        [x, 0, 1],
        [x + 6, 2, -13],
        [x + 19, 9, -35],
      ],
      2.82,
      'gold',
      9,
    )
  }
  phoenixWing(set(f, 8, 7, 1, 0.013), -1, 1.012)
  cord(
    f,
    gilt,
    [
      [0, 5, 0],
      [-30, -8, 0],
      [-52, -13, 0],
      [-66, -12, 0],
    ],
    2.8,
    'gold',
    15,
  )
  for (let j = 0; j < 4; j++) {
    const g = set(f, -64 + 16 * j, -7, 2, -0.139)
    pendant(g, 69 - (j - 1.5) ** 2 * 10 + j * 9, red)
    if (j === 1 || j === 3) {
      const start = 69 - (j - 1.5) ** 2 * 10 + j * 9 + 14
      const end = 87 + j * 9
      cord(
        g,
        gilt,
        [
          [0, -start, 1],
          [0, -end, 0],
        ],
        1.93,
        'gold',
        6,
      )
      if (j === 3) bead(g, white, 0, -(start + end) * 0.5, 0, 3.26)
      fringe(set(g, 0, -end, 0, 0.138 * j), red, 63)
    }
  }
  for (let i = 0; i < 14; i++) {
    const a = i * 0.191
    bead(
      f,
      i % 3 ? gilt : white,
      -35 + 33 * Math.cos(a),
      5 - 29 * Math.sin(a),
      3,
      3.4,
      3.1,
      3.6,
      'gold',
      0,
      0,
      0,
      8,
    )
  }
  petals(set(f, 0, 0, 12), gilt, 33, red, 'gold', 8)
  petals(set(f, 2, 0, 18, 0.33), red, 27, white, 'velvet', 6)
  petals(set(f, 2, 0, 23, 0.24), rose, 19, gilt, 'velvet', 5)
  for (const [x, y, d] of [
    [21, 19, 11],
    [23, -13, 14],
    [-22, -10, 10],
    [-8, 25, 12],
  ])
    petals(set(f, x, y, 17, 0.36), gilt, d, red, 'gold')
  earrings(head, red)
  // Twin silk tails fall on the back of the twisted bun.
  for (const s of sides) {
    const b = set(head, -67, 82, -118, 0.12 * s)
    cord(
      b,
      gilt,
      [
        [0, 0, 0],
        [s * 44, -12, -38],
        [s * 54, -47, -52],
        [s * 62, -96, -52],
      ],
      3.06,
      'gold',
      18,
    )
    const p = set(b, s * 61, -86, -52)
    petals(p, gilt, 14.46, red, 'gold')
    fringe(set(p, 0, -11, 0, 0.23 * s), red, 72)
  }
}
function silk(head, x, hue) {
  const tail = set(head, x, 110, 54, -0.43, -0.376)
  for (let i = 0; i < 2; i++) {
    const d = set(tail, 11 * i, 4 * i, -31 * i, 0.193 * i)
    const path = [
      [0, 0, 0],
      [-28, -55, -11],
      [-31, -109, -39],
      [-21, -167, -73],
      [-37, -226, -78],
    ]
    cord(d, hue, path, 10, 'velvet', 23, 10)
    cord(
      d,
      gilt,
      path.map(([x, y, z]) => [x - 7, y, z + 6]),
      1.91,
      'gold',
      23,
    )
    bead(d, gilt, -37, -225, -78, 13, 7, 13, 'gold')
  }
}
export function dynasty(head, key) {
  switch (key) {
    case 'phoenix':
      diadem(head)
      break
    case 'plaits':
      plaits(head)
      break
    case 'coral': {
      const g = set(head, -97, 39, 94, -0.005, -0.35)
      pendant(g, 54, 'badge')
      fringe(set(g, 0, -73, 0, -0.29), 'badge', 51)
      petals(set(g, 52, 43, -11, 0.19), 'badge', 18, white, 'velvet', 5)
      petals(set(head, 74, 89, 71, 0.21, 0.417), 'badge', 24, gilt, 'velvet', 5)
      earrings(head, gilt)
      break
    }
    case 'reed':
      topknot(head)
      clasp(head, jade)
      pendant(set(head, -119, 92, 61, -0.159), 54, jade)
      fringe(set(head, -133, 19, 61, -0.219), 0xf1d6a2, 74)
      break
    case 'immortal':
      silver(head)
      clasp(head, jade)
      break
    case 'heron':
      clasp(head, white)
      silk(head, -91, 0xf8f0ce)
      pendant(set(head, -129, 82, 45, -0.097), 45, white)
      fringe(set(head, -136, 16, 45, 0.118), 0xf6f5ec, 58)
      earrings(head, white)
      break
    default:
      return false
  }
  return true
}
