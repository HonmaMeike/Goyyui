import * as T from 'three'
import {
  gold,
  tau,
  navy,
  midnight,
  wool,
  v,
  mix,
  bell,
  drape,
  pill,
  steps,
  cord,
  group,
  anchor,
} from './wardrobeTools.mjs'

const porcelain = new T.Color(wool)
const silk = new T.Color(navy)
const reverse = new T.Color(midnight)

// Discrete thread boundaries sit close together in the parameterisation.
// Each stripe winds all the way around the returned loop rather than
// ending at its silhouette. The selvedge rolls over to a darker lining.
const weave = [
  [-1, 0.7],
  [-0.96, 1],
  [-0.81, 1],
  [-0.61, 1],
  [-0.598, 2],
  [-0.456, 2],
  [-0.31, 2],
  [-0.298, 1],
  [-0.149, 1],
  [0, 1],
  [0.149, 1],
  [0.298, 1],
  [0.31, 2],
  [0.456, 2],
  [0.598, 2],
  [0.61, 1],
  [0.81, 1],
  [0.96, 1],
  [1, 0.7],
  [0.97, 0],
  [0.75, 0],
  [0.32, 0],
  [0, 0],
  [-0.32, 0],
  [-0.75, 0],
  [-0.97, 0],
]
function loop(g, s) {
  const surface = (u, t, band = 1) => {
    const theta = u * tau
    const w = (1 - Math.cos(theta)) / 2
    const forward = Math.sin(theta)
    const tension = bell((t + 0.046) / 0.268) * (1 - w)
    const x = 0.007 + 0.192 * w + 0.018 * t * w - 0.029 * t ** 4 * w ** 2 + 0.002 * forward
    const spread = mix(0.024, 0.088, Math.sin(Math.pow(w, 0.89) * 1.97))
    const y =
      1.492 + 0.021 * Math.sin(3.65 * w) - 0.003 * w + t * spread - 0.003 * t * t * w + 0.005 * s * forward
    const lining = band === 0 ? 0.012 : band === 0.7 ? 0.006 : 0
    const width = 0.031 + 0.045 * bell((w - 0.65) / 0.5) - lining
    const rib = 0.0027 * bell((Math.abs(t) - 0.457) / 0.142)
    const z =
      0.253 -
      0.042 * w +
      forward * (width + rib - 0.019 * t * t + 0.016 * tension - 0.012 * bell((t + 0.46) / 0.17) * (1 - w))
    const p = v(s * (x + lining * Math.cos(theta)), y, z)
    const gloss = 0.81 + 0.32 * bell((t - 0.17) / 0.25) + 0.18 * bell((t + 0.7) / 0.16)
    p.rgb =
      band === 0
        ? reverse
        : band === 2
          ? porcelain.clone().multiplyScalar(0.81 + 0.19 * w)
          : silk.clone().multiplyScalar(gloss)
    return p
  }
  drape(g, 0xffffff, 'velvet', 42, weave.length, (u, _, i, j) => surface(u, ...weave[j]), {
    wrapU: true,
    wrapV: true,
    flip: s < 0,
  })
  for (const edge of [-0.974, 0.974]) {
    cord(
      g,
      0x514987,
      'velvet',
      steps(31, (t) => surface((t * 31) / 32, edge)),
      0.0029,
      41,
      6,
      true,
    )
  }
}

// A broad tail with one central stripe, tapered at the knot and curved
// forwards over the lapels. The dark underside closes over the lower edge.
const tailWidth = [
  [-1, 0],
  [-0.957, 1],
  [-0.727, 1],
  [-0.484, 1],
  [-0.291, 1],
  [-0.278, 2],
  [-0.126, 2],
  [0, 2],
  [0.126, 2],
  [0.278, 2],
  [0.291, 1],
  [0.484, 1],
  [0.727, 1],
  [0.957, 1],
  [1, 0],
]
const tailPath = [
  [0, 0],
  [0.12, 0],
  [0.26, 0],
  [0.43, 0],
  [0.56, 0],
  [0.68, 0],
  [0.81, 0],
  [0.955, 0],
  [0.988, 0.002],
  [1, 0.006],
  [0.986, 0.011],
  [0.918, 0.012],
  [0.715, 0.012],
  [0.491, 0.012],
  [0.25, 0.012],
  [0.095, 0.012],
  [0.005, 0.01],
]
function tail(g, s) {
  // The two visible faces meet along the folded hem.
  const surface = (t, j, band = 1) => {
    const [f, depth] = tailPath[j]
    const w = mix(0.037, 0.071, Math.sin(f * 1.81))
    const x = 0.009 + 0.087 * f + w * t + 0.018 * Math.sin(0.96 * Math.PI * f) - 0.013 * t ** 3 * f ** 5
    const y = 1.495 - 0.179 * f + 0.041 * t * f + 0.015 * t ** 4 * f ** 4
    const z =
      0.234 +
      0.025 * f +
      0.029 * Math.sin(f * 2.88) -
      0.024 * t * f -
      0.015 * t * t +
      0.006 * Math.cos(5 * t) -
      depth -
      0.003 * t ** 4
    const p = v(x * s, y, z)
    p.rgb =
      j > 9 || !band
        ? reverse
        : band === 2
          ? porcelain
          : silk.clone().multiplyScalar(0.98 - 0.16 * Math.cos(6 * t) - 0.16 * Math.cos(f * Math.PI))
    return p
  }
  drape(
    g,
    0xffffff,
    'velvet',
    tailWidth.length - 1,
    tailPath.length,
    (u, _, i, j) => {
      const [t, band] = tailWidth[i]
      return surface(t, j, band)
    },
    { wrapV: true, flip: s > 0 },
  )
  for (const edge of [-1, 1]) {
    const seam = steps(9, (_, j) => surface(edge, j).add(v(0, 0, -0.005)))
    cord(g, 0x383569, 'velvet', seam, 0.0061, 16, 7)
  }
  cord(
    g,
    0x504780,
    'velvet',
    steps(16, (t) => surface(t * 2 - 1, 9)),
    0.0024,
    18,
    6,
  )
}

export function bow(parent) {
  const g = group(parent, 'knotted silk')
  for (const s of [-1, 1]) {
    tail(g, s)
    loop(g, s)
  }
  pill(g, midnight, 'velvet', 0, 1.496, 0.246, 0.053, 0.055, 0.054, 20, 12)
  const clasp = group(g, 'anchor clasp', 0, 1.502, 0.301)
  clasp.rotation.x = -0.137
  pill(clasp, gold, 'gold', 0, 0, -0.013, 0.053, 0.046, 0.012, 18, 8)
  pill(clasp, midnight, 'velvet', 0, 0, -0.008, 0.044, 0.037, 0.009, 16, 7)
  // A raised bezel casts the small relief shadow around the brass anchor.
  cord(
    clasp,
    gold,
    'gold',
    steps(23, (t) => v(0.048 * Math.sin((t * tau * 23) / 24), 0.042 * Math.cos((t * tau * 23) / 24), -0.008)),
    0.0043,
    30,
    6,
    true,
  )
  anchor(clasp, 0.064, 'gold', 1.54)
}
