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
  brush,
  silk,
  light,
  deep,
  honey,
  leather,
  cocoa,
  slab,
  stud,
  rosette,
  chain,
  stripe,
  buckle,
  sock,
  fleece,
} from './finery.mjs'
import { fringe } from './dynasty.mjs'

import { bonnet, welt, dome } from './millinery.mjs'
import { cloth, seam, steps, v, group } from './outfitTailor.mjs'

const wine = 0x941832,
  red = 0xcf1831,
  carmine = 0xe4213e,
  midnight = 0x31253d,
  cloud = 0xfff3d8,
  jade = 0x84dab1,
  leaf = 0x397554,
  emerald = 0x12463d,
  azure = 0x2a5695,
  mandarin = 0xff8e22

// Continuously trace a four-lobed lucky knot. The crossed strands alternate
// in depth so the ribbon stays legible under grazing light and on the back.
function lucky(g, c, scale = 1) {
  const base = set(g)
  base.scale.setScalar(scale)
  const path = Array.from({ length: 72 }, (_, j) => {
    const a = (j * tau) / 72
    const r = 19 + 11 * Math.cos(4 * a)
    return [r * Math.sin(a), r * Math.cos(a), 6 * Math.sin(4 * a)]
  })
  cord(base, c, path, 3.61, 'velvet', 89, 7, true)
  ring(base, gilt, 0, 0, 0, 12, 3.54, 'gold', 18)
  stud(base, 0, 0, 4, c, 8.6, 'enamel')
  stud(base, -2, 2, 10, white, 2.61, 'pearl')
}
function bell(g, r, c = gilt) {
  const n = set(g)
  n.scale.setScalar(r / 20)
  ring(n, gilt, 0, 11, 0, 7, 2.3)
  bead(n, c, 0, -10, 0, 20, 20, 20, 'gold', 0, 0, 0, 21)
  stripe(n, -6, 20, c, 2.61, 0, 'gold')
  bead(n, midnight, 0, -21, 16, 4, 4, 3, 'velvet')
  cord(
    n,
    midnight,
    [
      [0, -22, 16],
      [0, -29, 8],
      [0, -29, -6],
      [0, -22, -16],
    ],
    1.37,
    'velvet',
    13,
  )
}
function brocadeBoot(g, s, c, reverse = false) {
  sock(g, s, c)
  stripe(g, 24, 30, gilt, 2.4, 0, 'gold')
  if (reverse) fleece(g, 26, 27, 6, cloud)
  const front = set(g, 0, -13, 37, 0.117 * s)
  lucky(front, c, 0.387)
  const toe = [
    [-33, -62, 4],
    [-30, -59, 50],
    [-17, -59, 61],
    [0, -59, 64],
    [17, -59, 61],
    [30, -59, 50],
    [33, -62, 4],
  ]
  cord(g, gilt, toe, 2.4, 'gold', 22)
}
function plume(g, s, c, scale = 1) {
  const ribbon = set(g)
  ribbon.scale.setScalar(scale)
  for (let i = 0; i < 3; i++) {
    const l = set(ribbon, s * 21, 0, 0, -s * (0.142 + 0.287 * i), s * (0.07 + 0.093 * i))
    const path = [
      [-15, 9],
      [12, 14],
      [42, -37],
      [37, -81],
      [11, -113],
      [13, -92],
      [-15, -101],
      [6, -59],
      [2, -39],
    ]
    seal(
      l,
      i === 1 ? gilt : c,
      path.map(([x, y]) => [s * x, y]),
      6,
      'velvet',
      2.1,
    )
    cord(
      l,
      gilt,
      path.map(([x, y]) => [s * x, y, 8]),
      2.09,
      'gold',
      31,
      6,
      true,
    )
  }
  lucky(set(ribbon, 0, 0, 11), gilt, 0.713)
}
function dumpling({ body, head, shoulder, fore, boot }) {
  const peony = set(head, -96, 67, 82, 0.144, -0.47, -0.31)
  for (let i = 0; i < 3; i++) {
    const g = set(peony, 0, 0, i * 7, i * 0.43)
    petals(g, [wine, carmine, 0xff6238][i], 36 - 7 * i, gilt, 'velvet', 8 - i)
  }
  petals(set(peony, -36, 18, 3), gilt, 13, red, 'gold', 5)
  petals(set(peony, 32, 6, 16), gilt, 14, red, 'gold', 5)
  fringe(set(peony, -31, -21, 7, -0.36), red, 94)
  for (const s of sides) {
    const q = brush(head, s, 3.33)
    q(light, [
      [31, 89, 25, 13],
      [76, 69, 57, 18],
      [91, 39, 71, 14],
      [122, 21, 59, 11],
      [138, 39, 39, 8],
      [131, 53, 17],
    ])
    q(silk, [
      [67, 13, 32, 14],
      [103, -11, 53, 18],
      [79, -34, 71, 12],
      [77, -56, 67, 11],
      [103, -73, 55, 8],
      [111, -55, 39],
    ])
    const sleeve = set(shoulder(s), 3 * s, -9)
    bead(sleeve, 0xfbb63b, 0, -22, 0, 36, 46, 35, 'velvet', 0.054 * s)
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      petals(
        set(sleeve, 35 * Math.sin(a), -23, 35 * Math.cos(a), i, a),
        i % 2 ? white : red,
        8.32,
        gilt,
        'velvet',
        5,
      )
    }
    fleece(fore(s), 32, -29, 10, white)
    const r = set(body, s * 81, 318, -17, -0.265 * s, s * 0.846)
    plume(r, s, red, 1.211)
    const bucklePin = set(body, s * 71, 302, 71, -0.219 * s, 0.519 * s)
    slab(bucklePin, leather, 0, -6, 0, 41, 41, 18, 6)
    slab(bucklePin, 0x8e5347, 0, 4, 11, 43, 25, 9, 4)
    buckle(set(bucklePin, 0, -3, 16), 15, 17)
    brocadeBoot(boot(s), s, wine)
  }
  const collar = set(body, 0, 425, 7)
  fleece(collar, 77, -3, 10, cloud, 58, 20)
  const hem = group(body, 'hem', 0, 1.081, 0)
  const surface = (u, t, d = 0) => {
    const a = tau * u
    const r = 0.281 + 0.213 * t ** 0.822 + 0.018 * Math.sin(19 * a) * t + d
    return v(r * Math.sin(a), -t * (0.427 + 0.027 * Math.cos(9 * a)), (r - 0.055) * Math.cos(a))
  }
  cloth(hem, red, 95, 12, (u, t) => surface(u, t), { wrapU: true, flip: true }, 'velvet')
  for (const t of [0.82, 0.898])
    seam(
      hem,
      gilt,
      steps(85, (u) => surface(u, t, 0.006)),
      0.007,
      97,
      'gold',
    )
  for (let j = 0; j < 32; j++) {
    const a = (tau * j) / 32
    const p = surface(j / 32, 0.999)
    bead(hem, white, p.x * 300, p.y * 300, p.z * 300, 17.6, 12, 12, 'cloth', 0.084 * j, a, 0.12, 10)
    if (j % 4 === 1) {
      const mark = surface(j / 32, 0.67, 0.017)
      rosette(set(hem, mark.x * 300, mark.y * 300, mark.z * 300, a * 0.38, a, -0.452), gilt, 16, wine, 5)
    }
  }
}
function flautist({ body, head, fore, shoulder, boot, knee }) {
  const collar = set(body, 0, 445, 3)
  lathe(
    collar,
    0xffebc9,
    [
      [-17, 39, 38],
      [-5, 56, 49],
      [14, 52, 48],
      [20, 34, 32],
      [11, 23, 20],
    ],
    'velvet',
    36,
  )
  welt(collar, gilt, -2, 55, 49, 2.6, 'gold')
  const tuft = brush(head, -1, 3.42)
  tuft(silk, [
    [19, 84, -29, 9],
    [4, 122, 2, 9],
    [-12, 116, 17, 7],
    [-19, 93, 37, 5],
    [-38, 88, 43],
  ])
  for (let i = 0; i < 4; i++) {
    const stream = brush(head, -1, 3.06)
    stream(i % 2 ? deep : silk, [
      [24, 98, -61, 12],
      [82, 74, -79, 16],
      [112, 37, -62, 18],
      [137, 6 - i * 12, -72, 16],
      [146, -27 - i * 15, -65, 9],
      [133, -44 - i * 21, -55, 6],
      [112, -48 - i * 22, -77],
    ])
  }
  for (const s of sides) {
    const h = brush(head, s, 3.35)
    for (let j = 0; j < 3; j++) {
      const lock = h(silk, [
        [10, 90 - j * 5, 17, 11],
        [47, 86 - j * 4, 57, 18],
        [69, 54 - j * 8, 72, 17],
        [99, 47 - j * 8, 63, 13],
        [129, 62 - j * 9, 24, 6],
        [135, 91 - j * 11, 17],
      ])
      lock.userData.finish = 'velvet'
      lock.material.color.set([0x275e4a, 0x68a461, 0xb9d882][j])
    }
    h(light, [
      [52, 0, 32, 15],
      [86, 0, 62, 17],
      [102, -27, 50, 14],
      [96, -54, 42, 9],
      [71, -68, 42],
    ])
    const loop = set(shoulder(s), 6 * s, -5, 0, -s * 0.115)
    bead(loop, emerald, 0, -11, 0, 35, 43, 37, 'velvet')
    stripe(loop, -4, 35, gilt, 2.27, 0, 'gold')
    const cuff = set(fore(s), 0, -29, 0)
    lathe(
      cuff,
      0xf9efd6,
      [
        [-21, 27],
        [-17, 44],
        [-6, 43],
        [23, 33],
        [42, 29],
        [40, 23],
      ],
      'cloth',
      27,
    )
    stripe(cuff, -4, 43, leaf, 3)
    stripe(cuff, -15, 45, gilt, 2.34, 0, 'gold')
    for (let j = 0; j < 16; j++) {
      const a = (tau * j) / 16
      stud(cuff, 44 * Math.sin(a), -9, 44 * Math.cos(a), gilt, 1.88)
    }
    const sash = set(body, s * 69, 315, 18, -s * 0.41, 0.399 * s)
    plume(sash, s, emerald, 1.064)
    const edge = set(body, s * 84, 265, 77, -0.27 * s, 0.736 * s)
    slab(edge, emerald, 0, 19, -5, 46, 56, 12, 5, 'velvet')
    slab(edge, leaf, 0, 17, -1, 39, 48, 7, 3, 'cloth')
    cord(
      edge,
      emerald,
      [
        [0, 36, -8],
        [-s * 13, 44, -19],
        [-s * 17, 49, -40],
      ],
      7,
      'velvet',
      8,
    )
    for (let i = 0; i < 3; i++) {
      const r = set(edge, 0, i * 14, 0)
      cord(
        r,
        i === 1 ? jade : gilt,
        [
          [-21, 0, 0],
          [0, 13, 6],
          [21, 0, 0],
        ],
        2.14,
        'gold',
        9,
      )
    }
    stripe(knee(s), 11, 26, leaf, 6)
    brocadeBoot(boot(s), s, emerald, true)
  }
  const q = set(head, -112, 69, 63, 0.21, -0.63)
  rosette(q, gilt, 22, jade, 5)
  chain(
    head,
    [
      [-107, 90, 51],
      [-88, 109, 17],
      [-68, 134, -27],
      [-51, 128, -57],
    ],
    gilt,
    1.71,
  )
  const jewel = set(body, -24, 303, 101, 0.043, -0.14)
  lucky(jewel, gilt, 0.562)
  ring(jewel, jade, 0, -24, 2, 14, 4.74, 'glass')
  fringe(set(jewel, 0, -44, 1), gilt, 56)
  const bag = set(body, 93, 304, 9, -0.128, 0.922)
  slab(bag, leather, 0, -11, 0, 46, 57, 22, 6)
  slab(bag, cocoa, 0, 3, 13, 47, 26, 10, 5)
  buckle(set(bag, 0, -4, 20), 17, 20)
}

// Red silk jacket of the firework dragon, raised back scales, two forked
// horns, domed enamel eyes and the tiny felt fangs under the rolled brim.
function dragon(head) {
  const hood = bonnet(head, 0.151, -0.206)
  dome(hood, red, 'velvet')
  welt(hood, gilt, 2, 135, 128, 3.12, 'gold')
  fleece(hood, 136, -3, 17, white, 130, 35)
  for (let j = 0; j < 7; j++) {
    const a = 0.165 + 0.439 * j
    const ridge = set(hood, 0, 92 * Math.sin(a), 115 * Math.cos(a), 0, 0, Math.PI / 2 - a)
    const outline = [
      [-14, -5],
      [-11, 14],
      [-7, 27],
      [0, 34],
      [9, 27],
      [15, 11],
      [14, -5],
    ]
    seal(set(ridge, 0, 0, -13), j ? mandarin : red, outline, 26, 'velvet', 3.92)
  }
  for (const s of sides) {
    const horn = set(hood, 85 * s, 71, 29, -0.364 * s, 0.252 * s, -0.111)
    const shoot = (guide, rad) => {
      const prong = brush(horn, s, 3.9)(honey, guide, [0, 0, 1], rad)
      prong.userData.finish = 'gold'
    }
    shoot(
      [
        [0, -32, 0, 25],
        [0, 1, 0, 25],
        [4, 32, -10, 20],
        [8, 56, -31, 18],
        [16, 68, -54, 12],
        [16, 89, -69, 8],
        [17, 92, -67],
      ],
      14,
    )
    shoot(
      [
        [4, 9, 2, 13],
        [25, 20, 6, 14],
        [44, 22, 18, 9],
        [56, 47, 15],
      ],
      12,
    )
    const eye = set(hood, s * 69, 49, 105, -0.224 * s, 0.47 * s, -0.34)
    bead(eye, gilt, 0, 0, 0, 47, 46, 25, 'gold', 0, 0, 0, 23)
    bead(eye, white, 0, 0, 11, 41, 41, 25, 'pearl', 0, 0, 0, 23)
    bead(eye, 0x344173, -2 * s, -5, 23, 33, 33, 20, 'glass', 0, 0, 0, 24)
    bead(eye, midnight, -2 * s, -5, 31, 25, 28, 14, 'glass', 0, 0, 0, 18)
    for (const [x, y, r] of [
      [-11, 8, 8],
      [2, 15, 4],
      [16, -19, 4],
    ])
      stud(eye, x, y, 43, white, r, 'pearl')
    const ear = set(hood, s * 121, 36, -17, -0.414 * s, 1.115 * s, 0.245)
    const leaf = [
      [-14, 27],
      [17, 29],
      [62, 3],
      [75, -33],
      [42, -22],
      [13, -35],
      [-21, -17],
    ]
    seal(
      ear,
      gilt,
      leaf.map(([x, y]) => [s * x, y]),
      15,
      'gold',
      3.71,
    )
    seal(
      set(ear, 0, 0, 16),
      red,
      leaf.map(([x, y]) => [0.84 * s * x, 0.82 * y]),
      4,
      'velvet',
      2.62,
    )
    const side = set(hood, s * 113, -36, -39, s * 0.221, s * 1.086, 0.18)
    bead(side, red, 0, 0, 0, 58, 75, 33, 'velvet')
    for (let i = 0; i < 3; i++) {
      const q = set(side, 39 * s, 47 - i * 35, -7, -0.109 * s - i * 0.176 * s, 0.173 * s)
      seal(
        q,
        gilt,
        [
          [0, 27],
          [43 * s, 24],
          [58 * s, 14],
          [37 * s, 5],
          [13 * s, -13],
          [0, -11],
        ],
        9,
        'gold',
        4,
      )
    }
    rosette(set(side, -16 * s, 6, 29), gilt, 23, mandarin, 5)
    const snout = set(hood, 14 * s, 20, 133)
    bead(snout, carmine, 0, 0, 0, 29, 25, 28, 'velvet', -0.17 * s)
    ring(snout, gilt, 1, 4, 25, 9, 2.64)
    stud(snout, 0, 3, 23, midnight, 9, 'velvet')
    const tooth = set(hood, 30 * s, -14, 124, 0.157 * s)
    lathe(
      tooth,
      white,
      [
        [-17, 1],
        [-9, 6],
        [0, 10],
        [12, 8],
        [15, 1],
      ],
      'pearl',
      14,
    )
  }
}
function dragonTail(group) {
  const tail = set(group, 9, 311, -62)
  tail.name = 'trainTail'
  const point = (t) => [
    -170 * Math.sin(t * 1.837),
    -194 * t + 33 * Math.sin(t * 6.27),
    -92 * Math.sin(t * 2.56) - 26,
  ]
  const radius = (t) => 37 * Math.pow(1 - t, 0.61) + 3.13
  const path = Array.from({ length: 25 }, (_, i) => {
    const t = i / 24
    return [...point(t), radius(t)]
  })
  const sweep = brush(tail, 1, 1.83)(red, path, [0, 0, 1], 15)
  sweep.userData.finish = 'velvet'
  for (let i = 0; i < 12; i++) {
    const t = (i + 0.24) / 12
    const r = radius(t)
    const spine = set(tail, ...point(t), 0.57 + t * 0.596, -0.413 * t)
    const cap = set(spine, 0, r * 0.616, 1, -0.064, 0, 0.03)
    seal(
      cap,
      gilt,
      [
        [13, 1],
        [8, 18],
        [-7, 29],
        [-19, 32],
        [-12, 17],
        [-12, 3],
      ],
      7,
      'gold',
      2,
    )
    for (const s of sides) {
      const scale = set(spine, 0, 0, r * 0.97 * s, 0, s < 0 ? Math.PI : 0)
      cord(
        scale,
        honey,
        [
          [-7, -r * 0.434, 0],
          [0, 0, 1],
          [-7, r * 0.434, 0],
        ],
        1.5,
        'pearl',
        6,
      )
    }
  }
  const fin = set(tail, ...point(1), -0.173, -0.316)
  for (let i = 0; i < 3; i++) {
    const tuft = brush(
      fin,
      -1,
      3.126,
    )(honey, [
      [0, 0, 0, 3],
      [7, -18, 3, 9],
      [4, -25 - i * 7, 11, 8],
      [-14 - i * 7, -38, 18, 5],
      [-23 - i * 9, -30 + i * 4, 18],
    ])
    tuft.userData.finish = 'gold'
  }
}
function fireworks({ head, body, boot, fore, shoulder }) {
  dragon(head)
  dragonTail(body)
  for (const s of sides) {
    const h = brush(head, s)
    h(silk, [
      [47, 34, 62, 8],
      [75, 49, 77, 13],
      [101, 31, 66, 17],
      [121, 18, 58, 9],
      [132, 39, 44],
    ])
    h(light, [
      [73, 21, 42, 11],
      [86, 6, 57, 19],
      [97, -12, 67, 13],
      [118, -2, 64, 7],
      [107, 7, 48],
    ])
    const lapel = set(shoulder(s), 22 * s, -15, 21, 0, 0.641 * s)
    for (let i = 0; i < 3; i++)
      petals(set(lapel, -11 + i * 11, 8 * Math.sin(2 * i), 2, i), gilt, 9, cloud, 'gold', 5)
    const cuff = fore(s)
    fleece(cuff, 31, -34, 8, white)
    for (const y of [-5, -19]) stripe(cuff, y, 32, gilt, 2.9, 0, 'gold')
    brocadeBoot(boot(s), s, azure, true)
    const belt = set(body, 79 * s, 311, 26, 0, s * 0.876)
    slab(belt, leather, 0, -5, 0, 41, 55, 18, 5)
    slab(belt, cocoa, 0, 6, 8, 42, 27, 12, 4)
    buckle(set(belt, 0, -3, 16), 16, 18)
  }
  const waist = set(body, -22, 302, 86, 0.266)
  lucky(waist, red, 0.8)
  ring(waist, jade, 0, -42, 0, 13.26, 4.2, 'glass')
  fringe(set(waist, 0, -59), red, 54)
  for (let j = 0; j < 10; j++) {
    const sector = (j * tau) / 10
    const g = set(body, 118 * Math.sin(sector), 254, 111 * Math.cos(sector), 0, sector, -0.31)
    // Embroider the wave into a padded brocade scallop.
    bead(g, azure, 0, 4, -5, 21, 18, 9, 'velvet', 0, 0, 0, 10)
    slab(g, azure, 0, 0, -10, 35, 12, 23, 4, 'cloth')
    for (let k = 0; k < 3; k++) {
      const r = 18 - 5 * k
      cord(
        g,
        gilt,
        Array.from({ length: 10 }, (_, i) => [
          r * Math.cos((i * Math.PI) / 9),
          r * Math.sin((i * Math.PI) / 9),
          4,
        ]),
        1.79,
        'gold',
        11,
      )
    }
  }
}
function lion({ head, body, fore, shoulder, boot }) {
  const hat = bonnet(head, 0.101, -0.079)
  for (const s of sides) {
    const h = brush(head, s, 3.491)
    h(light, [
      [49, 27, 39, 8],
      [76, 34, 69, 19],
      [89, 4, 68, 15],
      [85, -19, 66, 12],
      [71, -21, 73, 8],
      [69, -12, 67],
    ])
    h(silk, [
      [67, 37, 61, 8],
      [91, 27, 67, 14],
      [103, -5, 61, 18],
      [99, -31, 54, 14],
      [108, -58, 47, 10],
      [126, -51, 31],
    ])
    const e = set(head, 90 * s, -26, 58)
    e.name = s < 0 ? 'dropL' : 'dropR'
    bell(set(e, 0, -23, 0), 8.28)
    rosette(set(e, 0, -3, 1), gilt, 10, red, 5)
    const pin = set(head, 121 * s, 12, 52, 0.07 * s, 0.441 * s)
    fringe(pin, red, 61)
    lucky(pin, gilt, 0.467)
    const flap = set(hat, 120 * s, 18, -41, -0.195 * s, 0.93 * s, 0.142)
    for (let i = 0; i < 4; i++) {
      const t = set(flap, i * 12 * s, -i * 42, 0)
      bead(t, i === 1 ? mandarin : red, 0, 0, 0, 41, 32, 28, 'velvet')
      cord(
        t,
        gilt,
        [
          [-22, 4, 21],
          [0, 14, 29],
          [22, 4, 21],
        ],
        2.4,
        'gold',
        15,
      )
      for (let j = -2; j <= 2; j++)
        bead(t, cloud, 14 * j, -15 + 2 * j * j, 17 - j * j, 13, 11, 11, 'cloth', 0, j * 0.16, 0, 9)
    }
    const sleeve = set(shoulder(s), 0, -11, 0)
    bead(sleeve, 0xf7ad2d, 0, -17, 0, 36, 49, 33, 'velvet')
    fleece(fore(s), 34, -24, 10, cloud)
    stripe(fore(s), -8, 35, red, 6.31)
    brocadeBoot(boot(s), s, red, true)
    plume(set(body, 73 * s, 326, 19, -0.17 * s, 0.63 * s), s, red, 1.103)
  }
  const collar = set(body, 0, 415, 63)
  lucky(collar, gilt, 0.685)
  const belt = set(body, 0, 327, 112)
  lucky(belt, red, 0.923)
  bell(set(belt, 0, -41, 0), 19)
  fringe(set(belt, 5, -73, -11), red, 51)
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    const panel = set(body, 123 * Math.sin(a), 249, 116 * Math.cos(a), 0, a, -0.233)
    const patch = [
      [-17, 25],
      [17, 25],
      [21, -26],
      [0, -16],
      [-22, -27],
    ]
    seal(panel, i % 2 ? red : mandarin, patch, 6, 'velvet', 2.3)
    rosette(set(panel, 0, 1, 9), i % 2 ? gilt : cloud, 12, red, 5)
    for (let j = 0; j < 2; j++) bead(panel, white, j * 19 - 9, -20, 8, 14, 11, 11, 'cloth', 0, 0, 0, 9)
  }
}
export const eveDetails = { 72: dumpling, 73: flautist, 76: fireworks, 77: lion }

export function teaMaster(head) {
  for (const s of sides) {
    // Three tapered wisps above the smile. The lower sweeps fall past
    // the jaw and stop above the lid of the little porcelain teapot.
    const curl = brush(head, s, 3.43)
    curl(light, [
      [24, 15, 77],
      [35, 21, 81, 5],
      [49, 22, 76, 6],
      [65, 16, 69, 4],
      [68, 19, 62],
    ])
    curl(silk, [
      [0, -32, 80, 3],
      [15, -31, 86, 7],
      [36, -35, 83, 8],
      [55, -38, 77, 7],
      [73, -36, 65, 5],
      [82, -27, 59],
    ])
    curl(light, [
      [6, -29, 84],
      [14, -28, 90, 4],
      [33, -31, 89, 5],
      [57, -36, 81, 4],
      [74, -30, 72],
    ])
    curl(light, [
      [20, -31, 84],
      [35, -38, 84, 8],
      [53, -41, 74, 8],
      [64, -40, 71, 5],
      [75, -46, 71, 3],
      [80, -41, 66],
    ])
    curl(silk, [
      [3, -63, 70, 6],
      [7, -74, 72, 11],
      [8, -82, 75, 9],
      [4, -97, 73, 7],
      [8, -111, 61],
    ])
    curl(light, [
      [9, -61, 65, 4],
      [16, -72, 77, 9],
      [18, -82, 75, 8],
      [14, -93, 75, 7],
      [13, -108, 65],
    ])
    curl(light, [
      [19, -63, 67],
      [30, -65, 72, 10],
      [31, -75, 74, 9],
      [30, -81, 71, 7],
      [24, -98, 63],
    ])
    curl(silk, [
      [36, -52, 62],
      [47, -55, 69, 11],
      [45, -67, 68, 11],
      [36, -85, 69, 8],
      [34, -95, 61],
    ])
    curl(light, [
      [52, -44, 58],
      [60, -52, 58, 11],
      [62, -57, 54, 12],
      [55, -73, 59, 8],
      [46, -84, 65],
    ])
    curl(light, [
      [66, -14, 33],
      [78, -21, 45, 12],
      [75, -43, 51, 10],
      [65, -60, 55, 9],
      [54, -62, 64],
    ])
  }
}
