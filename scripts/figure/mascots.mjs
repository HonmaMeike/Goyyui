import {
  tau,
  sides,
  gilt,
  white,
  midnight,
  set,
  bead,
  cord,
  ring,
  lathe,
  seal,
  star,
  petals,
} from './jewels.mjs'
import { bonnet, dome, braid, hat } from './millinery.mjs'

const red = 0xc92638,
  brown = 0x542f32,
  leaf = 0x568444
function ear(group, s, plain) {
  const e = set(group, s * 88, plain ? 96 : 55, 15, -s * 0.415, 0.245 * s, -0.18)
  lathe(
    e,
    plain ? midnight : hat,
    [
      [-22, 39, 26],
      [1, 44, 29],
      [21, 39, 26],
      [57, 18, 14],
      [72, 7, 9],
      [75, 1, 1],
    ],
    'velvet',
    21,
  )
  const face = set(e, 0, 14, 30, 0, 0, -0.319)
  const shape = [
    [-32, -14],
    [-27, 11],
    [-6, 50],
    [0, 55],
    [11, 45],
    [31, 7],
    [31, -15],
  ]
  seal(face, plain ? gilt : white, shape, 3, 'enamel', 2.1)
  seal(
    set(face, 0, 4, 3),
    plain ? 'accent' : 0xd0caff,
    shape.map(([x, y]) => [x * 0.779, y * 0.767]),
    4,
    'pearl',
    1.5,
  )
  bead(face, white, 0, 3, 7, 5, 13, 2, 'pearl', -0.224)
}

function fur(h, c = white) {
  for (let i = 0; i < 30; i++) {
    const a = (tau * i) / 30
    const puff = set(h, 134 * Math.sin(a), 7 + Math.cos(i * 6.71) * 3.5, 128 * Math.cos(a), -0.02, a)
    bead(puff, c, 0, 0, 0, 20, 21 + (i % 3), 18, 'cloth', 0.078 * i, 0, 0.059, 10)
    if (Math.cos(a) > -0.2) bead(puff, c, 8, 7, 9, 10, 12, 11, 'cloth', 0.042, 0, 0, 9)
  }
}

function bear(h) {
  dome(h, white)
  fur(h)
  const f = set(h, 0, 45, 123, 0, 0, -0.45)
  for (const s of sides) {
    const ear = set(h, 92 * s, 84, 32, -s * 0.495, 0.299 * s)
    bead(ear, white, 0, 0, 0, 49, 46, 28, 'cloth', 0, 0, 0, 20)
    bead(ear, hat, 0, 0, 15, 36, 34, 17, 'velvet', 0, 0, 0, 18)
    ring(ear, white, 0, 0, 20, 35, 7, 'cloth')
    bead(f, midnight, 47 * s, 6, -9, 5.3, 7, 5.3, 'glass')
    bead(f, white, 47 * s - 1.7, 8, -4, 1.33)
    bead(f, 0xffb0b4, 49 * s, -7, -7, 9, 4, 3, 'velvet')
  }
  bead(f, 0xffebd5, 0, -3, 0, 29, 22, 9, 'velvet')
  bead(f, brown, 0, 7, 9, 10, 6, 3.2, 'leather')
  for (const s of sides)
    cord(
      f,
      brown,
      [
        [0, 4, 9],
        [0, -6, 9],
        [s * 8, -11, 9],
        [s * 14, -9, 9],
      ],
      1.47,
      'velvet',
      12,
    )
}
function beetle(h, green) {
  dome(h, hat, 'velvet')
  fur(h)
  for (const s of sides) {
    const u = set(h, s * 96, 74, 15, 0.137 * s, 0.433 * s)
    if (green) {
      bead(u, hat, 0, 0, 0, 33, 43, 34, 'velvet', -0.263 * s)
      for (let j = -1; j <= 1; j++)
        cord(
          u,
          leaf,
          [
            [j * 17, -25, 21],
            [j * 20, 0, 27],
            [j * 14, 27, 23],
            [6 * j, 40, 9],
          ],
          1.8,
          'cloth',
          10,
        )
      petals(set(u, s * 11, 38, 12, 0.17), 0xff7897, 17, gilt)
      bead(h, midnight, s * 27, 45, 123, 6, 9, 6, 'glass')
      bead(h, white, s * 27 - 2, 49, 128, 2.1)
    } else {
      cord(
        h,
        midnight,
        [
          [s * 29, 77, 39],
          [s * 43, 120, 32],
          [s * 78, 132, 27],
        ],
        4.12,
        'leather',
        20,
        8,
      )
      bead(h, hat, s * 83, 132, 27, 16, 16, 16, 'enamel')
      for (const [x, y, z, r] of [
        [48, 48, 104, 21],
        [82, 52, 83, 15],
        [111, 25, 71, 19],
        [121, 19, -54, 23],
        [48, 56, -93, 21],
      ]) {
        bead(
          h,
          midnight,
          x * s,
          y,
          z,
          r,
          r + 2,
          7,
          'velvet',
          0,
          (z > 0 ? 0.627 : 2.45) * s,
          z > 0 ? -0.32 : 0.323,
        )
      }
    }
  }
  if (green)
    cord(
      h,
      midnight,
      [
        [-7, 37, 126],
        [0, 32, 127],
        [7, 37, 126],
      ],
      2.12,
      'velvet',
      9,
    )
  else
    cord(
      h,
      midnight,
      [
        [0, 22, 127],
        [0, 78, 94],
        [0, 101, 0],
        [0, 70, -108],
        [0, 20, -127],
      ],
      4,
      'velvet',
      31,
    )
}
function antler(head) {
  for (const s of sides) {
    const side = set(head, s * 65, 77, 15, 0.04 * s, s * 0.27, -0.06)
    const horn = 0xa96b39
    const beam = (points, r) => {
      const nodes = points.map(([x, y, z = 0]) => [x * s, y, z])
      cord(side, horn, nodes, r, 'velvet', 14, 9)
      bead(side, horn, ...nodes.at(-1), r, r, r, 'velvet')
    }
    beam(
      [
        [0, 0],
        [11, 37],
        [53, 56],
        [69, 75],
        [73, 94],
      ],
      7.62,
    )
    beam(
      [
        [17, 38],
        [24, 61],
        [13, 80, 6],
      ],
      6.16,
    )
    beam(
      [
        [51, 56],
        [47, 81],
        [52, 90],
      ],
      5.5,
    )
    beam(
      [
        [65, 69],
        [87, 78],
        [92, 90],
      ],
      5,
    )
    for (let i = -2; i <= 2; i++) {
      const g = set(side, 14 * i * s, 18 - i * 4, 42, -s * i * 0.4)
      bead(g, leaf, 0, 7, -2, 10, 25, 8, 'velvet', 0.45 * s)
      petals(g, i % 2 ? 0xf2f9ac : white, 12.5, gilt)
    }
  }
}
function folk(h, big) {
  dome(h, hat)
  const mask = set(h, 0, 48, 116, 0, 0, -0.388)
  for (const s of sides) {
    const ear = set(h, 101 * s, 83, 28, -s * 0.618, 0.532 * s)
    bead(ear, hat, 0, 0, 0, 45, 48, 22, 'cloth', 0, 0, 0, 18)
    bead(ear, big ? red : midnight, 0, 0, 13, 32, 35, 19, 'velvet')
    ring(ear, white, 0, 0, 15, 31, 7, 'cloth', 22)
    if (big) {
      for (let i = 0; i < 4; i++)
        bead(h, red, s * 126, 8 - 25 * i, -24, 28, 29, 34, 'velvet', 0.192 * s, i * 0.546)
    } else {
      for (let i = 0; i < 3; i++)
        bead(
          h,
          midnight,
          117 * s,
          21 + 14 * i,
          35 - i * 8,
          13,
          7,
          49,
          'velvet',
          s * 0.072,
          i * 0.108 * s,
          -0.155,
        )
    }
    const eye = set(mask, s * 61, 4, -5, -0.251 * s, s * 0.409)
    const r = big ? 38 : 21
    bead(eye, white, 0, 0, 0, r * 1.3, r * 1.23, 18, 'pearl', 0, 0, 0, 18)
    ring(eye, red, 0, 2, 14, r, 4.26, 'velvet')
    bead(eye, midnight, 0, 2, 13, r * 0.926, r * 0.91, 14, 'glass', 0, 0, 0, 18)
    ring(eye, gilt, 0, 2, 23, r * 0.633, 2.7)
    bead(eye, white, -r * 0.233, 9, 27, r * 0.18)
    if (big)
      for (let k = 0; k < 7; k++) {
        const a = (2.917 * k) / 6
        bead(eye, white, 44 * Math.cos(a), 39 * Math.sin(a) + 3, 3, 14, 17, 12, 'cloth', 1.57 - a)
      }
  }
  if (big) {
    bead(mask, 0x517686, 0, 33, 3, 23, 35, 18, 'pearl')
    star(set(mask, 0, 40, 25), 24, gilt, 0x82fdff, 4)
    bead(mask, gilt, 0, -8, 30, 33, 18, 18, 'gold')
    bead(mask, red, 0, 0, 36, 24, 14, 16, 'velvet')
  } else {
    for (let k = 0; k < 3; k++) bead(mask, midnight, 0, 19 + k * 14, -3, 18 + 6 * k, 5, 8, 'velvet')
    bead(mask, midnight, 0, 35, -1, 5, 24, 8, 'velvet')
    bead(mask, brown, 0, -9, 18, 16, 9, 11, 'leather')
  }
  fur(h)
}

export function mascots(head, key) {
  switch (key) {
    case 'cat':
      for (const s of sides) ear(head, s, true)
      break
    case 'kitty': {
      const h = bonnet(head, 0.057, -0.124)
      dome(h, hat)
      for (const s of sides) ear(h, s, false)
      braid(h, white)
      break
    }
    case 'bear':
      bear(bonnet(head, -0.073))
      break
    case 'polar': {
      const h = bonnet(head, 0.102, -0.126)
      dome(h, hat)
      fur(h)
      bead(h, white, 11, 104, -20, 23, 21, 24, 'cloth')
      break
    }
    case 'ladybug':
    case 'cactus':
      beetle(bonnet(head, 0.132), key === 'cactus')
      break
    case 'antler':
      antler(head)
      break
    case 'lion':
    case 'tiger':
      folk(bonnet(head, 0.101, -0.079), key === 'lion')
      break
    default:
      return false
  }
  return true
}
