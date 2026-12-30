import {
  piece,
  set,
  lathe,
  tau,
  sides,
  tint,
  lattice,
  pt,
  orb,
  box,
  disc,
  rim,
  edge,
  plate,
  burst,
  line,
  tube,
  gem,
  tassel,
  gold,
  honey,
  ivory,
  white,
  ink,
  blue,
  plum,
  red,
  rose,
  teal,
  ice,
  steel,
  walnut,
  amber,
} from './cargoClay.mjs'

function radio(g) {
  box(g, walnut, 0, 0, 0, 110, 80, 47, 10, 'leather')
  box(g, 0xc3412e, 0, 0, 5, 109, 79, 42, 9)
  box(g, gold, 0, 0, 24, 108, 76, 8, 6)
  box(g, 0xa02e28, 0, 0, 26, 102, 70, 8, 5)
  box(g, gold, -14, 7, 30, 60, 45, 6, 5)
  box(g, ink, -14, 7, 32, 55, 40, 4, 4)
  for (let i = -3; i <= 3; i++)
    box(g, 0xffc667, -14, 7 + i * 5, 34, 43 + (3 - Math.abs(i)) * 2, 2.6, 3, 1, 'gold')
  for (const y of [-15, 14]) {
    disc(g, ink, 31, y, 30, 14, 4)
    rim(g, gold, 31, y, 34, 11.4, 1.9)
    orb(g, gold, 31, y, 34, 9, 9, 5, 'gold')
    line(
      g,
      ivory,
      [
        [31, y, 39],
        [35, y + 5, 38],
      ],
      1.3,
      3,
    )
  }
  for (let i = -2; i <= 2; i++) orb(g, i === 1 ? teal : gold, -14 + i * 10, -24, 30, 3.6, 3.6, 4, 'enamel')
  line(
    g,
    ink,
    [
      [-32, 39, 0],
      [-31, 48, 0],
      [-22, 52, 0],
      [21, 52, 0],
      [30, 48, 0],
      [31, 39, 0],
    ],
    4,
    15,
    8,
    'leather',
  )
  for (const s of sides) box(g, gold, s * 31, 40, 0, 14, 6, 11, 2)
  box(g, ink, 0, 0, -23, 83, 51, 5, 3)
  for (let j = -2; j <= 2; j++) box(g, walnut, 0, j * 8, -26, 70, 4, 3, 1)
  const aerial = set(g, 44, 35, -5, -0.125)
  lathe(
    aerial,
    gold,
    [
      [0, 6],
      [10, 6],
      [13, 4],
      [22, 4],
      [24, 2],
    ],
    'gold',
    12,
  )
  line(
    aerial,
    steel,
    [
      [0, 18, 0],
      [0, 72, 0],
    ],
    2.2,
    4,
    8,
    'pearl',
  )
  for (const y of [36, 56, 73]) orb(aerial, gold, 0, y, 0, y === 73 ? 5 : 3.6)
}

function lamp(g) {
  lathe(
    g,
    gold,
    [
      [-34, 0.1],
      [-34, 24],
      [-31, 29],
      [-28, 29],
      [-22, 14],
      [-17, 13],
      [-10, 29],
      [0, 38],
      [11, 37],
      [18, 30],
      [19, 0.1],
    ],
    'gold',
    28,
  )
  edge(g, honey, -27, 26, 1.65)
  edge(g, honey, 13, 36, 2)
  lathe(
    g,
    gold,
    [
      [15, 0.1],
      [15, 35],
      [20, 37],
      [22, 34],
      [27, 23],
      [31, 9],
      [35, 4],
      [36, 0.1],
    ],
    'gold',
    26,
  )
  orb(g, gold, 0, 38, 0, 7, 6, 7)
  edge(g, honey, 32, 8, 1.9, 16)
  tube(
    g,
    gold,
    [
      [24, 0, 0, 16],
      [45, 4, 0, 12],
      [57, 16, 0, 8],
      [69, 23, 0, 5],
      [76, 24, 0, 7],
    ],
    18,
    14,
  )
  const lip = set(g, 76, 24, 0, -1.46)
  edge(lip, gold, 0, 7, 1.8, 14)
  disc(set(lip, 0, 0, 0, 0, 0, -Math.PI / 2), walnut, 0, 0, 0, 5.6, 1)
  line(
    g,
    gold,
    [
      [-27, 14, 0],
      [-47, 26, 0],
      [-62, 21, 0],
      [-63, 7, 0],
      [-54, -4, 0],
      [-31, -7, 0],
    ],
    5,
    21,
    9,
  )
  for (let i = 0; i < 10; i++) {
    const p = set(g, 0, 0, 0, 0, (i * tau) / 10)
    plate(
      p,
      honey,
      0,
      2,
      37,
      [
        [0, -9],
        [8, 0],
        [0, 9],
        [-8, 0],
      ],
      1,
      0.3,
    )
    orb(p, i % 2 ? red : teal, 0, 2, 38, 3, 4, 2, 'glass', 0, 7)
  }
}

function hourglass(g) {
  for (const s of sides) {
    const end = set(g, 0, 52 * s, 0, s < 0 ? Math.PI : 0)
    lathe(
      end,
      gold,
      [
        [-7, 0.1],
        [-7, 35],
        [-5, 40],
        [-1, 41],
        [5, 40],
        [9, 31],
        [9, 0.1],
      ],
      'gold',
      24,
    )
    edge(end, honey, -4, 40, 1.3)
    edge(end, honey, 5, 40, 1.3)
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      orb(end, ivory, 41 * Math.sin(a), 0.6, 41 * Math.cos(a), 2, 2, 2, 'pearl', 0, 7)
    }
    const bowl = set(g, 0, 0, 0, s < 0 ? Math.PI : 0)
    const glass = lathe(
      bowl,
      white,
      [
        [0, 1.9],
        [5, 3],
        [15, 13],
        [28, 24],
        [38, 28],
        [46, 28],
      ],
      'glass',
      24,
    )
    tint(glass.geometry, (x, y, z) => (y > 37 || y < 5 ? 0xffcc54 : y < 15 ? 0x9be6ff : 0x4e79bd))
    glass.material.vertexColors = true
    line(
      bowl,
      ice,
      [
        [-1, 4, 2],
        [-7, 16, 11],
        [-15, 29, 19],
        [-18, 40, 22],
      ],
      1.3,
      10,
      5,
    )
    for (const sign of sides)
      line(
        bowl,
        white,
        [
          [0, 4, 2],
          [10 * sign, 12, 1],
          [21 * sign, 23, 1],
          [28 * sign, 34, 1],
          [28 * sign, 45, 1],
        ],
        1.4,
        11,
        5,
        'pearl',
      )
  }
  // The sand sits flush with the curved chamber, including in profile.
  for (const side of sides) {
    const bowl = set(g, 0, 0, 0, side === 1 ? 0 : Math.PI)
    const end = side === 1 ? 12 : 21
    const rows = []
    for (let i = 0; i <= 7; i++) {
      const y = end + ((37 - end) * i) / 7
      const r = y < 15 ? y - 2 : y < 28 ? 13 + ((y - 15) * 11) / 13 : 24 + (y - 28) * 0.4
      const spread = 0.04 + 0.91 * (i / 7)
      rows.push(
        Array.from({ length: 10 }, (_, j) => {
          const a = spread * (j / 4.5 - 1)
          return pt(Math.sin(a) * (r + 0.74), y, Math.cos(a) * (r + 0.74))
        }),
      )
    }
    piece(bowl, lattice(rows, false, false), 0xffcf55, 'pearl')
    line(
      bowl,
      0xffe38e,
      [
        [0, 0, 2.5],
        [0, 5, 3.5],
        [0, 15, 14],
        [0, 24, 22],
      ],
      1.1,
      10,
      5,
    )
  }
  for (const a of [Math.PI, -1.17, 1.17]) {
    const post = set(g, 36 * Math.sin(a), 0, 36 * Math.cos(a))
    lathe(
      post,
      gold,
      [
        [-49, 5],
        [-40, 5],
        [-35, 2.5],
        [35, 2.5],
        [40, 5],
        [49, 5],
      ],
      'gold',
      10,
    )
    for (const y of [-32, 32]) orb(post, gold, 0, y, 0, 4.9)
  }
}

function violin(holder) {
  const g = set(holder, 0, -12, 0, -0.34)
  const half = [
    [0, 36],
    [16, 35],
    [24, 30],
    [28, 20],
    [26, 10],
    [19, 6],
    [17, -2],
    [21, -10],
    [31, -15],
    [36, -25],
    [36, -37],
    [31, -47],
    [21, -54],
    [0, -58],
  ]
  const body = [
    ...half,
    ...half
      .slice(1, -1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ]
  plate(g, walnut, 0, 0, 0, body, 25, 2)
  for (const s of sides) {
    plate(g, gold, 0, 0, s * 13, body, 2, 1)
    plate(
      g,
      0xe58731,
      0,
      0,
      s * 15,
      body.map(([x, y]) => [x * 0.953, y * 0.955]),
      2,
      0.7,
    )
    const edge = body.map(([x, y]) => [x * 0.871, y * 0.893, s * 16.7])
    line(g, walnut, edge, 0.93, 44, 5, 'leather', true)
    line(
      g,
      ink,
      [
        [17 * s, 4, 18],
        [14 * s, 5, 18],
        [13 * s, -3, 18],
        [15 * s, -15, 18],
        [18 * s, -20, 18],
        [16 * s, -23, 18],
      ],
      1.8,
      13,
      6,
    )
    for (const y of [4, -22]) orb(g, ink, 16 * s, y, 18, 2.6, 2.6, 1.5)
  }
  const back = set(g, 0, 0, 0, 0, Math.PI)
  line(
    back,
    walnut,
    [
      [0, -50, 16.9],
      [0, 29, 16.9],
    ],
    0.84,
    3,
    5,
  )
  for (const s of sides) {
    line(
      back,
      gold,
      [
        [0, -39, 17],
        [s * 12, -34, 17],
        [s * 16, -22, 17],
        [s * 11, -18, 17],
        [s * 7, -24, 17],
      ],
      1.1,
      16,
      5,
    )
    orb(back, gold, s * 8, -28, 17, 2, 6, 1.1, 'gold', -s * 0.64)
  }
  burst(back, gold, 0, -21, 17, 8, 4)
  box(g, walnut, 0, 52, 0, 16, 80, 16, 4)
  box(g, ink, 0, 40, 18, 14, 87, 5, 2)
  for (const s of sides) orb(g, amber, s * 17, -37, 16.3, 6, 10, 0.53, 'pearl', -0.35 * s)
  box(g, ivory, 0, -14, 20, 23, 5, 7, 1)
  plate(
    g,
    ink,
    0,
    -39,
    19,
    [
      [0, -16],
      [6, -13],
      [9, 11],
      [-9, 11],
      [-6, -13],
    ],
    6,
    1,
  )
  burst(g, gold, 0, -40, 24, 5, 4)
  orb(g, walnut, 0, 94, 8, 10, 10, 12)
  rim(g, gold, 0, 94, 19, 6, 1.6, 12)
  for (const s of sides) {
    for (const y of [68, 82]) {
      line(
        g,
        walnut,
        [
          [0, y, 8],
          [18 * s, y, 8],
        ],
        2.4,
        3,
        6,
      )
      orb(g, ink, 18 * s, y, 8, 5, 6, 4)
    }
    for (const j of [1.8, 5.3])
      line(
        g,
        ivory,
        [
          [s * j, -31, 24],
          [s * j, -14, 25],
          [s * j, 42, 22],
          [s * j, 82, 22],
        ],
        0.68,
        7,
        4,
        'pearl',
      )
  }
  const bow = set(g, -5, -11, 30, -0.13)
  line(
    bow,
    walnut,
    [
      [-48, -1, 0],
      [-32, 2, 0],
      [13, 3, 0],
      [57, -3, 0],
    ],
    2.5,
    13,
    6,
  )
  line(
    bow,
    ivory,
    [
      [-43, -5, 0],
      [56, -6, 0],
    ],
    1.4,
    3,
    6,
  )
  box(bow, gold, -39, -3, 0, 14, 8, 5, 1)
}

function drum(holder) {
  holder.scale.z = 0.66
  const g = set(holder, 0, -10, 0, 0, 0, 0.22)
  lathe(
    g,
    blue,
    [
      [-31, 0.1],
      [-31, 59],
      [-25, 64],
      [29, 64],
      [32, 59],
      [32, 0.1],
    ],
    'enamel',
    32,
  )
  for (const s of sides) {
    const shell = set(g, 0, s * 30, 0)
    lathe(
      shell,
      ivory,
      [
        [-5, 0.1],
        [-5, 60],
        [-4, 65],
        [5, 65],
        [5, 0.1],
      ],
      'leather',
      32,
    )
    for (const y of [-4, 4]) edge(shell, gold, y, 64, 3.1, 30)
  }
  for (let j = 0; j < 10; j++) {
    const lug = set(g, 0, 0, 0, 0, ((j + 0.5) * tau) / 10)
    line(
      lug,
      gold,
      [
        [0, -33, 66],
        [0, 33, 66],
      ],
      2.5,
      3,
      7,
    )
    for (const y of [-29, 29]) box(lug, gold, 0, y, 66, 8, 13, 8, 2)
    if (j)
      plate(
        set(g, 0, 0, 0, 0, (j * tau) / 10),
        ivory,
        0,
        0,
        64,
        [
          [0, 22],
          [14, 0],
          [0, -22],
          [-14, 0],
        ],
        1,
        0.4,
      )
  }
  burst(g, gold, 0, 1, 67, 13, 5)
  for (const s of sides) {
    line(
      g,
      gold,
      [
        [0, -17, 66],
        [10 * s, -11, 66],
        [16 * s, 3, 65],
        [16 * s, 16, 65],
      ],
      1.2,
      9,
      5,
    )
    for (let i = 0; i < 3; i++) orb(g, gold, (10 + 3 * i) * s, i * 7 - 8, 67, 2, 5, 1.8, 'gold', 0.47 * s, 7)
    const stick = set(holder, 56 * s, 22, 11)
    stick.name = s < 0 ? 'malletL' : 'malletR'
    line(
      stick,
      amber,
      [
        [s * 18, -5, 1],
        [-s * 4, 2, 4],
        [-s * 42, 17, 1],
      ],
      3,
      8,
      7,
    )
    orb(stick, gold, -s * 42, 17, 1, 5)
  }
}

function microphone(holder) {
  const g = set(holder, -4, -13, 0, 0.41)
  lathe(
    g,
    0xffc4d4,
    [
      [-49, 0.2],
      [-47, 7],
      [-37, 9],
      [18, 11],
      [24, 10],
      [24, 0.1],
    ],
    'pearl',
    16,
  )
  edge(g, gold, -36, 9, 1.6, 14)
  edge(g, gold, 15, 11, 2, 16)
  orb(g, rose, 0, 24, 0, 13, 15, 13, 'velvet')
  burst(g, gold, 0, 42, 0, 39, 5, 0.54, 0, 13)
  burst(g, ivory, 0, 42, 8, 30, 5, 0.54)
  burst(g, 0xff87b2, 0, 42, 10, 23, 5, 0.54)
  burst(g, white, 0, 42, 12, 17, 5, 0.54)
  burst(g, rose, 0, 42, -8, 27, 5, 0.54)
  burst(g, ivory, 0, 42, -10, 19)
  gem(g, rose, 0, 42, -12, 7)
  for (let i = 0; i < 2; i++) {
    const band = edge(g, rose, 7 - i * 5, 10.6 - i * 0.31, 0.93, 14)
    band.rotation.z = 0.143
  }
  orb(g, white, -7, 3, 8, 1.6)
  gem(g, 0xff55a0, 0, 4, 11, 4)
  orb(g, rose, 0, -47, 0, 6, 7, 6, 'glass')
}

function sax(g) {
  tube(
    g,
    gold,
    [
      [0, 81, -25, 3],
      [27, 78, -18, 5],
      [45, 72, -8, 7],
      [46, 57, -4, 8],
      [29, 28, 0, 9],
      [2, -12, 0, 11],
      [-15, -38, 0, 13],
      [-9, -55, 1, 14],
      [12, -60, 1, 16],
      [34, -47, 4, 16],
      [41, -24, 8, 19],
    ],
    34,
    14,
  )
  const mouth = set(g, -2, 81, -25, 1.47)
  lathe(
    mouth,
    ink,
    [
      [-10, 5],
      [0, 6],
      [9, 4],
      [18, 3],
      [19, 0.1],
    ],
    'enamel',
    12,
  )
  edge(mouth, gold, -7, 5, 1.7, 12)
  const bell = set(g, 41, -25, 8, -0.17, 0, 0.43)
  lathe(
    bell,
    gold,
    [
      [0, 18],
      [9, 18],
      [18, 20],
      [26, 26],
      [30, 31],
      [34, 32],
    ],
    'gold',
    22,
  )
  lathe(
    bell,
    walnut,
    [
      [7, 0.2],
      [11, 12],
      [24, 24],
      [33, 30],
    ],
    'enamel',
    20,
  )
  edge(bell, gold, 33, 31, 3.7, 26)
  const keys = set(g, 10, -1, 0, -0.583)
  for (const s of sides)
    line(
      keys,
      honey,
      [
        [s * 7, -47, 9],
        [s * 7, 63, 9],
      ],
      2,
      4,
      6,
    )
  for (let j = 0; j < 7; j++) {
    const y = j * 14 - 37
    disc(keys, honey, -2, y, 12, 6.2, 4, undefined, 10)
    orb(keys, j % 2 ? ivory : gold, -2, y, 15, 5, 5, 2.5, 'pearl', 0, 8)
    if (j % 2) box(keys, gold, 10, y, 8, 10, 3, 5, 0)
  }
  rim(g, honey, 8, -54, 16, 9, 2.4, 13)
}

function juggle(g) {
  for (const [i, c] of [red, 0x356bed, gold].entries()) {
    const ball = set(g, (i - 1) * 50, i === 1 ? 87 : 18, 0)
    ball.name = 'ball' + (i + 1)
    orb(ball, c, 0, 0, 0, 21, 21, 21, 'glass', 0, 18)
    burst(ball, ivory, 0, 0, 20, 12)
    burst(ball, ivory, 0, 0, -20, 12)
    orb(ball, white, -9, 10, 16, 3, 4, 2)
    edge(ball, c === gold ? ivory : gold, -13, 16, 1.1, 18)
  }
}

function magic(g) {
  lathe(
    g,
    plum,
    [
      [-53, 0.1],
      [-53, 40],
      [-51, 44],
      [-43, 45],
      [0, 50],
      [3, 49],
      [3, 0.1],
    ],
    'velvet',
    28,
  )
  lathe(
    g,
    gold,
    [
      [-26, 47],
      [-24, 49],
      [-13, 50],
      [-10, 48],
    ],
    'gold',
    26,
  )
  edge(g, ink, -50, 43, 3)
  lathe(
    g,
    0x732967,
    [
      [-5, 0.1],
      [-5, 63],
      [-1, 66],
      [4, 66],
      [7, 63],
      [7, 0.1],
    ],
    'velvet',
    30,
  )
  edge(g, gold, 4, 65, 1.4, 28)
  lathe(
    g,
    ink,
    [
      [7, 0.1],
      [7, 43],
      [9, 43],
      [9, 0.1],
    ],
    'velvet',
    24,
  )
  burst(g, gold, 0, -19, 51, 15)
  gem(g, 0xcf48e2, 0, -19, 54, 6)
  const hat = g
  g = set(hat)
  g.name = 'rabbit'
  orb(g, white, 0, 28, 0, 33, 26, 26, 'velvet', 0, 18)
  for (const s of sides) {
    const ear = set(g, s * 14, 43, -4, -s * 0.39)
    orb(ear, white, 0, 17, 0, 10, 26, 9, 'velvet', 0, 12)
    orb(ear, 0xffafbd, 0, 20, 4, 6, 18, 6, 'velvet')
    line(
      g,
      ink,
      [
        [s * 10, 27, 25],
        [s * 15, 31, 23],
        [s * 20, 28, 21],
      ],
      1.7,
      8,
      6,
    )
    orb(g, rose, s * 22, 21, 19, 5, 3, 2)
    line(
      g,
      ink,
      [
        [0, 26, 26],
        [s * 4, 22, 26],
        [s * 7, 24, 26],
      ],
      1,
      7,
      5,
    )
    orb(g, white, s * 22, 11, 29, 10, 8, 11, 'velvet')
  }
  orb(g, 0xae494d, 0, 27, 26, 3, 2.5, 2)
  for (const s of sides) {
    for (let i = 0; i < 2; i++)
      line(
        g,
        0xc7697b,
        [
          [s * (18 + i * 6), 9, 39],
          [s * (18 + i * 6), 12, 40],
        ],
        0.6,
        2,
        4,
      )
    burst(hat, ivory, s * 25, -36, 37, 5, 4, 0.39)
  }
  burst(hat, ivory, 0, -29, -48, 11, 4, 0.39)
}

function baton(g) {
  const stick = set(g, 0, -13, 0, -0.25)
  lathe(
    stick,
    ink,
    [
      [-37, 0.1],
      [-35, 8],
      [-26, 9],
      [13, 7],
      [16, 4],
      [16, 0.1],
    ],
    'leather',
    16,
  )
  for (const y of [-30, 9, 14]) edge(stick, gold, y, y < 0 ? 9 : 7, 1.6, 14)
  lathe(
    stick,
    ivory,
    [
      [15, 3.3],
      [109, 1.6],
      [110, 0.1],
    ],
    'pearl',
    12,
  )
  orb(stick, gold, 0, 111, 0, 3.9, 7, 3.9)
  gem(stick, 0x1259c9, 0, -11, 9, 5)
  orb(stick, gold, 0, -37, 0, 8, 7, 8)
}

function mask(g) {
  const handle = set(g, 17, -26, 0, -0.17)
  lathe(
    handle,
    gold,
    [
      [-45, 0.1],
      [-44, 4],
      [-36, 5],
      [54, 3.6],
      [62, 4],
    ],
    'gold',
    12,
  )
  for (const y of [-41, 17, 25]) orb(handle, blue, 0, y, 0, 6, 7, 6)
  const m = set(g, 0, 38, 1, 0.16)
  for (const s of sides) {
    // An open eye and a second filigree rim leave the mask see-through.
    const loop = []
    for (let i = 0; i < 28; i++) {
      const a = (i * tau) / 28,
        x = 26 + 20 * Math.cos(a)
      loop.push([s * x, 11 * Math.sin(a) + 0.22 * (x - 26), 9 - 0.003 * x * x])
    }
    line(m, ivory, loop, 7, 29, 9, 'pearl', true)
    line(
      m,
      gold,
      loop.map(([x, y, z]) => [x, y, z + 6.9]),
      1.4,
      28,
      5,
      'gold',
      true,
    )
    plate(
      m,
      blue,
      s * 43,
      14,
      1,
      [
        [s * -19, 0],
        [s * 20, 21],
        [s * 11, -12],
        [s * 6, -15],
        [s * 5, -6],
      ],
      4,
      1,
    )
    line(
      m,
      gold,
      [
        [s * 20, 15, 3],
        [s * 42, 24, 5],
        [s * 62, 34, 5],
      ],
      2,
      8,
      6,
    )
    gem(m, 0x5785ff, s * 46, 20, 8, 5)
    for (let j = 0; j < 4; j++)
      orb(m, white, s * (14 + 8 * j), -15 + 1.7 * j, 11, 2.5, 2.5, 2.5, 'pearl', 0, 7)
    tassel(m, 51 * s, -1, 0, 3.6, 0xbba4ff)
  }
  plate(
    m,
    ivory,
    0,
    0,
    10,
    [
      [0, -25],
      [12, 4],
      [0, 26],
      [-12, 4],
    ],
    5,
    1.3,
  )
  gem(m, 0x5b5af4, 0, 10, 14, 8)
  for (const s of sides) {
    line(
      m,
      gold,
      [
        [0, 14, 14],
        [s * 12, 19, 10],
        [s * 29, 25, 9],
        [s * 42, 31, 6],
        [s * 52, 42, 3],
      ],
      1.4,
      12,
      5,
    )
    for (let i = 0; i < 3; i++)
      orb(m, ivory, s * (20 + i * 8), 23 + i * 3, 10 - i, 2.7, 2.7, 2.7, 'pearl', 0, 7)
  }
}
export const show = {
  53: radio,
  54: lamp,
  55: hourglass,
  56: violin,
  57: drum,
  58: microphone,
  59: sax,
  60: juggle,
  61: magic,
  62: baton,
  63: mask,
}
