import { brush, backcomb, ribbon, both, tau, front, back, deep, violet, silk, light } from './cutsShape.mjs'
import { parting, curtains, diagonal, openBrow, straight, framing, wings } from './cutsFringe.mjs'
import { dots } from './turning.mjs'

function forelock(head, side = 1) {
  const b = brush(head, side, 3)
  b(violet, [
    [8, 99, 2, 15],
    [-6, 126, 11, 14],
    [-24, 147, 12, 10],
    [-48, 153, 9, 7],
    [-69, 148, 3],
  ])
  b(
    silk,
    [
      [6, 102, 14, 7],
      [16, 125, 22, 8],
      [39, 139, 21, 7],
      [58, 137, 12, 5],
      [69, 128, -1],
    ],
    front,
    9,
  )
  b(
    light,
    [
      [3, 96, 4, 5],
      [-12, 134, 2, 4],
      [-28, 154, 6, 3],
      [-48, 159, 6],
    ],
    front,
    8,
  )
}

function bonnet(head) {
  backcomb(head, { trim: -6, flare: 6 })
  diagonal(head)
  framing(head, { length: 6, volume: 0.98 })
  const b = brush(head)
  b(
    silk,
    [
      [-45, 62, 59, 6],
      [-65, 39, 74, 7],
      [-89, 19, 71, 6],
      [-114, 15, 57, 4],
      [-131, 25, 34],
    ],
    front,
    8,
  )
}
function blunt(head) {
  backcomb(head, { trim: -30, flare: 19, height: 1.08, width: 0.98 })
  straight(head)
  for (const s of both) {
    const b = brush(head, s)
    b(deep, [
      [52, 70, 5, 23],
      [81, 45, 32, 27],
      [105, 13, 26, 25],
      [113, -25, 21, 22],
      [110, -64, 15, 18],
      [101, -89, 9, 14],
      [84, -102, -1],
    ])
    b(violet, [
      [82, 53, 10, 16],
      [107, 24, 28, 22],
      [117, -14, 27, 18],
      [121, -55, 28, 16],
      [124, -88, 18, 11],
      [132, -104, 7],
    ])
    b(silk, [
      [85, 61, 23, 10],
      [101, 39, 48, 14],
      [107, 0, 47, 11],
      [109, -37, 43, 10],
      [107, -70, 39, 6],
      [102, -85, 32],
    ])
    b(
      light,
      [
        [89, 36, 44, 4],
        [95, 1, 62, 5],
        [98, -26, 55, 4],
        [99, -54, 49, 3],
        [103, -73, 45],
      ],
      front,
      8,
    )
  }
}
function bob(head) {
  backcomb(head, { trim: 1, flare: 5, width: 1.01 })
  parting(head, -1)
  curtains(head, -1)
  framing(head, { length: 0, flip: -1 })
  const h = brush(head)
  h(violet, [
    [82, 42, 27, 17],
    [101, 18, 43, 15],
    [113, -7, 50, 13],
    [115, -31, 51, 12],
    [107, -44, 50, 8],
    [90, -49, 46],
  ])
  h(
    silk,
    [
      [-56, 76, 46, 8],
      [-72, 62, 68, 9],
      [-82, 39, 70, 8],
      [-100, 13, 66, 7],
      [-121, 2, 52, 5],
      [-137, 5, 34],
    ],
    front,
    9,
  )
  forelock(head, -1)
}

function breeze(head) {
  backcomb(head, { trim: 12, flare: 2, flow: 19, count: 10 })
  parting(head)
  curtains(head)
  wings(head, { lift: 17, spread: 4 })
  const h = brush(head)
  h(violet, [
    [-7, 86, 46, 16],
    [-24, 112, 55, 22],
    [-57, 113, 49, 19],
    [-91, 100, 38, 14],
    [-116, 96, 23, 8],
    [-132, 102, 14],
  ])
  h(silk, [
    [8, 97, 25, 12],
    [-14, 123, 34, 15],
    [-49, 135, 21, 13],
    [-79, 132, 0, 7],
    [-97, 123, -12],
  ])
  h(
    light,
    [
      [-36, 100, 49, 6],
      [-70, 112, 50, 6],
      [-100, 110, 38, 4],
      [-117, 104, 29],
    ],
    front,
    8,
  )
  forelock(head)
}
function wild(head) {
  backcomb(head, { trim: 10, flare: 2, flow: 13, count: 10 })
  diagonal(head)
  wings(head, { lift: -4, spread: -7 })
  const b = brush(head)
  b(silk, [
    [-24, 49, 69, 14],
    [-56, 25, 78, 13],
    [-76, 21, 74, 9],
    [-90, 24, 62, 7],
    [-103, 35, 50],
  ])
  b(
    light,
    [
      [-7, 64, 84, 5],
      [-23, 36, 93, 5],
      [-46, 25, 89, 3],
      [-65, 23, 82],
    ],
    front,
    8,
  )
}

function rustic(head) {
  backcomb(head, { trim: 13, flare: 3, width: 0.96 })
  openBrow(head, -1)
  for (const s of both) {
    const b = brush(head, s)
    b(deep, [
      [58, 54, 22, 19],
      [89, 42, 31, 26],
      [102, 12, 24, 22],
      [109, -13, 7, 17],
      [104, -35, -9, 11],
      [88, -48, -20],
    ])
    b(violet, [
      [59, 61, 28, 15],
      [72, 37, 55, 18],
      [91, 21, 57, 14],
      [111, 22, 49, 10],
      [124, 31, 37, 7],
      [126, 47, 27],
    ])
    b(silk, [
      [87, 33, 31, 11],
      [105, 13, 38, 14],
      [122, 7, 32, 12],
      [138, 9, 15, 8],
      [144, 19, 4],
    ])
    b(silk, [
      [97, 17, 23, 11],
      [100, -5, 33, 10],
      [107, -22, 27, 8],
      [122, -31, 12, 5],
      [137, -29, -5],
    ])
    b(
      light,
      [
        [89, 47, 44, 6],
        [102, 34, 54, 6],
        [114, 33, 50, 4],
        [129, 41, 39],
      ],
      front,
      8,
    )
  }
  const b = brush(head)
  b(deep, [
    [-37, 65, 46, 17],
    [-21, 58, 65, 22],
    [-5, 58, 71, 16],
    [9, 59, 70, 10],
    [27, 63, 55],
  ])
  b(silk, [
    [-45, 64, 46, 15],
    [-39, 50, 72, 14],
    [-21, 37, 84, 12],
    [-4, 35, 89, 10],
    [11, 43, 87, 8],
    [17, 54, 79],
  ])
}

function sage(head, capped) {
  backcomb(head, { trim: 6, flare: 10, width: 1.01, sweep: -1 })
  openBrow(head, -1, true)
  if (!capped) parting(head, -1)
  for (const s of both) {
    const b = brush(head, s, 2.9)
    b(deep, [
      [54, 65, 8, 21],
      [79, 56, 42, 23],
      [96, 29, 36, 22],
      [107, 4, 17, 18],
      [107, -30, 0, 15],
      [96, -43, -9],
    ])
    b(violet, [
      [51, 66, 32, 12],
      [66, 35, 61, 17],
      [86, 14, 55, 20],
      [109, 3, 47, 14],
      [128, 8, 37, 10],
      [142, 24, 17],
    ])
    b(silk, [
      [71, 63, 12, 12],
      [88, 46, 49, 18],
      [111, 32, 43, 16],
      [130, 36, 25, 10],
      [139, 48, 9, 6],
      [138, 63, -1],
    ])
    b(
      light,
      [
        [77, 46, 49, 6],
        [94, 27, 63, 6],
        [114, 23, 53, 5],
        [128, 29, 44],
      ],
      front,
      8,
    )
    b(violet, [
      [87, 34, 17, 16],
      [101, 4, 34, 19],
      [119, -16, 18, 15],
      [134, -20, 4, 12],
      [148, -11, -17],
    ])
    b(silk, [
      [85, 22, 12, 9],
      [93, -6, 33, 12],
      [92, -29, 26, 11],
      [98, -48, 19, 7],
      [111, -58, 9],
    ])
    b(violet, [
      [85, -7, -4, 17],
      [111, -27, -4, 17],
      [131, -35, -19, 11],
      [148, -30, -32],
    ])
    if (!capped)
      b(silk, [
        [3, 86, 47, 16],
        [21, 109, 62, 23],
        [54, 120, 46, 21],
        [84, 110, 29, 17],
        [106, 92, 19, 12],
        [132, 86, -2],
      ])
  }
  const b = brush(head)
  b(violet, [
    [-28, 83, 37, 16],
    [-44, 72, 68, 16],
    [-36, 53, 78, 13],
    [-23, 46, 85, 8],
    [-7, 48, 84],
  ])
}
function weathered(head) {
  sage(head, true)
}
function elder(head) {
  sage(head, false)
}

// Pinned spiral curls. Each one starts tucked under the previous turn
// before sweeping around, then falls away from the scalp in a fine point.
function spiral(head, side, x, y, z, r, turn, phase, depth = 0) {
  const h = brush(head, side, 2.42)
  const path = []
  for (let j = 0; j <= 9; j++) {
    const f = j / 9,
      a = phase + turn * f * 5.68
    const radius = r * (1.12 - 0.68 * f)
    const px = x + radius * Math.sin(a),
      py = y + radius * Math.cos(a)
    const pz = z + r * 0.54 * Math.sin(f * 2.67) + depth * Math.sin(a) - r * 0.93 * (1 - f) ** 5
    path.push([
      px - r * 0.53 * (1 - f) ** 4,
      py,
      pz,
      j === 9 ? 0.1 : r * (0.58 - 0.44 * f * f) * (j === 0 ? 0.41 : 1),
    ])
  }
  h(phase > 1 ? violet : silk, path)
}

function curls(head, capped) {
  backcomb(head, { trim: 1, flare: 1, width: 0.97, count: 10 })
  openBrow(head, 1, true)
  if (!capped) parting(head)
  for (const s of both) {
    const b = brush(head, s)
    b(deep, [
      [61, 74, 6, 21],
      [96, 52, 13, 31],
      [109, 20, 17, 24],
      [116, -12, 10, 22],
      [120, -35, -9, 16],
      [104, -52, -12],
    ])
    b(violet, [
      [46, 85, 24, 14],
      [57, 58, 64, 18],
      [67, 47, 69, 17],
      [85, 45, 55, 13],
      [107, 56, 43, 10],
      [110, 74, 42],
    ])
    spiral(head, s, 101, 4, 31, 26, 1, -1.48)
    spiral(head, s, 113, -28, 1, 24, -1, 1.43)
    spiral(head, s, 121, 29, -13, 22, 1, -1.3)
    spiral(head, s, 111, 12, -62, 28, -1, 2.19, -11)
    spiral(head, s, 87, -24, -83, 25, 1, -1.46, -12)
    spiral(head, s, 62, 51, 69, 22, -1, 1.34)
    b(
      light,
      [
        [71, 51, 57, 5],
        [88, 29, 62, 6],
        [110, 19, 57, 5],
        [131, 21, 45, 3],
        [144, 35, 23],
      ],
      front,
      8,
    )
    if (!capped) {
      spiral(head, s, 87, 80, 17, 29, 1, -1.6)
      spiral(head, s, 103, 59, -53, 27, -1, 1.66, -16)
      spiral(head, s, 55, 104, -29, 32, -1, 2.46)
    }
  }
  if (!capped) {
    spiral(head, 1, 8, 81, 65, 30, 1, -1.35)
    spiral(head, -1, 21, 106, 39, 33, -1, 1.63)
    spiral(head, -1, 24, 41, 83, 21, 1, -0.06)
  } else spiral(head, -1, 13, 35, 83, 19, 1, -1.09)
}
function fleece(head) {
  curls(head, true)
}
function ringlets(head) {
  curls(head, false)
}

// Several thick petals wrap the same bun, changing their pitch and width
// independently as they swing over its crown and return under the tie.
function bun(head, s, dx, dy, dz, r) {
  dots(head, deep, 'hair', dx * s, dy, dz, r * 0.94, r * 0.94, r * 0.82, 0, 0, 0, 14)
  const b = brush(head, s, 2.6)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    const nodes = []
    for (let j = 0; j <= 7; j++) {
      const f = j / 7,
        t = f * 3.24 - 0.02,
        g = a + 0.87 * f
      const ring = r * Math.sin(t)
      const breadth = r * (0.12 + 0.325 * Math.sin(t))
      nodes.push([
        dx + ring * Math.cos(g),
        dy + ring * Math.sin(g),
        dz + r * 0.95 * Math.cos(t),
        breadth,
        breadth * 0.73,
      ])
    }
    b(i % 2 ? violet : silk, nodes, [Math.cos(a + 0.33), Math.sin(a + 0.33), 0.3])
  }
  spiral(head, s, dx, dy, dz + r * 0.77, r * 0.62, -1, 0.31)
}
function peony(head) {
  backcomb(head, { trim: 1, flare: 5, count: 11 })
  parting(head)
  curtains(head)
  framing(head, { length: 9, flip: -1, volume: 0.94 })
  for (const s of both) {
    bun(head, s, 107, 88, -43, 49)
    const h = brush(head, s)
    h(
      silk,
      [
        [77, 81, -6, 8],
        [125, 101, 8, 8],
        [150, 82, 6, 7],
        [156, 53, 0, 5],
        [148, 35, -4, 3],
        [127, 22, 1],
      ],
      front,
      8,
    )
    h(violet, [
      [89, 32, 47, 12],
      [103, -1, 51, 13],
      [112, -32, 54, 11],
      [127, -48, 46, 8],
      [141, -44, 30, 6],
      [145, -31, 21],
    ])
  }
  forelock(head, 1)
}

function pigtails(head) {
  backcomb(head, { trim: 7, width: 0.92, count: 10 })
  parting(head)
  curtains(head, -1)
  for (const s of both) {
    bun(head, s, 105, 73, -49, 41)
    const b = brush(head, s, 3)
    b(deep, [
      [76, 60, 8, 16],
      [99, 34, 20, 23],
      [109, 4, 14, 18],
      [111, -30, 10, 14],
      [109, -58, 6, 8],
      [98, -71, -2],
    ])
    b(violet, [
      [73, 63, 16, 21],
      [93, 32, 43, 24],
      [91, -2, 44, 20],
      [86, -33, 38, 14],
      [94, -51, 28, 9],
      [108, -57, 14],
    ])
    b(silk, [
      [80, 56, 24, 13],
      [93, 27, 54, 13],
      [88, 0, 62, 10],
      [78, -21, 59, 7],
      [64, -30, 60],
    ])
    b(deep, [
      [114, 75, -51, 23],
      [137, 51, -57, 37],
      [146, 6, -61, 35],
      [130, -39, -65, 34],
      [119, -82, -61, 29],
      [129, -112, -49, 21],
      [156, -125, -38, 10],
      [181, -116, -26],
    ])
    b(violet, [
      [110, 76, -26, 17],
      [142, 59, -34, 26],
      [165, 29, -32, 22],
      [162, -6, -28, 22],
      [145, -52, -39, 18],
      [147, -85, -38, 14],
      [163, -100, -44, 9],
      [187, -94, -46],
    ])
    b(silk, [
      [115, 70, -31, 13],
      [146, 43, -11, 22],
      [146, 3, -3, 20],
      [128, -35, -9, 18],
      [122, -76, -11, 17],
      [132, -104, -18, 12],
      [150, -118, -17, 8],
      [171, -115, -24],
    ])
    b(violet, [
      [106, 52, -7, 14],
      [124, 22, -1, 17],
      [120, -17, 2, 15],
      [108, -51, -2, 12],
      [103, -78, -9, 8],
      [110, -92, -18],
    ])
    b(
      silk,
      [
        [124, 72, -53, 14],
        [160, 37, -65, 24],
        [166, -3, -75, 24],
        [145, -53, -79, 19],
        [149, -95, -71, 17],
        [172, -112, -63, 10],
        [186, -103, -41],
      ],
      back,
    )
    b(
      light,
      [
        [125, 73, -9, 7],
        [166, 59, -15, 7],
        [184, 27, -28, 6],
        [176, -7, -37, 5],
        [153, -41, -51, 3],
        [153, -57, -60],
      ],
      front,
      8,
    )
    b(
      silk,
      [
        [103, 28, 4, 5],
        [117, -19, 14, 6],
        [111, -56, 9, 5],
        [108, -86, -4, 4],
        [118, -109, -12, 2],
        [130, -118, -15],
      ],
      front,
      8,
    )
    ribbon(head, s * 113, 68, 8, 0.59, -s * 0.63, s * 0.31)
  }
  forelock(head, -1)
}

export const styles = {
  bonnet,
  blunt,
  bob,
  breeze,
  wild,
  rustic,
  weathered,
  elder,
  peony,
  fleece,
  ringlets,
  pigtails,
}
