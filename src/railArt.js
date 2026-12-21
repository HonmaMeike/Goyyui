import { chibiHead } from './railPeople.js'
import { Batch, PI, T, random, place, glow, group } from './scene.js'
const black = 0x202431,
  tyre = 0x181d27,
  steel = 0x53606a,
  tin = 0xb8b8a3,
  accent = 0xffb41c,
  red = 0xb73518,
  orange = 0xef5617,
  beige = 0xffd994
const S = [-1, 1],
  pick = (r, a) => a[Math.floor(r(0, a.length))]
export function chassis(b, L) {
  b.box(black, 0, 0.78, 0, L, 0.38, 2.15)
  b.box(steel, 0, 0.96, 0, L + 0.12, 0.12, 2.32)
  b.box(tyre, 0, 0.57, 0, L + 0.65, 0.18, 0.42)
  b.shade(0, 0, L * 0.83, 2, 0.149, 0.9).cast(0, 0, L * 0.49, 1.08, 2.46, 0.151, 0.32)
  for (const i of S) {
    b.box(tyre, i * (L / 2 + 0.05), 0.69, 0, 0.14, 0.43, 2)
    for (const j of S) {
      b.box(black, i * L * 0.31, 0.52, j, 0.34 * L, 0.33, 0.19)
      for (const k of S) {
        const x = i * (L * 0.31 + k * 0.39)
        b.cyl(tyre, x, 0.5, j * 0.98, 0.385, 0.385, 0.3, 12, 0, 0, PI / 2)
        b.cyl(steel, x, 0.5, j * 1.16, 0.25, 0.25, 0.1, 9, 0, 0, PI / 2)
        b.cyl(black, x, 0.5, j * 1.23, 0.112, 0.112, 0.06, 8, 0, 0, PI / 2)
      }
      b.box(steel, i * L * 0.31, 0.49, j * 1.277, 1.16, 0.085, 0.065)
    }
  }
}
export function engine(b, bodyPaint = orange) {
  chassis(b, 5.55)
  b.box(bodyPaint, -0.29, 1.67, 0, 4.93, 1.35, 2.04)
  b.box(black, -0.88, 2.38, 0, 3.94, 0.19, 2.07)
  b.box(steel, 1.08, 2.02, 0, 2.55, 1.52, 2.2)
  b.box(black, 1.05, 2.5, 0, 2.65, 0.89, 2.24)
  b.box(bodyPaint, 1, 2.99, 0, 2.5, 0.16, 2.39)
  b.box(black, 1, 3.11, 0, 2.32, 0.1, 2.1)
  b.box(bodyPaint, 2.42, 2.09, 0, 0.25, 1.86, 2.31, 0.25)
  b.box(black, 2.48, 2.48, 0, 0.19, 0.87, 2.34, 0.25)
  b.box(bodyPaint, 2.52, 1.58, 0, 0.43, 0.94, 2.37, 0.16)
  b.box(black, 2.79, 1.52, 0, 0.11, 0.78, 2)
  b.box(black, 2.98, 0.8, 0, 0.19, 0.89, 2.69, 0.46)
  b.box(bodyPaint, 3, 0.75, 0, 0.21, 0.62, 2.56, 0.46)
  for (let i = -3; i <= 3; i++) {
    b.box(tyre, 3.126, 0.83, i * 0.354, 0.06, 0.79, 0.168, 0.46, 0, 0.45)
    b.box(black, 2.85, 1.59, i * 0.135, 0.093, 0.55, 0.076)
  }
  b.box(steel, 3.21, 0.38, 0, 0.18, 0.16, 2.85)
  b.box(steel, 2.71, 2.02, 0, 0.07, 0.065, 2.4)
  for (const j of S) {
    b.box(0x3d6670, 2.601, 2.47, j * 0.543, 0.045, 0.6, 0.93, 0.25)
    b.box(0x94b9af, 2.54, 2.69, j * 0.543, 0.056, 0.1, 0.91, 0.25)
    b.box(black, 2.71, 1.71, j * 0.839, 0.39, 0.64, 0.65)
    b.cyl(tyre, 2.941, 1.75, j * 0.838, 0.267, 0.267, 0.23, 10, PI / 2)
    b.box(bodyPaint, 1.32, 1.62, j * 1.124, 2.8, 0.93, 0.12)
    b.box(accent, 0.14, 1.4, j * 1.196, 0.16, 0.52, 0.07, -0.3)
    b.box(accent, 0.49, 1.4, j * 1.196, 0.16, 0.52, 0.07, -0.3)
    for (let i = 0; i < 3; i++) {
      b.box(0x365566, 0.49 + i * 0.7, 2.46, j * 1.134, 0.59, 0.64, 0.03)
      b.box(0x8eb3ab, 0.49 + i * 0.7, 2.7, j * 1.147, 0.59, 0.095, 0.03)
    }
    b.box(red, -1.46, 1.74, j * 1.04, 2.45, 0.94, 0.12)
    b.box(black, -1.48, 1.77, j * 1.12, 2.13, 0.72, 0.1)
    for (let i = 0; i < 9; i++) b.box(steel, -2.41 + i * 0.234, 1.8, j * 1.18, 0.09, 0.61, 0.07, 0.13)
    b.box(beige, -1.6, 1.24, j * 1.154, 2.28, 0.1, 0.05)
    b.box(tyre, -0.23, 1.24, j * 1.21, 0.15, 1.58, 0.08)
    b.box(tyre, 1.38, 1.56, j * 1.213, 0.78, 0.29, 0.065)
    b.box(tin, 1.38, 1.56, j * 1.25, 0.56, 0.13, 0.025)
    for (const x of [-2.65, -1.2, 0.1, 1.42, 2.63]) b.box(black, x, 1.31, j * 1.25, 0.049, 0.61, 0.046)
    b.box(tin, -0.03, 1.62, j * 1.25, 5.39, 0.055, 0.049)
    b.cyl(black, -2.28, 2.75, j * 0.64, 0.198, 0.2, 0.97, 8)
    b.cyl(steel, -2.28, 3.16, j * 0.64, 0.22, 0.2, 0.12, 8)
  }
  b.box(black, -1.14, 2.56, 0, 1.79, 0.29, 1.96)
  b.box(steel, -1.14, 2.75, 0, 1.45, 0.18, 1.59)
  b.box(black, 0.3, 3.59, -0.81, 0.049, 1.06, 0.05, 0.16)
  b.box(red, 0.14, 4.13, -0.81, 0.079, 0.2, 0.075)
}
function cargo(b) {
  chassis(b, 4.21)
  b.box(steel, 0, 1.7, 0, 4.14, 1.45, 2.07)
  b.box(0x49646a, 0, 1.8, 0, 4.13, 1.13, 2.22)
  b.box(orange, 0, 2.51, 0, 4.28, 0.22, 2.32)
  b.box(black, 0, 2.66, 0, 4, 0.09, 2.12)
  for (const i of S) {
    b.box(black, i * 1.09, 2.79, 0, 0.87, 0.24, 1.48)
    for (let k = 0; k < 5; k++) b.box(steel, i * 1.09, 2.945, (k - 2) * 0.26, 0.76, 0.1, 0.12)
    b.box(orange, 0, 1.488, i * 1.13, 4.12, 0.24, 0.071)
    for (let j = -2; j <= 2; j++) {
      b.box(black, j * 0.785, 1.969, i * 1.121, 0.65, 0.5, 0.1)
      b.box(0xffb958, j * 0.785, 1.969, i * 1.18, 0.5, 0.32, 0.014)
      b.box(steel, j * 0.785 + 0.385, 1.71, i * 1.156, 0.1, 1.38, 0.13)
    }
  }
}
function wagon(b, frost) {
  chassis(b, 4.21)
  const c = frost ? 0x43c9c8 : orange
  b.box(steel, 0, 1.19, 0, 4.12, 0.38, 2.26)
  b.cyl(black, 0, 1.57, 0, 1, 1.14, 0.47, 8)
  for (const s of S) {
    b.box(c, 0, 1.19, s * 1.15, 3.85, 0.26, 0.065)
    for (const j of S) {
      b.box(black, s * 1.55, 1.64, j * 0.72, 0.72, 0.54, 0.58)
      b.box(c, s * 1.55, 1.91, j * 0.72, 0.76, 0.14, 0.67)
      if (frost) b.cyl(0x74eeed, s * 1.55, 2.27, j * 0.72, 0.175, 0.18, 0.62, 6)
    }
  }
}
function gun(b, frost, engine) {
  const c = frost ? 0x25a0aa : orange
  b.cyl(tyre, 0, 0.17, 0, 0.7, 0.77, 0.39, 8)
  b.box(steel, 0, 0.59, 0, 1.53, 0.688, 1.24)
  b.box(black, -0.14, 0.956, 0, 1.22, 0.13, 1.06)
  b.box(c, -0.26, 1.06, 0, 0.67, 0.1, 0.82)
  for (const s of S) {
    b.box(c, -0.075, 0.63, s * 0.63, 1.32, 0.6, 0.17, 0.086)
    b.box(black, -0.22, 0.71, s * 0.73, 0.53, 0.16, 0.035)
    b.cyl(black, 1.2, 0.69, s * 0.27, 0.13, 0.13, 1.36, 8, PI / 2)
    b.cyl(frost ? 0x85ffff : steel, 1.161, 0.69, s * 0.272, 0.16, 0.16, 0.24, 8, PI / 2)
    b.cyl(black, 2, 0.69, s * 0.27, 0.19, 0.19, 0.54, 8, PI / 2)
    b.cyl(frost ? 0x85ffff : accent, 2.195, 0.69, s * 0.27, 0.2, 0.2, 0.09, 8, PI / 2)
  }
  if (engine) b.box(black, -0.76, 1.14, 0.56, 0.039, 1.24, 0.039, 0.1)
}
export function vehicle(scene, type) {
  let body = group(scene),
    stationary = new Batch()
  if (type === 'loco') engine(stationary)
  else if (type === 'coach') cargo(stationary)
  else wagon(stationary, type === 'ice')
  body.add(stationary.build())
  const tower = group(
    body,
    type === 'loco' ? -0.9 : 0,
    type === 'loco' ? 2.76 : 1.84,
    0,
    type === 'loco' ? 0.94 : 1,
  )
  if (type !== 'coach') {
    const rot = new Batch()
    gun(rot, type === 'ice', type === 'loco')
    tower.add(rot.build())
  }
  if (type === 'loco') {
    const bulbs = new Batch()
    for (const i of S) {
      bulbs.cyl(0xfff5ab, 3.063, 1.75, i * 0.838, 0.194, 0.194, 0.08, 10, PI / 2)
      glow(body, 0xffab0a, 3.18, 1.75, i * 0.838, 2.33)
      glow(body, 0xffcf65, 3.5, 1.75, i * 0.838, 0.92)
    }
    body.add(bulbs.build('light'))
    const headlamp = new T.PointLight(0xffbd60, 9, 6)
    place(body, headlamp, 4.14, 1.5, 0)
  }
  return { body, tower, t: 0, type }
}
function rubble(b, r, x, z, scale) {
  let y = 0.5 * scale
  b.rock(
    pick(r, [0x914938, 0x894438, 0xb36a50, 0x743d31]),
    x,
    y * 0.34,
    z,
    scale,
    y,
    r(0.33, 0.87) * scale,
    r(0, 1),
    r(0, 6),
  )
  b.shade(x + 0.19, z, scale * 1.78, scale)
}
function wreck(b, r, x, z, k) {
  const color = pick(r, [0x794f4b, 0x6f4d47, 0x814632, 0x644542])
  const w = r(3, 6),
    h = r(2, 4) * k,
    d = r(2.4, 4)
  b.box(color, x, h * 0.5, z, w, h, d)
  b.shade(x, z, w * 1.34, d * 1.14).cast(x, z, w / 2, d / 2, h)
  for (let j = 0; j < 4; j++) {
    const height = h + r(0.24, 2)
    b.box(color, x - w / 2 + 0.38 + ((w - 0.76) / 3) * j, height / 2, z, 0.73, height, d)
    b.box(black, x - w / 2 + 0.38 + ((w - 0.76) / 3) * j, height, z, 0.06, 1.17, 0.08, r(-0.32, 0.32))
  }
  for (let i = 0; i < h / 1.59; i++) {
    b.box(0x573730, x, i * 1.59 + 0.11, z, w + 0.28, 0.24, d + 0.25)
    for (let j = 0; j < 4; j++) {
      const c = r() < 0.16 ? 0xe48636 : 0x352731
      b.box(c, x - w * 0.363 + w * 0.244 * j, 0.845 + 1.59 * i, z + d / 2, 0.675, 0.85, 0.055)
    }
    b.box(0x382c32, x + w * 0.5, 1 + i * 1.59, z, 0.04, 0.74, d * 0.73)
  }
}
function pole(b, x, z, fall, r) {
  const c = 0x372832
  const h = r(5, 6)
  b.bar(c, x, 0, z, x + fall, h, z, 0.17)
  for (let j = 0; j < 2; j++) {
    b.box(c, x + fall, h - 0.34 - j * 0.72, z, 2.88 - j * 0.74, 0.11, 0.13, -fall / h)
    for (let i of S) b.box(steel, x + fall + i * (1.31 - j * 0.37), h - 0.21 - j * 0.74, z, 0.13, 0.28, 0.13)
  }
  b.shade(x, z, 1.13, 0.57).cast(x, z, 0.09, 0.09, h)
  for (const k of S) {
    const xx = x + fall + k * 1.2
    for (let j = 0; j < 4; j++) {
      const f = (t) => h - 0.23 - 4.4 * t * (1 - t)
      b.bar(c, xx + j * 3.6, f(j / 4), z, xx + (j + 1) * 3.6, f((j + 1) / 4), z, 0.035)
    }
  }
}
function cactus(b, x, z, h) {
  const c = 0x66613a
  b.cyl(c, x, h / 2, z, 0.128, 0.178, h, 6)
  for (let i of S) {
    b.tube(c, x, h * 0.43, z, x + i * 0.37, h * 0.46, z, 0.093)
    b.tube(c, x + i * 0.37, h * 0.46, z, x + i * 0.37, h * (0.756 + i * 0.09), z, 0.099, 0.081)
  }
  b.shade(x, z, 0.9, 0.42)
}
export const TILE = 14.4
export function tracks(b, r) {
  // Repeating ballast and two rails
  b.box(0x7b5450, 0, 0.04, 0, TILE, 0.075, 3.51)
  for (let i = 0; i < 16; i++) {
    const x = (i - 7.5) * 0.9
    b.box(0x48373a, x, 0.095, 0, 0.234, 0.107, 3.14)
    for (const j of S)
      b.rock(0xa07865, x + r(-0.25, 0.25), 0.094, j * r(1.58, 1.83), r(0.085, 0.29), 0.091, 0.158)
  }
  for (const i of S) {
    b.box(steel, 0, 0.18, i * 0.94, TILE, 0.132, 0.146)
    b.box(0xc2b9aa, 0, 0.26, i * 0.94, TILE, 0.045, 0.171)
  }
}
export function desert(scene, index, seed) {
  const b = new Batch(),
    r = random(seed + index * 3278)
  const ground = 0xd88b59
  b.box(ground, 0, -0.14, 0, TILE, 0.28, 65)
  for (let i = 0; i < 76; i++) {
    const x = r(-7, 7),
      z = r(-22, 14)
    let c = pick(r, [0xd18855, 0xc07453, 0xe59665, 0xe2935f])
    const w = r(0.15, 1.86),
      d = r(0.08, 0.73)
    b.quad(c, [x - w, 0.011, z], [x, 0.011, z + d], [x + w, 0.011, z], [x + 0.3, 0.011, z - d])
  }
  for (let i = 0; i < 50; i++) {
    let x = r(-7, 7),
      z = r(-15, 15)
    if (Math.abs(z) < 2) continue
    if (i < 24) rubble(b, r, x, z, r(0.07, 0.34))
    else {
      for (const j of S)
        b.tri(0xb9682d, [x - 0.16, 0.016, z], [x + j * 0.21, r(0.16, 0.51), z], [x + 0.07, 0.016, z - 0.09])
    }
  }
  for (let i = 0; i < 10; i++) {
    const x = r(-7, 7),
      z = r(12, 19) * (i % 2 ? 1 : -1)
    if (i < 6) rubble(b, r, x, z, r(0.61, 2.1))
    else if (r() < 0.6) cactus(b, x, z, r(1.5, 3.2))
  }
  tracks(b, r)
  pole(b, 0, -12.2, r(-0.52, 1.3), r)
  for (let i = -1; i < 2; i++) {
    const x = i * 5 + r(-0.44, 0.44)
    if (index % 3 !== 2 || r() < 0.5) wreck(b, r, x, r(-23, -18), r(0.8, 2.51))
    else rubble(b, r, x, -17, 4.3)
    b.ball(0xb66245, x, -1, r(-28, -24), r(6, 12), r(5, 12), 5)
    b.ball(0xc87550, x, -0.5, r(17, 21), r(5, 10), r(2, 4), 4)
  }
  if (index % 2 === 0) {
    b.box(steel, 4, 0.74, -10, 0.132, 1.7, 0.11)
    b.box(0xb23620, 4, 1.76, -10, 1.87, 0.66, 0.12)
    for (const s of S) b.box(beige, 4.08, 1.76 + s * 0.107, -9.907, 0.91, 0.073, 0.061, -s * 0.196)
  }
  if (index % 3 === 1) {
    b.box(0x60332c, 3, 0.623, 11, 3.96, 1.26, 1.83, -0.09, 0.36)
    b.box(0x4a3e3c, 3.12, 1.4, 11, 2.39, 1.62, 1.55, -0.09, 0.36)
    b.shade(3, 11, 3, 1.78)
  }
  const mesh = b.build()
  mesh.castShadow = false
  scene.add(mesh)
  return mesh
}
export function depot(scene) {
  const b = new Batch()
  const x = -8,
    z = -7.9
  for (let j of S)
    for (let k of S) {
      b.box(steel, x + j * 1.03, 1.95, z + k * 1.03, 0.18, 3.94, 0.18)
      b.bar(black, x + j * 1.03, 0.6, z + k * 1.03, x - j * 1.03, 3.5, z + k * 1.03, 0.11)
      b.bar(black, x + j * 1.03, 0.6, z + k * 1.03, x + j * 1.03, 3.5, z - k * 1.03, 0.11)
    }
  b.cyl(steel, x, 4, z, 1.93, 1.97, 0.23, 12)
  b.cyl(red, x, 5.47, z, 1.58, 1.58, 2.78, 14)
  b.cyl(0xeeb571, x, 5.55, z, 1.6, 1.6, 0.7, 14)
  for (let i of [4.3, 5.21, 5.91, 6.61]) b.cyl(black, x, i, z, 1.63, 1.63, 0.092, 14)
  b.cyl(black, x, 7.29, z, 0.1, 1.86, 0.9, 14)
  b.shade(x, z, 3.81, 2.6).cast(x, z, 1.57, 1.4, 6.6)
  for (let j of S) {
    b.box(black, 3 + 3 * j, 1.61, -9.25, 0.18, 3.24, 0.21)
    b.box(black, 3 + 3 * j, 1.61, -6.4, 0.18, 3.24, 0.21)
    b.box(tin, 3 + j * 3, 1.914, -6.4, 0.222, 0.71, 0.23)
  }
  b.box(red, 3, 3.32, -7.91, 7.87, 0.22, 4.46, 0, 0, 0.092)
  b.box(black, 3, 3.097, -5.76, 7.93, 0.25, 0.11)
  for (let j = 0; j < 6; j++) b.box(0xffb559, -0.58 + j * 1.37, 3.1, -5.67, 0.49, 0.247, 0.053)
  b.cast(3.62, -7.68, 3.77, 1.96, 3.31)
  for (let j = 0; j < 7; j++) b.shade(j, -7.3, 3, 3.89, 0.033, 0.35)
  for (let j = 0; j < 5; j++) {
    const x = 1 + j * 1.06
    b.cyl(j % 2 ? red : steel, x, 0.71, -8.52, 0.5, 0.5, 1.41, 9)
    b.cyl(black, x, 1.06, -8.52, 0.52, 0.52, 0.12, 9)
  }
  return place(scene, b.build())
}
export function loot(scene, rescue = false) {
  const b = new Batch()
  if (rescue) {
    for (const s of S) {
      b.box(black, s * 0.169, 0.29, 0, 0.245, 0.44, 0.28)
      b.ball(tyre, s * 0.175, 0.116, 0.085, 0.189, 0.128, 0.233)
    }
    b.ball(0x358a97, 0, 0.746, 0, 0.428, 0.369, 0.329)
    b.box(red, 0, 1.061, 0, 0.82, 0.18, 0.72)
    chibiHead(b, 'station')
    b.bar(0x38616a, -0.33, 0.949, 0, -0.488, 0.638, 0.088, 0.213)
    b.bar(0x39636d, 0.33, 0.939, 0, 0.736, 1.372, 0.097, 0.225)
    b.ball(tin, 0.795, 1.46, 0.126, 0.127, 0.144, 0.147)
    b.shade(0, 0, 0.9, 0.66).cast(0, 0, 0.22, 0.158, 1.85)
  } else {
    b.box(0xeab440, 0, 0.625, 0, 1.53, 1.25, 1.28)
    for (const i of S) {
      b.box(black, 0, 0.657, i * 0.668, 1.48, 0.26, 0.07)
      b.box(0x75513c, i * 0.53, 0.636, 0, 0.14, 1.32, 1.441)
      b.box(black, 0, 0.63 + i * 0.56, 0, 1.634, 0.15, 1.387)
    }
    b.box(beige, 0, 0.654, 0.724, 0.472, 0.138, 0.14)
    b.shade(0, 0, 1.77, 1.33).cast(0, 0, 0.75, 0.59, 1.2)
  }
  return place(scene, b.build())
}

// Segmented carapace, paired mandibles, independently moving leg sets.
export function bug(parent, kind) {
  const root = group(parent),
    b = new Batch(),
    hot = new Batch()
  const brute = kind === 'brute',
    boss = kind === 'queen',
    fly = kind === 'fly'
  const base = 0x241a31,
    shell = boss ? 0x921344 : brute ? 0x793352 : fly ? 0x654391 : 0x5c253b
  const highlight = fly ? 0xd696ff : 0xff4928
  b.ball(base, 0, 0.57, 0, 0.91, 0.57, 0.65)
  b.ball(shell, -0.23, 0.85, 0, 0.763, 0.61, 0.641)
  b.ball(base, 0.62, 0.62, 0, 0.533, 0.442, 0.51)
  b.shade(0, 0, 1.61, 1.31).cast(0, 0, 0.56, 0.47, 1.35, 0.031, 0.16)
  for (let i = 0; i < 3; i++) {
    b.rock(shell, 0.16 - i * 0.42, 1.19 - i * 0.072, 0, 0.26, brute || boss ? 0.49 : 0.27, 0.48, 0.43)
    hot.box(highlight, 0.23 - i * 0.44, 1.069 - i * 0.045, 0, 0.106, 0.07, 1)
  }
  for (let i of S) {
    b.tube(0xede0b5, 0.91, 0.53, i * 0.3, 1.39, 0.23, i * 0.33, 0.112, 0)
    hot.ball(0xff814c, 1.06, 0.725, i * 0.209, 0.089, 0.111, 0.145, 0.19)
    if (brute || boss) {
      b.rock(shell, 0.72, 1.034, i * 0.394, 0.461, 0.439, 0.421)
      b.tube(0xe7c58a, 0.72, 1.05, i * 0.45, 1.42, 1.72, i * 0.51, 0.22, 0)
    }
    if (boss) {
      b.rock(shell, -0.6, 0.9, i * 0.382, 0.86, 0.85, 0.48)
      b.tube(0xff603d, -0.65, 1, i * 0.44, -1.36, 1.78, i * 0.72, 0.284, 0)
    }
  }
  const torso = place(root, b.build())
  torso.add(hot.build('light'))
  const limbs = S.map((s) => {
    const l = new Batch()
    if (fly) {
      l.tri(0xbe90d8, [0.8, 0.95, 0], [-0.64, 0.9, 0], [-1.36, 1.55, 1.73 * s])
      l.tri(0x865fa9, [0.35, 0.91, 0], [-0.86, 0.89, 0], [-1.56, 1.09, 1.38 * s])
    } else
      for (let i = -1; i <= 1; i++) {
        const z = s * (i === 0 ? -1 : 1)
        l.tube(base, i * 0.41, 0.67, z * 0.4, i * 0.72, 0.84, z * 0.9, 0.124, 0.103)
        l.tube(base, i * 0.72, 0.84, z * 0.9, i * 0.86, 0.07, z * 1.09, 0.135, 0.026)
      }
    return place(root, l.build())
  })
  return { root, torso, limbs }
}
