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
  disc,
  rim,
  edge,
  plate,
  burst,
  line,
  tube,
  gem,
  tassel,
  flower,
  gold,
  honey,
  ivory,
  white,
  ink,
  blue,
  red,
  rose,
  teal,
  walnut,
  amber,
} from './cargoClay.mjs'

const lacquer = 0xca202d,
  peach = 0xffafa8,
  jade = 0x52c797,
  cobalt = 0x2441a3,
  wheat = 0xfdbb6c
function dumplings(holder) {
  const g = set(holder, 0, -6, 0, 0, 0, 0.13)
  lathe(
    g,
    amber,
    [
      [-36, 0.1],
      [-36, 44],
      [-34, 49],
      [-8, 50],
      [17, 53],
      [16, 47],
      [11, 46],
      [2, 45],
      [2, 0.1],
    ],
    'enamel',
    30,
  )
  for (const y of [-33, -12, 11]) {
    const hoop = set(g, 0, y, 0)
    const r = 51 + y * 0.06
    lathe(
      hoop,
      wheat,
      [
        [-4, r - 2],
        [-3, r + 2],
        [3, r + 2],
        [4, r - 2],
      ],
      'cloth',
      30,
    )
    edge(hoop, walnut, 3, r + 1, 1, 28)
  }
  for (let i = 0; i < 15; i++) {
    const p = set(g, 0, 0, 0, 0, (i * tau) / 15)
    for (const y of [-22, 0])
      line(
        p,
        0xc46c33,
        [
          [0, y - 6, 50 + y * 0.06],
          [0, y + 6, 51 + y * 0.06],
        ],
        0.95,
        2,
        5,
      )
    if (i % 3 === 0)
      for (const y of [-33, -12, 11]) orb(p, honey, 0, y, 53 + y * 0.06, 1.8, 1.8, 1.8, 'gold', 0, 7)
  }
  for (const [x, y, z, w] of [
    [-22, 22, -9, 24],
    [19, 23, -9, 23],
    [-10, 23, 23, 23],
    [27, 18, 23, 16],
  ]) {
    const bun = set(g, x, y, z, -x * 0.009, x * 0.007)
    const fruit = w === 16
    orb(bun, fruit ? peach : ivory, 0, 0, 0, w, w * 0.88, w, 'velvet', 0, 14)
    if (fruit) {
      for (const s of sides) orb(bun, 0x699644, s * 10, -9, 12, 5, 11, 4, 'enamel', -s * 0.8)
      line(
        bun,
        rose,
        [
          [1, 13, 6],
          [6, 6, 13],
          [5, 1, 15],
        ],
        1.2,
        6,
        5,
      )
    } else {
      for (const s of sides) {
        orb(bun, ink, s * 6, 3, w - 1, 2, 2.9, 1.8)
        orb(bun, peach, s * 11, -1, w - 2, 3.8, 2, 1.4)
      }
      line(
        bun,
        walnut,
        [
          [-3, 0, w],
          [0, -2, w],
          [3, 0, w],
        ],
        0.9,
        6,
        5,
      )
      for (let j = 0; j < 5; j++) {
        const a = (j * tau) / 5
        orb(
          bun,
          0xf5c185,
          4 * Math.sin(a),
          w * 0.87,
          4 * Math.cos(a),
          1.6,
          1.6,
          3,
          'pearl',
          0,
          7,
        ).rotation.y = a
      }
    }
  }
}

function flute(holder) {
  const g = set(holder, 0, 0, 0, 0.208)
  const body = set(g, 0, 0, 0, -Math.PI / 2)
  lathe(
    body,
    wheat,
    [
      [-91, 0.1],
      [-91, 7],
      [-87, 9],
      [82, 8],
      [94, 7],
      [94, 0.1],
    ],
    'enamel',
    18,
  )
  for (const y of [-90, -75, -61, -24, 20, 67, 82, 91]) {
    const n = set(body, 0, y, 0)
    lathe(
      n,
      y === 82 || y === -75 ? 0x23584d : gold,
      [
        [-3, 8],
        [-2, 10],
        [2, 10],
        [3, 8],
      ],
      'gold',
      16,
    )
    if (y === 82 || y === -75) edge(n, jade, 0, 10, 1.6, 14)
  }
  for (const x of [-51, -36, -13, 0, 12, 34, 51, 73]) {
    disc(g, walnut, x, 0, 8, 3.5, 2, undefined, 12)
    disc(g, ink, x, 0, 9, 2.5, 2, undefined, 10)
  }
  const drop = set(g, 81, -7, 0, -0.208)
  line(
    drop,
    gold,
    [
      [0, 0, 0],
      [0, -18, 0],
    ],
    1.55,
    3,
  )
  orb(drop, gold, 0, -9, 0, 4)
  rim(drop, jade, 0, -30, 0, 12, 4.7, 19, 'glass')
  rim(drop, gold, 0, -30, 0, 7, 1, 17)
  line(
    drop,
    honey,
    [
      [0, -44, 0],
      [0, -54, 0],
    ],
    1.6,
    3,
  )
  tassel(drop, 0, -53, 0, 8, gold)
}

function lantern(g) {
  // A bent carrying rod, its hanging string and the eyelet align in profile.
  line(
    g,
    walnut,
    [
      [-54, -29, 0],
      [-42, 14, 0],
      [-24, 53, 0],
      [-8, 66, 0],
      [19, 69, 0],
    ],
    3.8,
    18,
    8,
  )
  line(
    g,
    gold,
    [
      [-51, -27, 3],
      [-39, 14, 3],
      [-21, 53, 3],
      [-8, 64, 3],
      [18, 68, 3],
    ],
    1.1,
    18,
    5,
  )
  orb(g, gold, 19, 69, 0, 6)
  line(
    g,
    red,
    [
      [19, 67, 0],
      [19, 29, 0],
    ],
    1.7,
    3,
  )
  const fish = set(g, 18, -7, 0)
  rim(fish, gold, 0, 37, 0, 6, 2, 12)
  const belly = orb(fish, white, 0, 0, 0, 41, 31, 28, 'glass', 0, 24)
  tint(belly.geometry, (_x, y) => (y > 70 ? 0xff2623 : y > -40 ? 0xff5c1c : y > -140 ? 0xffac2c : 0xffe76c))
  belly.material.vertexColors = true
  for (const s of sides) {
    const side = set(fish, 0, 0, 0, 0, s > 0 ? 0 : Math.PI)
    const x = s * 19
    orb(side, gold, x, 9, 23, 12, 12, 5)
    orb(side, ink, x, 9, 26, 9.4, 9.4, 4, 'glass')
    orb(side, white, x - 3, 13, 30, 3.1)
    for (let row = -1; row <= 1; row++)
      for (let col = 0; col < 2; col++) {
        const a = -23 + col * 13 + Math.abs(row) * 4,
          y = row * 11
        const z = (q, r) => 28 * Math.sqrt(Math.max(0, 1 - (q * q) / (41 * 41) - (r * r) / (31 * 31))) + 0.45
        const path = [
          [-3, -6],
          [2, -4],
          [5, 0],
          [2, 4],
          [-3, 6],
        ].map(([q, r]) => [(a + q) * s, y + r, z(a + q, y + r)])
        line(side, gold, path, 1.16, 6, 5)
      }
    const fin = set(side, -2 * s, -5, 23, 0, s * 0.32)
    plate(
      fin,
      0xff7421,
      0,
      0,
      0,
      [
        [2 * s, 3],
        [-15 * s, 0],
        [-27 * s, -13],
        [-33 * s, -27],
        [-15 * s, -20],
        [-3 * s, -9],
      ],
      4,
      1,
    )
    line(
      fin,
      gold,
      [
        [0, 0, 3],
        [-14 * s, -6, 3],
        [-30 * s, -24, 3],
      ],
      1.4,
      8,
      5,
    )
  }
  for (const s of sides) {
    const tail = set(fish, -32, 0, -8, 0.31 * s, 0.262)
    const path = [
      [0, 1],
      [-14, 14 * s],
      [-33, 25 * s],
      [-51, 26 * s],
      [-36, 8 * s],
      [-30, 0],
      [-14, -4 * s],
    ]
    plate(tail, 0xff4a24, 0, 0, 0, path, 6, 1)
    for (const z of [-4, 4])
      line(
        tail,
        gold,
        [
          [0, 2 * s, z],
          [-23, 12 * s, z],
          [-42, 20 * s, z],
        ],
        1.3,
        9,
        5,
      )
  }
  plate(
    fish,
    red,
    0,
    0,
    0,
    [
      [-31, 14],
      [-33, 33],
      [-14, 33],
      [4, 25],
      [17, 18],
    ],
    6,
    1,
  )
  rim(set(fish, 40, -1, 0, 0, Math.PI / 2), red, 0, 0, 0, 6, 3.3, 12)
  for (const y of [-30, 30]) edge(set(fish, 0, y, 0), gold, 0, 12, 2.7, 15)
  line(
    fish,
    gold,
    [
      [0, -27, 0],
      [0, -46, 0],
    ],
    1.65,
    4,
    6,
  )
  for (const s of sides) rim(fish, red, s * 8, -43, 0, 7, 2.2, 12)
  gem(fish, gold, 0, -42, 0, 5)
  tassel(fish, 0, -50, 0, 9, red)
}

function porcelain(g) {
  lathe(
    g,
    white,
    [
      [-37, 0.2],
      [-37, 27],
      [-34, 31],
      [-29, 32],
      [-20, 41],
      [-5, 46],
      [11, 42],
      [22, 31],
      [23, 0.2],
    ],
    'pearl',
    30,
  )
  for (const y of [-34, 20]) edge(g, cobalt, y, y < 0 ? 31 : 34, 2.4, 25)
  edge(g, gold, -29, 32, 1, 22)
  lathe(
    g,
    cobalt,
    [
      [18, 27],
      [25, 27],
    ],
    'pearl',
    22,
  )
  const lid = set(g, 0, 24, 0)
  lathe(
    lid,
    white,
    [
      [-3, 0.2],
      [-3, 34],
      [0, 36],
      [4, 33],
      [10, 19],
      [11, 6],
      [12, 0.2],
    ],
    'pearl',
    24,
  )
  edge(lid, cobalt, 1, 35, 2.3)
  edge(lid, gold, 10, 17, 1.5)
  orb(lid, cobalt, 0, 17, 0, 8, 7, 8, 'glass')
  orb(lid, gold, 0, 22, 0, 4)
  line(
    g,
    cobalt,
    [
      [37, 10, 0],
      [53, 24, 0],
      [67, 19, 0],
      [68, 2, 0],
      [54, -12, 0],
      [41, -15, 0],
    ],
    5,
    21,
    10,
    'pearl',
  )
  line(
    g,
    white,
    [
      [38, 10, 2],
      [55, 24, 2],
      [67, 19, 2],
      [68, 2, 2],
      [54, -12, 2],
      [41, -15, 2],
    ],
    3.4,
    21,
    8,
    'pearl',
  )
  tube(
    g,
    white,
    [
      [-30, -9, 0, 16],
      [-49, -3, 0, 12],
      [-56, 6, 0, 9],
      [-61, 20, 0, 7],
      [-72, 28, 0, 8],
    ],
    20,
    13,
    'pearl',
  )
  const lip = set(g, -72, 28, 0, 0.95)
  edge(lip, cobalt, 0, 8, 1.6, 14)
  disc(set(lip, 0, 0, 0, 0, 0, -Math.PI / 2), blue, 0, 0, 0, 7, 1)
  for (const s of sides) {
    const face = set(g, 0, 0, 0, 0, s < 0 ? Math.PI : 0)
    flower(face, cobalt, 0, -4, 44, 12, gold)
    for (const dir of sides) {
      line(
        face,
        cobalt,
        [
          [0, -18, 38],
          [15 * dir, -14, 40],
          [25 * dir, -6, 38],
          [25 * dir, 10, 33],
          [19 * dir, 14, 33],
        ],
        1.6,
        13,
        6,
      )
      for (let j = 0; j < 3; j++) {
        const leaf = orb(
          face,
          j === 1 ? 0x5079e1 : cobalt,
          (j === 1 ? 18 : 29) * dir,
          -10 + j * 8,
          j === 1 ? 41 : 34,
          3,
          6,
          1.4,
          'pearl',
          dir * (j === 1 ? 0.51 : -0.79),
          8,
        )
        leaf.rotation.y = dir * 0.52
      }
    }
    for (let j = -2; j <= 2; j++) orb(face, cobalt, 10 * j, 29, 29 - Math.abs(j) * 4, 2, 2, 2, 'pearl', 0, 7)
  }
}

function crackers(g) {
  for (const j of [0, -2, 2, -1, 1]) {
    const x = j * 14
    const tube = set(g, x, -11, j === 0 ? -22 : Math.abs(j) === 1 ? 12 : -6, -j * 0.228)
    const c = j % 2 === 0 ? blue : lacquer,
      h = 76 - Math.abs(j) * 11
    lathe(
      tube,
      c,
      [
        [-32, 0.2],
        [-32, 13],
        [h - 1, 13],
        [h, 12],
        [h, 0.2],
      ],
      'enamel',
      16,
    )
    for (const y of [-30, h - 4]) edge(tube, gold, y, 13, 2.1, 15)
    for (const a of [0, Math.PI]) {
      const turn = set(tube, 0, 0, 0, 0, a)
      burst(turn, gold, 0, h - 23, 13, 10, 6, 0.34)
      orb(turn, white, 0, h - 23, 15, 3)
    }
    line(
      tube,
      honey,
      [
        [0, h, 0],
        [1, h + 7, 0],
        [7, h + 11, 0],
      ],
      1.5,
      6,
      5,
    )
  }
  for (let i = 0; i < 3; i++) {
    const wrap = edge(g, lacquer, -6 - i * 6, 45, 3.6, 27, 'velvet')
    wrap.scale.y = 0.74
  }
  for (const s of sides) {
    line(
      g,
      red,
      [
        [0, -12, 35],
        [s * 18, 3, 35],
        [s * 34, 0, 31],
        [s * 28, -12, 35],
        [s * 11, -15, 39],
        [s * 24, -28, 35],
        [s * 15, -32, 34],
        [0, -13, 38],
      ],
      4,
      24,
      7,
      'velvet',
    )
    line(
      g,
      gold,
      [
        [0, -14, 39],
        [s * 18, 4, 39],
        [s * 32, 1, 35],
        [s * 27, -10, 39],
        [s * 12, -15, 43],
      ],
      1.1,
      13,
      5,
    )
    line(
      g,
      lacquer,
      [
        [0, -11, 36],
        [s * 12, -38, 33],
        [s * 19, -51, 20],
      ],
      3.1,
      10,
      6,
    )
    tassel(g, s * 19, -51, 20, 6, gold)
  }
  gem(g, red, 0, -12, 42, 10)
}

function fan(g) {
  const fold = set(g, 0, -42, 0, -0.057)
  const ribs = 29
  const path = (i, r, z = 0) => {
    const a = (i / (ribs - 1) - 0.5) * 2.48
    return [r * Math.sin(a), r * Math.cos(a), z + (i % 2 === 0 ? 1 : -1) * 0.046 * r]
  }
  const geo = lattice(
    [25, 42, 66, 79, 84].map((r) => Array.from({ length: ribs }, (_, i) => pt(...path(i, r)))),
    false,
    false,
  )
  tint(geo, (_x, _y, _z, j) => ((j % ribs) % 2 === 0 ? 0x393253 : 0x17162d))
  piece(fold, geo, white, 'velvet')
  for (let j = 0; j < ribs; j += 2) {
    const p = path(j, 84, 1)
    line(fold, gold, [[0, -4, 0], path(j, 29, 1)], j === 0 || j === 28 ? 2.3 : 1.3, 3, 5)
    if (j === 0 || j === 28) line(fold, gold, [path(j, 23, 1), p], 2, 4, 6)
    else line(fold, 0x907243, [path(j, 27, 0.2), p], 0.7, 3, 5)
  }
  for (const r of [26, 82]) {
    const pts = Array.from({ length: ribs }, (_, j) => path(j, r, 0))
    line(fold, gold, pts, 1.7, 36, 6)
  }
  for (const z of [-5, 5]) {
    line(
      fold,
      gold,
      [
        [-61, 34, z],
        [-31, 45, z],
        [-12, 55, z],
        [13, 57, z],
        [31, 70, z],
      ],
      1.35,
      18,
      6,
    )
    line(
      fold,
      gold,
      [
        [-12, 56, z],
        [-27, 61, z],
        [-35, 68, z],
      ],
      1.1,
      9,
      6,
    )
    for (const [x, y, r] of [
      [-34, 45, 9],
      [-9, 55, 11],
      [20, 62, 8],
    ])
      flower(fold, white, x, y, z, r)
    for (const [x, y, r] of [
      [-36, 60, 0.85],
      [-23, 47, -1],
      [-4, 65, 0.5],
      [10, 63, 0.3],
      [32, 55, -1],
      [41, 51, 0.17],
    ])
      orb(fold, gold, x, y, z, 2, 5, 1.2, 'gold', r, 7)
    for (let j = 0; j < 5; j++) orb(fold, gold, 37 + 5 * j, 46 - j * 4, z, 1.7)
  }
  orb(fold, gold, 0, 0, 0, 7, 7, 6)
  gem(fold, teal, 0, 0, 6, 4)
}

function phoenix(g) {
  const bird = set(g, 0, -7, 0)
  for (const s of sides) {
    const wing = set(bird, 13 * s, 0, -6, 0, s * 0.19)
    const crown = [
      [0, 2],
      [9 * s, 24],
      [26 * s, 39],
      [57 * s, 57],
      [50 * s, 34],
      [42 * s, 18],
      [48 * s, 8],
      [32 * s, -8],
      [5 * s, -16],
    ]
    plate(wing, honey, 0, 0, -1, crown, 5, 1)
    for (let j = 0; j < 6; j++) {
      const y = 54 - j * 13,
        x = 55 - Math.max(0, j - 2) * 7,
        a = 32 - j * 5
      const quill = set(wing, 0, 0, 5 + (5 - j) * 0.8)
      tube(
        quill,
        gold,
        [
          [s * 2, j * 2, 0, 4],
          [s * 16, a * 0.4, 2, 9],
          [s * (x * 0.72), y * 0.71, 1, 6.7],
          [s * x, y, 0, 0.18],
        ],
        12,
        8,
      )
      line(
        quill,
        ivory,
        [
          [s * 16, a * 0.42, 11],
          [s * (x * 0.68), y * 0.66, 8],
          [s * (x * 0.9), y * 0.88, 4],
        ],
        0.73,
        6,
        5,
        'pearl',
      )
    }
    for (let j = 0; j < 5; j++) {
      const y = 52 - j * 12,
        x = 53 - Math.max(0, j - 2) * 6
      tube(
        wing,
        gold,
        [
          [s * 4, 3, -3, 4],
          [s * 17, 8, -6, 7],
          [s * x * 0.74, y * 0.62, -5, 5],
          [s * x, y, -2, 0.15],
        ],
        10,
        7,
      )
    }
    for (let j = 0; j < 5; j++)
      orb(
        wing,
        j % 2 ? gold : honey,
        s * (10 + 9 * Math.sin(0.65 * j)),
        16 - 6 * j,
        17,
        5,
        10,
        4,
        'gold',
        -s * (1 + 0.22 * j),
        8,
      )
    gem(wing, red, s * 10, 3, 22, 4)
    for (let j = 0; j < 3; j++) {
      const a = s * (14 + j * 11)
      tube(
        bird,
        j === 1 ? honey : gold,
        [
          [s * 9, -8, -9, 6],
          [a * 0.53, -32, -8, 7],
          [a, -47, -7, 5],
          [a * 1.1, -62 + 10 * j, -5, 0.1],
        ],
        12,
        8,
      )
    }
  }
  orb(bird, gold, 0, -8, 9, 20, 23, 17, 'gold', 0.37, 15)
  tube(
    bird,
    gold,
    [
      [7, -3, 10, 15],
      [2, 12, 15, 12],
      [-6, 25, 16, 8],
      [-5, 37, 14, 9],
      [4, 43, 14, 9],
    ],
    17,
    11,
  )
  orb(bird, gold, 6, 43, 14, 14, 11, 10)
  for (const s of sides) {
    orb(bird, ink, 11, 45, 14 + s * 9, 3.2, 3.2, 2, 'glass')
    orb(bird, white, 10, 46, 14 + s * 11, 1)
  }
  plate(
    bird,
    honey,
    0,
    0,
    14,
    [
      [15, 45],
      [24, 45],
      [32, 40],
      [28, 36],
      [24, 39],
      [16, 38],
    ],
    4,
    0.7,
  )
  for (let j = 0; j < 3; j++)
    tube(
      bird,
      gold,
      [
        [-2, 44, 12, 3],
        [-12, 49, 13, 4],
        [-19 + j * 4, 53 + j * 3, 13, 3],
        [-27 + j * 11, 59 + j * 5, 11, 0.1],
      ],
      10,
      7,
    )
  gem(bird, red, 0, -7, 25, 6)
}

export const festival = {
  72: dumplings,
  73: flute,
  74: lantern,
  75: porcelain,
  76: crackers,
  78: fan,
  79: phoenix,
}
