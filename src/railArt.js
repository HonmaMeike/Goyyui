import { chibiHead } from './railPeople.js'
import { Batch, PI, random, place, group } from './scene.js'
const black = 0x202431,
  tyre = 0x181d27,
  steel = 0x53606a,
  tin = 0xb8b8a3,
  red = 0xb73518,
  beige = 0xffd994
const S = [-1, 1],
  pick = (r, a) => a[Math.floor(r(0, a.length))]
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
