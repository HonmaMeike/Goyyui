import {
  set,
  bead,
  cord,
  ring,
  gilt,
  white,
  lathe,
  petals,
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
  slate,
  leather,
  cocoa,
  cobalt,
  slab,
  stud,
  rosette,
  chain,
  stripe,
  buckle,
  doubleBow,
  wisp,
  sock,
  hoodie,
  fleece,
} from './finery.mjs'
import { pendant, fringe } from './dynasty.mjs'

import { bonnet } from './millinery.mjs'
import { sidePlait, winterWrap } from './detailSnow.mjs'

import { optics } from './opticians.mjs'
import { regalia } from './brocade.mjs'
const lemon = 0xffc638,
  weed = 0x6a8e38,
  sage = 0x305439,
  pine = 0x295442,
  jade = 0x9fb74b,
  scarlet = 0xcb1a30,
  berry = 0x822738,
  plum = 0x884abc,
  lilac = 0xf0c7ff,
  sky = 0x397bcc
export function leaf(g, shade = weed, len = 22) {
  const petal = set(g)
  petal.scale.setScalar(len / 22)
  bead(petal, shade, 0, 10, 0, 7.87, 14, 4.11, 'velvet', 0, 0.164, 0.036, 11)
  cord(
    petal,
    honey,
    [
      [0, 0, 2],
      [0, 8, 4],
      [0, 21, 3],
    ],
    0.73,
    'pearl',
    6,
    4,
  )
}
export function gardenia(g, c = white, r = 14, hub = lemon) {
  for (let i = 0; i < 3; i++) {
    const b = set(g, 0, 0, -3, i * 2.097 + 0.41)
    leaf(b, i ? weed : jade, r * 1.56)
  }
  rosette(g, c, r, hub, 6)
}
function trimHem(body, c, hub, stems = false) {
  for (let i = 0; i < 9; i++) {
    const a = (i - 4) * 0.33
    const p = set(body, 105 * Math.sin(a), 249 + 1.3 * Math.sin(6 * a), 93 * Math.cos(a), a * 0.08, a)
    if (i % 2) {
      if (stems) for (const s of sides) leaf(set(p, 0, -7, 0, s * 0.81), c, 17)
      else petals(p, c, 10.46, hub, 'velvet')
    } else stud(p, 0, 0, 0, hub, 2.87, 'pearl')
  }
}
function pocket(g, c = leather, flap = 0x935836) {
  slab(g, c, 0, -4, 0, 57, 54, 22, 5)
  slab(g, flap, 0, 7, 13, 60, 30, 9, 5.25)
  for (const s of sides) {
    for (let j = 0; j < 4; j++) stud(g, 23 * s, -2 + 6 * j, 18, honey, 1.08, 'pearl')
  }
  buckle(set(g, 0, 4, 19), 18, 14)
}
export function flowerBraid(head, shade = pearl, accent = lemon) {
  const base = sidePlait(head, -1, false)
  doubleBow(base, accent, white, 0.65)
  gardenia(set(base, 2, 0, 12), shade, 17, accent)
  const parent = base.parent
  for (const t of [0.31, 0.54, 0.742]) {
    const g = set(
      parent,
      -(92 * t + 13 * Math.sin(t * 3.55)),
      -293 * t,
      -11 * t + 31 * Math.sin(t * 4) + 24,
      0.17,
      -0.27,
    )
    gardenia(g, t === 0.54 ? accent : shade, 16.5, t === 0.54 ? pearl : lemon)
  }
}
function garden({ body, head, boot, shoulder }) {
  flowerBraid(head, white, lemon)
  const hat = bonnet(head, 0.14, -0.154)
  for (let i = 0; i < 5; i++) {
    const a = -1.219 + i * 0.229
    gardenia(
      set(hat, 138 * Math.sin(a), 26 + 5 * Math.cos(6 * a), 133 * Math.cos(a), a * 0.2, a, -0.14),
      i % 2 ? lemon : pearl,
      i % 2 ? 19.54 : 25,
      i % 2 ? 0xd28a25 : lemon,
    )
  }
  // Scalloped lace is sewn to the undulating outer edge of the brim.
  for (let j = 0; j < 37; j++) {
    const a = (tau * j) / 37
    const y = 8.4 * (Math.sin(2 * a + 0.5) + 0.54 * Math.cos(3 * a))
    const p = set(hat, 174 * Math.sin(a), y - 6, 169 * Math.cos(a), 0, a)
    ring(p, pearl, 0, 0, 0, 10.33, 2.26, 'cloth', 12)
  }
  for (const s of sides) {
    wisp(head, s, 1, 8)
    const p = set(shoulder(s), 19 * s, -15, 21, 0, s * 0.73)
    for (let k = -1; k <= 1; k++) {
      const bud = set(p, 12 * k, (k % 2) * 8, 0, 0, k * 0.33)
      petals(bud, lemon, 8, gilt, 'velvet')
    }
    sock(boot(s), s, weed, 2)
    const f = set(body, 85 * s, 311, 55, 0.056 * s, s * 0.785)
    pocket(f)
    leaf(set(f, 8 * s, 12, 3, -s * 0.35), jade, 29)
    leaf(set(f, 6 * s, 11, 2, s * 0.661), weed, 19)
  }
  trimHem(body, weed, honey, true)
}
function leafJournal({ body, head, fore, boot }) {
  const hat = bonnet(head, 0.14, -0.154)
  const band = set(head, 12, 23, 48, 0.083)
  optics(band, 'goggles')
  band.traverse((o) => {
    if (o.userData.slot === 'optic') {
      delete o.userData.slot
      o.material.color.set(0x3177b5)
    }
  })
  const latch = set(hat, -111, 18, 96, -0.09, -0.911)
  slab(latch, cocoa, 0, 0, -7, 23, 29, 14, 4)
  buckle(latch, 24, 24)
  winterWrap(body, pine, 0xcdae56, 1)
  const hook = set(body, -92, 294, 54, 0.042, -0.883)
  pocket(hook)
  const rim = set(hook, 2, -15, 29, -0.27)
  ring(rim, gilt, 0, 0, 0, 22, 4.43, 'gold', 23)
  bead(rim, white, 0, 0, -0.6, 21, 21, 6, 'pearl')
  for (let j = 0; j < 8; j++) {
    const d = set(rim, 0, 0, 5, (j * tau) / 8)
    cord(
      d,
      cocoa,
      [
        [0, 14, 0],
        [0, 19, 0],
      ],
      1.35,
      'leather',
      4,
    )
  }
  star(set(rim, 0, 0, 7, 0.6), 14, gilt, sage, 4)
  for (const s of sides) {
    const h = brush(head, s, 2.93)
    h(light, [
      [78, 40, 11, 10],
      [94, 12, 44, 17],
      [121, 6, 41, 17],
      [141, 19, 26, 9],
      [156, 43, 17],
    ])
    h(violet, [
      [77, 20, -21, 9],
      [102, -11, 3, 14],
      [126, -36, 24, 11],
      [141, -26, 13, 7],
      [147, -11, -2],
    ])
    stripe(fore(s), -14, 31, white, 6.68)
    stripe(fore(s), -27, 30, 0xffcd88, 7.48)
    fleece(boot(s), 30, 25, 8)
    sock(boot(s), s, cocoa)
  }
}
function lady({ body, head, boot, fore }) {
  const red = 0xd52232
  const cloak = set(body, 0, 266, 0)
  lathe(
    cloak,
    scarlet,
    [
      [-28, 91, 77],
      [-23, 102, 88],
      [-11, 101, 86],
      [16, 91, 79],
      [42, 82, 70],
    ],
    'velvet',
    35,
    (p, a) => {
      p.y += 0.009 * Math.cos(a * 10)
      return p
    },
  )
  for (let j = 0; j < 33; j++) {
    const a = (j * tau) / 33
    bead(
      cloak,
      white,
      96 * Math.sin(a),
      -29 + 2 * Math.cos(a * 10),
      84 * Math.cos(a),
      11,
      9,
      9,
      'velvet',
      0,
      a,
    )
  }

  const h = bonnet(head, 0.132)
  gardenia(set(h, -87, 11, 117, 0.42, -0.53), white, 26)
  for (const s of sides) {
    wisp(head, s, 2, 7)
    const l = brush(head, s, 3.32)
    l(silk, [
      [63, 24, 52, 8],
      [89, 7, 62, 12],
      [101, -22, 57, 14],
      [121, -39, 28, 12],
      [139, -33, 29, 9],
      [142, -12, 34],
    ])
    const shell = set(body, s * 74, 365, -44, 0.33 * s)
    bead(shell, red, 0, 0, 0, 59, 114, 62, 'velvet', 0, 0, -0.21, 22)
    for (const [x, y, z] of [
      [37, 30, 21],
      [46, 0, 12],
      [34, -53, 13],
      [48, -22, 24],
      [4, 6, -57],
      [15, 55, -52],
      [11, -67, -46],
    ]) {
      bead(shell, 0x3b2232, x * s, y, z, 17.8, 18.2, 15, 'velvet', 0.37, 0.271 * s, 0, 12)
    }
    const b = boot(s)
    sock(b, s, red, 2)
    fleece(fore(s), 28, -28, 7.9)
  }
  hoodie(body, scarlet)
  const m = set(body, -85, 344, 56, 0, -0.65)
  for (let j = -1; j <= 1; j++) {
    const t = set(m, 17 * j, (j % 2) * 12, 2, -j * 0.33)
    lathe(
      t,
      white,
      [
        [-18, 4],
        [4, 6],
        [11, 4],
      ],
      'cloth',
      12,
    )
    bead(t, red, 0, 8, 1, 11, 8, 11, 'velvet')
    for (const a of sides) stud(t, 4 * a, 11, 10, white, 2.17)
  }
  pocket(set(body, -91, 310, 56, 0, -0.65), berry, chocolate)
  doubleBow(set(body, 0, 417, 67), 0xb0152b, 0x3c2036, 0.757)
  trimHem(body, red, white)
}
const chocolate = 0x7f4133

function ranger({ body, head, boot, shoulder }) {
  winterWrap(body, 0x455a32, 0x93bd3d, 1)
  const f = set(body, -104, 367, -54, 0.16)
  for (const k of sides) {
    const axis = set(f, k * 13, -26, 0)
    stripe(axis, 31, 12, gilt, 4)
    lathe(
      axis,
      navy,
      [
        [-26, 12],
        [27, 13],
        [39, 9],
        [45, 9],
      ],
      'leather',
      16,
    )
  }
  const forest = (g) => {
    const path = [
      [-2, -13],
      [-2, -7],
      [-11, -7],
      [-4, 0],
      [-9, 0],
      [-4, 7],
      [-6, 7],
      [0, 15],
      [6, 7],
      [4, 7],
      [9, 0],
      [4, 0],
      [11, -7],
      [2, -7],
      [2, -13],
    ]
    ring(g, gilt, 0, 0, 0, 17, 3, 'gold')
    bead(g, weed, 0, 0, 0, 17, 17, 3, 'velvet')
    seal(set(g, 0, 0, 3), honey, path, 3, 'gold')
  }
  forest(set(bonnet(head, 0.14, -0.154), 0, 21, 135))
  const bino = set(body, -96, 308, 54, 0.165, -0.968, 0.242)
  cord(
    bino,
    leather,
    [
      [-16, 36, 3],
      [0, 71, 1],
      [15, 39, 0],
    ],
    4.8,
    'leather',
    10,
  )
  slab(bino, slate, 0, 0, 0, 36, 19, 21)
  for (const s of sides) {
    const barrel = set(bino, s * 17, 0, 0)
    lathe(
      barrel,
      cobalt,
      [
        [-35, 17],
        [-28, 17],
        [-2, 13],
        [23, 12],
        [31, 14],
        [36, 13],
      ],
      'enamel',
      16,
    )
    stripe(barrel, -33, 16.6, gilt, 3.4, 0, 'gold')
    stripe(barrel, 26, 12.7, gilt, 2.6, 0, 'gold')
    bead(barrel, navy, 0, -33, 0, 16, 6, 16, 'glass')
    forest(set(shoulder(s), 21 * s, -11, 20, 0, 0.836 * s))
    fleece(boot(s), 30, 25, 7.12)
    sock(boot(s), s, 0x67462f)
    const g = set(body, s * 68, 270, 59, 0.173 * s, 0.77 * s)
    for (let i = 0; i < 3; i++) {
      const f = set(g, 14 * i, 16 * Math.sin(i * 3.77), 0, 0, i * 0.138)
      petals(f, pearl, 11, gilt, 'velvet')
    }
  }
}
const navy = 0x232441

function honeybee({ body, head, boot, fore, shoulder }) {
  flowerBraid(head, white, lemon)
  const hat = bonnet(head, 0.14, -0.154)
  const h = set(hat, -67, 42, 117, 0.11, -0.49, -0.388)
  for (const [x, y] of [
    [0, 3],
    [-27, 4],
    [-13, 27],
  ]) {
    ring(h, white, x, y, 1, 15, 3.21, 'pearl', 6)
    bead(h, 0xffb229, x, y, 1, 13.4, 13.4, 6, 'glass')
    stud(h, x - 3, y + 2, 7, white, 2.116)
  }
  for (const s of sides) {
    const a = set(hat, 46 * s, 72, 18)
    cord(
      a,
      cocoa,
      [
        [0, 0, 0],
        [7 * s, 24, 0],
        [24 * s, 39, 9],
        [36 * s, 44, 11],
      ],
      4.65,
      'velvet',
      15,
    )
    bead(a, lemon, 36 * s, 44, 10, 16, 17, 16, 'cloth')
    fleece(set(a, s * 36, 45, 9), 11, 0, 6, lemon, 11, 9)
    sock(boot(s), s, lemon, 2)
    stripe(fore(s), -32, 33, lemon, 6)
    const spot = set(shoulder(s), s * 20, -14, 24, 0, 0.741 * s)
    for (const [x, y] of [
      [-7, -3],
      [7, -3],
      [0, 9],
    ])
      ring(spot, 0xe99431, x, y, 0, 7, 1.78, 'gold', 6)
    wisp(head, s, 2, 9)
  }
  for (let i = 0; i < 6; i++) {
    const a = 1.74 + 0.446 * i
    const p = (m, y) => [m * Math.sin(a), y, m * Math.cos(a)]
    cord(hat, white, [p(166, -4), p(149, -72), p(147, -153)], 1.76, 'cloth', 12)
  }
  for (let j = 0; j < 6; j++) {
    const r = 157 - j * 2
    cord(
      hat,
      pearl,
      Array.from({ length: 21 }, (_, i) => {
        const a = 1.74 + (0.446 * 5 * i) / 20
        return [r * Math.sin(a), -23 - 26 * j, r * Math.cos(a)]
      }),
      1.44,
      'cloth',
      27,
    )
  }
  const bee = set(head, 128, -18, 76, 0.143, 0.393)
  cord(
    head,
    gilt,
    [
      [129, 85, 80],
      [133, 64, 82],
      [136, 20, 77],
      [128, 0, 77],
    ],
    1.23,
    'gold',
    16,
  )
  for (const s of sides) bead(bee, pearl, s * 11, 18, 0, 13, 19, 6, 'pearl', -0.817 * s)
  for (let i = -2; i <= 2; i++)
    bead(bee, i % 2 === 0 ? lemon : cocoa, i * 9, 0, 1, 11, 18 - i * i * 1.65, 17 - i * i, 'velvet')
  for (const x of [-18, -4]) stud(bee, x, 4, 16, navy, 2.58, 'glass')
  trimHem(body, white, lemon)
  const jar = set(body, -91, 316, 52, 0.08, -0.73)
  pocket(jar)
  ring(jar, honey, 0, -2, 22, 12, 3.91, 'gold', 6)
  stud(jar, 0, -2, 22, 0xffb90a, 10, 'glass')
}
function lab({ body, head, shoulder, fore, boot }) {
  const h = brush(head, -1)
  hoodie(body, 0x36497a)
  h(light, [
    [14, 104, 12, 11],
    [62, 141, 21, 11],
    [102, 136, 6, 10],
    [139, 111, 0, 8],
    [152, 105, -6, 3],
    [166, 111, -13],
  ])
  h(silk, [
    [11, 99, 16, 9],
    [24, 141, 8, 8],
    [13, 163, 12, 6],
    [-21, 159, 17, 5],
    [-30, 175, 12],
  ])
  for (const s of sides) {
    const g = brush(head, s)
    g(light, [
      [89, 24, 4, 13],
      [112, 57, 23, 14],
      [136, 69, 11, 12],
      [146, 89, -4, 4],
      [141, 104, -9],
    ])
    const lab = set(shoulder(s), s * 23, -12, 22, 0.09 * s, 0.741 * s)
    ring(lab, sky, 0, 0, 0, 16, 2.31, 'enamel')
    bead(lab, white, 0, 0, -1, 16, 16, 4, 'pearl')
    for (const d of sides) leaf(set(lab, 0, -8, 4, d * 0.551), weed, 13)
    stripe(fore(s), -33, 33, 0xa6bcff, 5.3)
    sock(boot(s), s, cobalt)
    const bed = set(body, s * 82, 277, 66, 0.383 * s, 0.733 * s)
    for (let j = 0; j < 3; j++) leaf(set(bed, 11 * j, 0, 0, -s * (0.26 - 0.43 * j)), j % 2 ? weed : jade, 19)
    petals(set(bed, 0, 15, 3), sky, 11, gilt)
  }
  const back = set(body, -77, 362, -85, 0.123)
  slab(back, leather, 0, 0, 0, 74, 92, 74, 11)
  const stock = set(body, -103, 290, 63, 0.094, -0.738)
  slab(stock, leather, 0, -5, 0, 71, 63, 25, 6)
  for (let j = -1; j <= 1; j++) {
    const v = set(stock, j * 21, j * 13, 16)
    const shade = [0x34d9ee, 0x57ff5d, 0xb778ee][j + 1]
    lathe(
      v,
      shade,
      [
        [-27, 0.1],
        [-24, 7],
        [-22, 9],
        [13, 9],
        [19, 6],
        [22, 6],
        [24, 1],
      ],
      'glass',
      17,
    )
    stripe(v, 19, 8, 0xe4e7ff, 3)
    bead(v, frost, -3, -1, 9, 2, 13, 1.5, 'lamp')
    stripe(v, -13, 9.5, 0x815a43, 3)
    for (let k = 0; k < 4; k++) slab(v, frost, 4, -6 + 5 * k, 8.6, k % 2 ? 3 : 6, 1.13, 1, 0.4, 'pearl')
    bead(v, leather, 0, 24, 0, 6.7, 5, 7, 'leather')
  }
}
const frost = 0xfbf7ff

function wisteria({ body, head, shoulder, boot }) {
  regalia(body, 38)
  for (const s of sides) {
    const tail = set(head, 107 * s, 48, 76, 0.11 * s, 0.561 * s)
    for (let k = 0; k < 3; k++) {
      const p = set(tail, (12 + 11 * k) * s, -k * 5, -5 * k, 0.178 * s)
      const len = (s < 0 ? 105 : 49) + k * 13
      pendant(p, len, plum)
      if (s < 0 && k === 2) fringe(set(p, 0, -len - 21, 0), 0x9041a5, 53)
      for (let i = 0; i < len / 21; i++) {
        const shade = i < 2 ? lilac : i < 4 ? 0xd985ec : plum
        // The clustered blossoms are a few pixels across. Give the upper
        // petals a smooth cap and taper the facet count down the spray.
        petals(set(p, 0, -18 * i, 3, i * 0.39), shade, 12 - i * 0.56, white, 'velvet', 5, i < 2 ? 7 : 6)
      }
    }
    const g = set(shoulder(s), s * 9, 4, 0)
    rosette(set(g, s * 9, 7, 25, 0, 0.619 * s), lilac, 17.8, lemon, 6)
    sock(boot(s), s, plum, 2)
  }
  const hair = set(head, -76, 99, 81, 0.27, -0.386)
  for (let j = 0; j < 4; j++) leaf(set(hair, -j * 11, 5, 0, 0.15 + 0.25 * j), gilt, 32)
  rosette(hair, lilac, 23, white)
  const trim = set(body, -68, 334, 56, 0, -0.234)
  gardenia(trim, lilac, 14)
  fringe(set(trim, -4, -18, 0), gilt, 47)
  doubleBow(set(body, 0, 314, -94, 0, Math.PI), plum, white, 1.575)
}
function keeper({ body, head, shoulder, boot }) {
  regalia(body, 39)
  for (const s of sides) {
    const twig = set(head, 86 * s, 68, 77, 0, 0.535 * s)
    for (let j = -1; j <= 1; j++) {
      const g = set(twig, j * 17, 4 + j * 11, -j * 8, 0.12 * j)
      gardenia(g, j === 0 ? 0xa5d127 : pearl, j ? 12 : 17)
    }
    const h = brush(head, s, 3.09)
    h(silk, [
      [81, 55, 23, 9],
      [103, 23, 43, 17],
      [135, 12, 43, 11],
      [156, 23, 28, 6],
      [166, 39, 21],
    ])
    h(violet, [
      [63, -3, 36, 12],
      [99, -24, 34, 15],
      [119, -39, 27, 17],
      [143, -39, 22, 9],
      [152, -26, 13, 4],
      [141, -17, 8],
    ])
    const ep = set(shoulder(s), 4 * s, 0, 0, -0.175 * s)
    fleece(ep, 32, 14, 12)
    lathe(
      ep,
      pine,
      [
        [-24, 40, 39],
        [-17, 42],
        [0, 36],
        [9, 28],
      ],
      'velvet',
      26,
    )
    stripe(ep, -24, 40, gilt, 2.5, 0, 'gold')
    gardenia(set(ep, 19 * s, -9, 34, 0, s * 0.526), jade, 13)
    sock(boot(s), s, sage)
  }
  hoodie(body, sage, true)
  const brooch = set(body, -21, 419, 76)
  gardenia(brooch, 0xc0d468, 22, lemon)
  for (const s of sides)
    chain(body, [
      [12 * s, 416, 78],
      [37 * s, 396, 75],
      [64 * s, 393, 57],
      [82 * s, 410, 38],
    ])
  doubleBow(set(body, 0, 310, -93, 0, Math.PI), sage, gilt, 1.667)
}
export const meadowDetails = {
  32: garden,
  33: leafJournal,
  34: lady,
  35: ranger,
  36: honeybee,
  37: lab,
  38: wisteria,
  39: keeper,
}
