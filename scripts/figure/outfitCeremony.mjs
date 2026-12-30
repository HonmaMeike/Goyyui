// Uniforms for the conductors, performers and festival passengers.
import {
  coat,
  scarf,
  accent,
  brass,
  cream,
  linen,
  fur,
  chocolate,
  v,
  at,
  group,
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
  block,
  belt,
  pocket,
  stud,
  emblem,
} from './outfitTailor.mjs'
import { neckband, cravat } from './outfitCollars.mjs'

function jewel(g, p, c = accent, scale = 1) {
  const mount = at(g, p)
  mount.scale.setScalar(scale)
  for (const [d, s, hue] of [
    [0, 1, brass],
    [0.008, 0.716, c],
  ]) {
    emblem(
      mount,
      hue,
      [
        [0, 0.056 * s],
        [0.041 * s, 0],
        [0, -0.056 * s],
        [-0.041 * s, 0],
      ],
      d,
      d ? 'glass' : 'gold',
      0.003,
      0.008,
    )
  }
  bead(mount, linen, v(-0.011, 0.012, 0.021), 0.0044, 0.008, 0.0024, 'glass', 8, 5).rotation.z = -0.495
  return mount
}

function flower(g, p, c, r = 0.032, n = 6) {
  const f = at(g, p)
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    const m = bead(
      f,
      c,
      v(0.588 * r * Math.sin(a), 0.588 * r * Math.cos(a), 0),
      r * 0.295,
      r * 0.491,
      r * 0.23,
      'velvet',
      8,
      5,
    )
    m.rotation.z = -a
  }
  bead(f, brass, v(0, 0, 0.173 * r), 0.276 * r, 0.276 * r, 0.231 * r)
  return f
}

function star(g, p, r, c = brass) {
  const f = at(g, p)
  const shape = cycle(8, (a) => [
    r * Math.sin(a) * (0.655 + 0.342 * Math.cos(4 * a)),
    r * Math.cos(a) * (0.655 + 0.342 * Math.cos(4 * a)),
  ])
  emblem(f, c, shape, 0, 'gold', 0.0018, 0.006)
  return f
}

function chain(g, point, n = 12, r = 0.0079, c = brass) {
  const path = steps(n, point)
  seam(g, c, path, r * 0.483, n + 5, 'gold')
  for (const p of path) bead(g, c, p, r, r, r, 'gold', 7, 4)
}

function tassel(g, p, c = scarf, scale = 1) {
  const b = at(g, p)
  b.scale.setScalar(scale)
  ring(b, brass, v(0, 0, 0), 0.018, 0.0054)
  bead(b, brass, v(0, -0.033, 0), 0.018, 0.02, 0.019)
  cloth(
    b,
    c,
    32,
    7,
    (u, t) => {
      const a = tau * u
      const r = 0.017 + 0.018 * t * t + 0.003 * Math.cos(a * 8)
      return v(r * Math.sin(a) + 0.017 * t * t, -0.042 - 0.1 * t + 0.006 * Math.cos(a), r * Math.cos(a))
    },
    { wrapU: true, flip: true },
    'velvet',
  )
  bead(b, c, v(0.017, -0.141, 0), 0.034, 0.005, 0.034, 'velvet')
  ring(b, brass, v(0.001, -0.058, 0), 0.019, 0.004).rotation.x = Math.PI / 2
}

export const bambooCape = { base: 0.704, width: 0.463, drop: 0.013, from: 2.155 }
export const officerCape = { base: 0.788, width: 0.417, drop: 0.011 }
export const guardCape = { base: 0.678, width: 0.472, drop: 0.026 }
export function mantlePattern({ base = 0.708, width = 0.436, from = 1.988, drop = 0.022 } = {}) {
  return (u, t, d = 0) => {
    const a = mix(from, tau - from, u)
    const amplitude = (1 - t) ** 0.94
    const flutter = 0.022 * Math.cos(10 * a + 0.714 * t) * amplitude
    const x = Math.sin(a) * (mix(width, 0.177, t ** 1.457) + flutter + d)
    const z = Math.cos(a) * (mix(width - 0.041, 0.148, t ** 1.82) + flutter + d) - 0.037
    const y = mix(base, 1.49, t) + amplitude * (drop * Math.cos(7 * a) + 0.072 * Math.sin(a) ** 2)
    return v(x, y, z)
  }
}

function mantle(g, cut = {}) {
  const shape = mantlePattern(cut),
    { trim = brass, from = 1.988 } = cut
  const rows = [
    [0.007, -0.015],
    [0, -0.008],
    [0.002, -0.001],
    [0.011, 0],
    [0.024, 0],
    ...steps(14, (t) => [mix(0.041, 1, t), 0]),
    [1, -0.021],
    [0.8, -0.019],
    [0.54, -0.02],
    [0.335, -0.02],
    [0.146, -0.02],
    [0.061, -0.018],
  ]
  cloth(
    g,
    coat,
    60,
    rows.length,
    (u, t, i, j) => {
      const p = shape(u, ...rows[j])
      p.value = j > 19 ? 0.56 : 0.923 + 0.117 * Math.cos(10 * mix(from, tau - from, u))
      return p
    },
    { wrapV: true },
    'velvet',
  )
  for (const t of [0.019, 0.047])
    seam(
      g,
      trim,
      steps(53, (u) => shape(u, t, 0.003)),
      t < 0.03 ? 0.009 : 0.0034,
      65,
      'gold',
    )
  for (const u of [0, 1])
    seam(
      g,
      trim,
      steps(14, (t) => shape(u, t, -0.005)),
      0.01,
      21,
      'gold',
    )
  return shape
}

function epaulettes(g, wings = false) {
  for (const s of sides) {
    const center = v(0.255 * s, 1.392, 0)
    const arm = group(g, s < 0 ? 'capeL' : 'capeR', ...center.toArray())
    const drape = (u, t, d = 0) => {
      const a = s * mix(0.495, 2.349, u)
      const outer = Math.sin(Math.abs(a)) ** 4
      const w = mix(0.379, 0.115, t ** 1.542)
      const h = mix(1.314 + 0.075 * outer, 1.552, t) + 0.024 * Math.sin(Math.PI * t)
      return v(Math.sin(a) * (w + d), h + d * 0.76, Math.cos(a) * (mix(0.228, 0.122, t ** 1.582) + d)).sub(
        center,
      )
    }
    const rows = [
      [0.034, -0.016],
      [0, -0.01],
      [0, -0.001],
      [0.015, 0.001],
      [0.076, 0],
      [0.16, 0],
      [0.253, 0],
      [0.341, 0],
      [0.45, 0],
      [0.548, 0],
      [0.675, 0],
      [0.758, 0],
      [0.862, 0],
      [1, 0],
      [1, -0.017],
      [0.62, -0.02],
      [0.298, -0.021],
    ]
    cloth(
      arm,
      coat,
      23,
      rows.length,
      (u, t, i, j) => drape(u, ...rows[j]),
      { wrapV: true, flip: s < 0 },
      'velvet',
    )
    seam(
      arm,
      brass,
      steps(23, (t) => drape(t, 0.018, 0.002)),
      0.011,
      29,
      'gold',
    )
    seam(
      arm,
      brass,
      steps(14, (t) => drape(0, t, -0.005)),
      0.008,
      19,
      'gold',
    )
    if (wings) {
      for (let i = 0; i < 7; i++) {
        const a = 0.11 + i * 0.108
        const p = drape(a, 0.374, 0.016)
        const plume = bead(arm, i % 2 === 1 ? cream : linen, p, 0.046, 0.097, 0.031, 'pearl', 12, 7)
        plume.rotation.set(-0.251, s * (0.584 + a * 1.373), s * (0.736 + i * 0.074), 'YXZ')
        const leaf = bead(arm, brass, drape(a, 0.612, 0.034), 0.019, 0.048, 0.013, 'gold', 9, 5)
        leaf.rotation.copy(plume.rotation)
      }
    } else {
      const fringes = at(arm, v(0.016 * s, 0.102, 0.035), 0.493 * s, -0.126, -0.263 * s)
      bead(fringes, brass, v(0, 0, 0), 0.114, 0.027, 0.119, 'gold', 18, 9)
      bead(fringes, coat, v(0, 0.011, 0), 0.104, 0.021, 0.102, 'velvet', 16, 8)
      for (let i = 0; i < 10; i++) {
        const a = -0.626 + i * 0.367
        const fringe = at(
          fringes,
          v(s * 0.101 * Math.sin(a), -0.045, 0.105 * Math.cos(a)),
          s * a,
          -0.34,
          0.026,
        )
        box(fringe, brass, v(0, 0, 0), 0.027, 0.096 + 0.009 * Math.cos(i), 0.024, 0.009, 'gold')
      }
      star(fringes, v(0, 0.034, 0), 0.051).rotation.x = -Math.PI / 2
    }
  }
}

export const marshalCut = {
  hem: 0.817,
  open: 0.266,
  back: 0.051,
  skirt: 0.039,
  puff: 0.01,
  lining: cream,
  lapel: 0.767,
  trim: brass,
  finish: 'velvet',
}
export function marshal(g) {
  const suit = block(g, marshalCut)
  const { point, side } = suit
  mantle(g, officerCape)
  epaulettes(g)
  neckband(g, coat, brass)
  cravat(g, { formal: true, width: 0.128 })
  const buckle = belt(suit, { leather: chocolate, rim: brass })
  jewel(buckle, v(0.002, 0, 0.024), scarf, 0.584)
  for (const s of sides) {
    pocket(suit, s, { a: 1.302, y: 1.018, flap: coat, color: 0x523942, w: 0.154, h: 0.142 })
    for (const y of [0.923, 1.184, 1.299]) {
      stud(g, brass, side(s, y, 0.117, 0.009), 0.019, s * 0.478)
    }
    const branch = steps(17, (t) => side(s, 0.855 + 0.076 * t, 0.12 + 0.756 * t, 0.008))
    seam(g, brass, branch, 0.004, 21, 'gold')
    for (let i = 0; i < 4; i++) {
      for (const d of [-1, 1]) {
        const p = side(s, 0.862 + 0.014 * i + 0.019 * d, 0.21 + i * 0.142, 0.01)
        const leaf = bead(g, brass, p, 0.011, 0.024, 0.005, 'gold', 8, 5)
        leaf.rotation.set(0.287, 0.633 * s, -s * (0.638 + d * 0.388), 'YXZ')
      }
    }
    seam(
      g,
      brass,
      steps(14, (t) => side(s, mix(0.851, 1.403, t), 0.062, 0.004)),
      0.0034,
      19,
      'gold',
    )
  }
  for (const y of [1.16, 1.253, 1.338]) {
    const path = steps(12, (t) => {
      const a = mix(-0.451, 0.451, t)
      return point(a, y + 0.01 * Math.cos(tau * t), 0.011)
    })
    seam(g, brass, path, 0.0062, 16, 'gold')
  }
  chain(g, (t) => point(mix(0.219, 0.931, t), 1.079 - 0.097 * Math.sin(Math.PI * t), 0.044))
}

const skirtRows = [
  [0.021, -0.019],
  [0.005, -0.014],
  [0, -0.006],
  [0.006, 0],
  [0.021, 0],
  [0.05, 0],
  [0.127, 0],
  [0.253, 0],
  [0.381, 0],
  [0.577, 0],
  [0.756, 0],
  [0.933, 0],
  [1, 0],
  [1, -0.019],
  [0.64, -0.019],
  [0.322, -0.019],
  [0.093, -0.018],
]
export const stageSkirt = { base: 0.757, width: 0.447, flutes: 12, lift: 0.016, fold: 0.017, rise: 0.147 }
export function skirtPattern({
  base = 0.715,
  end = 1.114,
  width = 0.39,
  flutes = 16,
  fold = 0.022,
  lift = 0.01,
  differ = 0.06,
  open = 0,
  rise = 0,
  lean = 0,
} = {}) {
  return (u, t, d = 0) => {
    const angle = mix(open, tau - open, u)
    const a = angle + lean * (1 - t)
    const swirl = Math.cos(flutes * angle + 0.231 * t)
    const frill = (1 - t) * (fold * swirl + 0.006 * Math.cos(8 * a))
    const w = mix(width, 0.242, t) + frill + d
    const drop =
      (lift * swirl +
        0.021 * Math.sin(a) ** 2 -
        0.023 * Math.max(0, -Math.cos(a)) +
        rise * Math.max(0, Math.cos(a)) ** 2) *
      (1 - t)
    return v(Math.sin(a) * w, mix(base, end, t) + drop, 0.014 + Math.cos(a) * (w - differ))
  }
}

function skirt(g, c, cut = {}) {
  const { flutes = 16, open = 0, trim = brass } = cut
  const surface = skirtPattern(cut)
  cloth(
    g,
    c,
    flutes * 7,
    skirtRows.length,
    (u, t, i, j) => {
      const p = surface(u, ...skirtRows[j])
      p.value =
        (j > 12 ? 0.54 : 0.894 + 0.137 * Math.cos(flutes * mix(open, tau - open, u))) *
        (1 - 0.146 * bell((skirtRows[j][0] - 0.818) / 0.19))
      return p
    },
    { wrapU: open === 0, wrapV: true },
    'velvet',
  )
  if (trim)
    seam(
      g,
      trim,
      steps(flutes * 6, (t) => surface(t, 0.046, 0.003)),
      0.0063,
      flutes * 7,
      'gold',
    )
  if (open)
    for (const u of [0, 1])
      seam(
        g,
        trim || c,
        steps(12, (t) => surface(u, t, -0.005)),
        0.0096,
        15,
        'gold',
      )
  return surface
}

export function regalia(g) {
  const suit = block(g, { hem: 0.963, open: 0.271, puff: 0.008, lining: linen, trim: brass })
  const { point } = suit
  mantle(g, guardCape)
  epaulettes(g, true)
  neckband(g, scarf, brass)
  skirt(g, scarf, { base: 0.756, width: 0.374, flutes: 15, rise: 0.027 })
  const panels = skirt(g, coat, {
    base: 0.715,
    width: 0.418,
    flutes: 9,
    rise: 0.126,
    open: 0.344,
    fold: 0.017,
  })
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const q = 0.049 + i * 0.065,
        u = s > 0 ? q : 1 - q
      const p = panels(u, 0.264 + 0.088 * (i % 2), 0.019)
      const crest = star(g, p, i === 0 ? 0.039 : 0.025)
      crest.rotation.set(0.218, s * (0.344 + q * 5.61), 0.05 * s, 'YXZ')
    }
    const edge = steps(15, (t) => point(s * mix(0.106, 0.611, t), 1.222 + 0.211 * t, 0.019))
    seam(g, brass, edge, 0.007, 19, 'gold')
    for (let i = 0; i < 4; i++) {
      const leaf = bead(g, brass, edge[2 + i * 3], 0.014, 0.047, 0.01, 'gold')
      leaf.rotation.set(-0.14, s * 0.231, s * 0.644, 'YXZ')
    }
    chain(g, (t) => point(s * (0.085 + 0.764 * t), 1.073 - 0.046 * Math.sin(Math.PI * t), 0.053), 11)
    seam(
      g,
      brass,
      [point(s * 0.84, 1.071, 0.007), point(s * 0.847, 1.062, 0.053), point(s * 0.844, 1.041, 0.078)],
      0.012,
      8,
      'gold',
    )
    tassel(at(g, point(s * 0.844, 1.041, 0.078), s * 0.844, -0.516), v(0, 0, 0), brass, 0.75)
  }
  belt(suit, { leather: scarf, rim: brass })
  jewel(g, point(0, 1.079, 0.065), accent, 1.196)
  const pendant = point(0, 1.374, 0.036)
  jewel(g, pendant, accent, 1.127)
  for (const s of sides) {
    chain(
      g,
      (t) => point(s * (0.135 + t * 0.615), 1.374 + 0.066 * t - 0.057 * Math.sin(Math.PI * t), 0.031),
      10,
      0.007,
    )
  }
}

export function gown(g) {
  const suit = block(g, { hem: 0.982, wrapped: true, puff: 0.006, finish: 'velvet' })
  const { point } = suit
  neckband(g, scarf, cream)
  cravat(g, { color: scarf, formal: true, size: 1.063 })
  skirt(g, cream, { base: 0.701, width: 0.411, flutes: 24, lift: 0.022, fold: 0.021, trim: null })
  skirt(g, scarf, { base: 0.747, width: 0.424, flutes: 19, lift: 0.014, fold: 0.025, trim: cream })
  const outer = skirt(g, coat, stageSkirt)
  for (const s of sides) {
    const closure = steps(14, (t) => point(s * mix(0.194, 0.498, t), 1.095 + 0.289 * t, 0.005))
    seam(g, brass, closure, 0.0052, 21, 'gold')
    for (let i = 0; i < 4; i++) {
      const y = 1.142 + i * 0.058
      const path = steps(9, (t) =>
        point(s * mix(-0.21 - i * 0.053, 0.249 + i * 0.053, t), y + t * 0.056, 0.011),
      )
      seam(g, scarf, path, 0.006, 12, 'velvet')
      stud(g, brass, path[0], 0.01)
    }
    const blossom = flower(g, point(s * 0.741, 1.083, 0.059), scarf, 0.058, 7)
    blossom.rotation.y = 0.741 * s
    for (let i = 0; i < 4; i++) {
      const a = 0.043 + 0.072 * i
      const u = s > 0 ? a : 1 - a
      const fl = flower(
        g,
        outer(u, 0.288 + 0.063 * (i % 2), 0.009),
        i % 2 ? cream : scarf,
        0.027 + (3 - i) * 0.0025,
        5,
      )
      fl.rotation.set(0.132, s * tau * a, 0.291 * i, 'YXZ')
    }
    chain(
      g,
      (t) => outer(s > 0 ? t * 0.116 : 1 - t * 0.116, 0.561 - 0.314 * Math.sin(Math.PI * t), 0.022),
      15,
      0.006,
      cream,
    )
  }
  const b = belt(suit, { leather: scarf, rim: brass, h: 0.081 })
  jewel(b, v(0, 0, 0.022), accent, 0.853)
  const back = at(g, v(0, 1.072, -0.251), Math.PI)
  cravat(at(back, v(0, -1.432, -0.238)), { color: scarf, width: 0.162, size: 1.31, formal: true })
}

// The right-hand section crosses over the left. The sash, waist pendants
// and the split outer skirt follow the same slant as the folded lapel.
export function hanfu(g) {
  const suit = block(g, { hem: 0.941, wrapped: true, puff: 0.009, finish: 'velvet' })
  const { point } = suit
  neckband(g, scarf, brass)
  const rear = mantle(g, bambooCape)
  skirt(g, scarf, { base: 0.727, width: 0.376, flutes: 15, lift: 0.005, fold: 0.013 })
  const split = skirt(g, coat, {
    base: 0.749,
    width: 0.422,
    open: 0.376,
    rise: 0.048,
    lift: 0.005,
    flutes: 9,
    fold: 0.017,
    lean: 0.048,
  })
  for (const s of sides) {
    const panel = (q, t, d = 0) => {
      const a = mix(-0.758, 0.741, t) * s
      const y = 1.144 + t * 0.381
      return point(a + (q - 0.5) * 0.281, y + 0.024 * (q - 0.5) * s, (s === 1 ? 0.031 : 0.012) + d)
    }
    ribbon(g, scarf, panel, { length: 21 })
    for (const q of [0.064, 0.936])
      seam(
        g,
        brass,
        steps(17, (t) => panel(q, t, 0.003)),
        0.0048,
        24,
        'gold',
      )
    // Gilt wave embroidery along the lower border.
    for (let i = 0; i < 5; i++) {
      const path = steps(14, (t) => {
        const a = 0.052 + 0.058 * i + 0.026 * Math.cos(Math.PI * t)
        return split(s > 0 ? a : 1 - a, 0.098 + 0.093 * Math.sin(Math.PI * t), 0.006)
      })
      seam(g, brass, path, 0.0049, 18, 'gold')
      if (i < 3) {
        const p = path[7]
        const fl = flower(g, p, scarf, 0.023, 5)
        fl.rotation.set(0.24, s * (0.729 + i * 0.364), i, 'YXZ')
      }
    }
    const path = steps(23, (t) =>
      rear(s < 0 ? 1 - t * 0.44 : t * 0.44, 0.111 + 0.036 * Math.cos(6 * Math.PI * t), 0.009),
    )
    seam(g, brass, path, 0.0047, 29, 'gold')
  }
  const sash = belt(suit, { leather: scarf, rim: brass, h: 0.101, width: 0.106 })
  jewel(sash, v(0, 0, 0.027), accent, 0.831)
  const tab = (q, t, d = 0) => {
    const a = (q - 0.5) * 0.391 - 0.12 - 0.034 * t
    const p = point(a, 1.042 - 0.281 * t, 0.042 + 0.021 * t + d)
    p.z += 0.044 * t
    return p
  }
  ribbon(g, scarf, tab, { length: 18, flip: true })
  for (const q of [0, 1])
    seam(
      g,
      brass,
      steps(18, (t) => tab(q, t, 0.005)),
      0.0057,
      23,
      'gold',
    )
  const stone = at(g, point(-0.34, 1.033, 0.094), -0.34, -0.552)
  box(stone, brass, v(0, -0.026, 0), 0.012, 0.086, 0.012, 0.004, 'gold')
  ring(stone, 0x65ccb1, v(0, -0.096, 0), 0.041, 0.014, 'glass', 24)
  ring(stone, brass, v(0, -0.068, 0), 0.013, 0.005)
  tassel(stone, v(0, -0.146, 0), brass, 0.882)
  for (const s of sides)
    chain(g, (t) => point(s * (0.149 + 0.824 * t), 1.087 - 0.023 * Math.sin(t * Math.PI), 0.043), 14, 0.007)
}

export function festival(g) {
  const suit = block(g, { hem: 0.978, wrapped: true, puff: 0.024, quilt: 0.005, finish: 'velvet' })
  const { point } = suit
  neckband(g, scarf, brass)
  const under = skirt(g, scarf, { base: 0.785, width: 0.402, flutes: 15, fold: 0.013, lift: 0.008 })
  const upper = skirt(g, coat, {
    base: 0.86,
    width: 0.387,
    rise: 0.007,
    flutes: 9,
    fold: 0.012,
    lift: 0.007,
    open: 0.093,
  })
  // A soft rolled ermine border. Use a finite lobe count so it doesn't
  // break into isolated points in the smaller party portraits.
  for (let i = 0; i < 41; i++) {
    const p = under(i / 41, 0.058, 0.004)
    bead(g, fur, p, 0.039, 0.034 + 0.004 * Math.sin(i * 7), 0.038, 'velvet', 10, 6)
  }
  for (let i = 0; i < 27; i++) {
    const a = (i * tau) / 27
    const p = point(a, 1.477 - 0.029 * Math.cos(a), 0.04)
    bead(g, fur, p, 0.039, 0.041, 0.038, 'velvet', 9, 6)
  }
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const a = 0.069 + i * 0.087
      const f = flower(
        g,
        upper(s > 0 ? a : 1 - a, 0.316 + (i % 2) * 0.171, 0.011),
        i % 2 ? brass : scarf,
        0.026,
        5,
      )
      f.rotation.set(0.233, (0.081 + 6 * a) * s, i, 'YXZ')
    }
  }
  for (const y of [1.174, 1.275, 1.377]) {
    const row = steps(10, (t) => point(mix(-0.238, 0.238, t), y, 0.007))
    seam(g, brass, row, 0.0061, 15, 'gold')
    for (const s of sides) {
      const mount = at(g, point(0.226 * s, y, 0.012), s * 0.226)
      ring(mount, brass, v(0, 0, 0), 0.015, 0.004)
      bead(mount, scarf, v(0, 0, 0.005), 0.011, 0.011, 0.007, 'velvet')
    }
    bead(g, brass, point(0, y, 0.011), 0.013)
  }
  const b = belt(suit, { leather: scarf, rim: brass, h: 0.091 })
  flower(b, v(0, 0, 0.024), accent, 0.054, 5)
  for (const s of sides) {
    const p = point(0.68 * s, 1.098, 0.061)
    const knot = at(g, p, s * 0.68, -0.516, 0.063 * s)
    for (let j = 0; j < 4; j++) {
      const a = (j * tau) / 4
      ring(knot, brass, v(0.021 * Math.sin(a), 0.021 * Math.cos(a), 0), 0.015, 0.0058)
    }
    bead(knot, scarf, v(0, 0, 0.007), 0.015)
    tassel(knot, v(0, -0.052, 0.006), scarf, 0.992)
    chain(g, (t) => point(s * (0.183 + 0.474 * t), 1.072 - 0.051 * Math.sin(t * Math.PI), 0.052), 8, 0.0076)
  }
}
