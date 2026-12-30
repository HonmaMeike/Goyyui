import {
  set,
  bead,
  cord,
  ring,
  gilt,
  white,
  lathe,
  tau,
  sides,
  seal,
  star,
  brush,
  violet,
  silk,
  light,
  pearl,
  honey,
  steel,
  slate,
  leather,
  cocoa,
  rouge,
  cobalt,
  slab,
  stud,
  chain,
  stripe,
  buckle,
  doubleBow,
  wisp,
  sock,
  hoodie,
  fleece,
  whiskers,
} from './finery.mjs'
import { pendant } from './dynasty.mjs'
import { cold } from './detailCoast.mjs'
import { weave } from './cutsLength.mjs'
import { bonnet, welt } from './millinery.mjs'
import { knot } from './cutsFestival.mjs'
const ice = 0x73d4ff,
  frost = 0xf7f4ff,
  plum = 0x8547b8,
  orange = 0xff9326

// Brushed wool with turned ends and a woven pattern following the fold.
export function winterWrap(g, c, edge = frost, kind = 0) {
  const scarf = set(g, 0, 456, 4, 0.061, 0, 0.093)
  const rad = (a, y, r) => [Math.sin(a) * r, y, Math.cos(a) * (r - 9)]
  lathe(
    scarf,
    c,
    [
      [-28, 51, 46],
      [-26, 74, 62],
      [-13, 79, 70],
      [0, 77, 69],
      [9, 81, 71],
      [22, 75, 66],
      [25, 53, 44],
    ],
    'cloth',
    45,
    (p, a) => {
      p.y += Math.sin(a * 2.0 - 0.132) * 0.013
      return p
    },
  )
  for (let i = -2; i <= 2; i++) {
    const row = Array.from({ length: 42 }, (_, j) => {
      const a = (tau * j) / 42
      return rad(a, i * 9 + 4 * Math.sin(a * 2 - 0.1), i === 0 ? 78 : 79)
    })
    cord(
      scarf,
      kind === 2 ? edge[i + 2] : i === 0 || kind === 0 ? c : edge,
      row,
      kind === 2 ? 5.33 : kind === 1 && i % 2 ? 2.18 : 1.26,
      'cloth',
      48,
      6,
      true,
    )
  }
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13
    const p = set(scarf, ...rad(a, -1, 80), a * 0.29, a)
    if (kind === 0 && !(i % 2)) cold(p, 14, white)
    else if (kind === 1)
      for (const x of [-3, 3])
        cord(
          p,
          edge,
          [
            [x - 3, -22, -3],
            [x, -6, 0],
            [x + 3, 8, 0],
            [x + 5, 21, -3],
          ],
          1.86,
          'cloth',
          7,
        )
  }
  const fly = set(scarf, -38, -7, -24, kind === 2 ? -0.18 : 0.196, -0.328, -0.24)
  const ribbon = [
    [-1, 20],
    [-57, 22],
    [-95, 9],
    [-111, -13],
    [-130, -32],
    [-170, -46],
    [-165, -84],
    [-129, -68],
    [-92, -44],
    [-65, -26],
    [-34, -19],
    [-2, -24],
  ]
  seal(fly, c, ribbon, 7, 'cloth', 4)
  for (let i = 0; i < 7; i++)
    cord(
      fly,
      c,
      [
        [-163 - i, -80 + i * 5, 1],
        [-181 - i, -86 + i * 5, 1],
        [-190 - i, -94 + i * 5, 0],
      ],
      2.47,
      'cloth',
      8,
    )
  for (let i = 0; i < 3; i++) {
    const x = -156 + 15 * i,
      y = -75 + 8 * i
    if (kind === 0 && i === 1) cold(set(fly, x, y + 17, 13), 16, white)
    else if (kind === 1)
      cord(
        fly,
        edge,
        [
          [x, y - 4, 12],
          [x - 2, y + 14, 12],
          [x - 5, y + 35, 12],
        ],
        2.66,
        'cloth',
        8,
      )
    else if (kind === 2)
      cord(
        fly,
        edge[i + 1],
        [
          [-1, -11 + i * 9, 11],
          [-57, -14 + i * 12, 11],
          [-97, -38 + i * 17, 11],
          [-130, -62 + i * 12, 11],
          [-169, -72 + i * 10, 11],
        ],
        4.32,
        'velvet',
        18,
      )
  }
}

function pinkBear({ body, head, boot, fore }) {
  winterWrap(body, 0xd31f42)
  for (const s of sides) {
    wisp(head, s, 2)
    const pin = set(head, s * 101, 86, 83, -0.36 * s, s * 0.687, -0.168)
    slab(pin, leather, 0, 0, 0, 76, 22, 16, 5.8)
    buckle(set(pin, 0, 0, 10), 25, 29)
    const tail = brush(head, s, 3.2)
    tail(silk, [
      [86, 34, 37, 5],
      [113, 27, 46, 11],
      [127, 9, 31, 12],
      [146, -4, 21, 7],
      [169, 18, 12],
    ])
    tail(violet, [
      [85, -23, 3, 13],
      [104, -42, 13, 19],
      [126, -54, 25, 12],
      [144, -46, 21, 7],
      [151, -36, 13],
    ])
    const ball = set(head, s * 125, -72, 9, -s * 0.074)
    ball.name = 'drop' + (s === 1 ? 'R' : 'L')
    cord(
      ball,
      chocolate,
      [
        [-10 * s, 153, 30],
        [-6 * s, 107, 27],
        [2 * s, 18, 8],
        [0, 0, 0],
      ],
      4.33,
      'leather',
      13,
    )
    bead(ball, white, 0, 0, 0, 21, 19, 19, 'cloth')
    fleece(ball, 14, 0, 9, frost, 14, 9)
    sock(boot(s), s, rouge)
    stripe(boot(s), -53, 31, rouge, 3.42, 10)
    const cuff = fore(s)
    fleece(cuff, 28, -42, 9)
    cold(set(cuff, 19 * s, -18, 23, 0, s * 0.72), 13.35, white)
    const p = set(body, 89 * s, 318, 49, -0.099 * s, 0.88 * s)
    slab(p, leather, 0, 0, 0, 47, 49, 28, 6)
    slab(p, 0x946247, 0, 10, 14, 52, 26, 8, 5)
    buckle(set(p, 0, 9, 19), 21, 16)
  }
}
const chocolate = 0x663337
function guide({ body, head, boot, shoulder, fore }) {
  whiskers(head, 1)
  for (const s of sides) {
    const h = set(head, 42 * s, 32, 71, 0.24 * s, 0.23 * s)
    bead(h, 'beard', 0, 0, 2, 25, 9, 4, 'velvet', 0, 0, 0, 15)
    const group = set(head, s * 104, 0, -15, 0.1 * s)
    for (let i = 0; i < 8; i++) {
      const f = i / 7
      bead(
        group,
        white,
        (15 + 4 * Math.sin(f * 3)) * s,
        -31 + 113 * f,
        8 + 21 * f,
        18,
        18,
        23,
        'cloth',
        f,
        0.36,
        0.1,
        10,
      )
    }
    const sh = set(shoulder(s), 22 * s, -14, 18, 0, s * 0.69)
    slab(sh, 0x4970b5, 0, 0, 0, 41, 26, 8, 3, 'cloth')
    cord(
      sh,
      frost,
      [
        [-17, -6, 5],
        [-7, 5, 5],
        [0, -2, 5],
        [7, 7, 5],
        [15, -6, 5],
      ],
      1.68,
      'pearl',
      8,
    )
    fleece(fore(s), 28, -39, 11)
    sock(boot(s), s, 0x974f37)
    for (const dy of [-15, 21]) buckle(set(boot(s), 30 * s, dy, 14, 0, s * 0.86))
  }
  const strap = set(body, -43, 374, 64, 0.04, -0.18)
  cord(
    strap,
    leather,
    [
      [-10, 67, -39],
      [-22, 45, -14],
      [-11, 8, 3],
      [-7, -39, 8],
      [9, -65, 12],
    ],
    12,
    'leather',
    10,
  )
  buckle(set(strap, -12, 19, 13, -0.224), 23, 24, steel)
  const belt = set(body, 1, 317, 77)
  slab(belt, slate, 0, 0, 0, 49, 29, 14)
  buckle(set(belt, 0, 0, 10), 49, 34, steel)
  const roll = set(body, -89, 390, -89, 0.091)
  ring(roll, leather, 0, 0, 5, 27, 6, 'leather', 23)
  bead(roll, 0xae7750, 0, 0, 1, 29, 30, 33, 'cloth')
  const path = Array.from({ length: 40 }, (_, i) => {
    const a = i * 0.32
    return [0.59 * i * Math.cos(a), 0.59 * i * Math.sin(a), 32 - i * 0.22]
  })
  cord(roll, leather, path, 2.5, 'leather', 42)
}

function frequency({ body, head, boot, shoulder }) {
  knot(head, -79, 98, -81, 0.943)
  const plait = set(head, -92, 83, -74)
  plait.name = 'braidL'
  for (let i = 0; i < 7; i++) {
    const u = (i - 3) * 8
    const brushHair = brush(plait, -1)
    brushHair(i % 2 ? silk : violet, [
      [0, 0, 0, 16],
      [31 + u, 1, u, 19],
      [66 + u, -35, u * 1.3, 21],
      [73 + u, -89, u, 17],
      [45 + u, -153, u * 0.82, 21],
      [45 + u, -185, u * 0.83, 22],
      [71 + u, -223, u * 1.1, 19],
      [78 + u, -279 + i * 4, u * 0.75, 10],
      [52 + u, -297 + i * 6, u, 7],
      [36 + u, -289 + i * 7, u],
    ])
  }
  for (const s of sides) {
    wisp(head, s, 1, 6)
    const fluffy = set(head, s * 128, -5, 51, 0, s * 0.521)
    bead(fluffy, white, 0, 0, -12, 31, 38, 28, 'cloth')
    cold(set(fluffy, 0, 0, 15), 22, plum)
    cold(set(shoulder(s), 22 * s, -16, 21, 0, s * 0.86), 15, white)
    sock(boot(s), s, plum, 1)
    const pouch = set(body, 89 * s, 313, 46, -0.032 * s, s * 0.87)
    slab(pouch, 0x5d3459, 0, -2, 0, 53, 51, 34, 6.88)
    slab(pouch, plum, 0, 8, 14, 53, 36, 11, 4)
    buckle(set(pouch, 0, 1, 23), 18, 15)
  }
  const q = set(head, -95, 88, 55, 0.21, -0.671, -0.163)
  slab(q, plum, -4, 0, -14, 34, 12, 26, 5, 'velvet')
  slab(q, pearl, -9, 2, 0, 53, 18, 12, 4)
  buckle(set(q, -7, 2, 7), 18, 20)
  hoodie(body, plum, true)
}

function climb({ body, head, shoulder, boot, knee, fore }) {
  const a = set(head, -49, -40, 72, -0.73, -0.29)
  slab(a, 0xffe9cd, 0, 0, -0.5, 14, 33, 2, 1)
  for (const s of sides) {
    const g = brush(head, s, 3.26)
    g(light, [
      [24, 94, 0, 14],
      [59, 117, 0, 16],
      [94, 130, 7, 9],
      [109, 148, 14, 4],
      [107, 157, 9],
    ])
    g(violet, [
      [48, 24, 0, 14],
      [92, 52, 27, 22],
      [137, 65, 15, 12],
      [154, 86, 11, 7],
      [152, 105, 7],
    ])
    g(silk, [
      [73, 8, 21, 12],
      [106, 23, 41, 15],
      [143, 28, 26, 12],
      [164, 41, 17],
    ])
    const strap = set(body, s * 54, 369, 56, 0.25 * s, 0.322 * s)
    slab(strap, leather, 0, 0, 0, 19, 132, 9, 3.14)
    buckle(set(strap, 0, 26, 6), 24, 22, steel)
    const sh = set(shoulder(s), s * 24, -14, 19, 0, s * 0.874)
    slab(sh, amber, 0, 0, 0, 43, 18, 9, 4)
    for (let k = -1; k <= 1; k++) slab(sh, white, k * 9, 0, 6, 3, 16, 3, 1)
    stripe(fore(s), -38, 30, orange, 4.86)
    const kneePad = set(knee(s), 0, -6, 28)
    slab(kneePad, 0x313349, 1, 1, 0, 53, 39, 14, 5)
    slab(kneePad, cocoa, 0, 0, 10, 43, 24, 8, 3)
    sock(boot(s), s, orange)
  }
  const arrow = brush(head, -1)
  arrow(silk, [
    [23, 102, 13, 10],
    [4, 146, -8, 12],
    [-15, 149, -27, 8],
    [-38, 168, -31],
  ])
  hoodie(body, 0x244f89, true)
}
const amber = 0xe6983d

function pup({ body, head, fore, boot }) {
  const h = bonnet(head, 0.162, -0.21)
  h.position.y -= 0.031
  const green = 0x346654,
    bright = 0x9bbe87
  lathe(
    h,
    green,
    [
      [-11, 111, 117],
      [-9, 123, 125],
      [1, 124, 126],
      [8, 149, 137, -16],
      [34, 158, 143, -21, -12],
      [61, 140, 132, -25, -22],
      [83, 81, 91, -28, -33],
      [91, 1, 1, -28, -34],
    ],
    'cloth',
    37,
  )
  for (let i = 0; i < 31; i++) {
    const a = (tau * i) / 31
    const path = [
      [0, 124, 126, 0, 0],
      [8, 148, 137, -16, -1],
      [33, 158, 143, -21, -12],
      [61, 140, 132, -25, -22],
      [83, 81, 91, -28, -33],
      [91, 1, 1, -28, -34],
    ].map(([y, w, d, z, x]) => [x + w * Math.sin(a), y, z + d * Math.cos(a)])
    cord(h, i % 2 ? bright : 0x253f50, path, i % 2 ? 1.7 : 3, 'velvet', 13, 5)
  }
  for (let j = 0; j < 4; j++) {
    const [y, rx, rz, x, z] = [
      [4, 145, 136, -1, -15],
      [19, 157, 142, -4, -18],
      [35, 159, 144, -13, -21],
      [48, 154, 141, -18, -23],
    ][j]
    welt(set(h, x, 0, z), j % 2 ? bright : 0x183c42, y, rx, rz, j % 2 ? 1.43 : 3.14)
  }
  const snow = set(head, -95, 62, 94, 0.372, -0.611)
  doubleBow(set(snow, 0, -24, -7), gilt, green, 0.786)
  cold(snow, 25, white)
  winterWrap(body, green, bright, 1)
  for (const s of sides) {
    wisp(head, s, 2, -9)
    const curl = brush(head, s, 3.26)
    curl(light, [
      [68, -13, 33, 13],
      [105, -28, 31, 17],
      [116, -56, 8, 19],
      [134, -61, 4, 9],
      [157, -44, 21],
    ])
    fleece(fore(s), 30, -32, 9)
    sock(boot(s), s, amber)
  }
}

function vane({ body, head, shoulder, fore, boot }) {
  const yellow = 0xffbc43
  const band = set(body, 0, 450, 16)
  lathe(
    band,
    cocoa,
    [
      [-25, 55, 49],
      [-18, 73, 61],
      [7, 73, 60],
      [17, 50, 49],
    ],
    'leather',
    30,
  )
  for (const s of sides) {
    const ear = set(band, s * 46, -11, 55, 0, s * 0.481, -0.361)
    for (const [z, r, c] of [
      [0, 26, cocoa],
      [11, 23, steel],
      [14, 18, slate],
      [19, 14, gilt],
      [21, 11, 0x19345e],
    ])
      bead(ear, c, 0, 0, z, r, r, 8, z > 0 ? 'enamel' : 'leather')
    stud(ear, 0, 0, 28, ice, 7, 'glass')
    const pad = shoulder(s)
    fleece(pad, 27, 8, 11, pearl)
    const badge = set(pad, 25 * s, -16, 19, 0, 0.89 * s)
    slab(badge, cobalt, 0, 0, 0, 32, 27, 7)
    cord(
      badge,
      pearl,
      [
        [-8, -4, 6],
        [-12, 3, 6],
        [-4, 6, 6],
        [0, 11, 6],
        [11, 4, 6],
        [9, -4, 6],
        [-8, -4, 6],
      ],
      1.92,
      'pearl',
      13,
    )
    stripe(fore(s), -33, 30, yellow, 5.1)
    sock(boot(s), s, yellow)
    const g = set(head, 81 * s, 3, 75, 0, s * 0.46)
    stud(g, 0, 0, 0, gilt, 4.33)
  }
  // Two springy cowlicks above the curl at the parting.
  for (const s of sides) {
    const h = brush(head, s, 3.12)
    h(violet, [
      [4, 99, 16, 13],
      [35, 121, 25, 16],
      [72, 132, 5, 14],
      [112, 121, 6, 9],
      [132, 123, 6, 5],
      [141, 139, 26],
    ])
  }
  const gauge = set(body, -83, 319, 64, 0.14, -0.83)
  slab(gauge, slate, 0, 0, 0, 57, 55, 19, 7)
  for (const y of [-14, 0, 14]) slab(gauge, sky, 0, y, 10, 38 - y * 0.66, 8, 6)
}
const sky = 0x00abd4

export function sidePlait(head, s, garnish = true) {
  const g = set(head, 91 * s, -12, -27)
  g.name = 'braid' + (s < 0 ? 'L' : 'R')
  const xyz = (t) => [(92 * t + 13 * Math.sin(t * 3.55)) * s, -293 * t, -11 * t + 31 * Math.sin(t * 4)]
  weave(
    g,
    (t, u, v) => {
      const [x, y, z] = xyz(t)
      return [x + u * s, y + 0.29 * u, z + v]
    },
    [0, 0, 1],
    25.9,
    2.46,
  )
  const points = Array.from({ length: 82 }, (_, i) => {
    const f = i / 81,
      [x, y, z] = xyz(f),
      a = f * 5 * tau
    return [x + (39 - 10 * f) * Math.sin(a), y + 9 * Math.sin(a), z + (30 - 10 * f) * Math.cos(a)]
  })
  if (garnish) cord(g, gilt, points, 5.81, 'gold', 92, 6)
  const [x, y, z] = xyz(1)
  const h = brush(g)
  for (let j = 0; j < 4; j++) {
    const d = (j - 1.5) * 7 * s
    h(j % 2 ? violet : silk, [
      [x + d, y + 17, z, 9],
      [x + d, y - 5, z, 13],
      [x + 1.34 * d + s * 2, y - 31, z + 2 * d, 13],
      [x + 1.61 * d + s * 11, y - 57, z + 4, 8],
      [x + s * 39 + d, y - 71, z + 18, 3],
      [x + s * 49 + d, y - 58, z + 26],
    ])
  }
  return set(g, x, y, 23 + z, 0.23 * s, 0.3 * s)
}

function shield({ head, body, shoulder, fore, boot }) {
  const gold = 0xffc943
  const plait = sidePlait(head, -1)
  doubleBow(plait, gold, white, 0.783)
  const tiara = set(head, 0, 95, 18, 0.017, 0, -0.341)
  lathe(
    tiara,
    0xbfc3e1,
    [
      [-9, 118, 110],
      [5, 135, 117],
      [23, 128, 115],
      [49, 106, 104],
      [75, 78, 78],
      [84, 24],
      [84, 1],
    ],
    'pearl',
    36,
    (p, a, j) => {
      if (j < 3) p.y -= 0.063 * Math.cos(a * 6) * Math.exp(-Math.pow((a > Math.PI ? a - tau : a) * 2.8, 2))
      return p
    },
  )
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const rows = [
        [5, 135, 117],
        [23, 128, 115],
        [49, 106, 104],
        [75, 78, 78],
        [84, 24, 24],
      ]
      const path = Array.from({ length: 22 }, (_, k) => {
        const u = k / 21
        const a = 0.03 + u * 1.37
        const t = 0.43 + i * 0.8 + 0.96 * (1 - u)
        const f = Math.floor(t)
        const [y, r, d] = rows[f].map((v, l) => v + (rows[f + 1][l] - v) * (t - f))
        return [s * r * Math.sin(a), y + 1, d * Math.cos(a)]
      })
      cord(tiara, i === 0 ? gilt : steel, path, i ? 1.74 : 1.91, i ? 'pearl' : 'gold', 22)
    }
    const wing = set(head, 104 * s, 69, 63, -s * 0.152, s * 0.52)
    for (let i = 0; i < 4; i++) {
      const k = set(wing, s * (12 + i * 4), i * 8, -i, -s * (1.2 - i * 0.23))
      bead(k, cobalt, 0, 26, 0, 14, 37, 8, 'velvet', -0.107 * s)
      bead(k, frost, 0, 28, 3, 13, 37, 8, 'pearl', -0.103 * s)
      cord(
        k,
        gilt,
        [
          [0, 0, 11],
          [3 * s, 26, 11],
          [6 * s, 61, 9],
        ],
        1.39,
        'gold',
        11,
      )
    }
    star(set(wing, 0, 0, 10), 23, gilt, white)
    cord(
      tiara,
      gilt,
      [
        [0, -28, 112],
        [32 * s, -2, 116],
        [83 * s, 0, 89],
        [126 * s, 3, 38],
        [114 * s, 5, -41],
      ],
      2.79,
      'gold',
      19,
    )
    cord(
      tiara,
      cobalt,
      [
        [0, -18, 115],
        [31 * s, 7, 117],
        [80 * s, 9, 93],
        [125 * s, 12, 43],
      ],
      2.78,
      'velvet',
      19,
    )
    const c = set(shoulder(s), s * 9, 0, 0)
    fleece(c, 28, 4, 11)
    cold(set(shoulder(s), 23 * s, -20, 19, 0, 0.89 * s), 12, 0x769def)
    const bracer = set(fore(s), 0, -22, 0)
    stripe(bracer, 5, 34, gold, 3.31, 0, 'gold')
    stripe(bracer, -11, 35, gold, 3.57, 0, 'gold')
    sock(boot(s), s, white, 1)
  }
  star(set(tiara, 0, 10, 123, 0.0, 0, -0.332), 27, gilt, white, 6)
  hoodie(body, cobalt, true)
  const badge = set(body, -53, 358, 63, 0.2, -0.45)
  cold(badge, 22, gold)
  chain(
    body,
    [
      [-57, 366, 64],
      [-63, 329, 62],
      [-89, 305, 52],
      [-96, 332, 27],
    ],
    gold,
    1.78,
  )
}

function aurora({ head, body, boot, fore }) {
  const h = bonnet(head, 0.157, -0.13)
  for (let j = 0; j < 11; j++) {
    const a = -1.68 + 0.36 * j
    const g = set(h, 145 * Math.sin(a), 12 + Math.sin(a * 4.5) * 5, 139 * Math.cos(a), a * 0.23, a)
    if (j === 2 || j === 7) star(g, j === 2 ? 18 : 11, gilt, honey, 5)
    else stud(g, 0, 0, -0.56, gilt, 3.4)
  }
  const jewel = set(head, -142, 39, 10, -0.111)
  jewel.name = 'dropL'
  pendant(jewel, 58, honey)
  star(set(jewel, 0, -60, 5), 17, gilt, pearl)
  const bands = [0x42317b, 0x2d59bc, 0x23cec8, 0x7ff9da, 0x7d48ce]
  winterWrap(body, 0x253970, bands, 2)
  for (const s of sides) {
    const lock = brush(head, s, 3.25)
    for (let i = 0; i < 2; i++) {
      const strand = lock(white, [
        [67, 26, 49, 7],
        [89, 9 - i * 17, 61, 11],
        [110, 2 - i * 23, 47, 11],
        [127, -3 - i * 22, 30, 9],
        [154, 12 - i * 25, 6, 4],
        [167, 39 - i * 41, 7],
      ])
      strand.material.color.set(i ? 0x67ede1 : 0x20b0c3)
      strand.userData.finish = 'velvet'
    }
    const x = brush(head, s, 3.28)
    x(violet, [
      [85, 16, 14, 11],
      [99, 2, 31, 16],
      [121, -21, 33, 12],
      [138, -23, 9, 8],
      [163, 3, 11],
    ])
    fleece(fore(s), 26, -34, 9)
    const b = boot(s)
    sock(b, s, 0x493d94, 1)
  }
  for (let j = 0; j < 15; j++) {
    const a = (tau * j) / 15
    const p = set(body, 93 * Math.sin(a), 279, 80 * Math.cos(a), a, a)
    if (!j)
      cord(
        p,
        gilt,
        [
          [0, 0, -2],
          [0, 6, -7],
          [0, 12, -11],
        ],
        2,
        'gold',
        5,
      )
    bead(p, gilt, 0, 0, -5, 2.2, 2.2, 6.9, 'gold')
    star(p, 5 + (j % 2) * 2, j % 3 ? pearl : gilt, white, 4)
  }
}
export const snowDetails = {
  16: pinkBear,
  17: guide,
  18: frequency,
  19: climb,
  20: pup,
  21: vane,
  22: shield,
  23: aurora,
}
