import { Batch, PI, group, place, random, rand } from './scene.js'
import { seaBridge, stormWeather } from './railStorm.js'
import { TILE, desert, tracks } from './railArt.js'
const sides = [-1, 1],
  steel = 0x68504b,
  night = 0x443739
const pick = (r, p) => p[Math.floor(r(0, p.length))]
const surface = {
  dunes: [0xde9157, 0xc5704c, 0xe6a562, 0xb95a42],
  port: [0x207993, 0x47bbcb, 0x2586a0, 0x268baa],
  lake: [0x78c2d6, 0x66b6d0, 0x9dd6e0, 0xb5dfe0],
  forge: [0x65454a, 0x573942, 0x79504b, 0x7c584b],
  hive: [0x975257, 0xa85050, 0x914650, 0xb56459],
  wind: [0xb89e83, 0xb4967b, 0xc6b392, 0xc0a486],
  marsh: [0x346561, 0x45796f, 0x46766a, 0x42686c],
  city: [0x655d6c, 0x565569, 0x746877, 0x695c6c],
}

function ground(b, r, key) {
  const hues = surface[key]
  b.box(hues[0], 0, -0.27, 0, TILE, 0.54, key === 'wind' ? 21 : 76)
  for (let i = 0; i < 62; i++) {
    const x = r(-7, 7),
      z = r(-16, 14),
      w = r(0.26, 2.1),
      d = r(0.12, 0.82)
    if (key === 'wind' && Math.abs(z) > 9) continue
    // Horizontal diamonds, wound upward for bright faces on both render paths.
    b.quad(
      pick(r, hues),
      [x - w, 0.009, z],
      [x, 0.009, z + d],
      [x + w, 0.009, z],
      [x + r(-0.25, 0.25), 0.009, z - d],
    )
  }
  for (let i = 0; i < 24; i++) {
    const x = r(-7, 7),
      z = r(2, 10) * pick(r, sides),
      k = r(0.06, 0.35)
    if (key === 'marsh') {
      b.cyl(pick(r, [0x66944d, 0x9cb04a, 0x637c2d]), x, 0.05, z, k * 1.55, k * 1.55, 0.09, 6)
      if (i % 3 === 1) b.rock(0xffacd4, x, 0.19, z, 0.112, 0.17, 0.11)
    } else if (key !== 'wind')
      b.rock(key === 'lake' ? 0xe0f4ff : pick(r, hues), x, 0.04, z, k, k * 0.66, k * 1.5)
  }
  tracks(b, r)
}

function lake(b, l, r, index) {
  for (let j of sides) {
    for (let i = 0; i < 6; i++) {
      const x = r(-7, 7),
        z = j * r(12, 19),
        h = r(0.42, 2.9),
        w = r(1, 5)
      // Low, broken pack ice, with contrasting rims at the waterline.
      b.rock(0x4c97b3, x, -0.4, z, w, h * 0.94, w * 0.72)
      b.rock(0xc7edff, x, -0.15, z, w * 0.96, h, w * 0.7)
      if (j < 0) {
        const z2 = r(-26, -17),
          k = r(4.3, 10)
        b.cyl(0x42536b, x, k * 0.39, z2, 0.11, 0.28, k * 0.78, 6)
        for (let tier = 0; tier < 3; tier++) {
          const y = k * (0.43 + tier * 0.208),
            w = k * (0.282 - tier * 0.052)
          b.cyl(0x1f5360, x, y, z2, 0, w, k * 0.527, 7)
          b.cyl(0xd5f3fa, x, y + k * 0.047, z2, 0, w * 0.91, k * 0.5, 7)
        }
        b.shade(x, z2, k * 0.4, k * 0.26)
        if (i % 2 === 0) {
          const h = r(8, 16)
          b.cyl(0x406078, x, h * 0.36, -29, 0.23, 9, h, 6, 0, r(0, 1))
          b.cyl(0xcceaf9, x, h * 0.68, -29, 0.07, 4.3, h * 0.44, 6)
        }
      }
    }
    for (let k = 0; k < 2; k++) {
      const x = r(-7, 0),
        z = j * r(4, 12)
      let a = [x, 0.016, z]
      for (let i = 1; i <= 5; i++) {
        const c = [x + i * 1.44, 0.015, z + r(-0.83, 0.83)]
        b.bar(i % 2 === 0 ? 0x4a9dbe : 0xb4e9ef, ...a, ...c, 0.041, 0.072)
        a = c
      }
    }
  }
  if (index % 2 === 0) {
    b.box(0x2b5865, 0, 1.9, -12, 0.22, 3.8, 0.24)
    b.box(0x256e86, 0, 2.86, -11.9, 2.64, 1.24, 0.14)
    b.box(0xc3ecfa, 0, 3.57, -11.91, 2.8, 0.18, 0.25)
    l.box(0xff6c52, 0, 2.88, -11.81, 0.27, 0.96, 0.09)
    l.box(0xff6c52, 0, 2.88, -11.81, 0.92, 0.26, 0.09)
  }
}
function forge(b, l, r, index, root, skyline = false) {
  for (const s of sides) {
    const z = s * 12.5
    b.box(night, 0, 0.131, z, TILE, 0.33, 4.23)
    l.box(0xff5520, 0, 0.351, z, TILE, 0.046, 3.27)
    for (let i = 0; i < 16; i++) {
      l.box(
        i % 2 ? 0xffc340 : 0xff9922,
        r(-7, 7),
        0.39,
        z + r(-1.46, 1.46),
        r(0.18, 1.9),
        0.022,
        r(0.09, 0.42),
        0,
        r(-0.28, 0.28),
      )
    }
    for (let i = 0; i < 3; i++) {
      const x = i * 4.8 - 5
      b.box(steel, x, 0.64, z, 0.38, 0.34, 4.51)
      b.box(0xffad3f, x, 0.84, z, 0.31, 0.12, 4.36)
    }
    if (s > 0 || skyline) continue
    const x = r(-3.1, 2.5),
      h = r(8, 13),
      w = index % 2 === 0 ? 1.93 : 1.37,
      d = -20
    b.box(0x3b3242, x, 1.5, d, 7.5, 3, 5.7)
    b.cyl(0x804437, x, h / 2, d, w * 0.76, w, h, 10)
    for (let i = 0; i < 4; i++) {
      b.cyl(0x332e40, x, h * 0.2 * (i + 1), d, w * 1.24, w * 1.26, 0.37, 10)
      l.cyl(0xff7124, x, h * 0.2 * (i + 1) + 0.25, d, w * 1.09, w * 1.09, 0.19, 10)
    }
    b.cyl(night, x, h, d, w, w * 0.95, 0.57, 10)
    l.cyl(0xff6a23, x, h + 0.335, d, w * 0.84, w * 0.84, 0.121, 10)
    for (const i of sides) {
      const x2 = x + i * 3.72
      b.cyl(0x473746, x2, h * 0.41, d + 2, 0.56, 0.86, h * 0.82, 8)
      b.tube(steel, x2, h * 0.82, d + 2, x, h * 0.75, d, 0.55)
      b.cyl(0xf67b35, x2, 3.26, d + 2, 0.83, 0.83, 0.55, 7)
    }
    b.bar(0x4a3745, -TILE / 2, 3.14, -16.1, TILE / 2, 3.14, -16.1, 0.68)
    for (let i = -2; i <= 2; i++) {
      b.cyl(steel, i * 3, 1.59, -16, 0.21, 0.32, 3.27, 6)
      l.box(0xff961e, i * 3, 1.76, -15.68, 0.22, 1.2, 0.08)
    }
  }
  for (let i = 0; i < 6; i++) {
    const x = r(-6, 6),
      z = r(3, 9) * pick(r, sides)
    for (let k = 0; k < 3; k++) b.box(0xe69a4c, x + k * 0.33, 0.022, z, 0.19, 0.018, 1.57, 0, 0.4)
  }
}
function hive(b, l, r, index) {
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const x = r(-7, 7),
        z = s * r(11, 18),
        h = r(1.4, 4)
      b.rock(0x40243c, x, 0.3, z, 2, h * 0.48, 1.64)
      b.tube(0x541f38, x, 0.05, z, x - 0.7, h * 0.74, z, 0.69, 0.43)
      b.tube(0x732e40, x - 0.7, h * 0.74, z, x + 0.18, h, z, 0.46, 0)
      b.shade(x, z, 2.32, 2.2)
      for (let j = 0; j < 3; j++) {
        const k = r(0.29, 0.79),
          z2 = z - s * 1.35,
          x2 = x + r(-1.43, 1.43)
        b.ball(0x522542, x2, 0.41, z2, k * 1.13, k * 1.31, k)
        l.rock(0xff6b38, x2, 0.63, z2 - s * k * 0.38, k * 0.82, k * 1.02, k * 0.72)
      }
    }
    for (let i = 0; i < 3; i++) {
      const x = r(-7, 7),
        z = s * r(7, 10)
      let node = [x, 0.03, z]
      for (let j = 1; j <= 3; j++) {
        const end = [x + r(-2, 2), 0.04, z - s * 1.4 * j]
        b.tube(0x602839, ...node, ...end, 0.17 / j, 0.13 / j)
        node = end
      }
    }
  }
  for (let j = -1; j <= 1; j++) {
    const x = 4.9 * j,
      h = r(7, 14)
    b.rock(0x54283f, x, h * 0.28, -22, 5.13, h, 5.94)
    b.tube(0x392039, x, -1, -17, x + 1, h * 0.83, -17, 1.8, 0.44)
    l.tube(0xfa6332, x, 2, -15.3, x + 1, h * 0.83, -16.64, 0.12, 0.04)
    if (index % 2 === 1) b.tube(0xefd9a9, x, 0, -12, x - 1, 6, -11.2, 0.42, 0.08)
  }
}
function wind(b, l, r, index, root, skyline = false) {
  for (const s of sides) {
    const z = 10.3 * s
    const pearl = 0xf6ead7,
      brass = 0xe6ad65
    b.box(pearl, 0, -0.35, z, TILE, 1.13, 0.62)
    l.box(0xffe68c, 0, 0.26, z, TILE, 0.1, 0.29)
    b.box(0xc95c35, 0, -0.08, z + s * 0.24, TILE, 0.73, 0.34)
    b.box(0x68504b, 0, 0.027, z - s * 1.29, TILE, 0.048, 1.04)
    b.box(brass, 0, 0.08, z - s * 1.86, TILE, 0.072, 0.11)
    b.box(0xffedd8, 0, 0.08, z - s * 1.49, TILE, 0.044, 0.044)
    for (let i = -2; i <= 2; i++) {
      const x = i * 2.87
      b.box(pearl, x, 0.56, z, 0.23, 1.18, 0.24)
      b.box(brass, x, 1.19, z, 0.34, 0.24, 0.34)
      if (i % 2 === 0) {
        l.box(0xffec94, x, 1.44, z, 0.25, 0.3, 0.25)
        b.cyl(0xd74a20, x, 1.66, z, 0.083, 0.32, 0.17, 6)
      }
      b.box(0xe78442, x, 0.077, z - s * 1.06, 0.87, 0.035, 0.2, 0, 0.39)
      b.box(0x8d6855, x, 0.027, z * 0.55, 0.047, 0.018, 7.1)
      b.box(0xffe1a0, x + 0.055, 0.027, z * 0.55, 0.05, 0.018, 7.1)
    }
    b.box(0xd65a2e, 0, 0.91, z, TILE, 0.108, 0.12)
    b.box(brass, 0, 0.984, z, TILE, 0.042, 0.14)
    for (let i = 0; i < 4; i++) {
      b.ball(0xe3f3ff, r(-7, 7), r(-8, -4), s * r(14, 24), r(5, 9), r(3, 5), r(4, 8))
    }
    if (s > 0 || skyline) continue
    const x = r(-2, 2),
      w = index % 2 ? 0.93 : 1.23
    b.cyl(0xefdfce, x, -3, -16.6, 0.32, 1.06, 20, 10)
    b.box(0xffefdc, x, 7.1, -16.6, 1.4, 1.65, 2.9)
    b.box(0xa16a4e, x, 7.39, -17.6, 1.52, 0.79, 1.13)
    const rot = new Batch()
    rot.cyl(0x8f5e43, 0, 0, 0, 0.63, 0.66, 0.67, 8, 0, 0, PI / 2)
    rot.cyl(0xd64b2a, 0, 0, 0.43, 0.33, 0.35, 0.44, 8, 0, 0, PI / 2)
    for (let i = 0; i < 3; i++) {
      const a = ((PI * 2) / 3) * i,
        pt = (d, q) => [Math.sin(a) * d + Math.cos(a) * q, Math.cos(a) * d - Math.sin(a) * q, 0]
      rot.bar(0xd0a67c, ...pt(0.25, 0), ...pt(1, 0), 0.34)
      rot.quad(0xf1f4fc, pt(0.94, -0.23), pt(0.94, 0.44), pt(4.51, 0.072), pt(4.51, -0.38))
      rot.quad(0xec522d, pt(4.51, -0.38), pt(4.51, 0.072), pt(5.39, 0.066), pt(5.39, -0.25))
    }
    const rotor = place(root, rot.build(), x, 7.13, -15, w)
    root.userData.rotor = rotor
    rotor.rotation.z = index * 1.86
  }
}
function marsh(b, l, r) {
  for (const s of sides) {
    for (let i = 0; i < 7; i++) {
      const x = r(-7, 7),
        z = s * r(12.1, 21.1),
        h = r(4, 10) * (s > 0 ? 0.36 : 1)
      b.ball(0x4c774b, x, -0.14, z, 3.2, 0.67, 2.84)
      b.shade(x, z, 4.35, 3.19)
      const x1 = x + r(-1.9, 0.84)
      b.tube(0x332b35, x, 0, z, x1, h * 0.53, z, 0.67, 0.46)
      b.tube(0x433342, x1, h * 0.53, z, x + 0.23, h, z - 0.65, 0.48, 0.18)
      for (let j of sides) {
        b.tube(0x302839, x1, h * 0.53, z, x1 + j * 2.44, h * 0.81, z + 0.8, 0.35, 0.05)
        b.tube(0x483c46, x, 0.92, z, x + j * 0.73, 0.02, z + j * 1.9, 0.38, 0.07)
        b.rock(0x266346, x1 + j * 1.45, h * 0.88, z, 2.47, 1.1, 1.6)
        b.rock(0x72a04c, x1 + j * 1.88, h * 0.91 + 0.4, z + 0.49, 1.8, 1.06, 1.8)
      }
      b.ball(0x528335, x, h, z, 2.89, 1.72, 2.8)
      const k = r(1.25, 2.31)
      b.cyl(0x927d54, x, k * 0.54, z - s * 2, 0.145, 0.33, k)
      l.cyl(0x99f194, x, k, z - s * 2, 0.26, 0.92, 0.55, 8)
      b.cyl(0x41835b, x, k + 0.16, z - s * 2, 0, 0.92, 0.47, 8)
    }
    for (let i = 0; i < 7; i++) {
      const x = r(-7, 7),
        z = s * r(6.6, 12.3)
      for (let j = 0; j < 5; j++) {
        const a = x + r(-0.34, 0.34)
        b.tri(
          0xa5ad53,
          [a - 0.12, 0, z],
          [a + 0.12, 0, z],
          [a + r(-0.45, 0.46), r(0.67, 1.32), z + r(-0.08, 0.08)],
        )
      }
    }
  }
}
function city(b, l, r, index, root) {
  // A few windows already have emergency power. Households without power
  // turn back on in a wave when the player delivers the grid's beacon.
  const windows = new Batch()
  for (const s of sides) {
    for (let i = -1; i <= 1; i++) {
      const x = 4.8 * i,
        h = s > 0 ? 0.99 : r(4, 12),
        z = s * 15
      b.box(0x343950, x, h * 0.5, z, 4.5, h, 3.8)
      b.box(0x454a5d, x, h, z, 4.74, 0.23, 4.05)
      b.box(0x303144, x + 0.17, h + 0.49, z, 1.72, 0.98, 2.2)
      for (let k = 0; k < Math.floor(h / 1.7); k++) {
        b.box(night, x, k * 1.69 + 1, z + 1.95, 4.34, 0.93, 0.08)
        for (let a = -1; a <= 1; a++)
          if (r() < 0.36)
            l.box(
              pick(r, [0xffab5a, 0xffe8ad, 0x89e1ff]),
              x + a * 1.23,
              k * 1.69 + 1,
              z + 2,
              0.83,
              0.54,
              0.034,
            )
          else
            windows.box(
              pick(r, [0xffc659, 0xffdf88, 0xffedbe]),
              x + a * 1.23,
              k * 1.69 + 1,
              z + 2,
              0.93,
              0.62,
              0.034,
            )
      }
      if (s < 0 && i !== 0) {
        const h2 = r(9, 21)
        b.box(0x262e4a, x, h2 * 0.5, -24, 6.3, h2, 7.8)
        b.cyl(steel, x, h2 + 1, -24, 0.12, 0.11, 2, 6)
        l.ball(0xff5d37, x, h2 + 2.2, -24, 0.21, 0.19, 0.2)
        for (let j of sides) l.box(0x67d4f9, x + j * 2.07, h2 * 0.5, -20.03, 0.076, h2, 0.14)
        for (let n = 2; n < h2; n += 1.56) windows.box(0xffd780, x, n, -20.02, 3.34, 0.4, 0.07)
      }
    }
    for (let j = -3; j <= 3; j++) {
      b.box(0xaba491, j * 1.97, 0.042, s * 7.84, 1.35, 0.047, 0.14)
      b.box(0x41465d, j * 1.97, 0.065, s * 9.6, 1.59, 0.11, 0.33)
    }
    if (s < 0) {
      b.cyl(night, 1.45, 2.3, -10.7, 0.089, 0.18, 4.66)
      b.bar(steel, 1.45, 4.5, -10.7, 1.45, 4.86, -9.1, 0.15)
      l.box(0xffcf76, 1.45, 4.79, -9.26, 0.34, 0.14, 1.13)
      if (index % 2 === 0) {
        b.box(night, -2, 2.37, -12.23, 3.7, 1.42, 0.19)
        for (let j = -1; j <= 1; j++) {
          for (let k of sides)
            l.box(0x67f8ef, -2 + j * 0.89, 2.37 + k * 0.18, -12.06, 0.7, 0.13, 0.12, -0.57 * k)
        }
      }
    }
  }
  root.userData.windows = place(root, windows.build('light'))
  root.userData.windows.visible = false
}

const styles = { lake, forge, hive, wind, marsh, city }

// An orbit can look past the last detailed strip of track. Mount a low
// polygon landscape underneath it. Its pattern repeats exactly when the
// middle strip wraps, so both near and far scenery move at the same speed.
function hinterland(parent, key, seed, length) {
  const b = new Batch()
  const bridge = key === 'wind' || key === 'storm'
  const water = key === 'storm' || key === 'lake' || key === 'port'
  const colors =
    surface[key] || (water ? [0x195776, 0x21617f, 0x204e71] : [0xd88b59, 0xc57a51, 0xe59a68, 0xb36a4e])
  const base = key === 'wind' ? -9 : key === 'storm' ? -2.63 : -0.14
  const edge = bridge ? 23 : key === 'rust' ? 32 : 38
  const rows = [edge, edge + 9, edge + 20, edge + 39, edge + 66, edge + 110, 230, 440]
  const h = water ? [0, 0.1, 0.18, 0.7, 3, 10, 15, 22] : [0, 1.8, 7, 13, 22, 38, 55, 80]
  const floor = (c, y, z, width) =>
    b.quad(c, [-1250, y, z - width], [-1250, y, z + width], [1250, y, z + width], [1250, y, z - width])
  floor(colors[0], base - 0.08, 0, 1250)
  if (bridge) floor(steel, -0.19, 0, 10.1)
  floor(0x7b5450, -0.115, 0, 1.76)
  for (const s of sides) floor(0xb9ada7, -0.09, 0.94 * s, 0.13)
  for (let cycle = -5; cycle <= 5; cycle++) {
    const r = random(seed + 17017)
    const start = (cycle - 0.5) * length
    for (const sign of sides) {
      // Slope down toward the right of way. A flat band protects gameplay
      // and the low locomotive camera from distant silhouette occlusion.
      let previous
      for (let j = 0; j < rows.length; j++) {
        const points = []
        for (let k = 0; k < 8; k++) {
          const x = start + (length * (k + (k === 0 ? 0 : r(-0.25, 0.25)))) / 8
          points.push([x, base + h[j] * r(0.13, 1), (rows[j] + (j ? r(-2.6, 2.6) : 0)) * sign])
        }
        points.push([start + length, points[0][1], points[0][2]])
        if (previous)
          for (let k = 0; k < 8; k++) {
            const inner = sign > 0 ? previous : points
            const outer = sign > 0 ? points : previous
            const color = pick(r, colors)
            b.tri(color, inner[k], outer[k], outer[k + 1])
            b.tri(r() < 0.73 ? color : pick(r, colors), inner[k], outer[k + 1], inner[k + 1])
          }
        previous = points
      }
      for (let i = 0; i < 17; i++) {
        const x = start + r(0, length),
          z = r(4, edge) * sign,
          width = r(0.8, 4.2)
        b.quad(
          pick(r, colors),
          [x - width, base, z],
          [x, base, z + 0.69],
          [x + width, base, z],
          [x + 0.2, base, z - 0.71],
        )
      }
    }
  }
  const mesh = place(parent, b.build())
  mesh.castShadow = mesh.receiveShadow = false
}

// Keep the middle distance open for the moving skyline. The foreground
// sleepers, rivets and chevrons still move at the exact speed of the wheels.
function routeBed(b, l, r, key, i, root) {
  if (key === 'wind') return wind(b, l, r, i, root, true)
  if (key === 'forge') return forge(b, l, r, i, root, true)
  const coast = key === 'port'
  if (coast) {
    b.box(surface.port[0], 0, -0.16, 0, TILE, 0.24, 76)
    b.box(0x444861, 0, -0.3, 0, TILE, 0.6, 17.6)
    tracks(b, r)
  }
  for (const side of sides) {
    if (coast) {
      for (let n = 0; n < 42; n++) {
        const x = r(-7, 7),
          z = side * r(9, 31)
        b.tri(pick(r, surface.port), [x, -0.02, z], [x + r(0, 1), -0.02, z + 0.19], [x + r(1, 3), -0.02, z])
      }
      b.box(night, 0, 0.09, side * 8.7, TILE, 0.34, 0.42)
      l.box(0xffb060, 0, 0.27, side * 8.7, TILE, 0.06, 0.09)
    }
    for (let n = 0; n < 7; n++) {
      const x = n * 2.03 - 6
      b.box(steel, x, 0.073, side * 2.1, 1.9, 0.14, 0.36)
      l.box(n % 3 ? 0xffce77 : 0x79fff8, x, 0.15, side * 2.1, 0.8, 0.04, 0.1)
      if (!coast) {
        const z = r(9.5, 17) * side,
          h = r(0.18, 0.77)
        b.rock(pick(r, surface[key]), x, h * 0.25, z, 1.48, h, 1.26)
        if (key === 'lake') b.rock(0xebffff, x, h * 0.62, z, 1.37, h * 0.78, 1.17)
        if (key === 'marsh') b.rock(0x82a749, x, h * 0.75, z, 1.21, h, 1.34)
      }
    }
  }
}

export function corridor(scene, key, seed, skyline = false) {
  const tiles = Array.from({ length: 7 }, (_, i) => {
    if (key === 'rust') return desert(scene, i, seed)
    const root = group(scene),
      b = new Batch(),
      l = new Batch(),
      r = random(seed + i * 3943)
    if (key === 'storm') seaBridge(b, l, r, i, root)
    else {
      if (key !== 'port') ground(b, r, key)
      if (skyline) routeBed(b, l, r, key, i, root)
      else styles[key](b, l, r, i, root)
    }
    const base = place(root, b.build())
    base.castShadow = false
    if (l.p.length) place(root, l.build('light'))
    return root
  })
  hinterland(tiles[3], key, seed, tiles.length * TILE)
  return tiles
}

// Geometry belongs to each moving strip. Materials are shared by the scene.
export function removeScenery(root) {
  root.removeFromParent()
  root.userData.beacon?.material.dispose()
  root.traverse((m) => m.geometry?.dispose())
}

export function weather(game, dt) {
  const v = game.view,
    key = game.biome
  if (key === 'storm') return stormWeather(game, dt)
  if (key === 'city') {
    if (game.state.beacon && game.phase === 'arrival') {
      for (const tile of game.tiles) {
        if (tile.position.x < game.victory * 23 - 23) tile.userData.windows.visible = true
      }
    }
    return
  }
  if (key === 'wind') {
    for (const tile of game.tiles) if (tile.userData.rotor) tile.userData.rotor.rotation.z -= dt * 1.15
    return
  }
  game.skyTimer -= dt
  if (game.skyTimer > 0) return
  const isSnow = key === 'lake'
  game.skyTimer = isSnow ? 0.055 : 0.118
  if (!['forge', 'hive', 'lake', 'marsh'].includes(key)) return
  const drift = game.velocity
  for (let i = 0; i < (isSnow ? 5 : 3); i++) {
    const x = rand(-17, 30),
      z = rand(-16, 13)
    if (isSnow) v.particle(x, rand(3, 11), z, -drift - 1.17, -2.76, -0.47, 0xedfbff, rand(0.033, 0.109), 2.85)
    else if (key === 'marsh')
      v.particle(x, 0.28, z, -drift - 0.2, rand(0.46, 1.65), 0.36, 0xbcff81, 0.074, 1.54)
    else
      v.particle(
        x,
        0.39,
        (i === 1 ? 1 : -1) * rand(9.4, 12.93),
        -drift - 1.06,
        rand(2.2, 4.3),
        0.36,
        key === 'hive' ? 0xff9083 : 0xffb022,
        0.094,
        1.28,
      )
  }
}
