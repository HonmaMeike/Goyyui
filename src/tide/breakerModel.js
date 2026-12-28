import { Forge, pivot } from './breakerRig.js'

const hull = 0x303143,
  iron = 0x171927,
  steel = 0x657088,
  seam = 0x0a0f1b
const ivory = 0xfff4dd,
  pearl = 0xb8c1c9,
  gold = 0xffac36,
  red = 0xbd3d22
// The high bit after RGB marks incandescent surfaces in the vertex palette.
const heat = 0x1ff551c,
  amber = 0x1ffab21,
  white = 0x1fff3af
const sides = [-1, 1]
const { sin, cos, PI } = Math

function hullFrame(b) {
  b.plate(iron, 0, -0.4, -0.6, 5.7, 4.9, 4.7)
  b.plate(steel, 0, -1.54, -0.17, 5, 2.3, 4.4)
  b.plate(hull, 0, -1.54, -0.01, 4.75, 2.12, 4.45)
  b.plate(iron, 0, -2.25, 0.1, 3.22, 1.33, 4.53)
  b.plate(gold, 0, -2.55, 2.43, 1.5, 0.35, 0.16)
  for (const s of sides) {
    // Ribbed rear furnace and exhaust stacks, visible on orbit.
    b.plate(pearl, 1.47 * s, -0.1, -3.1, 2.05, 3.77, 1.4, 0.18 * s, PI)
    b.plate(iron, 1.46 * s, 0.15, -3.77, 1.41, 2.66, 0.36, 0.18 * s, PI)
    for (let j = -2; j <= 2; j++)
      b.box(j === 2 ? heat : steel, (1.46 - j * 0.086) * s, 0.15 + j * 0.46, -4, 1.08, 0.18, 0.15, 0.18 * s)
    for (let k = 0; k < 2; k++) {
      const x = (2.12 + k * 0.62) * s,
        y = 3.44 - k * 0.77
      b.tube(iron, x, -0.72, -2, x, y, -2.42, 0.46, 0.34)
      b.tube(gold, x, y - 0.35, -2.42, x, y - 0.14, -2.42, 0.39)
      b.tube(heat, x, y, -2.42, x, y + 0.02, -2.42, 0.24)
    }
    b.plate(hull, s * 2.65, 0.24, 0.1, 1.84, 3.46, 3.1, -0.35 * s)
    b.plate(ivory, s * 2.27, 0.79, 1.43, 1.52, 2.63, 1.48, -0.38 * s, 0.27 * s)
    b.plate(iron, s * 2.45, 0.74, 2.1, 0.59, 1.52, 0.35, -0.38 * s, 0.27 * s)
    for (let k = -1; k <= 1; k++)
      b.box(amber, s * (2.47 + k * 0.147), 0.74 + 0.34 * k, 2.31, 0.36, 0.136, 0.16, -0.38 * s, 0.27 * s)
    b.plate(pearl, 2.21 * s, -1.14, 1.38, 1.32, 1.47, 1.42, 0.63 * s, 0.31 * s)
    b.plate(iron, 2.23 * s, -1.39, 1.76, 0.69, 1.1, 1, 0.63 * s, 0.31 * s)
    b.plate(gold, 2.21 * s, -1.51, 1.95, 0.4, 0.61, 0.74, 0.63 * s, 0.31 * s)
    // Exposed shoulder bearings stay attached after weapon loss.
    b.tube(steel, s * 1.85, 1, 0, s * 4, 2, -0.5, 0.87, 0.79)
    b.tube(iron, s * 3.7, 1.36, -0.6, s * 4.05, 2.41, -0.57, 0.61)
    b.disk(iron, 3.5 * s, 1.55, 0.15, 0.64, 0.58)
    b.disk(red, 3.5 * s, 1.55, 0.47, 0.44, 0.12)
    b.disk(amber, 3.5 * s, 1.55, 0.56, 0.23, 0.12)
  }
  b.disk(seam, 0, 0.08, 1.99, 2.09, 0.72, 20)
  b.disk(steel, 0, 0.08, 2.33, 1.87, 0.24, 20)
  b.disk(hull, 0, 0.08, 2.48, 1.71, 0.18, 20)
  b.disk(heat, 0, 0.08, 2.61, 1.38, 0.2, 24)
  b.disk(iron, 0, 0.08, 2.71, 1.22, 0.15, 24)
  b.disk(red, 0, 0.08, 2.81, 1.09, 0.1, 20)
  b.disk(amber, 0, 0.08, 2.9, 0.9, 0.11, 20)
  b.disk(white, 0, 0.08, 2.99, 0.67, 0.1, 20)
}

// Pressure relief fins unfold behind a severed launcher, revealing the
// machinery that feeds it. The alternating blades echo the sun at the core.
function vents(b, s) {
  b.disk(iron, 0, 0, 0, 0.96, 1.2)
  b.disk(gold, 0, 0, 0.62, 0.77, 0.12)
  b.disk(seam, 0, 0, 0.78, 0.68, 0.23)
  for (let i = -1; i <= 1; i++) {
    const k = (0.74 + 0.43 * i) * s
    const x = sin(k),
      y = cos(k)
    const length = i === 0 ? 3.58 : 2.84
    b.plate(hull, x * length * 0.45, y * length * 0.45, 0.05, 0.84, length, 0.83, -k)
    b.plate(red, x * length * 0.59, y * length * 0.59, 0.42, 0.56, length * 0.72, 0.31, -k)
    b.box(heat, x * length * 0.66, y * length * 0.66, 0.59, 0.23, length * 0.52, 0.08, -k)
    b.tube(
      gold,
      x * length * 0.87,
      y * length * 0.87,
      0.07,
      x * length * 1.24,
      y * length * 1.24,
      0.07,
      0.33,
      0.021,
      5,
    )
    b.box(amber, i * 0.31, 0, 0.92, 0.18, 0.76, 0.07)
  }
}

function helmet(b) {
  // Wedge-shaped train plough over a continuous, recessed optical slit.
  b.plate(iron, 0, 0.05, -0.07, 3.16, 2.31, 2.62)
  b.plate(steel, 0, 0.47, 0.24, 3.43, 1.35, 2.84)
  b.plate(ivory, 0, 0.81, 0.24, 3.53, 1.24, 2.94, 0, 0, 0.18)
  b.plate(iron, 0, 0.01, 1.14, 2.83, 1.23, 1.19)
  b.plate(seam, 0, 0.1, 1.63, 2.7, 0.69, 0.45)
  b.plate(heat, 0, 0.13, 1.88, 2.37, 0.19, 0.14)
  b.plate(white, 0, 0.12, 1.98, 0.58, 0.15, 0.09)
  b.plate(pearl, 0, -0.53, 1.35, 2.46, 0.68, 1.09, 0, 0, -0.19)
  b.plate(hull, 0, -0.92, 1.27, 1.36, 0.5, 0.9)
  for (const s of sides) {
    b.plate(hull, 0.78 * s, 0.46, 1.61, 1.73, 0.34, 0.93, 0.24 * s, 0.37 * s)
    b.plate(ivory, 0.78 * s, 0.62, 1.57, 1.78, 0.53, 1.05, 0.24 * s, 0.37 * s)
    b.plate(gold, 1.54 * s, 0.02, 0.25, 0.45, 1.37, 1.67, 0.09 * s)
    b.tube(hull, 1.17 * s, 0.14, 0.39, 1.97 * s, 0.14, 0.39, 0.63)
    b.tube(amber, 1.97 * s, 0.14, 0.39, 2.03 * s, 0.14, 0.39, 0.27)
    b.plate(iron, 1.34 * s, -0.46, 0.78, 0.46, 1.06, 1.37, -0.11 * s)
    b.plate(ivory, 0.7 * s, -0.44, 1.49, 1.45, 0.56, 1.04, 0.25 * s, 0.35 * s)
    b.tube(gold, 1.31 * s, -0.5, 1.39, 0.94 * s, -1.14, 1.83, 0.121, 0.021)
    b.plate(steel, 0.68 * s, 1.26, 0.14, 0.11, 0.43, 2.21, 0, 0, 0.18)
    b.tube(hull, 1.37 * s, 1.12, -0.84, 1.72 * s, 2.3, -1.44, 0.17, 0.04, 5)
    b.tube(gold, 1.72 * s, 2.3, -1.44, 1.81 * s, 2.58, -1.55, 0.048, 0.018, 5)
    if (!b.lite)
      for (let i = 0; i < 3; i++)
        b.box(iron, s * (1.14 + i * 0.19), 0.79, 1.63 - 0.07 * i, 0.11, 0.31, 0.57, 0.24 * s, 0.37 * s)
  }
  b.plate(gold, 0, 0.88, 1.61, 0.26, 0.33, 1.35, 0, 0, 0.54)
}

function rack(b) {
  b.plate(iron, 0, 0, 0, 3.62, 2.78, 3.39)
  b.plate(ivory, 0, 0, 0.02, 3.86, 2.83, 2.72)
  b.plate(gold, 0, 0, 1.39, 3.64, 2.53, 0.31)
  b.plate(seam, 0, 0, 1.61, 3.43, 2.34, 0.28)
  b.plate(iron, 0, 1.39, 0, 1.7, 0.27, 2.14)
  for (const s of sides) {
    b.box(red, 1.93 * s, 0, 0.12, 0.11, 1.49, 0.49)
    b.plate(steel, 1.94 * s, 0, -0.56, 0.21, 1.65, 0.77)
    b.box(amber, 1.96 * s, 0, -0.61, 0.22, 1.28, 0.22)
    for (let i = -1.5; i <= 1.5; i++) {
      b.disk(steel, 0.802 * i, s * 0.506, 1.79, 0.394, 0.2, 10)
      b.disk(iron, 0.802 * i, s * 0.506, 1.93, 0.348, 0.15, 10)
      b.disk(red, 0.802 * i, s * 0.506, 2.03, 0.287, 0.17, 10)
      b.tube(heat, 0.802 * i, s * 0.506, 2.12, 0.802 * i, s * 0.506, 2.44, 0.273, 0.158, 10)
      b.disk(white, 0.802 * i, s * 0.506, 2.45, 0.156, 0.06)
    }
  }
  if (!b.lite) for (let i = -2; i <= 2; i++) b.box(steel, 0, 1.54, 0.35 * i, 1.07, 0.12, 0.14)
}

function cannon(b) {
  b.plate(hull, 0, 0, -1.14, 2.72, 2.53, 3.48)
  b.plate(ivory, 0, 0, -0.25, 2.99, 2.8, 2.15)
  b.plate(gold, 0, 0, 0.76, 2.8, 2.56, 0.52)
  b.plate(iron, 0, 0, 1, 2.66, 2.39, 0.6)
  b.disk(heat, 0, 0, 1.33, 1.04, 0.15)
  b.disk(iron, 0, 0, 2.06, 0.93, 1.43)
  b.disk(amber, 0, 0, 2.35, 1, 0.28)
  b.disk(steel, 0, 0, 2.73, 0.96, 0.38)
  b.disk(seam, 0, 0, 2.96, 0.8, 0.2)
  b.disk(heat, 0, 0, 3.1, 0.64, 0.18)
  b.disk(white, 0, 0, 3.21, 0.41, 0.12)
  for (const s of sides) {
    b.plate(hull, s * 1.11, 0, 3.02, 0.63, 1.81, 3.91)
    b.plate(ivory, s * 1.13, 0, 3.35, 0.64, 1.49, 2.94)
    b.plate(steel, s * 1.11, 0, 4.66, 0.81, 1.68, 1.03)
    b.box(gold, s * 1.11, 0, 4.7, 0.86, 1.79, 0.32)
    b.plate(iron, s * 1.11, 0, 5.05, 0.83, 1.74, 0.54)
    b.box(amber, s * 1.11, 0, 5.34, 0.35, 1.16, 0.09)
    b.box(heat, s * 0.741, 0, 4.05, 0.11, 0.29, 2.19)
    for (let i = 0; i < 3; i++) b.box(iron, s * 1.46, 0, 2.52 + 0.41 * i, 0.18, 1.21, 0.2, 0, 0, -0.33)
  }
}

function piston(b, length, width) {
  b.tube(iron, 0, 0, 0, 0, 0, length, width * 0.61)
  for (const s of sides) {
    const x = s * width * 0.5
    b.tube(steel, x, 0, 0.18, x, 0, length, width * 0.24)
    b.tube(gold, x, 0, 0.18, x, 0, length * 0.49, width * 0.31)
  }
  b.plate(hull, 0, 0, length * 0.25, width * 1.92, width * 1.87, length * 0.54)
  b.plate(iron, 0, 0, length * 0.51, width * 1.96, width * 1.94, length * 0.12)
  b.plate(amber, 0, 0, length * 0.56, width * 1.78, width * 1.72, length * 0.08)
}

function gripper(b) {
  b.disk(hull, 0, 0, 0, 1.01, 1.4)
  b.disk(gold, 0, 0, 0.58, 1.06, 0.35)
  b.disk(iron, 0, 0, 0.83, 0.91, 0.33)
  b.disk(heat, 0, 0, 1.01, 0.64, 0.18)
  b.disk(white, 0, 0, 1.13, 0.37, 0.16)
  for (const s of sides) {
    b.plate(ivory, s * 0.84, 0, 0.04, 0.86, 1.48, 1.62)
    b.plate(red, s * 0.86, 0, 0.86, 0.58, 0.92, 0.28)
    b.box(amber, s * 0.86, 0, 1.01, 0.21, 0.53, 0.09)
  }
}

function talon(b, s) {
  b.plate(hull, 0.19 * s, 0, 0.51, 0.61, 0.66, 1.53, 0, 0.37 * s)
  b.plate(gold, 0.28 * s, 0, 0.53, 0.56, 0.71, 1.07, 0, 0.37 * s)
  b.plate(iron, 0.48 * s, 0, 1.28, 0.61, 0.67, 0.71)
  b.tube(ivory, 0.48 * s, 0, 1.34, -0.18 * s, 0, 2.31, 0.39, 0.12, 5)
  b.tube(gold, -0.13 * s, 0, 2.21, -0.79 * s, 0, 2.52, 0.19, 0.026, 5)
}

function pileDriver(b) {
  b.plate(steel, 0, 0, 0, 1.87, 1.76, 2.19)
  b.plate(ivory, 0, 0, 0.81, 2.03, 1.93, 1.31)
  b.plate(iron, 0, 0, 1.31, 2.11, 1.99, 0.57)
  for (let i = -1; i <= 1; i++) {
    b.plate(gold, 0.64 * i, 0, 1.7, 0.56, 1.61, 0.78)
    b.plate(hull, 0.64 * i, 0, 2, 0.48, 1.38, 0.46)
    b.plate(heat, 0.64 * i, 0, 2.24, 0.23, 0.82, 0.08)
  }
}

function shin(b) {
  // The shin runs along +Z in bone space, with the hydraulic ram recessed.
  b.tube(iron, 0, 0, 0, 0, 0, 3.95, 0.53, 0.27)
  b.plate(steel, 0, 0, 1.22, 1.05, 1.07, 2.6)
  b.plate(ivory, 0, 0.09, 1.1, 1.18, 1.14, 1.77)
  b.plate(hull, 0, 0, 2.08, 1.18, 1.13, 0.51)
  b.plate(gold, 0, 0, 2.39, 1, 0.99, 0.31)
  b.plate(iron, 0, 0, 3.1, 0.84, 0.79, 0.74)
  b.tube(gold, 0, 0, 3.45, 0, 0, 4, 0.39, 0.14)
  b.plate(hull, 0, 0, 3.74, 0.91, 0.95, 0.43)
  for (const s of sides) {
    b.tube(steel, s * 0.31, 0.21, 3.58, s * 0.55, 0.35, 3.99, 0.22, 0.049, 5)
    b.box(iron, 0.58 * s, 0.11, 1.33, 0.14, 0.62, 0.4)
    b.box(amber, 0.64 * s, 0.11, 1.33, 0.06, 0.4, 0.13)
  }
  b.tube(hull, -0.71, 0, 0, 0.71, 0, 0, 0.79)
  for (const s of sides) {
    b.tube(gold, 0.71 * s, 0, 0, 0.79 * s, 0, 0, 0.46)
    if (!b.lite) {
      b.tube(seam, 0.79 * s, 0, 0, 0.83 * s, 0, 0, 0.29)
      b.tube(amber, 0.83 * s, 0, 0, 0.86 * s, 0, 0, 0.17)
      b.tube(steel, 0.44 * s, -0.38, 0.7, 0.31 * s, -0.32, 3.19, 0.096)
    }
  }
}

export function forgeBreaker(parent, lite) {
  const b = new Forge(lite)
  const root = pivot(parent)
  const body = pivot(root, 0, 5.36, 0)
  const head = pivot(body, 0, 2.92, 0.66)
  const eye = pivot(head, 0, 0.17, 2.14)
  const core = pivot(body, 0, 0.08, 3.13)
  const iris = pivot(body, 0, 0.08, 2.9)
  const crown = pivot(body, 0, 2.24, -2.2)
  hullFrame(b.on(body))
  helmet(b.on(head))
  b.on(iris)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    b.box(hull, cos(a) * 1.09, sin(a) * 1.09, 0.04, 0.58, 0.22, 0.25, a + 0.31)
    b.box(i % 3 ? amber : white, cos(a) * 1.16, sin(a) * 1.16, 0.19, 0.29, 0.11, 0.08, a + 0.31)
  }
  b.on(crown)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    const x = cos(a),
      y = sin(a)
    b.box(iron, x * 3.26, y * 3.26, 0, 0.34, 1.26, 0.36, a)
    b.box(i % 2 ? heat : amber, x * 3.26, y * 3.26, 0.19, 0.16, 1.18, 0.09, a)
    b.box(gold, x * 3.52, y * 3.52, 0, 0.41, 0.24, 0.35, a)
    b.shard(i % 2 ? heat : white, x * 3.97, y * 3.97, 0, i % 2 ? 0.41 : 0.65, 0.106, 0.16, a)
  }
  const rackPivot = pivot(body, -4.53, 2.48, -0.31)
  const railPivot = pivot(body, 4.56, 2.46, -0.86)
  rack(b.on(rackPivot))
  cannon(b.on(railPivot))
  const fins = sides.map((s) => {
    const pivotPoint = pivot(body, s * 3.34, 1.61, -1.48)
    vents(b.on(pivotPoint), s)
    return pivotPoint
  })
  const rackTip = pivot(rackPivot, 0, 0, 2.49)
  const railTip = pivot(railPivot, 0, 0, 5.19)
  const doors = sides.map((s) => {
    const door = pivot(body, 0, 0.08, 3.29)
    b.on(door)
    b.plate(iron, s * 0.96, 0, 0, 1.77, 3.06, 0.46, -0.12 * s)
    b.plate(ivory, s * 1.05, 0, 0.21, 1.63, 2.88, 0.47, -0.12 * s, 0.21 * s)
    b.plate(hull, s * 0.62, 0, 0.46, 0.73, 2.34, 0.22, -0.12 * s)
    b.plate(gold, s * 0.44, 0, 0.62, 0.21, 1.99, 0.13, -0.12 * s)
    for (let i = -1; i <= 1; i++)
      b.box(heat, s * (0.78 + i * 0.063), i * 0.51, 0.61, 0.22, 0.33, 0.14, -0.12 * s)
    if (!b.lite) {
      // Two stamped hazard stripes and locking bolts in the white surround.
      for (let j = -1; j <= 1; j++)
        b.box(red, s * (1.51 + 0.03 * j), 0.19 + j * 0.24, 0.41, 0.43, 0.11, 0.075, s * 0.42, s * 0.21)
      for (const k of sides) b.disk(steel, s * (1.48 + 0.1 * k), k * 0.82, 0.41, 0.089, 0.089, 6)
    }
    return door
  })
  const arms = sides.map((s) => {
    const base = pivot(body, s * 2.95, 0.05, 0.63)
    const upper = pivot(root),
      lower = pivot(root),
      hand = pivot(root)
    piston(b.on(upper), 2.4, 0.81)
    piston(b.on(lower), 2.4, 0.75)
    b.disk(steel, 0, 0, 0.06, 0.86, 0.56)
    b.disk(hull, 0, 0, 0.22, 0.9, 0.29)
    if (s > 0) pileDriver(b.on(hand))
    else gripper(b.on(hand))
    const jaws = []
    if (s < 0)
      for (let j = 0; j < 3; j++) {
        const k = PI / 2 + (2 * PI * j) / 3
        const knuckle = pivot(hand, cos(k) * 0.98, sin(k) * 0.98, 0.49)
        knuckle.rotation.z = k
        const jaw = pivot(knuckle)
        talon(b.on(jaw), 1)
        jaws.push(jaw)
      }
    return { base, upper, lower, hand, jaws, tip: pivot(hand, 0, 0, s < 0 ? 1.19 : 2.29) }
  })
  const legs = []
  for (const s of sides)
    for (let i = -1; i <= 1; i++) {
      const hip = pivot(body, s * 1.94, -1.92, i * 1.66 - 0.74)
      const upper = pivot(root),
        lower = pivot(root)
      if (!lite) piston(b.on(upper), 3.6, 0.52)
      else b.on(upper).plate(hull, 0, 0, 1.8, 0.94, 0.81, 3.68)
      shin(b.on(lower))
      legs.push({ s, i, hip, upper, lower })
    }
  const drive = pivot(legs.at(-1).lower, 0, 0, 0.87)
  b.on(drive)
  b.plate(gold, 0, 0, 0, 1.93, 1.8, 1.99)
  b.plate(hull, 0, 0, 0.21, 2, 1.89, 0.68)
  b.plate(heat, 0, 0, 0.39, 2.04, 1.92, 0.21)
  b.plate(ivory, 0, 0, 0.81, 1.95, 1.82, 0.67)
  for (const s of sides) {
    b.tube(hull, 0, s * 0.91, 0, 0, s * 1.1, 0, 0.8)
    b.tube(heat, 0, s * 1.1, 0, 0, s * 1.19, 0, 0.57)
    b.tube(white, 0, s * 1.19, 0, 0, s * 1.28, 0, 0.29)
  }
  // Pick the glowing breech so the barrel can dip towards the train
  // without making its touch target overlap the front leg.
  const targets = [
    rackTip,
    pivot(railPivot, 0, 0, 3.32),
    arms[0].tip,
    drive,
    pivot(doors[0], -1.06, 0.38, 0.71),
  ]
  const parts = [
    [rackPivot],
    [railPivot],
    [arms[0].upper, arms[0].lower, arms[0].hand, ...arms[0].jaws],
    [drive],
    doors,
  ]
  // A torn-out section of wall, plus a single turning fragment for each
  // destructible socket. They share the same rigid draw as the walker.
  const ruin = pivot(root)
  b.on(ruin)
  b.box(0x985247, 0, 0, 0, 1.96, 1.73, 0.99)
  for (const s of sides) {
    b.box(0xc69879, 0, 0.79 * s, 0, 2.09, 0.25, 1.24)
    b.box(hull, 0.55 * s, 1, 0, 0.095, 0.71, 0.099, s * 0.24)
    for (const i of [-1, 0, 1]) b.box(iron, 0.61 * i, 0, s * 0.51, 0.39, 0.88, 0.09)
  }
  b.shard(0xa59e98, 0.73, -0.71, 0.19, 0.67, 0.78, 0.58)
  const debris = parts.map((_, i) => {
    const chip = pivot(root)
    b.on(chip)
    b.plate(i === 1 ? steel : ivory, 0, 0, 0, 1.29, 0.74, 0.28)
    b.box(iron, -0.12, 0, 0.16, 0.31, 0.74, 0.17)
    b.box(amber, 0.27, 0, 0.14, 0.14, 0.71, 0.09)
    return chip
  })
  const mesh = b.build(root)
  return {
    root,
    ruin,
    debris,
    reactor: [body, iris],
    sockets: [rackPivot, railPivot, arms[0].base, drive],
    body,
    head,
    eye,
    core,
    crown,
    iris,
    rackPivot,
    railPivot,
    railTip,
    doors,
    arms,
    legs,
    drive,
    targets,
    parts,
    mesh,
    fins,
    nodes: b.nodes,
    levels: b.levels,
  }
}
