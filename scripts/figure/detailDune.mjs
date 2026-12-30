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
  ink,
  deep,
  steel,
  leather,
  cocoa,
  slab,
  stud,
  lapel,
  chain,
  stripe,
  buckle,
  doubleBow,
  wisp,
  epaulet,
  sock,
  fleece,
  whiskers,
} from './finery.mjs'
import { pendant, fringe } from './dynasty.mjs'
import { canisters } from './detailCoast.mjs'
import { weave } from './cutsLength.mjs'
import { bonnet, welt, brim, dome } from './millinery.mjs'
import { sidePlait, winterWrap } from './detailSnow.mjs'
import { knot } from './cutsFestival.mjs'
import { regalia } from './brocade.mjs'
import { cog } from './detailForge.mjs'
import { gardenia } from './detailMeadow.mjs'
import { cloth, v, seam, steps } from './outfitTailor.mjs'

function wrapEnd(g, s, color, edge, length, velvet) {
  // A hem that goes around the back of the neck. All the embroidery is
  // evaluated on the same rippled surface as the fabric, including in profile.
  const surface = (u, t, h = 0) => {
    const x = (u - 0.5) * 80
    const center = 7 + Math.sin(t * 8 - 1.91) * 16 - 19 * t
    const width = 0.891 + Math.sin(t * 3.24) * 0.145
    const y = 76 - length * t + 6 * Math.sin(8 * u + 1) + 11 * t * t * Math.cos(3.31 * u)
    const z =
      15 * Math.cos(10 * u + 0.515 * t) + 14 * Math.sin(12 * t + u) + 19 * Math.sin(t * 5.16) - t * 41 + h
    return v((s * (x * width + center)) / 300, y / 300, z / 300)
  }
  const front = (u, t) => surface(u, t)
  cloth(g, color, 31, 39, front, { flip: s === 1 }, 'velvet')
  cloth(g, color, 31, 39, (u, t) => surface(u, t, -4), { flip: s === -1 }, 'velvet')
  for (const u of [0, 1])
    seam(
      g,
      edge,
      steps(33, (t) => surface(u, t, 0)),
      0.00923,
      41,
      velvet ? 'gold' : 'cloth',
    )
  for (let j = 0; j < 4; j++) {
    const t = 0.66 + j * 0.093
    for (const d of [0, 1])
      seam(
        g,
        edge,
        steps(29, (u) => surface(u, t + 0.027 * Math.cos(6.25 * u), d ? 2 : -6)),
        0.0087,
        31,
        velvet ? 'gold' : 'cloth',
      )
  }
  for (let j = 0; j < 3; j++) {
    const p = surface(0.24 + 0.25 * j, 0.87, 4).multiplyScalar(300)
    diamond(set(g, p.x, p.y, p.z, 0.119), velvet ? turquoise : royal, 6)
  }
  return surface
}

const sand = 0xffe1a3,
  clay = 0xae4b34,
  berry = 0xdd3564,
  sea = 0x1a7273,
  turquoise = 0x29c8c3,
  royal = 0x274595
export function diamond(g, c, r = 12) {
  const f = set(g)
  f.scale.setScalar(r / 12)
  seal(
    f,
    gilt,
    [
      [0, 16],
      [11, 0],
      [0, -16],
      [-11, 0],
    ],
    4,
    'gold',
    1,
  )
  seal(
    set(f, 0, 0, 4),
    c,
    [
      [0, 12],
      [8, 0],
      [0, -12],
      [-8, 0],
    ],
    3,
    'glass',
    0.9,
  )
  stud(f, -2, 3, 8, white, 1.94)
}
function embroidered(g, base, pattern, accent, r = 72, d = 61) {
  const wrap = set(g, 0, 452, 8, 0.089, 0, 0.04)
  lathe(
    wrap,
    base,
    [
      [-26, r - 19, d - 16],
      [-23, r, d - 1],
      [-16, r + 3, d + 1],
      [13, r + 2, d + 2],
      [22, r - 3, d],
      [26, r - 15, d - 11],
    ],
    'velvet',
    40,
  )
  for (const y of [-17, 17]) {
    const path = Array.from({ length: 36 }, (_, i) => [
      (r + 2) * Math.sin((i * tau) / 36),
      y,
      (d + 1) * Math.cos((i * tau) / 36),
    ])
    cord(wrap, accent, path, 2.19, 'velvet', 38, 6, true)
  }
  for (let i = 0; i < 15; i++) {
    const a = (tau * i) / 15
    const pt = (u, v) => [(r + 3.72) * Math.sin(a + 0.196 * u), v, (d + 2.4) * Math.cos(a + 0.196 * u)]
    cord(wrap, pattern, [pt(-1, -11), pt(0, 10), pt(1, -11)], 2.84, 'velvet', 6)
    const p = pt(0, -7)
    stud(wrap, ...p, accent, 3, 'pearl')
  }
}
function prickly({ head, body, boot, fore }) {
  const hat = bonnet(head, 0.132)
  gardenia(set(hat, -57, 67, 104, 0.193, -0.46, -0.318), berry, 29, 0xffce6b)
  const face = set(hat, 7, 42, 122, -0.012, 0, -0.416)
  for (const s of sides) {
    bead(face, 0xff99a4, 48 * s, -8, 1, 11, 6.25, 3.21, 'velvet')
    stud(face, 30 * s, 0, -0.6, 0x352132, 6.21, 'glass')
    stud(face, 30 * s - 2, 2, 4, white, 1.44)
    wisp(head, s, 2)
    const arm = set(fore(s))
    fleece(arm, 28, -38, 9.22)
    sock(boot(s), s, 0xad4b2f)
    const paint = set(body, s * 90, 301, 41, 0.08 * s, 1.084 * s)
    for (let i = -1; i <= 1; i++) {
      const tuft = set(paint, i * 19, 0, 0, -0.199 * s)
      bead(tuft, gilt, 0, -8, 4, 5.5, 13, 6, 'gold')
      ring(tuft, leather, 0, 5, 0, 5.94, 1.45, 'leather', 10)
    }
  }
  cord(
    face,
    cocoa,
    [
      [-9, -4, 2],
      [-5, -8, 3],
      [0, -6, 3],
      [4, -8, 3],
      [10, -4, 2],
    ],
    1.75,
    'velvet',
    11,
  )
  const bloom = set(head, -85, 35, 84, 0.217, -0.547)
  gardenia(bloom, white, 18)
  const path = (t, u, v) => [
    -43 - 74 * t - 12 * Math.sin(3.1 * t) + u,
    68 - 92 * t + 0.489 * u,
    82 - 67 * t + 21 * Math.sin(t * 4) + v,
  ]
  weave(head, path, [0, 0, 1], 11.77, 1.927)
  const scarf = set(body, 0, 20, 0)
  winterWrap(scarf, berry, white, 1)
  const spade = set(body, -89, 300, 49, -0.208, -0.81)
  cord(
    spade,
    leather,
    [
      [1, 32, 0],
      [0, -46, 0],
    ],
    4.71,
    'leather',
    9,
  )
  ring(spade, steel, 0, 33, 0, 11, 2.93, 'pearl')
  seal(
    set(spade, 0, -44, 3),
    steel,
    [
      [0, -17],
      [-13, -4],
      [-13, 9],
      [13, 9],
      [13, -4],
    ],
    3,
    'pearl',
    1.4,
  )
}
function oasis({ head, body, boot, fore }) {
  // Wrapped headcloth. The two crossing folds lift above one temple, then
  // fall behind both ears; the tassels hang clear of the cheek.
  const cap = bonnet(head, 0.115, -0.229)
  dome(cap, cream)
  for (let i = 0; i < 4; i++) {
    const pts = Array.from({ length: 48 }, (_, j) => {
      const a = (tau * j) / 48,
        y = 5 + 20 * i + 15 * Math.cos(2 * a + i * 0.334)
      const r = 133 - 5 * i
      return [r * Math.sin(a), y, r * Math.cos(a)]
    })
    cord(cap, i === 2 ? royal : cream, pts, 16.5, 'velvet', 49, 10, true)
    cord(
      cap,
      royal,
      pts.map(([x, y, z]) => [1.112 * x, y + 3, 1.112 * z]),
      2.16,
      'velvet',
      53,
      6,
      true,
    )
  }
  for (let j = -7; j <= 7; j++) {
    const a = j * 0.235
    const band = set(
      cap,
      150 * Math.sin(a),
      25 + 15 * Math.cos(2 * a + 0.334),
      150 * Math.cos(a),
      0,
      a,
      -0.084,
    )
    slab(band, royal, 0, 0, 0, 35, 26, 4, 1, 'cloth')
    const rhombus = set(band, 0, 0, 3)
    seal(
      rhombus,
      sand,
      [
        [0, -10],
        [-14, 0],
        [0, 10],
        [14, 0],
      ],
      1,
      'velvet',
    )
    stud(band, 0, 0, 5, royal, 4.16, 'enamel')
  }
  const pin = set(cap, -113, 36, 106, 0.145, -0.83)
  lapel(pin, royal, sand, 6)
  pendant(pin, 48, lemon)
  fringe(set(pin, 0, -67, 0), gilt, 49)
  for (const s of sides) {
    const hang = set(head, 111 * s, 18, -34, -0.206 * s, 0.81 * s)
    hang.name = 'braid' + (s < 0 ? 'L' : 'R')
    const cloth = wrapEnd(hang, s, cream, royal, 265, false)
    for (let j = 0; j < 3; j++) {
      const p = cloth(0.11 + 0.375 * j, 0.984).multiplyScalar(300)
      fringe(set(hang, p.x, p.y, p.z, -0.15 * s), gilt, 38)
    }
    const face = brush(head, s)
    face(deep, [
      [73, 28, 34, 9],
      [87, 14, 56, 12],
      [106, -7, 45, 14],
      [128, -7, 33, 8],
      [148, 14, 15],
    ])
    const hair = brush(head, s)
    hair(ink, [
      [1, -30, 79, 2],
      [12, -28, 84, 6],
      [21, -28, 82, 5],
      [26, -36, 77],
    ])
    hair(deep, [
      [5, -30, 83, 1],
      [11, -26, 88, 3],
      [17, -28, 87, 2],
      [24, -33, 82],
    ])
    for (let i = 0; i < 8; i++) {
      const a = 0.187 * i,
        x = 73 * Math.sin(a),
        z = 64 * Math.cos(a) + 5
      hair(ink, [
        [x, -54 + 18 * (i / 7) ** 2, z - 3, 2],
        [x, -64 + 18 * (i / 7) ** 2, z + 5, 8.3],
        [x - 5, -76 + 17 * (i / 7) ** 2, z + 3, 5],
        [x - 11, -82 + 16 * (i / 7) ** 2, z - 8],
      ])
      bead(
        head,
        'beard',
        s * x,
        -68 + 19 * Math.pow(i / 7, 2),
        z,
        11,
        13 + 3 * Math.cos(i * 3),
        10,
        'velvet',
        -0.77 * a * s,
      )
    }
    const sh = fore(s)
    stripe(sh, -20, 30, white, 5.36)
    stripe(sh, -29, 31, royal, 3.59)
    sock(boot(s), s, 0x713931, 1)
  }
  embroidered(body, cream, royal, gilt, 81, 71)
  diamond(set(body, 0, 317, 80), turquoise, 16)
  const roll = set(body, -84, 383, -86)
  bead(roll, 0xb9885d, 0, 0, 0, 35, 31, 39, 'leather')
  for (let j = 0; j < 3; j++) ring(roll, leather, 0, 0, 31, 10 + j * 9, 2.6, 'leather', 17)
}
const cream = 0xfff2d8,
  lemon = 0xffcd5a
function sheriff({ head, body, shoulder, boot, knee }) {
  const cap = bonnet(head, 0.062, -0.137)
  const pin = set(cap, -71, 24, 130, 0.22, -0.63)
  star(pin, 27, gilt, lemon, 5)
  for (let j = 0; j < 5; j++) {
    const p = set(pin, 0, 0, 3, (j * tau) / 5)
    stud(p, 0, 25, 0, gilt, 3.3)
  }
  buckle(set(cap, 36, 14, 128, 0.018, 0.26), 27, 21)
  const plait = sidePlait(head, -1, false)
  stripe(set(plait, 0, 8, -23), -4, 22, gilt, 4.51, 0, 'gold')
  for (const s of sides) {
    wisp(head, s, 1, 9)
    const jewel = set(head, s * 89, -38, 54)
    jewel.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(jewel, 0, 0, 0, gilt, 5.12)
    fringe(set(jewel, 0, -9, 0), lemon, 32)
    const ep = shoulder(s)
    epaulet(ep, s, 0x763637, sand)
    const g = set(body, 74 * s, 281, 38, 0.14 * s, 0.86 * s)
    slab(g, leather, 0, 0, 0, 56, 66, 27, 5)
    star(set(g, 0, 3, 15), 18, gilt, lemon)
    for (let j = -2; j <= 2; j++)
      cord(
        g,
        sand,
        [
          [j * 9, -29, 6],
          [j * 11, -61, 7],
        ],
        2.41,
        'velvet',
        7,
      )
    stripe(knee(s), -17, 29, leather, 5.68)
    sock(boot(s), s, leather)
  }
  embroidered(body, 0xdd9546, cream, clay, 82, 71)
}
function fossils({ head, body, fore, boot, shoulder }) {
  const helmet = bonnet(head, 0.114, -0.237)
  dome(helmet, sand)
  brim(helmet, 0xefcb87, 167, 4.51, cocoa)
  welt(helmet, leather, 12, 137, 133, 10, 'leather')
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    const nodes = [
      [9, 135],
      [38, 132],
      [63, 116],
      [87, 80],
      [99, 19],
    ].map(([y, r]) => [r * Math.sin(a), y, (r - 5) * Math.cos(a)])
    cord(helmet, 0xcb9462, nodes, 1.67, 'leather', 15)
  }
  buckle(set(helmet, -108, 12, 94, 0, -0.822), 24, 24)
  for (const s of sides) {
    const h = brush(head, s)
    h(silk, [
      [73, 26, 34, 7],
      [109, 25, 34, 18],
      [124, 21, 11, 16],
      [140, 31, 6, 10],
      [151, 49, -4],
    ])
    stripe(shoulder(s), -22, 29, 0x80614b, 4.66)
    stripe(fore(s), -29, 30, 0x9d754f, 2.48)
    sock(boot(s), s, leather)
    fleece(boot(s), 30, 26, 7)
  }
  const map = set(body, -97, 371, -49, 0.31, -0.61)
  for (const s of sides) {
    const scroll = set(map, s * 16, 0, 0, -0.166 * s)
    lathe(
      scroll,
      cream,
      [
        [-71, 13],
        [-66, 15],
        [61, 15],
        [64, 14],
        [64, 5],
        [56, 5],
      ],
      'cloth',
      14,
    )
    stripe(scroll, -13, 15, leather, 5.3)
  }
  const spy = set(body, -88, 314, 63, -0.34, -0.74)
  ring(spy, gilt, 0, 0, 0, 23, 4.4, 'gold')
  bead(spy, 0xb7def1, 0, 0, 0, 21, 21, 7, 'glass')
  cord(
    spy,
    leather,
    [
      [0, -22, 0],
      [0, -60, 0],
    ],
    6.46,
    'leather',
    5,
  )
  stud(spy, -8, 8, 7, white, 5)
}

function prism({ head, body, boot, fore }) {
  const side = sidePlait(head, -1, false)
  doubleBow(side, sea, gilt, 0.536)
  knot(head, -27, 95, -90, 0.655)
  const jewel = set(head, -97, 73, 69, 0.043, -0.61)
  diamond(jewel, turquoise, 22)
  pendant(set(jewel, -12, -6, 0, 0.081), 41, turquoise)
  fringe(set(jewel, -8, -64, 0), gilt, 39)
  chain(
    head,
    [
      [-115, 81, 38],
      [-76, 117, 37],
      [-31, 140, 18],
      [4, 132, 39],
      [28, 121, 57],
    ],
    sand,
    2.08,
  )
  for (const s of sides) {
    wisp(head, s, 1, 12)
    cord(
      head,
      gilt,
      [
        [69 * s, -29, 44],
        [79 * s, -32, 58],
        [84 * s, -36, 61],
      ],
      2,
      'gold',
      7,
    )
    bead(head, gilt, 84 * s, -36, 61, 3.6)
    const drop = set(head, s * 84, -36, 61)
    drop.name = 'drop' + (s < 0 ? 'L' : 'R')
    pendant(drop, 36, turquoise)
    sock(boot(s), s, 0x733826)
    stripe(fore(s), -27, 33, cream, 7.85)
  }
  embroidered(body, sea, sand, cream, 78, 70)
  canisters(body, -1, 0xf96796)
  canisters(body, 1, 0x72e1b4)
}
function radio({ head, body, boot, fore }) {
  whiskers(head, 0)
  const braid = sidePlait(head, -1, false)
  ring(braid, gilt, 0, -6, 0, 12, 4.51, 'gold')
  stud(braid, 0, -6, 1, turquoise, 10, 'glass')
  embroidered(body, clay, cream, gilt, 83, 72)
  const hat = set(head, -88, 73, 65, 0.233, -0.716, -0.12)
  slab(hat, leather, 0, 0, 0, 39, 25, 16)
  buckle(set(hat, 0, 1, 9), 18, 24)
  for (const s of sides) {
    const curls = brush(head, s, 3.1)
    curls(silk, [
      [16, 102, 24, 14],
      [67, 118, 10, 21],
      [113, 103, 26, 17],
      [139, 114, 31, 9],
      [143, 133, 17],
    ])
    curls(violet, [
      [57, 83, -11, 10],
      [84, 82, 21, 16],
      [109, 59, 47, 19],
      [133, 72, 36, 7],
      [151, 91, 21],
    ])
    stripe(fore(s), -22, 31, cream, 6.22)
    sock(boot(s), s, 0x864c2e)
    fleece(boot(s), 29, 24, 7.07)
  }
  const f = set(body, -91, 312, 69, 0.021, -0.767)
  const sun = set(head, -51, -37, 71, -0.173, -0.47)
  for (let i = 0; i < 9; i++) {
    const ray = set(sun, 0, 0, 0, (tau * i) / 9)
    cord(
      ray,
      cocoa,
      [
        [0, 7, 1],
        [0, 11 + (i % 2) * 2, 1],
      ],
      1.18,
      'leather',
      4,
      5,
    )
  }
  ring(sun, leather, 0, 0, 0, 4.49, 1.34, 'leather', 14)
  slab(f, leather, 0, 0, 0, 71, 57, 26, 5)
  cog(set(f, 1, 0, 14), 18)
  for (const s of sides) {
    const bit = set(f, 12 * s, 26, -1, -s * 0.233)
    cord(
      bit,
      steel,
      [
        [0, 0, 0],
        [0, 23, 0],
      ],
      4.17,
      'pearl',
      7,
    )
    ring(bit, steel, 0, 28, 0, 9, 3.56, 'pearl', 8)
  }
  const spool = set(body, -91, 393, -56, 0.07)
  bead(spool, clay, 0, 0, 0, 35, 38, 37, 'leather')
  for (const r of [8, 17, 25]) ring(spool, leather, 0, 0, 30, r, 2.86, 'leather', 17)
}
function wish({ head, body, shoulder, boot, fore }) {
  regalia(body, 54)
  const sash = set(head, -93, 36, 2, 0.084, -0.303)
  const outline = [
    [-34, 57],
    [27, 35],
    [-11, -77],
    [14, -146],
    [-32, -241],
    [-12, -275],
    [-58, -314],
    [-73, -248],
    [-32, -142],
    [-46, -82],
  ]
  seal(sash, 0xcd2347, outline, 10, 'velvet', 4.7)
  for (const u of [0, 1]) {
    const a = u ? outline.slice(1, 7) : [outline[0], ...outline.slice(6).reverse()]
    cord(
      sash,
      gilt,
      a.map(([x, y]) => [x, y, 13]),
      1.74,
      'gold',
      28,
    )
  }
  for (let i = 0; i < 8; i++) {
    diamond(set(sash, -28 + 12 * Math.sin(i * 2), -i * 31, 13), berry, 6.6)
  }
  for (const s of sides) {
    const a = set(head, 74 * s, 66, 85, -s * 0.122, 0.31 * s)
    chain(a, [
      [-49 * s, 11, 12],
      [-23 * s, -9, 9],
      [3 * s, -1, 6],
      [23 * s, 11, -5],
    ])
    const c = set(head, 104 * s, 37, 68)
    pendant(c, 50, lemon)
    fringe(set(c, 0, -67, 0), gilt, 30)
    const sleeve = set(shoulder(s), s * 15, 4, 12, -s * 0.286, 0.193 * s)
    chain(
      sleeve,
      [
        [-26, 0, 3],
        [-9, -10, 19],
        [18, -9, 23],
        [26, 6, 0],
      ],
      gilt,
      1.882,
    )
    for (const y of [-25, -33, -41]) stripe(fore(s), y, 31, gilt, 2.19, 0, 'gold')
    sock(boot(s), s, 0xc13751, 3)
  }
  const brooch = set(head, 5, 58, 91, -0.076, 0, -0.19)
  diamond(brooch, berry, 21)
  pendant(set(brooch, 0, -17, 0), 15, berry)
  chain(
    body,
    [
      [-87, 331, 45],
      [-53, 299, 95],
      [0, 282, 109],
      [57, 298, 97],
      [88, 324, 45],
    ],
    gilt,
    1.83,
    31,
  )
  for (let i = -4; i <= 4; i++) {
    const a = i * 0.26
    const disc = set(body, 101 * Math.sin(a), 275 + 26 * a * a, 109 * Math.cos(a), -0.223 * a, a)
    ring(disc, gilt, 0, 0, 0, 7.91, 1.94, 'gold', 14)
    stud(disc, 0, 0, 0, i % 2 ? lemon : gilt, 6.26)
  }
}
function keeper({ head, body, boot, shoulder, fore }) {
  const teal = 0x155766,
    deepSea = 0x142c44,
    gold = 0xffbd3f
  const hood = bonnet(head, 0.213, -0.234)
  dome(hood, teal)
  lathe(
    hood,
    deepSea,
    [
      [-15, 119, 111],
      [-12, 136, 130],
      [2, 143, 132],
      [21, 141, 130],
      [26, 136, 124],
    ],
    'velvet',
    41,
  )
  welt(hood, gold, -8, 139, 131, 3.35, 'gold')
  welt(hood, gold, 23, 139, 129, 2.83, 'gold')
  for (let j = 0; j < 19; j++) {
    const a = (j * tau) / 19
    const p = set(hood, 142 * Math.sin(a), 8, 133 * Math.cos(a), 0, a)
    cord(
      p,
      gold,
      [
        [-21, 12, -1],
        [-7, -11, 1],
        [10, 12, 0],
      ],
      2.93,
      'gold',
      5,
    )
    stud(p, 12, -3, 0, gilt, 4.36)
  }
  for (const s of sides) {
    const ear = set(hood, 90 * s, 40, 39, -0.206 * s, s * 0.344, -0.168)
    const shape = [
      [-34, -21],
      [s * 14, 82],
      [37, -24],
      [18, -34],
      [-13, -31],
    ]
    seal(ear, deepSea, shape, 17, 'velvet', 6)
    seal(
      set(ear, 0, 1, 19),
      gold,
      shape.map(([x, y]) => [x * 0.793, y * 0.814]),
      6,
      'gold',
      2.5,
    )
    for (let j = 0; j < 3; j++)
      cord(
        ear,
        0xaa6023,
        [
          [-15 + j * 6, -13 + j * 19, 26],
          [5, 3 + j * 12, 27],
          [20 - j * 3, -9 + j * 17, 26],
        ],
        1.53,
        'velvet',
        8,
      )
    const train = set(head, s * 106, -17, -29, 0.074 * s, 0.798 * s)
    train.name = 'braid' + (s < 0 ? 'L' : 'R')
    wrapEnd(train, s, teal, gold, 354, true)
    const band = set(shoulder(s), 18 * s, -6, 21, -s * 0.059, s * 0.89)
    slab(band, deepSea, 0, 0, 0, 46, 32, 14, 7)
    diamond(set(band, 0, 0, 9), turquoise, 11)
    stripe(fore(s), -14, 32, teal, 6.4)
    stripe(fore(s), -21, 33, gilt, 1.92, 0, 'gold')
    sock(boot(s), s, teal)
    wisp(head, s, 1)
  }
  const anchor = set(hood, -94, 13, 105, 0.035, -0.704)
  diamond(anchor, turquoise, 24)
  const drop = set(head, -103, 74, 86)
  drop.name = 'dropL'
  cord(
    drop,
    gilt,
    [
      [0, 0, 0],
      [0, -102, 0],
    ],
    3.03,
    'gold',
    5,
  )
  ring(drop, gilt, 0, -16, 0, 11, 3.25)
  cord(
    drop,
    gilt,
    [
      [-24, -43, 0],
      [23, -43, 0],
    ],
    3.42,
    'gold',
    6,
  )
  for (const s of [-1, 0, 1])
    diamond(set(drop, s * 20, -76 + Math.abs(s) * 14, 0, 0.099 * s), turquoise, 10.24)
  embroidered(body, teal, sand, gilt)
  diamond(set(body, 0, 320, 83), turquoise, 19)
}
export const duneDetails = {
  48: prickly,
  49: oasis,
  50: sheriff,
  51: fossils,
  52: prism,
  53: radio,
  54: wish,
  55: keeper,
}
