import { band, joint, loft, navy, white } from './limbsClay.mjs'
import { boot } from './limbsBoot.mjs'
import { leftGlove, rightGlove } from './limbsHands.mjs'
import { poseLimbs } from '../../src/figure/pose.js'

function leg(body, s, id) {
  const thigh = joint(body, 'thigh' + id, s * 0.115, 0.955, 0)
  const knee = joint(thigh, 'knee' + id, s * 0.003, -0.295, 0.022)
  const foot = joint(knee, 'boot' + id, s * 0.024, -0.345, -0.024)
  const hosiery = 0xfff3fb
  // Both halves meet on the same tangent sphere. The spherical returns
  // are hidden when straight and become the kneecap when the leg bends.
  const cap = Array.from({ length: 10 }, (_, i) => {
    const a = (9 - i) * 0.171
    return [-0.091 * Math.sin(a), 0.091 * Math.cos(a)]
  })
  loft(
    thigh,
    hosiery,
    'cloth',
    [
      ...cap,
      [0.018, 0.091, 0.092],
      [0.047, 0.092, 0.099],
      [0.083, 0.095, 0.108],
      [0.134, 0.101, 0.118],
      [0.18, 0.104, 0.13],
      [0.23, 0.106, 0.134],
      [0.273, 0.104, 0.135],
      [0.304, 0.1, 0.124],
      [0.332, 0.089, 0.104],
    ],
    28,
    ([x, y, z]) => [x + 0.003 * s, y - 0.295, z + 0.022 - 0.038 * Math.max(0, y / 0.3) ** 1.45],
  )
  // Offset the calf peak backwards with a slight outward bow. Both sides
  // return to a narrower ankle just beneath the rolled boot cuff.
  loft(
    knee,
    hosiery,
    'cloth',
    [
      [-0.336, 0.065, 0.068],
      [-0.309, 0.071, 0.077],
      [-0.282, 0.077, 0.087],
      [-0.25, 0.085, 0.094],
      [-0.221, 0.09, 0.099],
      [-0.184, 0.094, 0.105],
      [-0.154, 0.095, 0.107],
      [-0.123, 0.093, 0.107],
      [-0.094, 0.091, 0.104],
      [-0.068, 0.09, 0.099],
      [-0.047, 0.09, 0.096],
      [-0.024, 0.091, 0.093],
      ...cap.map(([y, r]) => [-y, r]).reverse(),
    ],
    28,
    ([x, y, z]) => {
      const t = Math.max(0, -y / 0.34)
      const b = t * t * (3 - 2 * t)
      return [
        x + s * (0.024 * b + 0.006 * Math.sin(Math.PI * b)),
        y,
        z - 0.026 * b - 0.021 * Math.sin(Math.PI * b),
      ]
    },
  )
  const shoe = joint(foot, '', 0, -0.315, 0)
  boot(shoe, s)
}

function arm(body, s, id) {
  const shoulder = joint(body, 'arm' + id, s * 0.255, 1.392, 0)
  const elbow = joint(shoulder, 'elbow' + id, 0, -0.214, 0)
  const hand = joint(elbow, 'hand' + id, 0, -0.184, 0)
  // Vary the depth and obliquity of the compressed folds around the elbow.
  // Keep them in the sleeve surface rather than adding separate ridges.
  const sleeve = joint(shoulder, 'sleeve' + id)
  const fore = joint(elbow, 'fore' + id)
  const cuff = joint(elbow, 'cuff' + id)
  const fold = (x, y, z, a, t) => {
    const side = Math.sin(a) * 0.54 + s * Math.cos(a) * 0.46
    const line = t + 0.012 * side + 0.007 * Math.sin(a * 3)
    const gauss = (d, w) => Math.exp(-(d * d) / (w * w))
    const r =
      1 +
      (0.022 * gauss(line + 0.005, 0.012) -
        0.038 * gauss(line - 0.011, 0.008) +
        0.029 * gauss(line - 0.027, 0.016) -
        0.025 * gauss(line - 0.05, 0.009)) *
        (1 + side) *
        0.65
    return [x * r, y, z * r]
  }
  // Shorten the two facing returns on the raised arm. The salute stretches
  // the sleeve lengthwise, while the bent elbow keeps a circular silhouette.
  const roundCap = (y) => (s < 0 ? 0.68 * y : y)
  loft(
    sleeve,
    white,
    'cloth',
    [
      [-0.296, 0.006],
      [-0.291, 0.027],
      [-0.281, 0.047],
      [-0.264, 0.065],
      [-0.246, 0.075],
      [-0.231, 0.08],
      [-0.215, 0.081],
      [-0.204, 0.083],
      [-0.194, 0.083],
      [-0.184, 0.084],
      [-0.172, 0.085],
      [-0.16, 0.086],
      [-0.146, 0.087],
      [-0.127, 0.088],
      [-0.103, 0.09],
      [-0.072, 0.092],
      [-0.042, 0.092],
      [-0.01, 0.091],
      [0.017, 0.089],
      [0.039, 0.081],
      [0.055, 0.07],
      [0.067, 0.049],
      [0.073, 0.022],
    ],
    26,
    ([x, y, z], a) => fold(x, y < -0.214 ? roundCap(y + 0.214) - 0.214 : y, z, a, y + 0.214),
  )
  loft(
    fore,
    white,
    'cloth',
    [
      [-0.173, 0.062],
      [-0.143, 0.078],
      [-0.121, 0.081],
      [-0.097, 0.084],
      [-0.072, 0.084],
      [-0.054, 0.084],
      [-0.041, 0.084],
      [-0.03, 0.084],
      [-0.017, 0.083],
      [-0.006, 0.082],
      [0.006, 0.082],
      [0.018, 0.08],
      [0.035, 0.074],
      [0.051, 0.064],
      [0.069, 0.045],
      [0.078, 0.025],
      [0.082, 0.004],
    ],
    26,
    ([x, y, z], a) => fold(x, y > 0 ? roundCap(y) : y, z, a, -y - 0.018),
  )
  // Wide turned-back cuffs, inset indigo tape and a fine line of binding.
  loft(
    cuff,
    white,
    'cloth',
    [
      [-0.153, 0.063],
      [-0.179, 0.068],
      [-0.187, 0.072],
      [-0.19, 0.081],
      [-0.19, 0.095],
      [-0.188, 0.101],
      [-0.182, 0.106],
      [-0.172, 0.107],
      [-0.117, 0.106],
      [-0.073, 0.105],
      [-0.064, 0.103],
      [-0.06, 0.099],
      [-0.058, 0.091],
      [-0.059, 0.079],
      [-0.061, 0.07],
    ],
    28,
  )
  band(cuff, navy, 'velvet', 0.109, -0.128, 0.038, 0.004, 28)
  band(cuff, 0x4d488b, 'velvet', 0.1095, -0.112, 0.004, 0.001, 28)
  band(cuff, 0xf3e4ed, 'cloth', 0.106, -0.074, 0.005, 0.0015, 26)
  loft(
    cuff,
    0xe8d9e7,
    'cloth',
    [
      [-0.205, 0.049],
      [-0.201, 0.055],
      [-0.183, 0.06],
      [-0.139, 0.062],
    ],
    20,
  )
  if (s < 0) leftGlove(hand)
  else rightGlove(hand)
}

export function limbs(body) {
  for (const s of [-1, 1]) {
    const id = s < 0 ? 'L' : 'R'
    arm(body, s, id)
    leg(body, s, id)
  }
  poseLimbs(body, 0)
}
