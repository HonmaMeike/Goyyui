import { Quaternion, Vector3 } from 'three'
import { pivot } from '../tide/breakerRig.js'
import {
  Foundry,
  alloy,
  sides,
  turn,
  ink,
  iron,
  slate,
  edge,
  deep,
  ocean,
  enamel,
  old,
  brass,
  gilt,
  pearl,
  red,
  spark,
  amber,
  white,
  flame,
  lemon,
  echo,
} from './leviathanMetal.js'

const { sin, cos, PI } = Math
const down = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), PI / 2)
const up = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -PI / 2)
const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']

// Raised strokes are geometry, so the clock remains readable when offline,
// zoomed in or viewed without the device's Roman fonts.
function chapterRing(b, z) {
  for (let i = 0; i < 60; i++) {
    const a = PI / 2 - (i * turn) / 60
    const big = i % 5 === 0
    b.tick(big ? ink : old, 0, 0, z, a, big ? 1.78 : 1.85, 1.94, big ? 0.052 : 0.022)
    if (!big) continue
    const label = numerals[i / 5]
    const width = (l) => (l === 'I' ? 0.149 : 0.29)
    let x = -[...label].reduce((w, l) => w + width(l), 0) / 2
    const point = (u, v) => new Vector3(cos(a) * v + sin(a) * u, sin(a) * v - cos(a) * u, z)
    const stroke = (u, U, w) =>
      b.face(ink, point(u - w, 1.21), point(u + w, 1.21), point(U + w, 1.71), point(U - w, 1.71))
    for (const l of label) {
      const o = x + width(l) / 2
      if (l === 'I') stroke(o, o, 0.048)
      else {
        stroke(o + 0.082 * (l === 'X'), o - 0.102, 0.052)
        stroke(o - 0.082 * (l === 'X'), o + 0.102, 0.035)
      }
      x += width(l)
    }
  }
}

function gear(b, x, y, z, r, n, tone, spokes) {
  const k = (r * PI) / n
  b.ring(tone, x, y, z, r, r * 0.24, r * 0.2, b.lite ? n : n * 2)
  for (let i = 0; i < n; i++)
    b.tick(tone, x, y, z + 0.1 * r, (i * turn) / n, r * 0.96, r + k * 0.76, k * 0.52, k * 0.4, 0.2 * r)
  if (spokes) {
    for (let i = 0; i < 6; i++)
      b.tick(tone, x, y, z + 0.065 * r, (i * turn) / 6, 0, r * 0.86, r * 0.093, r * 0.06, 0.13 * r)
    b.disc(ink, x, y, z + 0.092 * r, 0.36 * r, 0.11 * r, 10)
    b.disc(gilt, x, y, z + 0.17 * r, 0.22 * r, 0.08 * r, 8)
  }
}

function clock(b, m) {
  const n = b.lite ? 24 : 48
  m.dial = b.joint(m.frame, 0, 10.91, 1.07)
  b.lathe(
    iron,
    0,
    0,
    0,
    [
      [0, -2.25],
      [1.98, -2.25],
      [2.38, -1.94, deep],
      [2.38, -0.38],
      [2.53, -0.31, brass],
      [2.53, 0.1, old],
      [2.35, 0.24, gilt],
      [2.24, 0.24],
      [2.16, 0.17],
      [2.08, 0.27, gilt],
      [2.03, 0.28, old],
      [1.99, 0.15, old],
      [0, 0.15, 0x4ffce72],
    ],
    n,
  )
  chapterRing(b, 0.174)
  b.lathe(
    brass,
    0,
    0,
    0,
    [
      [1.15, 0.184],
      [1.11, 0.184],
      [1.06, 0.18, 0xd5a568],
      [0, 0.18, 0x4ffed99],
    ],
    n,
  )
  for (let j = 0; j < 12; j++) {
    const a = (j * turn) / 12
    b.tick(old, 0, 0, 0.202, a, 0.46, j % 3 ? 0.78 : 0.99, 0.096, 0.01)
    b.tick(j % 3 ? pearl : flame, 0, 0, 0.275, a, 2.2, 2.36, 0.051, 0.04)
  }
  b.disc(ink, 0, 0, 0.37, 0.327, 0.43, 16)
  b.disc(gilt, 0, 0, 0.604, 0.241, 0.08, 12)
  b.disc(spark, 0, 0, 0.665, 0.152, 0.06, 10)
  // The crown wheel runs across the rear of the movement. Its escapement
  // advances through the teeth behind the side lanterns.
  m.wheel = b.joint(m.dial, 0, 0, -0.86)
  gear(b, 0, 0, 0, 2.81, b.lite ? 18 : 26, brass, false)
  for (let j = 0; j < 13; j++) {
    b.tick(ink, 0, 0, 0.305, (j * turn) / 13, 2.48, 2.74, 0.084, 0.13)
    b.tick(flame, 0, 0, 0.32, (j * turn) / 13, 2.56, 2.69, 0.038)
  }
  m.minute = b.joint(m.dial, 0, 0, 0.282)
  b.shield(ink, 1, 0, 0.053, [
    [0, -0.55],
    [0.105, -0.35],
    [0.1, 1.15],
    [0, 1.89],
    [-0.1, 1.15],
    [-0.105, -0.35],
  ])
  b.tick(pearl, 0, 0, 0.015, PI / 2, 0.45, 1.49, 0.038, 0.003)
  m.hour = b.joint(m.dial, 0, 0, 0.406)
  b.shield(ink, 1, 0, 0.084, [
    [0, -0.41],
    [0.215, 0.69],
    [0, 1.34],
    [-0.215, 0.69],
  ])
  b.tick(gilt, 0, 0, 0.017, PI / 2, 0.42, 0.84, 0.051, 0.01)
  m.second = b.joint(m.dial, 0, 0, 0.495)
  b.tick(red, 0, 0, 0, PI / 2, -0.78, 1.96, 0.039, 0.025, 0.045)
  b.ring(red, 0, -0.67, 0, 0.181, 0.06, 0.05, 10)
  b.on(m.dial)
  // A spring case and winding key on the back reward manual orbit.
  const rear = b.lite ? 12 : 22
  b.disc(ocean, 0, 0, -2.31, 1.83, 0.21, rear)
  b.ring(brass, 0, 0, -2.42, 1.68, 0.11, 0.14, rear)
  b.disc(ink, 0, 0, -2.48, 1.19, 0.28, rear)
  b.disc(gilt, 0, 0, -2.67, 0.83, 0.16, rear)
  for (const s of sides) b.ring(old, 0.41 * s, 0, -2.82, 0.456, 0.157, 0.32, 10)
}

function casting(b, m) {
  m.yoke = b.joint(m.frame, 0, 8.35, 1.46)
  b.pipe(iron, -2.6, 0.06, 0, 2.6, 0.06, 0, 0.16, 0.16, 8)
  b.ring(gilt, 0, 0.04, 0.34, 0.44, 0.145, 0.22, 14)
  for (const s of sides) b.pipe(gilt, s * 0.41, 0, 0, s * 0.65, 0, 0, 0.39)
  m.shell = []
  const bronze = 0x2de8742
  // A real hollow bell, including the dark return of the mouth. Six
  // foundry sectors mate precisely and later become free wreckage.
  const profile = [
    [0, 0.03],
    [0.58, 0.03],
    [0.97, 0.33],
    [1.22, 0.62, brass],
    [1.25, 0.73, gilt],
    [1.23, 0.79, old],
    [1.16, 0.79],
    [1.16, 0.91],
    [1.24, 0.94, gilt],
    [1.24, 1.03, old],
    [1.17, 1.06, brass],
    [1.22, 1.74, bronze],
    [1.36, 2.41, bronze],
    [1.51, 2.88, bronze],
    [1.64, 2.98, gilt],
    [1.69, 3.11, brass],
    [1.66, 3.17, old],
    [1.89, 3.43, bronze],
    [2.24, 3.68, gilt],
    [2.4, 3.79, brass],
    [2.4, 3.91, old],
    [2.28, 4.01, gilt],
    [2.03, 4.01, pearl],
    [1.96, 3.91, amber],
    [1.43, 3.26, old],
    [1.15, 2.47, 0x532327],
    [0, 2.47, ink],
  ]
  for (let i = 0; i < 6; i++) {
    const a = PI / 2 + (i * turn) / 6
    const node = b.joint(m.yoke, 0, 0, 0)
    m.shell.push(node)
    b.lathe(bronze, 0, 0, 0, profile, b.lite ? 3 : 7, a - PI / 6, PI / 3, down)
    // The inside ribs and a pair of lance-shaped chasings follow the
    // widening lip rather than projecting flat across the metal.
    const at = (offset, d, r) => new Vector3(cos(a + offset) * r, -d, sin(a + offset) * r)
    for (const s of sides) {
      // Close the cut faces down to the throat. These surfaces become
      // visible as the six castings separate in the final phase.
      const cut = [
        [0.58, 0.03, 0, 0.03],
        [1.18, 0.67, 0, 0.67],
        [1.15, 1.13, 0, 1.13],
        [1.33, 2.39, 0, 2.47],
        [1.61, 3.13, 1.43, 3.26],
        [2.37, 3.81, 1.96, 3.91],
        [2.28, 4.01, 2.03, 4.01],
      ]
      let prev
      for (const [r, d, ri, di] of cut) {
        const outer = at((s * PI) / 6, d, r),
          inner = at((s * PI) / 6, di, ri)
        if (prev) {
          if (s < 0) b.face(old, prev.inner, prev.outer, outer, inner)
          else b.face(old, prev.outer, prev.inner, inner, outer)
        }
        prev = { outer, inner }
      }
      for (const [r0, d0, r1, d1] of [
        [1.21, 1.08, 1.28, 1.74],
        [1.28, 1.74, 1.42, 2.42],
        [1.42, 2.42, 1.55, 2.88],
      ]) {
        const p = at(0.44 * s, d0, r0),
          q = at(0.44 * s, d1, r1)
        b.pipe(gilt, p.x, p.y, p.z, q.x, q.y, q.z, 0.049, 0.045, 4)
      }
      const p = at(0.43 * s, 3.46, 1.98),
        q = at(0.14 * s, 3.46, 1.98)
      b.face(old, at(0.28 * s, 3.21, 1.77), s > 0 ? p : q, at(0.28 * s, 3.65, 2.29), s > 0 ? q : p)
      if (!b.lite) {
        const r = at(0.28 * s, 3.46, 2.01),
          t = at(0.28 * s, 3.46, 2.08)
        b.pipe(pearl, r.x, r.y, r.z, t.x, t.y, t.z, 0.073, 0.048, 6)
      }
    }
    if (i) {
      const p = at(0, 1.25, 1.27),
        q = at(0.22, 1.87, 1.33),
        r = at(0, 2.64, 1.51),
        t = at(-0.22, 1.87, 1.33)
      b.face(old, p, q, r, t)
      b.face(gilt, at(0, 1.49, 1.3), at(0.116, 1.87, 1.38), at(0, 2.4, 1.5), at(-0.116, 1.87, 1.38))
    }
  }
  b.on(m.shell[0])
  // The suspended anchor matches the brass seal on the conductor's bell.
  m.seal = b.joint(m.shell[0], 0, -2.01, 1.34)
  b.ring(gilt, 0, 0.46, 0.085, 0.195, 0.073, 0.24, 12)
  b.pipe(pearl, 0, 0.36, 0.096, 0, -0.58, 0.238, 0.069, 0.091, 6)
  b.pipe(gilt, -0.28, 0.13, 0.098, 0.28, 0.13, 0.098, 0.048)
  for (const s of sides) {
    b.fin(
      gilt,
      s,
      [
        [0.004, -0.59, 0.21, 0.085, 0.11],
        [0.28, -0.44, 0.19, 0.093, 0.087],
        [0.42, -0.23, 0.13, 0.081, 0.076],
        [0.44, -0.03, 0.13, 0.01, 0.015],
      ],
      pearl,
    )
    b.shield(pearl, s, 0.17, 0.14, [
      [0.21, -0.21],
      [0.55, -0.29],
      [0.48, 0.019],
    ])
  }
  m.mark = pivot(m.seal, 0, 0, 0.27)
  m.tongue = b.joint(m.yoke, 0, -0.27, 0)
  b.lathe(
    gilt,
    0,
    0,
    0,
    [
      [0.14, 2.19],
      [0.14, 3.76],
      [0.25, 3.81, old],
      [0.31, 4.02, amber],
      [0.46, 4.18, brass],
      [0.47, 4.45],
      [0.39, 4.61, old],
      [0.25, 4.74, amber],
      [0, 4.96, white],
    ],
    b.lite ? 10 : 18,
    0,
    turn,
    down,
  )
  m.knell = pivot(m.tongue, 0, -4.7, 0)
}

function lantern(b, s, x, y, z, r, h) {
  // Four pierced lancets between the ribbed shoulders of a spire.
  b.lathe(
    deep,
    s * x,
    y,
    z,
    [
      [r * 1.18, -0.27 * h],
      [r * 1.13, 0],
      [r * 1.18, 0.058 * h, brass],
      [r, 0.11 * h],
      [r, 0.55 * h],
      [r * 1.23, 0.57 * h, gilt],
      [r * 1.31, 0.61 * h, old],
      [r * 0.71, 0.74 * h, ocean],
      [r * 0.35, 0.93 * h],
      [r * 0.24, 0.95 * h, gilt],
      [0, 1.18 * h, old],
    ],
    6,
    0,
    turn,
    up,
  )
  for (let j = 0; j < 4; j++) {
    const a = (j * PI) / 2
    const at = (X, Y, D = 1.03) =>
      new Vector3(s * x + r * (cos(a) * X + sin(a) * D), y + Y * h, z + r * (cos(a) * D - sin(a) * X))
    b.face(amber, at(-0.43, 0.16), at(0.43, 0.16), at(0.43, 0.37), at(-0.43, 0.37))
    b.face(spark, at(-0.43, 0.37), at(0.43, 0.37), at(0, 0.51))
    b.face(white, at(-0.09, 0.2, 1.11), at(0.09, 0.2, 1.11), at(0.09, 0.39, 1.11), at(-0.09, 0.39, 1.11))
  }
  for (const k of sides) {
    b.fin(
      brass,
      k,
      [
        [k * s * x + 0.94 * r, y + 0.53 * h, z + 0.51 * r, 0.14 * r, 0.23 * r],
        [k * s * x + 0.87 * r, y + 0.77 * h, z + 0.53 * r, 0.116 * r, 0.16 * r],
        [k * s * x + 0.84 * r, y + 0.941 * h, z + 0.53 * r, 0.012, 0.018],
      ],
      gilt,
    )
  }
}

function steeple(b, m) {
  m.cap = b.joint(m.frame, 0, 12.15, -2.07)
  b.lathe(
    deep,
    0,
    0,
    0,
    [
      [2.03, -0.82],
      [2.12, 0.19],
      [2.19, 0.31, brass],
      [1.5, 0.74, ocean],
      [0.95, 1.09, deep],
    ],
    10,
    0,
    turn,
    up,
  )
  lantern(b, 1, 0, 0.91, 0.33, 0.76, 2.84)
  for (const s of sides) {
    lantern(b, s, 1.82, -0.61, -0.19, 0.46, 3.14)
    b.fin(
      ocean,
      s,
      [
        [0.18, 1.31, 0.36, 0.14, 0.25],
        [1.04, 1.39, 0.46, 0.18, 0.22],
        [1.81, 0.94, 0.66, 0.42, 0.19],
      ],
      brass,
    )
  }
}

function flyingButtress(b, m, s) {
  const wing = b.joint(m.frame, s * 2.51, 6.19, -0.18)
  const n = b.lite ? 8 : 12
  b.pipe(ink, -s, -1.67, 0, 0.86 * s, 2.76, 0, 0.72, 0.61)
  b.pipe(slate, 0.13 * s, -1.79, -0.4, 1.29 * s, 3.06, -0.42, 0.42, 0.29)
  lantern(b, s, 1.11, 3.1, -0.32, 0.675, 3.61)
  lantern(b, s, 2.29, 1.93, -0.94, 0.48, 3.49)
  b.pipe(iron, s * 1.11, -0.24, -0.29, s * 1.11, 3.06, -0.32, 0.97, 0.73, n)
  b.fin(
    deep,
    s,
    [
      [0.92, 2.17, -0.64, 0.53, 0.48],
      [1.47, 2.76, -0.83, 0.79, 0.76],
      [2.25, 2.15, -1, 0.48, 0.41],
    ],
    ocean,
  )
  // Rib of the arch, articulated armour and bright louvers beneath it.
  b.fin(
    iron,
    s,
    [
      [0.65, -3.24, 0.17, 0.19, 0.54],
      [0.84, -1, 0.48, 0.89, 0.87],
      [0.99, 1.6, 0.36, 0.94, 0.7],
      [-0.31, 2.95, -0.14, 0.62, 0.48],
      [-2.42, 3.42, -0.87, 0.34, 0.43],
    ],
    ocean,
  )
  b.fin(
    gilt,
    s,
    [
      [0.22, -2.81, 0.62, 0.047, 0.11],
      [0.04, -0.06, 0.98, 0.12, 0.19],
      [0.13, 1.48, 0.89, 0.16, 0.16],
      [-0.79, 2.45, 0.23, 0.17, 0.15],
      [-2.4, 2.91, -0.49, 0.11, 0.16],
    ],
    brass,
  )
  b.fin(
    iron,
    s,
    [
      [1.26, -1.07, -0.46, 0.42, 0.42],
      [2.09, 0.24, -0.47, 0.63, 0.62],
      [2.85, 2.07, -0.54, 0.45, 0.38],
      [3.26, 4.33, -0.76, 0.016, 0.01],
    ],
    enamel,
  )
  b.fin(
    gilt,
    s,
    [
      [1.81, 0.4, 0.02, 0.11, 0.07],
      [2.61, 2.12, -0.18, 0.09, 0.11],
      [3.23, 4.27, -0.69, 0.01, 0.01],
    ],
    old,
  )
  b.shield(
    deep,
    s,
    1.23,
    0.96,
    [
      [1.09, -2.87],
      [2.41, 0.59],
      [1.64, 2.41],
      [0.54, 2.11],
      [0.21, -0.54],
    ],
    [1.31, 0.67, 0.66],
    iron,
  )
  b.shield(
    ocean,
    s,
    1.74,
    0.54,
    [
      [1.41, -0.84],
      [2.76, 1.68],
      [1.48, 2.61],
      [0.29, 1.74],
    ],
    [1.34, 1.46, 0.63],
    brass,
  )
  b.fin(
    gilt,
    s,
    [
      [0.29, 1.69, 1.85, 0.17, 0.14],
      [1.48, 2.66, 1.76, 0.14, 0.17],
      [2.77, 1.68, 1.85, 0.062, 0.09],
    ],
    brass,
  )
  for (let j = 0; j < 3; j++) {
    const y = -0.43 - 0.55 * j,
      x = 1.02 - 0.056 * j
    b.fin(
      deep,
      s,
      [
        [x - 0.8, y + 0.48, 1.65, 0.16, 0.31],
        [x, y - 0.57, 1.98, 0.49, 0.51],
        [x + 1.46, y + 0.61, 1.54, 0.22, 0.33],
        [x + 2, y + 1.32, 1.38, 0.01, 0.01],
      ],
      ocean,
    )
    b.fin(flame, s, [
      [x - 0.52, y + 0.27, 2.05, 0.038, 0.046],
      [x, y - 0.272, 2.43, 0.079, 0.051],
      [x + 1.29, y + 0.71, 1.99, 0.041, 0.079],
    ])
  }
  b.fin(
    gilt,
    s,
    [
      [0.49, -1.61, 1.19, 0.21, 0.48],
      [1.07, -2.83, 1.81, 0.33, 0.52],
      [0.42, -4.46, 2.18, 0.016, 0.017],
    ],
    brass,
  )
  const bearing = b.joint(wing, s * 1.31, 1.31, 2.33)
  gear(b, 0, 0, 0, 0.83, 10, gilt, true)
  b.disc(lemon, 0, 0, 0.22, 0.119, 0.066, 8)
  m.wings.push({ wing, bearing, s })
}

function mantle(b, m) {
  m.skirt = b.joint(m.frame, 0, 0.56, 0)
  const n = b.lite ? 12 : 18
  b.lathe(
    iron,
    0,
    0,
    0,
    [
      [1.1, -3.86],
      [2.14, -2.27],
      [3.08, -0.24, deep],
      [3.19, 0.41],
      [2.96, 0.86, brass],
      [2.43, 1.31, ocean],
      [2.2, 1.47, ink],
      [1.54, 2.14],
      [1.11, 2.61, slate],
      [0, 2.61],
    ],
    n,
    0,
    turn,
    up,
  )
  const vents = b.lite ? 6 : 8
  for (let i = 0; i < vents; i++) {
    const a = (turn * i) / vents
    const x = cos(a),
      z = sin(a)
    b.pipe(deep, x * 2.57, 0.09, z * 2.57, x * 3.22, 1.36, z * 3.22, 0.71, 0.51, 6)
    b.pipe(brass, x * 3.13, 1.25, z * 3.13, x * 3.27, 1.46, z * 3.27, 0.57, 0.56, 6)
    b.pipe(ink, x * 3.27, 1.46, z * 3.27, x * 3.35, 1.56, z * 3.35, 0.47, 0.39, 5)
    b.pipe(flame, x * 3.35, 1.56, z * 3.35, x * 3.37, 1.61, z * 3.37, 0.28, 0.22, 6)
  }
  b.on(m.frame)
  b.pipe(deep, 0, 1.39, -1.42, 0, 10.12, -1.42, 1.85, 1.74, n)
  for (const s of sides) {
    // A gilded belfry arch spans the suspended casting. Deep ribs
    // return to the hull beneath the articulated side buttresses.
    b.fin(
      iron,
      s,
      [
        [0.59, 8.68, 1.22, 0.25, 0.31],
        [1.77, 8.43, 1.06, 0.44, 0.59],
        [2.72, 7.04, 1.11, 0.59, 0.71],
        [3.21, 4.98, 1.22, 0.76, 0.79],
        [2.53, 2.61, 1.16, 0.86, 0.76],
        [1.21, 1.26, 1.08, 0.66, 0.51],
      ],
      ocean,
    )
    b.fin(
      brass,
      s,
      [
        [0.56, 8.64, 1.59, 0.08, 0.11],
        [1.78, 8.39, 1.72, 0.11, 0.15],
        [2.73, 7.03, 1.89, 0.16, 0.19],
        [3.18, 4.97, 2.12, 0.15, 0.25],
        [2.51, 2.61, 1.94, 0.13, 0.21],
        [1.37, 1.27, 1.69, 0.1, 0.16],
      ],
      gilt,
    )
    for (let k = 0; k < 3; k++) {
      const y = 7.93 - k * 1.41
      b.fin(
        iron,
        s,
        [
          [2.79, y - 2.44, 0.54, 0.32, 0.29],
          [2.21, y - 0.49, 0.36, 0.43, 0.49],
          [1.27, y, 0.31, 0.25, 0.23],
        ],
        slate,
      )
      b.fin(
        amber,
        s,
        [
          [2.42, y - 1.76, 1.03, 0.047, 0.081],
          [2.04, y - 0.5, 0.88, 0.086, 0.09],
          [1.37, y - 0.18, 0.68, 0.046, 0.071],
        ],
        spark,
      )
    }
    b.pipe(brass, 1.8 * s, 0.73, -2.24, 1.26 * s, 10.99, -2.29, 0.18)
    b.pipe(slate, 0.69 * s, 0.6, -2.6, 0.67 * s, 10.59, -2.69, 0.37)
    b.fin(
      iron,
      s,
      [
        [1.71, 0.88, 0.14, 0.79, 0.85],
        [2.76, 4.67, 0.09, 0.77, 0.88],
        [2.84, 8.18, 0.32, 0.58, 0.85],
        [1.91, 10.53, 0.43, 0.6, 0.73],
      ],
      slate,
    )
    for (let j = 0; j < (b.lite ? 2 : 4); j++) {
      const y = 2.56 + j * (b.lite ? 3.2 : 1.62)
      b.fin(
        ocean,
        s,
        [
          [0.16, y, -3.03, 0.14, 0.15],
          [1.31, y + 0.27, -2.88, 0.34, 0.37],
          [2.47, y + 1.59, -1.41, 0.24, 0.25],
        ],
        deep,
      )
    }
    b.fin(
      ocean,
      s,
      [
        [0.39, 1.41, 2.03, 0.72, 0.41],
        [1.46, 2.75, 1.82, 0.57, 0.53],
        [2.21, 4.36, 1.86, 0.018, 0.017],
      ],
      enamel,
    )
    b.fin(
      gilt,
      s,
      [
        [0.69, 1.38, 2.49, 0.21, 0.35],
        [1.57, 2.79, 2.31, 0.17, 0.19],
        [2.21, 4.36, 1.88, 0.019, 0.019],
      ],
      old,
    )
  }
}

// Put splinters and decoys before the hull, and the concealed rotor
// after it. One indexed draw can omit the dormant ends of the palette.
function props(b, m) {
  m.debris = []
  for (let j = 0; j < 4; j++) {
    const node = b.joint(m.root)
    b.shield(iron, 1, 0.07, 0.14, [
      [-0.85, -0.14],
      [0.85, -0.14],
      [0.98, 0.14],
      [-0.71, 0.14],
    ])
    for (const s of sides) {
      const y = s * 0.17
      b.shield(
        s === 1 ? edge : slate,
        1,
        0.187,
        0.374,
        [
          [-0.86, y - 0.044],
          [0.97, y - 0.044],
          [0.87, y + 0.044],
          [-0.79, y + 0.044],
        ],
        null,
        slate,
      )
    }
    m.debris.push(node)
  }
  m.echoStart = b.indices.length
  const n = b.lite ? 14 : 22
  for (let i = 0; i < 3; i++) {
    const node = b.joint(m.root)
    gear(b, 0, 0, -0.21, 1.07, b.lite ? 8 : 12, brass, false)
    b.lathe(
      iron,
      0,
      0,
      0,
      [
        [0, -0.62],
        [0.54, -0.62],
        [0.93, -0.25],
        [1.01, 0.042, deep],
        [0.96, 0.22, gilt],
        [0.81, 0.29],
        [0.69, 0.31, echo],
        [0.56, 0.43, echo],
        [0, 0.45, echo],
      ],
      n,
    )
    b.shield(ink, 1, 0.49, 0.1, [
      [0, -0.49],
      [0.14, 0],
      [0, 0.49],
      [-0.14, 0],
    ])
    m.echoes.push(node)
  }
  m.hullStart = b.indices.length
}

function movement(b, m) {
  m.drive = b.joint(m.frame, 0, 6.01, -0.67)
  const n = b.lite ? 20 : 36
  b.lathe(
    iron,
    0,
    0,
    0,
    [
      [0, -1.66],
      [1.72, -1.66],
      [2.48, -0.87, deep],
      [2.61, 0.13],
      [2.36, 0.55, brass],
      [2.16, 0.56],
      [2, 0.34, ink],
      [1.78, 0.53, spark],
      [1.45, 0.76, old],
      [0, 0.74, ink],
    ],
    n,
  )
  m.hullEnd = b.indices.length
  m.halo = b.joint(m.drive)
  b.ring(brass, 0, 0, -0.41, 3.31, 0.13, 0.141, n + 8)
  for (let i = 0; i < 13; i++) {
    const a = (turn * i) / 13
    b.tick(deep, 0, 0, -0.21, a, 2.42, 3.39, 0.18, 0.27, 0.36)
    b.tick(gilt, 0, 0, -0.16, a, 3.17, 4.08, 0.17, 0.011, 0.19)
    b.tick(amber, 0, 0, -0.11, a, 2.73, 3.32, 0.088, 0.106)
  }
  m.rotor = b.joint(m.drive)
  gear(b, 0, 0, 0.58, 2.05, 18, brass, false)
  for (let i = 0; i < 13; i++) {
    const a = (turn * i) / 13
    b.tick(i % 2 ? pearl : spark, 0, 0, 0.86, a, 1.56, 2.02, 0.069, 0.16)
    b.tick(deep, 0, 0, 1, a + 0.17, 1.41, 1.99, 0.072, 0.131, 0.31)
  }
  m.iris = b.joint(m.drive, 0, 0, 0.87)
  b.lathe(
    red,
    0,
    0,
    0,
    [
      [1.47, -0.3],
      [1.33, 0.33],
      [1.17, 0.56, brass],
      [1.12, 0.62, gilt],
      [0.96, 0.73, spark],
      [0.81, 0.79, 0x5fff4ba],
      [0, 0.87, 0x5fff4ba],
    ],
    n,
  )
  b.shield(
    ink,
    1,
    0.93,
    0.14,
    [
      [0, -0.89],
      [0.29, -0.13],
      [0.29, 0.14],
      [0, 0.89],
      [-0.29, 0.14],
      [-0.29, -0.13],
    ],
    [0, 0, 0.18],
  )
  b.shield(
    white,
    1,
    1.13,
    0.15,
    [
      [-0.14, 0.22],
      [0.014, 0.42],
      [0.096, 0.28],
      [0, 0.11],
    ].reverse(),
  )
  m.pupil = pivot(m.iris, 0, 0, 1.2)
}

export function tower(parent, lite) {
  const root = pivot(parent)
  const frame = pivot(root)
  const b = new Foundry(lite)
  const m = { root, frame, wings: [], echoes: [], uniforms: alloy(lite), nodes: b.nodes }
  props(b, m)
  mantle(b, m)
  flyingButtress(b, m, -1)
  flyingButtress(b, m, 1)
  clock(b, m)
  steeple(b, m)
  casting(b, m)
  movement(b, m)
  m.mesh = b.build(root, m.uniforms)
  return m
}
