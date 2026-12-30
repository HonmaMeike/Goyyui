import {
  at,
  v,
  tau,
  sides,
  box,
  steps,
  oval,
  drum,
  face,
  turn,
  hoop,
  wire,
  star,
  rod,
  smile,
  eye,
  leaf,
  flower,
  gold,
  pale,
  copper,
  wood,
  cork,
  ivory,
  white,
  steel,
  iron,
  black,
  red,
  yellow,
  mint,
  rose,
} from './cargoBTools.mjs'

export function watering(g) {
  const p = at(g, v(-0.036, -0.036, 0))
  turn(
    p,
    steel,
    [
      [-0.117, 0.004],
      [-0.116, 0.145],
      [-0.102, 0.163],
      [0.063, 0.127],
      [0.094, 0.102],
      [0.1, 0.076],
      [0.09, 0.068],
      [0.021, 0.057],
    ],
    'gold',
    24,
  )
  hoop(p, iron, -0.104, 0.156, 0.006)
  hoop(p, gold, 0.09, 0.107, 0.008)
  wire(
    p,
    iron,
    [
      [-0.097, 0.072, 0],
      [-0.093, 0.167, 0],
      [-0.039, 0.213, 0],
      [0.058, 0.213, 0],
      [0.11, 0.154, 0],
      [0.107, 0.074, 0],
    ],
    0.021,
    18,
    'leather',
    7,
  )
  wire(
    p,
    steel,
    [
      [-0.126, 0.059, 0],
      [-0.213, 0.092, 0],
      [-0.232, 0.038, 0],
      [-0.203, -0.032, 0],
      [-0.135, -0.066, 0],
    ],
    0.017,
    12,
    'gold',
    7,
  )
  const spout = v(0.296, 0.135, 0)
  rod(p, steel, v(0.119, -0.049, 0), spout, 0.051, 'gold', 14, 0.021)
  const head = at(p, spout, 0.315, 0.414, -0.822)
  drum(head, steel, 0, 0, 0, 0.063, 0.063, 'gold', 16, 0.021)
  hoop(head, gold, 0.027, 0.061, 0.007)
  for (let i = 0; i < 7; i++) {
    const a = (tau * i) / 7
    oval(head, iron, Math.sin(a) * 0.038, 0.032, Math.cos(a) * 0.038, 0.006, 0.003, 0.006, 'enamel', 7, 4)
  }
  hoop(p, gold, -0.076, 0.157, 0.004)
  hoop(p, iron, 0.038, 0.137, 0.0039)
  const badge = at(p, v(0, -0.012, 0.148), 0, -0.144)
  flower(badge, ivory, 0, 0, 0, 0.064, 8)
  leaf(badge, mint, 0.021, -0.044, 0, 0.021, 0.021, 0.056).rotation.z = -1.032
}

export function herbal(g) {
  const book = at(g, v(0, 0, 0), -0.055, 0.204, -0.111)
  for (const s of sides) {
    const half = at(book, v(0, 0, 0), s * 0.438)
    box(half, ivory, v(s * 0.108, 0, -0.012), 0.216, 0.29, 0.075, 0.017, 'cloth', 2)
    box(half, 0x78402b, v(s * 0.112, 0, 0.025), 0.224, 0.316, 0.028, 0.012, 'leather', 2)
    for (const k of sides) {
      box(half, gold, v(s * 0.111, k * 0.135, 0.042), 0.19, 0.006, 0.005, 0.002, 'gold')
      box(half, gold, v(s * (0.111 + 0.092 * k), 0, 0.042), 0.005, 0.272, 0.005, 0.002, 'gold')
      for (const a of sides) {
        oval(half, gold, s * (0.108 + a * 0.08), k * 0.12, 0.043, 0.0054, 0.0054, 0.004, 'gold', 7, 4)
      }
    }
    for (let j = 0; j < 3; j++)
      box(half, cork, v(s * 0.216, 0.013, 0.009 - j * 0.017), 0.004, 0.253, 0.003, 0.001, 'leather')
  }
  drum(book, 0x59302c, 0, 0, 0.023, 0.028, 0.309, 'leather', 14)
  for (const y of [-0.126, -0.101, 0.096, 0.121]) drum(book, gold, 0, y, 0.024, 0.029, 0.009)
  const motif = at(book, v(0.099, 0.008, 0.004), 0.438)
  wire(
    motif,
    gold,
    [
      [0, -0.091, 0],
      [0, 0.014, 0],
      [0.015, 0.077, 0],
    ],
    0.004,
    8,
  )
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const f = leaf(motif, i === 2 ? mint : gold, 0, -0.061 + i * 0.042, 0.002, -0.798 * s, 0.015, 0.066)
      f.rotation.y = 0.114 * s
    }
  }
  const pen = at(book, v(-0.148, 0.104, 0.019), 0, -0.046, 0.442)
  box(pen, cork, v(0, -0.052, -0.024), 0.042, 0.043, 0.069, 0.009, 'leather')
  drum(pen, gold, 0, 0, 0, 0.012, 0.256)
  drum(pen, 0x78402b, 0, -0.052, 0, 0.019, 0.046, 'leather')
  drum(pen, red, 0, 0.127, 0, 0.012, 0.023, 'enamel')
}

export function mushroom(g) {
  const m = at(g, v(0, 0.013, 0), 0.096, -0.207, -0.221)
  turn(
    m,
    ivory,
    [
      [-0.222, 0.002],
      [-0.217, 0.051],
      [-0.205, 0.081],
      [-0.176, 0.093],
      [-0.11, 0.081],
      [0.027, 0.059],
      [0.057, 0.081],
    ],
    'velvet',
  )
  turn(
    m,
    0xffcf99,
    [
      [0.017, 0.058],
      [0.015, 0.102],
      [0.032, 0.172],
      [0.054, 0.211],
    ],
    'velvet',
    26,
  )
  for (let i = 0; i < 23; i++) {
    const a = (tau * i) / 23
    wire(
      m,
      cork,
      [
        [0.066 * Math.sin(a), 0.016, 0.066 * Math.cos(a)],
        [0.152 * Math.sin(a), 0.019, 0.152 * Math.cos(a)],
        [0.202 * Math.sin(a), 0.046, 0.202 * Math.cos(a)],
      ],
      0.0033,
      4,
      'velvet',
    )
  }
  hoop(m, ivory, 0.04, 0.207, 0.011, 'velvet', 30)
  turn(
    m,
    red,
    [
      [0.055, 0.182],
      [0.041, 0.21],
      [0.047, 0.222],
      [0.081, 0.215],
      [0.128, 0.191],
      [0.167, 0.153],
      [0.193, 0.103],
      [0.21, 0.051],
      [0.214, 0.004],
    ],
    'velvet',
    26,
  )
  for (const [n, y, r, tilt, size] of [
    [10, 0.098, 0.207, -0.554, 0.027],
    [7, 0.157, 0.162, -0.822, 0.034],
    [4, 0.198, 0.088, -1.287, 0.027],
  ]) {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n + y * 9
      const p = at(m, v(r * Math.sin(a), y, r * Math.cos(a)), a, tilt)
      oval(p, white, 0, 0, 0, size, size * 0.889, 0.007, 'velvet', 8, 5)
    }
  }
}

export function nest(g) {
  const b = at(g, v(0, -0.081, 0), 0, 0.122)
  turn(
    b,
    0xb07539,
    [
      [-0.09, 0.006],
      [-0.086, 0.115],
      [-0.043, 0.196],
      [0.031, 0.223],
      [0.045, 0.196],
      [0.006, 0.156],
    ],
    'leather',
  )
  for (let i = 0; i < 8; i++) {
    const circle = hoop(
      b,
      i % 2 === 0 ? cork : wood,
      0.033 - 0.013 * i,
      0.214 - 0.008 * i,
      0.011,
      'leather',
      17,
    )
    circle.rotation.x += 0.123 * Math.cos(i * 3.2)
    circle.rotation.z = 0.089 * Math.sin(i * 6.3)
  }
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    const w = at(b, v(0.203 * Math.sin(a), 0, 0.203 * Math.cos(a)), a, -0.392, 0.611)
    box(w, 0xde9a42, v(0, 0, 0), 0.009, 0.073, 0.011, 0.004)
  }
  for (const s of sides) {
    leaf(b, mint, s * 0.153, 0.022, -0.008, -s * 1.102, 0.03, 0.117)
    leaf(b, 0x80a931, s * 0.167, 0.033, -0.047, -s * 0.59, 0.031, 0.108)
  }
  for (const s of [0, -1, 1]) {
    const chick = at(
      b,
      v(s * 0.111, s === 0 ? 0.15 : 0.109, s === 0 ? -0.031 : 0.061),
      s * 0.324,
      0,
      s * 0.251,
    )
    oval(chick, s === 0 ? white : 0xffdf77, 0, 0, 0, 0.078, 0.085, 0.072, 'velvet', 13, 8)
    oval(chick, ivory, 0, -0.071, 0, 0.067, 0.068, 0.059, 'velvet', 10, 6)
    for (const k of sides) eye(chick, k * 0.029, 0.009, 0.065, 0.0088)
    oval(chick, 0xf48a25, 0, -0.012, 0.071, 0.023, 0.012, 0.019)
    oval(chick, pale, 0.012, 0.074, 0, 0.014, 0.03, 0.011, 'velvet', 8, 5).rotation.z = -0.699
  }
}

export function honey(g) {
  const jar = at(g, v(0, -0.009, 0), -0.067, -0.142, 0.077)
  turn(
    jar,
    0xf49814,
    [
      [-0.191, 0.005],
      [-0.187, 0.115],
      [-0.171, 0.152],
      [-0.135, 0.163],
      [0.083, 0.169],
      [0.13, 0.147],
      [0.146, 0.122],
      [0.188, 0.122],
    ],
    'glass',
  )
  hoop(jar, pale, -0.17, 0.148, 0.009)
  drum(jar, cork, 0, 0.174, 0, 0.166, 0.044, 'leather', 22)
  hoop(jar, copper, 0.173, 0.165, 0.006)
  drum(jar, yellow, 0, 0.201, 0, 0.144, 0.01, 'enamel', 22)
  hoop(jar, 0xffc438, 0.146, 0.154, 0.018, 'glass')
  for (const [a, h] of [
    [-0.774, 0.123],
    [-0.339, 0.049],
    [0.282, 0.087],
    [0.748, 0.053],
    [1.29, 0.107],
    [2.893, 0.095],
  ]) {
    const drip = at(jar, v(0.163 * Math.sin(a), 0.146, 0.163 * Math.cos(a)), a, -0.145)
    oval(drip, yellow, 0, -h * 0.493, 0, 0.019, h * 0.568, 0.015, 'glass', 8, 6)
    oval(drip, pale, 0, -h, 0.009, 0.011, 0.014, 0.008, 'glass', 8, 5)
  }
  const badge = at(jar, v(0, -0.034, 0.166))
  face(badge, ivory, 0, 0, 0, 0.087, 0.008, 'cloth', 6)
  const bee = at(badge, v(0, -0.014, 0.011), 0, 0, -0.251)
  for (const s of sides)
    oval(bee, white, 0.016 * s, 0.031, 0, 0.02, 0.029, 0.012, 'pearl').rotation.z = -s * 0.533
  oval(bee, yellow, 0, 0, 0, 0.05, 0.032, 0.018)
  for (const x of [-0.01, 0.016]) oval(bee, black, x, 0, 0.016, 0.006, 0.027, 0.004)
  eye(bee, -0.031, 0.007, 0.013, 0.0055)
}

export function sprout(g, globe = false) {
  const r = globe ? 0.187 : 0.155
  const globeBody = at(g, v(0, globe ? 0.021 : -0.052, 0))
  oval(globeBody, 0x92de34, 0, 0, 0, r, r, r, 'glass', 22, 12)
  const base = at(globeBody, v(0, -0.832 * r, 0))
  if (globe) {
    turn(
      base,
      0x236952,
      [
        [-0.066, 0.002],
        [-0.063, 0.137],
        [-0.043, 0.131],
        [-0.031, 0.107],
        [0.019, 0.145],
      ],
      'gold',
    )
    hoop(base, gold, -0.056, 0.133, 0.01)
    for (let i = 0; i < 7; i++) {
      const a = (tau * i) / 7
      const l = leaf(base, 0x4fa64a, 0.112 * Math.sin(a), -0.018, 0.112 * Math.cos(a), 0, 0.038, 0.136)
      l.rotation.set(0.675, a, 0.192, 'YXZ')
    }
  } else {
    turn(
      globeBody,
      0xc0e985,
      [
        [0.122, 0.088],
        [0.144, 0.073],
        [0.167, 0.051],
        [0.25, 0.052],
        [0.257, 0.071],
        [0.277, 0.071],
        [0.282, 0.052],
      ],
      'glass',
    )
    drum(globeBody, cork, 0, 0.296, 0, 0.053, 0.058, 'leather', 14, 0.045)
    hoop(globeBody, gold, 0.238, 0.059, 0.009)
    wire(
      globeBody,
      white,
      [
        [-0.039, 0.162, 0.046],
        [-0.04, 0.201, 0.044],
        [-0.036, 0.22, 0.045],
      ],
      0.0036,
      6,
      'glass',
    )
  }
  const symbol = at(globeBody, v(0, -0.018, r + 0.006))
  wire(
    symbol,
    white,
    [
      [0, -0.065, -0.018],
      [0, 0, 0.003],
      [0.003, 0.031, 0],
    ],
    0.0064,
    6,
    'glass',
  )
  for (const s of sides) {
    const sprig = leaf(symbol, 0xfaffbf, 0, 0.003, 0.002, -s * 0.928, 0.027, 0.106)
    sprig.rotation.y = s * 0.261
    const dot = star(globeBody, white, s * 0.097, -0.029, r - 0.032, 0.016, 4, 'glass')
    dot.rotation.y = s * 0.544
  }
  oval(
    globeBody,
    white,
    -r * 0.534,
    r * 0.557,
    r * 0.613,
    r * 0.072,
    r * 0.157,
    r * 0.054,
    'pearl',
  ).rotation.z = -0.612
}

export function cactus(g) {
  const pot = at(g, v(0, -0.181, 0))
  turn(
    pot,
    0xcd6237,
    [
      [0, 0.004],
      [0.004, 0.116],
      [0.019, 0.13],
      [0.147, 0.164],
      [0.158, 0.163],
      [0.163, 0.004],
    ],
    'leather',
  )
  for (const [y, r] of [
    [0.015, 0.129],
    [0.047, 0.137],
    [0.112, 0.155],
    [0.144, 0.163],
  ])
    hoop(pot, y > 0.13 ? wood : ivory, y, r, 0.006)
  const line = steps(24, (t, i) =>
    v(
      (i % 2 ? 0.144 : 0.155) * Math.sin(tau * t),
      i % 2 ? 0.05 : 0.107,
      (i % 2 ? 0.144 : 0.155) * Math.cos(tau * t),
    ),
  )
  wire(pot, ivory, line, 0.006, 30, 'cloth')
  hoop(pot, wood, 0.162, 0.165, 0.015)
  drum(pot, 0x572e20, 0, 0.161, 0, 0.154, 0.01, 'leather')
  oval(g, 0x9acc41, 0, 0.066, 0, 0.121, 0.134, 0.106, 'velvet', 18, 10)
  for (const s of sides) {
    const lobe = oval(g, mint, s * 0.134, 0.078, -0.018, 0.051, 0.082, 0.053, 'velvet')
    lobe.rotation.z = -s * 0.437
    eye(g, 0.049 * s, 0.065, 0.098, 0.013)
    oval(g, rose, 0.069 * s, 0.041, 0.086, 0.019, 0.009, 0.004, 'velvet', 8, 5)
    for (const y of [0.135, 0.159, 0.183])
      oval(g, 0xe8fb8e, s * (0.076 - (y - 0.133) * 0.52), y, 0.053, 0.004, 0.008, 0.003, 'velvet', 7, 5)
    const p = flower(g, 0xff547d, s * 0.14, 0.144, 0.01, 0.04)
    p.rotation.y = s * 0.39
  }
  smile(g, 0, 0.053, 0.106, 0.019)
  flower(g, rose, -0.036, 0.187, 0.037, 0.052, 6)
}
