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
  lathe,
  seal,
  star,
} from './jewels.mjs'

export const hat = 'hat'
const cherry = 0xce2c40,
  toast = 0xa46741
export const bonnet = (head, tilt = 0.061, pitch = -0.19) => set(head, 0, 62, -13, tilt, 0, pitch)

export function welt(h, swatch, y, rx, rz = rx - 5, r = 2, kind = 'velvet', offset = 0) {
  const path = Array.from({ length: 40 }, (_, i) => {
    const a = (tau * i) / 40
    return [rx * Math.sin(a), y, rz * Math.cos(a) + offset]
  })
  return cord(h, swatch, path, r, kind, 48, 6, true)
}

export function dome(h, color = hat, kind = 'cloth') {
  lathe(
    h,
    color,
    [
      [-6, 113, 106],
      [-7, 132, 124],
      [1, 137, 130],
      [23, 136, 129],
      [47, 130, 121],
      [69, 113, 104],
      [85, 86, 83],
      [96, 57, 56],
      [100, 1],
    ],
    kind,
    44,
  )
}
export function braid(h, swatch = midnight, y = 0, kind = 'velvet') {
  lathe(
    h,
    swatch,
    [
      [y - 7, 128, 121],
      [y - 6, 137, 131],
      [y - 1, 139, 133],
      [y + 21, 138, 132],
      [y + 25, 136, 130],
      [y + 26, 131, 126],
    ],
    kind,
    44,
  )
  welt(h, gilt, y - 1, 138, 133, 1.8, 'gold')
  welt(h, gilt, y + 21, 138, 132, 1.36, 'gold')
}
export function brim(h, c = hat, wide = 181, slope = 0, ridge = gilt) {
  const tilt = (p, a) => {
    p.y +=
      ((slope * Math.sin(a * 2 + 0.5) + slope * 0.54 * Math.cos(a * 3)) * (Math.hypot(p.x, p.z) - 0.418)) / 65
    return p
  }
  const r = wide
  lathe(
    h,
    c,
    [
      [2, 128, 123],
      [-9, r - 8, r - 13],
      [-8, r - 1, r - 6],
      [-4, r, r - 5],
      [0, r - 2, r - 7],
      [3, r - 14, r - 19],
      [8, 132, 126],
    ],
    'velvet',
    56,
    tilt,
  )
  lathe(
    h,
    ridge,
    [
      [-7, r - 1, r - 6],
      [-4, r + 1, r - 4],
      [-1, r, r - 5],
    ],
    'enamel',
    56,
    tilt,
  )
}

function rolled(h, key) {
  // A knitted cuff, curved ribs and a sewn-down rear seam.
  const bulky = key === 'watch'
  lathe(
    h,
    hat,
    [
      [-10, 122, 117],
      [-10, 134, 128],
      [-5, 138, 132],
      [24, 138, 132],
      [42, 136, 130],
      [67, 121, 115],
      [84, 99, 91],
      [92, 79, 77, -4, 4],
      [98, 45, 43, -7, 9],
      [101, 1, 1, -12, 18],
    ],
    'cloth',
    48,
  )
  lathe(
    h,
    hat,
    [
      [-8, 136, 130],
      [-5, 142, 136],
      [-1, 145, 138],
      [27, 145, 138],
      [34, 140, 135],
      [37, 132, 128],
    ],
    'velvet',
    48,
  )
  for (let i = 0; i < 40; i++) {
    const a = (tau * i) / 40
    const qs = (u, y, r) => [Math.sin(u) * r, y, Math.cos(u) * (r - 7)]
    cord(
      h,
      hat,
      [qs(a, -5, 142), qs(a, 0.5, 145), qs(a + 0.019, 26, 145), qs(a + 0.022, 34, 140)],
      bulky ? 3.67 : 2.83,
      'cloth',
      7,
    )
    if (i % 2) continue
    cord(
      h,
      hat,
      [qs(a, 34, 135), qs(a + 0.021, 56, 129), qs(a + 0.061, 79, 107), qs(a + 0.13, 94, 68), [12, 101, -11]],
      2.27,
      'cloth',
      10,
    )
  }
  welt(h, hat, 34, 141, 135, 3.25, 'velvet')
  if (!bulky) bead(h, hat, 17, 101, -10, 21, 11, 21, 'cloth')
}

function peak(h, code) {
  const ship = code === 'navy',
    parade = code === 'marshal'
  const badge = code === 'cap' || code === 'mail' ? gilt : 0xffc348
  const edge = midnight
  if (parade || ship) {
    lathe(
      h,
      hat,
      [
        [3, 109, 105],
        [9, 130, 127],
        [48, 153, 148, 10],
        [61, 156, 149, 14],
        [70, 151, 144, 14],
        [77, 135, 125, 13],
        [84, 98, 94, 10],
        [87, 45, 44],
        [87, 1],
      ],
      'velvet',
      48,
      (p, a, k) => {
        p.y += Math.cos(a) * 0.0335 * Math.min(1, k * 0.43)
        return p
      },
    )
    const path = Array.from({ length: 48 }, (_, i) => {
      const a = (tau * i) / 48
      return [155 * Math.sin(a), 64 + 10 * Math.cos(a), 149 * Math.cos(a) + 14]
    })
    cord(h, badge, path, 2.84, 'gold', 48, 7, true)
  } else {
    dome(h)
    bead(h, hat, 0, 99, 0, 12, 8, 12, 'cloth')
    for (let i = 0; i < 6; i++) {
      const a = (tau * (i + 0.5)) / 6
      const p = (r, y) => [r * Math.sin(a), y, (r - 7) * Math.cos(a)]
      cord(h, hat, [p(15, 100), p(63, 94), p(109, 71), p(129, 50), p(138, 18)], 2.2, 'cloth', 16)
    }
  }
  const shade = set(h, 0, -4, 104, 0, 0, 0.168)
  bead(shade, edge, 0, 0, 0, 128, 6.5, 83, 'leather', 0, 0, 0, 36)
  bead(shade, parade ? hat : ship ? edge : hat, 0, 4, 0, 126, 7, 82, 'leather', 0, 0, 0, 36)
  const border = Array.from({ length: 22 }, (_, i) => {
    const a = -1.13 + (i * 2.26) / 21
    return [125 * Math.sin(a), 4, 81 * Math.cos(a)]
  })
  cord(shade, gilt, border, 1.93, 'gold', 24, 6)
  braid(h, code === 'cap' ? hat : edge, 4, 'leather')
  for (const s of sides) {
    bead(h, badge, s * 103, 14, 89, 8, 8, 7, 'gold')
    bead(h, bronze, s * 103, 14, 95, 3.29, 3.29, 3.29, 'gold')
  }
  const rim = Array.from({ length: 23 }, (_, i) => {
    const a = -0.835 + (i * 1.67) / 22
    return [138 * Math.sin(a), 6 + a * a * 12, 137 * Math.cos(a)]
  })
  cord(h, gilt, rim, 3.52, 'gold', 23, 7)
  if (code === 'mail') {
    const letter = set(h, 67, 34, 122, -0.23, 0.467, -0.214)
    bead(letter, toast, 0, 0, -4, 17, 12, 9, 'leather')
    seal(
      letter,
      white,
      [
        [-24, 15],
        [24, 15],
        [24, -15],
        [-24, -15],
      ],
      4,
      'cloth',
      2.48,
    )
    cord(
      letter,
      toast,
      [
        [-22, 12, 0],
        [0, -5, 0],
        [22, 12, 0],
      ],
      1.48,
      'velvet',
      5,
    ).position.z = 0.02
    bead(letter, cherry, 0, -5, 6, 6, 7, 3, 'enamel')
  } else {
    const logo = set(
      h,
      0,
      parade || ship ? 44 : 31,
      parade || ship ? 153 : 134,
      0,
      0,
      parade || ship ? 0.473 : -0.24,
    )
    if (parade || ship)
      for (const s of sides) {
        for (let k = 0; k < 3; k++) {
          const u = 22 - k * 4
          bead(
            logo,
            gilt,
            s * (u + 14),
            11 - 9 * k,
            -3,
            u,
            4.8,
            4.6,
            'gold',
            s * (0.135 + 0.109 * k),
            s * 0.256,
            0.08,
          )
        }
      }
    ring(logo, gilt, 0, 0, 0, 20, 3.2, 'gold', 25)
    bead(logo, edge, 0, 0, 1, 19, 19, 5.3, 'enamel')
    if (ship) {
      ring(logo, badge, 0, 9, 7, 5.56, 1.89)
      cord(
        logo,
        gilt,
        [
          [0, 5, 7],
          [0, -12, 7],
        ],
        2.7,
        'gold',
        5,
      )
      cord(
        logo,
        gilt,
        [
          [-13, -3, 7],
          [-9, -10, 7],
          [0, -13, 7],
          [9, -10, 7],
          [13, -3, 7],
        ],
        2.6,
        'gold',
        13,
      )
    } else star(set(logo, 0, 0, 6), 17, gilt, 'accent')
  }
}
function helmet(h, key) {
  dome(h, hat, 'enamel')
  braid(h, midnight)
  if (key === 'miner') {
    const bill = set(h, 0, -4, 96, 0, 0, 0.08)
    bead(bill, hat, 0, 0, 0, 144, 8, 89, 'enamel', 0, 0, 0, 30)
    for (const s of sides) {
      cord(
        h,
        hat,
        [
          [s * 34, 44, 112],
          [s * 34, 85, 77],
          [s * 34, 100, 0],
          [s * 34, 84, -73],
          [s * 34, 44, -107],
        ],
        6.75,
        'enamel',
        20,
        9,
      )
      for (let i = 0; i < 4; i++)
        bead(h, steel, s * (67 + 12 * i), 13, 116 - 11 * i, 3, 8, 5, 'pearl', 0.36 * s)
    }
    const bulb = set(h, 0, 28, 140, 0, 0, Math.PI / 2)
    lathe(
      bulb,
      midnight,
      [
        [-23, 27],
        [-19, 34],
        [2, 35],
        [7, 32],
        [19, 32],
        [21, 1],
      ],
      'leather',
      28,
    )
    ring(bulb, bronze, 0, 18, 0, 28, 3.83, 'gold', 26, 0, Math.PI / 2)
    bead(bulb, 0xffdb79, 0, 20, 0, 25, 12, 25, 'glass', 0, 0, 0, 23)
    bead(bulb, white, 0, 30.3, 0, 12, 3, 12, 'pearl')
    return
  }
  const lens = set(h, -2, 49, 118, 0, 0, -0.411)
  seal(
    lens,
    hat,
    [
      [-98, -26],
      [-99, 37],
      [-61, 48],
      [61, 48],
      [99, 37],
      [98, -26],
      [70, -39],
      [-70, -39],
    ],
    10,
    'enamel',
    5,
  )
  for (const [c, w, z, k] of [
    [midnight, 81, 11, 'leather'],
    [steel, 73, 17, 'pearl'],
    [0x3c4d82, 65, 22, 'glass'],
  ]) {
    const height = w * 0.333
    seal(
      set(lens, 0, 2, z),
      c,
      [
        [-w, -height],
        [w, -height],
        [w, height],
        [-w, height],
      ],
      5,
      k,
      3.25,
    )
  }
  for (const x of [-54, -29])
    seal(
      set(lens, x, 3, 28),
      0x96dcff,
      [
        [0, -19],
        [10, -19],
        [34, 18],
        [24, 18],
      ],
      1,
      'glass',
      0.1,
    )
  for (const s of sides) for (const y of [-18, 23]) bead(lens, gilt, 90 * s, y, 12, 4.65)
}
const steel = 0xd3cfe5

function puff(h) {
  const ivory = 0xfff7ec
  lathe(
    h,
    hat,
    [
      [-8, 126, 118],
      [-4, 137, 130],
      [28, 137, 130],
      [48, 141, 131],
      [73, 116, 104],
      [85, 86, 80],
      [88, 1],
    ],
    'cloth',
    38,
  )
  braid(h, 0x976740, 1)
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9
    bead(
      h,
      hat,
      96 * Math.sin(a),
      61 + 8 * Math.cos(a * 3),
      88 * Math.cos(a),
      55,
      42,
      51,
      'cloth',
      0,
      a,
      0,
      18,
    )
  }
  bead(h, hat, 0, 87, -10, 83, 34, 88, 'velvet', 0, 0, 0, 23)
  welt(h, ivory, 25, 138, 131, 3.65, 'velvet')
}

function nurse(head) {
  const cap = set(head, 0, 108, 34, 0.093, 0, -0.42)
  lathe(
    cap,
    white,
    [
      [-8, 55, 49],
      [-5, 77, 61],
      [6, 84, 54],
      [38, 90, 54],
      [42, 82, 48],
      [45, 59, 44],
      [47, 1],
    ],
    'velvet',
    32,
  )
  welt(cap, 0xff90a7, 2, 83, 56, 2.8, 'enamel')
  const patch = set(cap, 0, 23, 55)
  heart(patch, 15)
  for (const s of sides) {
    bead(cap, gilt, 57 * s, 19, 42, 4.1, 4.1, 4.1, 'gold')
    cord(
      head,
      0xcc6185,
      [
        [s * 72, 115, 13],
        [s * 103, 87, 31],
        [s * 116, 33, 26],
      ],
      3.7,
      'velvet',
    )
  }
}
export function heart(p, r = 22) {
  const shape = [
    [-0.76, -0.21],
    [-0.97, 0.17],
    [-0.89, 0.62],
    [-0.48, 0.83],
    [-0.2, 0.72],
    [0, 0.48],
    [0.2, 0.72],
    [0.48, 0.83],
    [0.89, 0.62],
    [0.97, 0.17],
    [0.76, -0.21],
    [0, -0.96],
  ]
  seal(
    p,
    0xf64e74,
    shape.map(([x, y]) => [x * r, y * r]),
    3,
    'enamel',
    r * 0.11,
  )
  bead(p, white, -0.57 * r, 0.44 * r, 5, 0.19 * r, 0.11 * r, 0.052 * r, 'pearl', 0.53)
}

export function millinery(head, key) {
  if (key === 'nurse') nurse(head)
  else if (key === 'cloudcap') {
    const h = bonnet(head, 0.189, -0.199)
    dome(h, hat)
    braid(h, 0xf1e6e5)
    const bill = set(h, 0, 2, 88, 0, 0, 0.177)
    bead(bill, hat, 0, 0, 3, 134, 8, 89, 'pearl', 0, 0, 0, 38)
    const edge = Array.from({ length: 33 }, (_, i) => [
      132 * Math.sin((i - 16) * 0.064),
      0,
      89 * Math.cos((i - 16) * 0.064),
    ])
    cord(bill, midnight, edge, 2.42, 'leather', 34)
    for (let j = 0; j < 5; j++) {
      const x = 22 * j
      const q = set(h, x, 12, 135 - j * j * 3, 0.21, j * 0.19)
      star(q, j % 2 ? 6 : 9, gilt, gilt, 4)
    }
    const badge = set(h, -81, 21, 118, 0.155, -0.526, -0.074)
    seal(
      badge,
      gilt,
      [
        [-43, 4],
        [34, 32],
        [-7, -29],
        [-16, -10],
      ],
      7,
      'gold',
      1.47,
    )
    seal(
      set(badge, 0, 0, 8),
      0xffefad,
      [
        [-15, -10],
        [31, 29],
        [-18, -2],
      ],
      1.17,
      'gold',
      1,
    )
    bead(badge, gilt, -37, -12, -3, 9, 9, 8, 'gold')
  } else if (key === 'beret') {
    const h = bonnet(head, 0.296, -0.273)
    // The far fold droops towards the feather, the band stays snug.
    lathe(
      h,
      hat,
      [
        [-5, 124, 116],
        [0, 134, 125],
        [8, 139, 127],
        [5, 157, 132, -3, -15],
        [16, 164, 136, -2, -18],
        [39, 157, 135, -3, -20],
        [55, 141, 126, -2, -18],
        [71, 104, 96, -4, -11],
        [82, 51, 48, -4, -9],
        [81, 1],
      ],
      'velvet',
      51,
      (p, a, j) => {
        if (j >= 3) {
          // Leave room for the raised hair at the rear of the crown.
          // Taper the folds to a point as the fabric reaches the stem.
          const fullness = Math.exp(-(((p.x + 0.177) / 0.214) ** 2 + ((p.z + 0.132) / 0.204) ** 2))
          const fold = 0.043 * Math.sin(a + 0.3) - 0.01 * Math.cos(a * 5)
          p.y += fold * Math.min(1, (9 - j) * 0.54) + 0.039 * fullness
        }
        return p
      },
    )
    bead(h, hat, 0, 81, 0, 10, 5, 10, 'velvet')
    bead(h, hat, -1, 87, 0, 4.3, 8, 4.3, 'velvet', 0.31)
    lathe(
      h,
      0x382338,
      [
        [-12, 124, 119],
        [-9, 135, 125],
        [2, 137, 126],
        [9, 132, 124],
      ],
      'leather',
      44,
    )
    welt(h, gilt, 0, 136, 126, 3.34, 'gold')
    const loop = set(h, -94, -1, 93, -0.026, -0.723)
    for (const k of sides) {
      cord(
        loop,
        gilt,
        [
          [-10, k * 10, 0],
          [10, k * 10, 0],
        ],
        2.2,
        'gold',
        6,
      )
      cord(
        loop,
        gilt,
        [
          [k * 10, -10, 0],
          [k * 10, 10, 0],
        ],
        2.2,
        'gold',
        6,
      )
    }
  } else if (['marshal', 'navy', 'cap', 'mail'].includes(key))
    peak(
      bonnet(head, key === 'navy' ? 0.227 : key === 'marshal' ? -0.046 : key === 'mail' ? -0.216 : 0.12),
      key,
    )
  else if (key === 'wool' || key === 'watch') rolled(bonnet(head, 0.157, -0.13), key)
  else if (key === 'miner' || key === 'weld') helmet(bonnet(head, 0.122, -0.138), key)
  else if (key === 'chef') puff(bonnet(head, -0.092))
  else return false
  return true
}
