import {
  piece,
  set,
  lathe,
  tau,
  sides,
  tint,
  pt,
  lattice,
  orb,
  box,
  disc,
  rim,
  edge,
  plate,
  burst,
  line,
  gem,
  gold,
  honey,
  ivory,
  white,
  ink,
  blue,
  red,
  teal,
  ice,
  steel,
  amber,
} from './cargoClay.mjs'

const mint = 0x11edcb,
  display = 0x163841,
  carbon = 0x343240,
  orange = 0xff6620,
  lemon = 0xffcb28
function kitten(g) {
  orb(g, white, 0, -22, 0, 35, 39, 28, 'pearl', 0, 16)
  edge(set(g, 0, -8, 0), mint, 0, 29, 3, 18).scale.y = 0.74
  disc(g, gold, 0, -10, 29, 8, 4)
  orb(g, mint, 0, -10, 31, 4, 4, 3, 'glass')
  for (let k = -1; k <= 1; k++) box(g, carbon, k * 9, 19, -26, 5, 14, 3, 1)
  for (let k = -1; k <= 1; k++) box(g, steel, 0, 24 + k * 6, -26, 32, 2, 3, 0)
  box(g, ice, 0, -24, 28, 22, 13, 4, 2)
  burst(g, mint, 0, -24, 31, 6, 4)
  const h = set(g, 0, 20, 0, -0.095)
  h.name = 'petHead'
  for (const s of sides) {
    const ear = set(h, 30 * s, 30, 0, -0.24 * s)
    const shape = [
      [-14, -6],
      [-6, 19],
      [-3, 23],
      [2, 25],
      [6, 22],
      [15, -4],
    ]
    plate(ear, white, 0, 0, 0, shape, 13, 3, 'pearl')
    plate(
      ear,
      mint,
      0,
      0,
      10,
      shape.map(([x, y]) => [x * 0.64, y * 0.63]),
      3,
      1,
    )
  }
  box(h, white, 0, 0, 0, 91, 57, 53, 20, 'pearl')
  box(h, carbon, 0, -2, 21, 83, 43, 20, 9)
  box(h, display, 0, -1, 25, 77, 37, 15, 6, 'glass')
  for (const s of sides) {
    const cup = set(h, s * 43, -3, 0, 0, (s * Math.PI) / 2)
    disc(cup, carbon, 0, 0, 1, 16, 9)
    rim(cup, gold, 0, 0, 6, 13, 2.7, 15)
    disc(cup, mint, 0, 0, 6, 10, 3)
    line(
      h,
      mint,
      [
        [s * 13, -4, 34],
        [s * 16, 2, 34],
        [s * 22, 4, 34],
        [s * 27, 2, 34],
        [s * 30, -4, 34],
      ],
      2.25,
      10,
      6,
      'glass',
    )
    line(
      h,
      mint,
      [
        [0, -4, 34],
        [s * 3, -8, 34],
        [s * 6, -8, 34],
        [s * 8, -5, 34],
      ],
      1.15,
      7,
      5,
    )
    const paw = set(g, s * 21, -46, 17, s * 0.28)
    orb(paw, white, 0, 0, 0, 18, 19, 16, 'pearl', 0, 12)
    orb(paw, mint, 0, -4, 15, 8, 7, 3, 'glass')
    for (let j = -1; j <= 1; j++)
      orb(paw, mint, 7 * j, 6 - Math.abs(j), 15 - Math.abs(j), 3, 3.5, 2, 'glass', 0, 8)
    orb(g, white, s * 29, -12, 17, 12, 15, 12, 'pearl', -s * 0.22)
  }
  const tail = [
    [24, -43, -12],
    [42, -47, -22],
    [58, -36, -26],
    [58, -24, -24],
  ]
  line(g, white, tail, 6, 12, 8, 'pearl')
  orb(g, mint, 58, -23, -24, 7)
}

function deck(holder) {
  const g = set(holder, 0, 0, 0, -0.355)
  const outline = []
  for (const s of sides)
    for (let i = 0; i <= 10; i++) {
      const a = (i * Math.PI) / 10
      outline.push([s * (60 + 30 * Math.sin(a)), s * 30 * Math.cos(a)])
    }
  const skin = (c, z, s, d) =>
    plate(
      g,
      c,
      0,
      0,
      z,
      outline.map(([x, y]) => [x * s, y * s]),
      d,
      1,
    )
  skin(amber, 0, 1, 8)
  skin(ivory, 4, 0.99, 2)
  skin(carbon, 6, 0.94, 2)
  skin(ink, -4, 0.98, 2)
  for (const s of sides) {
    box(g, steel, s * 53, 0, -11, 19, 27, 8, 3, 'pearl')
    line(
      g,
      steel,
      [
        [s * 53, -32, -19],
        [s * 53, 32, -19],
      ],
      4,
      3,
      7,
      'pearl',
    )
    for (const side of sides) {
      const wheel = set(g, 53 * s, side * 34, -19, side === 1 ? 0 : Math.PI)
      lathe(
        wheel,
        orange,
        [
          [-9, 0.1],
          [-9, 11],
          [-7, 13],
          [7, 13],
          [9, 11],
          [9, 0.1],
        ],
        'enamel',
        18,
      )
      edge(wheel, honey, 6, 12, 1.4, 16)
      disc(set(wheel, 0, 9, 0, 0, 0, -Math.PI / 2), carbon, 0, 0, 0, 8, 3)
      orb(wheel, steel, 0, 11, 0, 4)
      for (const dx of [-7, 7]) disc(g, steel, s * 53 + dx, side * 6, 8, 1.9, 2, undefined, 9)
    }
  }
  const zig = [
    [-14, 0],
    [4, 18],
    [17, 18],
    [0, 0],
    [17, -18],
    [5, -18],
  ]
  for (const x of [-47, -20, 7]) plate(g, x === 7 ? ice : mint, x, 0, 9, zig, 1, 0.2, 'glass')
  for (const s of sides)
    line(
      g,
      mint,
      [
        [-50, 23 * s, 9],
        [-4, 23 * s, 9],
        [25, 23 * s, 9],
      ],
      1.25,
      4,
      5,
      'glass',
    )
  burst(g, lemon, 61, 0, 10, 16, 4, 0.36)
  for (const x of [32, 39]) box(g, lemon, x, 0, 9, 4, 19, 2, 0, undefined, -0.46)
}

function lightbase(g) {
  const p = set(g, 0, -21, 0)
  lathe(
    p,
    blue,
    [
      [-8, 0.1],
      [-8, 33],
      [-5, 40],
      [0, 44],
      [6, 38],
      [6, 0.1],
    ],
    'enamel',
    26,
  )
  edge(p, mint, 1, 43, 2, 25, 'glass')
  edge(p, ice, 6, 33, 1.3, 25, 'glass')
  edge(p, teal, 18, 46, 1.1, 26, 'glass')
  gem(p, ice, 0, -1, 43, 5)
}
function butterfly(g) {
  lightbase(g)
  const m = set(g, 0, 31, 0)
  m.name = 'projection'
  for (const s of sides) {
    const wing = set(m, 0, 0, 0, 0, 0.36 * s, -0.11)
    wing.name = s > 0 ? 'wingR' : 'wingL'
    const upper = [
      [1, 3],
      [14, 22],
      [30, 36],
      [48, 43],
      [56, 41],
      [56, 30],
      [49, 16],
      [35, 4],
      [16, -1],
    ]
    const lower = [
      [3, 0],
      [21, 4],
      [37, 0],
      [42, -10],
      [38, -21],
      [27, -28],
      [19, -27],
      [11, -19],
      [6, -13],
    ]
    for (const outline of [upper, lower]) {
      const shape = outline.map(([x, y]) => [x * s, y])
      plate(wing, 0x228fff, 0, 0, 0, shape, 3, 0.9, 'glass')
      plate(
        wing,
        teal,
        0,
        0,
        2,
        shape.map(([x, y]) => [x * 0.83, y * 0.83]),
        1,
        0.45,
        'glass',
      )
      plate(
        wing,
        mint,
        0,
        0,
        -2,
        shape.map(([x, y]) => [x * 0.83, y * 0.83]),
        1,
        0.45,
        'glass',
      )
      line(
        wing,
        ice,
        shape.map(([x, y]) => [x, y, 2]),
        1.8,
        24,
        6,
        'glass',
        true,
      )
    }
    for (const z of [-4, 4])
      for (const [x, y] of [
        [48, 35],
        [40, 16],
        [31, -19],
        [22, -24],
      ])
        line(
          wing,
          ice,
          [
            [4 * s, 1, z],
            [x * 0.46 * s, y * 0.69, z],
            [x * s, y, z],
          ],
          1,
          7,
          5,
          'glass',
        )
    for (const [x, y] of [
      [52, 29],
      [47, 19],
      [39, 12],
      [35, -9],
      [29, -16],
    ])
      orb(wing, ice, x * s, y, 4, 2.9, 2.9, 1.9, 'pearl', 0, 7)
    line(
      m,
      ice,
      [
        [0, 15, 0],
        [s * 9, 29, 0],
        [s * 18, 33, 0],
      ],
      1,
      8,
      5,
      'glass',
    )
    orb(m, ice, s * 18, 33, 0, 2.4)
    burst(g, ice, s * 52, s * 6 + 1, 3, 7, 4, 0.24)
  }
  orb(m, ice, 0, -1, 3, 5, 20, 6, 'glass')
  orb(m, ice, 0, 18, 4, 6)
}

function controller(g) {
  box(g, carbon, 0, -4, 0, 114, 73, 45, 12)
  box(g, ink, 0, -5, 22, 106, 59, 12, 6)
  box(g, steel, 0, 1, 26, 95, 43, 9, 4, 'pearl')
  box(g, carbon, 0, 1, 30, 88, 39, 6, 3)
  box(g, amber, 0, 32, -3, 75, 8, 24, 3)
  box(g, lemon, 0, 32, 6, 45, 9, 13, 3)
  box(g, ink, 0, 7, 34, 31, 16, 4, 2)
  box(g, lemon, 0, 7, 37, 24, 10, 2, 1)
  for (let j = -1; j <= 1; j++) box(g, j === 1 ? lemon : teal, j * 9, -10, 35, 5, 5, 3, 1, 'glass')
  for (const s of sides) {
    box(g, lemon, 52 * s, -6, 0, 14, 59, 43, 6)
    box(g, ink, 53 * s, -13, 2, 16, 40, 43, 6, 'leather')
    box(g, orange, 38 * s, 31, 1, 22, 10, 22, 4)
    rim(g, steel, 30 * s, 3, 34, 11, 2.5, 15, 'pearl')
    disc(g, ink, 30 * s, 3, 34, 10, 3)
    const stick = set(g, 30 * s, 3, 36, 0, s * 0.21, 0.22)
    line(
      stick,
      steel,
      [
        [0, 0, 0],
        [0, 0, 11],
      ],
      3,
      2,
      7,
      'pearl',
    )
    orb(stick, carbon, 0, 0, 13, 9, 9, 5)
    disc(stick, s === 1 ? red : mint, 0, 0, 18, 5, 2)
    for (let j = 0; j < 4; j++) box(g, lemon, s * (19 + j * 7), -29, 28, 4, 9, 3, 0, undefined, -0.41)
  }
  box(g, ink, 0, 0, -23, 74, 47, 5, 2)
  box(g, carbon, 0, 0, -25, 67, 41, 5, 2)
  for (let j = -1; j <= 1; j++) box(g, ink, 0, 10 + j * 6, -28, 42, 3, 3, 0)
  for (const s of sides) for (const t of sides) disc(g, steel, 30 * s, 16 * t, -28, 2.3, 2, undefined, 8)
  for (let i = -1; i <= 1; i++) box(g, teal, i * 10, 31, 13, 6, 5, 3, 1)
  const antenna = set(g, 30, 35, 0, -0.12)
  lathe(
    antenna,
    ink,
    [
      [0, 7],
      [13, 7],
      [17, 4],
      [59, 3],
      [61, 0.1],
    ],
    'enamel',
    12,
  )
  edge(antenna, steel, 9, 7, 1.4, 14, 'pearl')
  orb(antenna, gold, 0, 62, 0, 8)
}

function planet(g) {
  const base = set(g, 0, -22, 0)
  lathe(
    base,
    blue,
    [
      [-9, 0.1],
      [-9, 25],
      [-4, 34],
      [5, 34],
      [8, 23],
      [8, 0.1],
    ],
    'enamel',
    22,
  )
  edge(base, gold, 4, 33, 2.7)
  orb(base, gold, 0, 10, 0, 10, 11, 10)
  const p = set(g, 0, 26, 0, 0.225, 0.035, 0.11)
  p.name = 'planet'
  const globe = orb(p, white, 0, 0, 0, 37, 37, 37, 'enamel', 0, 26)
  // Paint the gas giant in bands across the actual spherical surface.
  const colors = [
    0xffde96, 0xffbf56, 0xf78025, 0xffce77, 0xffecb3, 0xf29b3c, 0xf78533, 0xffb060, 0xffda78, 0xffefb3,
    0xf9b056, 0xd86a2d, 0xffb859, 0xffdc8e, 0xffefc9, 0xffbb45, 0xff9231, 0xffce69,
  ]
  tint(globe.geometry, (_x, _y, _z, j) => colors[Math.floor(j / 27)])
  globe.material.vertexColors = true
  for (const [r, w] of [
    [52, 1.9],
    [66, 2.5],
  ])
    edge(p, gold, 0, r, w, 34)
  for (const [a, r, c] of [
    [1.14, 8, 0xe5773e],
    [-1.43, 5, white],
    [0.35, 10, steel],
  ]) {
    const x = 66 * Math.sin(a),
      z = 66 * Math.cos(a)
    orb(p, c, x, 0, z, r, r, r, 'pearl', 0, 12)
    const sat = set(p, x, 0, z, -0.27)
    edge(sat, gold, 0, r + 1, 1, 14)
  }
}

function processor(g) {
  const pcb = set(g, 0, 0, 0, -0.071, -0.094, 0.01)
  box(pcb, 0x1b563a, 0, 0, 0, 91, 101, 12, 4)
  box(pcb, 0x198358, 0, 0, 6, 85, 95, 4, 2)
  for (let j = 0; j < 4; j++) {
    const row = set(pcb, 0, 0, 0, (j * Math.PI) / 2)
    for (let k = -2; k <= 2; k++) {
      const x = k * 7.5,
        dx = k * 5
      line(
        row,
        k % 2 ? 0xccf879 : 0x63ff91,
        [
          [x, 17, 9],
          [x, 24, 9],
          [x + dx * 0.7, 30, 9],
          [x + dx, 36 + (k % 2) * 2, 9],
        ],
        1,
        5,
        5,
        'glass',
      )
      disc(row, gold, x + dx, 36 + (k % 2) * 2, 10, 2.1, 2, undefined, 8)
      box(row, gold, x, 18, 12, 3.4, 7, 4, 0)
    }
  }
  for (const s of sides) for (const t of sides) rim(pcb, gold, 35 * s, 39 * t, 9, 4, 1.4, 10)
  box(pcb, ink, 0, 0, 11, 35, 35, 8, 2)
  box(pcb, mint, 0, 0, 15, 28, 28, 3, 1, 'glass')
  box(pcb, 0x19584c, 0, 0, 17, 24, 24, 3, 1)
  burst(pcb, 0xa3ff85, 0, 0, 20, 9, 4, 0.38)
  for (let j = -4; j <= 4; j++) box(pcb, gold, j * 6.4, -46, 8, 4, 9, 2, 0)
  for (let i = -3; i <= 3; i++) box(pcb, ink, 0, i * 10, -6, 68, 4, 3, 0)
}

function blade(holder) {
  const g = set(holder, -1, 0, 0, 0.49)
  lathe(
    g,
    blue,
    [
      [9, 6],
      [14, 8],
      [58, 8],
      [64, 6],
      [64, 0.1],
    ],
    'leather',
    12,
  )
  for (let i = 0; i < 5; i++) edge(g, gold, 17 + 10 * i, 8, 1.4, 14)
  orb(g, gold, 0, 66, 0, 11, 10, 11)
  gem(g, 0x4595ff, 0, 66, 11, 5)
  const section = [
    [0, 0.12, 0.09],
    [8, 5, 1.6],
    [24, 14, 4],
    [94, 18, 6],
    [111, 15, 7],
  ]
  const rows = section.map(([y, w, d]) =>
    [
      [0, d],
      [w, 0],
      [0, -d],
      [-w, 0],
    ].map(([x, z]) => pt(x, y - 111, z)),
  )
  const geo = lattice(rows)
  tint(geo, (_x, _y, _z, j) => [0xf4ffff, 0x0842d3, 0x6ffaff, 0x12c3fc][j % 4])
  piece(g, geo, white, 'glass')
  for (const s of sides) {
    line(
      g,
      ice,
      [
        [s * 2, -105, 0],
        [s * 14, -87, 0],
        [s * 18, -21, 0],
        [s * 15, -4, 0],
      ],
      1.1,
      11,
      5,
      'glass',
    )
    plate(
      g,
      gold,
      0,
      2,
      0,
      [
        [s * 6, 8],
        [s * 26, 12],
        [s * 43, -1],
        [s * 42, -9],
        [s * 24, 2],
        [s * 6, -1],
      ],
      10,
      1.5,
    )
  }
  for (const s of sides) {
    burst(g, gold, 0, 0, s * 8, 23, 5, 0.56, 0, 6)
    burst(g, teal, 0, 0, s * 12, 15)
    burst(g, ice, 0, 0, s * 14, 10)
  }
}

function cube(g) {
  const cube = set(g, 0, 26, 0, 0, 0.69, 0.41)
  cube.name = 'prism'
  box(cube, 0x1b8fc7, 0, 0, 0, 71, 71, 71, 7, 'glass')
  for (let i = 0; i < 6; i++) {
    const panel = set(
      cube,
      0,
      0,
      0,
      0,
      i < 4 ? (tau * i) / 4 : 0,
      i === 4 ? Math.PI / 2 : i === 5 ? -Math.PI / 2 : 0,
    )
    box(panel, 0x244e90, 0, 0, 35, 53, 53, 3, 1, 'glass')
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]
    for (const [j, [x, y]] of corners.entries()) {
      const [u, v] = corners[(j + 1) % 4]
      line(
        panel,
        mint,
        [
          [x * 25, y * 25, 38],
          [u * 25, v * 25, 38],
        ],
        1.3,
        2,
        5,
        'glass',
      )
      line(
        panel,
        teal,
        [
          [x * 6, y * 6, 38],
          [x * 25, y * 25, 38],
        ],
        1.1,
        2,
        5,
        'glass',
      )
      if (i === 0 || i === 2 || (i >= 4 && x === u))
        line(
          panel,
          ice,
          [
            [x * 35, y * 35, 35],
            [u * 35, v * 35, 35],
          ],
          2.2,
          2,
          6,
          'glass',
        )
    }
    burst(panel, ice, 0, 0, 39, 15, 4, 0.32)
    orb(panel, white, 0, 0, 40, 4)
  }
  for (const x of sides)
    for (const y of sides) for (const z of sides) orb(cube, ice, x * 35, y * 35, z * 35, 4)
}
export const workshop = {
  64: kitten,
  65: deck,
  66: butterfly,
  67: controller,
  68: planet,
  69: processor,
  70: blade,
  71: cube,
}
