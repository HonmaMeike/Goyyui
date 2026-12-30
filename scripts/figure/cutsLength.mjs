import { brush, backcomb, both, tau, front, back, flank, deep, violet, silk, light } from './cutsShape.mjs'
import { parting, curtains, diagonal, openBrow, wings } from './cutsFringe.mjs'
import { dots, fillet } from './turning.mjs'

// Let each wave run on a slightly different phase. The lower portions
// sweep behind the collar, keeping the chin and shoulder insignia clear.
function cascadeBack(head, length, flow) {
  for (let i = -4; i <= 4; i++) {
    const u = i / 4,
      x = u * 116,
      z = -135 + u * u * 61
    const t = Math.sin(1.45 * i + 0.3)
    const y = -length + t * 13 + u * u * 16
    const curl = i % 3 === 0 ? -1 : 1
    const bend = flow + t * 16
    const normal = [u * 0.6, 0, -1]
    const b = brush(head, 1, 2.72)
    b(
      i % 2 === 0 ? violet : deep,
      [
        [x * 0.56, 82, -37, 21],
        [x * 0.82, 66, z * 0.62, 30],
        [x, 23, z * 0.81, 34],
        [x - 12, -29, z * 0.94, 32],
        [x - 4, y * 0.39, z * 0.92 - 12, 29],
        [x + bend * 0.54, y * 0.58, z - 20, 26],
        [x + bend * 0.92, y * 0.76, z - 18, 22],
        [x + bend + 11 * curl, y * 0.899, z - 11, 16],
        [x + bend + 19 * curl, y * 0.99, z + 4, 10],
        [x + bend + 34 * curl, y - 9, z + 19],
      ],
      normal,
    )
    b(
      i % 2 === 0 ? silk : violet,
      [
        [x * 0.43, 78, -41, 10],
        [x * 0.69, 80, z * 0.72, 18],
        [x * 0.83, 59, z * 0.93, 21],
        [x + 4, 23, z - 12, 21],
        [x + 7, -19, z - 18, 20],
        [x - 6, y * 0.32, z - 27, 18],
        [x - 2, y * 0.51, z - 38, 16],
        [x + bend * 0.67, y * 0.68, z - 41, 13],
        [x + bend + 16 * curl, y * 0.84, z - 37, 8],
        [x + bend + 36 * curl, y * 0.9, z - 23],
      ],
      normal,
    )
  }
}
function ripples(head, capped) {
  backcomb(head, { trim: 4, width: 0.94, count: 10 })
  if (!capped) parting(head, -1)
  if (capped) curtains(head)
  else diagonal(head, -1)
  cascadeBack(head, 207, capped ? -9 : 19)
  for (const s of both) {
    const h = brush(head, s, 3.05)
    h(deep, [
      [68, 61, -14, 23],
      [91, 34, 16, 31],
      [112, 3, 8, 31],
      [123, -37, -6, 27],
      [116, -76, -32, 26],
      [116, -121, -62, 21],
      [126, -152, -99, 16],
      [141, -167, -124],
    ])
    h(violet, [
      [57, 84, 12, 18],
      [81, 49, 45, 22],
      [91, 21, 52, 21],
      [105, -4, 46, 15],
      [120, -28, 34, 14],
      [118, -52, 24, 13],
      [103, -72, 12, 10],
      [84, -73, 2],
    ])
    h(silk, [
      [73, 61, 27, 12],
      [91, 32, 57, 16],
      [108, 13, 59, 14],
      [132, 6, 48, 10],
      [145, 10, 36, 6],
      [150, 21, 24],
    ])
    h(violet, [
      [93, 47, 5, 14],
      [117, 19, 22, 21],
      [140, -10, 13, 20],
      [146, -40, -8, 17],
      [129, -75, -37, 14],
      [124, -102, -58, 11],
      [137, -128, -79, 8],
      [155, -137, -86],
    ])
    h(silk, [
      [90, 45, -12, 19],
      [119, 27, -21, 24],
      [125, -13, -30, 22],
      [141, -53, -44, 19],
      [157, -89, -55, 17],
      [154, -121, -68, 13],
      [140, -145, -86, 9],
      [124, -147, -104],
    ])
    h(
      violet,
      [
        [108, 41, -47, 14],
        [135, 11, -53, 22],
        [134, -30, -75, 24],
        [119, -73, -89, 21],
        [134, -132, -111, 19],
        [157, -165, -126, 13],
        [175, -176, -133, 8],
        [192, -168, -128],
      ],
      flank,
    )
    h(
      light,
      [
        [87, 37, 38, 6],
        [109, 8, 59, 6],
        [129, -19, 46, 5],
        [131, -42, 35, 4],
        [117, -67, 24, 3],
        [101, -77, 13],
      ],
      front,
      8,
    )
    h(
      silk,
      [
        [117, 18, -31, 6],
        [147, -17, -25, 7],
        [163, -58, -31, 6],
        [163, -87, -38, 5],
        [151, -115, -49, 4],
        [150, -144, -72, 3],
        [167, -160, -88],
      ],
      front,
      8,
    )
  }
  if (capped) {
    const b = brush(head)
    b(silk, [
      [-32, 59, 66, 15],
      [-59, 25, 79, 12],
      [-84, 10, 73, 10],
      [-106, 9, 65, 8],
      [-125, 26, 49],
    ])
    b(
      light,
      [
        [-48, 50, 69, 6],
        [-73, 20, 83, 6],
        [-98, 17, 77, 4],
        [-116, 27, 69, 3],
        [-121, 38, 59],
      ],
      front,
      8,
    )
  } else {
    const b = brush(head)
    b(violet, [
      [38, 94, 19, 13],
      [64, 76, 43, 21],
      [66, 41, 62, 17],
      [73, 13, 62, 14],
      [76, -15, 55, 11],
      [66, -38, 58, 7],
      [48, -43, 63],
    ])
  }
}

function cascade(head) {
  ripples(head, false)
}
function waves(head) {
  ripples(head, true)
}

function raven(head) {
  backcomb(head, { trim: 5, flow: 13, count: 10 })
  parting(head, -1)
  diagonal(head, -1)
  wings(head, { lift: -7, spread: -7 })
  const h = brush(head, 1, 2.95)
  h(violet, [
    [-10, 91, 28, 22],
    [9, 106, 54, 25],
    [35, 93, 75, 25],
    [57, 69, 74, 18],
    [87, 52, 66, 12],
    [118, 51, 47],
  ])
  h(
    light,
    [
      [20, 103, 44, 6],
      [46, 93, 71, 7],
      [61, 69, 84, 6],
      [79, 45, 76, 4],
      [106, 34, 54],
    ],
    front,
    8,
  )
  h(violet, [
    [14, 113, 9, 15],
    [46, 127, 23, 16],
    [81, 119, 21, 13],
    [112, 100, 13, 8],
    [131, 99, 3],
  ])
  h(silk, [
    [7, 93, 39, 13],
    [-24, 108, 57, 16],
    [-56, 93, 69, 18],
    [-70, 61, 71, 13],
    [-77, 19, 67, 11],
    [-91, -14, 60, 8],
    [-111, -27, 45],
  ])
  h(violet, [
    [-71, 54, 27, 12],
    [-87, 28, 51, 17],
    [-93, 1, 46, 15],
    [-89, -31, 43, 14],
    [-79, -60, 36, 10],
    [-80, -83, 25, 7],
    [-95, -96, 13],
  ])
  h(
    light,
    [
      [-60, 60, 49, 6],
      [-77, 36, 74, 6],
      [-86, 3, 66, 4],
      [-94, -14, 62, 3],
      [-112, -23, 48],
    ],
    front,
    8,
  )
  for (let i = -3; i <= 3; i++) {
    const x = i * 11,
      t = Math.cos(i * 1.28)
    h(
      i % 2 === 0 ? violet : silk,
      [
        [x * 0.8, 39, -95, 13],
        [x - 14, 2, -126, 24],
        [x - 41, -47, -142, 27],
        [x - 66, -94, -159 + 18 * t, 24],
        [x - 95, -147, -158 + 23 * t, 22],
        [x - 132, -179 + t * 12, -139, 14],
        [x - 168, -189 + t * 19, -116, 7],
        [x - 193, -170 + t * 25, -99],
      ],
      back,
    )
  }
  const band = dots(head, 0xffffff, 'velvet', -15, 0, -131, 47, 18, 36, -0.29)
  band.userData.slot = 'coat'
  for (const s of both)
    fillet(
      head,
      0xffc451,
      'gold',
      Array.from({ length: 24 }, (_, j) => [
        Math.sin((tau * j) / 24) * 43 - 15,
        9 * s - 12 * Math.sin((tau * j) / 24),
        Math.cos((tau * j) / 24) * 32 - 131,
      ]),
      2.1,
      24,
      6,
      true,
    )
}

// Three continuous bundles exchange places in a figure eight. The depth
// oscillates twice per turn so the crossing alternates over, then under.
export function weave(head, path, normal, scale, loops) {
  for (let i = 0; i < 3; i++) {
    const nodes = []
    const count = Math.ceil(loops * 16)
    for (let k = 0; k <= count; k++) {
      const f = k / count,
        t = tau * (f * loops + i / 3)
      const taper = 0.99 - 0.17 * f - 0.19 * Math.abs(2 * f - 1) ** 6
      const width = scale * taper
      const xyz = path(f, width * Math.sin(t), 0.62 * width * Math.sin(2 * t))
      nodes.push([...xyz, width * 0.76, width * 0.75])
    }
    brush(head, 1, 1.95)([violet, silk, deep][i], nodes, normal)
  }
}

function braids(head) {
  backcomb(head, { trim: 5, flare: -2, width: 0.95, count: 10 })
  curtains(head, -1)
  for (const s of both) {
    const h = brush(head, s, 2.93)
    h(deep, [
      [57, 65, 16, 22],
      [89, 41, 22, 27],
      [102, 9, 27, 21],
      [104, -26, 14, 23],
      [111, -55, -14, 16],
      [118, -68, -33],
    ])
    h(violet, [
      [66, 53, 33, 11],
      [83, 27, 53, 19],
      [88, 0, 51, 16],
      [84, -26, 49, 12],
      [69, -39, 52, 9],
      [54, -40, 58],
    ])
    h(silk, [
      [79, 43, 33, 12],
      [96, 22, 45, 15],
      [104, -5, 39, 14],
      [102, -31, 29, 10],
      [92, -48, 27],
    ])
    h(
      light,
      [
        [73, 37, 57, 6],
        [86, 8, 66, 5],
        [86, -24, 61, 4],
        [73, -42, 58],
      ],
      front,
      8,
    )
    const center = (t) => [
      s * (99 + 35 * t + 12 * Math.sin(3 * t)),
      -27 - 164 * t,
      -42 - 51 * t + 12 * Math.sin(4 * t),
    ]
    const line = (t, u, v) => {
      const [x, y, z] = center(t)
      return [x + s * u, y + u * 0.21, z + v]
    }
    weave(head, line, front, 15, 1.62)
    const [x, y, z] = center(1)
    const cuff = dots(head, 0xffffff, 'velvet', x, y, z, 17, 10, 18, 0.15 * s)
    cuff.userData.slot = 'accent'
    for (const side of both)
      fillet(
        head,
        0xffc159,
        'gold',
        Array.from({ length: 22 }, (_, i) => [
          x + 16 * Math.sin((tau * i) / 22),
          y + side * 4 + 2.4 * s * Math.sin((tau * i) / 22),
          z + 16 * Math.cos((tau * i) / 22),
        ]),
        1.37,
        22,
        6,
        true,
      )
    for (let j = -1; j <= 1; j++) {
      const a = s * x + j * 6
      h(j === 1 ? silk : violet, [
        [a, y, z, 7],
        [a + j * 5, y - 16, z + j * 5, 12],
        [a + j * 9 - 7, y - 32, z + j * 9, 10],
        [a + j * 10 - 21, y - 46 + j * 6, z + j * 10, 7],
        [a + j * 11 - 34, y - 42 + j * 11, z + j * 8],
      ])
    }
  }
}

function coronet(head) {
  backcomb(head, { trim: 2, width: 0.94, count: 10 })
  parting(head, -1)
  diagonal(head)
  cascadeBack(head, 166, 12)
  for (const s of both) {
    const h = brush(head, s, 2.6)
    h(violet, [
      [61, 72, 31, 13],
      [89, 39, 44, 23],
      [105, 0, 42, 18],
      [109, -28, 31, 14],
      [99, -46, 18, 8],
      [81, -51, -1],
    ])
    h(silk, [
      [75, 44, 39, 12],
      [78, 15, 59, 15],
      [84, -11, 57, 12],
      [79, -34, 49, 10],
      [66, -48, 43],
    ])
    h(violet, [
      [92, 65, -9, 11],
      [123, 26, -19, 21],
      [136, -4, -27, 20],
      [131, -39, -46, 17],
      [126, -73, -58, 14],
      [134, -100, -71, 9],
      [146, -108, -88],
    ])
    h(
      light,
      [
        [78, 39, 57, 6],
        [94, 9, 66, 6],
        [98, -16, 53, 5],
        [89, -38, 46, 3],
        [73, -46, 43],
      ],
      front,
      8,
    )
    weave(
      head,
      (f, u, v) => {
        const a = 0.36 + 2.23 * f
        const r = 121 + v
        return [s * r * Math.sin(a), 93 - 112 * f + u, r * Math.cos(a) - 15]
      },
      [s, 0.16, 0],
      10,
      1.74,
    )
    dots(head, 0xffc750, 'gold', s * 69, -18, -112, 12, 12, 9, 0, 0, 0, 10)
  }
}

function twists(head) {
  backcomb(head, { trim: 5, width: 0.95, count: 10 })
  openBrow(head, 1, true)
  const h = brush(head, 1, 2.65)
  for (let j = 0; j < 10; j++) {
    const a = (j / 10) * tau
    const x = Math.sin(a),
      z = -Math.cos(a)
    const y = 12 * Math.cos(a * 4)
    const radial = (r, height, turn, w) => [x * r - turn * z, height, z * r + turn * x - 19, w, w * 0.99]
    const shade = [deep, violet, silk][j % 3]
    const nodes = [
      radial(14, 92, j % 2 ? 3 : -9, 12),
      radial(58, 118, 20, 18),
      radial(101, 94, 21, 19),
      radial(124, 51, 16, 18),
      radial(131, 23 + y, 5, 17),
      radial(136, -5 + y, -9, 15),
      radial(129, -28 + y, -20, 13),
      radial(114, -40 + y, -25, 5),
    ]
    if (z > 0.6) continue
    h(shade, nodes, [x, 0.13, z])
    if (j % 2 === 1) {
      const cuff = nodes[4]
      const band = dots(head, 0xfbc55a, 'gold', ...cuff.slice(0, 3), 20, 7, 20, 0, 0, 0, 12)
      band.rotation.z = z * 0.47
      band.rotation.x = -x * 0.47
    }
  }
  h(violet, [
    [32, 61, 46, 14],
    [18, 96, 56, 19],
    [-19, 118, 46, 22],
    [-66, 101, 51, 18],
    [-105, 71, 39, 17],
    [-132, 34, 30, 15],
    [-137, 5, 26, 8],
  ])
  h(silk, [
    [43, 68, 35, 12],
    [32, 93, 53, 17],
    [1, 109, 69, 16],
    [-35, 95, 79, 17],
    [-74, 66, 70, 18],
    [-101, 32, 57, 14],
    [-124, 14, 50, 8],
  ])
  h(violet, [
    [28, 72, 53, 11],
    [18, 89, 69, 16],
    [-8, 83, 83, 17],
    [-37, 60, 89, 17],
    [-66, 40, 78, 16],
    [-91, 35, 68, 13],
    [-109, 42, 49, 7],
  ])
  h(
    light,
    [
      [5, 91, 72, 5],
      [-24, 74, 98, 6],
      [-60, 50, 92, 5],
      [-84, 40, 80, 3],
      [-103, 42, 67],
    ],
    front,
    8,
  )
  for (const [x, y, z, a] of [
    [-30, 65, 89, -0.64],
    [-88, 53, 64, -0.58],
    [-109, 65, 33, -0.53],
  ]) {
    const band = dots(head, 0xffc553, 'gold', x, y, z, 19.5, 7, 19.5, a, 0, 0, 14)
    band.rotation.x = 0.21
  }
}

export const longStyles = { waves, cascade, raven, braids, coronet, twists }
