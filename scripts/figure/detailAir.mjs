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
  leather,
  cocoa,
  cobalt,
  slab,
  stud,
  rosette,
  lapel,
  chain,
  stripe,
  buckle,
  doubleBow,
  wisp,
  sock,
  hoodie,
  fleece,
} from './finery.mjs'
import { phoenixWing } from './dynasty.mjs'

import { weave } from './cutsLength.mjs'
import { bonnet, dome } from './millinery.mjs'
import { regalia } from './brocade.mjs'

import { winterWrap, sidePlait } from './detailSnow.mjs'
import { cog } from './detailForge.mjs'
const cream = 0xffefda,
  lemon = 0xffdc40,
  red = 0xc1223c,
  vinyl = 0x292342,
  sky = 0x479bda,
  blue = 0x272762

function flight({ head, body, boot, shoulder, fore }) {
  const scarf = set(body, 0, 24, 2)
  winterWrap(scarf, red, pearl, 1)
  const h = bonnet(head, 0.157, -0.13)
  for (const y of [3, 36]) {
    for (let i = 0; i < 36; i++) {
      const a = (tau * i) / 36
      const r = y ? 144 : 138
      bead(
        h,
        white,
        r * Math.sin(a),
        y,
        (r - 6) * Math.cos(a),
        14,
        11 + 2.2 * Math.sin(1.82 * i),
        12,
        'cloth',
        a,
        0,
        0,
        10,
      )
    }
  }
  const flap = set(h, -109, 14, 103, 0, -0.768)
  slab(flap, leather, 0, 0, -3, 49, 69, 15, 6)
  lapel(set(flap, 0, 0, 7), blue, gilt, 6)
  const braid = set(head, -101, -9, -22)
  braid.name = 'braidL'
  weave(
    braid,
    (t, u, v) => [-49 * t - 21 * Math.sin(t * 4.31) + u, -166 * t + 0.51 * u, -1 - 11 * t + v],
    [0, 0, 1],
    24,
    1.63,
  )
  doubleBow(set(braid, -29, -160, 8, -0.32), blue, gilt, 0.474)
  const lock = brush(braid)
  lock(light, [
    [-32, -161, -9, 14],
    [-45, -179, -9, 21],
    [-76, -192, 0, 19],
    [-96, -190, 3, 14],
    [-113, -176, 6, 9],
    [-116, -162, 10],
  ])
  for (const s of sides) {
    wisp(head, s, 1)
    const h = brush(head, s)
    h(silk, [
      [64, 46, 33, 8],
      [84, 18, 67, 13],
      [113, 12, 56, 18],
      [133, 29, 36, 11],
      [143, 48, 23, 5],
      [139, 57, 11],
    ])
    fleece(fore(s), 31, -36, 9)
    stripe(shoulder(s), -26, 30, 0xedba5a, 2.72)
    sock(boot(s), s, cocoa)
  }
  const med = set(body, -72, 295, 70, 0.16, -0.73)
  ring(med, gilt, 0, 0, 0, 21, 3.54)
  bead(med, white, 0, 0, 1, 21, 21, 4, 'pearl')
  star(set(med, 0, 0, 6), 17, gilt, red, 4)
}
function glider({ head, body, shoulder, fore, boot }) {
  winterWrap(body, cobalt, cream, 1)
  for (const s of sides) {
    const h = brush(head, s, 3.54)
    for (let i = 0; i < 2; i++)
      h(i ? silk : light, [
        [66, 46, 48, 9],
        [88, 31 - i * 21, 57, 12],
        [111, 28 - i * 21, 44, 16],
        [133, 43 - i * 30, 19, 7],
        [141, 67 - i * 34, 9],
      ])
    const bar = set(shoulder(s), 20 * s, -9, 24, 0, 0.656 * s)
    phoenixWing(bar, s, 0.39)
    star(bar, 10, gilt, 0x427ec8)
    sock(boot(s), s, 0x825540)
    stripe(fore(s), -19, 29, white, 3)
  }
  const satchel = set(body, -87, 322, 32, -0.33, -0.985)
  const parchment = set(satchel, 4, 0, 0, 0.355)
  lathe(
    parchment,
    pearl,
    [
      [-64, 14],
      [-62, 19],
      [58, 19],
      [63, 17],
      [63, 8],
      [52, 8],
    ],
    'cloth',
    17,
  )
  for (const y of [-30, 12]) stripe(parchment, y, 19, leather, 4.89, 0, 'leather')
  buckle(set(parchment, 1, 10, 19))
  const letter = set(body, 84, 310, 50, 0.031, 0.715)
  slab(letter, leather, 0, 0, 5, 62, 42, 28, 5)
  slab(letter, 0x996542, 0, 9, 19, 63, 24, 7, 4)
  buckle(set(letter, 0, 2, 24), 17, 12)
}
function race({ head, body, shoulder, fore, knee, boot }) {
  const black = 0x252537
  const bow = set(head, -91, 118, 64, -0.26, -0.57, -0.32)
  doubleBow(bow, black, lemon, 1.13)
  const h = brush(head, -1, 3.3)
  h(light, [
    [48, 89, 36, 9],
    [99, 114, 23, 11],
    [140, 93, 15, 12],
    [164, 46, 17, 14],
    [144, -34, 15, 15],
    [154, -100, -26, 12],
    [179, -129, -30, 7],
    [176, -159, -43],
  ])
  for (let i = 0; i < 3; i++) {
    const d = i * 12
    const q = h(white, [
      [8, 98 - d, 26, 7],
      [27, 69 - d, 68, 8],
      [44, 43 - d, 85, 7],
      [63, 37 - d, 94, 6],
      [86, 39 - d, 83, 3],
      [89, 46 - d, 70],
    ])
    q.userData.finish = 'velvet'
    q.material.color.set(i === 1 ? lemon : 0xe7ad55)
  }
  const tail = set(head, -74, 109, -71)
  tail.name = 'braidL'
  const curve = brush(tail, -1)
  for (let j = 0; j < 4; j++) {
    const d = j * 8
    curve(j === 2 ? silk : violet, [
      [0, 5, d - 12, 11],
      [44, 14, d - 4, 14],
      [86 + d, 2, 3 + d, 16],
      [120 + d, -59, 4, 14],
      [110 + d, -114, -d, 19],
      [77 + d, -157, -d * 2, 22],
      [87 + d, -214, -d, 17],
      [113 + d, -265, d, 11],
      [104 + d, -314, d * 2, 8],
      [69 + d, -318, d + 19],
    ])
  }
  const mic = set(head, -123, -12, 24)
  cord(
    mic,
    black,
    [
      [0, 0, 0],
      [-4, -15, 17],
      [22, -34, 53],
      [59, -34, 69],
    ],
    3.23,
    'leather',
    17,
  )
  bead(mic, black, 67, -34, 69, 17, 8, 8, 'leather')
  for (const s of sides) {
    stripe(shoulder(s), -22, 31, white, 7.07)
    stripe(fore(s), -19, 30.54, white, 6.81)
    const pant = knee(s)
    for (let j = -1; j <= 1; j++) slab(pant, j === 0 ? black : lemon, j * 14, 0, 30, 13, 13, 4)
    sock(boot(s), s, black, 3)
    const flap = set(body, s * 85, 269, 22, 0.16 * s, 0.428 * s)
    slab(flap, black, 0, 0, 0, 26, 133, 9, 3)
    for (let i = 0; i < 2; i++) slab(flap, lemon, 0, -51, 6, 5, 26, 2).rotation.z = (i - 0.5) * 1.51
  }
  const handset = set(body, -71, 315, 64, 0.241, -0.442)
  slab(handset, black, 0, 0, 0, 53, 79, 29, 5)
  slab(handset, 0x41e2f7, 0, 20, 16, 39, 25, 4, 3, 'glass')
  for (let i = 0; i < 9; i++)
    stud(handset, ((i % 3) - 1) * 12, -26 + Math.floor(i / 3) * 11, 16, i ? white : red, 3.57, 'enamel')
  cog(set(body, 3, 310, 77), 26, gilt, 10)
  hoodie(body, black)
}
function fanMaker({ head, body, fore, boot, shoulder }) {
  const h = bonnet(head, 0.12)
  cog(set(h, -86, 24, 113, 0.12, -0.657), 23)
  const hair = brush(head, 1, 3.24)
  hair(silk, [
    [-24, 61, 33, 9],
    [-5, 51, 62, 16],
    [21, 37, 81, 18],
    [26, 20, 85, 13],
    [11, 12, 82, 7],
    [-2, 19, 78],
  ])
  for (const s of sides) {
    const whisker = brush(head, s, 3.26)
    whisker(silk, [
      [4, -28, 81, 5],
      [17, -29, 87, 10],
      [32, -34, 85, 11],
      [48, -38, 81, 8],
      [61, -32, 74, 6],
      [66, -20, 67, 5],
      [58, -17, 67],
    ])
    whisker(violet, [
      [1, -28, 81, 4],
      [16, -32, 88, 7],
      [27, -38, 87, 8],
      [44, -42, 81, 5],
      [67, -34, 71],
    ])
    const trim = set(body, 53 * s, 441, 56, 0, 0.512 * s)
    slab(trim, 0x89553c, 5, 1, -5, 48, 19, 12, 5, 'velvet')
    cord(
      trim,
      0xffe19d,
      [
        [-12, -4, 0],
        [0, 2, 0],
        [24, 4, -4],
      ],
      1.41,
      'gold',
      9,
    )
    for (let i = 0; i < 4; i++)
      bead(trim, honey, 10 * i - 10, i % 2 ? -3 : 7, 1, 7, 2.4, 3, 'velvet', i % 2 ? -0.49 : 0.49)
    stripe(shoulder(s), -26, 29, 0xc18f63, 2)
    stripe(fore(s), -15, 30, 0x6e453a, 6.8)
    sock(boot(s), s, 0x8f4b2d)
  }
  const bag = set(body, -91, 300, 81, 0.12, -0.526)
  slab(bag, leather, 0, 0, 0, 76, 63, 25, 7)
  for (let i = -1; i <= 1; i++) {
    const t = set(bag, 18 * i, 0, 0, -0.19 * i)
    cord(
      t,
      steel,
      [
        [0, 0, 0],
        [0, 62 + i * 11, 0],
      ],
      5.31,
      'pearl',
      5,
    )
    ring(t, steel, 0, 67 + i * 11, 0, 9, 4.15, 'pearl', 9)
  }
  cog(set(bag, 10, 0, 15), 19)
}

function cloud(g, scale) {
  const b = set(g)
  b.scale.setScalar(scale)
  for (let j = -3; j <= 3; j++) {
    const r = 21 - 1.13 * j * j
    bead(b, j % 2 ? 0xfff1f9 : 0xf7efff, j * 13, 17 - j * j * 1.52, 0, 16, r, 15, 'cloth', 0, 0, 0, 13)
    bead(b, 0xe7d6f6, j * 12, -3, 1, 15, r * 0.698, 13, 'cloth', 0, 0, 0, 10)
  }
  for (const s of sides) {
    cord(
      b,
      vinyl,
      [
        [s * 10, 14, 17],
        [s * 16, 10, 17],
        [s * 21, 14, 17],
      ],
      1.51,
      'velvet',
      8,
    )
    bead(b, 0xff937e, 21 * s, 4, 15, 4.9, 3, 1.63, 'velvet')
  }
  cord(
    b,
    cocoa,
    [
      [-4, 8, 17],
      [0, 6, 17],
      [5, 8, 17],
    ],
    1.35,
    'velvet',
    8,
  )
}
function pasture({ head, body, fore, boot }) {
  regalia(body, 44)
  const plait = sidePlait(head, -1, false)
  doubleBow(plait, lemon, pearl, 0.72)
  const h = bonnet(head, 0.17, -0.21)
  h.scale.set(0.873, 0.845, 0.913)
  h.position.y += 0.041
  dome(h, 0xb18bde)
  for (let j = 0; j < 13; j++) {
    const a = (tau * j) / 13
    bead(
      h,
      j % 2 ? white : 0xf5ebff,
      119 * Math.sin(a),
      24 + 4 * Math.sin(j * 5),
      126 * Math.cos(a),
      39,
      35,
      35,
      'cloth',
      0.15,
      a,
      0.26,
      13,
    )
  }
  cloud(set(h, 6, 32, 156, -0.13), 1.165)
  const brooch = set(h, -101, 19, 119, 0.34, -0.644)
  doubleBow(brooch, 0x8658cf, pearl, 0.931)
  star(set(brooch, 0, 0, 19), 12, gilt, white)
  for (const s of sides) {
    wisp(head, s, 1)
    const shoe = boot(s)
    sock(shoe, s, 0x582f5b, 1)
    stripe(fore(s), -21, 31.6, 0xf3ccff, 5.17)
    fleece(fore(s), 29, -33, 9)
    const bag = set(body, s * 98, 299, 49, -s * 0.119, 0.855 * s)
    slab(bag, 0x714582, 0, 0, 0, 55, 54, 27, 5)
    slab(bag, 0xa578bc, 0, 6, 16, 57, 26, 11, 4)
    buckle(set(bag, 0, 6, 23))
    cloud(set(bag, 0, 23, 21), 0.48)
  }
  hoodie(body, 0x9364ab, true)
}
function aerial({ head, body, boot, fore, knee }) {
  const tape = set(head, -53, -39, 70, 0.336, -0.225)
  slab(tape, white, 0, 0, 0, 30, 12, 4, 2.37, 'cloth')
  slab(tape, cream, 0, 0, 3, 11, 12, 1, 1, 'cloth')
  for (const s of sides) {
    const h = brush(head, s, 3.34)
    h(silk, [
      [56, 78, -26, 9],
      [60, 104, 8, 14],
      [77, 135, 12, 12],
      [97, 142, 19, 6],
      [122, 142, 6],
    ])
    h(light, [
      [76, 51, -11, 7],
      [97, 72, 7, 12],
      [129, 94, -14, 9],
      [143, 126, -19],
    ])
    const crest = set(head, 149 * s, -8, 7, 0.029 * s, 1.52 * s)
    ring(crest, gilt, 0, 0, 0, 26, 3.57)
    star(set(crest, 0, 0, 1), 21, gilt, cream)
    const bracer = fore(s)
    stripe(bracer, -24, 31, 0x31325c, 4.86)
    sock(boot(s), s, 0x835446)
    const guard = set(knee(s), s * 8, -9, 22, 0.11 * s, 0.418 * s)
    slab(guard, 0x3b3747, 0, 0, 1, 51, 38, 14, 4)
    buckle(set(guard, 9 * s, 0, 9))
    const bag = set(body, 95 * s, 310, 43, -0.056, 0.85 * s)
    for (const k of sides) {
      const pocket = set(bag, 19 * k, 1, 0)
      slab(pocket, leather, 0, 0, 0, 36, 52, 21, 4)
      slab(pocket, 0x91705d, 0, 9, 13, 38, 27, 8, 2.27)
      buckle(set(pocket, 0, 5, 18))
    }
  }
}
export function featherWing(group, s, tint, shade, edge, r = 1) {
  const base = set(group, 0, 0, 0, -0.149 * s)
  base.scale.setScalar(r)
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 7; i++) {
      const l = 84 + 12 * row - 12 * i + 15 * Math.sin(i * 0.84)
      const length = Math.max(46, l)
      const a = 0.126 + i * 0.148
      const stem = set(base, (19 + 8 * row) * s, -i * 4, -row * 12, -s * a, -s * (0.23 + 0.776 * row))
      const shape = [
        [-17, 3],
        [4, 16],
        [length * 0.42, 18],
        [length * 0.76, 12],
        [length, 17],
        [length * 0.814, 4],
        [length * 0.53, -6],
        [length * 0.27, -11],
        [1, -8],
      ]
      seal(
        stem,
        row ? shade : tint,
        shape.map(([x, y]) => [x * s, y]),
        4,
        'velvet',
        1.53,
      )
      cord(
        stem,
        edge,
        [
          [-8 * s, 5, 5],
          [length * 0.24 * s, 2, 6],
          [length * 0.63 * s, 8, 6],
          [length * 0.921 * s, 14, 6],
        ],
        1.68,
        'pearl',
        13,
      )
    }
  const tip = set(base, 21 * s, 0, 12)
  phoenixWing(tip, s, 0.359)
  star(set(tip, 0, 0, 5), 16, gilt, tint, 5)
}
function falcon({ body, head, boot, shoulder, fore }) {
  regalia(body, 46)
  const plait = sidePlait(head, -1, false)
  doubleBow(plait, gilt, white, 0.573)
  const hair = set(head, 5, 68, 114, -0.093, 0, -0.424)
  star(hair, 32, gilt, sky, 4)
  bead(hair, sky, 0, 0, 5, 10.5, 14, 6, 'glass')
  stud(hair, -3, 4, 11, white, 2.7)
  for (const s of sides) {
    const tuft = set(head, s * 113, 79, 64, -0.313 * s, 0.593 * s)
    for (let i = 0; i < 5; i++) {
      const quill = set(tuft, i * 3 * s, 5 + i * 5, 0, -s * (1.14 - i * 0.179))
      bead(quill, white, 0, 21, 0, 11, 32, 7, 'pearl', -0.2 * s)
      cord(
        quill,
        0xffdc94,
        [
          [-6 * s, 0, 6],
          [0, 21, 6],
          [6 * s, 49, 4],
        ],
        1.42,
        'gold',
        13,
      )
    }
    rosette(set(tuft, 0, 0, 4), gilt, 16, 0x89cefe)
    wisp(head, s, 1)
    featherWing(set(shoulder(s), 3 * s, 10, 27, 0.08 * s, 0.34 * s), s, white, 0xccc7ea, gilt, 0.929)
    const arm = fore(s)
    stripe(arm, -22, 32, 0x7a482c, 7.32, 0, 'leather')
    stripe(arm, -29, 34, gilt, 2.74, 0, 'gold')
    sock(boot(s), s, cobalt, 1)
  }
  const collar = set(body, 0, 419, 64)
  doubleBow(collar, blue, gilt, 0.761)
  star(set(collar, 0, 0, 18), 15, gilt, sky)
  for (let i = 0; i < 3; i++)
    star(set(body, -23 + i * 24, 320 + 7 * Math.sin(i * 4), 94, 0.112 * i), 14.34, gilt, sky)
}
function raven({ body, head, boot, fore, shoulder }) {
  const dark = 0x302349
  const wing = set(head, -108, 33, 61, 0.134, -0.511)
  for (let j = 0; j < 4; j++) {
    const t = set(wing, -12 * j, 7 * j, -j * 2, 0.26 + 0.13 * j)
    bead(t, j % 2 ? 0x724aaf : blue, 0, 17, 2, 13, 46, 6, 'velvet')
    cord(
      t,
      j % 2 ? 0xa885e3 : 0x4c6eae,
      [
        [0, -13, 7],
        [0, 13, 7],
        [0, 59, 5],
      ],
      1.72,
      'velvet',
      13,
    )
  }
  const tuft = brush(head, -1)
  tuft(silk, [
    [12, 63, 8, 16],
    [29, 99, 33, 18],
    [57, 122, 10, 20],
    [91, 138, 15, 14],
    [126, 145, 5, 6],
    [149, 129, -4],
  ])
  tuft(light, [
    [-16, 67, 26, 11],
    [-24, 98, 31, 17],
    [-56, 110, 45, 18],
    [-95, 106, 35, 13],
    [-127, 112, 15, 7],
    [-139, 131, 3],
  ])
  chain(
    head,
    [
      [-111, 49, 57],
      [-91, 30, 81],
      [-52, 29, 91],
      [-24, 43, 94],
      [18, 95, 81],
    ],
    gilt,
    1.08,
    21,
  )
  for (const s of sides) {
    wisp(head, s, 1, 12)
    featherWing(set(shoulder(s), 0, 6, 9, 0.11 * s, 0.16 * s), s, dark, 0x383267, 0x9073c8, 1.04)
    const b = boot(s)
    fleece(b, 32, 31, 7)
    sock(b, s, 0x362143)
    stripe(fore(s), -29, 33, gilt, 2.33, 0, 'gold')
    // Individually layered flight feathers across the back of the cape.
    const cape = set(body, 55 * s, 390, -69, -0.238 * s, Math.PI, -0.16)
    for (let i = 0; i < 8; i++) {
      const stem = set(cape, -i * 9 * s, 5, -10 + i * 4, 0.033 * i * s)
      const l = 117 + i * 14
      const shape = [
        [-6, 12],
        [-16, -l / 2],
        [-13, -l * 0.813],
        [0, -l],
        [12, -l * 0.74],
        [15, -l * 0.35],
        [6, 7],
      ]
      seal(stem, i % 2 ? 0x312363 : dark, shape, 6, 'velvet', 2.06)
      cord(
        stem,
        0x694c99,
        [
          [0, 0, 7],
          [1, -l * 0.45, 8],
          [0, 9 - l, 7],
        ],
        1.81,
        'velvet',
        13,
      )
      star(set(stem, 1, -l + 36, 8), 9.31, gilt, cream, 4)
    }
  }
  const beacon = set(body, -98, 293, 43, 0.088, -0.886)
  lathe(
    beacon,
    sky,
    [
      [-32, 2],
      [-29, 17],
      [26, 17],
      [30, 1],
    ],
    'glass',
    12,
  )
  for (const y of [-29, 29]) stripe(beacon, y, 18, gilt, 3.16, 0, 'gold')
  for (const s of sides)
    cord(
      beacon,
      gilt,
      [
        [s * 14, -31, 10],
        [s * 14, 30, 10],
      ],
      1.83,
      'gold',
      5,
    )
  star(set(beacon, 0, 0, 18), 13, gilt, white, 4)
  ring(beacon, gilt, 0, 43, 0, 13, 3.1)
}
export const airDetails = {
  40: flight,
  41: glider,
  42: race,
  43: fanMaker,
  44: pasture,
  45: aerial,
  46: falcon,
  47: raven,
}
