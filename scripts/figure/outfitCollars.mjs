import {
  coat,
  scarf,
  accent,
  brass,
  steel,
  graphite,
  iron,
  fur,
  hide,
  chocolate,
  v,
  at,
  cycle,
  mix,
  bell,
  sides,
  tau,
  steps,
  cloth,
  bead,
  box,
  seam,
  ring,
  ribbon,
} from './outfitTailor.mjs'

// Stole winds in two opposite directions, exposing a pressed valley under
// the chin. The two cut ends trail behind the left elbow.
export function muffler(
  g,
  {
    color = scarf,
    trim = accent,
    tails = 2,
    fringe = true,
    thickness = 0.052,
    length = 0.49,
    stripes = false,
  } = {},
) {
  for (const s of sides) {
    cloth(
      g,
      color,
      38,
      11,
      (u, t) => {
        const a = u * tau,
          q = t * tau
        const h = Math.sin(q),
          f = Math.cos(q)
        const rib = 0.003 * Math.sin(11 * a + 2 * q) * f * f
        const d = thickness * f + rib
        const p = v(
          (0.224 + d) * Math.sin(a),
          1.503 +
            0.033 * s +
            h * thickness * 0.982 +
            0.029 * s * Math.sin(a + 1.216 * s) +
            0.012 * Math.cos(4 * a + s),
          (0.172 + d) * Math.cos(a) + 0.016,
        )
        p.value = 0.97 - 0.26 * bell((h + 0.76) / 0.25)
        return p
      },
      { wrapU: true, wrapV: true },
      'velvet',
    )
  }
  for (let i = 0; i < tails; i++) {
    const path = (q, t, d = 0) => {
      const x = -0.101 - length * t * (1 - i * 0.19)
      const y =
        1.493 -
        0.081 * t -
        0.071 * t * t -
        i * 0.279 * t +
        0.027 * Math.sin(5.3 * t + i) +
        (q - 0.5) * (0.123 + 0.019 * t)
      const z =
        -0.145 -
        0.043 * Math.sin(4.7 * t) +
        0.014 * Math.cos(q * tau) +
        0.013 * Math.cos(t * tau) -
        i * 0.044 +
        d
      return v(x + 0.072 * (q - 0.5) * t, y, z)
    }
    ribbon(g, color, path, { kind: 'velvet', edge: color, depth: 0.019 })
    const bars = stripes ? [0.48, 0.645, 0.826, 0.961] : [0.918]
    for (const t of bars) {
      cloth(g, trim, 10, 3, (q, f) => path(q, t + f * (stripes ? 0.065 : 0.023), 0.002), {}, 'velvet')
    }
    if (fringe) {
      for (let j = 0; j < 6; j++) {
        const q = (j + 0.5) / 6
        const p = path(q, 1, -0.007)
        const tail = at(g, p, 0, 0, -1.13 + 0.064 * Math.sin(9 * j))
        box(tail, color, v(0, -0.029, 0), 0.019, 0.075 - 0.008 * Math.cos(3 * j), 0.016, 0.006, 'velvet')
      }
    }
  }
}

export function headset(g) {
  const arc = steps(24, (t) => {
    const a = mix(0.766, tau - 0.766, t)
    return v(0.242 * Math.sin(a), 1.504 + 0.063 * Math.cos(a), 0.189 * Math.cos(a))
  })
  seam(g, chocolate, arc, 0.027, 34, 'leather', false, 8)
  for (const s of sides) {
    const e = at(g, v(0.203 * s, 1.479, 0.162), 0.695 * s, -0.131, s * 0.152, 'headphones')
    bead(e, chocolate, v(0, 0, 0), 0.084, 0.098, 0.049, 'leather', 16, 10)
    bead(e, steel, v(0, 0, 0.031), 0.077, 0.086, 0.04, 'gold', 16, 10)
    ring(e, graphite, v(0, 0, 0.055), 0.052, 0.009, 'enamel', 20)
    bead(e, iron, v(0, 0, 0.065), 0.042, 0.046, 0.015, 'gold')
    bead(e, accent, v(0, 0, 0.08), 0.019, 0.019, 0.005, 'enamel')
    box(e, hide, v(0, -0.076, -0.005), 0.049, 0.045, 0.036, 0.01)
  }
}

export function cowl(g, { c = coat, inside = scarf, rim = accent, puffy = false, open = 0.342 } = {}) {
  const cols = 46
  const hood = (t, q, d = 0) => {
    const a = mix(open, tau - open, t)
    const front = (1 + Math.cos(a)) / 2
    const rear = 1 - front
    const f = Math.cos(q),
      h = Math.sin(q)
    const pleat = 0.0048 * Math.sin(16 * a + 0.82 * q) * bell((h - 0.37) / 0.844)
    const puff = (0.047 + 0.022 * rear) * f + pleat + d
    const x = (0.225 + puff + 0.027 * rear) * Math.sin(a)
    const y = 1.472 + 0.044 * front + 0.062 * h - 0.069 * rear ** 3 + 0.013 * Math.sin(a * 3)
    const z = (0.184 + puff + 0.069 * rear) * Math.cos(a) + 0.025
    return v(x, y, z)
  }
  cloth(
    g,
    c,
    cols,
    14,
    (u, t) => {
      const p = hood(u, t * tau)
      p.value = 0.965 - 0.29 * bell((Math.sin(t * tau) + 0.84) / 0.32)
      return p
    },
    { wrapV: true },
  )
  cloth(g, inside, cols, 6, (u, t) => hood(u, mix(1.21, 3.57, t), 0.003 * Math.cos(mix(1.21, 3.57, t))), {})
  const roll = steps(37, (t) => hood(t, 0.997, 0.002))
  seam(g, rim, roll, 0.009, 49, puffy ? 'velvet' : 'leather')
  if (puffy) {
    for (let i = 0; i < 22; i++) {
      const p = hood(i / 21, 1.21, 0.012)
      const b = bead(g, fur, p, 0.051, 0.049 + 0.007 * Math.sin(i * 8), 0.048, 'velvet', 10, 6)
      b.rotation.z = 0.8 * Math.sin(i * 3.4)
    }
  }
  for (const s of sides) {
    const p = hood(s < 0 ? 1 : 0, 0)
    const tab = at(g, p, s * open, -0.195, -0.346 * s)
    box(tab, c, v(0, 0, -0.009), 0.062, 0.146, 0.067, 0.021, 'cloth', 2)
    bead(tab, rim, v(0, 0.027, 0.025), 0.0097)
    seam(
      tab,
      rim,
      [v(-s * 0.023, -0.055, 0.024), v(-s * 0.023, 0, 0.028), v(-s * 0.023, 0.054, 0.023)],
      0.0048,
      7,
      'gold',
    )
  }
}

export function cravat(g, { color = scarf, jewel = accent, width = 0.113, size = 1, formal = false } = {}) {
  const knot = at(g, v(0, 1.432, 0.238), 0, -0.171, 0, 'bow')
  knot.scale.setScalar(size)
  for (const s of sides) {
    const wing = (u, t) => {
      const a = u * tau,
        q = t * tau
      const w = 0.5 - 0.5 * Math.cos(a)
      const t1 = Math.sin(q),
        t2 = Math.cos(q)
      return v(
        s * (0.012 + width * w - 0.017 * w * t1 * t1 + 0.009 * t2 * Math.cos(a)),
        0.028 * w + 0.017 * Math.sin(w * 3.67) + t1 * (0.024 + 0.047 * w ** 0.62),
        -0.023 * w +
          Math.sin(a) * (0.037 + 0.008 * w + 0.005 * t2 - 0.011 * t1 * t1) +
          0.004 * Math.cos(q * 3),
      )
    }
    cloth(knot, color, 24, 14, wing, { wrapU: true, wrapV: true, flip: s < 0 }, 'velvet')
    const tail = (u, t, d = 0) =>
      v(
        s * (0.028 + 0.03 * t + (u - 0.5) * (0.042 + 0.035 * t)),
        0.01 - 0.135 * t + 0.032 * (u - 0.5) * t,
        -0.023 + 0.011 * Math.sin(2.81 * t) + 0.008 * Math.cos((u - 0.5) * 4) + d,
      )
    ribbon(knot, color, tail, { kind: 'velvet', length: 9, flip: s > 0 })
    if (formal)
      seam(
        knot,
        brass,
        steps(8, (q) => tail(q, 0.92, 0.003)),
        0.0035,
        11,
        'gold',
      )
  }
  bead(knot, color, v(0, 0.006, 0.004), 0.039, 0.043, 0.03, 'velvet')
  ring(knot, brass, v(0, 0.002, 0.03), 0.029, 0.006)
  bead(knot, jewel, v(0, 0.002, 0.03), 0.026, 0.026, 0.017, 'glass', 12, 7)
}

export function neckband(g, c = coat, rim = brass) {
  const outside = (a, t, d = 0) => {
    const w = mix(0.202, 0.118, t)
    return v(
      (w + d) * Math.sin(a),
      1.449 + 0.121 * t - 0.028 * Math.cos(a) * (1 - t),
      (w * 0.798 + d) * Math.cos(a) + 0.017,
    )
  }
  cloth(g, c, 32, 7, (u, t) => outside(tau * u, t), { wrapU: true }, 'velvet')
  seam(
    g,
    rim,
    cycle(26, (a) => outside(a, 0.961, 0.001)),
    0.007,
    32,
    'gold',
    true,
  )
}
