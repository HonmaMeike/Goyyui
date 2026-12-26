import { Vector3 } from 'three'
import { drawCrest } from './skillCrest.js'

// The same battle clock and instanced primitives as regular volleys. These
// functions only write render buffers. No target references survive the cast.
const a = new Vector3(),
  b = new Vector3(),
  c = new Vector3(),
  d = new Vector3()
const up = new Vector3(0, 1, 0),
  along = new Vector3(1, 0, 0)
const sat = (x) => Math.max(0, Math.min(x, 1))
const tau = 2 * Math.PI
const white = 0xfffdf3
const hash = (x) => Math.sin(x * 37.7 + 14.3) * Math.cos(x * 8.31 + 3.7)
const trailTime = 0.32

// A distinct rhythm for the traveling casts. The field at each destination
// must bloom on arrival, even when a low frame rate skips the contact frame.
export function contact({ style, origin, source, targets }, i) {
  if (style === 0) return trailTime + i * 0.068
  if (style === 3) return 0.17 + i * 0.034
  if (style === 4) return 0.062 + i * 0.087
  if (style === 6) return 0.24
  if (style === 7) return Math.min(0.54, source.distanceTo(targets[i]) / 42)
  return 0.035 * Math.abs(i - origin)
}

function comet(out, source, target, clock, side, altitude) {
  const u = sat(clock)
  const h = 4 * u * (1 - u)
  out.lerpVectors(source, target, u)
  out.x += side * h
  out.z += side * (0.57 - 0.92 * u) * h
  out.y += h * altitude
}

function swarm(fx, source, p, i, t, color) {
  if (t > 0 || t < -trailTime) return
  const u = 1 + t / trailTime
  for (const flank of [-1, 0, 1]) {
    const side = flank * 1.34 + (i - 1) * 1.91
    const loft = 4.82 - Math.abs(flank) * 1.24
    comet(a, source, p, u, side, loft)
    fx.orb(a, white, flank ? 0.098 : 0.15)
    fx.glow(a, color, flank ? 1.32 : 2.38)
    for (let j = 0; j < 6; j++) {
      comet(b, source, p, u - 0.048 * (j + 1), side, loft)
      fx.dash(a, b, color, (flank ? 0.082 : 0.142) * (1 - j / 6))
      if (!flank && j < 3) fx.dash(a, b, white, 0.06)
      a.copy(b)
    }
  }
}

function shield(fx, p, t, color) {
  const h = (1 - (1 - sat(t * 3.6)) ** 3) * sat((0.96 - t) * 3.7)
  if (h <= 0) return
  // Six ribs unfold over the car. The front cell remains transparent.
  const r = 2.17 * h
  for (let j = 0; j < 6; j++) {
    const u = (tau * j) / 6 + t * 0.48
    a.set(p.x + Math.cos(u) * r, p.y - 0.94, p.z + Math.sin(u) * r * 0.88)
    b.set(p.x + Math.cos(u) * r * 0.63, p.y + 2 * h, p.z + Math.sin(u) * r * 0.61)
    fx.dash(a, b, color, 0.072 * h)
    c.set(p.x + Math.cos(u + tau / 6) * r * 0.63, b.y, p.z + Math.sin(u + tau / 6) * r * 0.61)
    fx.dash(b, c, 0xe2faff, 0.044 * h)
    if (j % 2 === 0) fx.glow(b, color, 1.2 * h)
  }
}

function restore(fx, p, id, t, color) {
  for (let j = 0; j < 3; j++) {
    const f = sat((t - j * 0.11) / 0.78)
    if (f === 0 || f === 1) continue
    const u = (tau * j) / 3 + id * 0.27 + f * 1.18
    const y = p.y - 1.14 + f * 4.36
    const r = 0.28 * Math.sin(f * Math.PI)
    const x = p.x + Math.cos(u) * 1.61,
      z = p.z + Math.sin(u) * 1.5
    fx.glow(a.set(x, y, z), color, r * 6.8)
    fx.dash(a.set(x - r, y, z), b.set(x + r, y, z), color, r * 0.37)
    fx.dash(a.set(x, y - r, z), b.set(x, y + r, z), white, r * 0.39)
  }
}

function frost(fx, p, t, color, seed) {
  const f = sat((t + 0.17) / 0.17),
    r = sat(1 - (t - 0.25) * 1.9)
  if (!f || !r) return
  for (let j = -1; j <= 1; j++) {
    const u = seed * 0.89 + j * 2.094
    const span = (j ? 1.26 : 0.34) * r
    a.set(p.x + Math.cos(u) * span, p.y + 7 * (1 - f * f) - 0.72, p.z + Math.sin(u) * span)
    b.set(a.x + Math.cos(u) * span * 0.48, a.y + (j ? 2.48 : 4.63) * r, a.z + Math.sin(u) * span * 0.57)
    fx.dash(a, b, color, 0.32 * r)
    fx.dash(a, b, white, 0.118 * r)
    fx.glow(b, color, r * 1.3)
  }
}

export function lightning(fx, source, p, t, color, seed) {
  const power = sat(1 - t / 0.49)
  if (!power || t < -0.062) return
  const front = sat((t + 0.062) / 0.062)
  const frame = Math.floor(t * 19)
  a.copy(source)
  for (let j = 1; j <= 11; j++) {
    const u = (j / 11) * front,
      h = Math.sin(u * Math.PI),
      s = seed * 53 + frame + j * 3
    b.lerpVectors(source, p, u)
    b.x += hash(s) * h * 0.83
    b.y += (hash(s + 1) + 0.76) * h
    b.z += hash(s + 2) * h * 0.98
    fx.dash(a, b, 0x904bff, power * 0.21)
    fx.dash(a, b, white, power * 0.084)
    if (j % 4 === 0) {
      c.copy(b)
      c.x += hash(s + 3) * 1.5
      c.y += 1.26
      c.z += hash(s + 5) * 1.59
      fx.dash(b, c, color, 0.061 * power)
      d.set(c.x + hash(s + 7) * 0.82, c.y + 0.54, c.z + 0.4)
      fx.dash(c, d, white, 0.029 * power)
      fx.glow(b, color, 2.68 * power)
    }
    a.copy(b)
  }
}

function boost(fx, p, t, color) {
  const power = sat(t * 12) * sat((0.86 - t) * 3)
  if (!power) return
  for (const side of [-1, 1]) {
    const u = t * 8.1 + side * 1.57
    for (let j = 0; j <= 6; j++) {
      const v = u - j * 0.326,
        x = p.x + 1.8 - j * 0.61
      b.set(x, p.y + Math.sin(v) * 1.69, p.z + Math.cos(v) * 1.72)
      if (j === 0) fx.glow(b, color, power * 2.57)
      else fx.dash(a, b, j < 2 ? white : color, power * (7 - j) * 0.026)
      a.copy(b)
    }
  }
  fx.ring(a.set(p.x - 2.31 + 4.62 * sat(t / 0.74), p.y, p.z), along, color, 1.79 * power)
}

function pierce(fx, p, t, color) {
  if (t < -0.24) return
  if (t < 0) {
    const r = 1.39 - t * 15
    fx.ring(p, up, color, r)
    for (let j = 0; j < 4; j++) {
      const u = t * 2.6 + (j * tau) / 4
      a.set(p.x + Math.cos(u) * r, p.y + 0.07, p.z + Math.sin(u) * r)
      b.copy(a).lerp(p, 0.32)
      fx.dash(a, b, white, 0.09)
    }
    return
  }
  const power = sat(1 - t / 0.6)
  if (!power) return
  a.set(p.x + 0.42, p.y + 23, p.z - 0.52)
  fx.dash(a, p, 0xff235e, 0.73 * power)
  fx.dash(a, p, white, 0.28 * power)
  for (const sign of [-1, 1]) {
    const span = 4.5 * sat((t + (sign < 0 ? 0 : 0.09)) * 5)
    a.set(p.x - span, p.y - span * sign * 0.63, p.z - span * 0.51)
    b.set(p.x + span, p.y + span * sign * 0.63, p.z + span * 0.51)
    fx.dash(a, b, color, 0.39 * power)
    fx.dash(a, b, white, 0.122 * power)
  }
  fx.glow(p, color, 6.48 * power)
}

function shock(fx, source, p, t, color) {
  if (t < 0 || t > 0.54) return
  const f = sat(t / 0.54)
  for (let i = 0; i < 5; i++) {
    const u = (tau * i) / 5
    a.copy(p).lerp(source, -f * 0.08)
    a.x += Math.cos(u) * f * 2.34
    a.z += Math.sin(u) * f * 2.34
    a.y += f * (1 - f) * 6.53
    b.copy(a).lerp(p, 0.49)
    fx.dash(a, b, i % 2 ? white : color, 0.161 * (1 - f))
  }
}

export function drawSupport(fx, event, camera) {
  drawCrest(fx, event, camera)
  const { style, source, age, color, targets, centers, id } = event
  const surge = sat(1 - age / 0.53)
  if (surge > 0) {
    fx.glow(source, color, 3.6 * surge)
    fx.ring(source, up, color, 1.17 + 2.62 * (1 - surge))
    fx.field.glint(source, color, 5.46 * surge, surge)
  }
  if (style === 7 && age < 0.72) {
    // A single pressure front sweeps through the enemy line.
    a.copy(source)
    a.y = 0.61
    fx.field.disk(2, a, color, 42 * age + 1.8, sat((0.72 - age) * 3) * 0.86, 0, age)
  }
  const points = style === 1 || style === 2 || style === 5 ? centers : targets
  for (let i = 0; i < points.length; i++) {
    const t = age - contact(event, i)
    const p = points[i]
    if (t >= 0 && t < 0.17) fx.glow(p, color, 3.57 * (1 - t / 0.17))
    if (style === 0) swarm(fx, source, p, i, t, color)
    if (style === 3) frost(fx, p, t, color, id + i)
    if (style === 4) lightning(fx, i ? targets[i - 1] : source, p, t, color, id + i)
    if (style === 6) pierce(fx, p, t, color)
    if (style === 7) shock(fx, source, p, t, color)
    if (t < 0) continue
    if (style === 1) shield(fx, p, t, color)
    if (style === 2) restore(fx, p, id + i, t, color)
    if (style === 5) boost(fx, p, t, color)
  }
}
