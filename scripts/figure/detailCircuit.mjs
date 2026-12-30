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
  deep,
  pearl,
  steel,
  slate,
  cocoa,
  cobalt,
  slab,
  stud,
  chain,
  stripe,
  buckle,
  sock,
  hoodie,
  whiskers,
} from './finery.mjs'

import { canisters } from './detailCoast.mjs'
import { weave } from './cutsLength.mjs'
import { bonnet, welt, dome } from './millinery.mjs'
import { cloth, seam, steps, v } from './outfitTailor.mjs'
import { sidePlait } from './detailSnow.mjs'
import { featherWing } from './detailAir.mjs'
import { diamond } from './detailDune.mjs'

const navy = 0x232346,
  mint = 0x20e6c9,
  sage = 0x157b78,
  sky = 0x4ae8ff,
  lemon = 0xffbf29,
  orange = 0xff7423,
  cloud = 0xfff5da,
  brass = 0xe6a43c,
  lilac = 0xbb92fc,
  purple = 0x553890,
  vintage = 0x472d43

function bearing(g, c, r, bolt = gilt) {
  bead(g, navy, 0, 0, 0, r, r, r * 0.47, 'enamel', 0, 0, 0, 16)
  ring(g, c, 0, 0, 0, r * 0.87, r * 0.155, 'gold', 22)
  ring(g, steel, 0, 0, r * 0.346, r * 0.54, r * 0.087, 'pearl', 17)
  bead(g, bolt, 0, 0, r * 0.398, r * 0.36, r * 0.36, r * 0.18, 'glass')
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    stud(g, r * 0.867 * Math.sin(a), r * 0.867 * Math.cos(a), r * 0.151, white, r * 0.073, 'pearl')
  }
}
function plated(g, w, h, c, kind = 'enamel', outline = navy) {
  const cut = [
    [-0.49, -0.247],
    [-0.373, -0.5],
    [0.36, -0.5],
    [0.5, -0.27],
    [0.5, 0.29],
    [0.33, 0.5],
    [-0.312, 0.5],
    [-0.5, 0.301],
  ]
  seal(
    g,
    outline,
    cut.map(([x, y]) => [x * w, y * h]),
    6,
    'leather',
    2.8,
  )
  seal(
    set(g, 0, 0, 6),
    c,
    cut.map(([x, y]) => [x * (w - 5), y * (h - 5)]),
    4,
    kind,
    1.86,
  )
  for (const s of sides) stud(g, s * w * 0.333, h * 0.263, 11.4, steel, 2.06, 'gold')
}
function gaiter(boot, s, c, led) {
  stripe(boot, -8, 35, c, 5.5)
  stripe(boot, 11, 33, navy, 3)
  const block = set(boot, 22 * s, -8, 27, 0, 0.571 * s)
  plated(block, 25, 22, c)
  slab(block, led, 0, -1, 13, 13, 5, 3, 1, 'lamp')
  const toe = set(boot, 0, -62, 47, 0, 0, -0.06)
  cord(
    toe,
    led,
    [
      [-37, 3, -5],
      [-24, 2, 12],
      [0, 2, 16],
      [24, 2, 12],
      [37, 3, -5],
    ],
    2.45,
    'lamp',
    15,
  )
}
function helmet(head, c, dye, rim, open = 0) {
  const cup = set(head, 0, 4, -29, 0.043, 0, -0.16)
  // Open the front of the helmet. The lining, seal and painted shell meet
  // at one elliptical opening; the cheek pieces are clear of the bangs.
  const point = (u, t, d = 0) => {
    const a = tau * u
    const arc = t * (1.975 + 0.413 * Math.cos(a) - 0.198 * Math.cos(2 * a) + open)
    const r = Math.sin(arc)
    return v((0.523 + d) * r * Math.sin(a), (0.537 + d) * r * Math.cos(a), -(0.462 + d) * Math.cos(arc))
  }
  cloth(cup, c, 54, 19, (u, t) => point(u, t), { wrapU: true, flip: false }, 'pearl')
  // Two left/right access panels follow the compound curve of the helmet.
  for (const s of sides) {
    for (const [u, m] of [
      [0.124, dye],
      [0.293, rim],
    ]) {
      seam(
        cup,
        m,
        steps(28, (t) => point(1 + u * s, 0.152 + 0.783 * t, 0.001)),
        0.006,
        33,
        'pearl',
      )
    }
  }
  const latch = set(cup, 0, 0, -137, 0, Math.PI)
  bead(latch, c, 0, 0, -7, 56, 56, 12, 'pearl', 0, 0, 0, 20)
  ring(latch, dye, 0, 0, -4, 48, 2.7, 'enamel', 41)
  ring(latch, rim, 0, 0, -2, 40, 2.15, 'gold', 36)
  stud(latch, 0, 0, -1, navy, 32, 'enamel').scale.z = 0.34
  for (let j = 0; j < 8; j++) {
    const a = (tau * (j + 0.5)) / 8
    stud(latch, 44 * Math.sin(a), 44 * Math.cos(a), -2, steel, 3, 'pearl')
  }
  if (open) {
    bead(latch, 0xfaad52, 0, 0, 8, 16, 16, 7, 'enamel')
    const orbit = ring(latch, white, 0, 0, 12, 26, 2.65, 'pearl', 30)
    orbit.scale.y = 0.344
    orbit.rotation.z = 0.529
    stud(latch, 19, 16, 11, rim, 5.1)
  } else {
    // Paw print marks the veterinary unit even when the medic is seated.
    bead(latch, mint, 0, -6, 8, 14, 11, 4, 'lamp')
    for (const i of [-1, 0, 1]) stud(latch, i * 14, 15 - i * i * 6, 8, mint, 5.64, 'lamp')
  }
  for (const [t, d, hue, w, kind] of [
    [0.95, 0.001, dye, 0.015, 'velvet'],
    [0.982, 0.002, rim, 0.008, 'gold'],
    [1, 0, c, 0.025, 'pearl'],
    [1, -0.034, navy, 0.019, 'leather'],
  ]) {
    seam(
      cup,
      hue,
      steps(72, (u) => point(u, t, d)),
      w,
      83,
      kind,
    )
  }
  for (const s of sides) {
    const disk = set(head, s * 142, 11, -1, 0.031 * s, 1.31 * s)
    bearing(disk, gilt, 42, rim)
    const seamU = 0.5 + 0.116 * s
    seam(
      cup,
      rim,
      steps(31, (t) => point(seamU, 0.09 + 0.85 * t, 0.001)),
      0.008,
      45,
      'gold',
    )
    for (let i = 0; i < 4; i++) {
      const p = point(0.5 + s * 0.116, 0.551 + i * 0.073, 0.008)
      stud(cup, p.x * 300, p.y * 300, p.z * 300, dye, 4, 'lamp')
    }
  }
  return cup
}
function vet({ head, body, fore, boot, shoulder }) {
  const cup = helmet(head, cloud, sage, mint)
  cup.scale.set(1.012, 1.071, 1.033)
  const cross = (g) => {
    slab(g, white, 0, 0, 7, 24, 8, 4, 1.5, 'pearl')
    slab(g, white, 0, 0, 8, 8, 24, 4, 1.5, 'pearl')
  }
  for (const s of sides) {
    const tip = sidePlait(head, s, false)
    stripe(tip, -2, 29, gilt, 4, -23, 'gold')
    stud(tip, 0, -2, 5, mint, 6.7, 'lamp')
    const ear = set(cup, 107 * s, 105, 16, -s * 0.548, 0.163 * s, -0.072)
    const shape = [
      [-45, 5],
      [-11, 64],
      [0, 72],
      [14, 61],
      [42, -1],
    ]
    for (const [k, z, tint] of [
      [1, 0, white],
      [0.819, 11, navy],
      [0.6, 17, mint],
    ]) {
      seal(
        set(ear, 0, (1 - k) * 24, z),
        tint,
        shape.map(([x, y]) => [k * x, k * y]),
        k === 1 ? 11 : 5,
        'pearl',
        k === 1 ? 5 : 2,
      )
    }
    stud(ear, 0, 33, 24, white, 3.1)
    const bang = brush(head, s, 3.29)
    bang(light, [
      [64, 55, 51, 11],
      [89, 8, 76, 14],
      [97, -14, 64, 15],
      [80, -26, 69, 10],
      [63, -23, 67],
    ])
    const pad = set(shoulder(s), 24 * s, -24, 14, -0.381 * s, 0.836 * s)
    bead(pad, sage, 0, 0, 1, 18, 18, 6, 'velvet')
    cross(pad)
    stripe(fore(s), -28, 33, mint, 3.67, 0, 'lamp')
    const l = set(fore(s), 22 * s, -20, 24, 0.147 * s, 0.716 * s)
    plated(l, 29, 38, white, 'enamel', gilt)
    bead(l, sage, 0, -4, 13, 5, 4, 3, 'velvet')
    for (let i = -1; i <= 1; i++) stud(l, 6 * i, 3 - 2 * i * i, 13, mint, 2.3, 'lamp')
    gaiter(boot(s), s, sage, mint)
  }
  canisters(body, -1, mint, 4)
  const bag = set(body, 89, 307, 49, -0.16, 0.612)
  plated(bag, 47, 52, cloud, 'leather', brass)
  slab(bag, sage, 0, -4, 14, 34, 29, 3, 2, 'glass')
  cross(set(bag, 0, -4, 12))
}

function skater({ head, body, boot, fore, shoulder, knee }) {
  for (const s of sides) {
    const h = brush(head, s, 3.151)
    for (let i = 0; i < 5; i++) {
      const trim = 13 * i,
        d = 9 * i
      h(i % 3 ? light : silk, [
        [0, 85 - d, -22, 13],
        [68, 107 - trim, -24, 21],
        [103, 96 - trim, -28, 21],
        [131, 113 - trim * 1.76, -22, 9],
        [139 + d * 0.46, 129 - trim * 1.85, -16],
      ])
    }
    bead(head, navy, s * 101, 8, 13, 16, 32, 38, 'velvet', 0.137 * s)
    for (let k = 0; k < 3; k++) {
      cord(
        head,
        0xc98656,
        [
          [s * 112, 25 - k * 13, 27],
          [s * 118, 16 - k * 13, 18],
          [s * 113, -2 - k * 13, -9],
        ],
        2.29,
        'skin',
        7,
      )
    }
    for (const j of [0, 1])
      ring(head, gilt, (88 + j * 8) * s, -38 + 5 * j, 32 - 6 * j, 10.8, 2.73, 'gold', 16, s * 0.677)
    const pad = shoulder(s)
    for (const y of [-29, -40]) stripe(pad, y, 30, white, 3.81, 0, 'velvet', 4 * s)
    stripe(fore(s), -26, 31, navy, 6.46)
    const elbow = set(fore(s), 24 * s, -24, 19, 0, 0.871 * s)
    buckle(elbow, 29, 19, gilt)
    const shin = set(knee(s), 4 * s, 9, 29, 0, 0.07 * s)
    plated(shin, 31, 21, navy)
    slab(shin, white, 0, 0, 12, 17, 4, 3, 1, 'pearl')
    gaiter(boot(s), s, orange, lemon)
    const e = set(body, 57 * s, 432, 43, 0, 0.512 * s)
    bearing(e, navy, 29, orange)
  }
  const plaster = set(head, -58, -35, 68, 0.653, -0.575, 0.276)
  slab(plaster, 0xfed7b1, 0, 0, 0, 31, 11, 3, 1.4, 'cloth')
  for (const x of [-11, 11]) stud(plaster, x, 0, 2, 0xd69983, 1.59, 'cloth')
  const bag = set(body, -51, 371, -68, 0.233, -2.6)
  slab(bag, vintage, 0, 0, 0, 114, 126, 67, 15, 'leather')
  for (let i = 0; i < 4; i++) slab(bag, navy, 0, -44 + i * 27, 25, 113, 18, 31, 6, 'leather')
  for (const x of sides) {
    slab(bag, cocoa, x * 36, 2, 40, 14, 133, 10, 3)
    buckle(set(bag, x * 36, 13, 47), 19, 21)
  }
  for (const y of [-7, 0, 7])
    cord(
      body,
      navy,
      [
        [-68, 330 + y, 47],
        [-32, 364 + y, 71],
        [21, 390 + y, 66],
        [54, 430 + y, 32],
      ],
      4.5,
      'leather',
      14,
    )
  buckle(set(body, 0, 382, 71, 0.519, 0.05), 37, 28)
}
function projector({ head, body, boot, fore, shoulder }) {
  const clip = set(head, -86, 55, 95, 0.224, -0.478, -0.28)
  // The clasp returns through the curl below the hollow triangle.
  cord(
    clip,
    gilt,
    [
      [-17, -9, 0],
      [-19, -8, -7],
      [-17, -7, -15],
      [-6, -3, -21],
      [15, 4, -20],
    ],
    2.24,
    'gold',
    8,
  )
  stud(clip, -17, -9, 1.25, lilac, 4.28)
  cord(
    clip,
    gilt,
    [
      [-17, -9, 0],
      [-5, 16, 0],
      [21, 5, 0],
      [-17, -9, 0],
    ],
    3.51,
    'gold',
    9,
  )
  for (const s of sides) {
    const h = brush(head, s, 3.621)
    h(silk, [
      [46, 74, 56, 9],
      [87, 44, 71, 19],
      [113, 21, 57, 17],
      [135, 22, 33, 14],
      [149, 43, 17, 9],
      [136, 62, 6],
    ])
    h(light, [
      [67, 39, 24, 15],
      [95, 11, 36, 17],
      [109, -17, 33, 12],
      [99, -38, 57, 9],
      [85, -34, 66, 7],
      [80, -22, 64],
    ])
    const link = set(head, 94 * s, -32, 56)
    link.name = 'drop' + (s < 0 ? 'L' : 'R')
    diamond(set(link, 0, -23, 0), lilac, 15)
    stud(link, 0, 0, 2, gilt, 6.614)
    const panel = set(body, s * 45, 426, -31, 0.117 * s, 0.218 * s, 0.312)
    const edge = [
      [-11, 13],
      [-23, -85],
      [89, -196],
      [147, -159],
      [117, -102],
      [42, 1],
    ]
    seal(
      panel,
      lilac,
      edge.map(([x, y]) => [x * s, y]),
      6,
      'velvet',
      3.3,
    )
    for (const off of [0, 9])
      cord(
        panel,
        pearl,
        [
          [s * 31, -off, 4],
          [s * 82, -74 - off, 8],
          [s * 138, -157 - off, 7],
        ],
        2.54,
        'pearl',
        16,
      )
    for (let i = 0; i < 7; i++) {
      const strip = set(panel, s * (91 + 8.95 * i), -192 + i * 5, 0, 0.31 * s)
      slab(strip, purple, 0, -15, 4, 8, 39, 8, 2)
      slab(strip, sky, 0, -15, 8, 4, 33, 4, 1, 'lamp')
      if (i % 2 === 0) diamond(set(strip, 0, 25, 7), sky, 10)
    }
    stripe(fore(s), -22, 32, white, 5.9)
    stripe(fore(s), -33, 32, sky, 1.71, 0, 'lamp')
    stripe(shoulder(s), -14, 29, lilac, 8)
    gaiter(boot(s), s, purple, lilac)
  }
  hoodie(body, lilac)
  const cameo = set(body, -45, 423, 48, -0.161, -0.617)
  diamond(cameo, sky, 18)
}

function forklift({ head, body, fore, shoulder, knee, boot }) {
  const hat = bonnet(head, -0.105, -0.265)
  dome(hat, lemon, 'enamel')
  for (let k = -1; k <= 1; k++) {
    const l = set(hat, 0, 0, 0, 0, k * 0.8)
    cord(
      l,
      brass,
      [
        [0, 7, 131],
        [0, 55, 119],
        [0, 91, 76],
        [0, 101, 2],
        [0, 91, -76],
        [0, 55, -119],
        [0, 7, -132],
      ],
      9.48,
      'pearl',
      27,
    )
  }
  welt(hat, steel, 0, 137, 131, 6, 'pearl')
  welt(hat, navy, 8, 138, 129, 3.8, 'leather')
  const badge = set(hat, -74, 32, 111, 0, -0.57, -0.33)
  plated(badge, 41, 34, lemon)
  slab(badge, sky, 0, -1, 13, 23, 11, 4, 1, 'lamp')
  for (const s of sides) {
    const hair = brush(head, s, 3.3)
    hair(light, [
      [40, 69, 12, 19],
      [92, 52, 26, 20],
      [121, 43, 21, 12],
      [145, 55, 21, 4],
      [151, 67, 22],
    ])
    hair(silk, [
      [40, 39, 22, 13],
      [89, 4, 24, 15],
      [118, -7, 17, 16],
      [140, 3, 23, 9],
      [148, 19, 26],
    ])
    // The little red goatee sits *on* the curved jaw. At this height the
    // cheek still projects 74 units forward, well beyond the neck.
    hair(violet, [
      [s * 2, -59, 71, 3],
      [6, -65, 76, 9],
      [12, -72, 73, 9],
      [17, -78, 68, 6],
      [22, -76, 64],
    ])
    hair(silk, [
      [12, -59, 70, 3],
      [18, -65, 74, 7],
      [22, -70, 70, 6],
      [27, -66, 66, 4],
      [25, -61, 67],
    ])
    hair(light, [
      [3, -63, 78, 2],
      [8, -68, 82, 4],
      [13, -74, 79, 4],
      [18, -77, 72],
    ])
    hair(violet, [
      [4, -63, 72, 1],
      [3, -68, 76, 7],
      [4, -75, 74, 7],
      [1, -82, 64],
    ])
    const cup = set(head, 124 * s, -2, 11, -0.117 * s, 1.04 * s)
    plated(cup, 33, 63, lemon)
    slab(cup, sky, 0, 0, 13, 15, 33, 6, 2, 'lamp')
    const pad = set(knee(s), 0, 18, 29)
    plated(pad, 41, 36, lemon)
    for (const x of [-9, -3, 3, 9]) slab(set(pad, x, -2, 11, -0.32), navy, 0, 0, 0, 3, 12, 2, 1, 'leather')
    const battery = set(body, s * 96, 236, 33, -s * 0.13, s * 0.715)
    // The pack hangs from a stitched webbing loop, outside the moving thigh.
    const hanger = set(body, s * 87, 271, 33, -s * 0.2, s * 0.81)
    slab(hanger, navy, 0, 0, -4, 23, 54, 14, 4)
    buckle(set(hanger, 0, 6, 4), 24, 13, steel)
    plated(battery, 40, 53, lemon)
    slab(battery, steel, 0, 21, 12, 43, 9, 8, 2, 'pearl')
    for (const x of [-11, 1, 13]) slab(set(battery, x, -4, 11, -0.31), navy, 0, 0, 0, 6, 19, 2, 1, 'leather')
    const plate = set(shoulder(s), 20 * s, -20, 22, -0.153 * s, 0.722 * s)
    plated(plate, 36, 43, navy)
    star(set(plate, 0, -1, 12), 13, gilt, lemon)
    stripe(fore(s), -16, 33, lemon, 8)
    stripe(fore(s), -32, 31, navy, 7)
    gaiter(boot(s), s, lemon, sky)
  }
  const crane = set(body, 0, 356, -71)
  plated(set(crane, 0, 0, -25, 0, Math.PI), 169, 141, lemon)
  const panel = set(crane, 0, 0, -35, 0, Math.PI)
  slab(panel, navy, 0, 4, 0, 112, 80, 12, 9)
  for (let j = -2; j <= 2; j++) slab(panel, steel, 0, 6 + 11 * j, 6, 91, 5, 6, 2, 'pearl')
  for (const s of sides) {
    const lamp = set(panel, 64 * s, 6, 0)
    slab(lamp, navy, 0, 0, 0, 13, 59, 9, 3)
    for (const y of [-18, -6, 6, 18]) slab(lamp, y > 0 ? sky : orange, 0, y, 5, 7, 8, 4, 1.8, 'lamp')
  }
  for (let j = -3; j <= 3; j++) slab(set(panel, 15 * j, -49, 1, -0.44), navy, 0, 0, 0, 7, 20, 6, 1)
  bearing(set(panel, 0, 5, 12), lemon, 28, orange)
  slab(crane, slate, 0, 0, 0, 157, 155, 54, 16)
  for (const x of [-57, 57]) slab(crane, lemon, x, 0, -26, 27, 155, 19, 6, 'enamel')
  const post = set(crane, 62, 15, -6)
  cord(
    post,
    navy,
    [
      [0, -53, 0],
      [48, -8, 0],
      [63, 103, 8],
      [82, 234, 29],
      [107, 302, 48],
    ],
    15,
    'gold',
    21,
  )
  cord(
    post,
    lemon,
    [
      [0, -53, 8],
      [48, -8, 8],
      [63, 103, 16],
      [82, 234, 37],
      [107, 302, 56],
    ],
    12,
    'gold',
    21,
  )
  bearing(set(post, 69, 132, 29), lemon, 24, steel)
  bearing(set(post, 107, 302, 53), lemon, 33, steel)
  const jib = set(post, 107, 302, 46)
  jib.name = 'lift'
  cord(
    jib,
    navy,
    [
      [0, 0, 1],
      [52, -5, 0],
      [85, -29, 1],
      [89, -69, 1],
    ],
    14,
    'gold',
    17,
  )
  cord(
    jib,
    lemon,
    [
      [4, 0, 8],
      [52, -5, 8],
      [85, -29, 9],
      [89, -69, 9],
    ],
    11,
    'gold',
    17,
  )
  bearing(set(jib, 89, -67, 6), lemon, 21, steel)
  for (const s of sides) {
    const claw = set(jib, 89 + s * 9, -84, 7)
    claw.name = s < 0 ? 'talonL' : 'talonR'
    cord(
      claw,
      navy,
      [
        [0, 0, 0],
        [15 * s, -20, 0],
        [17 * s, -38, 0],
        [2 * s, -51, 0],
      ],
      7,
      'pearl',
      11,
    )
    cord(
      claw,
      steel,
      [
        [0, 0, 4],
        [15 * s, -20, 4],
        [17 * s, -38, 4],
        [2 * s, -51, 4],
      ],
      4,
      'pearl',
      11,
    )
  }
}

export const circuitDetails = {
  64: vet,
  65: skater,
  66: projector,
  67: forklift,
  68: astronaut,
  69: professor,
  70: pilot,
  71: seraph,
}

function astronaut({ head, body, fore, boot, knee, shoulder }) {
  const dome = helmet(head, 0xfff5e6, 0x504072, gilt, 0.159)
  const arch = steps(29, (t) => {
    const a = (1.63 * t - 0.814) * Math.PI
    return v(0.448 * Math.sin(a), 0.494 * Math.cos(a), 0.181 + 0.176 * Math.cos(a))
  })
  seam(dome, 0x74659f, arch, 0.024, 51, 'pearl')
  seam(
    dome,
    gilt,
    arch.map((p) => v(p.x, p.y, p.z + 0.021)),
    0.008,
    51,
    'gold',
  )
  const base = set(body, 0, 356, -69)
  slab(base, 0xe3983a, 0, 0, 0, 161, 123, 71, 19, 'pearl')
  slab(base, 0xfff7e5, 0, 0, -27, 147, 109, 41, 12, 'pearl')
  const hatch = set(base, 0, 1, -48, 0, Math.PI)
  plated(hatch, 106, 88, 0x65558d, 'enamel', brass)
  for (let j = -1; j <= 1; j++) slab(hatch, j === 0 ? sky : white, 0, 5 + 14 * j, 12, 58, 6, 4, 2, 'lamp')
  for (const s of sides) {
    const tank = set(base, s * 57, -2, -42, 0, Math.PI)
    slab(tank, navy, 0, 0, 0, 15, 71, 18, 6)
    slab(tank, sky, 0, 3, 9, 6, 44, 5, 2, 'lamp')
    stud(tank, 0, -24, 9, orange, 3.6)
  }
  for (const s of sides) {
    const joint = set(head, s * 92, -69, -12)
    joint.name = s < 0 ? 'braidL' : 'braidR'
    const h = brush(joint, s, 2.94)
    const sealPort = set(head, 119 * s, -63, -22, 0, 1.19 * s, 0.4)
    bearing(sealPort, brass, 34, navy)
    for (let i = 0; i < 7; i++) {
      const tint = [deep, violet, silk, light, silk, violet, silk][i]
      const path = Array.from({ length: 16 }, (_, j) => {
        const t = j / 15,
          theta = t * (12.5 + 0.57 * i) + 0.93 * i
        const w = 13 + 10 * Math.sin(0.28 + i * 0.31)
        return [
          7 * i + t * 47 + w * Math.sin(theta) + 15,
          -(174 + i * 15) * t,
          -16 * t + w * Math.cos(theta),
          0.14 + (18.2 + 0.58 * i) * Math.pow(1 - t, 0.391),
        ]
      })
      h(tint, path)
    }
    const curl = brush(head, s, 3.792)
    curl(light, [
      [40, 33, 53, 7],
      [87, 38, 67, 16],
      [102, 8, 61, 14],
      [99, -13, 58, 12],
      [81, -17, 66, 8],
      [74, -8, 65],
    ])
    const shoulderPatch = set(shoulder(s), 22 * s, -16, 23, 0, s * 0.739)
    plated(shoulderPatch, 34, 32, orange, 'velvet', white)
    stud(shoulderPatch, 0, -2, 13, white, 9, 'pearl')
    ring(shoulderPatch, white, 0, -2, 15, 13, 1.61, 'pearl', 15, 0.09, 1.12)
    const watch = set(fore(s), s * 18, -24, 28, 0.283 * s, 0.52 * s)
    plated(watch, 34, 27, navy, 'enamel', white)
    slab(watch, sky, 0, 0, 13, 21, 7, 3, 2, 'lamp')
    const p = set(knee(s), 0, 12, 26, 0, 0.07 * s)
    plated(p, 41, 27, orange, 'enamel', white)
    gaiter(boot(s), s, orange, white)
    const valve = set(base, 83 * s, -13, -11, 0, 1.43 * s)
    bearing(valve, steel, 30, lemon)
    cord(
      base,
      navy,
      [
        [85 * s, -14, -11],
        [97 * s, -34, 7],
        [105 * s, -65, 68],
        [76 * s, -67, 103],
      ],
      7.41,
      'leather',
      18,
    )
  }
  const hook = set(head, -89, 58, 83, -0.125, -0.771, -0.413)
  star(hook, 22, gilt, lemon, 5)
  const comm = set(body, 0, 449, 6)
  lathe(
    comm,
    navy,
    [
      [-23, 62, 49],
      [-18, 69, 56],
      [11, 72, 64],
      [22, 69, 53],
      [22, 46, 42],
    ],
    'leather',
    36,
  )
  for (const y of [-15, 6, 13]) welt(comm, y === 6 ? white : lemon, y, 72, 64, 2.54, 'gold')
}

function professor({ head, body, boot, fore, shoulder }) {
  whiskers(head, 0)
  const pack = set(body, -19, 351, -79)
  slab(pack, navy, 0, 0, -3, 122, 144, 59, 11)
  const dial = set(pack, -87, -11, -4, 0, -1.871)
  bearing(dial, gilt, 38, sky)
  for (const s of sides) {
    const side = brush(head, s, 3.2)
    for (let i = 0; i < 5; i++) {
      side(i % 2 ? light : silk, [
        [54, 73 - i * 12, -34, 12],
        [101, 49 - i * 18, -15, 25],
        [121, 59 - i * 21, -11, 14],
        [139, 81 - i * 24, 0],
      ])
    }
    const brow = set(head, 41 * s, 22, 78, 0.229 * s, 0.431 * s)
    for (let j = 0; j < 3; j++) {
      const whisker = side(white, [
        [0, -31, 83, 4],
        [15, -28, 86 + j, 10],
        [29, -31 - j * 3, 83 + j, 9],
        [48, -37 - j * 2, 79 + j, 9],
        [63, -36 + j, 73, 6],
        [72, -23 + j, 69, 5],
        [69, -17, 62],
      ])
      whisker.userData.finish = 'velvet'
    }
    for (let j = 0; j < 3; j++) bead(brow, white, j * 9 * s, 2, 0, 20, 7 - j, 6, 'velvet', -j * 0.25 * s)
    const sleeve = fore(s)
    for (const y of [-45, -19]) stripe(sleeve, y, 31, sky, 3.9, 0, 'lamp')
    stripe(sleeve, -31, 31, 0x495bc5, 7.3, 0, 'pearl')
    const badge = set(shoulder(s), 23 * s, -19, 16, 0, 0.881 * s)
    plated(badge, 33, 23, cobalt, 'velvet', white)
    for (let i = -1; i < 2; i++) slab(badge, sky, 7 * i, 0, 15, 4, 13, 5, 1, 'lamp')
    sock(boot(s), s, navy)
    const battery = set(pack, 72 * s, 47, -2, 0.18 * s)
    lathe(
      battery,
      sky,
      [
        [-42, 1],
        [-39, 19],
        [24, 19],
        [31, 15],
        [33, 1],
      ],
      'glass',
      22,
    )
    for (const y of [-34, 21]) stripe(battery, y, 21, steel, 5, 0, 'pearl')
    cord(
      pack,
      sky,
      [
        [74 * s, 74, -7],
        [83 * s, 48, -25],
        [67 * s, -14, -45],
        [18 * s, -53, -31],
      ],
      5,
      'lamp',
      15,
    )
  }
  canisters(body, -1, 0x52baf7, 2)
  canisters(body, 1, sky, 4)
  const chainHook = set(body, 57, 314, 61, -0.053, 0.619)
  ring(chainHook, gilt, 4, -22, 4, 16, 4)
  stud(chainHook, 4, -1, 4, lemon, 6.66)
}

function jet(body, s) {
  const joint = set(body, 59 * s, 416, -69)
  joint.name = s < 0 ? 'bladeL' : 'bladeR'
  const wing = set(joint, 0, 0, 0, 0.177 * s, 0.088 * s)
  // Fan of three hinged exhaust vanes. Ion strips sit in the recesses,
  // between gunmetal frames. The knuckles pivot against the flight pack.
  const brackets = [
    [34, 15, 237],
    [74, 6, 281],
    [114, -17, 228],
  ]
  for (let i = 0; i < 3; i++) {
    const [l, y, d] = brackets[i]
    const fin = set(wing, l * s, y, -i * 7, 0.115 * s, -0.162 * s)
    const shape = [
      [-15, 13],
      [14, 34],
      [32, 5],
      [32, 29 - d],
      [12, -d],
      [-12, 36 - d],
    ]
    seal(
      fin,
      navy,
      shape.map(([x, y]) => [s * x, y]),
      9,
      'leather',
      3.92,
    )
    for (const z of [11, -9]) {
      const core = set(fin, 0, -13, z)
      const path = [
        [-9, -12],
        [28, 0],
        [27, 49 - d],
        [11, 26 - d],
        [-7, 59 - d],
      ]
      seal(
        core,
        i === 1 ? sky : 0x248fe9,
        path.map(([x, y]) => [s * x, y]),
        6,
        'lamp',
        2,
      )
      cord(
        core,
        0xd6f9ff,
        [
          [13 * s, -4, 6],
          [12 * s, -0.61 * d, 8],
          [11 * s, 28 - d, 6],
        ],
        1.91,
        'lamp',
        7,
      )
    }
    const guard = set(fin, 0, 0, 24)
    const armour = [
      [-22, 7],
      [11, 39],
      [35, 5],
      [39, -51],
      [12, -39],
      [-21, -71],
    ]
    seal(
      guard,
      steel,
      armour.map(([x, y]) => [x * s, y]),
      10,
      'pearl',
      3,
    )
    cord(
      guard,
      gilt,
      armour.slice(0, 5).map(([x, y]) => [x * s, y, 11]),
      3.67,
      'gold',
      16,
    )
    bearing(set(guard, 9 * s, -7, 12), lemon, 14, sky)
  }
}
function pilot({ head, body, shoulder, fore, knee, boot }) {
  slab(body, navy, 0, 367, -61, 163, 137, 65, 11)
  for (const s of sides) {
    jet(body, s)
    const hair = brush(head, s, 3.49)
    for (let i = 0; i < 4; i++) {
      const lightBlue = hair(silk, [
        [52, 63 - i * 9, 19, 13],
        [88, 26 - i * 7, 47, 17],
        [111, 8 - i * 8, 37, 13],
        [128, 16 - i * 12, 22, 9],
        [133, 36 - i * 15, 19],
      ])
      lightBlue.material.color.set([0x2f4aa1, 0x3985c9, 0x70beef, 0x4a7bcb][i])
      lightBlue.userData.finish = 'velvet'
    }
    if (s < 0)
      for (let i = 0; i < 3; i++) {
        const cut = brush(head, -1, 3.03)
        cut(i === 1 ? silk : violet, [
          [-41, 118, -49, 9],
          [27, 115 - i * 14, -25, 17],
          [81, 124 - i * 17, -12, 19],
          [119, 115 - i * 23, -13, 17],
          [138, 135 - i * 21, -18, 7],
          [136, 145 - i * 22, -21],
        ])
      }
    hair(light, [
      [8, 82, -33, 11],
      [45, 114, -34, 13],
      [84, 114, -31, 14],
      [109, 118, -11, 6],
      [109, 124, -8],
    ])
    const e = set(head, 92 * s, -23, 52)
    bearing(e, gilt, 9.42, sky)
    const pad = set(shoulder(s), 13 * s, 3, 4, -0.197 * s, 0.513 * s)
    bead(pad, 0x2556ac, 0, 0, 2, 37, 24, 37, 'enamel')
    stripe(pad, -13, 37, gilt, 4.91, 0, 'gold')
    star(set(pad, 1, 3, 36), 16, gilt, white)
    stripe(fore(s), -17, 32, gilt, 3.17, 0, 'gold')
    plated(set(knee(s), 0, 11, 29), 34, 26, steel)
    gaiter(boot(s), s, navy, sky)
  }
  const p = set(head, -81, 39, 87, -0.31, -0.475, -0.21)
  star(p, 26, gilt, sky, 5)
  cord(
    body,
    0x452d35,
    [
      [-73, 316, 46],
      [-33, 361, 71],
      [24, 394, 69],
      [62, 427, 31],
    ],
    11.4,
    'leather',
    18,
  )
  for (const f of [
    [-31, 360, 79],
    [23, 393, 75],
  ])
    buckle(set(body, ...f, 0.577), 21, 26)
}
function seraph({ head, body, shoulder, fore, boot }) {
  for (const s of sides) {
    const joint = set(head, 81 * s, 28, -45)
    joint.name = s < 0 ? 'braidL' : 'braidR'
    const tress = brush(joint, s, 2.3)
    for (let i = 0; i < 6; i++) {
      const path = Array.from({ length: 20 }, (_, j) => {
        const t = j / 19,
          a = 10 * t + 0.37 * i
        return [
          3 + 4 * i + 72 * t + 27 * Math.sin(a + t * i),
          -(303 + 19 * i) * t,
          -7 * i + 31 * Math.cos(a + t * i),
          0.09 + (20 - i * 0.31) * (1 - t ** 2) ** 0.51,
        ]
      })
      const mesh = tress(silk, path)
      mesh.userData.finish = 'velvet'
      mesh.material.color.set([0xe1d1fa, 0x968bd5, 0xb3a9f4, 0xe9e2ff, 0xfffaff, 0xc9c0f1][i])
    }
    const crest = set(head, 105 * s, 34, 21, 0.85 * s, 0.294 * s)
    featherWing(crest, s, white, 0xcebaf7, gilt, 0.795)
    const drop = set(head, s * 86, -32, 58)
    drop.name = s < 0 ? 'dropL' : 'dropR'
    stud(drop, 0, 0, 3, gilt, 5.89)
    diamond(set(drop, 0, -24, 1), sky, 12)
    const plait = sidePlaitShort(head, s)
    diamond(plait, sky, 10)
    const panel = set(body, 78 * s, 315, -6, -0.157 * s, 0.49 * s)
    const shape = [
      [-29, 5],
      [34, 14],
      [47, -63],
      [83, -130],
      [52, -114],
      [67, -171],
      [24, -149],
      [10, -192],
      [-11, -118],
    ]
    seal(
      panel,
      0xfff7ff,
      shape.map(([x, y]) => [s * x, y]),
      7,
      'pearl',
      2.37,
    )
    cord(
      panel,
      gilt,
      shape.map(([x, y]) => [s * x, y, 9]),
      2.43,
      'gold',
      37,
      6,
      true,
    )
    for (let i = 0; i < 4; i++)
      diamond(set(panel, (18 + i * 7) * s, -19 - i * 33, 11, -0.13 * s), i % 2 ? lilac : sky, 9.5)
    const top = set(shoulder(s), s * 3, 0, 0, -0.313 * s, 0.18 * s)
    bead(top, white, 0, 0, 0, 37, 17, 37, 'pearl')
    stripe(top, -9, 36, gilt, 2.8, 0, 'gold')
    stripe(fore(s), -22, 31, steel, 8, 0, 'pearl')
    diamond(set(fore(s), s * 19, -25, 26, 0, s * 0.681), sky, 10)
    sock(boot(s), s, gilt, 1)
  }
  const sealRoot = set(head, 0, 203, 89, 0, 0, -0.13)
  diamond(sealRoot, gilt, 16)
  chain(
    head,
    [
      [0, 202, 90],
      [0, 180, 95],
      [0, 164, 91],
    ],
    gilt,
    1.44,
    12,
  )
  const jewel = set(head, 0, 63, 94, 0, 0, -0.2)
  diamond(jewel, sky, 17)
  for (const s of sides)
    cord(
      head,
      gilt,
      [
        [0, 59, 94],
        [27 * s, 77, 87],
        [77 * s, 79, 61],
        [98 * s, 61, 31],
      ],
      2.16,
      'gold',
      18,
    )
}
function sidePlaitShort(head, s) {
  const p = set(head, 72 * s, 61, 4)
  weave(
    p,
    (t, x, z) => [(19 + 16 * t + 29 * Math.sin(t * 2.41) + x) * s, -182 * t, 31 - t * 28 + z],
    [0, 0, 1],
    11.7,
    1.68,
  )
  return set(p, 53 * s, -168, 6)
}
