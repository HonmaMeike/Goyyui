import { PI, Batch, group, glow } from './scene.js'
import { chassis } from './railArt.js'

const coal = 0x141c2b,
  steel = 0x42546d,
  trim = 0xa9bbc0,
  brass = 0xe6a13e,
  ivory = 0xffefbf
const sides = [-1, 1]
const schemes = {
  raider: [0x943124, 0xe57934, 0x331f26],
  bastion: [0x485561, 0xcb8d34, 0x2a343b],
  hive: [0x15605e, 0x8db561, 0x1e363d],
  ghost: [0xc4e4eb, 0x4498bd, 0x344c6d],
  apocalypse: [0x593266, 0xc357a8, 0x30293c],
  ark: [0x361f37, 0xc5244c, 0x211c34],
}
function strip(b, l, x, y, z, c, angle = 0) {
  b.box(coal, x, y, z, 1.2, 0.3, 0.16, angle)
  for (let i = -1; i <= 1; i++) l.box(c, x + 0.35 * i, y, z + Math.sign(z) * 0.1, 0.19, 0.16, 0.045, angle)
}
function prow(root, b, l, id, paint, accent, dark, c) {
  const beast = id === 'bastion',
    ark = id === 'ark'
  const high = beast ? 3.16 : ark ? 3.38 : 2.86
  b.box(paint, -1.23, 1.95, 0, 2.1, 1.96, 2.53)
  b.box(dark, -1.27, high - 0.35, 0, 2.05, 0.72, 2.65)
  b.box(accent, -1.29, high + 0.11, 0, 2.29, 0.21, 2.87)
  b.box(coal, -1.31, high + 0.29, 0, 1.83, 0.17, 2.38)
  b.box(paint, 0.96, 1.77, 0, 2.46, 1.46, 2.45)
  b.box(dark, 1.19, 2.32, 0, 2.02, 0.58, 2.27, -0.23)
  b.box(coal, 1.55, 1.7, 0, 1.28, 1.05, 2.78)
  b.cyl(accent, 2.19, 1.87, 0, 0.68, 0.71, 0.37, 10, PI / 2)
  b.cyl(coal, 2.41, 1.87, 0, 0.55, 0.55, 0.2, 10, PI / 2)
  l.cyl(c, 2.54, 1.87, 0, 0.43, 0.43, 0.09, 10, PI / 2)
  l.cyl(ivory, 2.59, 1.87, 0, 0.26, 0.26, 0.12, 10, PI / 2)
  glow(root, c, 2.81, 1.85, 0, 3.54, 0.9)
  for (const s of sides) {
    b.box(paint, 2.54, 0.93, s * 0.78, 1.16, 1.12, 1.68, -0.36, s * 0.31)
    b.box(accent, 2.86, 0.45, s * 0.79, 1.19, 0.25, 1.74, 0, s * 0.38)
    for (let i = 0; i < 3; i++)
      b.box(coal, 3.08 - 0.15 * i, 1.07, s * (0.42 + 0.41 * i), 0.14, 0.91, 0.2, -0.44, s * 0.18)
    l.box(c, -1.21, high - 0.38, s * 1.35, 1.52, 0.32, 0.045)
    for (const x of [-1.6, -0.83]) b.box(coal, x, high - 0.36, s * 1.38, 0.085, 0.42, 0.058)
    b.box(coal, -1.12, 1.71, s * 1.34, 1.95, 0.79, 0.19)
    for (let i = 0; i < 5; i++) b.box(accent, -1.84 + i * 0.34, 1.71, s * 1.49, 0.18, 0.62, 0.13, -0.31)
    b.tube(steel, -2.36, 1.04, s * 1.37, 1.91, 1.04, s * 1.37, 0.11)
    b.box(accent, 1.29, 1.93, s * 1.33, 2.34, 0.59, 0.22, -0.13)
    strip(b, l, 1.19, 1.98, s * 1.48, c, -0.13)
    l.box(c, 2.27, 1.92, s * 1.03, 0.115, 0.18, 0.54, 0, 0, s * 0.38)
    b.tube(steel, -1.91, high + 0.22, s * 0.82, -2.23, high + 0.84, s * 0.82, 0.19, 0.22)
    l.cyl(c, -2.26, high + 0.86, s * 0.82, 0.2, 0.17, 0.12, 7, 0.36)
    if (id === 'raider') {
      b.tube(brass, 1.54, 1.52, s * 1.39, 3.19, 2.19, s * 1.68, 0.22, 0.036)
      for (let j = 0; j < 3; j++) b.box(coal, 0.42 + j * 0.38, 2.71, s * 0.6, 0.2, 0.65, 0.42, 0.43)
      b.box(trim, -0.32, 3.93, s * 0.87, 0.065, 1.54, 0.065)
      b.box(paint, -0.89, 4.36, s * 0.87, 1.13, 0.53, 0.066, 0.11)
      l.box(c, -0.71, 4.37, s * 0.924, 0.15, 0.41, 0.068, -0.36)
    } else if (beast) {
      for (let j = -2; j <= 2; j++) {
        b.box(paint, j * 0.91, 1.81, s * 1.67, 0.88, 1.46, 0.34, 0, 0, -0.17 * s)
        b.box(coal, j * 0.91, 1.65, s * 1.87, 0.71, 0.7, 0.08)
        b.box(brass, j * 0.91, 1.72, s * 1.92, 0.55, 0.13, 0.06, 0.47)
      }
      b.tube(steel, -1.8, 3.71, s * 0.58, 1.86, 3.32, s * 0.58, 0.38, 0.27, 10)
      b.tube(coal, 1.41, 3.38, s * 0.58, 2.1, 3.3, s * 0.58, 0.39, 0.39, 10)
      l.cyl(c, 2.14, 3.29, s * 0.58, 0.26, 0.26, 0.06, 8, PI / 2)
    } else if (id === 'hive') {
      b.box(steel, -0.59, 2.62, s * 1.78, 2.7, 0.31, 1.44, 0.15)
      for (const x of [-1.51, -0.14]) {
        b.cyl(coal, x, 2.78, s * 1.92, 0.74, 0.62, 0.32, 10)
        l.cyl(c, x, 2.95, s * 1.92, 0.56, 0.63, 0.1, 10)
        b.cyl(steel, x, 3.02, s * 1.92, 0.39, 0.47, 0.12, 10)
      }
      for (let i = 0; i < 3; i++)
        b.tube(accent, 1.12 - i * 0.48, 1.54, s * 1.38, 1.82 - i * 0.48, 0.6, s * 2.15, 0.095, 0.044)
      b.bar(c, -1.28, 3.22, s * 0.42, -1.72, 4.36, s * 0.76, 0.097)
      l.ball(c, -1.72, 4.36, s * 0.76, 0.19, 0.19, 0.19)
    } else if (id === 'ghost') {
      for (let i = 0; i < 4; i++) {
        b.tube(
          0x4891b3,
          -1.9 + i * 0.61,
          1.93,
          s * 1.34,
          -2.3 + i * 0.55,
          3.39 + 0.34 * (i % 2),
          s * 1.82,
          0.38,
          0.09,
          5,
        )
        l.tube(
          c,
          -2.3 + i * 0.55,
          3.39 + 0.34 * (i % 2),
          s * 1.82,
          -2.54 + i * 0.55,
          3.86 + 0.44 * (i % 2),
          s * 2,
          0.12,
          0.005,
          5,
        )
      }
      b.bar(whiteIce, 1.15, 1.13, s * 1.43, 3.47, 1.65, s * 1.77, 0.16)
      l.box(c, 0.88, 1.03, s * 1.54, 2.13, 0.13, 0.13)
    } else if (id === 'apocalypse') {
      b.box(steel, -0.73, 3.48, s * 0.59, 2.48, 0.5, 0.5)
      b.box(accent, 1.11, 3.65, s * 0.47, 5.36, 0.37, 0.31)
      l.box(c, 1.17, 3.65, s * 0.293, 5.26, 0.19, 0.083)
      for (let i = -2; i <= 1; i++) b.box(coal, i * 0.61, 3.53, s * 0.71, 0.33, 0.79, 0.29, 0.26)
      b.box(dark, 3.24, 3.66, s * 0.47, 0.65, 0.61, 0.48, 0.12)
    } else {
      b.box(paint, -0.82, 3.88, s * 0.81, 1.5, 0.51, 0.51)
      b.tube(brass, 1.22, 2.09, s * 0.87, 0.56, 3.75, s * 1.6, 0.296, 0.16)
      b.tube(0xf8ce90, 0.56, 3.75, s * 1.6, 1.02, 4.59, s * 1.89, 0.16, 0.013)
      for (let i = 0; i < 3; i++) {
        b.box(accent, -1.78 + i * 0.61, 2.56, s * 1.63, 0.43, 2.41, 0.2, 0.51, 0, -s * 0.55)
        l.box(c, -1.78 + i * 0.61, 2.6, s * 1.75, 0.12, 2.43, 0.094, 0.51, 0, -s * 0.55)
      }
      b.cyl(steel, -1.72, 3.91, s * 0.83, 0.2, 0.36, 1.84, 8)
      l.cyl(c, -1.72, 4.89, s * 0.83, 0.16, 0.16, 0.27)
    }
  }
  if (ark) {
    b.cyl(dark, -1.42, 3.97, 0, 0.45, 0.74, 1.42, 8)
    l.ball(c, -1.42, 4.92, 0, 0.57, 0.57, 0.57)
    glow(root, c, -1.42, 4.92, 0, 2.95)
  }
}
const whiteIce = 0xe1ffff
function targetCabin(root, b, l, type, paint, accent, dark, c) {
  if (type === 'command') {
    b.box(paint, -0.26, 2.21, 0, 2.96, 1.84, 2.27)
    b.box(coal, -0.24, 2.89, 0, 3.21, 0.63, 2.37)
    l.box(c, -0.24, 2.92, 0, 3.24, 0.32, 2.4)
    for (let i = -1; i <= 1; i++) b.box(dark, i * 1.08, 2.93, 0, 0.19, 0.63, 2.52)
    b.box(accent, -0.28, 3.32, 0, 3.4, 0.31, 2.52)
    b.cyl(steel, -0.19, 3.74, 0, 0.25, 0.31, 0.8)
    b.cyl(whiteIce, -0.16, 4.26, 0, 0.95, 0.32, 0.49, 9, -0.38)
    b.tube(coal, -0.13, 4.36, 0, 0.26, 5, 0, 0.069, 0.04)
    l.ball(c, 0.26, 5, 0, 0.134, 0.134, 0.134)
    for (const s of sides) b.box(steel, -1.49, 3.67, s * 0.89, 0.067, 1.89, 0.11)
  } else if (type === 'ammo') {
    for (let i = -1; i <= 1; i++)
      for (const s of sides) {
        const x = i * 1.23
        b.cyl(brass, x, 2.24, s * 0.56, 0.42, 0.43, 1.26)
        b.cyl(coal, x, 2.12, s * 0.56, 0.46, 0.49, 0.52)
        l.cyl(0xff673a, x, 2.64, s * 0.56, 0.43, 0.43, 0.19)
        b.cyl(0xcb3429, x, 3.22, s * 0.56, 0.031, 0.41, 0.72)
      }
  } else if (type === 'cargo') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.25
      b.box(0xca8934, x, 2.27, 0, 1.16, 1.29, 2.42)
      b.box(0xffc15c, x, 2.97, 0, 1.2, 0.24, 2.52)
      for (const j of sides) b.box(coal, x + j * 0.39, 2.36, 0, 0.13, 1.57, 2.59)
      for (const j of sides) l.box(ivory, x, 2.31, j * 1.22, 0.37, 0.34, 0.14)
    }
  } else if (type === 'repair') {
    b.box(0x258573, 0, 2.25, 0, 3.57, 1.42, 2.33)
    b.box(trim, 0, 3.05, 0, 3.88, 0.18, 2.54)
    for (const s of sides) {
      l.box(0x98ffd3, 0, 2.46, s * 1.18, 0.85, 0.25, 0.085)
      l.box(0x98ffd3, 0, 2.46, s * 1.18, 0.25, 0.85, 0.085)
      for (const i of sides) b.box(steel, 1.24 * i, 2.31, s * 1.18, 0.65, 1.1, 0.12)
    }
    b.bar(brass, -1.35, 3.19, 0, -0.81, 4.2, 0, 0.22)
    b.bar(steel, -0.81, 4.2, 0, 1.39, 3.78, 0, 0.18)
    b.bar(trim, 1.38, 3.78, 0, 1.38, 3.3, 0, 0.072)
    l.ball(0x8bffbd, 1.38, 3.31, 0, 0.14, 0.14, 0.14)
  } else if (type === 'hangar') {
    b.box(steel, 0, 2, 0, 3.97, 0.59, 3.4)
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.17
      b.box(accent, x, 2.75, 0, 0.67, 0.39, 1.38)
      l.box(0x75edab, x, 2.89, 0.17, 0.38, 0.17, 1.44)
      for (const s of sides) {
        b.cyl(coal, x, 2.65, s * 1.03, 0.53, 0.55, 0.22)
        l.cyl(0x7affda, x, 2.78, s * 1.03, 0.43, 0.43, 0.1)
      }
    }
  } else if (type === 'frost' || type === 'shield') {
    const ice = type === 'frost',
      hue = ice ? 0x83efff : 0xaaaaff
    b.cyl(steel, 0, 1.95, 0, 1.2, 1.28, 0.6, 12)
    for (let i = 0; i < 6; i++) {
      const a = (i * PI) / 3
      b.tube(
        ice ? 0x5287ac : accent,
        Math.cos(a),
        2.02,
        Math.sin(a),
        1.37 * Math.cos(a),
        3.54,
        1.37 * Math.sin(a),
        0.31,
        ice ? 0.013 : 0.19,
        6,
      )
    }
    l.ball(hue, 0, 3.16, 0, 0.83, 0.88, 0.83)
    glow(root, hue, 0, 3.16, 0, 4)
    for (let i = 0; i < 3; i++) l.cyl(hue, 0, 2.16 + i * 0.18, 0, 1.04, 1.04, 0.066, 12)
  }
}
function heavyGun(root, rail, c) {
  const yaw = group(root, 0, 2.35, 0)
  yaw.rotation.y = -PI / 2
  const b = new Batch(),
    l = new Batch()
  b.box(steel, -0.15, 0, 0, 1.87, 1.34, 2)
  b.box(coal, -0.34, 0.71, 0, 1.62, 0.22, 1.72)
  l.box(c, -0.29, 0.87, 0, 1.01, 0.092, 0.97)
  for (const j of sides) {
    if (rail) {
      b.box(trim, 1.78, 0.22, j * 0.56, 4.05, 0.55, 0.41, 0.12)
      l.box(c, 2.27, 0.28, j * 0.29, 4.12, 0.32, 0.12, 0.12)
      b.box(coal, 3.36, 0.39, j * 0.54, 0.64, 0.76, 0.62, 0.12)
      for (let i = 0; i < 4; i++) b.box(coal, 0.51 + i * 0.52, 0.06, j * 0.61, 0.17, 1.32, 0.81, 0.39)
    } else {
      b.tube(coal, 0.32, 0.17, j * 0.55, 2.64, 0.42, j * 0.55, 0.36, 0.25, 10)
      b.cyl(trim, 2.39, 0.4, j * 0.55, 0.36, 0.37, 0.56, 9, PI * 0.54)
      l.cyl(c, 2.68, 0.43, j * 0.55, 0.244, 0.25, 0.061, 9, PI * 0.54)
    }
  }
  yaw.add(b.build(), l.build('light'))
  const muzzle = group(yaw, rail ? 4.3 : 2.69, 0.45, 0)
  return { yaw, muzzle }
}
export function rivalCar(parent, d, type, x = 0, z = 0) {
  const root = group(parent, x, 0, z),
    hull = group(root)
  const [paint, accent, dark] = schemes[d.id],
    c = d.accent
  const frame = new Batch(),
    b = new Batch(),
    l = new Batch()
  const lead = type === 'drive'
  chassis(frame, lead ? 4.95 : 4.24)
  frame.box(coal, 0, 1.1, 0, 4.16, 0.22, 2.35)
  root.add(frame.build())
  let weapon
  if (lead) prow(hull, b, l, d.id, paint, accent, dark, c)
  else {
    b.box(paint, 0, 1.33, 0, 4.13, 0.63, 2.61)
    b.box(dark, 0, 1.68, 0, 4.25, 0.17, 2.73)
    for (const j of sides) {
      for (let i = -2; i <= 2; i++) b.box(accent, i * 0.76, 1.32, j * 1.33, 0.54, 0.32, 0.109, -0.15)
      l.box(c, 0, 1.61, j * 1.43, 3.45, 0.063, 0.071)
    }
    if (type === 'battery' || type === 'railgun') {
      weapon = heavyGun(hull, type === 'railgun', c)
      b.cyl(dark, 0, 1.82, 0, 1.33, 1.38, 0.43, 10)
    } else targetCabin(hull, b, l, type, paint, accent, dark, c)
  }
  hull.add(b.build(), l.build('light'))
  return { root, hull, weapon }
}

export function interceptor(parent, fly) {
  const root = group(parent),
    b = new Batch(),
    l = new Batch()
  b.ball(coal, 0, 0, 0, 0.73, 0.49, 0.61)
  l.box(0xff644c, 0, 0.11, 0.44, 0.72, 0.21, 0.23)
  for (const j of sides) {
    if (fly) {
      b.box(steel, 0.63 * j, 0.07, 0, 0.92, 0.19, 0.46)
      b.cyl(coal, 1.04 * j, 0.25, 0, 0.56, 0.54, 0.11)
      l.cyl(0x6fffbe, 1.04 * j, 0.31, 0, 0.43, 0.49, 0.04)
    } else {
      for (let i = -1; i <= 1; i++) {
        b.bar(brass, 0.44 * j, 0.06, i * 0.36, 0.95 * j, 0.21, i * 0.55, 0.14)
        b.bar(steel, 0.95 * j, 0.21, i * 0.55, 1.06 * j, -0.74, i * 0.64, 0.15)
      }
    }
  }
  root.add(b.build(), l.build('light'))
  return root
}
