import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
// Component library for the offline costume moulds. String swatches are
// dye slots. Numeric swatches are metal, baked enamel or undyed cloth.
import * as T from 'three'
import { piece } from './clay.mjs'
import { v, bell, tau, mix, steps, group, pill, casework, cord, drape } from './wardrobeTools.mjs'
export { v, bell, tau, mix, steps, group }

export const coat = 'coat',
  scarf = 'scarf',
  accent = 'accent',
  pants = 'pants',
  boot = 'boot'
export const brass = 0xffc04a,
  copper = 0xb76a35,
  cream = 0xffedd5,
  linen = 0xfffaf0,
  fur = 0xfff5eb
export const steel = 0xcbdef8,
  graphite = 0x252442,
  iron = 0x555470,
  hide = 0x674135,
  chocolate = 0x422a31
export const sides = [-1, 1]
const color = (c) => (typeof c === 'string' ? 0xffffff : c)
const dye = (m, c) => {
  if (typeof c === 'string') m.userData.slot = c
  return m
}
export const bead = (g, c, p, w, h = w, d = w, kind = 'gold', n = 10, m = 6) =>
  dye(pill(g, color(c), kind, ...p.toArray(), w, h, d, n, m), c)
export const box = (g, c, p, w, h, d, r = 0.006, kind = 'leather', detail = 1) =>
  dye(casework(g, color(c), kind, ...p.toArray(), w, h, d, r, detail), c)
export const seam = (g, c, path, r, n = path.length * 2, kind = 'cloth', loop = false, m = 6) =>
  dye(cord(g, color(c), kind, path, r, n, m, loop), c)
export const cloth = (g, c, x, y, fn, options = {}, kind = 'cloth') =>
  dye(drape(g, color(c), kind, x, y, fn, options), c)
export const ring = (g, c, p, r, w, kind = 'gold', n = 20) => {
  const m = piece(g, new T.TorusGeometry(r, w, 6, n), color(c), kind, typeof c === 'string' ? c : null)
  m.position.copy(p)
  return m
}
export function at(g, p, yaw = 0, tilt = 0, roll = 0, name = 'fitting') {
  const a = group(g, name, ...p.toArray())
  a.rotation.set(tilt, yaw, roll, 'YXZ')
  return a
}
export const xy = (x, y, z = 0) => v(x, y, z)
export const cycle = (n, fn) => steps(n - 1, (t) => fn(((t * (n - 1)) / n) * tau))
export function frame(g, c, w, h, z, wire = 0.006) {
  const r = Math.min(w, h) * 0.17
  const path = []
  for (let i = 0; i < 4; i++) {
    const x = (i === 0 || i === 3 ? 1 : -1) * (w * 0.5 - r),
      y = (i < 2 ? 1 : -1) * (h * 0.5 - r)
    for (let j = 0; j <= 2; j++) {
      const a = Math.PI * 0.5 * (i + j * 0.5)
      path.push(v(x + r * Math.cos(a), y + r * Math.sin(a), z))
    }
  }
  seam(g, c, path, wire, 23, 'gold', true)
}

// The jacket cross-section is a smooth profile through the hem, waist,
// shoulder and neck. An open front exposes a separate vest underneath.
const layers = [
  [0.8, 0.344, 0.281],
  [0.92, 0.303, 0.253],
  [1, 0.272, 0.229],
  [1.09, 0.24, 0.206],
  [1.18, 0.224, 0.194],
  [1.28, 0.222, 0.195],
  [1.384, 0.245, 0.193],
  [1.44, 0.233, 0.175],
  [1.485, 0.187, 0.145],
  [1.54, 0.11, 0.1],
  [1.62, 0.09, 0.091],
]
function section(y) {
  let i = 1
  while (y > layers[i][0] && i < layers.length - 1) i++
  const l = layers[i - 1],
    r = layers[i]
  const t = (y - l[0]) / (r[0] - l[0])
  return [mix(l[1], r[1], t), mix(l[2], r[2], t)]
}
export function jacketSurface({ hem, skirt, puff, quilt = 0, back = 0, sweep = 0 }) {
  return (a, y, extra = 0) => {
    const [w, d] = section(y)
    const s = Math.sin(a),
      f = Math.cos(a)
    const waist = bell((y - 1.181) / 0.082),
      shoulder = bell((y - 1.395) / 0.092)
    const flare = Math.max(0, (1.082 - y) / (1.082 - hem))
    const flareEdge = Math.min(1, flare)
    const dart = 0.0043 * bell((Math.abs(s) - 0.642) / 0.062)
    const tuck =
      0.007 * waist * Math.sin(65 * y + 3 * f + s) * s * s + 0.003 * shoulder * Math.cos(14 * a + 4 * y)
    const rib = quilt * (0.53 - 0.47 * Math.cos((tau * (y - 1.064)) / 0.116)) * bell((y - 1.294) / 0.214)
    const thickness = puff * bell((y - 1.319) / 0.189) + skirt * flare + extra + tuck - dart + rib
    const drop = back * flareEdge * (1 - f) * 0.5 - sweep * 0.18 * flareEdge ** 2 * Math.max(0, f) ** 3
    return v(
      s * (w + thickness),
      y + flareEdge * flareEdge * (0.013 * s * s + 0.002 * Math.sin(9 * a)) - drop,
      0.013 + f * (d + thickness),
    )
  }
}
export function block(
  g,
  {
    hem = 0.91,
    open = 0.23,
    skirt = 0.013,
    puff = 0,
    quilt = 0,
    dye = coat,
    lining = 0x473149,
    trim,
    sweep = 0,
    placket = true,
    depth = 0.018,
    back = 0,
    lapel = 0,
    wrapped = false,
    finish = 'cloth',
  } = {},
) {
  const top = 1.542
  const point = jacketSurface({ hem, skirt, puff, quilt, back, sweep })
  const opening = (y) => {
    if (wrapped) return 0
    const arc = Math.max(0, 1 - (y - hem) / 0.047)
    const corner =
      sweep *
      (Math.max(0, (1.089 - y) / (1.089 - hem)) ** 1.35 + 0.498 * (1 - Math.sqrt(Math.max(0, 1 - arc * arc))))
    return (
      open * (0.79 + 0.37 * bell((y - hem) / 0.16)) +
      0.12 * bell((y - 1.511) / 0.076) +
      lapel * Math.max(0, y - 1.22) +
      corner
    )
  }
  const side = (s, y, add = 0, h = 0) => point(s * (opening(y) + add), y, h)
  const outer = (t, y, lift = 0) => point(mix(opening(y), tau - opening(y), t), y, lift)
  const levels = [
    [0.021, -depth],
    [0.004, -depth * 0.76],
    [0, -depth * 0.24],
    [0.006, 0],
    [0.018, 0],
    ...steps(22, (t) => [mix(0.038, 0.969, t), 0]),
    [1, 0],
    [1, -depth],
    [0.8, -depth],
    [0.605, -depth],
    [0.38, -depth],
    [0.21, -depth],
    [0.094, -depth],
  ]
  cloth(
    g,
    dye,
    54,
    levels.length,
    (u, t, i, j) => {
      const [q, h] = levels[j],
        y = mix(hem, top, q)
      const p = outer(u, y, h)
      p.value = j > 27 ? 0.61 : 1 - 0.23 * bell((y - 1.071) / 0.044) - 0.086 * bell((y - 1.444) / 0.043)
      return p
    },
    { wrapV: true, wrapU: wrapped },
    finish,
  )
  if (!wrapped) {
    cloth(g, lining, 20, 15, (u, t) => {
      const y = mix(0.953 + 0.023 * (2 * u - 1) ** 2, 1.541, t)
      return point(mix(-1.25, 1.25, u), y, -depth - 0.017)
    })
    for (const s of sides) {
      const frontY = (t) => mix(hem, top, t ** 1.46)
      cloth(g, dye, 5, 26, (q, t) => side(s, frontY(t), -0.017 * Math.sin(Math.PI * q), -q * depth), {
        flip: s > 0,
      })
      if (placket)
        seam(
          g,
          trim || dye,
          steps(26, (t) => side(s, mix(hem + 0.004, 1.515, t ** 1.48), 0.023, 0.002)),
          trim ? 0.0073 : 0.0094,
          32,
          trim ? 'gold' : finish,
        )
    }
  }
  if (sweep) {
    seam(
      g,
      dye,
      steps(49, (t) => outer(t, hem + 0.007, 0.001)),
      0.0073,
      64,
    )
    seam(
      g,
      lining,
      steps(19, (u) => point(mix(-0.673, 0.673, u), 0.954 + 0.006 * (2 * u - 1) ** 2, -depth - 0.017)),
      0.0063,
      24,
    )
    seam(
      g,
      pants,
      steps(17, (u) => point(mix(-0.72, 0.72, u), 0.966 + 0.007 * (2 * u - 1) ** 2, -depth - 0.026)),
      0.018,
      23,
    )
  }
  if (trim)
    seam(
      g,
      trim,
      steps(41, (u) => outer(u, hem + 0.014, 0.001)),
      0.0074,
      53,
      'gold',
    )
  for (const s of sides) {
    seam(
      g,
      dye,
      steps(15, (t) => point(s * (2.62 + 0.065 * t), mix(hem + 0.013, 1.433, t), 0.0007)),
      0.0036,
      20,
    )
  }
  return { g, point, outer, side, hem, opening }
}

export function base(g) {
  bead(g, 0xffe1ce, v(0, 1.551, 0), 0.09, 0.146, 0.09, 'skin', 16, 9)
  // Curved seat inside the belt closes the gap between independently
  // moving legs, even on the short coats and during the high step.
  const rows = [
    [0.864, 0.141, 0.109],
    [0.865, 0.159, 0.122],
    [0.87, 0.171, 0.129],
    [0.889, 0.194, 0.144],
    [0.913, 0.219, 0.164],
    [0.945, 0.226, 0.177],
    [0.981, 0.227, 0.184],
    [1.041, 0.209, 0.169],
    [1.071, 0.172, 0.132],
  ]
  cloth(
    g,
    pants,
    32,
    rows.length - 1,
    (u, t, i, j) => {
      const [y, w, d] = rows[j],
        a = tau * u
      return v(w * Math.sin(a), y - 0.008 * Math.sin(a) ** 2, 0.008 + d * Math.cos(a))
    },
    { wrapU: true },
  )
  seam(
    g,
    pants,
    rows.slice(2, 7).map(([y, w, d]) => v(0.009, y, d + 0.008)),
    0.004,
    8,
  )
  bead(g, pants, v(0, 0.866, 0.008), 0.158, 0.009, 0.119, 'cloth')
}

export function belt(
  suit,
  { leather = chocolate, rim = brass, button = brass, y = 1.076, h = 0.074, width = 0.104 } = {},
) {
  const { g, point } = suit
  const rows = [
    [-0.47, 0.001],
    [-0.51, 0.012],
    [-0.47, 0.019],
    [-0.39, 0.022],
    [0, 0.023],
    [0.39, 0.022],
    [0.49, 0.018],
    [0.49, -0.006],
    [0, -0.008],
  ]
  cloth(
    g,
    leather,
    44,
    rows.length,
    (u, t, i, j) => point(tau * u, y + h * rows[j][0], rows[j][1]),
    { wrapU: true, wrapV: true },
    'leather',
  )
  for (const s of sides) {
    seam(
      g,
      leather,
      cycle(34, (a) => point(a, y + h * 0.376 * s, 0.023)),
      0.0023,
      38,
      'leather',
      true,
    )
    for (const a of [0.405, 1.94, 2.936]) {
      const tab = at(g, point(s * a, y, 0.021), s * a, 0.215)
      box(tab, a > 2 ? leather : boot, v(0, 0, 0), 0.026, h + 0.012, 0.014, 0.005)
      if (a < 1) bead(tab, button, v(0, 0.019, 0.009), 0.0056)
    }
  }
  const f = at(g, point(0, y, 0.029), 0, 0.26)
  box(f, leather, v(0, 0, 0), width, 0.071, 0.024, 0.009)
  frame(f, rim, width, 0.073, 0.013, 0.01)
  seam(f, rim, [v(-width * 0.51, 0, 0.023), v(-0.016, 0, 0.02), v(-0.004, 0, 0.012)], 0.0052, 5, 'gold')
  bead(f, button, v(0.013, 0, 0.014), 0.007)
  return f
}

export function pocket(
  suit,
  s,
  {
    a = 1.057,
    color = hide,
    flap = 0x98634a,
    metal = brass,
    h = 0.156,
    w = 0.167,
    y = 1.025,
    z = 0.064,
    kind = 'leather',
    tab = chocolate,
    roll = 0,
  } = {},
) {
  const b = at(suit.g, suit.point(s * a, y, z), s * (a - 0.216), 0.18, s * roll, 'utility pouch')
  box(b, color, v(0, 0, 0), w, h, 0.099, 0.033, kind, 3)
  box(b, color, v(0, -h * 0.062, 0.042), w * 0.91, h * 0.789, 0.042, 0.018, kind, 2)
  const cover = box(b, flap, v(0, h * 0.263, 0.051), w * 0.986, h * 0.549, 0.059, 0.024, kind, 3)
  const p = cover.geometry.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = (2 * p.getX(i)) / w,
      y = p.getY(i) / h
    p.setY(i, p.getY(i) + x * x * (0.007 - 0.022 * y))
    p.setZ(i, p.getZ(i) - x * x * 0.011 - 0.009 * y)
  }
  cover.geometry.computeVertexNormals()
  const lip = steps(8, (t) =>
    v(w * (t - 0.5) * 0.845, h * 0.029 + 0.009 * (2 * t - 1) ** 2, 0.079 - 0.009 * (2 * t - 1) ** 2),
  )
  seam(b, flap, lip, 0.004, 12, kind)
  const welt = [
    v(-0.391 * w, 0, 0.058),
    v(-0.381 * w, -0.298 * h, 0.059),
    v(-0.32 * w, -0.375 * h, 0.061),
    v(0, -0.399 * h, 0.062),
    v(0.32 * w, -0.375 * h, 0.061),
    v(0.381 * w, -0.298 * h, 0.059),
    v(0.391 * w, 0, 0.058),
  ]
  seam(b, flap, welt, 0.0029, 17, kind)
  box(b, tab, v(0, 0.008, 0.071), w * 0.208, h * 0.784, 0.02, 0.008, kind)
  frame(b, metal, 0.043, 0.047, 0.087, 0.0068)
  bead(b, metal, v(0, -0.029, 0.085), 0.0055, 0.006, 0.0038)
  return b
}

export function stud(g, c, p, r = 0.017, yaw = 0) {
  const f = at(g, p, yaw, 0.14)
  bead(f, copper, v(0, 0, 0), r, r, 0.007)
  bead(f, c, v(0, 0, 0.005), r * 0.89, r * 0.89, r * 0.49, 'gold', 10, 6)
}

export function tabs(suit, n, metal = brass, wide = 0.168) {
  const { g, point } = suit
  for (let i = 0; i < n; i++) {
    const y = 1.145 + i * 0.083
    for (const s of sides) {
      const a = s * (wide + 0.026 * i)
      stud(g, metal, point(a, y, 0.004), 0.015, a)
    }
  }
}

// Soft textiles curve along their length, with a rolled edge and lining.
// "surface" supplies the center of the material in the normal direction.
export function ribbon(
  g,
  c,
  surface,
  { length = 18, width = 7, kind = 'cloth', edge, trim, flip = false, depth = 0.012 } = {},
) {
  const row = [
    [0, 0.55],
    [0.038, 0],
    [0.16, 0],
    [0.35, 0],
    [0.5, 0],
    [0.65, 0],
    [0.84, 0],
    [0.962, 0],
    [1, 0.55],
    [0.93, 1],
    [0.5, 1],
    [0.07, 1],
  ]
  cloth(
    g,
    c,
    row.length,
    length,
    (u, t, i) => {
      const [q, h] = row[i]
      const p = surface(q, t, -depth * h)
      p.value = h === 1 ? 0.58 : 1
      return p
    },
    { wrapU: true, flip },
    kind,
  )
  for (const q of edge ? [0, 1] : []) {
    seam(
      g,
      edge,
      steps(length, (t) => surface(q, t, -depth * 0.5)),
      depth * 0.38,
      length + 4,
      kind,
    )
  }
  if (trim)
    seam(
      g,
      trim,
      steps(width, (q) => surface(q, 0.044, 0.001)),
      0.0043,
      width + 3,
      'gold',
    )
}

export function strap(
  suit,
  {
    s = 1,
    c = hide,
    metal = brass,
    angle = 1.72,
    start = -0.988,
    y = 0.997,
    h = 0.452,
    lift = 0.031,
    buckle = 0.598,
  } = {},
) {
  const { g, point } = suit
  const surface = (u, t, d = 0) =>
    point(
      s * (start + angle * t + (u - 0.5) * 0.196),
      y + h * t - (u - 0.5) * 0.04,
      lift + d + 0.003 * Math.sin(u * Math.PI),
    )
  ribbon(g, c, surface, { kind: 'leather', edge: chocolate, flip: s < 0, length: 21 })
  const a = s * (start + angle * buckle)
  const slide = at(g, surface(0.5, buckle, 0.009), a, 0.05, -s * 0.735)
  frame(slide, metal, 0.066, 0.046, 0.008, 0.007)
  // Fold the leather around the crossbar so the clasp sits on both edges.
  box(slide, c, v(0, 0, -0.004), 0.048, 0.029, 0.028, 0.004, 'leather')
  return surface
}

// Enamel appliqués carry a shallow bevel that catches a single clean
// highlight even when a crest is only a few pixels across.
export function emblem(g, c, outline, z, kind = 'gold', bevel = 0.003, depth = 0.006) {
  const shape = new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y)))
  const raw = new T.ExtrudeGeometry(shape, {
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: bevel,
    bevelThickness: bevel,
    depth,
    steps: 1,
  })
  raw.deleteAttribute('uv')
  const m = piece(g, mergeVertices(raw, 1e-6), color(c), kind, typeof c === 'string' ? c : null)
  m.position.z = z
  return m
}
