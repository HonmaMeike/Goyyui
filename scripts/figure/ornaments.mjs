import {
  tau,
  sides,
  gilt,
  white,
  midnight,
  bronze,
  set,
  bead,
  cord,
  ring,
  seal,
  star,
  petals,
} from './jewels.mjs'
import { heart } from './millinery.mjs'

const crimson = 0xda263c,
  leaf = 0x47844b,
  wine = 0x871340,
  ice = 0xdbfaff
function stubble(head, full) {
  const tint = 'beard'
  if (full) {
    // Fluted lower jaw and small locks on the cheeks. The lips are left
    // clear so the figure can still drink, grin or give a startled reply.
    bead(head, tint, 0, -74, 36, 79, 29, 35, 'velvet', 0, 0, 0, 24)
    for (let i = -5; i <= 5; i++) {
      const f = i / 5,
        a = 1.29 * f
      const x = Math.sin(a) * 76,
        y = -80 + 28 * f * f,
        z = 65 * Math.cos(a) + 6
      bead(head, tint, x, y, z, 14.4, 22 + 5 * Math.abs(f), 15, 'velvet', 0.125 - f * 0.765, a, 0.2, 14)
      bead(
        head,
        tint,
        x * 0.98 + 6,
        y + 1,
        z + 3,
        6.6,
        21 + 4 * Math.abs(f),
        12,
        'velvet',
        -0.11 - f * 0.735,
        a,
        0.29,
      )
    }
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        bead(
          head,
          tint,
          s * (65 + i * 7),
          -46 + i * 7,
          48 - i * 11,
          14,
          25,
          16,
          'velvet',
          -0.69 * s,
          0.56 * s,
          0.364,
        )
      }
  }
  for (const s of sides) {
    const tuft = set(head, s * 24, -31.4, 85, -s * 0.12, s * 0.18)
    bead(tuft, tint, 0, 0, 0, 23, 6, 10, 'velvet', -0.135 * s, 0, 0, 17)
    bead(tuft, tint, s * 23, 0, -1, 17, 6, 8, 'velvet', 0.21 * s, s * 0.188)
    cord(
      tuft,
      tint,
      [
        [s * 26, 1, -1],
        [s * 38, 2, -3],
        [s * 45, 9, -6],
      ],
      3.1,
      'velvet',
      13,
    )
    for (let i = -1; i <= 1; i++)
      bead(tuft, tint, 12 * s, i * 2.19, 4, 22, 2.3, 7, 'velvet', -0.11 * s, 0, 0.23 * i)
    if (!full) bead(head, tint, s * 43, 24, 62, 25, 7.23, 5, 'velvet', s * 0.209, 0.235 * s)
  }
}

function pinion(holder, side, len = 1) {
  const wing = set(holder, 0, 0, 0)
  wing.scale.setScalar(len)
  for (let i = 0; i < 5; i++) {
    const stem = set(wing, (4 + 8 * i) * side, 10 * i, -3 * i, -side * (0.965 - i * 0.149), side * 0.14)
    const size = 44 + 3 * i
    const contour = [
      [0, -6],
      [9, -2],
      [12, size * 0.27],
      [9, size * 0.71],
      [0, size],
      [-5.8, size * 0.78],
      [-11, size * 0.31],
      [-8, 4],
    ]
    seal(stem, gilt, contour, 3, 'gold', 1.28)
    seal(
      set(stem, 0, 1, 3.8),
      white,
      contour.map(([x, y]) => [x * 0.796, y * 0.932]),
      3,
      'pearl',
      1.56,
    )
    cord(
      stem,
      0xe4c99c,
      [
        [0, 1, 8],
        [2, 14, 8],
        [2, size * 0.69, 8],
      ],
      0.75,
      'velvet',
      7,
    )
  }
  bead(wing, white, 19 * side, 12, 6, 18, 19, 11, 'pearl')
  bead(wing, white, 11 * side, 18, 9, 12, 13, 9, 'pearl')
  ring(wing, gilt, 0, 0, 12, 16, 3, 'gold', 20)
  bead(wing, 'accent', 0, 0, 14, 12, 12, 9, 'glass')
}

function ear(head, key) {
  for (const s of sides) {
    const g = set(head, s * 94, -33, 42)
    g.name = 'drop' + (s === 1 ? 'R' : 'L')
    bead(g, gilt, 0, 0, 0, 7, 7, 5, 'gold')
    ring(g, gilt, 0, -13, 0, 8, 2.3, 'gold', 16)
    if (key === 'hoops') {
      ring(g, gilt, 0, -32, 3, 18, 3.8, 'gold', 23, -0.387 * s)
      bead(g, 'badge', 0, -34, 4, 9, 13, 9, 'glass')
    } else {
      ring(g, gilt, 0, -26, 0, 7, 2, 'gold', 16)
      bead(g, 0xb5edca, 0, -39, 0, 8, 11, 8, 'glass')
      for (let k = -1; k <= 1; k++)
        cord(
          g,
          gilt,
          [
            [k * 3, -45, 0],
            [k * 3, -55, 0],
            [k * 5, -67 - k * k, 0],
          ],
          1,
          'gold',
          7,
        )
    }
  }
}
function leaves(holder, side, tone = leaf) {
  for (let i = 0; i < 3; i++) {
    bead(holder, tone, side * (21 + 4 * i), 13 - i * 16, -4, 24, 9, 5, 'velvet', side * (0.69 - 0.65 * i))
  }
}
function garden(f, key) {
  for (const s of sides) leaves(f, s)
  const rose = key === 'rose',
    peony = key === 'peony'
  const layers = rose ? 4 : peony ? 3 : 1
  for (let n = 0; n < layers; n++) {
    const radius = 38 - n * 8
    const layer = set(f, 0, 0, n * 6, 0.42 * n)
    petals(layer, n === 0 && rose ? wine : 'badge', radius, rose ? 0x8e0c38 : gilt, 'velvet', 7)
  }
  if (rose) {
    for (let i = 0; i < 4; i++)
      bead(
        f,
        i % 2 ? crimson : 0xb8124a,
        5 * Math.sin(i * 1.57),
        5 * Math.cos(i * 1.57),
        25,
        6,
        9,
        5,
        'velvet',
        -1.57 * i,
      )
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      bead(f, 0xffdd89, 8 * Math.sin(a), 8 * Math.cos(a), layers * 6 + 6, 2.06, 2.06, 2.06, 'pearl')
    }
  }
  if (peony) {
    for (const s of sides) {
      star(set(f, 36 * s, 4, 0, 0.2), 13, gilt, 0xfc6a3c)
      cord(
        f,
        gilt,
        [
          [s * 23, -15, 0],
          [s * 27, -32, 0],
          [s * 24, -52, 0],
        ],
        1.67,
        'gold',
        12,
      )
      bead(f, white, s * 24, -49, 0, 4.23)
      bead(f, crimson, s * 24, -59, 0, 3.21, 7, 3.2, 'enamel')
    }
    petals(set(f, 24, 25, -3), 0xff8895, 19, gilt)
  }
}
function gear(h) {
  const coords = []
  for (let i = 0; i < 8; i++)
    for (const [u, r] of [
      [0, 18],
      [0.1, 24],
      [0.56, 24],
      [0.635, 18],
    ]) {
      const a = (tau * (i + u)) / 8
      coords.push([Math.sin(a) * r, Math.cos(a) * r])
    }
  seal(h, 0xfcd5a1, coords, 3, 'pearl', 1.31)
  ring(h, bronze, 0, 0, 5, 11, 2.77, 'gold', 20)
  bead(h, midnight, 0, 0, 6, 8.45, 8.45, 4.06, 'enamel')
  bead(h, 'hat', 0, 0, 9.6, 5, 5, 4, 'glass')
}

function frost(h) {
  for (let i = 0; i < 6; i++) {
    const p = set(h, 0, 0, 0, (tau * i) / 6)
    cord(
      p,
      white,
      [
        [0, 0, 0],
        [0, 22, 0],
      ],
      2.2,
      'pearl',
      6,
    )
    cord(
      p,
      ice,
      [
        [-7, 19, 0],
        [0, 13, 0],
        [7, 19, 0],
      ],
      1.62,
      'pearl',
      6,
    )
    bead(p, white, 0, 23, 0, 2.6)
  }
  bead(h, ice, 0, 0, 1, 7, 7, 5, 'glass')
  for (let i = -1; i <= 1; i++) {
    const g = set(h, i * 6, -23, 0, i * 0.213)
    cord(
      g,
      gilt,
      [
        [0, 0, 0],
        [0, -28, 0],
      ],
      1.6,
      'gold',
      8,
    )
    bead(g, 0xffc63b, 0, -25, 0, 3.5, 10, 4, 'velvet')
  }
}

function lunar(g) {
  const boundary = []
  for (let i = 0; i <= 26; i++) {
    const a = 1.02 + ((tau - 2.04) * i) / 26
    boundary.push([Math.cos(a) * 38, Math.sin(a) * 38])
  }
  for (let i = 0; i <= 22; i++) {
    const a = 1.65 + (tau - 3.3) * (1 - i / 22)
    boundary.push([Math.cos(a) * 31 + 20, Math.sin(a) * 31])
  }
  seal(g, gilt, boundary, 6, 'gold', 1.57)
  cord(
    g,
    gilt,
    [
      [15, 31, 3],
      [13, 22, 4],
      [10, 13, 5],
    ],
    1.16,
    'gold',
    7,
  )
  star(set(g, 14, 3, 5, 0.38), 14, gilt, white, 4)
  for (let i = -1; i <= 1; i++) {
    const drop = set(g, -11 + 16 * i, -30, 4)
    const l = 42 - Math.abs(i) * 11
    cord(
      drop,
      gilt,
      [
        [0, 0, 0],
        [0, -l, 0],
      ],
      1.3,
      'gold',
      5,
    )
    bead(drop, ice, 0, -l * 0.63, 0, 3.1)
    star(set(drop, 0, -l, 0, 0.075), 9.35, gilt, 0x90dcff, 4)
  }
}

function crest(head, key) {
  const jade = key === 'jade',
    tiara = key === 'tiara'
  for (const s of sides) {
    const line = [
      [0, 72, 124],
      [s * 42, 73, 114],
      [s * 83, 68, 94],
      [s * 106, 57, 55],
      [s * 115, 51, 14],
      [s * 109, 47, -30],
    ]
    const rail = (color) => cord(head, color, line, 3.85, 'gold', 21, 8)
    rail(gilt)
    rail(bronze).position.y = -0.031
    for (let j = 0; j < 9; j++) {
      const a = (j + 1) * 0.121
      const x = 123 * Math.sin(a) * s,
        y = 61 + 7 * Math.cos(a),
        z = 125 * Math.cos(a)
      if (tiara || jade)
        bead(head, jade ? 0x56bc95 : gilt, x, y, z, 6.02, 15, 5, 'pearl', s * 0.675, s * a, -0.13)
      else bead(head, white, x, y, z, 5.65, 5.65, 5.9, 'pearl')
    }
  }
  if (jade) {
    const comb = set(head, 0, 127, -70, -0.026)
    cord(
      comb,
      gilt,
      [
        [-111, 0, 0],
        [0, 0, 0],
        [111, 0, 0],
      ],
      4,
      'gold',
      23,
    )
    for (const s of sides) bead(comb, 0x5ad59d, 105 * s, 0, 0, 13, 11, 11, 'glass')
    ring(comb, gilt, 0, 0, 1, 27, 6)
    bead(comb, 0x47ae98, 0, 0, 5, 23, 19, 22, 'enamel')
  }
  const jewel = set(head, 0, 69, 124, 0, 0, -0.264)
  star(jewel, 25, gilt, jade ? 0x33ab88 : 'accent', 4)
  bead(jewel, white, 0, -26, 0, 6, 8, 6)
}
function spike(h) {
  for (let k = 0; k < 2; k++) {
    const p = set(h, 6 * k, 0, 0, -0.442 - 0.409 * k)
    cord(
      p,
      bronze,
      [
        [0, 0, 0],
        [1, 45, 0],
      ],
      2,
      'gold',
      8,
    )
    for (let j = 0; j < 3; j++)
      for (const s of sides) bead(p, 0xffc044, 5 * s, 14 + j * 10, 1, 4.2, 8.21, 5, 'gold', -0.54 * s)
    bead(p, butter, 1, 45, 0, 4.7, 10, 5)
  }
}
const butter = 0xffdf91
export function ornaments(head, key) {
  switch (key) {
    case 'heart':
      heart(set(head, 75, 44, 88, -0.23, 0.554), 18)
      break
    case 'gearpin':
      gear(set(head, 99, 92, 99, -0.22, 0.81, -0.29))
      break
    case 'star':
      bead(head, gilt, -78, 55, 78, 6, 6, 10, 'gold', 0, -0.57)
      star(set(head, -82, 56, 85, 0.034, -0.571), 21, gilt, 'accent')
      break
    case 'beard':
    case 'moustache':
      stubble(head, key === 'beard')
      break
    case 'hoops':
      ear(head, key)
      break
    case 'wheat': {
      const w = set(head, 75, 69, 102, 0.142, 0.603, -0.373)
      spike(w)
      leaves(w, -1)
      petals(w, white, 17, gilt)
      break
    }
    case 'snowflake':
      frost(set(head, -89, 70, 104, 0.314, -0.604, -0.08))
      break
    case 'ring': {
      const g = set(head, -84, 73, 105, 0.044, -0.745)
      ring(g, white, 0, 0, 1, 25, 7.6, 'pearl')
      for (let i = 0; i < 4; i++) {
        const a = (tau * (i + 0.5)) / 4
        bead(g, crimson, 25 * Math.sin(a), 25 * Math.cos(a), 1, 9, 8.32, 8.2, 'enamel', -a)
      }
      break
    }
    case 'jade':
    case 'circlet':
    case 'tiara':
      crest(head, key)
      break
    case 'hibiscus':
    case 'peony':
    case 'rose':
      garden(set(head, -87, 66, 79, 0.22, -0.58, -0.364), key)
      break
    case 'wings':
      for (const s of sides) pinion(set(head, s * 89, 60, 67, -s * 0.013, s * 0.35), s, 0.94)
      break
    case 'halo':
      ring(head, gilt, 0, 177, -17, 108, 5.2, 'gold', 42, 0, 1.337)
      bead(head, 0x70c9ff, 0, 154, 91, 7, 13, 7, 'glass')
      break
    case 'moon':
      lunar(set(head, -73, 89, 91, 0.315, -0.436, -0.19))
      break
    case 'antenna': {
      for (const s of sides) {
        cord(
          head,
          0xa3b4cf,
          [
            [111 * s, 0, 11],
            [118 * s, 45, 6],
            [130 * s, 82, 4],
          ],
          2.71,
          'pearl',
          11,
        )
        bead(head, 0xab53c7, 130 * s, 82, 4, 7, 9, 7, 'glass')
        frost(set(head, 125 * s, -9, 43, 0, s * 0.967))
      }
      break
    }
    case 'feather': {
      for (let i = 0; i < 3; i++)
        bead(
          head,
          i === 0 ? white : 0xbeb9fe,
          -100 - i * 4,
          77 + 14 * i,
          26,
          12,
          39,
          7,
          'pearl',
          0.737 - 0.07 * i,
          -0.48,
          -0.09,
        )
      cord(
        head,
        gilt,
        [
          [-116, 117, 8],
          [-64, 106, 83],
          [0, 91, 106],
          [63, 90, 79],
        ],
        3,
        'gold',
        23,
      )
      break
    }
    case 'acorn': {
      const n = set(head, 85, 95, 106, -0.463, 0.62, -0.16)
      leaves(n, 1, 0x79aa3a)
      bead(n, bronze, 0, -5, 6, 11, 18, 11, 'velvet')
      bead(n, 0x5a372b, 0, 5, 6, 13.31, 9, 13, 'velvet')
      bead(n, 0x614237, 2, 12, 6, 3, 7, 3, 'velvet', -0.41)
      break
    }
    case 'bee': {
      const b = set(head, 106, 54, 93, -0.229, 0.744, -0.03)
      for (const s of sides) bead(b, white, s * 8, 12, 0, 10, 15, 4, 'pearl', -s * 0.5)
      for (let i = -2; i <= 2; i++)
        bead(b, i % 2 ? gilt : midnight, 7 * i, 0, 4, 7, 12 - i * i, 12 - i * i, 'enamel')
      bead(b, white, -14, 2, 13, 2.1)
      break
    }
    case 'wisteria': {
      const w = set(head, -88, 69, 72, 0.153, -0.571, -0.26)
      for (let j = -1; j < 2; j++)
        for (let k = 0; k <= 4 - Math.abs(j); k++) {
          const x = j * 15 - 3.65 * k
          const p = set(w, x, -13 * k - 7, k * 3, 0.359 * k + j)
          petals(p, 0xb05bc8, 14.6 - 1.34 * k, 0xffd3f6)
        }
      leaves(w, 1)
      petals(w, 0xe4a2ff, 34, gilt, 'velvet', 6)
      petals(set(w, 29, 13, 1), 0xffcccc, 18, gilt)
      break
    }
    default:
      return false
  }
  return true
}
