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
  wisp,
  sock,
  hoodie,
  fleece,
} from './finery.mjs'
import { phoenixWing } from './dynasty.mjs'
import { vamp } from './gearBoot.mjs'
import { canisters } from './detailCoast.mjs'

import { bonnet } from './millinery.mjs'
import { regalia } from './brocade.mjs'
import { knot } from './cutsFestival.mjs'
import { winterWrap } from './detailSnow.mjs'
const iron = 0x424052,
  navy = 0x312c53,
  copper = 0xc56c39,
  lemon = 0xffd131,
  orange = 0xff7f1c,
  pink = 0xed7aff

export function cog(g, r = 18, dyeColor = gilt, n = 8, hub = iron) {
  const p = set(g)
  p.scale.setScalar(r / 18)
  for (let k = 0; k < n; k++) {
    const tooth = set(p, 0, 0, 0, (k * tau) / n)
    slab(tooth, dyeColor, 0, 15, 0, 6.4, 8, 8, 1.26, 'gold')
  }
  ring(p, dyeColor, 0, 0, 0, 11.8, 3.73, 'gold', 22)
  stud(p, 0, 0, 0, hub, 8.73, 'enamel')
  stud(p, 0, 0, 6, steel, 3.43, 'pearl')
}

function hammer({ body, head, fore, shoulder, boot }) {
  for (const s of sides) {
    wisp(head, s, 1, 22)
    const hoop = set(head, 90 * s, -37, 61, -s * 0.077, s * 0.39)
    hoop.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(hoop, 0, 0, 0, gilt, 5.67)
    ring(hoop, gilt, 0, -18, 0, 16, 4.45, 'gold', 23)
    const sh = shoulder(s)
    stripe(sh, -33, 30.4, 0xd04623, 5.11)
    stripe(fore(s), -17, 33, leather, 9.08, 0, 'leather')
    stripe(fore(s), -23, 33, gilt, 1.85, 0, 'gold')
    sock(boot(s), s, copper)
    const tip = set(boot(s), ...vamp(s, 0, 0.46, 0.004), 0.02 * s, 0, -0.24)
    bead(tip, copper, 0, 0, -2, 23, 12, 8, 'gold')
    for (let j = -1; j <= 1; j++) stud(tip, 13 * j, 1, 6 - 1.5 * Math.abs(j), gilt, 2.18, 'gold')
    const loop = set(body, s * 34, 319, 77, 0.046 * s, 0.34 * s)
    for (let i = 0; i < 3; i++) {
      const link = ring(
        loop,
        i % 2 ? gilt : steel,
        s * (6 * i + 2),
        -22 * i,
        3 + i * 4,
        13,
        2.73,
        'pearl',
        16,
        s * 0.35,
      )
      link.scale.x = 0.52
    }
  }
  const tail = set(head, -59, 72, -58)
  tail.name = 'braidL'
  for (let i = 0; i < 6; i++) {
    const f = i - 2.5,
      d = 4 * f
    const h = brush(tail, -1, 2.73)
    h(i % 2 ? violet : silk, [
      [10, 39, d, 18],
      [68 + d, 73, 2 * d, 22],
      [118 + d, 37, 2 * d, 28],
      [136 + d, -6, 3 * d, 27],
      [102 + d, -91, 2 * d, 23],
      [101 + 2 * d, -128, 3 * d, 20],
      [127 + d, -182, d, 24],
      [109 + d, -245, d, 27],
      [71 + 2 * d, -292, d - 23, 20],
      [81 + 2 * d, -355, d - 26, 14],
      [106 + d, -384, d - 23, 6],
      [132 + d, -369, d - 11],
    ])
  }
  const front = brush(head, -1)
  front(light, [
    [9, 96, 8, 8],
    [42, 148, 37, 12],
    [89, 172, 39, 11],
    [135, 146, 46, 10],
    [172, 125, 16, 5],
    [187, 146, 5],
  ])
  for (let i = 0; i < 4; i++) {
    const f = brush(head, -1, 3.42)
    const d = i * 4
    f(silk, [
      [27, 115 - d, 9, 6],
      [73, 151 - d, 39, 7],
      [124, 132 - d, 44, 8],
      [147, 74 - d, 12, 7],
      [158, 15 - d, 5, 4],
      [166, 14 - d, 4],
    ])
  }
  const apron = set(body, 0, 280, 75)
  seal(
    apron,
    0x482c37,
    [
      [-69, 27],
      [66, 27],
      [86, -41],
      [71, -53],
      [-82, -52],
    ],
    5,
    'leather',
    3,
  )
  for (const s of sides) {
    for (let j = 0; j < 5; j++) stud(apron, (60 + 4.3 * j) * s, 12 - j * 14, 7, gilt, 2.76)
    cord(
      apron,
      copper,
      [
        [12 * s, 3, 5],
        [22 * s, -19, 6],
        [34 * s, -50, 6],
      ],
      1.58,
      'leather',
      8,
    )
  }
  buckle(set(apron, 0, 31, 9), 31, 19)
}
function stoker({ head, body, fore, boot, knee }) {
  winterWrap(body, 0xc33a28, orange, 1)
  const hat = bonnet(head, 0.122, -0.138)
  cog(set(hat, -111, 18, 85, 0.25, -0.926), 19, gilt, 8, cocoa)
  for (const s of sides) {
    const h = brush(head, s, 3.2)
    h(violet, [
      [48, 42, 29, 13],
      [95, 27, 48, 13],
      [122, 24, 34, 15],
      [138, 37, 14, 10],
      [149, 63, 4],
    ])
    h(silk, [
      [80, 44, 15, 9],
      [96, -7, 23, 11],
      [107, -30, 1, 11],
      [134, -53, 5, 6],
      [152, -41, 14],
    ])
    const a = fore(s)
    stripe(a, -17, 32, leather, 9.71, 0, 'leather')
    for (let j = 0; j < 7; j++) stud(a, 32 * Math.sin(j * 0.62), -17, 32 * Math.cos(j * 0.62), gilt, 2.52)
    sock(boot(s), s, copper)
    fleece(boot(s), 31, 29, 8.3, 0xffce90)
    for (let j = 0; j < 3; j++) {
      const t = set(knee(s), 23 * s, -8 - 23 * j, 21, 0.04, 0.67 * s)
      slab(t, 0x392e43, 0, 0, 0, 36, 15, 9, 3)
      stud(t, 11, 0, 5)
    }
  }
  const glow = set(body, 98, 285, 31, -0.14, 0.874)
  lathe(
    glow,
    lemon,
    [
      [-24, 1],
      [-22, 19],
      [17, 19],
      [18, 1],
    ],
    'lamp',
    15,
  )
  for (const y of [-23, 19]) {
    stripe(glow, y, 20, leather, 4, 0, 'leather')
    stripe(glow, y + 4, 20, gilt, 1.66)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    cord(
      glow,
      cocoa,
      [
        [19 * Math.sin(a - 0.5), -20, 19 * Math.cos(a - 0.5)],
        [20 * Math.sin(a), 0, 20 * Math.cos(a)],
        [19 * Math.sin(a + 0.5), 18, 19 * Math.cos(a + 0.5)],
      ],
      1.61,
      'leather',
      10,
    )
  }
  ring(glow, gilt, 0, 34, 0, 14, 3.18)
}

function weld({ body, head, shoulder, fore, boot }) {
  knot(head, -97, -39, -59, 0.731)
  wisp(head, 1, 1, 34)
  wisp(head, -1, 0, -9)
  const h = bonnet(head, 0.122, -0.138)
  const visor = set(h, -2, 49, 118, 0, 0, -0.411)
  for (let j = 0; j < 6; j++) {
    const c = [0x49ffff, 0x8693ff, 0xb167fe, 0xd875ff, 0xffacba, 0xffe39b][j]
    const t = set(visor, 8 + j * 5.06, 1, 28)
    seal(
      t,
      c,
      [
        [-16, -17],
        [-10, -17],
        [19, 20],
        [13, 20],
      ],
      1,
      'glass',
      0.52,
    )
  }
  for (const s of sides) {
    const plate = set(h, 120 * s, 15, 66, 0.11, s * 0.997)
    cog(plate, 25, gilt, 9, cocoa)
    for (let j = -2; j <= 2; j++) stud(plate, 4 * j, 17 + j, 5, steel, 1.9)
    const a = shoulder(s)
    for (let j = -1; j <= 1; j++) {
      const p = set(a, 19 * s, 4 - j * 12, 24, 0.35 * s, 0.76 * s)
      bead(p, cocoa, 0, 0, -4, 4.9, 5.2, 7, 'leather', 0, 0, 0, 8)
      star(p, 5.1, gilt, 0xffb84c, 4)
    }
    const glove = fore(s)
    stripe(glove, -24, 32, leather, 11.32, 0, 'leather')
    stripe(glove, -16, 32, gilt, 1.75, 0, 'gold')
    buckle(set(glove, 22 * s, -25, 24, 0, s * 0.7), 16, 17)
    sock(boot(s), s, 0x613832)
  }
  const rig = set(body, -97, 329, -42, 0.12)
  lathe(
    rig,
    steel,
    [
      [-58, 1],
      [-57, 21],
      [-44, 26],
      [46, 25],
      [51, 21],
      [59, 10],
      [71, 10],
      [72, 1],
    ],
    'pearl',
    21,
  )
  for (const y of [-26, 35]) stripe(rig, y, 26, leather, 4.22)
  stripe(rig, 69, 11, gilt, 3, 0, 'gold')
  cord(
    rig,
    iron,
    [
      [0, 71, 0],
      [-11, 80, 14],
      [-36, 61, 46],
      [-29, -51, 81],
      [-10, -71, 111],
      [14, -42, 120],
      [23, -20, 101],
    ],
    5.67,
    'leather',
    32,
  )
}
function clockwork({ head, body, fore, boot }) {
  const moustache = set(head, 0, -32, 78)
  for (const s of sides) {
    const q = brush(moustache, s, 3.4)
    for (let j = -1; j < 2; j++) {
      const d = j * 4.95
      const curl = q(j === 1 ? light : silk, [
        [1, d, 4, 6],
        [13, d + 1, 7, 8],
        [32, d - 5, 10, 10],
        [48, d - 12, 4, 10],
        [67, d - 8, -5, 7],
        [79, d + 5, -15, 6],
        [80, d + 16, -19],
      ])
      curl.userData.slot = 'hair'
    }
    const w = brush(head, s, 3.15)
    w(silk, [
      [56, 42, 12, 13],
      [92, 14, 33, 22],
      [123, 19, 32, 17],
      [145, 36, 16, 10],
      [157, 58, 13],
    ])
    w(light, [
      [71, 22, 17, 12],
      [107, -2, 41, 21],
      [125, -8, 24, 15],
      [148, 3, 10, 9],
      [158, 22, 6],
    ])
    stripe(fore(s), -18, 33, gilt, 4.15, 0, 'gold')
    sock(boot(s), s, cobalt, 3)
    const collar = set(body, 48 * s, 408, 54, -0.28 * s, s * 0.42)
    seal(
      collar,
      'coat',
      [
        [-20 * s, 11],
        [8 * s, 27],
        [33 * s, 1],
        [8 * s, -18],
        [0, -42],
      ],
      4,
      'velvet',
      5,
    )
    cog(set(collar, 2 * s, -4, 8), 14.45)
  }
  for (let j = -4; j < 5; j++) {
    const a = j * 0.21
    bead(
      head,
      'beard',
      69 * Math.sin(a),
      -67 + (6 * j * j) / 16,
      60 * Math.cos(a) + 2,
      12.26,
      11.5 + 3 * Math.cos(j),
      10.46,
      'velvet',
      a * 0.45,
    )
  }
  const tie = set(body, 0, 408, 67)
  seal(
    tie,
    0xc31d39,
    [
      [0, 12],
      [13, 3],
      [6, -8],
      [11, -34],
      [0, -49],
      [-13, -34],
      [-8, -8],
      [-13, 3],
    ],
    4,
    'velvet',
    1.24,
  )
  chain(
    body,
    [
      [-29, 320, 82],
      [-31, 294, 88],
      [-43, 281, 90],
      [-58, 282, 84],
      [-83, 318, 55],
    ],
    gilt,
    1.42,
  )
  cog(set(body, -42, 279, 87), 21, gilt)
  const hat = bonnet(head, -0.046)
  cog(set(hat, 0, 44, 165, 0, 0, 0.473), 24, gilt, 9)
}

function kitten({ body, head, fore, boot }) {
  const ears = 0xc665ee
  const gear = set(head, -68, 58, 93, 0.19, -0.488, -0.291)
  bead(gear, navy, 0, 0, -9, 12, 12, 14, 'enamel')
  ring(gear, gilt, 0, 0, -4, 12.1, 1.35)
  cog(gear, 23, gilt, 8, navy)
  for (const s of sides) {
    const a = set(head, 96 * s, 117, 5, -0.17 * s, 0.501 * s)
    bead(a, 0x371930, 0, 4, -8, 21, 17, 11, 'velvet')
    seal(
      a,
      ears,
      [
        [-22, 2],
        [22, 1],
        [11 * s, 37],
      ],
      2,
      'lamp',
      1.91,
    )
    star(set(a, 4 * s, 14, 5), 9, gilt, frost, 5)
    const tether = set(head, 139 * s, -9, 7, 0, s * 1.427)
    cog(set(tether, 0, 0, 8), 22, ears, 10, navy)
    wisp(head, s, 1)
    const curl = brush(head, s, 3.5)
    curl(silk, [
      [83, 24, 0, 8],
      [112, 1, 27, 12],
      [129, -39, 23, 17],
      [108, -62, -5, 13],
      [81, -66, 6, 8],
      [73, -49, 13],
    ])
    curl(light, [
      [81, 22, 11, 11],
      [106, -4, 45, 18],
      [124, -18, 41, 15],
      [150, -12, 21, 9],
      [161, 6, 15],
    ])
    const arm = set(fore(s), 20 * s, -29, 20, 0, 0.732 * s)
    cog(arm, 13)
    sock(boot(s), s, 0xa568c1)
  }
  const apron = set(body, -51, 322, 72, 0.23, -0.46)
  slab(apron, leather, 0, 0, 0, 52, 47, 18, 5)
  for (let i = 0; i < 3; i++) {
    const tool = set(apron, 12 * i - 12, 19, 0, (1 - i) * 0.25)
    slab(tool, steel, 0, 8, 0, 8, 36, 8)
    bead(tool, i ? pink : rouge, 0, 24, 0, 6, 12, 6, 'enamel')
  }
  cog(set(apron, 0, 0, 12), 17)
  const p = [
    [-40, 300, -55],
    [-123, 275, -81],
    [-166, 242, -73],
    [-194, 283, -51],
    [-187, 335, -49],
    [-160, 358, -61],
    [-135, 340, -61],
  ]
  const curve = cord(body, 0xe8def6, p, 12, 'pearl', 32, 10).geometry.parameters.path
  for (let j = 0; j < 11; j++) {
    const at = j / 11
    const v = curve.getPoint(at).multiplyScalar(300)
    const t = curve.getTangent(at)
    const q = set(body, v.x, v.y, v.z)
    q.quaternion.setFromUnitVectors(t.clone().set(0, 1, 0), t)
    lathe(
      q,
      j % 3 ? navy : gilt,
      [
        [-3, 11],
        [-2.5, 13],
        [2.9, 13],
        [3.7, 11],
      ],
      j % 3 ? 'enamel' : 'gold',
      12,
    )
  }
  const ball = p.at(-1)
  bead(body, gilt, ...ball, 14, 14, 14, 'gold')
  hoodie(body, 0x8d39ad)
}
const frost = 0xf8e1ff

function digger({ body, head, fore, shoulder, boot }) {
  const colour = 0xd6eb39
  for (const s of sides) {
    const h = set(head, 138 * s, -6, 9, 0, s * 1.326)
    cog(set(h, 0, 0, 9), 22, orange, 7, 0x424443)
    stripe(shoulder(s), -24, 30, white, 7.83)
    stripe(shoulder(s), -26, 31, steel, 2.19)
    stripe(fore(s), -19, 31, pearl, 7.44)
    sock(boot(s), s, colour)
  }
  const band = bonnet(head, 0.122, -0.138)
  for (let i = -2; i <= 2; i++) {
    const mark = set(band, 92 + i * 9, 8, 116 - 7 * i, -0.36, 0.724)
    slab(mark, navy, 0, 0, 0, 6, 19, 4, 1)
  }
  const mic = set(head, -141, -17, 12)
  cord(
    mic,
    cocoa,
    [
      [0, 0, 0],
      [8, -27, 43],
      [38, -36, 64],
      [86, -36, 75],
    ],
    3.82,
    'leather',
    19,
  )
  bead(mic, iron, 86, -36, 75, 14, 9, 9, 'velvet')
  // A tracked excavator hangs off the tool belt, beneath its remote.
  const g = set(body, 99, 246, 76, 0.103, 0.454, -0.044)
  g.scale.setScalar(0.974)
  for (let track = 0; track < 11; track++) {
    const block = set(g, -55 + track * 9.5, -48, 2)
    slab(block, iron, 0, 0, 0, 7.7, 7, 35, 1.3)
    slab(block, steel, 0, -2, 17, 6, 5, 3, 1)
  }
  chain(
    g,
    [
      [-31, 34, -7],
      [-21, 65, -5],
      [22, 66, -7],
      [32, 36, -7],
    ],
    steel,
    2.6,
    19,
  )
  slab(g, iron, 0, -28, 0, 117, 34, 37, 14)
  for (let j = -2; j <= 2; j++) {
    bead(g, 0x777082, j * 21, -28, 17, 10.2, 10.2, 6, 'pearl')
    ring(g, steel, j * 21, -28, 20, 9.14, 1.14, 'pearl', 11)
    stud(g, j * 21, -28, 24, slate, 4.27, 'enamel')
  }
  slab(g, lemon, -8, 0, 0, 99, 24, 35, 5)
  slab(g, orange, -14, 27, -2, 54, 45, 34, 4.41)
  slab(g, steel, -14, 30, 16, 44, 29, 5, 3)
  slab(g, cobalt, -14, 30, 19, 37, 23, 4)
  for (const i of [-1, 1]) slab(g, iron, -32 + i * 8, 1, 18, 8, 19, 3, 1.4).rotation.z = 0.46
  cord(
    g,
    orange,
    [
      [24, 2, 5],
      [53, 49, 1],
      [89, 10, 4],
    ],
    10,
    'enamel',
    6,
  )
  cord(
    g,
    steel,
    [
      [28, 9, 9],
      [58, 25, 7],
      [89, 10, 8],
    ],
    3.1,
    'pearl',
    7,
  )
  for (const pos of [
    [24, 2, 13],
    [53, 49, 9],
    [89, 10, 9],
  ])
    stud(g, ...pos, slate, 6, 'enamel')
  seal(
    set(g, 88, 3, 3),
    iron,
    [
      [-8, 0],
      [7, 6],
      [7, -12],
      [-5, -22],
      [-29, -21],
    ],
    5,
    'enamel',
  )
}
function flame({ body, head, boot, shoulder }) {
  regalia(body, 30)
  const jewel = set(head, -95, 67, 93, 0.12, -0.439, -0.214)
  phoenixWing(jewel, -1, 0.936)
  star(set(jewel, 0, 0, 6), 18, gilt, 0xe80f69, 4)
  chain(
    head,
    [
      [-93, 68, 92],
      [-74, 88, 85],
      [-27, 112, 68],
      [1, 128, 44],
      [7, 125, -7],
    ],
    gilt,
    2.61,
  )
  for (const s of sides) {
    const g = set(shoulder(s), 7 * s, 8, 0, -0.037 * s)
    fleece(g, 27, 4, 12)
    star(set(g, 6 * s, 2, 32, 0, 0.236 * s), 11, gilt, 0xcb1547)
    sock(boot(s), s, 0x8c233d, 1)
    const sigil = set(body, s * 32, 365, 76, 0, 0.335 * s)
    phoenixWing(sigil, s, 0.54)
    stud(sigil, 0, 0, 5, 0xd62353, 6.36, 'glass')
  }
  for (const y of [0, 17])
    chain(
      body,
      [
        [-85, 325 + y, 37],
        [-49, 292 + y, 91],
        [0, 284 + y, 106],
        [50, 297 + y, 91],
        [87, 322 + y, 33],
      ],
      gilt,
      1.97,
      29,
    )
}
function fuel({ body, head, fore, shoulder, knee, boot }) {
  for (const s of sides) {
    const h = brush(head, s, 3.37)
    for (let j = 0; j < 3; j++) {
      const d = j * 12
      h(j === 2 ? violet : silk, [
        [33 + d, 81, 49 - d, 11],
        [84 + d, 75, 65 - d, 16],
        [100 + d, 46, 67 - d, 12],
        [113 + d, 13, 41 - d, 12],
        [126 + d, -25 - d, 22 - d, 12],
        [120 + d, -54 - d, 7 - d, 10],
        [119 + d, -56 - d, 6 - d],
      ])
      const ring = set(head, s * (101 + d), 46 - j * 13, 66 - d, 0.52 * s, 0.216 * s, -0.19)
      lathe(
        ring,
        gilt,
        [
          [-6, 12],
          [-5, 14],
          [6, 14],
          [7, 12],
        ],
        'gold',
        16,
      )
      stripe(ring, 0, 14, 0xa04c35, 1.22, 0, 'leather')
    }
    const hoop = set(head, 88 * s, -36, 52)
    hoop.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(hoop, 0, 0, 0, gilt, 4.28)
    ring(hoop, gilt, 0, -9, 4, 10.48, 3.21, 'gold', 18)
    const cheek = brush(head, s)
    for (let j = 0; j < 7; j++) {
      const a = 0.201 * j,
        x = 75 * Math.sin(a),
        z = 53 * Math.cos(a) + 9,
        y = -65 + 14 * Math.pow(j / 6, 2)
      const beard = cheek(white, [
        [x, y + 13, z, 8],
        [x, y, z + 6, 11],
        [x - 2, y - 7, z + 8, 11],
        [x - 3, y - 18 + 2 * Math.sin(j * 3.68), z + 3, 5],
        [x - 6, y - 25, z - 1],
      ])
      beard.userData.slot = 'beard'
    }
    for (let k = 0; k < 3; k++)
      bead(head, 'beard', s * (65 + k * 8), -40 + 6 * k, 45 - k * 8, 12, 24, 13, 'velvet', -0.67 * s)
    const c = set(shoulder(s), s * 18, 13, 0, -0.24 * s)
    bead(c, iron, 0, 0, 0, 41, 22, 45, 'enamel')
    stripe(c, -4, 41, steel, 5.06, 0, 'pearl')
    cog(set(c, s * 15, 0, 41, 0, 0.473 * s), 15, gilt, 7)
    const shield = set(c, s * 23, -6, 22, 0.06 * s, 0.886 * s)
    seal(
      shield,
      0x463766,
      [
        [-32, 4],
        [-18, 18],
        [18, 18],
        [32, 4],
        [33, -23],
        [0, -29],
        [-33, -24],
      ],
      3,
      'enamel',
      1.77,
    )
    cog(set(shield, 0, -4, 5), 16, gilt, 7)
    const glove = fore(s)
    stripe(glove, -22, 34, steel, 8.75, 0, 'pearl')
    stripe(glove, -31, 32, slate, 3.56, 0, 'leather')
    const plate = set(knee(s), 0, -11, 28, 0.08 * s)
    slab(plate, steel, 0, 0, 0, 64, 46, 19, 7, 'pearl')
    slab(plate, 0x766089, 0, 0, 10, 48, 36, 11, 5)
    for (const a of sides) stud(plate, 20 * a, 3, 16, gilt, 3.49)
    sock(boot(s), s, 0x75314b)
  }
  canisters(body, -1, 0xb465df)
}
export const forgeDetails = {
  24: hammer,
  25: stoker,
  26: weld,
  27: clockwork,
  28: kitten,
  29: digger,
  30: flame,
  31: fuel,
}
