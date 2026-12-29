import { MathUtils, Vector3 } from 'three'
import { Batch, clamp, mix, glow, group, PI, random } from '../scene.js'
import { sides, bank, landscapes, pack, release, spill } from './switchTerrain.js'

const { sin, cos, atan2, asin, max, min } = Math
const smooth = MathUtils.smoothstep
const turn = PI / 3
const run = turn * bank
export const length = 2 * run
export const span = 2 * bank * sin(turn)
const metal = 0x46516b,
  black = 0x1d2034,
  gold = 0xf2ac50,
  sand = 0xffe2a7

// Counter-curves share a tangent at the midpoint. Distance is measured
// along the steel, so adjacent cars keep the same coupling through the bend.
export function path(d, side) {
  if (d <= 0) return { x: d, z: 0, angle: 0 }
  if (d >= length) return { x: span + d - length, z: side * bank, angle: 0 }
  const a = min(d, length - d) / bank
  const x = bank * sin(a),
    z = bank * (1 - cos(a))
  return { x: d < run ? x : span - x, z: side * (d < run ? z : bank - z), angle: side * a }
}

function rails(b, l, s, tint) {
  const offset = (d, z) => {
    const p = path(d, s)
    return [p.x - z * sin(p.angle), p.z + z * cos(p.angle)]
  }
  // Flat strips have a common edge all the way through the turnout.
  function ribbon(batch, c, d0, d1, z, w, y) {
    const pt = (d, side) => {
      const [x, v] = offset(d, z + (side * w) / 2)
      return [x, y, v]
    }
    batch.quad(c, pt(d0, -1), pt(d0, 1), pt(d1, 1), pt(d1, -1))
  }
  const step = length / 32
  for (let j = 0; j < 32; j++) {
    const d = j * step,
      next = d + step,
      mid = (d + next) / 2,
      p = path(mid, s)
    const y = s * 0.002
    ribbon(b, 0x312b3c, d, next, 0, 3.86, 0.079 + y)
    b.box(black, p.x, 0.113 + y, p.z, 0.32, 0.102, 3.44, 0, -p.angle)
    for (const a of sides) {
      const z = 0.94 * a
      ribbon(b, metal, d, next, z, 0.32, 0.211 + y)
      ribbon(b, 0xf6ebe2, d, next, z, 0.15, 0.265 + y)
      if (a === s || d > 6.8) {
        ribbon(b, black, d, next, a * 2.03, 0.33, 0.084)
        ribbon(l, tint, d, next, a * 1.94, 0.149, 0.116)
        if (j % 3 === 0) ribbon(l, sand, d, next, a * 2.19, 0.12, 0.123)
      }
    }
    if (j % 4 === 1 && j > 1) {
      const [hx, hz] = offset(mid, 1.98 * s)
      spill(b, tint, hx, 0.158, hz, 2.77, 2.55, 0.34)
      for (const sign of sides) {
        const [x, z] = offset(mid, sign * 0.55)
        const [u, v] = offset(mid + 0.56, 0)
        l.bar(tint, x, 0.205, z, u, 0.205, v, 0.157, 0.14)
      }
    }
  }
}

function lantern(root, b, s, color) {
  const lamps = group(root, 5.1, 0, 6.47 * s)
  const f = new Batch(),
    l = new Batch()
  f.box(black, 0, 0.21, 0, 1.86, 0.53, 1.65)
  f.box(metal, 0, 0.6, 0, 1.27, 0.35, 1.22)
  f.box(gold, 0, 0.83, 0, 1.28, 0.14, 1.22)
  f.cyl(metal, 0, 1.95, 0, 0.21, 0.33, 2.54)
  for (let k = 0; k < 3; k++) f.cyl(k === 1 ? gold : black, 0, 1.15 + 0.21 * k, 0, 0.34, 0.37, 0.211)
  f.box(black, 0, 3.32, 0, 0.78, 3.23, 1.93)
  for (const a of sides) {
    f.box(gold, 0, 3.32, a * 0.96, 0.86, 3.23, 0.082)
    f.box(gold, 0, 3.32 + a * 1.57, 0, 0.83, 0.106, 1.97)
    l.bar(color, -0.454, 2.46 + a * 0.37, -0.423 * s, -0.454, 2.46, 0.19 * s, 0.168, 0.168)
    l.bar(color, -0.454, 2.46 + a * 0.37, 0.15 * s, -0.454, 2.46, 0.76 * s, 0.168, 0.168)
  }
  f.box(metal, -0.16, 4.99, 0, 1.85, 0.19, 2.37)
  f.box(black, -0.16, 5.11, 0, 1.89, 0.13, 2.41)
  l.box(color, -1.12, 5.1, 0, 0.05, 0.11, 2.17)
  for (const a of sides) {
    f.box(black, 0.08, 3.65, 1.12 * a, 0.58, 1.81, 0.23)
    f.box(metal, 0.16, 3.7, 1.24 * a, 0.64, 1.51, 0.088)
    for (let k = 0; k < 3; k++) f.box(gold, 0.12, 3.28 + 0.36 * k, 1.32 * a, 0.53, 0.13, 0.087)
    f.box(black, -0.39, 0.56, 0.74 * a, 1.88, 0.44, 0.44)
    l.box(color, -0.68, 0.79, 0.74 * a, 0.99, 0.06, 0.16)
  }
  f.cyl(0x9d6760, -0.465, 3.86, 0, 0.886, 0.84, 0.23, 14, PI / 2)
  f.cyl(black, -0.62, 3.86, 0, 0.778, 0.79, 0.23, 14, PI / 2)
  l.cyl(color, -0.75, 3.86, 0, 0.57, 0.68, 0.19, 16, PI / 2)
  l.cyl(0xfffcdf, -0.872, 3.86, 0, 0.32, 0.34, 0.137, 16, PI / 2)
  pack(lamps, f)
  const lit = l.build('light')
  lamps.add(lit)
  const halo = glow(lamps, color, -1.03, 3.9, 0, 6.15)
  const x = lamps.position.x,
    z = lamps.position.z
  spill(b, color, x, 0.051, z, 4.67, 4.24, 0.34)
  b.shade(x, z, 2.26, 1.97, 0.057)
  b.cast(x, z, 0.76, 0.78, 4.6, 0.039)
  return { lit, halo }
}

function gate(b, l, s, tint) {
  const x = span - 2.48
  for (const a of sides) {
    const z = s * bank + a * 3.96
    b.box(black, x, 0.35, z, 2.09, 0.85, 1.94)
    b.box(metal, x, 3.12, z, 1.39, 5.76, 1.22)
    b.box(gold, x, 0.91, z, 1.87, 0.19, 1.68)
    for (let i = 0; i < 3; i++) {
      b.box(black, x, 1.34 + i * 2.13, z, 1.66, 0.39, 1.62)
      l.box(tint, x, 1.58 + i * 2.13, z, 1.52, 0.13, 1.41)
    }
    b.bar(black, x, 5.67, z, x, 7.52, z - a * 1.38, 1.28)
    b.box(black, x, 7.52, z - a * 1.5, 1.35, 0.98, 1.37)
    l.bar(tint, x - 0.73, 5.61, z, x - 0.73, 7.44, z - a * 1.37, 0.31)
    l.box(tint, x - 0.76, 3.63, z, 0.17, 3.82, 0.28)
    b.box(sand, x, 7.85, z, 0.13, 3.71, 0.15)
    l.rock(tint, x, 9.93, z, 0.25, 0.55, 0.25)
    b.box(black, x, 2.43, z + a * 1.04, 0.84, 2.66, 0.84)
    spill(b, tint, x, 0.06, z, 2.68, 3.53, 0.33)
    b.shade(x, z, 2.21, 1.93, 0.061, 0.81)
  }
}
function bridge(b, l) {
  const r = random(331)
  // A service apron and a raised diamond between the two outbound lines.
  b.box(0x242840, span / 2, -0.4, 0, span, 0.79, 54)
  for (let j = 0; j < 10; j++) {
    const x = (span / 10) * (j + 0.5)
    b.box(j % 2 ? 0x353a58 : 0x313753, x, -0.013, 0, span / 10 - 0.043, 0.04, 37)
    for (const s of sides) {
      b.box(metal, x, 0.026, 11.06 * s, 0.28, 0.035, 13.7)
      b.box(black, x, 0.024, 3.92 * s, 0.52, 0.026, 0.18)
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 5; j++) {
      const x = j * 4.54 + 2
      b.box(black, x, 0.39, s * 16, 0.74, 0.83, 0.69)
      l.box(gold, x, 0.82, s * 16, 0.64, 0.15, 0.62)
      b.bar(metal, x, 0, s * 16, x + 0.93, 1.28, s * 17.66, 0.26)
    }
    b.box(0x7c5055, span / 2, 0.58, s * 16, span, 0.29, 0.46)
    for (let j = 0; j < 10; j++) {
      const x = r(1, span),
        z = s * r(22, 32)
      b.rock(0x2e2948, x, -0.98, z, 4.8, r(3, 14), 5.2, 0, r(0, PI))
    }
    for (let i = 0; i < 6; i++) {
      const x = 1.27 + 1.37 * i
      b.box(black, x, 0.034, s * 12.8, 0.76, 0.04, 4.83)
      for (let k = 0; k < 4; k++) b.box(0x393f61, x, 0.059, s * (10.9 + k * 1.31), 0.74, 0.04, 0.21)
      l.box(0xff9c46, x, 0.063, s * 13, 0.086, 0.03, 4.53)
    }
    // Diagonal safety stripes point outwards from the frog.
    for (let j = 0; j < 5; j++) b.box(0xc4894b, 0.9 + j * 0.62, 0.045, s * 4.18, 0.26, 0.04, 1.43, 0, s * 0.4)
    b.bar(black, 9, 0.13, 0, span, 0.13, s * 6.2, 0.35)
    l.bar(gold, 9, 0.31, 0, span, 0.31, s * 6.2, 0.082)
  }
  for (let j = 0; j < 6; j++) {
    const x = 10.7 + j * 2
    b.box(black, x, 0.044, 0, 0.72, 0.067, 0.5 + j * 1.5)
    for (const s of sides) b.box(0x77606c, x, 0.13, s * (0.12 + 0.72 * j), 0.68, 0.18, 0.36)
  }
}

export class Points {
  constructor(parent, routes) {
    this.root = group(parent)
    const b = new Batch(),
      l = new Batch()
    bridge(b, l)
    this.lights = sides.map((s, i) => {
      const tint = landscapes[routes[i]].signal
      const stripe = new Batch()
      rails(b, stripe, s, tint)
      gate(b, stripe, s, tint)
      const light = lantern(this.root, b, s, tint)
      light.stripe = stripe.build('light')
      this.root.add(light.stripe)
      return light
    })
    pack(this.root, b, l)
  }
  light(time, chosen, still) {
    for (let i = 0; i < 2; i++) {
      const { lit, halo, stripe } = this.lights[i]
      const open = !chosen || chosen === sides[i]
      lit.visible = stripe.visible = halo.visible = open
      if (!open) continue
      halo.material.opacity = still ? 0.78 : chosen ? 1 : 0.76 + 0.2 * sin(time * 3 - i)
      halo.scale.setScalar(chosen ? 7.8 : 5.9)
    }
  }
  destroy() {
    release(this.root)
  }
}

// Orbit between the two optical axes, keeping the subject in front of the
// camera even when a portrait user's free lens faces the opposite way.
const axis = new Vector3(),
  centre = new Vector3()
export function frame(world, weight, side, t, head, cinema) {
  if (weight === 0) return
  const { view: v, box } = world,
    camera = v.camera
  axis.set(0, 0, 1).applyQuaternion(camera.quaternion)
  const yaw = atan2(axis.x, axis.z),
    pitch = asin(clamp(axis.y, -1, 1))
  const dist = max(4, camera.position.dot(axis))
  centre.copy(camera.position).addScaledVector(axis, -dist)
  const aspect = v.w / v.h,
    portrait = clamp((1.16 - aspect) * 1.5, 0, 1)
  const turn = cinema ? smooth(t, 0.21, 0.42) * (1 - smooth(t, 0.44, 0.68)) : 0
  // Choose the orbit toward the straight entrance, then follow the turn.
  // Wrapping the moving target can reverse the orbit near a head-on lens.
  const viewAngle = -PI / 2
  const delta = atan2(sin(viewAngle - yaw), cos(viewAngle - yaw))
  const azimuth = yaw + (delta - side * 0.39 * turn) * weight
  const elevation = mix(pitch, 0.485 + 0.159 * portrait - 0.041 * turn, weight)
  const reach = mix(dist, max(25.3, 24.5 / aspect) * (1 - 0.15 * turn), weight)
  const flat = cos(elevation) * reach
  const x = mix(centre.x, head + 8.32 - 6.1 * turn, weight)
  const z = mix(centre.z, side * 2.4 * turn, weight)
  const y = mix(centre.y, 1.94 + 0.15 * turn, weight)
  v.aim(x, y, z, sin(azimuth) * flat, sin(elevation) * reach, cos(azimuth) * flat)
  const dx = (v.w - box.width) / 2 - box.left,
    dy = (v.h - box.height) / 2 - box.top
  camera.setViewOffset(
    v.w,
    v.h,
    dx * (1 - weight),
    mix(dy, v.h * (0.005 + 0.078 * portrait) * (1 - turn), weight),
    v.w,
    v.h,
  )
}
