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
  deep,
  pearl,
  steel,
  cobalt,
  stud,
  rosette,
  lapel,
  chain,
  stripe,
  doubleBow,
  sock,
  fleece,
} from './finery.mjs'
import { pendant } from './dynasty.mjs'

import { bonnet, welt } from './millinery.mjs'
import { marshalCut } from './outfitCeremony.mjs'
import { jacketSurface, cloth, seam, steps, v, group } from './outfitTailor.mjs'
import { knot } from './cutsFestival.mjs'

import { diamond } from './detailDune.mjs'
const garnet = 0x921838,
  plum = 0x6b286b,
  lilac = 0xc5a4ff,
  rose = 0xf47fbc,
  midnight = 0x282046,
  cream = 0xffecd0,
  lemon = 0xffd24c,
  sky = 0x238acf,
  cloud = 0xeaedff

// Each border is evaluated against the dress surface: flutes, beadwork,
// contrasting lining and embroidered vines stay together on a moving hem.
function promenade(body, shade, contrast, trim, mode = 0) {
  const hem = group(body, 'hem', 0, 1.08, 0)
  const long = mode === 2
  function layer(level) {
    const taffeta = level === 3
    const pleats = [26, 22, 17, 12][level]
    const start = taffeta ? (long ? 0.093 : 0.31) : 0
    const hemline = long ? 0.832 : 0.545
    const panel = (u, t, depth = 0) => {
      const a = start + u * (tau - 2 * start)
      const lift = taffeta ? (0.17 + 0.04 * Math.sin(5 * a)) * Math.max(0, Math.cos(a)) : 0.026
      const wave = Math.cos(pleats * a + 0.153 * t + 0.35 * level)
      const h = hemline - 0.067 * Math.min(2, level) - lift + 0.011 * wave + 0.119 * (1 - Math.cos(a))
      const width =
        0.245 +
        0.007 * level +
        t ** 0.669 * (0.189 + 0.026 * level + level * level * 0.003 + 0.071 * (1 - Math.cos(a))) +
        depth +
        0.022 * t * wave
      const p = v(Math.sin(a) * width, -h * t, 0.016 + Math.cos(a) * (width - 0.04))
      p.value = 0.933 + 0.064 * wave
      return p
    }
    const c = taffeta ? shade : level === 1 ? contrast : long ? lilac : cream
    cloth(hem, c, 115, 14, (u, t) => panel(u, t), { wrapU: !taffeta, flip: true }, 'velvet')
    const rim = (t) => steps(126, (u) => panel(u, t, 0.0047))
    seam(
      hem,
      taffeta ? trim : level === 1 ? cream : shade,
      rim(0.993),
      taffeta ? 0.0111 : 0.0083,
      141,
      taffeta ? 'gold' : 'velvet',
    )
    if (taffeta) {
      seam(hem, trim, rim(0.932), 0.0043, 141, 'gold')
      for (const s of sides) {
        const point = (u, t, offset = 0) => panel(s < 0 ? u : 1 - u, t, offset)
        seam(
          hem,
          trim,
          steps(19, (t) => point(0.002, t, 0.004)),
          0.0098,
          26,
          'gold',
        )
        for (let j = 0; j < 4; j++) {
          const x = 0.037 + j * 0.092
          const b = (t, dy = 0) => point(x + 0.037 * t, 0.802 - 0.093 * Math.sin(t * 5.53) + dy, 0.016)
          seam(
            hem,
            trim,
            steps(16, (t) => b(t)),
            0.0046,
            23,
            'gold',
          )
          const p = b(0.41, 0.025)
          const f = set(hem, p.x * 300, p.y * 300, p.z * 300, 0.17 * j, -s * (0.4 + x * 4))
          if (mode === 0) petals(f, 0xffeda8, 9.73, gilt, 'velvet', 6)
          else star(f, mode === 2 ? 14 : 10, trim, cloud, mode === 2 ? 4 : 5)
        }
        if (long) {
          for (let j = 0; j < 18; j++) {
            const u = j * 0.026 + 0.017,
              t = 0.27 + 0.071 * (j % 5)
            const p = point(u, t, 0.011)
            stud(hem, p.x * 300, p.y * 300, p.z * 300, cloud, j % 3 ? 2.6 : 4.25, 'pearl')
          }
        }
      }
    }
  }
  for (let k = 0; k <= 3; k++) layer(k)
  doubleBow(set(body, 0, 331, -92, 0, Math.PI), shade, contrast, 1.753)
}
function violin({ head, body, boot, fore, shoulder }) {
  promenade(body, garnet, 0x4b172f, gilt)
  const crown = brush(head, 1, 3.32)
  for (let i = 0; i < 5; i++) {
    const d = 13 * i
    crown(i % 2 ? silk : violet, [
      [15, 72, -57 + d, 15],
      [29, 104, -36 + d, 20],
      [1, 114, -20 + d, 16],
      [-45, 102, -9 + d, 18],
      [-85, 79, 5 + d, 13],
      [-112, 48, d + 11, 8],
      [-114, 22, d + 22],
    ])
  }
  crown(light, [
    [22, 84, 39, 8],
    [19, 113, 27, 10],
    [51, 128, 36, 10],
    [83, 113, 42, 9],
    [96, 78, 41, 5],
    [111, 70, 44],
  ])
  const rose = set(head, -89, 59, 85, 0.274, -0.593, -0.208)
  for (let i = 0; i < 3; i++) {
    const t = set(rose, -i * 12, -i * 6, -0.27 * i, -0.364 * i)
    for (let j = 0; j < 3; j++)
      bead(t, 0x30152e, -j * 11, 2 - j * 14, -17, 14, 34, 5, 'velvet', 0.96 + 0.34 * j)
    pendant(t, 53 + i * 12, white)
  }
  for (let i = 0; i < 4; i++) {
    const k = 4 - i
    const bud = set(rose, 1, 8, 4 + i * 3, 0.752 * i)
    for (let j = 0; j < 6; j++) {
      const piece = set(bud, 0, 0, 0, (j * tau) / 6)
      bead(
        piece,
        i % 2 ? 0xba1c3b : 0x941535,
        0,
        k * 7,
        0,
        k * 5.69,
        k * 2.55,
        5,
        'velvet',
        0.41,
        0,
        0.33,
        12,
      )
    }
  }
  for (const s of sides) {
    const h = brush(head, s)
    h(silk, [
      [51, 74, 18, 12],
      [98, 32, 55, 19],
      [101, -9, 46, 17],
      [121, -24, 31, 13],
      [138, -12, 15, 6],
      [132, 2, 5],
    ])
    cord(
      head,
      gilt,
      [
        [70 * s, -29, 47],
        [83 * s, -31, 51],
        [89 * s, -39, 57],
      ],
      2.24,
      'gold',
      9,
    )
    const drop = set(head, s * 89, -39, 57)
    drop.name = 'drop' + (s < 0 ? 'L' : 'R')
    diamond(set(drop, 0, -17), 0xdd014b, 10)
    stud(drop, 0, 0, 0, gilt, 6.2)
    sock(boot(s), s, garnet, 1)
    fleece(fore(s), 29, -32, 6.27, cream)
    const pad = shoulder(s)
    stripe(pad, -21, 30, 0x461933, 4.78)
    stripe(pad, -17, 30, gilt, 1.4, 0, 'gold')
  }
  const pendantPin = set(body, 1, 417, 63, 0, 0.02, -0.304)
  diamond(pendantPin, 0xd5023a, 17)
}
function parade({ body, head, fore, boot }) {
  const h = set(head, -66, 96, -33, 0.421, -0.48, 0.121)
  lathe(
    h,
    midnight,
    [
      [-4, 79, 72],
      [3, 99, 89],
      [73, 104, 95],
      [86, 109, 99],
      [90, 104, 91],
      [88, 1],
    ],
    'velvet',
    40,
  )
  for (const y of [3, 49, 76]) welt(h, gilt, y, 100 + y * 0.086, 91 + y * 0.086, 3.77, 'gold')
  const badge = set(h, -17, 41, 99)
  for (let j = 0; j < 6; j++) {
    const plume = set(badge, j * 3, j * 12, 0, -0.85 + j * 0.192)
    bead(plume, white, 0, 24, 0, 9, 31 - 2 * j, 6, 'pearl')
  }
  lapel(badge, midnight, gilt)
  for (const s of sides) {
    const h = brush(head, s, 3.17)
    h(light, [
      [78, 37, 25, 12],
      [104, 25, 34, 12],
      [131, 33, 21, 17],
      [145, 43, 21, 7],
      [154, 65, 28],
    ])
    h(silk, [
      [83, 29, 33, 16],
      [118, 3, 37, 15],
      [140, 5, -8, 12],
      [163, 26, -12, 6],
      [165, 47, -15],
    ])
    stripe(fore(s), -24, 32, cobalt, 5.64)
    fleece(boot(s), 27, 30, 5, white)
    sock(boot(s), s, midnight)
  }
  cord(
    body,
    midnight,
    [
      [-66, 433, 18],
      [-42, 412, 57],
      [2, 366, 78],
      [67, 312, 60],
    ],
    9.91,
    'leather',
    20,
  )
  for (let i = 0; i < 3; i++) {
    const p = set(body, -16, 417 - i * 21, 66 + i * 6, -0.051)
    cord(
      p,
      cream,
      [
        [-28, 0, 0],
        [16, -6, 5],
        [57, 0, -1],
      ],
      3.92,
      'velvet',
      13,
    )
    for (const x of [-26, 56]) stud(p, x, 0, 2, gilt, 5.41)
  }
}

function diva({ head, body, boot, shoulder, knee, fore }) {
  for (const s of sides) {
    knot(head, s * 98, 87, -54, 0.784)
    const cup = set(head, 136 * s, 0, 28, 0.153 * s, 0.947 * s)
    ring(cup, gilt, 0, 0, 0, 33, 3.82, 'gold')
    bead(cup, pearl, 0, 0, 0, 33, 34, 18, 'pearl')
    star(set(cup, 0, 0, 17, 0.395 * s), 22, gilt, lemon, 5)
    const hair = brush(head, s, 3.32)
    hair(silk, [
      [91, 86, -54, 11],
      [117, 39, -78, 19],
      [139, -27, -53, 16],
      [129, -69, -17, 16],
      [106, -97, -16, 14],
      [116, -147, -28, 14],
      [148, -164, -32, 7],
      [166, -141, -49],
    ])
    const hairpin = set(head, 92 * s, 60, 70, -0.319 * s, 0.62 * s)
    bead(hairpin, rose, 0, 0, -8, 8.8, 8.8, 11, 'velvet')
    star(hairpin, 15, gilt, lemon, 5)
    const trim = shoulder(s)
    stripe(trim, -26, 30, white, 6.36)
    stripe(trim, -34, 30, rose, 2.78)
    sock(boot(s), s, rose, 1)
    doubleBow(set(boot(s), s * 22, 19, 24, 0.34 * s, 0.47 * s), rose, white, 0.415)
    stripe(knee(s), 13, 24.66, 0x271f45, 4.89)
    stud(knee(s), 0, 14, 25, gilt, 5.3)
  }
  doubleBow(set(body, 0, 425, 57), rose, white, 0.865)
  for (const s of sides) fleece(fore(s), 28, -36, 7, cream)
  for (let j = 0; j < 19; j++) {
    const a = (tau * j) / 19
    const petal = set(body, 119 * Math.sin(a), 244, 104 * Math.cos(a), 0, a, 0.347)
    seal(
      petal,
      [0x94d2ff, lilac, rose, white][j % 4],
      [
        [-19, 8],
        [19, 8],
        [19, -16],
        [0, -31],
        [-19, -12],
      ],
      3,
      'velvet',
      1.5,
    )
    star(set(petal, 0, -7, 5), 9, gilt, white, 4)
  }
}
function jazz({ head, body, boot, fore, shoulder }) {
  const h = bonnet(head, 0.181, -0.131)
  const badge = set(h, -43, 13, 137, -0.036, -0.18)
  star(badge, 21, gilt, 0x76e7ff, 5)
  // A woven gold braid and the two halves of a striped dinner jacket.
  cord(
    h,
    gilt,
    [
      [-115, 9, 69],
      [-63, 7, 119],
      [0, 8, 139],
      [74, 9, 119],
      [112, 10, 79],
    ],
    2.4,
    'gold',
    27,
  )
  const surface = jacketSurface(marshalCut)
  for (const s of sides) {
    for (let k = 0; k < 9; k++) {
      const a = s * (0.505 + 0.249 * k)
      const path = steps(21, (t) => surface(a, 1.397 - t * 0.55, 0.0016))
      seam(body, 0x968cce, path, 0.00353, 24, 'velvet', false, 5)
    }
  }
  const t = set(h, -76, 31, 109, 0.199, -0.65)
  for (const s of sides) {
    const q = brush(head, s, 3.38)
    q(light, [
      [67, 21, 52, 11],
      [86, 3, 68, 14],
      [109, -26, 41, 16],
      [129, -39, 24, 7],
      [153, -17, 3],
    ])
    const ear = set(head, 94 * s, -39, 35)
    ear.name = 'drop' + (s < 0 ? 'L' : 'R')
    stud(ear, 0, 0, 0, gilt, 5.69)
    ring(ear, gilt, 0, -15, 0, 13, 3.1)
    for (const offset of [-1, 0, 1]) {
      const a = 0.42 * offset
      for (const piece of [shoulder(s), fore(s)])
        cord(
          piece,
          0xded4fe,
          [
            [26 * Math.sin(a), -1, 26 * Math.cos(a)],
            [31 * Math.sin(a), -29, 31 * Math.cos(a)],
            [29 * Math.sin(a), -54, 29 * Math.cos(a)],
          ],
          1.16,
          'cloth',
          8,
        )
    }
    sock(boot(s), s, midnight)
    for (let j = 0; j < 4; j++) {
      const p = set(t, -j * 10, j * 11, 14, 0.55 - 0.099 * j)
      bead(p, white, -10 * s, 16, 0, 10, 31 - j * 3, 6, 'pearl', 0.45 * s)
    }
  }
  doubleBow(set(body, 2, 422, 68), 0xb29dda, white, 0.86)
  chain(
    body,
    [
      [-85, 326, 51],
      [-53, 284, 81],
      [-17, 286, 86],
      [0, 319, 81],
    ],
    gilt,
    1.85,
  )
}

function jester({ head, body, boot, fore }) {
  const blue = 0x293467
  const collar = set(body, 0, 442, 4)
  for (let j = 0; j < 22; j++) {
    const a = (tau * j) / 22
    bead(collar, cream, 62 * Math.sin(a), 0, 58 * Math.cos(a), 10, 23, 23, 'cloth', 0.183, a, 0.071, 11)
  }
  for (const s of sides) {
    const h = brush(head, s)
    h(light, [
      [55, 43, 55, 9],
      [86, 17, 61, 13],
      [113, 8, 47, 16],
      [139, 19, 29, 9],
      [154, 44, 17],
    ])
    h(violet, [
      [71, 16, 37, 13],
      [81, -3, 62, 14],
      [96, -31, 42, 12],
      [124, -38, 26, 7],
      [140, -29, 12],
    ])
    fleece(fore(s), 31, -32, 12, cream)
    sock(boot(s), s, garnet, 3)
    const stream = set(body, 53 * s, 348, -49, -0.4 * s, 0.53 * s)
    const a = s > 0 ? blue : 0x9a1530
    const p = [
      [-17, -47],
      [-44, 28],
      [-112, 7],
      [-141, -60],
      [-117, -126],
      [-99, -86],
      [-48, -100],
      [-3, -127],
    ]
    seal(
      stream,
      a,
      p.map(([x, y]) => [x * s, y]),
      8,
      'velvet',
      3.2,
    )
    for (const [x, y] of [
      [-112, -123],
      [-11, -127],
    ])
      bead(stream, gilt, x * s, y, 0, 14.81, 14.81, 15, 'gold')
  }
  for (let i = 0; i < 21; i++) {
    const a = (i * tau) / 21
    const rhomb = set(body, 126 * Math.sin(a), 253, 115 * Math.cos(a), 0, a, -0.073)
    seal(
      rhomb,
      [cream, garnet, blue][i % 3],
      [
        [0, 37],
        [19, 6],
        [2, -31],
        [-19, 0],
      ],
      6,
      'velvet',
      1,
    )
    cord(
      rhomb,
      gilt,
      [
        [0, 37, 4],
        [19, 6, 6],
        [2, -31, 5],
      ],
      1.6,
      'gold',
      7,
    )
    stud(rhomb, 2, -31, 4, gilt, 6.15)
  }
}
function magic({ head, body, boot, shoulder, fore }) {
  promenade(body, plum, lilac, gilt, 1)
  const h = bonnet(head, 0.181, -0.131)
  rosette(set(h, -92, 26, 107, 0.25, -0.77), lilac, 21, gilt)
  const spray = set(h, -61, 31, 118, 0.16, -0.56)
  for (let i = 0; i < 5; i++)
    bead(spray, cloud, -42 - i * 6, 23 + i * 9, 2, 11, 52 - 3 * i, 6, 'pearl', 0.6 - i * 0.052)
  diamond(set(spray, -9, 3, 19), plum, 23)
  for (const s of sides) {
    const g = set(head, 84 * s, 17, -33)
    g.name = 'braid' + (s < 0 ? 'L' : 'R')
    for (let i = 0; i < 6; i++) {
      const h = brush(g, s, 2.81)
      const path = Array.from({ length: 17 }, (_, j) => {
        const f = j / 16,
          a = 12.61 * f + 0.71 * i
        const r = 17 + 9 * Math.sin(f * 3.27)
        const turn = 20 * Math.sin((12 + i * 0.506) * f + 0.76 * i)
        return [
          8 + 10 * i + turn + 30 * f + r * Math.sin(a),
          -f * (202 + 18 * i),
          -56 * f + r * Math.cos(a) + 9 * i,
          Math.max(0.11, (23 - i) * Math.pow(1 - f, 0.45)),
        ]
      })
      h([deep, violet, light, silk, violet, silk][i], path)
    }
    const hair = brush(head, s, 2.92)
    hair(silk, [
      [76, 24, 57, 12],
      [89, -18, 61, 11],
      [76, -46, 69, 8],
      [89, -69, 57, 9],
      [106, -74, 47, 6],
      [117, -65, 37],
    ])
    const ear = set(head, s * 93, -28, 62)
    ear.name = 'drop' + (s < 0 ? 'L' : 'R')
    pendant(ear, 42, lilac)
    sock(boot(s), s, plum, 1)
    const shelf = set(shoulder(s), s * 5, 11, 0)
    bead(shelf, 0x592361, 0, 0, 0, 36, 11, 36, 'velvet', 0.15 * s)
    stripe(shelf, -3, 36, gilt, 2.09, 0, 'gold')
    fleece(fore(s), 30, -33, 8, white)
  }
  const tie = set(body, 0, 427, 69)
  doubleBow(tie, plum, lemon, 0.836)
  diamond(set(tie, 0, 0, 17), lilac, 14.38)
}
function maestro({ head, body, boot, fore }) {
  const dark = 0x2d2533
  for (const s of sides) {
    const lock = brush(head, s, 3.18)
    lock(silk, [
      [44, 96, -29, 15],
      [89, 101, 0, 16],
      [123, 112, -6, 12],
      [149, 132, 21, 6],
      [151, 142, 23],
    ])
    lock(violet, [
      [0, -30, 81, 5],
      [17, -26, 85, 12],
      [31, -34, 83, 12],
      [53, -39, 74, 13],
      [65, -29, 70, 9],
      [69, -17, 59, 4],
      [63, -6, 51],
    ])
    lock(light, [
      [2, -34, 84, 6],
      [22, -33, 89, 8],
      [43, -42, 87, 10],
      [62, -41, 81, 7],
      [76, -31, 68, 6],
      [79, -16, 64, 4],
      [77, -4, 53],
    ])
    bead(head, 'beard', 43 * s, 32, 70, 26, 7, 5, 'velvet', s * 0.189)
    const bracer = set(fore(s), 0, -26, 0)
    stripe(bracer, -6, 32, gilt, 3.27, 0, 'gold')
    stripe(bracer, 11, 31, gilt, 2.12, 0, 'gold')
    star(set(bracer, s * 22, 1, 23, 0, 0.67 * s), 11, gilt, lemon, 4)
    sock(boot(s), s, dark)
    // Two cloth panels cut from the waist. Both hems and the musical
    // staff are traced in surface coordinates to follow the same folds.
    const tail = (u, t, depth = 0) => {
      const wave = Math.sin(9.13 * u + 1.38 * t + t * t)
      const width = 0.212 + t * 0.239
      const x = 0.019 + u * width + t * (0.085 + 0.041 * Math.sin(t * 2.9)) + 0.025 * t * wave
      const length = 0.775 + 0.087 * Math.sin(5.1 * u + 0.1) - 0.171 * Math.pow(u, 2)
      const z =
        -0.205 + 0.125 * Math.pow(u, 2) - t * (0.294 - 0.036 * wave) + 0.027 * wave + 0.072 * t * t - depth
      const p = v(x * s, 1.104 - t * length, z)
      p.value = 0.933 + 0.067 * wave
      return p
    }
    cloth(body, dark, 33, 21, (u, t) => tail(u, t), { flip: s < 0 }, 'velvet')
    const stitch = (fn, r, c = gilt) => seam(body, c, steps(32, fn), r, 36, 'gold')
    for (const edge of [0, 1]) stitch((t) => tail(edge, t), 0.008)
    stitch((u) => tail(u, 1), 0.008)
    stitch((u) => tail(u, 0.958, 0.003), 0.0034)
    for (let line = 0; line < 5; line++) {
      stitch((u) => tail(0.07 + u * 0.86, 0.688 + 0.044 * line, 0.005), 0.0037, 0xd6a74e)
    }
    for (let i = 0; i < 3; i++) {
      const u = 0.223 + i * 0.249,
        t = 0.825 + (s < 0 ? -1 : 1) * [0.031, -0.086, -0.044][i]
      const p = tail(u, t, 0.011)
      bead(body, white, p.x * 300, p.y * 300, p.z * 300, 6.42, 4.85, 3.3, 'pearl', 0.38, 0, 0, 10)
      const x = u - 0.035 * s
      seam(
        body,
        white,
        steps(15, (k) => tail(x, t - 0.125 * k, 0.013)),
        0.0052,
        17,
        'pearl',
      )
      seam(
        body,
        white,
        steps(9, (k) => tail(x - 0.076 * s * k, t - 0.125 + 0.029 * k, 0.013)),
        0.0051,
        10,
        'pearl',
      )
    }
    for (let j = 0; j < 5; j++) {
      const p = tail(0.89, 0.191 + 0.116 * j, -0.005)
      bead(body, gilt, p.x * 300, p.y * 300, p.z * 300, 3.53, 7.74, 3, 'gold', 0.41 * s)
    }
  }
  doubleBow(set(body, 0, 418, 72), white, cream, 1.029)
}
function moon({ head, body, boot, fore, shoulder }) {
  promenade(body, 0x1b225b, 0x322568, 0xe4dafb, 2)
  for (const s of sides) {
    const wire = set(head, 91 * s, -36, 57)
    wire.name = 'drop' + (s < 0 ? 'L' : 'R')
    pendant(wire, 29, sky)
    star(set(wire, 0, -14, 4), 9, steel, white, 4)
    const q = brush(head, s, 3.34)
    for (let i = 0; i < 3; i++) {
      const a = i * 14
      const hair = q(white, [
        [83, 20, 32, 7],
        [109, 4 - i * 4, 36, 11],
        [112 + a, -64, 18, 12],
        [98 + a, -103, 7, 10],
        [125 + a, -133, 6, 11],
        [136 + a, -159, -11, 12],
        [116 + a, -182, -34, 8],
        [114 + a, -207, -53, 4],
        [125 + a, -221, -47],
      ])
      hair.userData.finish = 'velvet'
      hair.material.color.set([0x5189ba, 0x295582, 0x423e84][i])
    }
    const arm = set(shoulder(s), s * 6, 0, 0, -0.14 * s)
    bead(arm, 0x303573, 0, 0, 0, 35, 20, 35, 'velvet')
    stripe(arm, -12, 34, steel, 2.61, 0, 'pearl')
    star(set(arm, 7 * s, 0, 34, 0, 0.39 * s), 15, steel, white, 5)
    const sleeve = fore(s)
    fleece(sleeve, 27, -36, 5.74, cloud)
    stripe(sleeve, -27, 29, steel, 2.48, 0, 'pearl')
    sock(boot(s), s, midnight)
  }
  chain(
    head,
    [
      [-106, 82, 63],
      [-63, 67, 94],
      [-21, 73, 92],
      [33, 107, 68],
      [79, 86, 51],
    ],
    steel,
    2.3,
  )
  const bloom = set(head, -113, 47, 69, 0.41, -0.386)
  for (let j = 0; j < 3; j++) {
    rosette(set(bloom, -j * 8, -j * 17, 2, j * 0.355), j ? 0x526bc4 : 0x2852bb, j ? 14 : 23, white)
  }
  cord(
    head,
    gilt,
    [
      [-132, 43, 78],
      [-115, 43, 84],
      [-98, 43, 87],
      [-80, 43, 90],
    ],
    2.0,
    'gold',
    14,
  )
  for (let j = -1; j < 3; j++) {
    const drop = set(head, -112 + 16 * j, 43, 84 + 3 * j, 0.15)
    pendant(drop, 47 + 15 * j, 0xb77bff)
  }
  diamond(set(body, -4, 323, 85), 0x43a4ff, 23)
  for (let i = 0; i < 3; i++)
    chain(
      body,
      [
        [-71, 410 + i * 6, 48],
        [-38, 397 + i * 6, 64],
        [0, 385 + i * 6, 76],
        [39, 394 + i * 6, 61],
        [68, 421 + i * 6, 45],
      ],
      steel,
      1.37,
    )
}
export const stageDetails = {
  56: violin,
  57: parade,
  58: diva,
  59: jazz,
  60: jester,
  61: magic,
  62: maestro,
  63: moon,
}
