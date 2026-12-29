import { Box3, Color, Frustum, Group, Matrix4 } from 'three'
import { Batch, group, random, PI, clamp } from '../scene.js'

// Two half-widths fit between the destinations at the exit of the points.
// There is one clear, level lane on either side for the two combat fronts.
export const bank = 13.2
export const section = 28.8
export const sides = [-1, 1]
const half = section / 2
const night = 0x192131,
  iron = 0x42546b,
  brass = 0xf2a450
export const landscapes = {
  yard: {
    ground: [0x393554, 0x44405e, 0x302e46, 0x484364],
    signal: 0xffcd76,
    mist: 0x8a78b1,
    zenith: 0x242459,
    sky: 0xb4d1ff,
    key: 0xffcfb3,
    bounce: 0x925994,
    build: platform,
  },
  lava: {
    ground: [0x523443, 0x664151, 0x483142, 0x39273d],
    signal: 0xff6022,
    mist: 0xec7357,
    zenith: 0x501f4d,
    sky: 0xffced0,
    key: 0xffc193,
    bounce: 0xed5639,
    build: foundry,
  },
  ice: {
    ground: [0xaccfe7, 0x92bbdb, 0xd1f3ff, 0x76b8da],
    signal: 0x41eaff,
    mist: 0xc5eeff,
    zenith: 0x468ad5,
    sky: 0xd3f5ff,
    key: 0xfff4eb,
    bounce: 0x759cd8,
    build: glacier,
  },
  storm: {
    ground: [0x30426b, 0x263457, 0x404b77, 0x302e5c],
    signal: 0xce96ff,
    mist: 0x708cd0,
    zenith: 0x23214b,
    sky: 0xa7cdff,
    key: 0xd5edff,
    bounce: 0x717cc5,
    build: canyon,
  },
  rot: {
    ground: [0x295443, 0x3e6454, 0x173a39, 0x566e4b],
    signal: 0xb5ff38,
    mist: 0x9fca72,
    zenith: 0x234560,
    sky: 0xd4ffc1,
    key: 0xffe3b9,
    bounce: 0x839685,
    build: bog,
  },
  city: {
    ground: [0x6a646c, 0x8a796f, 0x66606c, 0x514754],
    signal: 0xffbe53,
    mist: 0xffbb84,
    zenith: 0x6a6794,
    sky: 0xffebe4,
    key: 0xffdd98,
    bounce: 0xbca0c4,
    build: ruin,
  },
  abyss: {
    ground: [0x342957, 0x493466, 0x281f44, 0x4e4273],
    signal: 0xff56be,
    mist: 0x9856ce,
    zenith: 0x181438,
    sky: 0xcbbcff,
    key: 0xefd8ff,
    bounce: 0x944bce,
    build: rift,
  },
}

// Batch owns its buffers but shares the game materials. Clones in adjacent
// sections share buffers too. Never release a car, texture or global material.
export function release(root) {
  const buffers = new Set()
  root.removeFromParent()
  root.traverse((o) => {
    if (o.isSprite) o.material.dispose()
    else if (o.geometry) buffers.add(o.geometry)
  })
  for (const g of buffers) g.dispose()
}
export function pack(root, b, l) {
  if (b.p.length) {
    const mesh = b.build()
    mesh.castShadow = false
    root.add(mesh)
  }
  if (l?.p.length) root.add(l.build('light'))
}
const lampTint = new Color()
// A decal in the contact-shadow stream keeps light pools to one pass per
// section, including the software path without dynamic lights.
export function spill(b, c, x, y, z, w, d, power) {
  lampTint.set(c)
  const { r, g, b: blue } = lampTint
  for (let j = 0; j < 12; j++) {
    const u = (j * PI) / 6,
      v = ((j + 1) * PI) / 6
    b.sh.push(
      x,
      y,
      z,
      x + w * Math.cos(u),
      y,
      z + d * Math.sin(u),
      x + w * Math.cos(v),
      y,
      z + d * Math.sin(v),
    )
    b.sc.push(r, g, blue, power, r, g, blue, 0, r, g, blue, 0)
  }
}
function plate(b, c, x, y, z, w, d, shear = 0) {
  b.quad(c, [x - w, y, z - d], [x - w + shear, y, z + d], [x + w, y, z + d], [x + w - shear, y, z - d])
}
function scree(b, r, c, s, near, far, count, size) {
  for (let i = 0; i < count; i++) {
    const h = r(0.27, 1) * size
    b.rock(c, r(-half, half), 0.08, s * r(near, far), 1.35 * h, h, 1.1 * h, 0, r(0, PI))
  }
}
function fissure(batch, c, r, x, z, dx, dz, w, y = 0.036) {
  let a = x,
    b = z,
    thick = 0
  for (let j = 1; j <= 6; j++) {
    const u = x + (dx * j) / 6 + r(-0.58, 0.58)
    const v = z + (dz * j) / 6 + r(-0.54, 0.54)
    const width = j === 6 ? 0 : r(0.32, 1.1) * w
    const norm = 1 / Math.max(0.01, Math.hypot(dx, dz))
    const nx = -dz * norm,
      nz = dx * norm
    batch.quad(
      c,
      [a - nx * thick, y, b - nz * thick],
      [a + nx * thick, y, b + nz * thick],
      [u + nx * width, y, v + nz * width],
      [u - nx * width, y, v - nz * width],
    )
    a = u
    b = v
    thick = width
  }
}

function platform(b, l, r, s, outer) {
  if (outer) return
  for (let i = 0; i < 12; i++) {
    const x = (i - 5.5) * 2.4
    b.box(0x333553, x, 0.02, 7.6 * s, 2.32, 0.038, 11)
    b.box(0x242c42, x, 0.045, 3.58 * s, 0.33, 0.051, 2.4)
    b.box(0x84615b, x, 0.08, 4.51 * s, 0.69, 0.061, 0.38)
    b.box(0x1b2339, x, 0.084, 7.89 * s, 2.34, 0.07, 4.37)
    l.box(0xff8b42, x, 0.126, 7.89 * s, 2.32, 0.044, 0.29)
    if (i % 2 === 0) {
      for (const a of sides)
        b.bar(0x505370, x - 1.19, 0.2, s * 7.9 + a * 2.2, x + 1.19, 0.2, s * 7.9 - a * 2.2, 0.25)
      b.box(night, x, 0.45, 5.6 * s, 0.43, 0.87, 0.5)
      l.box(0xffb55c, x, 0.88, 5.6 * s, 0.47, 0.15, 0.54)
    }
  }
  b.box(night, 0, 0.64, 5.6 * s, section, 0.15, 0.15)
  b.box(0x946652, 0, 0.095, s * 2.37, section, 0.155, 0.16)
}

function foundry(b, l, r, s, outer, lite) {
  if (!outer) {
    plate(l, 0xf44618, 0, 0.021, 10.65 * s, half, 1.58)
    for (let i = 0; i < (lite ? 13 : 27); i++) {
      plate(
        l,
        i % 3 ? 0xff8a1c : 0xffcf44,
        r(-13, 13),
        0.027,
        s * r(9.4, 11.96),
        r(0.25, 1.85),
        r(0.04, 0.24),
        0.28,
      )
    }
    scree(b, r, 0x3e2733, s, 8.78, 9.4, 22, 0.65)
    for (let i = 0; i < 4; i++) {
      const x = i * 7.2 - 12
      const split = x + r(-1.3, 1.7)
      fissure(l, 0xfe5f1e, r, split, 9.4 * s, 2.8, -s * r(3.2, 6.6), 0.15)
      if (!lite) fissure(l, 0xe74725, r, split + 0.64, 7.22 * s, -2, -s * r(1.7, 3.2), 0.076, 0.039)
      spill(b, 0xff4814, x, 0.06, 9.18 * s, 5.1, 4.1, 0.32)
      plate(l, 0xffb422, x + 3.48, 0.037, 9.23 * s, 3.07, 0.11)
      b.box(night, x, 0.17, 10.65 * s, 0.62, 0.46, 4.4)
      b.box(0x904238, x, 0.46, 10.65 * s, 0.7, 0.14, 4.7)
      for (const a of sides) {
        b.box(night, x, 0.54, (10.65 + a * 2.22) * s, 0.87, 0.32, 0.51)
        l.box(0xffb843, x, 0.73, (10.65 + a * 2.22) * s, 0.54, 0.095, 0.29)
      }
      b.shade(x, 8.32 * s, 1.2, 0.87, 0.059)
      if (i % 2)
        for (let k = 0; k < 3; k++) plate(b, brass, x + k * 0.56, 0.042, 3.84 * s, 0.13, 0.56, 0.36 * s)
    }
    return
  }
  scree(b, r, 0x482f38, s, 15.2, 20, 13, 2.8)
  const z = 18.6 * s
  for (const [x, w] of [
    [-7, 2.6],
    [6.3, 1.8],
  ]) {
    const h = r(7.8, 12)
    b.cyl(0x9c4438, x, h * 0.53, z, w * 0.66, w, h, 10)
    for (let j = 0; j < 4; j++) {
      const y = h * (0.26 + 0.24 * j),
        radius = (1 - j * 0.09) * w
      b.cyl(night, x, y, z, radius * 1.15, radius * 1.18, 0.6, 10)
      l.cyl(0xff6620, x, y + 0.4, z, radius, radius, 0.22, 10)
    }
    l.cyl(0xffcd6f, x, h + 0.16, z, w * 0.71, w * 0.71, 0.09, 10)
    for (const side of sides) {
      const px = x + side * (w + 0.53)
      b.tube(0x463847, px, 0, z, px, h * 0.72, z, 0.54)
      b.tube(0x463847, px, h * 0.72, z, x, h * 0.77, z, 0.53)
    }
    b.box(night, x, 2.1, 15.4 * s, 5.9, 4.2, 2.74)
    l.box(0xff581d, x, 1.66, 13.98 * s, 3.24, 2.8, 0.21)
    for (let i = -1; i <= 1; i++) b.box(0x4e3540, x + 0.84 * i, 1.62, 13.77 * s, 0.19, 3.3, 0.3)
    for (const a of sides) {
      const u = x + a * 2.04
      b.box(iron, u, 2.15, s * 13.94, 0.5, 4.25, 0.88)
      l.box(0xff9937, u, 2.19, 13.48 * s, 0.21, 2.5, 0.16)
    }
    b.box(0x8c4c44, x, 4.08, s * 14.66, 6.3, 0.32, 2.29)
    b.box(0xef8733, x, 3.68, s * 13.87, 4.07, 0.18, 0.51)
  }
  b.box(iron, 0, 4.9, 18 * s, section, 0.64, 1.25)
  if (!lite)
    for (let i = 0; i < 4; i++) {
      const x = -10 + i * 7,
        h = r(11, 21)
      b.cyl(0x573342, x, h * 0.5, 27 * s, 0.82, 1.5, h, 7)
      l.cyl(0xff8c33, x, h, 27 * s, 0.83, 0.83, 0.36, 7)
    }
}

function glacier(b, l, r, s, outer, lite) {
  if (!outer) {
    for (let i = 0; i < 4; i++) {
      const x = i * 7.16 - 10.95 + r(-0.82, 0.92),
        z = r(8.67, 10.21) * s
      b.rock(0x3181aa, x, -0.15, z, r(3.8, 5.28), 0.28, r(2.4, 4.32), 0, r(-0.3, 0.3))
      fissure(b, 0x548db4, r, x - 1, z, 4.86, -s * r(3.5, 6.27), 0.2)
      const h = r(0.31, 0.73),
        w = r(3.18, 5.16),
        zz = s * r(12.31, 12.68)
      b.rock(0x89bde2, x, 0, zz, w, h, 1.07)
      b.rock(0xf4ffff, x, 0.28, zz, w * 0.86, h * 0.95, 1.02)
      b.shade(x, zz, w * 1.22, 3.3, 0.147, 0.44)
      if (i % 2) {
        const x2 = x - 0.82,
          z2 = r(6.31, 7.86) * s
        b.box(0xc32d2a, x2, 0.71, z2, 0.12, 1.53, 0.12)
        b.box(0xffffff, x2, 0.81, z2, 0.14, 0.32, 0.14)
        b.tri(0xe82e20, [x2, 1.41, z2], [x2, 1.09, z2], [x2 - 0.84, 1.23, z2 - 0.25])
        b.shade(x2, z2, 0.64, 0.38, 0.151)
      } else {
        for (let j = 0; j < 3; j++) {
          const h = r(1.02, 1.86),
            u = x + j * 0.72
          b.cyl(0x4badd6, u, 0.33, zz, 0.47, 0.23, h, 5, 0.23 - j * 0.18)
          b.cyl(
            0xc3f7ff,
            u - h * 0.5 * (0.23 - j * 0.18),
            0.47 + h * 0.5,
            zz,
            0.02,
            0.53,
            0.71,
            5,
            0.23 - j * 0.18,
          )
        }
      }
    }
    scree(b, r, 0xe6fbff, s, 6.96, 10, 12, 0.55)
    return
  }
  for (let i = 0; i < 6; i++) {
    const x = r(-half, half),
      h = r(8, 22)
    b.cyl(0x447ab1, x, h * 0.36, 28 * s, 0.2, 8, h, 6, 0.21)
    b.cyl(0xe6fbff, x - h * 0.07, h * 0.64, 28 * s, 0.12, 4.15, h * 0.47, 6, 0.21)
  }
  for (let i = 0; i < (lite ? 6 : 12); i++) {
    const x = r(-half, half),
      z = r(14.4, 23) * s,
      h = r(2.7, 9.9)
    b.cyl(0x473957, x, h * 0.22, z, 0.12, 0.27, h * 0.44, 5)
    b.shade(x, z, h * 0.47, h * 0.38, 0.031, 0.57)
    for (let j = 0; j < 3; j++) {
      const w = h * (0.29 - 0.055 * j),
        y = h * (0.43 + 0.186 * j)
      b.cyl(0x125969, x, y, z, 0.05, w, h * 0.52, 6)
      b.cyl(0xebfdff, x, y + h * 0.052, z, 0.02, w * 0.96, h * 0.49, 6)
    }
  }
  scree(b, r, 0xeef9ff, s, 14, 17, 14, 1.42)
}

function canyon(b, l, r, s, outer, lite) {
  if (!outer) {
    for (let i = 0; i < 6; i++) {
      const x = -12 + i * 4.8
      const z = s * r(4.9, 7.79)
      const w = r(1.3, 3.5)
      b.rock(0x416ba0, x, -0.05, z, w, 0.14, r(0.61, 2.25), 0, r(-0.27, 0.13))
      plate(b, 0x7194c9, x, 0.105, z, 0.41 * w, 0.046, 0.13 * s)
      b.cyl(0x212447, x, 0, 12.91 * s, 2.86, 3.16, r(0.22, 0.66), 6)
      b.box(night, x, 0.21, 8.71 * s, 1.86, 0.32, 0.29)
      for (let k = 0; k < 3; k++)
        l.box(0xffbb4a, x + 0.53 * (k - 1), 0.35, 8.71 * s, 0.26, 0.16, 0.31, 0, 0.48)
      if (i % 3 === 0) {
        b.cyl(night, x, 0.55, 12.72 * s, 0.63, 0.95, 1.12, 7)
        b.cyl(iron, x, 1.44, 12.72 * s, 0.23, 0.37, 1.72, 7)
        for (let k = 0; k < 3; k++) {
          b.cyl(0x465673, x, 1.27 + k * 0.33, 12.72 * s, 0.53, 0.53, 0.18, 7)
          l.cyl(0x35e6ff, x, 1.42 + k * 0.33, 12.72 * s, 0.36, 0.36, 0.12, 7)
        }
        l.rock(0xbaf9ff, x, 2.39, 12.72 * s, 0.23, 0.51, 0.23)
        spill(b, 0x38cfff, x, 0.129, s * 11.24, 2.7, 3.6, 0.39)
        fissure(l, 0x66bcff, r, x, 11.61 * s, 3.82, -s * r(3.6, 7.9), 0.071, 0.11)
      }
    }
    return
  }
  for (let i = 0; i < 12; i++) {
    const h = r(5, 21),
      x = r(-half, half),
      z = r(19, 32) * s
    b.cyl(0x243459, x, h * 0.4, z, 2.6, 4.1, h, 5, 0.08)
    b.cyl(0x3f618d, x - h * 0.038, h * 0.88, z, 2.68, 2.73, 0.48, 5)
  }
  const z = 15.75 * s
  for (const side of sides) {
    b.bar(night, side * 1.86, 0, z, side * 0.63, 11, z, 0.33)
    for (let i = 0; i < 5; i++) {
      const w = 1.86 - i * 0.25
      b.bar(iron, side * w, 2 * i, z, -side * (w - 0.25), 2 * i + 2, z, 0.15)
    }
  }
  for (let i = 0; i < 2; i++) {
    const y = 8 + i * 2.5
    b.box(0x253455, 0, y, z, 8.9 - 3 * i, 0.37, 0.74)
    for (const side of sides) {
      const x = side * (3.91 - 1.5 * i)
      l.cyl(0x69efff, x, y - 0.52, z, 0.23, 0.26, 0.9, 6)
      if (lite || side < 0) continue
      for (let k = 0; k < 4; k++) {
        const tx = x + k * section * 0.25
        const sag = (j) => y - 1 - 0.39 * j * (4 - j)
        b.bar(night, tx, sag(k), z, tx + section * 0.25, sag(k + 1), z, 0.08)
      }
    }
  }
  l.rock(0xffd941, 0, 11.32, z, 0.25, 0.9, 0.25)
}

function mushroom(b, l, x, y, z, w) {
  b.cyl(0xae8171, x, y + w * 0.67, z, 0.24 * w, 0.39 * w, 1.54 * w, 6)
  l.cyl(0xb9ff50, x, y + 1.39 * w, z, w * 0.81, w, 0.32 * w, 8)
  b.cyl(0x99244a, x, y + 1.72 * w, z, w * 0.5, w * 1.16, 0.6 * w, 8)
  b.cyl(0xf44761, x, y + 2.12 * w, z, w * 0.16, w * 0.58, 0.24 * w, 8)
  for (const a of sides)
    l.rock(0xffc879, x + 0.61 * w * a, y + 1.91 * w, z - 0.28 * w * a, w * 0.17, w * 0.13, w * 0.18)
  b.shade(x, z, 1.93 * w, 1.45 * w, 0.087, 0.78)
}
function bog(b, l, r, s, outer, lite) {
  if (!outer) {
    for (let i = 0; i < 4; i++) {
      const x = -10.3 + i * 6.9 + r(-1.4, 1.2),
        z = r(6.4, 9.82) * s
      const w = r(1.15, 2.69)
      b.cyl(0x5d9037, x, 0.026, z, w, w, 0.047, 7)
      b.cyl(0x37654a, x, 0.052, z, w * 0.86, w * 0.89, 0.022, 7)
      spill(b, 0xadf524, x, 0.075, z, w * 1.59, w * 1.42, 0.49)
      for (let j = 0; j < 5; j++) {
        const u = r(-0.62, 0.62) * w + x,
          v = r(-0.68, 0.68) * w + z
        l.rock(0xacff3b, u, 0.095, v, 0.17, r(0.08, 0.29), 0.19)
      }
      const stem = s * r(12.14, 12.69)
      mushroom(b, l, x, 0, stem, r(0.41, 0.96))
      if (i % 3) mushroom(b, l, x + r(0.8, 1.5), 0, s * 11.62, r(0.26, 0.53))
      const x1 = x + r(-1.94, 1.94),
        z1 = r(5.7, 7.25) * s
      b.tube(0x532d48, x - 0.15, 0.1, stem, x1, 0.14, z1, 0.36, 0.19)
      b.tube(0x672b51, x1, 0.14, z1, x + r(-2.3, 2.3), 0.023, s * r(3.2, 4.5), 0.2, 0.016)
      if (!lite) {
        b.tube(0x532d48, x1, 0.14, z1, x1 - 1.3, 0.042, z1 - 0.35 * s, 0.12, 0.026)
        for (let j = 0; j < 4; j++)
          b.tube(
            0x62543c,
            x - 1.3,
            0,
            stem,
            x - 1.94 + j * 0.41,
            r(0.68, 1.63),
            stem + 0.28 * s,
            0.24,
            0.027,
            4,
          )
      }
    }
    return
  }
  for (let i = 0; i < 6; i++) {
    const x = -11 + i * 4.8,
      z = r(15.7, 23) * s,
      h = r(6, 12)
    b.tube(0x432439, x, 0, z, x - 1.4, h * 0.48, z, 2.36, 1.06)
    b.tube(0x49213a, x - 1.4, h * 0.48, z, x + 1.2, h, z + 1, 1.1, 0.21)
    b.tube(0x432439, x - 1.4, h * 0.48, z, x - 3.8, h * 0.74, z, 0.64, 0.03)
    b.rock(0x592d51, x + 1.1, h - 0.15, z, 1.32, 2.2, 1.27)
    l.rock(0xc4fd51, x + 1.13, h, z - s * 0.66, 0.75, 1.69, 0.68)
    if (!lite) mushroom(b, l, x - 1, 0, z - 2.1 * s, r(0.97, 2.45))
  }
  scree(b, r, 0x244635, s, 22, 32, 12, 7)
}

function ruin(b, l, r, s, outer, lite) {
  if (!outer) {
    plate(b, 0x41465a, 0, 0.017, 8.63 * s, half, 3.47)
    plate(b, 0xc4966b, 0, 0.022, 5.55 * s, half, 0.09)
    for (let i = 0; i < 6; i++) plate(b, 0xd4b792, -12 + i * 4.8, 0.024, 8.63 * s, 1.16, 0.073)
    for (let i = 0; i < 7; i++) plate(b, 0xa6a1a1, -8.81, 0.029, (6.04 + i * 0.83) * s, 0.81, 0.19)
    for (let i = 0; i < 4; i++) {
      const x = i * 7.1 - 10 + r(-1.6, 1.1)
      fissure(b, 0x272737, r, x, 11.83 * s, 2.11, -s * r(2.8, 6.52), 0.091)
      b.rock(0x5a474c, x, 0.026, s * 4.75, 0.33, 0.24, 0.34)
      b.shade(x, 4.75 * s, 0.64, 0.37, 0.042)
    }
    const x = r(-5.41, 8.4),
      z = s * 12.23,
      a = r(-0.27, 0.34)
    const paint = s > 0 ? 0xb4412b : 0xd48b31
    function chassis(c, u, y, v, width, height, depth) {
      b.box(
        c,
        x + u * Math.cos(a) + v * Math.sin(a),
        y,
        z - u * Math.sin(a) + v * Math.cos(a),
        width,
        height,
        depth,
        0.038,
        a,
      )
    }
    chassis(paint, 0, 0.65, 0, 3.72, 0.69, 1.71)
    chassis(0x182c48, -0.22, 1.18, 0, 2.31, 0.58, 1.48)
    chassis(paint, -0.31, 1.46, 0, 2.04, 0.18, 1.53)
    for (const k of sides) {
      chassis(0x1b1c27, k * 1.1, 0.39, 0, 0.62, 0.76, 1.87)
      chassis(0x272941, k * 1.84, 0.46, 0, 0.21, 0.21, 1.8)
      chassis(0xf2cb8f, 1.88, 0.73, k * 0.52, 0.12, 0.17, 0.42)
      chassis(0x3f3a52, -0.18, 1.14, k * 0.74, 0.18, 0.58, 0.075)
    }
    b.shade(x, z, 3.25, 2.18, 0.281, 0.94)
    b.box(0x60586a, 0, 0.11, 12.57 * s, section, 0.26, 1.19)
    b.box(0xb3a491, 0, 0.19, 12.04 * s, section, 0.17, 0.17)
    for (let i = 0; i < 3; i++) {
      b.rock(0x454b50, 10 + i, 0.46, 12.47 * s, 1.2, 0.59, 0.68)
      b.rock(0x686537, 10 + i, 0.97, 12.47 * s, 1.03, 0.47, 0.74)
    }
    b.box(iron, -10.4, 1.65, 12.25 * s, 0.14, 3.3, 0.16, 0.16)
    b.box(night, -11, 3.34, 12.25 * s, 0.65, 1.51, 0.66, 0.16)
    for (let i = 0; i < 3; i++)
      l.rock(
        [0x512f3a, 0x574039, 0xff422b][i],
        -10.91 - i * 0.071,
        2.9 + i * 0.45,
        11.93 * s,
        0.24,
        0.24,
        0.09,
      )
    scree(b, r, 0x5a484a, s, 10.82, 12.76, 10, 0.64)
    b.shade(-10.45, 12.25 * s, 1.19, 1.16, 0.28)
    return
  }
  for (let i = 0; i < 7; i++) {
    const x = -11 + (i % 4) * 7.2,
      z = s * (i < 4 ? 17.58 : 25),
      h = r(6, 15) + (i < 4 ? 0 : 7)
    const paint = i % 2 ? 0x80606b : 0x555172
    b.shade(x, z, 5.11, 4.31, 0.05, 0.74)
    b.box(paint, x, h * 0.43, z, 6.12, h * 0.88, 6.24)
    for (let k = 0; k < 3; k++) {
      const a = x + 2 * k - 2
      b.box(paint, a, h * 0.89, z, 1.99, r(0.18, 0.36) * h, 5.97)
      b.bar(night, a, h * 0.93, z, a - 0.47, h * 1.14, z, 0.17)
    }
    for (let j = 0; j < h * 0.4; j++) {
      const y = 1.1 + j * 2
      b.box(0x363047, x, y, z, 6.18, 1.06, 6.34)
      if (!lite || i < 4)
        for (let k = 0; k < 3; k++) {
          const a = x - 1.95 + k * 1.92
          b.box(paint, a - 0.96, y, z - 3.16 * s, 0.34, 1.13, 0.16)
          if (r() < 0.43) l.box(0xffba63, a, y, z - 3.175 * s, 1.34, 0.86, 0.14)
        }
    }
    if (i === 1) {
      b.box(0xb73636, x + 1.96, 4.42, z - 3.44 * s, 1.87, 6.32, 0.83, 0.11)
      for (let k = 0; k < 4; k++)
        l.box(0xffce83, x + 2.19 - k * 0.15, 2.4 + k * 1.39, z - 3.92 * s, 1.22, 0.21, 0.14, 0.13)
    }
  }
}

function shard(b, l, x, y, z, h, w) {
  b.cyl(0x593285, x, y + h * 0.35, z, w, 0.06, h * 0.7, 5, 0.18)
  b.cyl(0x774dba, x - h * 0.09, y + h * 0.82, z, 0.01, w, h * 0.34, 5, 0.18)
  l.tube(0xcb78ff, x, y + h * 0.27, z - w * 0.4, x - h * 0.12, y + h * 0.86, z - w, 0.09 * w, 0.06 * w, 4)
}
function rift(b, l, r, s, outer, lite) {
  if (!outer) {
    plate(b, 0x130d2c, 0, 0.024, 10.64 * s, half, 2.54)
    for (let i = 0; i < 6; i++) {
      const x = -12 + i * 4.8 + r(-0.61, 0.61),
        z = s * r(7.18, 8.71),
        h = r(0.25, 0.86),
        width = r(2.16, 3.11)
      b.cyl(0x392961, x, 0, z, width, width + 0.37, h, 5)
      l.cyl(i % 2 ? 0x7645dc : 0xb537db, x, 0.44 * h, z, width, width, 0.052, 5)
      b.cyl(0x47336e, x, 0.54 * h, z, width - 0.25, width - 0.09, 0.21, 5)
      fissure(l, 0xb755ff, r, x, 7.32 * s, 3.52, -s * r(3.1, 4.67), 0.13)
      const u = x + r(-0.86, 0.86),
        v = r(11.94, 12.87) * s
      shard(b, l, u, r(0.19, 0.67), v, r(0.66, 1.84), r(0.49, 1.06))
      spill(b, 0x9457ff, u, 0.078, v, 2.91, 2.64, 0.66)
      if (!lite) shard(b, l, u + 0.87, 0.27, v - 1.1 * s, 0.65, 0.29)
      for (let j = 0; j < 6; j++)
        l.rock(j % 2 ? 0x835cff : 0xffcaff, x + r(-2, 2), 0.05, s * r(8.24, 13), 0.066, 0.09, 0.057)
    }
    return
  }
  for (let i = 0; i < 10; i++) {
    const x = r(-half, half),
      z = s * r(16, 31),
      h = r(3, 15)
    shard(b, l, x, r(0.42, 6), z, h, h * 0.19)
  }
  const z = s * 16.5
  for (let k = 0; k < 20; k++) {
    const a = (PI * k) / 10,
      u = Math.cos(a),
      v = Math.sin(a)
    b.box(0x2d1f4c, 4.6 * u, 5 + 4.6 * v, z, 0.72, 1.33, 1.49, a)
    l.box(k % 5 ? 0xa05aff : 0xfccaff, 4.16 * u, 5 + 4.16 * v, z, 0.27, 1.21, 1.39, a)
    if (!lite) l.box(0xed83ff, 4.57 * u, 5 + 4.57 * v, z - 0.77 * s, 0.24, 0.26, 0.09, a)
  }
  l.rock(0xe0abff, 0, 5, z, 0.65, 2.29, 0.83)
}

function terrain(id, lite) {
  const { ground, build, signal } = landscapes[id]
  const r = random(signal)
  const bed = new Group()
  const b = new Batch(),
    l = new Batch()
  for (let i = 0; i < 12; i++) {
    const z0 = ((i - 6) * bank) / 6,
      z1 = ((i - 5) * bank) / 6
    const first = b.c.length
    b.quad(ground[0], [-half, 0, z0], [-half, 0, z1], [half, 0, z1], [half, 0, z0])
    for (let j = first; j < b.c.length; j += 3) {
      const lateral = Math.abs(b.p[j + 2])
      const shade = 0.63 + 0.37 * Math.sin((lateral * PI) / bank)
      for (let k = 0; k < 3; k++) b.c[j + k] *= shade
    }
  }
  for (let i = 0; i < (lite ? 46 : 94); i++) {
    const x = r(-13, 13),
      z = r(2.33, 11.84) * sides[i % 2]
    const w = r(0.11, 1.32),
      d = r(0.13, 0.51)
    b.quad(ground[1 + (i % 3)], [x - w, 0.01, z], [x, 0.01, z + d], [x + w, 0.01, z], [x + 0.28, 0.01, z - d])
  }
  b.box(0x433846, 0, 0.042, 0, section, 0.084, 3.69)
  for (let j = 0; j < 32; j++) {
    const x = (j - 15.5) * 0.9
    b.box(0x292938, x, 0.122, 0, 0.31, 0.09, 3.36)
    if (j % 4 === 0) for (const s of sides) l.box(signal, x, 0.19, s * 1.43, 0.23, 0.075, 0.24)
  }
  for (const s of sides) {
    b.box(iron, 0, 0.18, 0.94 * s, section, 0.14, 0.183)
    b.box(0xded9c9, 0, 0.26, 0.94 * s, section, 0.044, 0.17)
    b.box(0x302c39, 0, 0.053, 1.84 * s, section, 0.098, 0.18)
    for (let j = 0; j < 18; j++) {
      const x = (j - 8.5) * 1.6
      const z = 2.27 * s
      b.rock(ground[2], x, 0.02, z, r(0.33, 0.61), r(0.11, 0.22), 0.36, 0, r(-0.36, 0.36))
      if (j % 3 === 0) {
        b.box(night, x, 0.14, 1.74 * s, 0.29, 0.28, 0.36)
        b.box(0xcca56b, x, 0.29, 1.74 * s, 0.19, 0.044, 0.27)
      }
    }
    build(b, l, r, s, false, lite)
  }
  pack(bed, b, l)
  const laneBounds = new Box3().setFromObject(bed)
  const rock = new Batch(),
    light = new Batch()
  build(rock, light, r, -1, true, lite)
  const left = group(bed)
  pack(left, rock, light)
  const right = left.clone()
  right.rotation.y = PI
  bed.add(right)
  return { bed, laneBounds, bankBounds: new Box3().setFromObject(left) }
}

// The default bounding spheres enclose large parts of the opposite bank.
// Test the lane and each skyline separately, using their cached local boxes.
const frustum = new Frustum(),
  matrix = new Matrix4(),
  bounds = new Box3()
function visible(box, x, z, direction, height = 1) {
  matrix.makeScale(direction, height, direction).setPosition(x, 0, z)
  return frustum.intersectsBox(bounds.copy(box).applyMatrix4(matrix))
}

// Only the fork can own two destination roads. Their inner banks touch,
// then the discarded bank leaves the frame behind the selected locomotive.
export class Corridor {
  offset = 0
  constructor(parent, id, lite) {
    this.id = id
    this.root = group(parent)
    const { bed, laneBounds, bankBounds } = terrain(id, lite)
    this.laneBounds = laneBounds
    this.bankBounds = bankBounds
    this.slabs = Array.from({ length: 8 }, (_, i) => (i ? bed.clone() : bed))
    this.root.add(...this.slabs)
  }
  position(view, origin, z, end = 0, bankSide = 0, inner = 0) {
    const { camera } = view,
      eye = camera.position
    frustum.setFromProjectionMatrix(
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    const radius = clamp(eye.length() * 1.14 + 24, end ? 103 : 64, 119)
    const mid = Math.round(-origin / section)
    this.root.position.z = z
    for (let n = 0; n < this.slabs.length; n++) {
      const slab = this.slabs[n]
      const i = mid + n - 4,
        x = origin + (i + 0.5) * section
      slab.visible = Math.abs(x) < radius && (!end || (end > 0 ? i >= 0 : i < 0))
      if (!slab.visible) continue
      slab.position.x = x
      // Alternate the direction of wrecks, trees and seams without a
      // second copy of the terrain in GPU memory.
      const direction = (i + this.offset) % 2 ? -1 : 1
      slab.rotation.y = direction < 0 ? PI : 0
      const len = slab.children.length
      const lane = visible(this.laneBounds, x, z, direction)
      for (let j = 0; j < len - 2; j++) slab.children[j].visible = lane
      for (let k = 0; k < 2; k++) {
        const wing = slab.children[len - 2 + k],
          s = sides[k] * direction
        // Fold distant architecture below the player when orbiting to the
        // opposite flank. The combat lanes and all hit targets stay level.
        const height = bankSide && s !== bankSide ? inner : 1
        wing.scale.y = height * (1 - 0.87 * clamp(((eye.z - z) * s - 2) / 11, 0, 1))
        wing.visible = height > 0 && visible(this.bankBounds, x, z, -s, wing.scale.y)
      }
    }
  }
  destroy() {
    release(this.root)
  }
}
