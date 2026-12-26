import { giants } from './catalog.js'
import { vec, at, arc, ribbon, flares, up } from './fireworks.js'

const { PI, cos, sin, max, min } = Math
const TAU = PI * 2
const sat = (x) => max(0, min(x, 1))
const ice = 0x60deff,
  red = 0xff4725,
  warm = 0xffc450,
  pearl = 0xfffbee
const mix = (a, b, x) => vec().lerpVectors(a, b, x)
const floor = (p) => vec(p.x, Math.max(0.16, p.y - 1.67), p.z)
const radial = (p, a, r, y = 0) => at(p, r * cos(a), y, r * sin(a))

// All volleys, including the reduced-motion variants, share one direction
// and one point of impact with the aiming cue. No extra scene lights.
function bridge(g, i, a, b, c, h, p, f) {
  if (i === 0) {
    const dir = at(b).sub(a).normalize()
    ribbon(g, a, b, c, f * 0.69)
    for (let j = 0; j < 6; j++) {
      const q = mix(a, b, (j + p) / 6)
      g.ring(q, dir, j % 2 ? h : c, (0.59 + j * 0.11) * f)
      g.glow(q, c, 1.91 * f)
    }
    g.field.plate(6, b, c, 4.2 * f, 4.2 * f, f, p, p)
  } else if (i === 1) {
    const s = floor(b)
    g.field.disk(6, s, c, 7.2 * sat(p * 4), f, p * 0.2, p)
    for (let j = 0; j < 12; j++) {
      const u = (j * TAU) / 12
      const root = radial(s, u, 0.54 + 2.86 * p)
      // Exposed lava fractures spread away from a buckling sleeper.
      const mid = radial(root, u + sin(j) * 0.68, 0.76, 0.14)
      const end = radial(mid, u, 1.26, sin(PI * p) * (1.38 + sin(j * 5)))
      g.dash(root, mid, red, f * 0.32)
      g.dash(mid, end, j % 3 ? 0x684238 : c, 0.48 * f)
      g.glow(mid, c, 2.15 * f)
    }
  } else {
    for (let j = 0; j < 11; j++) {
      const end = at(b, (j - 5) * 0.86, 0, sin(j * 3.65) * 1.7)
      const drop = (t) => {
        const r = mix(a, end, t)
        r.y += (1.94 + cos(j * 19) * 1.42) * sin(t * PI)
        return r
      }
      const v = sat(p * 1.81 - 0.033 * j)
      const seed = drop(v)
      ribbon(g, drop(max(0, v - 0.24)), seed, red, f * 0.26, warm)
      g.orb(seed, c, 0.23 * f)
      if (v === 1) g.glow(seed, c, 3.47 * f)
    }
  }
}
function drake(g, i, a, b, c, h, p, f) {
  if (i === 0) {
    for (let j = 0; j < 14; j++) {
      const u = (j / 14 + p * 1.41) % 1
      const k = mix(a, b, u)
      k.x += sin(5.5 * u + p * 6) * u * 1.27
      k.y += cos(4.7 * u + p * 4) * u * 0.84
      g.glow(k, j % 4 ? red : c, 3.73 * u * f)
      g.orb(k, j % 2 ? h : 0xff6e27, (0.14 + u * 0.39) * f)
    }
  } else if (i === 1) {
    // A pair of crossing wing wakes. Tangents and feathers taper as
    // they whip across the consist, converging on the warning ring.
    const dive = (t) => at(b, (t - 0.64) * 14, 7.9 * (t - 0.64) ** 2, 4.83 * (t - 0.64))
    for (const sign of [-1, 1]) {
      for (let j = 0; j < 10; j++) {
        const v = sat(0.31 + 1.14 * p - j * 0.046)
        const q = dive(v)
        const edge = at(q, -0.55 - sign * 0.61, 1.38 + 1.12 * sin(PI * v), 3.12 * sign)
        const r = at(dive(max(0, v - 0.215)), -1.3, 2.1, sign * 4.13)
        g.dash(edge, r, j % 2 ? c : pearl, f * (0.2 - j * 0.016))
        if (j % 3 === 0) g.dash(q, edge, c, f * 0.11)
        g.glow(edge, ice, f * 1.84)
      }
    }
    g.field.disk(2, floor(b), c, 6.21 * sat(p * 1.87), f, p * 0.31, p)
  } else {
    for (let j = 0; j < 6; j++) {
      const u = sat(p * 1.87 - 0.055 * j)
      const d = j % 2 ? 1 : -1
      const path = (t) => {
        const q = mix(a, at(b, (j - 2.5) * 0.8), t)
        q.x += sin(t * PI) * (1.89 + j * 0.36) * d
        q.y += sin(t * PI) * (1.7 + cos(j) * 1.03)
        return q
      }
      for (let n = 1; n <= 5; n++) {
        const start = path(max(0, u - 0.067 * n)),
          end = path(max(0, u - 0.067 * (n - 1)))
        g.dash(start, end, n === 1 ? h : c, (0.28 - 0.045 * n) * f)
      }
      const q = path(u)
      g.orb(q, pearl, 0.18 * f)
      g.glow(q, c, 2.95 * f)
    }
  }
}
function maw(g, i, a, b, c, h, p, f) {
  const center = floor(b)
  if (i === 0) {
    const heading = at(b).sub(a).normalize()
    const right = vec().crossVectors(up, heading)
    if (right.lengthSq() < 0.01) right.set(1, 0, 0)
    right.normalize()
    const top = vec().crossVectors(heading, right)
    for (let j = 0; j < 4; j++) {
      const q = mix(a, b, sat(0.17 + p * 1.59 - j * 0.14))
      const r = (1.3 + j * 0.22) * sat(1.66 * f)
      g.ring(q, heading, j % 2 ? c : 0x884434, r)
      for (let k = 0; k < 8; k++) {
        const theta = (k * TAU) / 8 + j * 0.24 + p * 7.52
        const point = (x, rad) =>
          at(q)
            .addScaledVector(right, rad * cos(x))
            .addScaledVector(top, rad * sin(x))
        g.dash(point(theta, r), point(theta + 0.45, r * 0.57), k % 2 ? 0xffe3a3 : h, 0.162 * f)
      }
    }
    flares(g, b, h, 4.7, p, 10)
  } else if (i === 1) {
    for (let j = 0; j < 3; j++) {
      const dj = sat(p * 2.7 - j * 0.34)
      const q = mix(floor(a), center, (1 + j) / 3)
      g.field.disk(4, q, c, 2.61 * (1.2 - dj), 1 - dj, -dj, dj)
      if (dj > 0) g.field.disk(6, q, h, 4.21 * dj, 1 - dj, dj * 0.3, dj)
    }
    for (let j = 0; j < 9; j++) {
      const angle = (TAU * j) / 9
      const q = radial(center, angle, 1.8)
      const tip = radial(q, angle, 0.5, (2.92 + sin(j * 6.7)) * sin(PI * p))
      g.dash(q, tip, 0x614443, 0.57 * f)
      g.glow(tip, c, 2.27 * f)
    }
  } else {
    for (let j = 0; j < 11; j++) {
      const u = sat(1.47 * p - j * 0.04),
        r = sin(u * PI)
      const q = at(center, (j - 5) * 0.96, 0, sin(j * 1.91) * 0.87)
      const point = at(q, cos(j * 4.3) * r, (2.77 + sin(j * 1.74)) * r)
      g.dash(q, point, j % 3 ? c : h, 0.46 * r)
      g.orb(point, 0x84614c, r * 0.36)
      g.glow(point, c, 2.34 * r)
    }
  }
}

function weaver(g, i, a, b, c, h, p, f) {
  if (i === 0) {
    g.field.disk(1, a, h, 3.92, f, p)
    for (let j = 0; j < 2; j++) {
      const side = 2 * j - 1
      const q = mix(a, b, p)
      q.x += side * (1.26 + 3.13 * sin(p * PI))
      q.y += sin(1.67 * PI * p)
      arc(g, a, q, h, p * 3 + j, 0.29, f * 0.09)
      for (let k = 0; k < 4; k++) {
        const v = (TAU * k) / 4 + p * 3
        const r = radial(q, v, 0.89, 0.49 + sin(p * 42) * 0.16)
        g.dash(q, r, c, 0.17)
        g.dash(r, radial(q, v + 0.36, 0.94, -0.27), h, 0.098)
      }
      g.orb(q, 0x65337a, 0.44)
      g.glow(q, c, 2.54)
    }
  } else if (i === 1) {
    const count = 10
    for (let j = 0; j < count; j++) {
      const cross = (k, s) =>
        at(
          b,
          4.17 * s * cos((TAU * k) / count),
          1.45 * s * sin((TAU * k) / count),
          2.39 * s * sin((TAU * k) / count),
        )
      g.dash(a, cross(j, 1), h, f * 0.059)
      for (let k = 1; k < 5; k++) {
        const u = (k / 4) * sat(p * 3.2)
        g.dash(cross(j, u), cross(j + 1, u), c, f * 0.098)
      }
    }
    g.field.plate(3, b, c, 3.42, 3.42, f, p)
  } else {
    for (let j = 0; j < 13; j++) {
      const u = sat(p * 2.96 - j * 0.136)
      if (u <= 0) continue
      const end = at(b, 3.97 * cos(j * 2.39), -0.63 + sin(j * 2.39), sin(j * 1.77))
      const q = mix(a, end, u)
      ribbon(g, mix(a, end, max(0, u - 0.41)), q, h, 0.173 * f, c)
      if (u === 1) {
        g.orb(q, h, 0.301 * f)
        g.glow(q, h, 2.7 * f)
      }
    }
  }
}
function citadel(g, i, a, b, c, h, p, f, n) {
  if (i === 0) {
    const muzzle = at(a, (n - 1) * 0.72, 0)
    const u = sat(p * 2.69)
    const arcTo = (t) => at(mix(muzzle, b, t), 0, 2.68 * sin(t * PI))
    for (let j = 0; j < 8; j++) {
      const v = u - j * 0.064
      if (v <= 0) break
      const q = arcTo(v)
      g.dash(arcTo(max(0, v - 0.081)), q, j === 0 ? pearl : j < 3 ? c : h, f * (0.423 - 0.05 * j))
      g.glow(q, c, f * (3.54 - j * 0.37))
    }
    if (u >= 1) flares(g, b, h, 6.47, (p - 0.371) * 1.57, 9)
    g.field.plate(2, muzzle, c, 2.86, 2.86, f, p)
  } else if (i === 1) {
    g.field.plate(5, a, h, 4.22, 4.22, f, p, 0.29)
    g.field.disk(5, a, c, 4.22, f, p)
    const r = 2.35 * sat(p * 4.19)
    for (let j = 0; j < 6; j++) {
      const q = radial(a, (TAU * j) / 6 + p, r)
      g.dash(at(q, 0, 1.63), at(q, 0, -1.63), j % 2 ? h : c, 0.137 * f)
      g.glow(q, c, 2.61 * f)
    }
  } else {
    for (let j = 0; j < 5; j++) {
      const u = sat(p * 1.62 - 0.113 * j)
      const to = at(b, (j - 2) * 1.66, 0, sin(j * 2.07) * 1.46)
      const from = at(a, j - 2, 0, cos(j))
      const boost = u < 0.4
      const q = boost ? at(from, 0, 14 * u) : at(to, 0, (1 - u) * 12.84)
      const dir = boost ? -1 : 1
      if (u > 0 && u < 1) {
        g.dash(q, at(q, 0, 1.47 * dir), pearl, 0.194)
        ribbon(g, at(q, 0, 1.31 * dir), at(q, 0, 3.47 * dir), h, 0.244, warm)
        g.glow(q, c, 2.61)
      }
      if (u < 1) g.field.disk(7, floor(to), h, 1.06, 0.84, 0, u)
      else {
        g.glow(to, c, f * 7.36)
        g.field.plate(6, to, c, 2.51, 3.81, f, p)
      }
    }
  }
}
function judgment(g, i, a, b, c, h, p, f, n) {
  if (i === 0) {
    const begin = at(b, (n - 1) * 1.35, 15, -0.6)
    const dir = at(begin).sub(b).normalize()
    ribbon(g, begin, b, c, f * 0.92)
    for (let j = 0; j < 4; j++) {
      const q = mix(b, begin, (j + p) * 0.147)
      g.ring(q, dir, j % 2 ? c : h, (1.48 + j * 0.28) * f)
      g.glow(q, c, 2.08 * f)
    }
    g.field.disk(1, floor(b), h, 3.69, f, p * 0.26, p)
    g.field.plate(2, b, c, 4.76, 4.76, f, p)
  } else if (i === 1) {
    g.field.plate(4, b, c, 4.22, 4.22, f, p, p * 1.1)
    for (let j = 0; j < 12; j++) {
      const v = (j * TAU) / 12 + p * 3.4
      const gravity = (t) =>
        at(b, 5.82 * t * cos(v + t * 2), 2.97 * sin(v + t * 2) * t, 2.39 * t * sin(v + t * 2))
      for (let k = 0; k < 5; k++)
        g.dash(gravity(((k + 1) / 5) * f), gravity((k / 5) * f), j % 2 ? h : c, f * 0.119)
    }
    g.orb(b, 0x110e27, 1.42 * f)
    g.glow(b, c, 3.14 * f)
  } else {
    for (let k = 0; k < 3; k++) {
      const v = sat(p * 1.63 - k * 0.316)
      if (v === 0 || v === 1) continue
      const center = mix(a, b, v)
      const normal = vec(sin(p * TAU) * 0.36, 0.39, 1).normalize()
      g.ring(center, normal, k === 1 ? h : c, 0.47 + 3.92 * v)
      g.field.plate(1, center, c, 4.85, 4.85, 1 - v, v, (k === 1 ? -1 : 1) * p)
      for (let j = 0; j < 8; j++) {
        const angle = (j * TAU) / 8 + p * 2.83
        const r = 1.67 + v * 2.53
        const q = at(center, r * cos(angle), r * sin(angle), 0)
        g.dash(
          q,
          at(q, 0.87 * cos(angle + 0.67), 0.87 * sin(angle + 0.67), -0.93),
          k === 1 ? c : h,
          (1 - v) * 0.166,
        )
        if (j % 2 === 0) g.glow(q, c, (1 - v) * 1.76)
      }
    }
    g.field.disk(2, floor(b), h, 6 * sat(p * 1.57), f, p * 0.18, p)
  }
}
const draw = [bridge, drake, maw, weaver, citadel, judgment]

export function bossArt(g, { id, i, from: a, to: b, ink: c, n = 0 }, age, lean) {
  const p = sat(age / 0.88),
    f = 1 - p
  if (!f) return
  if (lean) {
    // Retain the skill silhouette even with particles disabled.
    if (i === 1 && id === 4) g.field.plate(5, a, c, 3.8, 3.8, f, p)
    else if (i === 1) g.field.disk(id === 5 ? 4 : 6, floor(b), c, 3.47, f, 0, p)
    else if (i === 2) g.field.plate(id === 3 ? 3 : 2, b, c, 2.8, 2.8, f, p)
    else g.dash(id === 5 ? at(b, 0, 11) : a, b, c, f * 0.27)
    g.field.glint(b, c, 3.6 * f, f)
    return
  }
  draw[id](g, i, a, b, c, giants[id].glow, p, f, n)
  g.field.glint(b, c, 4.83 * f, 0.83 * f)
}
