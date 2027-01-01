import * as T from 'three'
import { pivot } from '../tide/breakerRig.js'
import { Yard, enamel, pair, random, smoothstep, clamp, lerp, tau } from './harborLight.js'
import { brass, cream, steel, wood, wine, soot, sun, ember, depot, crane, pennant } from './harborWorks.js'

const { min, max, sin, cos, PI } = Math

function clockhouse(b, x, z) {
  // Open bell cage, double-pitched canopy and an illuminated tide clock.
  for (const s of pair) {
    b.box(wood, x + s * 2, 2.31, z, 0.38, 4.52, 1.05)
    b.box(brass, x + s * 2, 0.46, z, 0.54, 0.59, 1.21)
    b.bar(brass, x + s * 2, 2.81, z, x + s * 1.12, 3.96, z, 0.19)
    b.box(soot, x + s * 1.24, 5.17, z, 3.47, 0.26, 3.67, -0.62 * s)
    b.box(wine, x + s * 1.24, 5.02, z + 1.81, 3.38, 0.33, 0.18, -0.62 * s)
    b.box(sun, x + s * 1.24, 5.05, z + 1.92, 3.38, 0.049, 0.038, -0.62 * s)
  }
  b.box(wood, x, 4.01, z, 4.98, 0.55, 2.04)
  b.box(soot, x, 4.71, z, 2.61, 1.13, 2.1)
  b.disk(soot, x, 4.79, z + 1.92, 1.13, 0.36, 24)
  b.disk(brass, x, 4.79, z + 2.07, 1, 0.19, 24)
  b.disk(sun, x, 4.79, z + 2.16, 0.88, 0.11, 24)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    b.box(wood, x - sin(a) * 0.73, 4.79 + cos(a) * 0.73, z + 2.24, 0.063, 0.18, 0.048, a)
  }
  b.bar(soot, x, 4.79, z + 2.26, x + 0.32, 5.09, z + 2.26, 0.12)
  b.disk(wine, x, 4.79, z + 2.31, 0.124, 0.11, 8)
  pennant(b, x, 8.22, z, 1.22)
}

function tideClock(root, material, lite) {
  const arm = new Yard(lite)
  arm.box(soot, 0, 0.31, 0, 0.093, 0.86, 0.064)
  arm.shard(wine, 0, 0.65, 0, 0.106, 0.129, 0.046)
  const hand = arm.fit(root, material)
  hand.position.set(0, 4.79, -11.807)

  const b = new Yard(lite)
  b.post(brass, 0, -0.78, 0, 0.59, 1.03, 0.38, 12)
  b.post(cream, 0, -1.28, 0, 0.88, 0.2, 0.61, 12)
  b.post(soot, 0, -1.4, 0, 0.79, 0.08, 0.79, 12)
  b.shard(ember, 0, -1.5, 0, 0.22, 0.23, 0.22)
  b.post(brass, 0, -0.11, 0, 0.12, 0.5)
  const bell = b.fit(root, material)
  bell.position.set(0, 3.79, -14.1)
  return { hand, bell }
}

function lamp(b, x, z) {
  b.post(soot, x, 0.52, z, 0.29, 0.78, 0.23)
  b.post(steel, x, 1.83, z, 0.122, 2.43, 0.076)
  b.post(brass, x, 3.05, z, 0.19, 0.23, 0.32)
  b.post(sun, x, 3.52, z, 0.25, 0.73, 0.38, 6)
  for (const s of pair) b.bar(wood, x + 0.23 * s, 3.09, z + 0.15, x + 0.33 * s, 3.95, z + 0.18, 0.056)
  b.post(soot, x, 4.05, z, 0.54, 0.36, 0.13, 6)
  b.shard(brass, x, 4.29, z, 0.145, 0.29, 0.145)
}

function deck(parent, material, half, exits, lite) {
  const b = new Yard(lite),
    facade = new Yard(lite),
    rnd = random(4038)
  const w = half * 2
  b.box(soot, 0, -0.45, -9.61, w, 0.81, 13.93)
  // Longitudinal planking has staggered joints and individual tone.
  const shades = [0x785455, 0x92625b, 0x92564a, 0x80534a, 0x815554]
  for (let j = 0; j < 28; j++) {
    const z = -2.85 - j * 0.5
    for (let a = -half; a < half;) {
      const dx = min(half - a, 3.8 + rnd() * 6.54)
      b.box(shades[Math.floor(rnd() * 5)], a + dx * 0.5, 0.043, z, max(0.01, dx - 0.022), 0.21, 0.476)
      a += dx
    }
  }
  for (const z of [-2.75, -4.07, -12.7, -16.22]) {
    b.box(soot, 0, 0.14, z, w, 0.039, 0.22)
    b.box(z === -2.75 ? ember : brass, 0, 0.165, z, w, 0.019, 0.077)
  }
  for (let j = -half + 0.65; j < half; j += 1.25) {
    b.box(cream, j, 0.165, -3.93, 0.55, 0.014, 0.13)
    b.box(brass, j, 0.16, -12.31, 0.51, 0.015, 0.43, 0, 0.46)
  }
  for (const x of exits) {
    for (const s of pair) {
      b.box(0xe8a869, x + s * 0.88, 0.165, -7.91, 0.071, 0.023, 7.41)
      for (let j = 0; j < 3; j++)
        b.box(sun, x + s * 0.22, 0.174, -4.5 - j * 0.74, 0.56, 0.02, 0.117, 0, 0.58 * s)
    }
  }
  for (const s of pair) {
    const x = s * (half - 0.34)
    b.box(wood, x, -0.17, -9.6, 0.81, 0.68, 14.12)
    b.box(steel, x, 0.27, -9.6, 0.73, 0.19, 14.12)
    b.box(brass, x, 0.813, -9.6, 0.092, 0.08, 13.85)
    for (let j = 0; j < 6; j++) {
      const z = -3.05 - j * 2.59
      b.post(soot, x, -0.46, z, 0.41, 2.91, 0.26, 8)
      b.post(brass, x, 0.88, z, 0.29, 0.16)
      b.post(ember, x, 1.06, z, 0.23, 0.15)
    }
    const u = s * (half - 1.42)
    lamp(b, u, -4.91)
    pennant(b, u, 5.06, -11.81, 1.38)
    b.post(wood, u, 1.43, -11.81, 0.12, 2.71)
    for (let j = 0; j < 4; j++) {
      const z = -6.56 - j * 1.33
      b.post(j % 2 ? wine : steel, u, 0.74, z, 0.53, 1.18, 0.53, 10)
      for (const h of [0.32, 1.13]) b.post(brass, u, h, z, 0.56, 0.09)
    }
    const home = half * 0.36
    depot(facade, s * (home + 1.36), 0.17, -14.63, home * 1.29, 2.81, 3.51)
    for (let i = 0; i < 9; i++) {
      const a = i / 9,
        end = (i + 1) / 9
      const u = s * (2 + a * (half - 3.51)),
        v = s * (2 + end * (half - 3.51))
      const h = 4.5 - 0.72 * sin(a * PI)
      facade.bar(soot, u, h, -12.46, v, 4.5 - 0.72 * sin(end * PI), -12.46, 0.051)
      facade.shard(i % 2 ? sun : ember, u, h - 0.13, -12.46, 0.096, 0.18, 0.096)
    }
    b.box(steel, s * (half - 0.54), -0.33, -17.74, 5.16, 0.82, 4.72)
    for (const d of pair) b.post(soot, s * (half - 0.54) + d * 1.76, -1.09, -18.21, 0.44, 2.31)
    crane(facade, s * (half - 0.54), 0.12, -17.74, -s, 0.94, 0x95403a)
  }
  clockhouse(facade, 0, -14.1)
  b.fit(parent, material)
  return facade.fit(parent, material)
}

const coats = [0xdb251e, 0xe4a238, 0x6078b6, 0x692d59, 0x224d61, 0xf5cbaa, 0xc7542c, 0x7a4976]
const dye = 0x0000ff
function passenger(root, uniforms, lite) {
  const b = new Yard(lite)
  // Heads and scarves are deliberately oversized at the rescue camera's
  // 20–40 pixels per person. Codes select the limb pivot in the shader.
  for (const s of pair) {
    b.id = s
    b.box(soot, 0.112 * s, 0.22, 0, 0.16, 0.36, 0.174)
    if (!lite) b.box(wood, 0.112 * s, 0.086, 0.048, 0.178, 0.149, 0.29)
  }
  b.id = 0
  b.post(dye, 0, 0.59, 0, 0.305, 0.56, 0.205, 6)
  b.post(cream, 0, 0.814, 0, 0.264, 0.102, 0.224, 6)
  b.shard(0xffc796, 0, 1.06, 0.017, 0.291, 0.302, 0.289)
  b.post(dye, 0, 1.258, -0.026, 0.328, 0.237, 0.159, 7)
  if (!lite) {
    b.post(soot, 0, 1.174, 0.03, 0.326, 0.062, 0.31, 7)
    b.box(wood, 0, 0.74, -0.23, 0.37, 0.39, 0.23)
    b.shard(cream, 0, 1.417, -0.024, 0.083, 0.086, 0.081)
    for (const s of pair) b.box(soot, s * 0.096, 1.069, 0.251, 0.043, 0.072, 0.028)
  }
  b.id = 2
  b.bar(dye, -0.18, 0.773, 0, -0.37, 0.52, 0, 0.155)
  b.id = 3
  b.bar(dye, 0.17, 0.79, 0, 0.41, 0.87, 0.24, 0.155)
  b.box(soot, 0.44, 0.81, 0.31, 0.06, 0.25, 0.06)
  b.box(brass, 0.44, 0.756, 0.31, 0.207, 0.058, 0.215)
  b.box(sun, 0.44, 0.62, 0.31, 0.175, 0.24, 0.179)
  if (!lite) b.box(wood, 0.44, 0.495, 0.31, 0.21, 0.053, 0.21)
  const g = b.geometry()
  g.setAttribute('part', new T.Int8BufferAttribute(b.joints, 1))
  g.setAttribute(
    'walk',
    new T.InstancedBufferAttribute(new Float32Array(60 * 4), 4).setUsage(T.DynamicDrawUsage),
  )
  const m = new T.InstancedMesh(g, enamel(uniforms, true), 60)
  m.setColorAt(0, new T.Color())
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.frustumCulled = false
  root.add(m)
  return m
}

const matrix = new T.Matrix4(),
  color = new T.Color()
export class Quay {
  constructor(parent, material, uniforms, cars, lite) {
    this.root = pivot(parent)
    const n = cars.length
    this.half = max(12.45, n * 2.325 + 2.33)
    this.exits = cars
      .slice(n > 1 ? 1 : 0)
      .map((c) => c.root.position.x)
      .reverse()
    this.facade = deck(this.root, material, this.half, this.exits, lite)
    this.clock = tideClock(this.facade, material, lite)
    this.people = passenger(this.root, uniforms, lite)
  }
  sync(g, t, bulbs, shade, still, eye) {
    const { people, root, half, exits } = this
    const walk = people.geometry.attributes.walk
    const { progress, leaving } = g
    // Cut away the waiting rooms for a low reverse inspection of the ramps.
    const visible = (this.facade.visible = eye.z > -11 || eye.y > -0.78 * eye.z)
    if (!leaving) this.moor = g.meters
    const dx = (root.position.x = leaving
      ? (this.moor ?? g.meters) - g.meters
      : 9.5 * clamp(1 - g.age / 1.9, 0, 1) ** 2)
    for (const s of pair) {
      const x = dx + s * (half - 1.42)
      bulbs.add(x, 3.55, -4.6, 4.3, 0.91)
      shade.add(x, 0.199, -4.89, 4.3, 4.3, 0.96, 0.32, 0.041)
      if (visible) bulbs.add(dx + s * (0.36 * half + 1.36), 1.89, -12.61, 6.58, 0.33)
      if (visible) bulbs.add(dx + s * (half - 0.54 - 0.94 * 6.56), 3.8, -17.48, 3.74, 0.83)
    }
    // One revolution for sixty people. Ring at each group of twenty
    // and when the whistle calls for the final group.
    const { hand, bell } = this.clock
    hand.rotation.z = (-tau * progress) / 60
    const swing = leaving ? g.departAge * 2.6 : g.delay > 0 ? (0.95 - g.delay) * 2 : progress % 20
    const struck = progress >= 20 && !still && (progress !== 40 || leaving || g.alarm)
    const ring = struck ? Math.exp(-swing * 0.83) * sin(4.11 * swing) : 0
    bell.rotation.z = 0.77 * ring
    if (visible) bulbs.add(dx, 4.78, -11.7, 6.74, 0.58 + 0.69 * Math.abs(ring))
    people.count = 0
    const cols = Math.ceil(11 / exits.length) * exits.length
    const stride = min(1.71, ((half - 2.44) * 2) / (cols - 1))
    const reach = 6.85 * (leaving ? 1 - smoothstep(g.departAge, 0, 0.71) : smoothstep(g.age, 0.81, 2.5))
    // Keep the last group on the pier until the whistle. The initial
    // reaction takes place during the short delay before boarding resumes.
    const recalled = progress > 40 ? 1 : g.alarm ? smoothstep(0.95 - g.delay, 0.06, 0.95) : 0
    for (let i = Math.floor(progress); i < 60; i++) {
      const doorway = i % exits.length
      const id = Math.floor(i / exits.length)
      const n = cols / exits.length
      const j1 = id % n
      const side = j1 % 2 ? 1 : -1
      const row = Math.floor(i / cols)
      const column = doorway * n + Math.floor((n - 1) / 2) + side * Math.floor((j1 + 1) / 2)
      const start = (column - (cols - 1) * 0.5) * stride + 0.113 * sin(i)
      const fromZ = -6.86 - row * 1.14 + 0.22 * cos(i * 1.85)
      const distance = i + 1 - progress
      const run = i < 40 ? reach : reach * recalled
      const p = clamp((run - distance) / 6.85, 0, 1)
      const z = lerp(fromZ, -1.48, p)
      const lane = exits[doorway]
      const x = lerp(start, lane, smoothstep(z, fromZ, -3.88))
      const step = p > 0 && !still ? 1 : 0
      const angle =
        clamp((lane - x) * 0.51, -1.2, 1.2) * step + 0.064 * sin(t + i) + (leaving ? PI * step : 0)
      const phase = t * 14 + i * 4.2
      const scale = (0.84 + 0.16 * sin(i + 0.7) ** 2) * smoothstep(-z, 1.53, 2.04)
      const height = 0.157 + 0.85 * clamp((z + 3.8) / 2.37, 0, 1)
      const bob = 0.012 * sin(t * 3.4 + i) + 0.078 * step * Math.abs(cos(phase))
      const j = people.count++
      matrix.makeRotationY(angle).scale(temp.setScalar(scale)).setPosition(x, height, z)
      people.setMatrixAt(j, matrix)
      people.setColorAt(j, color.set(coats[(i * 3) % coats.length]).convertLinearToSRGB())
      const wave =
        leaving && !still ? smoothstep(g.departAge, 0.46, 0.97) * (-1.85 + 0.37 * sin(8.51 * t + i)) : 0
      walk.setXYZW(
        j,
        step * 0.84 * sin(phase),
        bob,
        wave,
        0.13 * sin(t * 3.27 + i) + step * 0.33 * sin(phase),
      )
      if (z < -3.89) shade.add(x + dx, 0.205, z, 1.36, 1.01, 0.043, 0.018, 0.04)
      const hand = x + dx + scale * (0.44 * cos(angle) + 0.31 * sin(angle))
      bulbs.add(
        hand,
        height + (0.64 + bob) * scale,
        z + scale * (0.32 * cos(angle) - 0.44 * sin(angle)),
        scale * 1.73,
        1.04,
      )
    }
    walk.needsUpdate = people.instanceMatrix.needsUpdate = true
    if (people.instanceColor) people.instanceColor.needsUpdate = true
  }
}
const temp = new T.Vector3()

// Light the windows in boarding order after the last gangway folds away.
// Every evacuee keeps a lantern, even when a short train needs two tiers.
export function cabinLights(root, material, lite) {
  const b = new Yard(lite)
  b.post(sun, 0, 0, 0, 0.082, 0.183, 0.082, 6)
  b.box(brass, 0, 0.118, 0, 0.188, 0.042, 0.233)
  b.box(wine, 0, -0.111, 0, 0.163, 0.041, 0.161)
  if (!lite) b.box(ember, 0, -0.186, 0, 0.032, 0.115, 0.034)
  const lamps = new T.InstancedMesh(b.geometry(), material, 60)
  lamps.instanceMatrix.setUsage(T.DynamicDrawUsage)
  lamps.frustumCulled = false
  root.add(lamps)
  return (cars, g, t, still, bulbs) => {
    const count = Math.min(60, g.boarded)
    const active = count && (g.leg >= 4 || (g.leg === 3 && g.leaving))
    lamps.visible = !!active
    lamps.count = 0
    if (!active) return
    const rows = cars.length * 2
    const columns = min(11, Math.ceil(count / rows))
    const gap = min(0.54, 3.48 / columns)
    for (let i = 0; i < count; i++) {
      const car = Math.floor(i / 2) % cars.length
      const side = i % 2 ? -1 : 1
      const slot = Math.floor(i / rows)
      const pos = (slot % columns) - (columns - 1) * 0.5
      const x = cars[car].root.position.x + pos * gap - (car ? 0 : 0.23)
      const h = (car ? 1.16 : 1.35) + Math.floor(slot / columns) * 0.39 + 0.071 * (pos * gap) ** 2
      const z = side * (car ? 1.57 : 1.66)
      const k = g.leg === 3 && !still ? smoothstep(g.departAge - (0.57 * i) / count, 0.53, 1.27) : 1
      if (!k) continue
      const size = (0.79 + 0.081 * sin(t * 2.3 + i * 1.311)) * k
      matrix.makeScale(size, size, size).setPosition(x, h, z)
      lamps.setMatrixAt(lamps.count++, matrix)
      bulbs.add(x, h, z + side * 0.076, size * 1.26, 0.72)
    }
    lamps.instanceMatrix.needsUpdate = true
  }
}
