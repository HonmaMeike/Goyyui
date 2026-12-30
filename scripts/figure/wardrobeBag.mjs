import * as T from 'three'
import { gold, v, mix, drape, pill, group, casework, cord, bezel, steps } from './wardrobeTools.mjs'

const hide = 0x70473b,
  gusset = 0x43272c,
  welt = 0x955d4e,
  thread = 0xce9177

// A folded tab rolls over the rounded lid. The short side of the tab
// flares at the fold, while the long edge curves towards the clasp.
function flap(g) {
  const path = [
    [-0.07, 0.016],
    [-0.074, 0.067],
    [-0.069, 0.093],
    [-0.056, 0.112],
    [-0.019, 0.121],
    [0.035, 0.12],
    [0.063, 0.116],
    [0.08, 0.105],
    [0.089, 0.088],
    [0.095, 0.059],
    [0.099, 0.029],
    [0.098, 0.018],
    [0.095, 0.013],
    [0.089, 0.009],
    [0.081, 0.013],
    [0.079, 0.018],
    [0.079, 0.052],
    [0.074, 0.078],
    [0.058, 0.094],
    [0.022, 0.102],
    [-0.039, 0.104],
    [-0.055, 0.086],
    [-0.055, 0.032],
  ]
  const outer = (x, j, lift = 0) => {
    const [z, y] = path[j]
    const front = Math.max(0, (z + 0.01) / 0.11)
    const corner = Math.min(1, Math.max(0, (0.065 - y) / 0.046)) * front
    return v(
      0.096 * x - 0.008 * x ** 5 * corner,
      y + corner * (0.016 * x ** 6 + 0.003 * x * x) + 0.006 * (1 - x ** 4) + lift * (1 - front),
      z - 0.006 * x ** 4 + 0.004 * front * Math.cos((x * Math.PI) / 2) + lift * front,
    )
  }
  drape(g, hide, 'leather', 16, path.length, (u, t, i, j) => outer(2 * u - 1, j), { wrapV: true, flip: true })
  for (const s of [-1, 1]) {
    const edge = path.map((_, i) => outer(s, i))
    cord(g, welt, 'leather', edge, 0.0045, 34, 6, true)
  }
  const edge = [
    ...[3, 4, 5, 6, 7, 8, 9].map((j) => outer(-0.937, j, 0.001)),
    ...steps(16, (u) => outer(1.763 * u - 0.8815, 10, 0.002)),
    ...[9, 8, 7, 6, 5, 4, 3].map((j) => outer(0.937, j, 0.001)),
  ]
  cord(g, gold, 'gold', edge, 0.0068, 48, 8)
  cord(
    g,
    welt,
    'leather',
    steps(20, (u) => outer(1.72 * u - 0.86, 9, 0.001)),
    0.0023,
    24,
    6,
  )
  for (const s of [-1, 1]) {
    const f = outer(0.887 * s, 10, 0.004)
    pill(g, gold, 'gold', f.x, f.y, f.z, 0.0063, 0.006, 0.004, 8, 5)
  }
  casework(g, gusset, 'leather', 0, -0.019, 0.089, 0.048, 0.129, 0.023, 0.008)
  casework(g, welt, 'leather', 0, -0.026, 0.099, 0.042, 0.119, 0.014, 0.006)
  const clasp = group(g, 'brass clasp', 0, 0.015, 0.114)
  bezel(clasp, gold, 'gold', 0.051, 0.065, 0.008, 0, 0.0092)
  pill(clasp, gold, 'gold', 0, -0.027, 0.002, 0.009, 0.015, 0.008, 8, 5)
  for (const y of [-0.032, -0.057]) pill(g, gusset, 'leather', 0, y, 0.106, 0.004, 0.005, 0.002, 8, 5)
  cord(g, gold, 'gold', [v(0, 0.001, 0.12), v(0, 0.014, 0.126), v(0, 0.02, 0.115)], 0.004, 5, 6)
  pill(g, gold, 'gold', 0, 0.016, 0.124, 0.004, 0.004, 0.004, 8, 5)
}

function satchel(parent) {
  // Rotate the parcel around the point where its shoulder belt ends.
  const hinge = group(parent, 'satchel', -0.257, 1.13, 0.171)
  const g = group(hinge, 'mail pouch', -0.044, -0.105, 0.022)
  g.rotation.set(0.06, -0.72, -0.253, 'ZXY')
  casework(g, gusset, 'leather', 0, 0, 0, 0.202, 0.221, 0.134, 0.039, 3)
  casework(g, hide, 'leather', 0, 0.003, -0.046, 0.206, 0.225, 0.06, 0.027)
  casework(g, hide, 'leather', 0, -0.006, 0.037, 0.202, 0.21, 0.088, 0.037, 3)
  const gussetSeam = group(g, 'stitched welt', 0, -0.006, 0.078)
  bezel(gussetSeam, welt, 'leather', 0.165, 0.18, 0.028, 0, 0.004)
  // Recessed saddle stitching pressed along the front gusset.
  const seam = [
    v(-0.075, 0.04, 0.082),
    v(-0.075, -0.049, 0.082),
    v(-0.065, -0.083, 0.082),
    v(-0.032, -0.085, 0.082),
    v(0.045, -0.085, 0.082),
    v(0.07, -0.075, 0.082),
    v(0.075, -0.04, 0.082),
    v(0.075, 0.04, 0.082),
  ]
  cord(g, thread, 'leather', seam, 0.0017, 32, 5)
  for (const s of [-1, 1]) {
    const side = group(g, 'folded side', 0.099 * s, 0, -0.009)
    side.rotation.y = Math.PI * 0.5 * s
    casework(side, hide, 'leather', 0, 0, 0, 0.068, 0.178, 0.017, 0.008)
    casework(side, gusset, 'leather', 0, 0.018, 0.006, 0.051, 0.118, 0.013, 0.006)
    pill(side, gold, 'gold', 0, 0.051, 0.014, 0.009, 0.009, 0.004, 8, 5)
  }
  flap(g)
}

function strap(g, coat, back) {
  // Wrap the two halves of the cross-body strap along the coat itself.
  const surface = (u, t, lift = 0) => {
    const y = back ? mix(1.061, 1.421, t) : mix(1.092, 1.444, t)
    const edge = u * 0.018
    const a = back ? -1.547 - 2.28 * t - u * 0.065 : -1.042 + 1.494 * t + u * 0.095
    const p = coat(a, y - edge, 0.019 + lift)
    const approach = Math.max(0, 1 - t * 8) ** 2
    p.z += approach * (back ? 0.104 : 0.02)
    p.x -= approach * (back ? 0.021 : 0.018)
    return p
  }
  const cross = [
    [-1, -0.004],
    [-0.95, 0],
    [-0.79, 0.002],
    [0, 0.004],
    [0.79, 0.002],
    [0.95, 0],
    [1, -0.004],
    [0.844, -0.01],
    [0, -0.012],
    [-0.844, -0.01],
  ]
  drape(
    g,
    hide,
    'leather',
    cross.length,
    30,
    (_, t, i) => {
      const [u, z] = cross[i]
      return surface(u, t, z)
    },
    { wrapU: true, flip: back },
  )
  for (const s of [-1, 1]) {
    cord(
      g,
      gusset,
      'leather',
      steps(21, (t) => surface(s * 0.972, t, -0.004)),
      0.0031,
      30,
      5,
    )
    cord(
      g,
      thread,
      'leather',
      steps(21, (t) => surface(s * 0.754, t, 0.001)),
      0.0012,
      30,
      5,
    )
  }
  if (!back) {
    const p = surface(0, 0.436, 0.013)
    const x = surface(0.5, 0.425).sub(surface(-0.5, 0.425)).normalize()
    const y = surface(0, 0.44).sub(surface(0, 0.41)).normalize()
    const z = new T.Vector3().crossVectors(x, y).normalize()
    x.crossVectors(y, z)
    const ring = group(g, 'strap slide', ...p.toArray())
    ring.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z))
    bezel(ring, gold, 'gold', 0.063, 0.045, 0.007, 0, 0.0073)
    casework(ring, gusset, 'leather', 0, 0, -0.004, 0.05, 0.031, 0.015, 0.007, 1)
    cord(
      ring,
      gold,
      'gold',
      [v(-0.026, -0.006, 0.003), v(0, -0.007, 0.006), v(0.024, -0.006, 0.003)],
      0.0054,
      6,
      6,
    )
    for (const y of [-0.042, -0.059]) {
      const p = surface(0, 0.436 + 1.91 * y, 0.005)
      pill(g, gusset, 'leather', p.x, p.y, p.z, 0.0038, 0.004, 0.0035, 7, 4)
    }
  }
}

export function bag(torso, coat) {
  satchel(torso)
  strap(torso, coat, false)
  strap(torso, coat, true)
}
