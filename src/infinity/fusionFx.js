import { Color } from 'three'

// All four effects write into the existing world-space ribbon batch. No
// temporary objects, lights, textures or extra render passes per strike.
const { PI, sin, cos, max, min } = Math
const tau = PI * 2
const white = new Color(0xfefff5)
const snow = new Color(0x71fff9)
const iris = new Color(0x8464ff)
const azure = new Color(0x2167e6)
const lava = new Color(0xff6515)
const ember = new Color(0xe9220e)
const lemon = new Color(0xffeb86)
const brass = new Color(0xffaa2d)
const jade = new Color(0x17f1a2)
const sea = new Color(0x02989a)
const pink = new Color(0xff3f86)
const wine = new Color(0xb00051)

export const fusionLife = {
  infPrison: 0.61,
  infStar: 0.67,
  infBastion: 0.98,
  infSlayer: 0.76,
  infShort: 0.4,
}

function bolt(q, x, y, z, a, b, c, power, width, seed, n) {
  let px = x,
    py = y,
    pz = z
  for (let i = 1; i <= n; i++) {
    const f = i / n,
      j = seed + i * 17.7
    const dx = x + f * (a - x) + (i === n ? 0 : 0.52 * cos(j))
    const dy = y + f * (b - y) + (i === n ? 0 : 0.35 * sin(j * 4))
    const dz = z + f * (c - z) + (i === n ? 0 : 0.35 * sin(j))
    q.line(px, py, pz, dx, dy, dz, width * 4, iris, power * 0.44)
    q.line(px, py, pz, dx, dy, dz, width, white, power)
    px = dx
    py = dy
    pz = dz
  }
}

// Six conduction rails form a snowflake. The forks start at the same
// crystalline tips as the vertical bolts and travel down to a shared hub.
function prison(q, e, t, lite, still, sparks) {
  const { x, y, z, radius, tier, pulse } = e
  const p = still ? 0.28 : t
  const power = min(1, (1 - t) * 1.6) * (still ? 0.66 : 1)
  const h = 1 + 0.38 * tier
  const angle = still ? 0 : pulse * 0.53 + p * 0.26
  const d = radius * (0.42 + 0.1 * p)
  const floor = min(y, 0.53)
  const r = radius * (0.77 + 0.23 * (1 - (1 - p) ** 3))
  q.ring(x, floor, z, r, 0.17, iris, power, lite ? 18 : 42, 0.09, angle)
  q.ring(x, floor + 0.15, z, d, 0.21, snow, power, 6, 0.09, angle)
  if (!still) {
    bolt(q, x + 1.7, y + 11, z - 1.3, x, y, z, power, 0.25, pulse * 9, lite ? 5 : 10)
    q.halo(x, y, z, 2.8, 2.2, iris, power)
    q.halo(x, y, z, 2.6, 0.29, white, power)
  }
  for (let i = 0; i < 6; i++) {
    const a = angle + (tau * i) / 6,
      u = cos(a),
      v = sin(a)
    const fx = x + u * d,
      fz = z + v * d
    q.crystal(fx, floor, fz, h * (1 + 0.59 * sin(PI * p)), 0.46, snow, power)
    q.line(x, floor, z, x + u * r, floor, z + v * r, 0.19, snow, power, 0.16)
    if (still) continue
    if ((i + pulse) % 2 === 0) {
      if (!lite) bolt(q, fx + u * 2, floor + 6, fz + v * 2, fx, floor + h, fz, power, 0.17, i, 5)
      bolt(q, fx, floor + h, fz, x, y, z, power, 0.14, i, lite ? 3 : 5)
    }
    for (const sign of [-1, 1]) {
      const offset = sign * d * 0.28
      const tx = fx + u * d * 0.32 - v * offset,
        tz = fz + v * d * 0.32 + u * offset
      q.line(fx, floor, fz, tx, floor + 0.2, tz, 0.16, azure, power, 0.35)
      if (sparks) q.crystal(tx, floor, tz, h * 0.57, 0.19, iris, power)
    }
  }
}

function star(q, e, t, lite, still, sparks) {
  const { x, y, z, radius, tier, pulse } = e
  const p = still ? 0.38 : t
  const power = min(1, (1 - t) * 2.2) * (still ? 0.62 : 1)
  const h = 1 + 0.16 * tier
  const floor = min(y, 0.37)
  const r = radius * (1 - 0.86 * (1 - p) ** 3)
  const spin = still ? 0 : 0.4 * pulse + p * 0.71
  q.ring(x, floor, z, r, 0.43, ember, power, lite ? 18 : 36)
  q.ring(x, floor + 0.09, z, r * 0.79, 0.17, lemon, power, 18, 0.14, spin)
  if (!still) {
    // The molten trail narrows towards the point of entry. Three different
    // angles let the successive fragments land in the same impact basin.
    const x0 = x + (pulse - 1) * 6 - 2.8,
      z0 = z - 5
    q.line(x, y, z, x0, y + 12, z0, h * 2.2, ember, power * (1 - p) * 0.72, 0)
    q.line(x, y, z, x0, y + 12, z0, h, lemon, power * (1 - p), 0)
    q.halo(x, y, z, 3.78, 2.3, lava, power)
  }
  const n = lite ? 7 : 12
  for (let i = 0; i < n; i++) {
    const a = spin + (tau * i) / n
    const u = cos(a),
      v = sin(a)
    const d = r * (0.63 + 0.25 * sin(i * 17))
    const dx = x + u * d,
      dz = z + v * d
    const rise = h * (1.5 + 0.66 * sin(17 * i)) * (1 - p)
    const tx = dx + rise * (u - v * 0.54),
      tz = dz + rise * (v + u * 0.54)
    q.line(x, floor, z, dx, floor, dz, 0.44, ember, power, 0.15)
    q.line(dx, floor, dz, tx, floor + rise * 1.84, tz, 0.92, lava, power, 0)
    if (still) continue
    q.line(dx, floor, dz, tx, floor + rise, tz, 0.39, lemon, power, 0)
    if (sparks) {
      const lift = 4 * p * (1 - p) * (2.3 + 1.4 * sin(i * 13))
      const px = tx + u * p * 3,
        pz = tz + v * p * 3
      q.line(px, floor + lift, pz, tx, floor, tz, 0.27, brass, power, 0)
      q.crystal(px, floor + lift, pz, 0.62, 0.27, i % 2 ? lemon : ember, power)
    }
  }
  if (!still) {
    // A white-hot core also keeps the crater legible against lava terrain.
    const hot = (1 - p) * h
    q.halo(x, y, z, r, 0.31, white, power)
    q.halo(x, y, z, hot * 2.1, hot * 2.1, lemon, power)
    if (!lite) {
      for (let i = 0; i < 5; i++) {
        const a = spin + (tau * i) / 5
        const dx = cos(a),
          dz = sin(a)
        q.line(
          x + dx * hot,
          y + 0.4,
          z + dz * hot,
          x + 2 * dx,
          y + hot * 1.8,
          z + 2 * dz,
          0.55,
          lemon,
          power,
          0,
        )
      }
    }
  }
}

// Prismatic plates span the entire train, sharing an edge at each coupler.
// A broken barrier opens outwards into two diverging counter-waves.
function bastion(q, e, t, lite, still, sparks, cars) {
  const p = still ? 0.45 : t
  const power = min(1, (1 - t) * 2.6) * (still ? 0.55 : 1)
  const split = e.broken ? 1 - (1 - p) ** 3 : 0
  const height = 3.54 * (1 - (1 - p) ** 7)
  if (e.broken) {
    q.ring(0, 0.38, 0, split * 17, 0.36, brass, power, lite ? 16 : 32)
    if (!still) q.ring(0, 0.41, 0, split * 14, 0.25, jade, power, 20, 0.11, t)
  }
  for (const car of cars) {
    const { x, z } = car.root.position
    for (const sign of [-1, 1]) {
      const d = z + sign * (1.64 + split * 6.3)
      const edge = d + sign * 0.56
      const h = height * (1 - split * 0.4)
      const top = h + 0.54
      for (const side of [-1, 1]) {
        const end = x + side * 2.28
        q.quad(x, 0.12, edge, end, 0.49, d, end, h, d, x, top, edge, sea, power * 0.06, jade, power * 0.43)
        q.line(x, top, edge, end, h, d, 0.13, brass, power)
        q.line(x, 0.12, edge, end, 0.49, d, 0.11, jade, power)
        if (!lite) q.line(end, h, d, end, 0.49, d, 0.11, lemon, power, 0.32)
      }
      if (still) continue
      const centre = top - 0.79
      q.line(x, centre - 0.81, edge, x, centre + 0.76, edge, 0.37, white, power)
      q.line(x - 0.65, centre, edge, x + 0.65, centre, edge, 0.37, white, power)
      if (!lite) q.halo(x, centre, edge, 1.49, 1.4, jade, power * 0.73)
      if (sparks) q.crystal(x, top + 0.23, edge, 0.97, 0.34, brass, power)
    }
  }
}

function slayer(q, e, t, lite, still, sparks) {
  const { x, y, z, origin, tier } = e
  const p = still ? 0.27 : t
  const power = min(1, (1 - t) * 1.95) * (still ? 0.7 : 1)
  const a = origin.x,
    b = origin.y,
    c = origin.z
  const dx = x - a,
    dy = y - b,
    dz = z - c
  const norm = max(0.01, Math.hypot(dx, dz))
  const u = -dz / norm,
    v = dx / norm
  const end = 1 + min(1.7, 10 / norm)
  const h = (1 - p) ** 2 * (0.86 + 0.24 * tier)
  const tx = a + dx * end,
    ty = b + dy * end,
    tz = c + dz * end
  q.line(a, b, c, tx, ty, tz, 3.7 * h, wine, power * 0.52, 0.1)
  q.line(a, b, c, tx, ty, tz, 1.9 * h, pink, power, 0.08)
  q.line(a, b, c, tx, ty, tz, h, white, power, 0.1)
  const d = 1.2 + p * 2.8
  q.ring(x, y, z, d, 0.14, pink, power, 24, 0.23, p)
  for (let i = 0; i < 4; i++) {
    const j = i * PI * 0.5
    const fx = cos(j),
      fz = sin(j)
    q.line(
      x + fx * d * 0.6,
      y,
      z + fz * d * 0.6,
      x + fx * d * 1.53,
      y,
      z + fz * d * 1.53,
      0.28,
      lemon,
      power,
      0,
    )
  }
  if (still) return
  q.halo(a, b, c, 2.63, 2.51, pink, power)
  q.halo(x, y, z, 4.1, 2.7, pink, power)
  q.halo(x, y, z, 4, 0.33, white, power)
  // Two counter-rotating filaments weave along the flight direction.
  const n = lite ? 10 : 26
  for (const sign of [-1, 1]) {
    let px = a,
      py = b,
      pz = c
    for (let i = 1; i <= n; i++) {
      const f = i / n,
        a0 = tau * (f * 1.85 - p)
      const radius = sign * (1.23 + p) * sin(f * PI)
      const lx = a + dx * f + u * radius * cos(a0)
      const ly = b + dy * f + radius * sin(a0)
      const lz = c + dz * f + v * radius * cos(a0)
      q.line(px, py, pz, lx, ly, lz, 0.17, sign > 0 ? lemon : pink, power)
      if (sparks && i % 4 === 0) q.crystal(lx, ly, lz, 0.52, 0.17, white, power)
      px = lx
      py = ly
      pz = lz
    }
  }
}

function short(q, e, t, lite, still) {
  const { x, y, z, radius } = e
  const r = radius * (still ? 1 : 1 - 0.86 * (1 - t) ** 3)
  q.ring(x, y, z, r, 0.17, iris, 1 - t, 16, 0.21)
  if (still) return
  for (let i = 0; i < 4; i++) {
    const a = (PI * i) / 2 + 0.69
    bolt(q, x, y, z, x + cos(a) * r, y, z + sin(a) * r, 1 - t, 0.1, i, lite ? 2 : 4)
  }
}

export const fusionFx = {
  infPrison: prison,
  infStar: star,
  infBastion: bastion,
  infSlayer: slayer,
  infShort: short,
}
