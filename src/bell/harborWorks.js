import * as T from 'three'
import { Yard, random, pair, tau } from './harborLight.js'

export const steel = 0x514759,
  soot = 0x261d31,
  wood = 0x8d5141,
  wine = 0xb32a35
export const brass = 0xd58336,
  sun = 0x1ffe691,
  ember = 0x1ff8224,
  cream = 0xffe8b5

// One bay spans two pairs of arches. The sleepers have actual gaps, fish
// plates, fasteners and a bright running surface at wheel height.
export function trestle(root, material, lite) {
  const m = new Yard(lite)
  const step = 7.2
  m.box(soot, 0, -0.43, 0, 14.4, 0.43, 5.02)
  m.box(steel, 0, -0.11, 0, 14.4, 0.18, 4.96)
  for (let i = -8; i < 8; i++) {
    const x = (i + 0.5) * 0.9
    m.box([wood, 0x654349, 0x793f34, 0x62363a][i & 3], x, 0.044, 0, 0.44, 0.15, 3.18)
    for (const s of pair) {
      m.box(soot, x, 0.124, s * 0.92, 0.33, 0.04, 0.55)
      if (!lite) m.box(brass, x, 0.159, s * 1.12, 0.092, 0.054, 0.115)
      m.box(i % 3 ? 0x59424a : 0x705050, x, -0.021, s * 2.081, 0.85, 0.072, 0.93)
    }
  }
  for (const s of pair) {
    const z = 2.43 * s
    m.box(0x714a41, 0, 0.18, s * 0.92, 14.4, 0.12, 0.17)
    m.box(0xfed9ad, 0, 0.257, s * 0.92, 14.4, 0.061, 0.197)
    m.box(0x412d39, 0, -0.24, z, 14.4, 0.58, 0.29)
    m.box(brass, 0, -0.065, s * 2.59, 14.4, 0.046, 0.053)
    m.box(steel, 0, 0.045, z, 14.4, 0.08, 0.32)
    m.box(ember, 0, 0.089, z, 14.4, 0.028, 0.045)
    m.box(wood, 0, -0.524, z, 14.4, 0.08, 0.39)
    m.box(brass, 0, 0.026, s * 1.74, 14.4, 0.03, 0.085)
    for (const x of [-step, 0]) {
      m.post(soot, x, -1.42, z, 0.66, 1.74, 0.43, 8)
      m.post(steel, x, -0.74, z, 0.53, 0.37, 0.58, 8)
      m.box(wood, x, -0.28, z, 1.19, 0.62, 0.64)
      m.box(brass, x, -0.08, z, 1.21, 0.095, 0.68)
      m.box(soot, x, 0.086, z, 0.87, 0.18, 0.49)
      m.box(sun, x, 0.201, z, 0.57, 0.08, 0.32)
      m.box(ember, x, -0.28, s * 2.764, 0.79, 0.145, 0.04)
      for (let j = 1; j < 6; j++) {
        const u = x + j * 1.2
        m.box(0x7b4646, u, -0.28, z, 0.116, 0.46, 0.39)
        if (!lite) m.box(0xbf835c, u, -0.26, s * 2.633, 0.067, 0.09, 0.027)
      }
      for (const dir of pair) {
        const mid = x + 3.6
        m.bar(steel, mid + dir * 1.61, -0.58, z, mid + dir * 2.43, -0.83, z, 0.32, 0.27)
        m.bar(steel, mid + dir * 2.4, -0.81, z, mid + dir * 3.34, -1.85, z, 0.45, 0.27)
      }
    }
  }
  const geo = m.geometry()
  const row = new T.InstancedMesh(geo, material, 21)
  row.instanceMatrix.setUsage(T.DynamicDrawUsage)
  row.frustumCulled = false
  root.add(row)
  const box = new T.Box3(),
    matrix = new T.Matrix4(),
    area = new T.Frustum()
  // A long train in end-on view sees the horizon. Broadside it only
  // needs a few bays. Compact the visible spans into one draw either way.
  return (camera, meters) => {
    area.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const offset = meters % 14.4
    row.count = 0
    for (let i = -10; i <= 10; i++) {
      const x = 14.4 * i - offset
      box.min.set(x - 8, -2.48, -2.97)
      box.max.set(x + 8, 0.29, 2.97)
      if (area.intersectsBox(box)) row.setMatrixAt(row.count++, matrix.makeTranslation(x, 0, 0))
    }
    row.instanceMatrix.needsUpdate = true
  }
}

// The same riveted cranes appear on the distant shore and over the quay.
// Keep the space inside each triangular truss open against the sky.
export function crane(b, x, y, z, s, k, tint = steel) {
  const line = (c, a, h, u, v, w, side = 0) =>
    b.bar(c, x + s * a * k, y + h * k, z + side * k, x + s * u * k, y + v * k, z + side * k, w * k)
  for (const sign of pair) {
    line(tint, 1.42 * sign, 0, 0.68 * sign, 4.7, 0.5, sign * 0.46)
    line(tint, -0.68 * sign, 4.82, 0.17, 8.72, 0.15, sign * 0.46)
    line(soot, 0.17, 8.72, 6.59, 7.78, 0.058, sign * 0.46)
    line(soot, 0.17, 8.72, -2.57, 5.36, 0.066, sign * 0.46)
    line(tint, -2.73, 4.82, 6.9, 7.73, 0.23, sign * 0.46)
    line(tint, 0.74, 5.11, 6.87, 7.18, 0.16, sign * 0.46)
    if (!b.lite || sign === 1)
      for (let j = 0; j < 9; j++) {
        const a = 0.76 + 0.68 * j
        line(
          tint,
          a,
          4.87 + a * 0.337 + 0.55 * (j % 2),
          a + 0.68,
          5.1 + a * 0.337 + 0.55 * (1 - (j % 2)),
          0.093,
          sign * 0.46,
        )
      }
    line(soot, 6.56 + sign * 0.16, 7.46, 6.56 + sign * 0.16, 4.28, 0.042)
  }
  b.box(tint, x, y + 4.69 * k, z, 4.4 * k, 0.42 * k, 1.76 * k)
  b.box(soot, x, y + 5.68 * k, z, 1.86 * k, 1.6 * k, 1.41 * k)
  b.box(ember, x, y + 5.82 * k, z, 1.42 * k, 0.39 * k, 1.45 * k)
  b.box(brass, x, y + 6.45 * k, z, 2.06 * k, 0.21 * k, 1.58 * k)
  b.box(steel, x - 2.31 * k * s, y + 4.64 * k, z, 1.2 * k, 1.67 * k, 1.42 * k)
  b.box(ember, x + 0.17 * k * s, y + 8.72 * k, z, 0.26 * k, 0.26 * k, 0.27 * k)
  const u = x + 6.56 * k * s
  b.box(soot, u, y + 4.32 * k, z, 0.8 * k, 0.18 * k, 0.74 * k)
  b.box(sun, u, y + 3.93 * k, z, 0.49 * k, 0.66 * k, 0.47 * k)
  b.box(soot, u, y + 3.57 * k, z, 0.74 * k, 0.14 * k, 0.71 * k)
  if (!b.lite)
    for (const sign of pair)
      b.box(tint, u + sign * 0.24 * k, y + 3.93 * k, z + 0.24 * k, 0.09 * k, 0.68 * k, 0.09 * k)
}

export function pennant(b, x, y, z, size) {
  b.bar(soot, x, y - size * 2.1, z, x, y + 0.1, z, 0.047 * size)
  b.shard(brass, x, y + 0.18 * size, z, 0.087 * size, 0.19 * size, 0.087 * size)
  const start = b.points.length / 3
  const corner = (u, v, dz = 0) => [x - u * size, y - (v + 0.06 * Math.sin(u * 3.4)) * size, z + dz * size]
  const red = 0xe12b2c
  const count = b.lite ? 5 : 10
  for (let i = 0; i < count; i++) {
    const a = (1.72 * i) / count,
      u = (1.72 * (i + 1)) / count
    const notch = i === count - 1 ? 0.38 : 0
    const top = corner(a, 0),
      edge = corner(u, 0),
      tip = corner(u - notch, 0.49)
    const foot = corner(u, 0.97),
      bottom = corner(a, 0.97),
      mid = corner(a, 0.49)
    const c = i % 4 === 2 ? 0xcb1b2a : red
    b.face(c, top, edge, tip, mid)
    b.face(c, bottom, mid, tip, foot)
    b.face(wine, top, mid, tip, edge)
    b.face(wine, bottom, foot, tip, mid)
  }
  if (!b.lite)
    for (const layer of [-0.061, 0.061]) {
      // Embroidered anchor. The stitching uses the same wind weights.
      b.bar(cream, ...corner(0.68, 0.26, layer), ...corner(0.68, 0.82, layer), 0.056 * size)
      b.bar(cream, ...corner(0.51, 0.39, layer), ...corner(0.85, 0.39, layer), 0.058 * size)
      for (const s of pair) {
        b.bar(cream, ...corner(0.68, 0.81, layer), ...corner(0.68 + 0.247 * s, 0.62, layer), 0.057 * size)
        b.shard(cream, ...corner(0.68 + 0.247 * s, 0.62, layer), 0.084 * size, 0.089 * size, 0.024 * size)
      }
      b.disk(cream, ...corner(0.68, 0.23, layer), 0.085 * size, 0.045 * size, 8)
    }
  for (let i = start; i < b.points.length / 3; i++) {
    b.paint[4 * i + 3] = Math.min(240, Math.round((x - b.points[i * 3]) * 88))
  }
}

export function depot(b, x, y, z, w, h, d) {
  b.box(0x733540, x, y + h / 2, z, w, h, d)
  for (const s of pair) {
    const u = x + s * w * 0.25
    b.box(soot, u, y + h + w * 0.124, z, w * 0.64, 0.2, d + 0.68, -0.49 * s)
    b.box(brass, u, y + h + w * 0.124, z + d / 2 + 0.344, w * 0.64, 0.112, 0.09, -0.49 * s)
    b.box(ember, x, y + 0.59 * h, z + s * d * 0.506, w * 0.83, h * 0.41, 0.11)
    b.box(steel, x, y + 0.55 * h, z + s * (d / 2 + 0.1), w * 0.9, 0.11, 0.07)
    b.box(steel, x + s * w * 0.44, y + h / 2, z, 0.19, h, d + 0.37)
    b.box(steel, x, y + h * 0.7, z + s * (d / 2 + 0.1), 0.14, h * 0.92, 0.12)
    const peak = y + h + w * 0.25
    const front = z + s * d * 0.5
    for (const px of [x - w * 0.5 * s, x + w * 0.5 * s]) b.point(wood, px, y + h, front)
    b.point(wood, x, peak, front)
    if (!b.lite) {
      b.box(brass, x, y + h, front + 0.076 * s, w, 0.137, 0.15)
      b.box(steel, x, y + 0.21 * h, front + 0.096 * s, w + 0.14, 0.176, 0.19)
      for (let j = -2; j <= 2; j++)
        b.box(steel, u, y + h + w * 0.124 + 0.104, z + d * j * 0.216, w * 0.64, 0.046, 0.051, -0.49 * s)
    }
  }
  b.box(steel, x, y + h + w * 0.259, z, 0.243, 0.225, d + 0.83)
  b.box(steel, x + w * 0.26, y + h + w * 0.177, z - 0.71, 0.66, 1.61, 0.74)
  b.box(brass, x + w * 0.26, y + h + w * 0.177 + 0.783, z - 0.71, 0.77, 0.126, 0.89)
  b.disk(sun, x, y + h + w * 0.097, z + d * 0.51, w * 0.071, 0.13)
  if (!b.lite) {
    for (let i = -2; i <= 2; i++)
      b.box(steel, x + w * 0.141 * i, y + h * 0.57, z + d / 2 + 0.09, 0.093, h * 0.55, 0.13)
    for (const s of pair) b.box(sun, x + w * 0.503 * s, y + h * 0.61, z, 0.13, h * 0.32, d * 0.6)
  }
}

// A continuous skyline. Distant window groups are cut as two triangles
// rather than boxes. Foreground breakwaters have real depth and trusswork.
export function shoreline(root, material, lite) {
  const rnd = random(91781)
  const city = new Yard(lite)
  for (let i = -17; i <= 17; i++) {
    const x = 6 * i,
      z = -82 - rnd() * 23
    const h = 3.3 + 12 * rnd() ** 2
    const w = 5 + 4 * rnd()
    city.box(steel, x, h / 2 - 1.5, z, w, h, w * 0.68)
    city.box(soot, x, h - 1.5, z, w * 0.7, 1.65, w * 0.56)
    if (i % 3) {
      city.post(soot, x, h + 1.7, z, 1.03, 6, 0.71, 6)
      city.post(steel, x, h + 4.7, z, 0.93, 0.71, 0.93, 6)
      city.box(ember, x, h + 5.21, z, 0.54, 0.26, 0.49)
    } else {
      city.post(steel, x, h + 2.25, z, w * 0.44, 6, 0.17, 6)
      city.bar(steel, x, h + 5, z, x, h + 8.7, z, 0.14)
    }
    const a = z + w * 0.34 + 0.05
    // Regular floors and a partial blackout keep the skyline readable
    // while the silhouette moves behind the closer breakwaters.
    for (let j = 0; j < Math.floor((h - 2) / 1.76); j++) {
      const y = 0.59 + j * 1.76
      for (let k = -2; k <= 2; k++) {
        if (rnd() < (lite ? 0.61 : 0.44)) continue
        const u = x + k * w * 0.184
        const c = rnd() > 0.24 ? ember : sun
        city.face(c, [u - 0.26, y, a], [u + 0.26, y, a], [u + 0.26, y + 0.77, a], [u - 0.26, y + 0.77, a])
      }
    }
    if (!lite) {
      city.box(0x34303f, x, h - 1.57, z, w + 0.35, 0.47, w * 0.71)
      city.box(0x472e46, x, h - 2.83, z, w + 0.22, 0.21, w * 0.71)
      if (i % 3) for (const y of [h + 2.13, h + 3.73]) city.post(wine, x, y, z, 0.88, 0.24, 0.88, 6)
      if (i % 4 === 1) {
        city.bar(soot, x + 6, -1.47, z + 1, x + 6, h + 0.46, z + 1, 0.18)
        for (let j = 0; j < 4; j++) {
          const u = x - 2 + j * 2
          city.bar(
            soot,
            u,
            h - 0.4 + 0.16 * (j - 2) ** 2,
            z + 1,
            u + 2,
            h - 0.4 + 0.16 * (j - 1) ** 2,
            z + 1,
            0.09,
          )
        }
      }
    }
  }
  const bay = city
  for (let i = -2; i <= 2; i++) {
    const x = i * 39,
      z = -49 - rnd() * 16
    bay.box(soot, x, -0.6, z, 31, 1.53, 7.8)
    if (i % 2) {
      crane(bay, x - 3, 0.12, z, i, 1.84, 0x6b4042)
      for (let j = 0; j < 3; j++) {
        const a = x - 12 + j * 8
        bay.post(steel, a, 2.4, z - 4, 2.9, 5.5, 2.9, 10)
        bay.post(soot, a, 5.34, z - 4, 3.1, 0.78, 0.61, 10)
      }
    } else {
      for (let j = -1; j <= 1; j++) depot(bay, x + j * 7.81, 0.12, z + 0.1, 6.43, 3.4 + rnd() * 3.9, 5)
      pennant(bay, x + 7, 9.21, z + 1, 1.67)
    }
    for (let j = -3; j <= 3; j++) {
      const a = x + 4.29 * j
      bay.box(steel, a, -0.52, z + 4, 0.67, 2.83, 0.7)
      bay.box(sun, a, 0.98, z + 4, 0.33, 0.46, 0.33)
      if (j < 3) bay.box(wood, a + 2.14, 0.66, z + 4, 4.29, 0.11, 0.15)
    }
  }
  return city.fit(root, material)
}
