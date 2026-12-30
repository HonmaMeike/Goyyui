import {
  at,
  box,
  cut,
  disc,
  drum,
  line,
  loop,
  orb,
  ring,
  rod,
  row,
  sides,
  spin,
  star,
  tau,
  brass,
  cream,
  dark,
  flame,
  gold,
  ice,
  iron,
  ivory,
  navy,
  oak,
  pink,
  red,
  sky,
  steel,
  teal,
} from './cargoALab.mjs'

export function aid(g) {
  const mint = 0x53d9c0,
    rose = 0xe44569
  box(g, teal, 0, 0, 0, 379, 257, 110, 36)
  box(g, 0xfff5eb, 0, 0, 0, 389, 263, 99, 39)
  box(g, teal, 0, 0, 54, 363, 239, 16, 31)
  box(g, 0xfff8ec, 0, 0, 63, 353, 229, 14, 25)
  line(
    g,
    rose,
    [
      [-68, 118, 0],
      [-65, 168, 0],
      [-43, 181, 0],
      [43, 181, 0],
      [65, 168, 0],
      [68, 118, 0],
    ],
    17,
    24,
    10,
  )
  rod(g, pink, [-43, 190, 7], [43, 190, 7], 5)
  for (const s of sides) {
    box(g, teal, 68 * s, 127, 0, 47, 28, 63, 9)
    for (const b of sides) {
      box(g, teal, s * 143, b * 100, 58, 70, 60, 31, 11)
      box(g, mint, s * 143, b * 103, 74, 62, 49, 7, 9)
      disc(g, ivory, s * 159, b * 113, 79, 6, 4)
    }
    box(g, teal, s * 132, 64, 74, 44, 68, 15, 10)
    box(g, pink, s * 132, 58, 83, 34, 45, 10, 7)
    box(g, rose, s * 132, 48, 87, 28, 17, 7, 4)
    box(g, steel, s * 132, 72, 88, 33, 8, 8, 3)
    box(g, teal, 186 * s, -12, 0, 28, 125, 112, 14)
    box(g, mint, 190 * s, -10, 31, 26, 113, 44, 10)
    for (let i = 0; i < 8; i++)
      rod(g, teal, [s * (18 + 15 * i), -96, 71], [s * (26 + 15 * i), -96, 71], 1.6, 5)
    box(g, rose, s * 157, 0, 69, 30, 6, 6)
    for (const y of [-87, 96]) disc(g, ivory, s * 133, y, 83, 5, 4)
  }
  const heart = loop(40, (a) => [
    66 * Math.sin(a) ** 3,
    4 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)),
  ])
  cut(g, rose, heart, 73, 14, 0.14)
  cut(
    g,
    pink,
    heart.map(([x, y]) => [x * 0.94, y * 0.94]),
    80,
    9,
  )
  orb(g, ivory, -34, 28, 85, 10, 6, 2).rotation.z = 0.44
  box(g, teal, 0, 0, -56, 277, 144, 16, 22)
  box(g, mint, 0, 0, -64, 263, 131, 9, 19)
  for (const s of sides) box(g, ivory, 0, 0, -70, 80, 27, 8).rotation.z = s === 1 ? Math.PI / 2 : 0
}

export function wrench(holder) {
  const g = at(holder, 0, 0, 0, -0.902)
  box(g, iron, 0, -44, 0, 98, 427, 55, 39)
  box(g, steel, 0, -44, 17, 94, 421, 32, 41)
  ring(g, steel, 0, -210, 21, 38, 12, 24, 8)
  disc(g, dark, 0, -210, 36, 26, 5)
  ring(g, iron, 0, -210, 40, 24, 3)
  for (const s of sides) {
    box(g, iron, 0, -35, s * 31, 55, 224, 13, 18)
    box(g, gold, 0, -34, s * 38, 36, 185, 7, 13)
    for (let i = 0; i < 5; i++) box(g, brass, 0, -99 + i * 19, s * 42, 33, 7, 4, 3).rotation.z = 0.19
  }
  const jaw = [
    [-45, 92],
    [-97, 123],
    [-110, 168],
    [-102, 209],
    [-72, 245],
    [-56, 246],
    [-55, 178],
    [-16, 155],
    [47, 157],
    [47, 229],
    [69, 258],
    [93, 229],
    [105, 181],
    [103, 123],
    [64, 111],
    [40, 91],
  ]
  cut(g, iron, jaw, 0, 75, 0.049)
  cut(g, steel, jaw, 26, 36, 0.047)
  box(g, dark, 0, 121, 38, 102, 38, 20, 7)
  rod(g, iron, [-49, 121, 48], [49, 121, 48], 15)
  for (let i = -3; i <= 3; i++) drum(g, steel, i * 12, 121, 48, 18, 8, 2, 12).rotation.z = 1.42
  for (let i = 0; i < 4; i++) box(g, iron, -54, 184 + i * 13, 0, 8, 6, 59, 2)
}

// Two matching expedition lanterns, one lit by a warm filament, one
// carrying a cool cut-crystal snowflake instead of a wire lattice.
export function lantern(g, frost = false) {
  const metal = frost ? steel : gold,
    trim = frost ? navy : oak,
    light = frost ? sky : 0xffbb25
  const cap = frost ? iron : brass
  const y = frost ? -33 : -13
  const frame = at(g, 0, y, 0)
  spin(
    frame,
    light,
    [
      [-101, 74],
      [-85, 94],
      [-41, 101],
      [0, 104],
      [41, 101],
      [86, 94],
      [100, 79],
    ],
    20,
    'glass',
  )
  spin(
    frame,
    cap,
    [
      [-150, 66],
      [-147, 87],
      [-135, 97],
      [-119, 111],
      [-109, 108],
      [-91, 104],
    ],
    20,
  )
  spin(
    frame,
    cap,
    [
      [90, 102],
      [110, 110],
      [125, 81],
      [140, 65],
      [152, 35],
      [158, 19],
    ],
    20,
  )
  for (const s of sides) {
    drum(frame, trim, 0, s * 94, 0, 113, 20)
    drum(frame, metal, 0, s * 105, 0, 118, 15)
    drum(frame, metal, 0, s * 132, 0, s > 0 ? 83 : 106, 13)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      const r = s > 0 ? 99 : 110
      orb(frame, metal, r * Math.cos(a), s * 118, r * Math.sin(a), 7, 7, 7, 8)
    }
    rod(frame, trim, [s * 108, -96, 0], [s * 108, 96, 0], 13)
    rod(frame, metal, [s * 108, -96, 9], [s * 108, 96, 9], 7)
    for (const b of sides) {
      orb(frame, metal, s * 108, b * 82, 0, 15, 13, 15)
      disc(frame, brass, s * 108, b * 82, 13, 8)
    }
  }
  for (const a of [0, Math.PI]) {
    const f = at(frame, 0, 0, 0, 0, a)
    if (frost) {
      for (const s of sides) rod(f, metal, [s * 65, -88, 76], [s * 65, 88, 76], 7)
      snow(f, 56, 107, ivory, 4)
      star(f, ice, 0, 0, 114, 11, 5, 6)
    } else {
      orb(f, 0xffee87, 0, 0, 99, 34, 59, 7, 14)
      orb(f, cream, 0, 0, 105, 19, 40, 5, 10)
      for (const s of sides) {
        line(
          f,
          brass,
          [
            [-65 * s, -87, 71],
            [-36 * s, -46, 98],
            [0, 0, 115],
            [36 * s, 46, 98],
            [65 * s, 87, 71],
          ],
          8,
          14,
        )
        orb(f, cream, s * 79, 0, 65, 13, 57, 10)
      }
      disc(f, gold, 0, 0, 122, 13)
    }
  }
  if (frost) {
    ring(frame, metal, 0, 166, 0, 50, 10)
    rod(frame, dark, [-36, 213, 0], [36, 213, 0], 13)
  } else {
    ring(frame, gold, 0, 171, 0, 40, 10)
    orb(frame, gold, 0, 154, 0, 32, 21, 32)
  }
}

export function bread(g) {
  const crust = 0xb1561f,
    baked = 0xe78a2e,
    soft = 0xffce68
  const bun = at(g, 0, 0, 0, 0.145)
  orb(bun, baked, 0, 0, 0, 193, 132, 127, 28)
  // Scored slashes curve away along the round surface of the loaf.
  for (const s of [-1, 0, 1]) {
    const path = row(13, (i) => {
      const t = i / 6 - 1
      const x = 74 * s + 48 * t,
        y = 7 + 83 * t - 21 * s * t
      return [x, y, 127 * Math.sqrt(Math.max(0.016, 1 - (x / 193) ** 2 - (y / 132) ** 2))]
    })
    for (const [c, w, z] of [
      [crust, 20, -10],
      [soft, 17, -2],
    ]) {
      line(
        bun,
        c,
        path.map(([x, y, a]) => [x, y, a + z]),
        (t) => w * (0.06 + 0.94 * Math.sin(Math.PI * t) ** 0.6),
        19,
        9,
      )
    }
  }
  for (let i = 0; i < 44; i++) {
    const a = i * 2.39996,
      y = -0.56 + (1.44 * (i + 0.5)) / 44
    const r = Math.sqrt(1 - y * y)
    const x = 193 * r * Math.cos(a),
      z = 127 * r * Math.sin(a)
    const grain = orb(bun, i % 4 ? cream : soft, x, 132 * y, z, 4, 7, 3, 6, 'cloth')
    grain.rotation.set(y, a * 0.72, a * 5)
  }
  spin(
    g,
    0xb97437,
    [
      [-138, 86, 62],
      [-128, 154, 78],
      [-115, 183, 98],
      [-95, 192, 112],
    ],
    22,
    'leather',
  )
  line(
    g,
    cream,
    [
      [-161, -103, 60],
      [-97, -103, 95],
      [0, -103, 111],
      [97, -103, 95],
      [161, -103, 60],
    ],
    4,
    20,
  )
  for (let i = 0; i < 12; i++) {
    const a = i * 0.201 - 1.104
    orb(g, 0xdaa15f, 181 * Math.sin(a), -112, 103 * Math.cos(a), 5, 9, 5, 7)
  }
  drum(g, gold, 0, -95, 0, 194, 10, 2, 22).scale.z = 0.58
}

export function snow(g, r, z, c, w) {
  for (let i = 0; i < 6; i++) {
    const f = at(g, 0, 0, z, (i * Math.PI) / 3)
    rod(f, c, [0, 0, 0], [0, r, 0], w, 7)
    for (const s of sides) rod(f, c, [0, r * 0.51, 0], [s * r * 0.24, r * 0.76, 0], w * 0.77, 6)
  }
  orb(g, c, 0, 0, z, w * 2, w * 2, w * 1.44, 8)
}

export function crystal(g) {
  const body = 0x2064c3
  for (let i = 0; i < 6; i++) {
    const f = at(g, 0, 0, 0, (i * Math.PI) / 3)
    const profile = [
      [-21, 18],
      [-25, 158],
      [-35, 173],
      [0, 212],
      [35, 173],
      [25, 158],
      [21, 18],
    ]
    cut(f, body, profile, 0, 57)
    cut(
      f,
      sky,
      profile.map(([x, y]) => [x * 0.86, y * 0.966]),
      29,
      12,
    )
    for (const s of sides) {
      cut(
        f,
        s > 0 ? 0x7ef8ff : 0x34c3f8,
        [
          [0, 17],
          [s * 20, 159],
          [0, 195],
        ],
        39,
        11,
      )
      const branch = at(f, 0, 75, 0, s * 0.94)
      const wing = [
        [-17, 0],
        [-22, 66],
        [0, 90],
        [22, 66],
        [17, 0],
      ]
      cut(branch, body, wing, 1, 48)
      cut(
        branch,
        sky,
        wing.map(([x, y]) => [x * 0.8, y * 0.96]),
        27,
        10,
      )
      rod(branch, ice, [0, 0, 34], [0, 79, 34], 4)
      rod(f, sky, [0, 31, 0], [s * 112, 91, 0], 5)
    }
    rod(f, ivory, [0, 8, 46], [0, 191, 46], 4, 6)
  }
  disc(g, ice, 0, 0, 32, 45, 31, 4, 6)
  disc(g, sky, 0, 0, 49, 30, 14, 5, 6)
  star(g, ivory, 0, 0, 58, 25, 10, 6)
}

export function coil(g) {
  spin(
    g,
    navy,
    [
      [-166, 81],
      [-142, 126],
      [-124, 129],
      [-100, 115],
      [-90, 114],
      [82, 113],
      [105, 123],
      [124, 105],
      [132, 77],
      [145, 51],
    ],
    24,
  )
  drum(g, 0x146def, 0, 5, 0, 117, 143, 6, 24)
  for (let i = -2; i <= 2; i++) {
    drum(g, i === 0 ? cream : sky, 0, 6 + i * 28, 0, 124, 14, 4, 24)
    drum(g, brass, 0, 20 + i * 28, 0, 122, 9, 2, 24)
  }
  for (const s of sides) {
    for (const [y, h, r, c] of [
      [104, 51, 128, brass],
      [81, 13, 136, gold],
      [124, 10, 126, gold],
    ])
      drum(g, c, 0, s * y, 0, r, h, 4, 24)
    for (const a of [-1.14, -0.58, 0, 0.58, 1.14]) {
      orb(g, iron, 130 * Math.sin(a), s * 103, 130 * Math.cos(a), 9, 9, 9, 8)
    }
    rod(g, brass, [s * 118, -82, 42], [s * 118, 82, 42], 11)
    rod(g, gold, [s * 120, -80, 51], [s * 120, 80, 51], 5)
    const spark = [
      [28, 183, 0],
      [58, 197, 0],
      [80, 169, 0],
      [105, 187, 0],
      [111, 151, 0],
      [156, 138, 0],
      [122, 107, 0],
    ]
    for (let j = 1; j < spark.length; j++) {
      const p = (i) => [s * spark[i][0], spark[i][1], 2]
      rod(g, sky, p(j - 1), p(j), 6, 6)
    }
  }
  drum(g, iron, 0, 141, 0, 60, 27)
  orb(g, steel, 0, 178, 0, 44, 44, 44, 16)
  ring(g, ice, 0, 178, 0, 39, 5, 22)
  orb(g, ice, -12, 189, 39, 12, 9, 6, 8)
}

export function parcel(g) {
  const paper = 0xffdc97
  box(g, oak, 0, 0, 0, 354, 232, 163, 12)
  box(g, paper, 0, 0, 0, 356, 211, 167, 13)
  for (const z of [-1, 1]) {
    for (const d of [-1, 1]) box(g, brass, d * 145, 0, z * 84, 12, 199, 4, 1)
    for (const s of sides)
      line(
        g,
        0xd39348,
        [
          [s * 172, 97, 84],
          [0, -11, 85],
          [-s * 172, -97, 84],
        ],
        3,
        6,
      )
    box(g, red, 0, 0, z * 85, 15, 228, 8)
    box(g, red, 0, 0, z * 85, 357, 17, 8)
  }
  for (const s of sides) {
    box(g, red, s * 177, 0, 0, 11, 15, 175)
    box(g, red, 0, s * 114, 0, 15, 12, 173)
    line(
      g,
      oak,
      [
        [0, 115, 52],
        [s * 46, 156, 48],
        [s * 98, 155, 55],
        [s * 88, 126, 66],
        [0, 115, 52],
      ],
      9,
      21,
    )
    line(
      g,
      oak,
      [
        [0, 113, 50],
        [s * 52, 111, 90],
        [s * 84, 73, 93],
      ],
      7,
      10,
    )
  }
  orb(g, brass, 0, 125, 57, 21)
  disc(g, 0x91272d, 0, 0, 95, 54, 20, 5, 22)
  ring(g, gold, 0, 0, 108, 43, 4)
  star(g, gold, 0, 0, 109, 31, 8)
  for (let i = 0; i < 4; i++)
    box(g, i % 2 ? 0x387ca7 : red, 53 + i * 19, -86, 86, 10, 23, 3, 1).rotation.z = -0.39
}

export function bird(g) {
  const base = at(g, 0, -64, 0)
  spin(
    base,
    brass,
    [
      [-49, 94, 56],
      [-40, 152, 71],
      [-25, 172, 83],
      [16, 167, 77],
      [33, 137, 54],
    ],
    20,
  )
  for (const s of sides) {
    line(
      base,
      gold,
      [
        [-161, 32 * s, 20],
        [-102, 40 * s, 66],
        [0, 43 * s, 82],
        [102, 40 * s, 66],
        [161, 32 * s, 20],
      ],
      7,
      16,
    )
    disc(base, gold, s * 131, 0, 59, 31, 14)
    disc(base, brass, s * 131, 0, 71, 18, 5)
  }
  orb(g, cream, 0, 12, 0, 112, 95, 81, 20)
  orb(g, ivory, 19, 62, 9, 86, 83, 78, 21)
  for (const s of sides) {
    const wing = at(g, s * 73, -5, 8, -s * 0.87)
    for (let i = 0; i < 3; i++) {
      const x = s * (28 - 25 * i),
        y = 105 - i * 22
      orb(wing, i === 0 ? gold : 0xffd469, x, y, 10 * i, 23, 84 - i * 10, 18, 13).rotation.z = -s * 0.14
      orb(wing, cream, x + 5 * s, y + 32, 10 * i + 16, 4, 23 - i * 3, 3, 8).rotation.z = -s * 0.14
    }
    orb(g, pink, 60 * s + 17, 40, 64, 17, 10, 9, 9)
    line(
      g,
      dark,
      [
        [40 * s + 17, 67, 77],
        [50 * s + 17, 75, 73],
        [60 * s + 17, 68, 68],
      ],
      4,
      8,
    )
    orb(g, brass, 17 + 77 * s, 72, -5, 13, 30, 23)
    orb(g, gold, 101 * s, -49, 64, 26, 30, 26)
    star(g, cream, 101 * s, -49, 91, 13, 6)
  }
  const beak = at(g, 25, 48, 76, -0.13, 0.58, Math.PI / 2)
  spin(
    beak,
    flame,
    [
      [0, 27, 15],
      [20, 21, 12],
      [48, 3, 2],
    ],
    12,
  )
  line(
    g,
    brass,
    [
      [-58, 70, -5],
      [-40, 140, -5],
      [18, 153, -7],
      [81, 134, -6],
      [94, 70, -5],
    ],
    8,
    18,
  )
  star(g, gold, 0, -61, 84, 31)
  ring(g, brass, 0, -60, 81, 36, 5)
}

export function scope(holder) {
  const g = at(holder, 0, 0, 0, 0.224, -0.55)
  // The front objective faces toward the viewer and to screen right.
  const barrel = at(g, 0, 0, 0, -Math.PI / 2)
  spin(
    barrel,
    0x483127,
    [
      [-231, 31],
      [-190, 38],
      [-188, 48],
      [-88, 52],
      [-87, 63],
      [18, 64],
      [21, 77],
      [129, 77],
      [135, 91],
      [197, 91],
      [210, 82],
    ],
    20,
  )
  for (const [y, r, h, col] of [
    [-222, 39, 15, gold],
    [-184, 54, 24, brass],
    [-144, 52, 9, gold],
    [-86, 68, 23, gold],
    [-39, 68, 8, gold],
    [25, 83, 26, gold],
    [109, 81, 9, brass],
    [134, 96, 17, gold],
    [194, 96, 19, gold],
  ]) {
    drum(barrel, col, 0, y, 0, r, h, Math.min(h * 0.22, 4), 18)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    orb(barrel, cream, 83 * Math.sin(a), 25, 83 * Math.cos(a), 5, 5, 5, 7)
  }
  drum(barrel, navy, 0, 210, 0, 83, 13)
  orb(barrel, 0x08bcd3, 0, 216, 0, 72, 22, 72, 18, 'glass')
  const glass = at(barrel, 0, 238, 0, 0, 0, -Math.PI / 2)
  ring(glass, ice, 0, 0, -4, 32, 2)
  for (const a of [0, Math.PI / 2]) {
    const axis = at(glass, 0, 0, 0, a)
    line(
      axis,
      ice,
      [
        [-54, 0, -7],
        [-32, 0, -2],
        [0, 0, 2],
        [32, 0, -2],
        [54, 0, -7],
      ],
      2,
      10,
    )
  }
  orb(glass, ivory, 30, 28, -3, 12, 7, 4)
  rod(g, brass, [-117, 0, 0], [-117, -88, 0], 18)
  rod(g, oak, [-117, -28, 0], [-117, -85, 0], 22)
}
