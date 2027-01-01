import * as T from 'three'
import { Foundry, ink, iron, slate, deep, brass, gilt } from './leviathanMetal.js'

const { min, max, sin, cos, PI } = Math
const vec = () => new T.Vector3()
const path = Array.from({ length: 7 }, vec)
const from = vec(),
  to = vec(),
  x = vec(),
  y = vec(),
  z = vec(),
  thickness = vec()
const basis = new T.Matrix4()

// Each entry is a pair of arms. The shoulder seam is buried in the
// mantle. Forward coils enter the sea, rear coils rise in silhouette.
const limbs = [
  [
    [1.75, 1.24, 0.71],
    [4.33, 1.73, 1.28],
    [6.41, 3.66, 1.81],
    [8.36, 7.21, 2.14],
    [8.72, 10.83, 1.54],
    [6.97, 11.79, 1.32],
    [6.03, 10.31, 1.78],
  ],
  [
    [1.79, 1.39, 1.93],
    [3.91, 2.64, 3.59],
    [5.48, 3.13, 4.37],
    [7.34, 2.69, 5.47],
    [8.71, 1.33, 5.63],
    [8.77, -0.17, 5.6],
    [8.38, -2.47, 5.5],
  ],
  [
    [1.32, 0.49, -1.52],
    [4.47, 0.05, -2.71],
    [7.26, 1.09, -2.81],
    [9.53, 3.66, -2.17],
    [11.86, 4.47, -1.89],
    [13.26, 3.16, -1.61],
    [12.22, 1.1, -1.23],
  ],
  [
    [1.49, 0.63, -1.44],
    [3.26, 3.26, -3.72],
    [5.03, 5.12, -4.11],
    [4.71, 7.07, -4.32],
    [4.58, 9.53, -3.41],
    [5.24, 11.31, -3.24],
    [6.6, 12.47, -3],
  ],
  [
    [1.18, 0.28, 1.94],
    [2.71, 0.89, 3.46],
    [3.64, 1.46, 4.27],
    [4.83, 1.33, 5.29],
    [5.87, 0.81, 6.29],
    [6.68, -0.34, 6.8],
    [7.04, -2.6, 6.1],
  ],
]

export function rigArms(m, lite) {
  const b = new Foundry(lite)
  const n = lite ? 6 : 8
  // The barrel extends past both pivots so the elbow still closes in a
  // tight bend, with a brass guard band and a recessed locking dog.
  b.lathe(
    iron,
    0,
    0,
    0,
    lite
      ? [
          [0.59, -0.49],
          [0.86, 0.08, ink],
          [1.09, 0.23, gilt],
          [1.01, 0.36, slate],
          [1.054, 0.88, deep],
          [0.64, 1.18, ink],
        ]
      : [
          [0.67, -0.57],
          [0.81, 0.04, ink],
          [1, 0.154, brass],
          [1.1, 0.24, gilt],
          [0.99, 0.34, slate],
          [1.034, 0.87, deep],
          [0.81, 1.06, iron],
          [0.42, 1.23, ink],
        ],
    n,
  )
  const arms = []
  for (let i = 0; i < limbs.length; i++) {
    for (const s of [-1, 1]) {
      const steps = (i === 0 ? 17 : i === 1 ? 10 : 12) - (lite ? 3 : 0)
      arms.push({ i, s, steps, tip: vec(), foam: vec(), scale: [0.98, 1.13, 0.93, 0.74, 0.53][i] })
    }
  }
  const mesh = b.build(
    m.root,
    m.uniforms,
    arms.reduce((acc, a) => acc + a.steps, 0),
  )
  let index = 0
  const variation = new T.Color()
  for (const arm of arms) {
    for (let j = 0; j < arm.steps; j++) {
      variation.setRGB(j % 2, j % 3 === 1 ? 1 : 0, j === arm.steps - 1 ? 1 : 0)
      mesh.setColorAt(index++, variation)
    }
  }
  m.arms = arms
  m.links = mesh
}

// Cubic interpolation of six pose intervals, without allocating a new
// Curve or recomputing its arc-length cache on every animation frame.
function spine(p, t) {
  const j = min(5, Math.floor(t))
  const u = t - j,
    u2 = u * u,
    u3 = u2 * u
  p.copy(path[max(0, j - 1)])
    .multiplyScalar(-0.5 * u3 + u2 - 0.5 * u)
    .addScaledVector(path[j], 1.5 * u3 - 2.5 * u2 + 1)
    .addScaledVector(path[j + 1], -1.5 * u3 + 2 * u2 + 0.5 * u)
    .addScaledVector(path[min(6, j + 2)], 0.5 * u3 - 0.5 * u2)
}

function attackPose(s, target, draw, lunge, dodged) {
  const sweep = sin(lunge * PI)
  // The tip contacts the selected car even at maximum consist length.
  for (let i = 2; i <= 6; i++) {
    const k = (i - 1) / 5
    const p = path[i]
    p.x += s * 1.21 * draw * k
    p.y += draw * k * 1.74
    p.z -= draw * k * 2.49
    p.lerp(
      to.set(
        target * k + s * (1 - k) * (4.3 + 4.83 * k),
        1.73 + sin(PI * k) * 6.91,
        -8.71 * (1 - k) + (dodged ? 2.11 * k : 0),
      ),
      lunge,
    )
    p.y += 2.9 * sweep * k
  }
}

export function flex(m, pose) {
  const { t, rage, unseal, fall, charge, attack, strike, relax } = pose
  let index = 0
  for (const arm of m.arms) {
    const { i, s, steps, scale, tip, foam } = arm
    const a = t * (0.87 + 0.13 * i) + s * 1.32 + 1.53 * i
    const wave = i === 0 || i === 3
    const heavy = attack?.type === 'lance' ? attack : strike?.type === 'lance' ? strike : null
    const stab = heavy && i === 0 && s === (heavy.x < 0 ? -1 : 1)
    const raise = attack?.type === 'storm' ? charge : attack?.type === 'toll' ? 0.37 * charge : 0
    for (let j = 0; j <= 6; j++) {
      const [X, Y, Z] = limbs[i][j]
      const f = j / 6,
        k = f * f
      const p = path[j]
      p.set(
        s * (X + sin(a + j * 0.71) * 0.86 * f + rage * 0.46 * f),
        Y + (wave ? 1 : 0.52) * cos(a + j * 0.66) * f + unseal * (wave ? -1.03 : 1.17) * f,
        Z + sin(1.34 * a + 0.76 * j) * 1.16 * f,
      )
      if (i === 0) p.y += 1.66 * raise * k
      if (i === 2) p.y += (1.51 * rage + 3.61 * raise) * k
      if (i === 1 || i === 4) p.y += 1.26 * raise * sin(PI * f)
      p.applyMatrix4(m.frame.matrixWorld)
      if (fall) p.y -= k * fall * 3.12
    }
    if (stab) {
      const release = heavy === strike
      const draw = release ? 0 : sin(PI * charge)
      const lunge = release ? relax : T.MathUtils.smoothstep(charge, 0.66, 1)
      attackPose(s, heavy.x, draw, lunge, heavy.dodged || heavy.dodge === 2)
    }
    foam.y = -99
    // Transport the transverse axis down each arm. Adjacent scales turn
    // continuously, even through vertical sections of a hooked tip.
    y.set(0, 0.24, 1)
    from.copy(path[0])
    for (let j = 0; j < steps; j++) {
      const u = j / steps
      spine(to, (6 * (j + 1)) / steps)
      z.subVectors(to, from)
      const length = z.length()
      z.normalize()
      x.crossVectors(y, z).normalize()
      y.crossVectors(z, x).normalize()
      const r = scale * (i === 1 || i === 4 ? 1 - 0.45 * u : 1 - 0.21 * u - 0.56 * u * u)
      basis
        .makeBasis(x, y, z)
        .scale(thickness.set(r, r, length))
        .setPosition(from)
      m.links.setMatrixAt(index++, basis)
      if (from.y >= -1.28 && to.y < -1.28) foam.lerpVectors(from, to, (-1.28 - from.y) / (to.y - from.y))
      from.copy(to)
    }
    tip.copy(to)
  }
  m.links.instanceMatrix.needsUpdate = true
}
