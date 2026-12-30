import * as T from 'three'
import {
  wool,
  navy,
  midnight,
  gold,
  tau,
  v,
  steps,
  bell,
  mix,
  drape,
  pill,
  cord,
  group,
  anchor,
} from './wardrobeTools.mjs'

// Polar coordinates on the capelet. The outer edge lifts over the upper
// arms, then dips across the shoulder blades. The two shoulder panels have
// their own pivots so they can follow the lifted arm during a salute.
function mantle(angle, t, offset = 0) {
  const x = Math.sin(angle),
    z = Math.cos(angle)
  const sweep = x ** 4
  const bottom = 1.287 + 0.093 * sweep + Math.max(0, z) * 0.019
  const y = mix(bottom, 1.556, t) + sweep * Math.sin(t * Math.PI) * 0.014
  const folds = 0.003 * Math.sin(11 * angle + 1.34 * t) * (1 - t)
  const w = mix(0.39, 0.119, t ** 1.66)
  const d = mix(0.238 + Math.max(0, -z) * 0.035, 0.102, t ** 1.66)
  return v((w + offset + folds) * x, y + offset * 0.47, (d + offset + folds) * z - 0.018 * (1 - t))
}

function patch(g, s, point) {
  const a = 1.149 * s,
    t = 0.367
  const surface = (u, v, d = 0) => point(a + u * 0.243, t + v * 0.238, d)
  const contour = [
    [-0.86, 0.097],
    [-0.77, 0.534],
    [-0.53, 0.844],
    [0, 0.986],
    [0.53, 0.844],
    [0.77, 0.534],
    [0.86, 0.097],
    [0.88, -0.472],
    [0.806, -0.682],
    [0, -1.019],
    [-0.806, -0.682],
    [-0.88, -0.472],
  ]
  const rim = contour.map(([u, v]) => surface(u, v, 0.011))
  const shape = new T.CatmullRomCurve3(
    contour.map(([x, y]) => v(x, y, 0)),
    true,
  )
  drape(
    g,
    navy,
    'velvet',
    32,
    5,
    (u, v) => {
      const q = shape.getPoint(u)
      return surface(q.x * (1 - v * 0.999), q.y * (1 - v * 0.999), 0.009 + v * 0.004)
    },
    { wrapU: true, flip: true },
  )
  cord(g, gold, 'gold', rim, 0.0057, 32, 6, true)
  const center = surface(0, 0, 0.015)
  const x = surface(0.5, 0).sub(surface(-0.5, 0)).normalize()
  const y = surface(0, 0.5).sub(surface(0, -0.5)).normalize()
  const n = new T.Vector3().crossVectors(x, y).normalize()
  x.crossVectors(y, n)
  const badge = group(g, 'epaulette', ...center.toArray())
  badge.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, n))
  anchor(badge, 0.042, 'gold', 1.18)
  for (const side of [-1, 1]) {
    const dot = surface(side * 0.65, 0.19, 0.013)
    pill(g, 0xffe6a4, 'gold', dot.x, dot.y, dot.z, 0.0048, 0.0048, 0.0048, 8, 5)
  }
}

function panel(parent, s) {
  const pivot = v(s * 0.255, s ? 1.392 : 0, 0)
  const g = s ? group(parent, s < 0 ? 'capeL' : 'capeR', ...pivot.toArray()) : parent
  const point = (a, t, extra = 0) => mantle(a, t, extra).sub(pivot)
  const start = s === 0 ? 2.158 : s * 0.394
  const end = s === 0 ? tau - 2.158 : s * 2.251
  const surface = (u, t, lift = 0) => {
    const corner = s * 0.031 * bell(t / 0.094) * bell(u / 0.08)
    const a = mix(start, end, u) + corner
    const seam = s ? -0.012 * bell((u - 1) / 0.065) : 0
    const p = point(a, t, lift + seam)
    // The pressed facing rounds off at the clasp and tucks into the collar.
    if (s) {
      p.y += 0.007 * bell(t / 0.089) * bell(u / 0.092)
      p.z -= 0.014 * bell(u / 0.131) * bell(t / 0.24)
    }
    return p
  }
  const hems = [
    [0.032, -0.016],
    [0.004, -0.012],
    [0, -0.003],
    [0.004, 0.004],
    [0.033, 0.006],
    [0.06, 0.003],
    [0.09, 0],
    [0.13, 0],
    [0.17, 0],
    [0.222, 0],
    [0.281, 0],
    [0.366, 0],
    [0.45, 0],
    [0.535, 0],
    [0.607, 0],
    [0.693, 0],
    [0.765, 0],
    [0.845, 0],
    [0.928, 0],
    [1, 0],
    [1, -0.019],
    [0.832, -0.021],
    [0.552, -0.019],
    [0.289, -0.02],
    [0.123, -0.02],
  ]
  drape(
    g,
    wool,
    'cloth',
    28,
    hems.length,
    (u, _, i, j) => {
      const [t, d] = hems[j]
      const p = surface(u, t, d)
      p.value = j > 19 ? 0.773 : 1
      return p
    },
    { wrapV: true, flip: s < 0 },
  )
  // Each panel can separate from its neighbour during the arm lift.
  // Close the facing at both cuts, including the ends of the piping.
  for (const u of [0, 1]) {
    drape(g, wool, 'cloth', 4, 13, (q, t) => surface(u, t, -0.01 + 0.01 * Math.cos(q * Math.PI)), {
      flip: (u === 0) !== s < 0,
    })
    for (const [t, r] of [
      [0.021, 0.0126],
      [0.138, 0.0041],
    ]) {
      const p = surface(u, t, 0.002)
      pill(g, gold, 'gold', p.x, p.y, p.z, r, r, r, 8, 5)
    }
  }
  const edge = steps(24, (t) => surface(t, 0.021, 0.002))
  cord(g, gold, 'gold', edge, 0.0126, 36, 8)
  cord(
    g,
    gold,
    'gold',
    steps(24, (u) => surface(u, 0.138, 0.002)),
    0.0041,
    34,
    6,
  )
  if (s) {
    cord(
      g,
      0xddbe4f,
      'gold',
      steps(9, (t) => surface(0.028 + 0.009 * Math.sin(t * Math.PI), 0.104 + t * 0.695, 0.003)),
      0.0036,
      14,
      6,
    )
    cord(
      g,
      wool,
      'cloth',
      steps(15, (t) => surface(0, t, -0.009)),
      0.011,
      22,
    )
    patch(g, s, point)
  }
}

export function cape(torso) {
  panel(torso, 0)
  panel(torso, -1)
  panel(torso, 1)
  const collar = [
    [0.022, -0.019],
    [0, -0.006],
    [0.018, 0.004],
    [0.069, 0.009],
    [0.155, 0.007],
    [0.32, 0.006],
    [0.534, 0.004],
    [0.728, 0.001],
    [0.901, 0.001],
    [1, 0],
    [0.983, -0.022],
    [0.513, -0.022],
  ]
  // A second, darker rolled sailor collar underneath the neck bow.
  const neck = (a, t, d = 0) => {
    const x = Math.sin(a),
      z = Math.cos(a)
    const y = 1.524 - 0.055 * Math.max(0, z) ** 4
    return v(
      x * (mix(0.212, 0.097, t) + d),
      mix(y, 1.613, t) + 0.32 * d,
      z * (mix(0.184, 0.101, t) + d) + 0.025 * Math.max(0, z) * (1 - t),
    )
  }
  drape(torso, midnight, 'velvet', 40, collar.length, (u, _, i, j) => neck(u * tau, ...collar[j]), {
    wrapU: true,
    wrapV: true,
  })
  cord(
    torso,
    gold,
    'gold',
    steps(39, (t) => neck((t * tau * 39) / 40, 0.314, 0.006)),
    0.0036,
    58,
    6,
    true,
  )
  cord(
    torso,
    navy,
    'velvet',
    steps(39, (t) => neck((t * tau * 39) / 40, 0.154, 0.009)),
    0.006,
    64,
    6,
    true,
  )
}
