import { Vector3 } from 'three'
import { types } from '../arena/catalog.js'

const { sin, cos, max, min, PI } = Math
const TAU = PI * 2
export const vec = (x, y, z) => new Vector3(x, y, z)
export const up = vec(0, 1, 0)
const white = 0xffffea,
  ice = 0x96f8ff,
  steel = 0x365596
const sat = (x) => max(0, min(x, 1))
const sides = [-1, 1]
export const at = (p, x = 0, y = 0, z = 0) => vec(p.x + x, p.y + y, p.z + z)
const rot = (p, r, t, h = 0) => at(p, r * cos(t), h, r * sin(t))
const tip = vec(),
  axis = vec(),
  lateral = vec(),
  rise = vec()
export function ribbon(g, a, b, color, width = 0.16, ion = white) {
  g.dash(a, b, color, width)
  g.dash(a, b, ion, width * 0.42)
  g.glow(b, color, width * 11)
}
export function arc(g, a, b, c, s, scale = 0.56, width = 0.13) {
  let p = a
  const n = g.busy ? 6 : 11
  for (let j = 1; j <= n; j++) {
    const q = vec().lerpVectors(a, b, j / n)
    const r = j === n ? 0 : scale
    q.x += sin(31.7 * j + s) * r
    q.z += cos(13.1 * j + s) * r
    q.y += sin(11.8 * j - 2 * s) * r * 0.71
    g.dash(p, q, c, width)
    if (!g.busy) g.dash(p, q, white, width * 0.44)
    p = q
  }
  g.glow(b, c, 2.45)
}
export function flares(g, p, c, r, life, n = 18) {
  const fraction = sat(life)
  if (fraction >= 1) return
  for (let i = 0; i < (g.busy ? 8 : n); i++) {
    const a = i * 2.399 + bias(i) * 0.72
    const h = ((i % 5) + 1) * 0.17,
      d = r * (0.62 + bias(i + 21) * 0.64)
    const point = (u) => rot(p, d * u, a, d * (h * u - 0.59 * u * u))
    g.dash(point(fraction * 0.81), point(fraction + 0.06), i % 3 ? c : white, 0.095 * (1 - fraction))
  }
  g.field.glint(p, c, (1 - fraction) * r * 1.6, 1 - fraction)
}
function bias(n) {
  const a = sin(n * 21.151) * 5251
  return a - Math.floor(a)
}
function capacitor(g, a, b, c, age, charge) {
  const d = g.field
  axis.subVectors(b, a).normalize()
  lateral.crossVectors(axis, up)
  if (lateral.lengthSq() < 1e-4) lateral.set(1, 0, 0)
  lateral.normalize()
  rise.crossVectors(lateral, axis)
  for (let k = 0; k < 3; k++) {
    const open = (0.76 + 0.29 * k) * charge
    tip.copy(a).addScaledVector(axis, 0.42 + 0.66 * k)
    d.plate(1, tip, c, open, open, 0.94, charge, age * (k % 2 ? 0.8 : -0.59), lateral, rise)
    if (g.busy) continue
    const p = tip.clone(),
      r = open * 0.86
    for (let i = 0; i < 4; i++) {
      const theta = (i * PI) / 2 + age * 1.2 + k * 0.18
      const x = p
        .clone()
        .addScaledVector(lateral, cos(theta) * r)
        .addScaledVector(rise, sin(theta) * r)
      g.orb(x, c, 0.097 + 0.044 * charge)
      if (k === 0) g.dash(x, a, white, 0.046)
    }
  }
  g.glow(a, c, 4 * charge)
  g.orb(a, white, charge * 0.4)
  d.glint(a, c, charge * 3.6, charge)
}
function crest(g, o, c, p, kind = 5) {
  g.field.plate(kind, o, c, 3.39, 3.39, 0.88 * p, 1 - p, 0.16 + p * 0.18)
  g.field.disk(1, at(o, 0, -1.4), c, 3.71 * p, 0.83, 1 - p)
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    const from = rot(o, 2.31 * p, a, -0.86)
    g.dash(from, rot(o, 2.78 * p, a, 1.5 + sin(i) * 0.59), i % 2 ? c : white, 0.071 * p)
  }
}
function iceGarden(g, o, c, t) {
  const u = sat((t - 0.48) / 0.52) * sat((3.1 - t) / 0.41)
  if (!u) return
  const count = g.busy ? 8 : 16
  for (let j = 0; j < count; j++) {
    const q = (TAU * j) / count
    const r = 1.67 + bias(j) * 1.64
    const a = rot(o, r, q, -1.83)
    const b = rot(o, r + u * 1.39, q, -1.79 + (3.6 + 2.94 * bias(17 + j)) * u)
    g.dash(a, b, j % 2 ? c : 0x518dfb, 0.39 * u)
    if (!g.busy) g.dash(at(a, -0.09, 0, 0.12), at(b, 0.14, -0.35), white, 0.11 * u)
  }
  g.field.plate(3, o, c, 4.48 * u, 4.48 * u, u, 0, t * 0.1)
  g.field.disk(3, at(o, 0, -1.12), ice, 5 * u, u, -t * 0.1)
}
function wings(g, o, c, t) {
  const w = sat(t * 1.9) * sat((2.46 - t) * 1.14)
  const top = at(o, 0, 3.9 * w)
  g.ring(top, up, 0xffdc77, 1.15 * w)
  g.field.glint(top, 0xffdf8f, 2.68 * w, w)
  for (const s of sides)
    for (let j = 0; j < 8; j++) {
      const k = j / 8
      const a = at(o, s * (0.2 + k), 1.69 - 0.47 * j, -0.65)
      const b = at(o, s * (6.35 - 2.8 * k) * w, (5.4 - j * 0.78 + 0.42 * sin(t * 3.8)) * w, 0)
      g.dash(a, b, j % 2 ? c : 0xffcc6a, 0.33 * w)
      g.dash(at(a, 0, -0.16, 0.12), at(b, 0, -0.35, 0.18), white, 0.22 * w)
      g.glow(b, c, w * 1.67)
    }
  g.field.plate(1, o, 0xffde88, w * 4, w * 4, 0.79 * w, 0, 0.16 * t)
  g.field.disk(5, at(o, 0, -1.7), c, 6 * w, w, t * 0.21)
}
function drones(g, a, b, c, t) {
  // Every ten craft correspond to one combat tick. Reduced geometry
  // never changes drone count, target scheduling or credited damage.
  const limit = g.busy ? 28 : 100
  for (let j = 0; j < limit; j++) {
    const i = g.busy ? Math.floor((j * 100) / limit) : j
    const u = (t - 0.05 - 0.16 * Math.floor(i / 10) - 0.064 * bias(i + 3)) / 0.64
    if (u <= 0 || u >= 1) continue
    const angle = i * 2.399 + t * 1.3
    const spread = sin(PI * u) * (2.2 + 3.9 * bias(i + 10))
    const q = vec().lerpVectors(a, b, u)
    q.x += cos(angle) * spread
    q.y += (0.7 + sin(angle)) * spread * 0.78
    q.z += cos(angle * 3.41) * spread * 0.63
    const tail = vec().subVectors(b, q).normalize()
    const back = q.clone().addScaledVector(tail, -0.78)
    g.dash(back, q, c, 0.081)
    if (!g.busy) g.dash(at(back, -0.23, 0, -0.06), at(back, 0.22, 0, 0.04), steel, 0.085)
    g.orb(q, white, 0.095)
    if (i % 2 === 0) g.glow(q, c, 0.64)
  }
  g.field.plate(5, b, c, 2.13, 2.13, 0.74, 0, t * 0.08)
}
export function celestial(g, k, t, a, b, home, light = false) {
  const c = types[k].beam
  const charge = sat(t * 3.25) * sat((1.06 - t) * 3.7)
  if (charge) capacitor(g, a, b, c, t, charge)
  if (light) {
    if (t > 0.56 && t < 1.18) ribbon(g, a, b, c, 0.17)
    g.field.glint(b, c, 2, 0.78)
    return
  }
  const p = sat((t - 0.47) * 2.66) * sat((2.07 - t) * 1.75)
  const visible = sat((t - 0.52) * 5) * sat((1.64 - t) * 1.9)
  if (k === 0 && visible) {
    const dir = vec().subVectors(b, a).normalize()
    const end = at(b).addScaledVector(dir, 12)
    const cap = at(a).lerp(end, sat((t - 0.5) * 3.2))
    ribbon(g, a, cap, c, 0.72 * visible)
    for (let i = 0; i < 6; i++) {
      const pt = at(a).lerp(cap, (i + 0.44) / 6)
      g.ring(pt, dir, i % 2 ? ice : c, visible * (1.94 - i * 0.18))
      g.glow(pt, c, visible * 3.5)
    }
    const s = at(a, 0, 0.4, 0.32)
    arc(g, s, cap, c, t * 28, 0.79, 0.137 * visible)
    g.field.glint(b, ice, 7.57 * visible, visible)
  } else if (k === 1) {
    crest(g, home, c, p)
    if (visible) {
      for (const s of sides)
        for (let i = 0; i < 3; i++) {
          const pt = at(home, s * 3.76, 1.06 - i * 0.72, s * (1 + i))
          ribbon(g, pt, b, c, 0.14 * visible)
        }
    }
  } else if (k === 2 && t > 0.31 && t <= 1.94) {
    const tick = Math.floor(t * 7.2)
    g.field.disk(1, b, c, 5.44 * p, 0.93, t * 0.49)
    for (let j = 0; j < (g.busy ? 3 : 6); j++) {
      const sky = rot(b, 5.4, (j * TAU) / 6, 9.6)
      const ground = rot(b, j === 0 ? 0 : p * 2.94, (j * TAU) / 6, -0.33)
      arc(g, sky, ground, j % 2 ? c : ice, tick + j, 0.76, j === 0 ? 0.34 : 0.14)
      g.field.plate(6, ground, c, 1.65, 1.65, 0.87, 0.31, t + j)
    }
  } else if (k === 3) iceGarden(g, b, c, t)
  else if (k === 4) {
    const f = sat((t - 0.32) / 0.66)
    const o = vec().lerpVectors(a, b, f)
    o.y += 4.66 * sin(f * PI)
    const r = sat(t * 2.25) * (1.2 + sat(t - 0.84) * 3.85) * sat((1.82 - t) * 2)
    g.orb(o, 0xff4e0a, r * 0.79)
    g.orb(at(o, 0, r * 0.11, r * 0.22), 0xffed71, r * 0.61)
    g.glow(o, 0xff6422, r * 6.4)
    g.field.plate(6, o, 0xffac42, r * 2.13, r * 2.13, 0.94, 0.16, t * 0.45)
    for (let j = 0; j < 4; j++)
      g.ring(
        o,
        vec(sin(j + t), 0.82, cos(j * 3.4 + t * 4)).normalize(),
        j % 2 ? 0xff922d : white,
        r * (0.99 + j * 0.12),
      )
    if (f >= 1) g.field.disk(6, b, c, 6.29 * p, p, t)
  } else if (k === 5) drones(g, a, b, c, t)
  else if (k === 6) {
    wings(g, home, c, t)
    if (visible) ribbon(g, at(home, 0, 4), b, 0xffd455, 0.25 * visible)
  } else if (k === 7) {
    for (let i = 0; i < 3; i++) {
      const u = t - 0.46 - i * 0.39
      if (u < 0 || u > 0.81) continue
      const o = rot(b, i === 2 ? 0.04 : 1.44, i * PI, 0)
      const v = sat(u * 4) * sat((0.81 - u) * 2.74)
      g.field.disk(7, o, c, 4.6 * v, 0.97, u * 0.41, 1 - u)
      ribbon(g, at(o, 0, 22, 0), o, c, v * (i === 2 ? 1.32 : 0.78))
      for (let j = 0; j < 4; j++)
        g.ring(at(o, 0, ((j + 1) * 2.46 - u * 7 + 10) % 10), up, j % 2 ? c : white, v * 1.52)
      g.field.glint(o, c, 6.23 * v, 1)
    }
  }
}
