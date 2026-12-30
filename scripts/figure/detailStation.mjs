// Named passengers in the original depot and the first passenger car.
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
  chain,
  stripe,
  buckle,
  doubleBow,
  wisp,
  epaulet,
  sock,
} from './finery.mjs'
import { pendant } from './dynasty.mjs'
import { vamp } from './gearBoot.mjs'

function salvage({ body, head, boot, shoulder }) {
  // Worn goggles, two spare drivers and a honeycomb sewn to the courier bag.
  for (const s of sides) {
    wisp(head, s, s === 1 ? 0 : 1)
    const tab = set(head, s * 96, 79, 62, -0.38 * s, 0.77 * s, -0.29)
    slab(tab, leather, 0, 0, 0, 22, 26, 10, 3)
    buckle(set(tab, 1, 0, 8), 19, 24)
    const b = boot(s)
    sock(b, s, 'accent')
    const welt = Array.from({ length: 17 }, (_, i) => vamp(s, (i - 8) / 9, 0.62 - 0.29 * ((i - 8) / 8) ** 2))
    cord(b, 0xffe6a9, welt, 1.36, 'leather', 19)
    for (let i = -2; i <= 2; i++)
      stud(b, ...vamp(s, 0.29 * i, 0.38 - 0.047 * i * i), leather, 1.68, 'leather')
    const a = shoulder(s)
    stripe(a, -13, 29, pearl, 3)
    stripe(a, -19, 29.2, pearl, 1.31)
    const pouch = set(body, s * 91, 304, 53, 0.08 * s, 0.98 * s)
    slab(pouch, cocoa, -1, -11, -3, 39, 9, 10, 3)
    for (let j = 0; j < 6; j++) stud(pouch, j * 6 - 16, -11, 2, gilt, 1.76)
    for (let j = 0; j < 2; j++) {
      const wrench = set(body, s * (76 + 12 * j), 316, -42 - 9 * j, -0.13 * s, 0.75 * s)
      const tone = j ? slate : leather
      cord(
        wrench,
        tone,
        [
          [0, -29, 0],
          [0, 28 + j * 8, 0],
        ],
        5,
        'leather',
        6,
      )
      ring(wrench, steel, 0, 34 + j * 8, 0, 10, 4.5, 'pearl', 10)
      ring(wrench, 0x654435, 0, 34 + j * 8, 0, 6.02, 1.12, 'leather', 10)
      for (let i = 0; i < 3; i++) bead(wrench, 0xd8964f, 0, 4 - i * 6, 0, 6, 1.54, 6, 'leather')
    }
  }
  const badge = set(body, -65, 323, 81, 0.019, -0.543)
  chain(
    badge,
    [
      [0, 0, 0],
      [-11, -26, 1],
      [-1, -39, 5],
      [18, -41, 5],
    ],
    gilt,
    1.31,
    17,
  )
  rosette(set(badge, 17, -41, 6), honey, 11, cocoa, 7)
  slab(body, leather, 1, 359, -111, 64, 43, 16, 6)
  for (let j = 0; j < 3; j++) {
    const f = set(body, -16 + j * 17, 352 + (j % 2) * 15, -121, 0, Math.PI)
    bead(f, cocoa, 0, 0, -3, 10, 10, 4, 'leather', 0, 0, 0, 8)
    ring(f, honey, 0, 0, 0, 10, 2.12, 'gold', 6)
    stud(f, 0, 0, 1, gilt, 4.6)
  }
  const h = brush(head, -1, 4)
  h(light, [
    [34, 108, 26, 4],
    [49, 92, 69, 4],
    [62, 51, 79, 3.8],
    [77, 37, 74, 2],
    [83, 39, 66],
  ])
  h(silk, [
    [90, 51, 41, 7],
    [106, 19, 39, 9],
    [129, 5, 28, 8],
    [143, 4, 15, 6],
    [165, 29, 7],
  ])
}
function armour({ body, head, shoulder, fore, boot, knee }) {
  const ice = 0x56faff
  // Embossed shield. The facets of the light guide refract at different angles.
  const a = set(body, 0, 387, 96, 0, 0, -0.026)
  const outline = [
    [0, 45],
    [47, 26],
    [42, -10],
    [31, -32],
    [0, -53],
    [-31, -32],
    [-42, -10],
    [-47, 26],
  ]
  for (const [n, z, c, k] of [
    [1.06, -13, steel, 'pearl'],
    [0.884, -10, cobalt, 'enamel'],
    [0.752, -6, 0x00cbeb, 'lamp'],
    [0.59, -4, 0x135580, 'glass'],
    [0.47, -1, ice, 'lamp'],
  ]) {
    seal(
      set(a, 0, 0, z),
      c,
      outline.map(([x, y]) => [x * n, y * n]),
      4,
      k,
      1.38,
    )
  }
  for (const [x, y] of [
    [0, 39],
    [0, -46],
    [-40, 22],
    [40, 22],
    [-36, -12],
    [36, -12],
  ]) {
    stud(a, x, y, -7, slate, 5.79, 'leather')
    stud(a, x, y, -3, ice, 3.83, 'lamp')
  }
  bead(a, white, -11, 10, 5, 4, 10, 2, 'pearl', -0.368)
  // Two impulse capacitors feed a shield on his back. The circular
  // windows keep the cooling fins of the original exoskeleton visible.
  const generator = set(body, 0, 371, -96, 0, Math.PI)
  for (const s of sides) {
    const cell = set(generator, s * 43, 2, -1, 0.071 * s)
    lathe(
      cell,
      slate,
      [
        [-41, 1],
        [-36, 9],
        [34, 10],
        [38, 5],
        [38, 1],
      ],
      'enamel',
      14,
    )
    lathe(
      cell,
      ice,
      [
        [-29, 11],
        [26, 11],
      ],
      'glass',
      16,
    )
    for (const y of [-32, -11, 12, 30]) stripe(cell, y, 11.64, steel, 3.01, 0, 'pearl')
    cord(
      generator,
      cobalt,
      [
        [s * 44, -29, 0],
        [s * 42, -42, 0],
        [s * 22, -48, 0],
        [s * 13, -26, 0],
      ],
      3.58,
      'leather',
      11,
    )
    cord(
      generator,
      steel,
      [
        [s * 43, 29, -1],
        [s * 32, 35, 0],
        [s * 22, 34, -3],
      ],
      3.16,
      'pearl',
      8,
    )
  }
  ring(generator, steel, 0, 0, 2, 31, 3.64, 'pearl', 8)
  ring(generator, ice, 0, 0, 5, 28, 1.91, 'lamp', 32)
  for (const [k, z, c, material] of [
    [0.56, 5, cobalt, 'enamel'],
    [0.45, 9, steel, 'pearl'],
    [0.37, 11, ice, 'lamp'],
  ])
    seal(
      set(generator, 0, 3, z),
      c,
      outline.map(([x, y]) => [x * k, y * k]),
      3,
      material,
      0.8,
    )
  const h = brush(head, 1, 3.1)
  h(silk, [
    [37, 87, 25, 14],
    [24, 106, 62, 15],
    [8, 133, 73, 11],
    [-17, 147, 46, 7],
    [-49, 135, 22],
  ])
  h(violet, [
    [34, 82, 9, 14],
    [61, 101, 28, 14],
    [68, 142, 12, 8],
    [55, 162, 7, 4],
    [24, 168, -1],
  ])
  for (const s of sides) {
    const m = shoulder(s)
    const plate = set(m, 22 * s, -5, 11, -0.37 * s, 0.78 * s, -0.46)
    slab(plate, slate, 0, 0, 0, 52, 38, 15, 5, 'enamel')
    slab(plate, steel, 0, 1, 7, 47, 32, 9, 3.71, 'pearl')
    ring(plate, cobalt, 0, 1, 11, 14.6, 2.96, 'leather', 12)
    bead(plate, ice, 0, 1, 13, 11.6, 11.2, 5, 'lamp')
    for (const x of sides) stud(plate, x * 18, 2, 11, slate, 2.41, 'leather')
    const arm = fore(s)
    stripe(arm, -17, 31.4, slate, 4)
    stripe(arm, -18, 34, ice, 1.8, 0, 'lamp')
    for (const d of [knee(s), boot(s)]) {
      const pack = set(d, 29 * s, -14, 16, -s * 0.083, 1.138 * s)
      slab(pack, cobalt, 0, 0, 0, 31, 29, 13, 4)
      for (let j = -1; j < 2; j++) slab(pack, j === 0 ? ice : steel, 0, j * 7, 8, 17, 3.98, 2.41, 0.8, 'lamp')
    }
    const lens = set(head, 79 * s, -1, 82, 0.099, 0.288 * s)
    ring(lens, steel, 0, 3, 2, 5.87, 1.24, 'gold', 14)
    stud(lens, 0, 3, 4, ice, 4.8, 'lamp')
  }
}
function rockets({ body, head, shoulder, fore, boot }) {
  const knot = set(head, -27, 146, -9, 0.178, -0.042, -0.241)
  star(set(knot, 0, 4, 19), 11, gilt, white)
  for (const s of sides) {
    const h = brush(head, s, 3.64)
    h(silk, [
      [62, 66, 43, 9],
      [82, 25, 71, 16],
      [90, 4, 67, 10],
      [86, -25, 73, 7],
      [64, -36, 74],
    ])
    h(light, [
      [72, 44, 72, 6],
      [85, 21, 84, 5],
      [86, -8, 81, 4],
      [76, -28, 79],
    ])
    const cup = set(head, 144 * s, -7, 5, 0, 1.57 * s)
    ring(cup, 0xed4550, 0, 0, 0, 25.8, 3.37, 'lamp', 32)
    star(set(cup, 0, 0, 2), 14.2, gilt, rouge)
    for (let i = 0; i < 4; i++) stud(cup, (i - 1.5) * 7, -14, 1, steel, 1.57)
    const patch = set(shoulder(s), s * 21, -17, 20, 0.22 * s, 0.849 * s)
    slab(patch, 0x872c3e, 0, 0, 0, 34, 36, 8, 4)
    star(set(patch, 0, 1, 5), 15.84, gilt, 0xffdf51)
    stripe(fore(s), -38, 30.2, rouge, 3.08)
    sock(boot(s), s, rouge, 1)
  }
  const clasp = set(body, -77, 295, 54, 0.26, -0.78)
  chain(
    clasp,
    [
      [0, 15, 0],
      [-18, -9, 8],
      [7, -23, 8],
      [29, 7, 0],
    ],
    steel,
    1.28,
    17,
  )
  star(set(clasp, -1, -32, 11, 0.18), 14.3, gilt, rouge)
  for (const s of sides) {
    const rack = set(body, 37 * s, 379, -83, 0.088 * s, 0.18 * s)
    lathe(
      rack,
      white,
      [
        [-54, 1],
        [-54, 16],
        [38, 16],
        [46, 14],
        [60, 1],
      ],
      'enamel',
      18,
    )
    lathe(
      rack,
      rouge,
      [
        [28, 17],
        [43, 16],
        [58, 9],
        [68, 1],
      ],
      'leather',
      18,
    )
    for (const y of [-32, 11]) stripe(rack, y, 17.6, slate, 4.59)
    star(set(rack, 0, -7, -17, 0, Math.PI), 12, gilt, rouge)
  }
}
function clinic({ head, body, shoulder, boot }) {
  for (const s of sides) {
    wisp(head, s, 1, 26)
    doubleBow(set(head, 115 * s, 35, 29, -s * 0.419, s * 0.62), 'accent', pearl, 0.674)
    sock(boot(s), s, 'scarf', 2)
    const m = set(shoulder(s), s * 22, -11, 21, 0, 0.706 * s)
    bead(m, 'accent', 0, 0, 0, 17.6, 17.6, 5, 'enamel')
    slab(m, white, 0, 0, 4, 21, 6.54, 3, 1.25, 'pearl')
    slab(m, white, 0, 0, 4, 6.54, 21, 3.1, 1.35, 'pearl')
    const box = set(body, 92 * s, 309, 46, -0.181 * s, 0.816 * s)
    for (const d of sides) {
      const amp = set(box, d * 8, 0, 1)
      lathe(
        amp,
        d > 0 ? 'scarf' : 'accent',
        [
          [-20, 1],
          [-18, 6],
          [13, 6],
          [15, 4],
          [17, 4],
        ],
        'glass',
        14,
      )
      lathe(
        amp,
        steel,
        [
          [16, 6.7],
          [23, 6.7],
          [23, 1],
        ],
        'pearl',
        12,
      )
      slab(amp, white, 0, -2, 5.8, 9.3, 13, 1.61, 0.43, 'cloth')
      stud(amp, 0, -1, 6.6, rouge, 2.6, 'enamel')
    }
  }
  // Bandage rolls, enameled catches and the heart charm on her first-aid kit.
  const caseback = set(body, 0, 372, -78, 0, Math.PI)
  for (const s of sides) {
    const holder = set(caseback, 57 * s, -1, 7, -0.038 * s)
    lathe(
      holder,
      pearl,
      [
        [-33, 2],
        [-32, 10],
        [-30, 13],
        [30, 13],
        [32, 11],
        [32, 2],
      ],
      'cloth',
      16,
    )
    for (const y of [-27, -21, -18, 18, 21, 27]) stripe(holder, y, 13.12, 0xd5ecea, 1.1)
    stripe(holder, 0, 13.52, 'scarf', 7.25)
    const catchplate = set(caseback, 33 * s, -2, 31)
    for (const y of [-29, 29]) {
      slab(catchplate, 'accent', 0, y, 0, 15, 17, 6, 2.1, 'leather')
      stud(catchplate, 0, y, 4, gilt, 3.23)
    }
  }
  chain(
    caseback,
    [
      [36, 25, 32],
      [46, 9, 36],
      [55, -2, 27],
      [68, -6, 19],
      [66, -24, 19],
    ],
    gilt,
    1.21,
    15,
  )
  const charm = set(caseback, 65, -33, 19, -0.18)
  const heart = [
    [-11, 2],
    [-12, 7],
    [-9, 12],
    [-5, 13],
    [0, 9],
    [5, 13],
    [10, 11],
    [12, 7],
    [11, 2],
    [0, -9],
  ]
  seal(charm, white, heart, 2, 'pearl', 1.52)
  seal(
    set(charm, 0, 1, 2),
    0xff7695,
    heart.map(([x, y]) => [x * 0.84, y * 0.8]),
    2,
    'enamel',
    1,
  )
  // The doctor carries a stethoscope over the high collar.
  cord(
    body,
    0x3a847a,
    [
      [-43, 433, 16],
      [-47, 394, 66],
      [-39, 352, 82],
      [3, 337, 81],
      [48, 391, 62],
      [38, 438, 20],
    ],
    3.2,
    'leather',
    24,
  )
  const st = set(body, -34, 362, 82, 0.07, -0.384)
  ring(st, steel, 0, 0, 0, 14.5, 3.37, 'pearl')
  bead(st, 0x4a6258, 0, 0, 0, 12, 12, 3, 'enamel')
  stud(st, 0, 0, 4, 'scarf', 7.5, 'glass')
}
function mechanic({ body, head, boot, shoulder }) {
  for (const s of sides) {
    const h = brush(head, s, 3.43)
    h(violet, [
      [52, 68, 17, 18],
      [75, 43, 54, 16],
      [91, 21, 63, 15],
      [115, 12, 54, 8],
      [129, 21, 44],
    ])
    h(silk, [
      [106, 24, 24, 8],
      [107, -1, 24, 13],
      [121, -13, 31, 11],
      [146, -8, 24, 6],
      [151, 13, 20],
    ])
    const tools = set(body, 94 * s, 327, 33, 0.116 * s, 1.078 * s)
    for (let i = -1; i < 2; i++) {
      const t = set(tools, 14 * i, -2, 1, i * 0.14)
      const c = i === 0 ? 0xfbb52d : steel
      cord(
        t,
        slate,
        [
          [0, -28, 0],
          [0, 29 + i * 4, 0],
        ],
        4.71,
        'leather',
        5,
      )
      if (i === 0) slab(t, c, 0, 19, 0, 16, 37, 16, 4, 'enamel')
      else ring(t, c, 0, 33 + i * 4, 0, 8, 3.6, 'pearl', 8)
    }
    slab(tools, leather, 0, -5, 6, 48, 27, 12, 3.7)
    buckle(set(tools, 0, -6, 13), 17, 16)
    for (const k of [-22, -11]) stripe(shoulder(s), k, 29.1, pearl, k === -22 ? 1.81 : 4.21)
    sock(boot(s), s, leather, 0)
  }
  const roll = set(body, 0, 370.5, -75.9, 0, Math.PI, 0.156)
  for (const s of sides) {
    const driver = set(roll, 53 * s, 0, 30, -s * 0.139, 0.114 * s)
    lathe(
      driver,
      steel,
      [
        [-37, 1],
        [-32, 4.4],
        [31, 4.4],
        [31, 1],
      ],
      'pearl',
      12,
    )
    if (s > 0) {
      ring(driver, steel, 0, 40, 0, 11, 3.89, 'pearl', 10)
      ring(driver, leather, 0, 40, 0, 6.87, 1.45, 'leather', 6)
    } else {
      slab(driver, honey, 0, 32, 0, 21, 36, 20, 6, 'enamel')
      for (const x of [-6, 0, 6]) slab(driver, leather, x, 32, 9.49, 2.23, 22, 2, 0.8, 'leather')
    }
    slab(driver, cocoa, 0, -7, 6, 22.8, 37, 14, 4)
    buckle(set(driver, 0, -3, 14), 16, 15)
  }
  const cog = set(roll, 0, 5, 56)
  for (let j = 0; j < 10; j++) {
    const f = set(cog, 0, 0, 0, (j * tau) / 10)
    slab(f, honey, 0, 18, 1, 6.24, 8.46, 5.7, 1.16, 'gold')
    if (j % 2 === 0)
      cord(
        f,
        steel,
        [
          [0, 2, 0],
          [0, 16, 0],
        ],
        1.68,
        'pearl',
        3,
      )
  }
  ring(cog, honey, 0, 0, 1, 14.76, 3.44, 'gold', 21)
  stud(cog, 0, 0, 1, steel, 6.92, 'pearl')
  stud(cog, 0, 0, 6, slate, 3.21, 'enamel')
  const gear = set(head, 95, 97, 90, 0.117, 0.627, -0.25)
  ring(gear, slate, 0, 0, 0, 17.6, 5.75, 'leather')
  ring(gear, steel, 0, 0, 6, 17.3, 4.6, 'pearl', 9)
  stud(gear, 0, 0, 7, honey, 9.41)
}
function lantern({ body, head, shoulder, boot }) {
  const p = set(head, -61, 15, 72, -0.06, -0.316)
  doubleBow(p, 'scarf', honey, 0.624)
  for (const s of sides) {
    wisp(head, s, 0)
    const ear = set(head, s * 86, -36, 69)
    ear.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(ear, 0, 0, 0, gilt, 5)
    pendant(ear, 22, 0xb683ff)
    epaulet(shoulder(s), s, 'coat', gilt, 8)
    const b = set(boot(s), 0, -21, 39)
    slab(b, 'coat', 0, 20, -7, 16, 54, 14, 4)
    for (const y of [0, 20, 40]) stud(b, 0, y, 0, gilt, 5.52)
  }
  const belt = set(body, -84, 312, 52, 0.066, -0.867)
  chain(
    belt,
    [
      [0, -7, 1],
      [14, -26, 12],
      [47, -33, 16],
      [70, 0, 9],
    ],
    gilt,
    1.43,
    19,
  )
  star(set(belt, 29, -42, 17, 0.121), 13, gilt, 0xa362ea)
}
export const stationDetails = { 0: salvage, 1: armour, 2: rockets, 3: clinic, 4: mechanic, 5: lantern }
