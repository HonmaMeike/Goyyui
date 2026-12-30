import {
  coat,
  scarf,
  accent,
  pants,
  brass,
  steel,
  iron,
  graphite,
  cream,
  linen,
  fur,
  hide,
  chocolate,
  v,
  at,
  mix,
  sides,
  tau,
  steps,
  cloth,
  bead,
  box,
  seam,
  ring,
  frame,
  ribbon,
  block,
  belt,
  pocket,
  stud,
  tabs,
  strap,
  emblem,
} from './outfitTailor.mjs'
import { muffler, cowl, neckband, cravat } from './outfitCollars.mjs'

function spanner(parent, p, length, angle) {
  const tool = at(parent, p, 0, 0, angle)
  box(tool, steel, v(0, length / 2, 0), 0.025, length, 0.017, 0.007, 'gold', 2)
  box(tool, iron, v(0, length * 0.53, 0.009), 0.011, length * 0.73, 0.003, 0.001, 'gold')
  const head = at(tool, v(0, length, 0), 0, 0, -0.26)
  emblem(
    head,
    steel,
    [
      [-0.014, 0.041],
      [-0.033, 0.022],
      [-0.034, -0.004],
      [-0.013, -0.03],
      [0.012, -0.03],
      [0.034, -0.004],
      [0.034, 0.022],
      [0.013, 0.041],
      [0.013, 0.003],
      [0, -0.005],
      [-0.013, 0.003],
    ],
    -0.009,
    'gold',
    0.002,
    0.013,
  )
}

function flasks(suit, s, c = accent, y = 1.044) {
  const stand = at(suit.g, suit.point(s * 1.012, y, 0.058), s * 1.012, 0.272)
  box(stand, chocolate, v(0, 0, 0), 0.161, 0.131, 0.048, 0.019, 'leather', 2)
  for (const side of sides) {
    const vial = at(stand, v(0.038 * side, 0, 0.034))
    box(vial, steel, v(0, -0.006, 0), 0.062, 0.177, 0.058, 0.024, 'gold', 2)
    box(vial, side > 0 ? c : 0x44e6f7, v(0, -0.017, 0.024), 0.047, 0.115, 0.031, 0.015, 'glass', 3)
    box(vial, linen, v(-0.01, -0.018, 0.041), 0.006, 0.092, 0.003, 0.001, 'glass')
    box(vial, iron, v(0, 0.083, 0), 0.045, 0.04, 0.044, 0.01, 'gold')
    for (const k of sides) box(vial, graphite, v(0, k * 0.067, 0.024), 0.07, 0.025, 0.05, 0.012, 'leather')
  }
}

function bib(suit, c, trim = brass) {
  const { g, point } = suit
  const panel = (u, t, lift = 0) =>
    point((u - 0.5) * mix(2.66, 1.228, t ** 0.486), mix(1.056, 1.387, t), 0.022 + lift)
  ribbon(g, c, panel, { edge: c, length: 14 })
  seam(
    g,
    trim,
    steps(12, (u) => panel(u, 0.98, 0.001)),
    0.003,
    14,
    'gold',
  )
  for (const s of sides) {
    const a = s * 0.478
    const brace = (u, t, d = 0) =>
      point(a + s * 0.428 * t + (u - 0.5) * 0.251, mix(1.346, 1.528, t), 0.024 + d)
    ribbon(g, c, brace, { length: 9, kind: 'leather' })
    const loop = at(g, brace(0.5, 0.218, 0.011), a, 0, -0.085 * s)
    box(loop, chocolate, v(0, 0, 0), 0.041, 0.054, 0.018)
    frame(loop, trim, 0.057, 0.062, 0.012, 0.007)
    stud(g, trim, panel(0.5 + 0.372 * s, 0.871, 0.007), 0.013, a)
  }
  const welt = (u, t, d = 0) =>
    panel(
      0.23 + 0.54 * u,
      0.355 + 0.399 * t + 0.017 * Math.cos(tau * u),
      d + 0.009 + 0.011 * Math.sin(Math.PI * u),
    )
  ribbon(g, c, welt, { edge: chocolate, length: 9 })
  seam(
    g,
    trim,
    steps(9, (t) => welt(t, 0.948, 0.002)),
    0.003,
    11,
    'gold',
  )
  for (const u of [0.09, 0.91]) bead(g, trim, welt(u, 0.817, 0.005), 0.0073)
}

export function mechanic(g, apronColor = pants) {
  const suit = block(g, {
    hem: 0.894,
    open: 0.619,
    skirt: 0.015,
    puff: 0.012,
    lining: pants,
    trim: hide,
    finish: 'cloth',
  })
  muffler(g, { length: 0.336, fringe: false, tails: 1, thickness: 0.043, trim: cream })
  bib(suit, apronColor)
  belt(suit, { leather: hide, rim: steel })
  for (const s of sides) {
    const f = pocket(suit, s, { a: 1.081, flap: 0xb48761, metal: steel, w: 0.173, h: 0.171 })
    if (s < 0) {
      spanner(f, v(-0.031, 0.056, 0), 0.126, 0.206)
      spanner(f, v(0.012, 0.058, 0.003), 0.088, -0.205)
    } else {
      for (const i of sides) {
        box(f, accent, v(0.038 * i, 0.124, 0), 0.035, 0.125, 0.037, 0.015, 'enamel', 2)
        box(f, iron, v(0.038 * i, 0.09, 0), 0.04, 0.018, 0.041, 0.008, 'gold')
      }
    }
    for (let i = 0; i < 3; i++)
      stud(g, brass, suit.side(s, 0.956 + i * 0.213, 0.046, 0.006), 0.012, s * 0.618)
  }
  const loop = at(g, suit.point(0.554, 1.053, 0.053), 0.554, 0.306)
  box(loop, hide, v(0, 0.016, -0.021), 0.038, 0.044, 0.061, 0.007, 'leather')
  frame(loop, steel, 0.071, 0.063, 0.009)
  const towel = (u, t, d = 0) =>
    suit.point(
      0.543 + (u - 0.5) * (0.196 + t * 0.097),
      1.051 - 0.231 * t + 0.007 * Math.sin(9 * u) * t,
      0.063 + 0.014 * Math.sin(10 * u) + 0.016 * Math.sin(3.479 * t) + d,
    )
  ribbon(g, cream, towel, { length: 12, flip: true })
  seam(
    g,
    0xc98c66,
    steps(13, (u) => towel(u, 0.917, 0.003)),
    0.0046,
    17,
  )
}

function frill(g, c, top, base, w, d, flutes = 28) {
  const rows = [
    [0, -0.009],
    [0.01, 0],
    [0.092, 0],
    [0.324, 0],
    [0.664, 0],
    [1, -0.008],
    [0.993, -0.02],
    [0.51, -0.018],
  ]
  cloth(
    g,
    c,
    flutes * 6,
    rows.length,
    (u, _, i, j) => {
      const [t, h] = rows[j],
        a = tau * u
      const gap = 0.018 * Math.sin(a * flutes) * (1 - t)
      const r = -0.049 * t + h + gap
      const p = v(
        Math.sin(a) * (w + r),
        mix(base, top, t) + 0.007 * Math.cos(a * flutes) + 0.012 * Math.sin(a) ** 2,
        (d + r) * Math.cos(a) + 0.013,
      )
      p.value = 0.83 + 0.14 * Math.sin(a * flutes)
      return p
    },
    { wrapU: true, wrapV: true },
  )
}

export function apron(g) {
  const suit = block(g, { hem: 0.883, wrapped: true, skirt: 0.044, puff: 0.009 })
  neckband(g, cream, scarf)
  cravat(g, { width: 0.104, size: 0.767 })
  bib(suit, scarf)
  const skirt = (q, t, lift = 0) => {
    const a = (q - 0.5) * (0.89 + 1.12 * t)
    const y = 1.1 - 0.232 * t + 0.019 * Math.cos(tau * q) * t * t
    return suit.point(a, y, 0.03 + 0.011 * Math.cos(20 * q) * t + lift)
  }
  cloth(g, scarf, 35, 10, (q, t) => skirt(q, t), { flip: true })
  for (const k of [0, 1])
    seam(
      g,
      cream,
      steps(13, (t) => skirt(k, t)),
      0.006,
      17,
    )
  seam(
    g,
    cream,
    steps(32, (q) => skirt(q, 0.933, 0.002)),
    0.0042,
    36,
  )
  frill(g, cream, 0.927, 0.823, 0.375, 0.321)
  belt(suit, { leather: hide, rim: brass })
  for (const s of sides) pocket(suit, s, { a: 1.36, h: 0.147, flap: 0xaf7555 })
  const bin = at(g, suit.point(0.284, 0.974, 0.069), 0.284, 0.247)
  box(bin, cream, v(0, 0, 0), 0.132, 0.117, 0.048, 0.021, 'cloth', 2)
  box(bin, linen, v(0, 0.043, 0.019), 0.137, 0.029, 0.029, 0.009, 'cloth')
  for (const i of sides) {
    const tool = at(bin, v(i * 0.027, 0.048, 0), 0, 0, -0.235 * i)
    box(tool, 0xbc7d47, v(0, 0.057, 0), 0.017, 0.138, 0.015, 0.007)
    if (i < 0) {
      for (const j of [-0.4, 0, 0.4]) {
        const r = ring(tool, steel, v(0, 0.126, 0), 0.032, 0.0033, 'gold', 14)
        r.scale.set(0.866, 1.381, 1)
        r.rotation.y = j * 2.47
      }
    } else bead(tool, 0xc6894e, v(0, 0.13, 0), 0.026, 0.038, 0.01, 'leather')
  }
  const rear = at(g, v(0, 1.117, -0.233), Math.PI)
  cravat(at(rear, v(0, -1.432, -0.238)), { color: scarf, width: 0.168, size: 1.115 })
}

export function scholar(g) {
  const suit = block(g, {
    hem: 0.782,
    open: 0.42,
    skirt: 0.047,
    back: 0.045,
    puff: 0.012,
    lining: pants,
    lapel: 0.91,
    trim: iron,
  })
  const { point } = suit
  neckband(g, linen, coat)
  const tie = (u, t, d = 0) =>
    point(
      (u - 0.5) * (0.148 + 0.204 * t),
      1.484 - 0.42 * t + 0.034 * t ** 7 * Math.abs(2 * u - 1),
      -0.023 + d,
    )
  ribbon(g, scarf, tie, { flip: true })
  const knot = at(g, point(0, 1.429, -0.004))
  box(knot, accent, v(0, 0, 0), 0.059, 0.061, 0.041, 0.014, 'velvet', 2).rotation.z = 0.721
  for (const s of sides) {
    const lapel = (u, t, d = 0) =>
      point(
        s * (0.482 + 0.048 * u + 0.521 * (u - 0.15) * t),
        1.201 + 0.283 * t - 0.054 * u * t,
        0.017 + 0.009 * Math.sin(u * Math.PI) + d,
      )
    ribbon(g, linen, lapel, { edge: scarf, flip: s < 0 })
    for (const y of [0.883, 0.989, 1.193, 1.284])
      stud(g, steel, suit.side(s, y, 0.131, 0.005), 0.014, s * 0.55)
    for (let i = 0; i < 2; i++) {
      const a = s * (0.789 + i * 0.134)
      seam(
        g,
        i ? scarf : accent,
        steps(11, (t) => point(a, 0.784 + 0.146 * t, 0.004)),
        0.007,
        13,
        'enamel',
      )
    }
  }
  belt(suit, { rim: steel })
  flasks(suit, -1)
  const case1 = pocket(suit, 1, { a: 1.057, flap: coat, color: linen, tab: scarf, metal: steel })
  for (const i of sides)
    box(case1, i > 0 ? accent : scarf, v(i * 0.029, 0.103, 0), 0.016, 0.12, 0.015, 0.006, 'enamel')
}

export function explorer(g) {
  const suit = block(g, {
    hem: 0.891,
    open: 0.204,
    skirt: 0.02,
    puff: 0.022,
    back: 0.024,
    lining: cream,
    trim: scarf,
  })
  const { point } = suit
  cowl(g, { rim: scarf })
  belt(suit, { rim: steel })
  strap(suit, { c: 0x965e3d, metal: brass, s: 1, lift: 0.04 })
  for (const s of sides) {
    pocket(suit, s, { a: 1.08, h: 0.16, color: hide, flap: 0xb5774b })
    const patch = at(g, point(0.568 * s, 1.271, 0.014), s * 0.568)
    box(patch, coat, v(0, 0, 0), 0.094, 0.11, 0.029, 0.014, 'cloth', 2)
    box(patch, scarf, v(0, 0.036, 0.018), 0.096, 0.032, 0.022, 0.009)
    bead(patch, brass, v(0, 0.029, 0.033), 0.009)
    seam(
      g,
      scarf,
      steps(16, (t) => point(1.42 * s, 0.908 + 0.471 * t, 0.003)),
      0.009,
      21,
    )
  }
  const carabiner = at(g, point(-0.466, 1.035, 0.049), -0.466, 0.251, 0.376)
  ring(carabiner, steel, v(0, 0, 0), 0.043, 0.0076).scale.y = 1.481
  box(carabiner, iron, v(-0.041, 0, 0), 0.022, 0.062, 0.017, 0.005, 'gold')
}

export function frost(g) {
  const suit = block(g, {
    hem: 0.888,
    open: 0.341,
    skirt: 0.033,
    puff: 0.023,
    quilt: 0.007,
    back: 0.016,
    lining: scarf,
  })
  cowl(g, { puffy: true, inside: scarf })
  for (const s of sides) {
    const edge = steps(23, (t) => suit.side(s, 0.89 + t * 0.49, 0.014, 0.003))
    seam(g, fur, edge, 0.014, 27, 'velvet')
    for (let i = 0; i < 9; i++)
      bead(g, fur, suit.side(s, 0.911 + 0.058 * i, 0.022, 0.008), 0.024, 0.039, 0.018, 'velvet', 8, 5)
  }
  for (let i = 0; i < 40; i++) {
    const p = suit.outer(i / 39, 0.89, 0.002)
    bead(g, fur, p, 0.039 + 0.007 * Math.sin(i * 8.7), 0.037, 0.038, 'velvet', 9, 6)
  }
  belt(suit, { leather: graphite, rim: steel })
  tabs(suit, 3, steel, 0.221)
  flasks(suit, -1)
  pocket(suit, 1, { a: 1.082, flap: linen, color: coat, tab: accent, metal: steel })
}

export function scout(g) {
  const suit = block(g, {
    hem: 0.811,
    open: 0.474,
    skirt: 0.036,
    back: 0.087,
    puff: 0.015,
    lining: cream,
    trim: brass,
  })
  muffler(g, { length: 0.425, trim: brass, stripes: true })
  belt(suit, { leather: chocolate })
  tabs(suit, 3, brass, 0.296)
  strap(suit, { s: -1, metal: brass, lift: 0.034 })
  for (const s of sides) {
    const f = pocket(suit, s, {
      a: 1.106,
      flap: hide,
      metal: brass,
      w: s < 0 ? 0.203 : 0.138,
      h: s < 0 ? 0.186 : 0.151,
    })
    if (s < 0) {
      const dial = at(f, v(0, -0.019, 0.111))
      bead(dial, brass, v(0, 0, 0), 0.064, 0.064, 0.022, 'gold', 16, 8)
      bead(dial, linen, v(0, 0, 0.011), 0.053, 0.053, 0.018, 'enamel', 16, 8)
      ring(dial, brass, v(0, 0, 0.021), 0.055, 0.0058)
      for (let i = 0; i < 8; i++) {
        const ray = at(dial, v(0, 0, 0.03), 0, 0, (i * tau) / 8)
        box(ray, iron, v(0, 0.039, 0), 0.004, 0.014, 0.003, 0.001, 'gold')
      }
      const needle = at(dial, v(0, 0, 0.034), 0, 0, 0.407)
      emblem(
        needle,
        0xc43444,
        [
          [0, 0.042],
          [0.008, 0],
          [-0.008, 0],
        ],
        0,
        'enamel',
        0.001,
        0.002,
      )
      emblem(
        needle,
        iron,
        [
          [0, -0.042],
          [0.008, 0],
          [-0.008, 0],
        ],
        0,
        'gold',
        0.001,
        0.002,
      )
      bead(needle, brass, v(0, 0, 0.004), 0.006)
    }
  }
}
