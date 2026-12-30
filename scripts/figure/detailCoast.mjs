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
  rosette,
  lapel,
  chain,
  stripe,
  buckle,
  doubleBow,
  plaitTip,
  fleece,
  whiskers,
  wisp,
  epaulet,
  sock,
  hoodie,
} from './finery.mjs'
import { sextantCloak, courierRoll } from './mantles.mjs'
import { pendant, phoenixWing } from './dynasty.mjs'
const amber = 0xf09d33,
  sky = 0x8aeaef,
  lilac = 0xaa85ff

export function canisters(body, s, c = sky, offset = 0) {
  const rack = set(body, s * 93, 314, 39, -s * 0.128, s * 0.912)
  slab(rack, slate, 0, 0, 1, 42, 47, 19, 5)
  for (const dir of sides) {
    const vial = set(rack, 10.6 * dir, 3 + offset * dir, 12)
    lathe(
      vial,
      c,
      [
        [-25, 1],
        [-24, 8],
        [-17, 9],
        [20, 9],
        [24, 7],
        [24, 1],
      ],
      'glass',
      15,
    )
    for (const y of [-20, 18]) {
      lathe(
        vial,
        steel,
        [
          [y - 6, 7],
          [y - 4, 10],
          [y + 4, 10],
          [y + 6, 7],
        ],
        'pearl',
        13,
      )
      stripe(vial, y + 1, 10.1, cobalt, 1.52)
    }
    bead(vial, white, -2, 1, 8, 1.79, 11.2, 1.81, 'lamp')
    stud(vial, 0, 25, 0, gilt, 4)
  }
}

export function cold(p, r, c = sky) {
  const f = set(p)
  f.scale.setScalar(r / 24)
  for (let j = 0; j < 6; j++) {
    const a = set(f, 0, 0, 0, (tau * j) / 6)
    cord(
      a,
      white,
      [
        [0, 0, 0],
        [0, 22, 0],
      ],
      3.97,
      'pearl',
      5,
      7,
    )
    cord(
      a,
      c,
      [
        [0, 0, 3],
        [0, 22, 3],
      ],
      1.96,
      'lamp',
      5,
      6,
    )
    cord(
      a,
      white,
      [
        [-6, 18, 2],
        [0, 13, 2],
        [6, 18, 2],
      ],
      2.19,
      'pearl',
      6,
    )
    stud(a, 0, 23, 2, c, 3.21, 'glass')
  }
  stud(f, 0, 0, 5, c, 5.71, 'glass')
}
function bread({ body, head, boot }) {
  const olive = 0x6e8146
  const badge = set(head, 0, 79, 126, -0.067, 0, -0.44)
  const bandAt = (i) => [133 * Math.sin(i * 0.135), 77 - i * 1.7, 119 * Math.cos(i * 0.135)]
  cord(
    head,
    olive,
    Array.from({ length: 9 }, (_, i) => bandAt(i - 4)),
    3.4,
    'velvet',
    25,
  )
  for (let i = -4; i <= 4; i++) stud(head, ...bandAt(i), gilt, 2.76)
  lapel(badge, olive, white)
  rosette(set(head, 59, 72, 118, -0.118, 0.41, -0.13), white, 16, honey, 5)
  doubleBow(set(head, 92, 67, 96, -0.482, 0.61, -0.426), olive, pearl, 0.756)
  for (const s of sides) {
    wisp(head, s, 2)
    doubleBow(plaitTip(head, s), olive, white, 0.785)
    sock(boot(s), s, leather)
  }
  const pocket = set(body, 36, 306, 72, -0.087, 0.284)
  slab(pocket, 0xffe8c8, 0, -12, 7, 55, 41, 13, 3, 'cloth')
  for (const i of sides) {
    const t = set(pocket, i * 9, 0, 0, -i * 0.22)
    cord(
      t,
      gilt,
      [
        [0, -7, 0],
        [0, 24, 0],
      ],
      2.88,
      'gold',
      6,
    )
    if (i === 1) for (const k of sides) ring(t, honey, k * 6, 29, 1, 6.9, 2.05, 'gold', 12)
    else
      for (let j = -2; j <= 2; j++)
        cord(
          t,
          steel,
          [
            [0, 15, 0],
            [j * 4, 25, 0],
            [j * 3, 33, 0],
            [0, 37, 0],
          ],
          1.32,
          'pearl',
          10,
        )
  }
  for (let i = 0; i < 4; i++) slab(pocket, olive, -16 + i * 5, -11, 15, 2.4, 35, 1.93, 0.63, 'cloth')
}
function snow({ body, head, shoulder, boot }) {
  for (const s of sides) {
    const phone = set(head, 128 * s, -5, 68, 0, s * 0.48)
    bead(phone, white, 0, 0, -23, 27, 28, 32, 'cloth')
    const h = brush(head, s, 3.33)
    for (let j = 0; j < 3; j++)
      h(j ? silk : violet, [
        [92, 13, -14, 12],
        [104 + j * 7, -36, -20, 17],
        [121 + j * 7, -74, -27, 20],
        [108 + j * 6, -113, -21, 16],
        [99 + j * 9, -147, 8, 12],
        [115 + j * 8, -173, 0, 8],
        [146 + j * 8, -181, -4],
        [165 + j * 6, -151, -11],
      ])
    wisp(head, s, 1, 9)
    cold(phone, 27, 0x208ecc)
    pendant(set(phone, 0, -22, 0), 30, 0x1489da)
    cold(set(shoulder(s), 20 * s, -12, 23, 0, 0.74 * s), 14, 0x247ec8)
    sock(boot(s), s, 'accent', 3)
  }
  const w = brush(head, -1)
  w(silk, [
    [-32, 123, 32, 9],
    [-5, 151, 33, 9],
    [34, 165, 20, 6],
    [53, 145, 30, 4],
    [44, 128, 46],
  ])
  canisters(body, -1, 0x71efff)
  hoodie(body, 0x6791d1, true)
}
function dynamo({ body, head, shoulder, fore, boot }) {
  const bolt = (g) =>
    seal(
      g,
      honey,
      [
        [-16, 1],
        [1, 21],
        [12, 18],
        [3, 5],
        [16, 7],
        [-7, -22],
        [-2, -3],
      ],
      5,
      'gold',
      1.17,
    )
  // A porcelain high-voltage insulator on either side, linked by a
  // single copper winding that terminates under the lightning emblem.
  const power = set(body, 0, 371, -97, 0, Math.PI)
  for (const s of sides) {
    const fuse = set(power, 47 * s, 0, -3, -s * 0.126)
    lathe(
      fuse,
      cobalt,
      [
        [-40, 1],
        [-38, 11],
        [21, 11],
        [27, 7],
        [47, 7],
        [50, 1],
      ],
      'enamel',
      15,
    )
    for (const y of [14, 21, 28, 35]) stripe(fuse, y, 13.7, white, 2.33, 0, 'pearl')
    for (const y of [-37, 5, 42]) stripe(fuse, y, y > 22 ? 8 : 12, steel, 3.1, 0, 'pearl')
    stud(fuse, 0, 50, 0, honey, 6.33)
    const wire = Array.from({ length: 86 }, (_, k) => {
      const a = (k * tau * 7) / 85
      return [s * 12.41 * Math.sin(a), -31 + (34 * k) / 85, 12.41 * Math.cos(a)]
    })
    cord(fuse, 0xef8736, wire, 1.87, 'gold', 90, 6)
    cord(
      power,
      0xfcb542,
      [
        [s * 50, 47, -4],
        [s * 36, 52, -2],
        [s * 24, 41, 2],
        [s * 19, 28, 2],
      ],
      2.73,
      'gold',
      16,
    )
    cord(
      power,
      slate,
      [
        [s * 42, -32, 1],
        [s * 27, -45, 4],
        [s * 13, -32, 4],
      ],
      4.32,
      'leather',
      15,
    )
  }
  bead(power, slate, 0, 0, 1, 34, 32, 8, 'enamel')
  ring(power, steel, 0, 0, 1, 32, 3.8, 'pearl', 12)
  ring(power, honey, 0, 0, 6, 27, 2.31, 'lamp', 30)
  bolt(set(power, 0, 0, 9))
  const gear = set(head, 88, 77, 90, -0.279, 0.57, -0.286)
  bead(gear, cocoa, 0, 0, 1, 23, 23, 5, 'leather')
  ring(gear, gilt, 0, 0, 2, 24, 4.67, 'gold', 10)
  for (let i = 0; i < 8; i++)
    stud(gear, 24 * Math.cos((tau * i) / 8), 24 * Math.sin((tau * i) / 8), 4, steel, 2.7, 'pearl')
  bolt(set(gear, 0, 0, 6))
  const hair = brush(head, 1, 3.3)
  hair(silk, [
    [4, 112, 11, 14],
    [-25, 144, 28, 17],
    [-45, 174, 16, 13],
    [-68, 186, -11, 7],
    [-102, 177, -20],
  ])
  hair(light, [
    [-18, 137, 24, 9],
    [-21, 167, 11, 10],
    [4, 181, 0, 7],
    [33, 176, -19],
  ])
  cord(
    head,
    0x342d66,
    [
      [-39, 94, 81],
      [-55, 72, 86],
      [-59, 42, 83],
      [-54, 27, 87],
    ],
    7.31,
    'velvet',
    18,
  )
  for (const s of sides) {
    const p = set(shoulder(s), 24 * s, -17, 21, 0, 0.827 * s)
    bolt(p)
    stripe(fore(s), -31, 31, amber, 4.56)
    sock(boot(s), s, honey)
  }
  // A pair of linked hoops hangs from one post.
  cord(
    head,
    gilt,
    [
      [69, -26, 47],
      [82, -29, 58],
      [91, -32, 62],
    ],
    2.61,
    'gold',
    7,
  )
  stud(head, 91, -32, 62, honey, 4.15)
  for (let i = 0; i < 2; i++) ring(head, gilt, 91 + i * 9, -41 + i * 6, 62, 8.91, 2.55)
  canisters(body, 1, 0x54cdf9)
}
function mail({ head, body, fore, boot }) {
  courierRoll(body)
  const pin = set(head, 16, 116, 115, -0.244, 0, -0.214)
  ring(pin, gilt, 0, 0, 0, 18, 4.84)
  lapel(pin, 0x28392e, pearl, 4)
  const h = brush(head, 1, 3.1)
  h(violet, [
    [-91, 61, 1, 8],
    [-111, 105, 4, 8],
    [-108, 149, -9, 11],
    [-82, 179, -16, 10],
    [-28, 200, -21, 6],
    [0, 187, -18],
  ])
  for (const s of sides)
    h(silk, [
      [85 * s, 13, 46, 9],
      [106 * s, 33, 43, 15],
      [132 * s, 42, 32, 11],
      [146 * s, 59, 13, 7],
      [147 * s, 69, 1],
    ])
  const tie = set(body, 0, 417, 45)
  for (const s of sides) {
    const half = set(tie, 4 * s, 1, 6, 0, 0.182 * s)
    seal(
      half,
      white,
      [
        [0, 6],
        [11 * s, -15],
        [33 * s, 6],
        [27 * s, 17],
      ],
      3,
      'cloth',
      2,
    )
    cord(
      body,
      gilt,
      [
        [s * 66, 436, 24],
        [s * 57, 440, 36],
        [s * 29, 428, 49],
        [s * 18, 382, 63],
      ],
      1.94,
      'gold',
      17,
    )
    for (let i = 0; i < 4; i++) stud(body, s * (15 + 3.3 * i), 339 - 17 * i, 69 + 2 * i, gilt, 3.46)
  }
  seal(
    tie,
    0x254230,
    [
      [-10, 0],
      [-4, -8],
      [-11, -49],
      [0, -54],
      [11, -46],
      [5, -8],
      [10, 0],
      [0, 8],
    ],
    9,
    'velvet',
  )
  const bag = set(body, -91, 319, 31, 0.12, -1.09)
  const post = set(bag, 0, 11, 8, -0.16)
  slab(post, pearl, 0, 12, 0, 54, 37, 6, 1.78, 'cloth')
  cord(
    post,
    0xcd7652,
    [
      [-27, 28, 3],
      [0, 11, 3],
      [27, 28, 3],
    ],
    1.73,
    'velvet',
    7,
  )
  stud(post, 0, 12, 4, rouge, 6, 'enamel')
  slab(bag, leather, 0, -12, 17, 71, 42, 24, 5)
  slab(bag, 0x96583a, 0, -5, 28, 73, 26, 7, 3.1)
  buckle(set(bag, 0, -8, 34), 18, 14)
  for (const s of sides) {
    wisp(head, s, 2, -8)
    stripe(fore(s), -25, 32, amber, 3.2)
    sock(boot(s), s, leather)
  }
}
function pink({ body, head, fore, boot }) {
  const shade = 0xcb4970
  const mitten = set(body, -88, 303, 48, 0.12, -0.93)
  slab(mitten, pearl, 0, 0, 0, 62, 38, 37, 4.5)
  slab(mitten, pearl, 0, 9, 18, 63, 26, 8, 4.5)
  buckle(set(mitten, 0, 0, 24))
  const h = brush(head, 1, 3.18)
  h(silk, [
    [-6, 90, 17, 11],
    [-25, 121, 17, 10],
    [-52, 159, 5, 7],
    [-34, 183, -1, 6],
    [2, 187, -8, 5],
    [34, 155, -21],
  ])
  for (const s of sides) {
    const g = set(head, 115 * s, 26, 43, 0, 0.494 * s)
    const wing = set(head, 142 * s, -8, 0, 0.04, 1.35 * s)
    ring(wing, gilt, 0, 0, 0, 26, 3.61)
    for (let j = 0; j < 6; j++)
      cord(
        set(wing, 0, 0, 0, (j * tau) / 6),
        gilt,
        [
          [0, 0, 0],
          [0, 25, 0],
        ],
        1.86,
        'gold',
        4,
      )
    stud(wing, 0, 0, 0, gilt, 6.77)
    fleece(fore(s), 29, -35, 7)
    phoenixWing(g, s, 0.449)
    doubleBow(set(head, 128 * s, 85, 0, 0.329 * s, 0.52 * s), shade, white, 0.48)
    sock(boot(s), s, shade, 1)
    stripe(fore(s), -31, 30.81, white, 4.1)
  }
  cord(
    head,
    cocoa,
    [
      [122, -16, 41],
      [117, -34, 76],
      [101, -51, 86],
      [61, -54, 94],
    ],
    3.71,
    'leather',
    16,
  )
  bead(head, 0x573343, 56, -54, 95, 13, 9, 11, 'enamel')
  for (let j = 0; j < 3; j++) {
    const a = (j - 1) * 0.46
    cord(
      body,
      shade,
      [
        [77 * Math.sin(a), 467, 62 * Math.cos(a)],
        [92 * Math.sin(a + 0.066), 450, 74 * Math.cos(a + 0.066)],
        [79 * Math.sin(a + 0.101), 426, 63 * Math.cos(a + 0.101)],
      ],
      5.3,
      'cloth',
      10,
    )
  }
}
function scope({ head, body, shoulder, boot }) {
  sextantCloak(body)
  // The brass wheel sits on a leather rosette stitched to the beret.
  // Its central pin passes through the sloping band behind the feather.
  const g = set(head, -43, 93, 108, 0.117, -0.412)
  bead(g, leather, 0, 1, -1, 16, 17, 11, 'leather')
  ring(g, gilt, 0, 0, 4, 15.8, 1.6, 'gold', 21)
  for (let j = 0; j < 2; j++) {
    const f = set(g, 0, 5, 13, -0.43 + j * 0.095)
    for (let k = 0; k < 5; k++)
      bead(
        f,
        j ? gilt : 0xffdc8d,
        (j ? 1 : -1) * (7 + k),
        k * 14 + 18,
        -k * 3,
        8 + k * 0.48,
        23 - k * 0.99,
        3.7,
        'gold',
        j ? -0.419 : 0.419,
      )
    stud(f, 0, 10, 6, honey, 4.4)
    cord(
      f,
      white,
      [
        [0, -7, 5],
        [3, 31, 5],
        [6, 69, 3],
      ],
      1.41,
      'pearl',
      13,
    )
  }
  bead(g, leather, 0, 0, 10, 18, 18, 10, 'leather')
  ring(g, gilt, 0, 0, 21, 19, 3.5, 'gold', 23)
  for (let i = 0; i < 7; i++) {
    const q = set(g, 0, 0, 21, (tau * i) / 7)
    cord(
      q,
      gilt,
      [
        [0, 0, 0],
        [0, 23, 0],
      ],
      2.3,
      'gold',
      6,
    )
    stud(q, 0, 23, 0, gilt, 3.4)
  }
  stud(g, 0, 0, 22, gilt, 6.4)
  const shawl = set(body, 0, 433, 58)
  seal(
    shawl,
    0x174855,
    [
      [-48, 10],
      [-24, -18],
      [-4, -34],
      [29, -28],
      [59, 16],
      [0, 14],
    ],
    5,
    'velvet',
    3,
  )
  for (let i = 0; i < 3; i++)
    cord(
      shawl,
      0xd7a25c,
      [
        [20 + i * 6, 15, 10],
        [15 + i * 6, 1, 9],
        [2 + i * 6, -15, 9],
      ],
      1.52,
      'gold',
      10,
    )
  buckle(set(shawl, 23, 0, 12, 0.46), 17, 18)
  for (const s of sides) {
    const h = brush(head, s)
    for (let k = 0; k < 3; k++)
      h(k ? violet : light, [
        [59, 47, 52, 8],
        [77, 28 - k * 4, 58, 14],
        [96, 17 - k * 11, 58 - 10 * k, 17.2],
        [124, 18 - k * 20, 37, 14],
        [143, 33 - k * 23, 16, 7],
        [151, 50 - k * 25, 0],
      ])
    const b = boot(s)
    lapel(set(b, 0, 17, 36, 0.07), 0x392940, 0x85a4ce, 4)
    const a = set(shoulder(s), s * 23, -13, 21, 0, 0.85 * s)
    lapel(a, 0x283959, pearl, 4)
  }
  chain(body, [
    [-73, 312, 52],
    [-38, 287, 72],
    [-18, 284, 81],
    [0, 308, 77],
  ])
}
function buoy({ head, body, fore, boot }) {
  whiskers(head)
  hoodie(body, 0x34252a)
  for (const s of sides) {
    const p = set(head, 41 * s, 12, 83, s * 0.21, 0.228 * s)
    bead(p, 'beard', 0, 12, 1, 25, 6.83, 4, 'velvet', s * 0.05)
    const band = fore(s)
    stripe(band, -32, 31, pearl, 5.19)
    sock(boot(s), s, honey)
  }
  const c = set(body, -67, 351, 53, 0.124, -0.534)
  for (let i = 0; i < 4; i++) ring(c, 0xf4d08c, 0, -6 * i, 6, 23, 2.54, 'velvet', 21, -0.078 * i, 0.19)
  buckle(set(c, -19, -19, 13))
}
function diving({ head, body, shoulder, boot }) {
  for (const s of sides) {
    wisp(head, s, 1, 39)
    const tail = brush(head, s, 3.47)
    tail(light, [
      [102, 36, 17, 11],
      [108, -22, 41, 13],
      [129, -59, 23, 12],
      [144, -68, -4, 8],
      [151, -62, -15, 5],
      [151, -44, -21],
    ])
    const a = s === 1 ? 0x41b4bf : 0xfef4db
    cold(set(shoulder(s), 22 * s, -7, 21, 0, 0.793 * s), 14, a)
    const c = set(body, s * 62, 376, -53, 0.127 * s)
    lathe(
      c,
      slate,
      [
        [-51, 2],
        [-42, 21],
        [31, 21],
        [51, 11],
        [51, 4],
      ],
      'leather',
      16,
    )
    cord(
      c,
      cocoa,
      [
        [0, 40, 0],
        [14 * s, 72, 18],
        [24 * s, 64, 63],
        [24 * s, 23, 125],
      ],
      6.67,
      'leather',
      19,
    )
    for (const y of [-23, 19]) stripe(c, y, 21, 'accent', 3.41)
    sock(boot(s), s, 'accent', 3)
  }
  chain(
    head,
    [
      [-109, 69, 21],
      [-113, 37, 56],
      [-88, 22, 89],
      [-63, 39, 91],
    ],
    white,
    2.14,
    20,
  )
  canisters(body, -1, 0x16d9de)
}
function stars({ body, head, shoulder, boot }) {
  for (const s of sides) {
    epaulet(shoulder(s), s, cobalt)
    const tab = set(head, 84 * s, -34, 53)
    tab.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(tab, 0, 0, 0, gilt, 6.52)
    star(set(tab, 0, -11, 0, 0.117), 9, gilt, lilac, 4)
    sock(boot(s), s, cobalt, 1)
  }
  const collar = set(body, 0, 419, 71)
  doubleBow(collar, lilac, pearl, 0.778)
  for (let j = 0; j < 4; j++) {
    const a = (j - 1) * 0.327
    const pin = set(body, 90 * Math.sin(a), 263, 81 * Math.cos(a), j * 0.15, a)
    if (j === 1) {
      cord(
        body,
        gilt,
        [
          [-32, 263, 74],
          [0, 263, 80],
          [32, 263, 74],
        ],
        1.7,
        'gold',
        12,
      )
    }
    star(pin, 7.1, gilt, white, 4)
  }
  const h = brush(head, -1)
  for (const s of sides) {
    h(silk, [
      [71 * s, 37, 52, 9],
      [98 * s, 22, 58, 18],
      [133 * s, 24, 33, 10],
      [145 * s, 46, 18, 5],
      [142 * s, 68, 15],
    ])
    chain(
      body,
      [
        [46 * s, 408, 58],
        [57 * s, 384, 54],
        [66 * s, 376, 49],
        [82 * s, 406, 36],
      ],
      gilt,
      1.57,
    )
  }
  h(light, [
    [24, 94, 26, 12],
    [34, 122, 41, 9],
    [17, 146, 52, 8],
    [-13, 147, 26, 3],
    [-42, 126, 22],
  ])
}
export const coastDetails = {
  6: bread,
  7: snow,
  8: dynamo,
  9: mail,
  10: pink,
  11: scope,
  13: buoy,
  14: diving,
  15: stars,
}
