import {
  at,
  v,
  tau,
  sides,
  box,
  ring,
  steps,
  oval,
  drum,
  face,
  hoop,
  wire,
  star,
  rod,
  smile,
  eye,
  leaf,
  cloth,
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
  navy,
  yellow,
} from './cargoBTools.mjs'

export function bird(g, type) {
  const phoenix = type === 30,
    raven = type === 47
  const [down, quill, crest, bill, iris] = phoenix
    ? [0xff9224, red, yellow, 0xffce40, 0xf34525]
    : raven
      ? [0x322c65, 0x55478c, 0x8779bd, iron, 0x93affc]
      : [white, 0xb9b8d6, 0xf4d272, gold, 0x86754a]
  const b = at(g, v(0, 0.011, 0), -0.46, -0.132)
  oval(b, down, 0, -0.029, 0, 0.101, 0.115, 0.092, 'velvet', 14, 8)
  oval(b, phoenix ? pale : raven ? 0x4f4280 : ivory, 0, -0.055, 0.037, 0.078, 0.08, 0.061, 'velvet')
  for (const s of sides) {
    rod(b, bill, v(0.046 * s, -0.089, 0), v(0.046 * s, -0.147, 0.011), 0.011)
    oval(b, bill, 0.046 * s, -0.142, 0.025, 0.024, 0.015, 0.039)
  }
  const head = at(b, v(0, 0.081, 0.037), raven ? -0.544 : phoenix ? -0.254 : -0.348, 0, raven ? 0.159 : 0.022)
  oval(head, down, 0, 0, 0, 0.112, 0.104, 0.104, 'velvet', 16, 9)
  for (const s of sides) {
    const e = at(head, v(0.065 * s, 0.004, 0.082), s * 0.575)
    oval(e, iris, 0, 0, 0, 0.024, 0.027, 0.009, 'glass')
    eye(e, 0, 0.002, 0.007, 0.018)
  }
  if (raven) {
    rod(head, bill, v(0, -0.017, 0.077), v(0, -0.026, 0.193), 0.033, 'gold', 12, 0.004)
    wire(
      head,
      black,
      [
        [0, -0.028, 0.09],
        [0, -0.031, 0.144],
        [0, -0.026, 0.19],
      ],
      0.0037,
      6,
    )
  } else {
    rod(head, bill, v(0, -0.024, 0.08), v(0, -0.019, 0.157), 0.032, 'gold', 12, 0.015)
    rod(head, bill, v(0, -0.019, 0.157), v(0, -0.054, 0.169), 0.015, 'gold', 12, 0.001)
  }
  if (!phoenix && !raven) {
    for (const s of sides) {
      const brow = at(head, v(0.068 * s, 0.029, 0.073), s * 0.555, -0.027, 0.296 * s)
      oval(brow, white, 0, 0, 0, 0.04, 0.012, 0.016, 'velvet')
      const plume = at(head, v(0.078 * s, -0.028, 0.021), s * 0.696, 0, 0.675 * s)
      for (let i = 0; i < 3; i++)
        oval(plume, white, i * 0.013 * s, -0.013, -0.02 * i, 0.017, 0.04, 0.025, 'velvet', 9, 5)
    }
  }
  oval(head, bill, 0, -0.041, 0.117, 0.022, 0.014, 0.031)
  for (let i = -1; (phoenix || raven) && i < 2; i++) {
    const t = oval(
      head,
      i === 0 ? crest : quill,
      0.018 * i,
      0.094,
      -0.021,
      0.017,
      0.067 - 0.009 * Math.abs(i),
      0.023,
      'velvet',
      8,
      5,
    )
    t.rotation.set(-0.732, 0, -i * 0.182)
  }
  const wing = at(b, v(0.072, 0, 0.02), -0.083, 0, phoenix ? -0.486 : raven ? -1.406 : -1.017)
  for (let i = 0; i < 6; i++) {
    const k = at(wing, v(0.047 - 0.013 * i, 0, -0.048 + 0.011 * i), -0.186, 0.088, -0.074 - i * 0.183)
    const len = (phoenix ? 0.214 : raven ? 0.165 : 0.148) - 0.008 * i
    oval(k, quill, 0, len * 0.552, 0, 0.026, len * 0.64, 0.019, 'velvet', 9, 5)
    oval(k, i % 2 ? down : crest, 0, len * 0.445, 0.014, 0.023, len * 0.48, 0.014, 'velvet', 8, 5)
  }
  oval(wing, down, 0, 0.049, 0.035, 0.076, 0.088, 0.027, 'velvet')
  star(wing, gold, 0.023, 0.055, 0.061, 0.032, 4)
  if (phoenix) {
    for (const s of sides) {
      const f = at(head, v(0.052 * s, 0.062, -0.044), 0, -0.431, -s * 0.485)
      oval(f, red, 0, 0.043, 0, 0.025, 0.096, 0.021, 'velvet', 10, 6)
      oval(f, yellow, 0, 0.06, 0.016, 0.014, 0.066, 0.011, 'enamel', 10, 6)
    }
  }
  for (let i = -1; i <= 1; i++) {
    const p = at(b, v(0.047, -0.059, -0.046), 0.15, -0.512, 0.99 + 0.162 * i)
    const l = phoenix ? 0.224 : 0.131
    oval(p, i === 0 ? crest : quill, 0, -l * 0.538, 0, 0.026, l * 0.59, 0.02, 'velvet')
    if (phoenix) oval(p, yellow, 0, -l * 0.824, 0.018, 0.013, 0.056, 0.009, 'enamel', 8, 5)
  }
  ring(b, gold, v(0, 0.021, 0), 0.095, 0.008, 'gold', 18).rotation.x = 1.681
  ring(b, phoenix ? red : raven ? navy : ivory, v(0, 0.014, 0), 0.091, 0.016, 'velvet', 20).rotation.x = 1.591
  star(b, gold, 0, 0.009, 0.104, 0.024, 4)
}

export function fan(g) {
  const fan = at(g, v(0, -0.159, 0), 0, -0.162, -0.323)
  const a = (t) => -1.193 + 2.386 * t
  const fold = (i, r, d = 0) =>
    v(Math.sin(a(i / 24)) * r, Math.cos(a(i / 24)) * r, d + ((i % 2 ? 0.011 : -0.011) * r) / 0.332)
  for (let i = 0; i < 24; i++) {
    cloth(fan, i % 2 ? 0xf5e9ef : white, 1, 4, (u, t, j) => fold(i + j, 0.102 + 0.246 * t), {}, 'velvet')
    cloth(fan, 0x824887, 1, 1, (u, t, j) => fold(i + j, 0.32 + 0.027 * t, 0.001))
    cloth(fan, gold, 1, 1, (u, t, j) => fold(i + j, 0.313 + 0.007 * t, 0.002), {}, 'gold')
    if (i % 2 === 0) rod(fan, wood, v(0, 0, 0), fold(i, 0.174, 0.003), 0.0047, 'leather', 7)
  }
  for (const i of [0, 24]) rod(fan, gold, v(0, 0, 0), fold(i, 0.349, 0.005), 0.0085, 'gold', 8, 0.005)
  wire(
    fan,
    copper,
    steps(24, (_, i) => fold(i, 0.11, 0.003)),
    0.0044,
    28,
  )
  face(fan, gold, 0, 0, 0.004, 0.022, 0.031)
  const branch = steps(12, (t) => v(-0.135 + 0.248 * t, 0.219 + 0.044 * Math.sin(2.3 * t), 0.018))
  wire(fan, 0x75536c, branch, 0.0047, 14, 'velvet')
  for (let i = 1; i < 12; i += 3) {
    const p = branch[i]
    for (let j = 0; j < 5; j++) {
      oval(
        fan,
        j % 2 === 1 ? 0xb978da : 0x8752af,
        p.x + 0.009 * Math.sin(j * 3.6),
        p.y - 0.017 * j,
        0.022,
        0.021 - j * 0.002,
        0.014,
        0.008,
        'velvet',
        7,
        4,
      )
    }
    leaf(fan, 0x6da866, p.x, p.y, 0.019, -0.725, 0.011, 0.044)
  }
}

export function balloon(g) {
  const b = at(g, v(0, 0.065, 0), 0, 0, -0.184)
  const palette = [0xf7554a, yellow, 0x429ce8, yellow]
  const profile = [
    [-0.164, 0.051],
    [-0.124, 0.086],
    [-0.081, 0.13],
    [-0.021, 0.157],
    [0.018, 0.161],
    [0.062, 0.156],
    [0.117, 0.128],
    [0.154, 0.081],
    [0.17, 0.028],
  ]
  const panel = (i, u, j, d = 0) => {
    const a = (tau * (i + u)) / 10,
      [y, r] = profile[j],
      w = r + d + 0.008 * Math.sin(u * Math.PI)
    return v(w * Math.cos(a), y, w * Math.sin(a))
  }
  for (let i = 0; i < 10; i++) {
    cloth(b, palette[i % 4], 4, 8, (u, t, k, j) => panel(i, u, j), { flip: true })
    wire(
      b,
      gold,
      profile.map((_, j) => panel(i, 0, j, 0.001)),
      0.0045,
      11,
    )
  }
  for (const [y, r] of [
    [-0.163, 0.052],
    [-0.019, 0.165],
    [0.17, 0.028],
  ])
    hoop(b, gold, y, r, 0.0056)
  oval(b, gold, 0, 0.169, 0, 0.033, 0.012, 0.033, 'gold')
  drum(b, copper, 0, -0.165, 0, 0.052, 0.027)
  for (const s of sides) {
    for (const k of sides)
      rod(b, wood, v(0.031 * s, -0.158, k * 0.031), v(0.049 * s, -0.249, k * 0.041), 0.0044)
  }
  box(b, wood, v(0, -0.255, 0), 0.116, 0.065, 0.098, 0.016, 'leather', 2)
  box(b, cork, v(0, -0.231, 0), 0.127, 0.014, 0.11, 0.006, 'leather')
  for (let j = 0; j < 2; j++) box(b, gold, v(0, -0.25 - 0.019 * j, 0), 0.119, 0.004, 0.1, 0.002)
  star(b, white, 0, -0.021, 0.174, 0.049)
}

export function paperPlane(g) {
  const p = at(g, v(0, 0.012, 0), -0.188, -0.165, 0.241)
  const a = v(0.249, 0.057, 0)
  // Four folds sharing the same nose. Bevels on the central crease help
  // preserve the thin paper silhouette at a grazing angle.
  const sheet = (b, c, tint) => {
    cloth(p, tint, 2, 3, (u, t) => a.clone().lerp(b.clone().lerp(c, u), 0.001 + 0.999 * t), {}, 'cloth')
    wire(p, tint, [a, b, c, a], 0.0047, 5, 'cloth')
  }
  const left = v(-0.177, 0.079, -0.174),
    spine = v(-0.144, 0.019, 0),
    bottom = v(-0.082, -0.097, 0.006),
    right = v(-0.204, 0.083, 0.164)
  sheet(left, spine, white)
  sheet(spine, bottom, steel)
  sheet(bottom, v(-0.132, 0.027, 0.023), ivory)
  sheet(v(-0.132, 0.027, 0.023), right, white)
  rod(p, gold, right, a, 0.0046, 'gold', 7)
  const dart = at(p, v(-0.116, 0.073, 0.102), 0, -1.278, 0)
  star(dart, 0x4d70cb, 0, 0, 0.003, 0.034)
}

export function flags(g) {
  for (const s of sides) {
    const f = at(g, v(s * 0.329, s * 0.115, 0), 0, 0, s === 1 ? -0.25 : 1.78)
    f.name = s < 0 ? 'signalL' : 'signalR'
    const c = s < 0 ? 0x10bf78 : red
    drum(f, iron, 0, 0.034, 0, 0.012, 0.433, 'gold', 10)
    drum(f, black, 0, -0.068, 0, 0.018, 0.213, 'leather')
    for (const y of [-0.173, 0.041]) drum(f, gold, 0, y, 0, 0.019, 0.016)
    oval(f, gold, 0, 0.257, 0, 0.019)
    const surface = (u, t) =>
      v(
        u * s * 0.198,
        0.089 + 0.159 * t + 0.029 * Math.sin(3.7 * u) + 0.008 * u * Math.cos(3 * t),
        u * 0.028 * Math.sin(7 * u + 1.565 * t),
      )
    cloth(f, c, 15, 7, surface, { flip: s < 0 })
    for (const t of [0, 1])
      wire(
        f,
        c,
        steps(13, (u) => surface(u, t)),
        0.0043,
        16,
        'velvet',
      )
    wire(
      f,
      c,
      steps(6, (t) => surface(1, t)),
      0.004,
      8,
      'velvet',
    )
  }
}

export function pinwheel(g) {
  const p = at(g, v(0.023, 0.087, 0), -0.151, -0.149, -0.196)
  drum(p, wood, 0, -0.16, -0.027, 0.015, 0.339, 'leather')
  drum(p, 0x166a78, 0, -0.232, -0.026, 0.02, 0.172, 'leather')
  for (const y of [-0.311, -0.148]) drum(p, gold, 0, y, -0.026, 0.022, 0.013)
  const wheel = at(p, v(0, 0, 0))
  wheel.name = 'wheel'
  for (let i = 0; i < 4; i++) {
    const blade = at(wheel, v(0, 0, 0), 0, 0, (tau * i) / 4)
    const surface = (u, t) => {
      const a = u * Math.PI * 1.253
      t = 0.01 + 0.99 * t
      return v(
        -0.066 * t * Math.sin(a) + 0.071 * t * t,
        0.17 * t - 0.035 * u * t,
        0.063 * t * Math.cos(a) + 0.02 * (1 - t),
      )
    }
    cloth(blade, 0x188796, 10, 5, surface, { flip: true })
    cloth(blade, ivory, 5, 5, (u, t) => surface(u * 0.51, t).add(v(0, 0, 0.0011)), { flip: true })
    wire(
      blade,
      gold,
      steps(9, (u) => surface(u, 1)),
      0.0034,
      13,
    )
  }
  oval(p, gold, 0, 0, 0.034, 0.034, 0.034, 0.022, 'gold')
  star(p, yellow, 0, 0, 0.055, 0.017)
}

export function sheep(g) {
  const h = at(g, v(0, 0.036, 0), -0.108, -0.125, -0.156)
  oval(h, white, 0, 0.018, 0, 0.167, 0.148, 0.112, 'velvet', 14, 8)
  oval(h, ivory, 0, 0.014, 0.071, 0.118, 0.105, 0.071, 'velvet', 14, 8)
  oval(h, white, 0, -0.119, -0.01, 0.127, 0.099, 0.099, 'velvet', 12, 7)
  for (let i = 0; i < 13; i++) {
    const a = (tau * i) / 13
    oval(
      h,
      white,
      0.131 * Math.sin(a),
      0.029 + 0.116 * Math.cos(a),
      0.048,
      0.049,
      0.049,
      0.059,
      'velvet',
      9,
      6,
    )
  }
  for (const s of sides) {
    const horn = at(h, v(0.151 * s, 0.054, 0.009))
    const path = steps(14, (t) =>
      v(s * Math.sin(7.06 * t) * (0.066 - 0.044 * t), Math.cos(7.06 * t) * (0.066 - 0.044 * t), 0.045 * t),
    )
    wire(horn, gold, path, 0.024, 20, 'gold', 7)
    oval(h, 0x85637f, 0.079 * s, -0.178, 0.044, 0.042, 0.042, 0.031, 'velvet')
    const e = at(h, v(0.047 * s, 0.014, 0.138), s * 0.337)
    wire(
      e,
      black,
      [
        [-0.021, 0.004, 0],
        [0, -0.009, 0],
        [0.021, 0.004, 0],
      ],
      0.0045,
      8,
      'velvet',
    )
    oval(h, 0xffa29d, 0.068 * s, -0.012, 0.128, 0.021, 0.008, 0.004, 'velvet', 8, 5)
    oval(h, 0x9f69cb, s * 0.044, -0.102, 0.092, 0.049, 0.028, 0.022, 'velvet').rotation.z = s * 0.116
  }
  smile(h, 0, -0.022, 0.142, 0.015)
  star(h, gold, 0, -0.104, 0.117, 0.033)
}
