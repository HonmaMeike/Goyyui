import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three'
import { fusionFx, fusionLife } from './fusionFx.js'
import { ResonanceSound } from './resonanceSound.js'

const tau = Math.PI * 2
const life = { ...fusionLife, infArc: 0.38, infFrost: 0.73, infMeteor: 0.68, infAegis: 0.96, infBoost: 0.87 }
const overlay = new Set(['infPick', 'infClear', 'infRetreat'])
const palette = new Map()
function color(hex) {
  if (!palette.has(hex)) palette.set(hex, new Color(hex))
  return palette.get(hex)
}
const ice = color(0x55eaff),
  pearl = color(0xffffef),
  blue = color(0x3676ff)
const fire = color(0xff4819),
  gold = color(0xffb321),
  sun = color(0xfff8a1)
const mint = color(0x32ffbc),
  violet = color(0x926aff)

// A single pre-indexed stream for camera-facing ribbons, facets and sparks.
// Only the used prefix is uploaded. Nothing is added to View.fx or particles.
const capacity = 1200
class Ribbons {
  pos = new BufferAttribute(new Float32Array(capacity * 12), 3).setUsage(DynamicDrawUsage)
  rgba = new BufferAttribute(new Float32Array(capacity * 16), 4).setUsage(DynamicDrawUsage)
  normal = new Vector3()
  right = new Vector3()
  up = new Vector3()
  count = 0
  constructor(parent) {
    const index = []
    for (let i = 0; i < capacity * 4; i += 4) index.push(i, i + 1, i + 2, i + 2, i + 3, i)
    const g = new BufferGeometry()
    g.setIndex(index)
    g.setAttribute('position', this.pos)
    g.setAttribute('color', this.rgba)
    const m = new MeshBasicMaterial({
      transparent: true,
      vertexColors: true,
      depthWrite: false,
      side: DoubleSide,
      fog: false,
    })
    m.forceSinglePass = true
    this.mesh = new Mesh(g, m)
    this.mesh.frustumCulled = this.mesh.visible = false
    this.mesh.renderOrder = 4
    parent.add(this.mesh)
  }
  begin(camera, lite) {
    this.count = 0
    this.limit = lite ? 420 : capacity
    this.normal.set(0, 0, 1).applyQuaternion(camera.quaternion)
    this.right.set(1, 0, 0).applyQuaternion(camera.quaternion)
    this.up.set(0, 1, 0).applyQuaternion(camera.quaternion)
  }
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, c, alpha, tip = c, fade = alpha) {
    if (this.count >= this.limit) return
    const i = 4 * this.count++
    this.pos.setXYZ(i, ax, ay, az)
    this.pos.setXYZ(i + 1, bx, by, bz)
    this.pos.setXYZ(i + 2, cx, cy, cz)
    this.pos.setXYZ(i + 3, dx, dy, dz)
    this.rgba.setXYZW(i, c.r, c.g, c.b, alpha)
    this.rgba.setXYZW(i + 1, c.r, c.g, c.b, alpha)
    this.rgba.setXYZW(i + 2, tip.r, tip.g, tip.b, fade)
    this.rgba.setXYZW(i + 3, tip.r, tip.g, tip.b, fade)
  }
  line(x, y, z, a, b, c, width, tint, alpha, taper = 1) {
    const dx = a - x,
      dy = b - y,
      dz = c - z,
      n = this.normal
    const u = dy * n.z - dz * n.y,
      v = dz * n.x - dx * n.z,
      w = dx * n.y - dy * n.x
    const size = (width * 0.5) / Math.max(0.001, Math.hypot(u, v, w))
    const l = size * taper
    this.quad(
      x - u * size,
      y - v * size,
      z - w * size,
      x + u * size,
      y + v * size,
      z + w * size,
      a + u * l,
      b + v * l,
      c + w * l,
      a - u * l,
      b - v * l,
      c - w * l,
      tint,
      alpha,
    )
  }
  ring(x, y, z, r, width, tint, alpha, segments, gap = 0, start = 0) {
    for (let i = 0; i < segments; i++) {
      const a = start + (tau * i) / segments,
        b = a + (tau * (1 - gap)) / segments
      const u = Math.cos(a),
        v = Math.sin(a),
        s = Math.cos(b),
        t = Math.sin(b)
      const inner = r - width
      this.quad(
        x + u * r,
        y,
        z + v * r,
        x + s * r,
        y,
        z + t * r,
        x + s * inner,
        y,
        z + t * inner,
        x + u * inner,
        y,
        z + v * inner,
        tint,
        alpha,
        pearl,
        alpha * 0.64,
      )
    }
  }
  // Fade out from the impact centre without allocating a sprite texture.
  halo(x, y, z, w, h, tint, alpha) {
    const R = this.right,
      U = this.up
    let a = x + R.x * w,
      b = y + R.y * w,
      c = z + R.z * w
    for (let i = 1; i <= 10; i++) {
      const u = w * Math.cos((tau * i) / 10),
        v = h * Math.sin((tau * i) / 10)
      const d = x + R.x * u + U.x * v,
        e = y + R.y * u + U.y * v,
        f = z + R.z * u + U.z * v
      this.quad(x, y, z, x, y, z, a, b, c, d, e, f, tint, alpha, tint, 0)
      a = d
      b = e
      c = f
    }
  }
  crystal(x, y, z, h, width, tint, alpha) {
    const u = width * this.right.x,
      v = width * this.right.z
    const top = y + h,
      mid = y + h * 0.41
    this.quad(x, y, z, x - u, mid, z - v, x, top, z, x, mid, z, tint, alpha, pearl)
    this.quad(x, y, z, x + u, mid, z + v, x, top, z, x, mid, z, tint, alpha * 0.45, tint, alpha)
  }
  finish() {
    this.mesh.visible = this.count > 0
    this.mesh.geometry.setDrawRange(0, 6 * this.count)
    if (!this.count) return
    for (const attr of [this.pos, this.rgba]) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, 4 * this.count * attr.itemSize)
      attr.needsUpdate = true
    }
  }
  destroy() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
}

function arc(q, e, t, lite, still) {
  const points = e.points,
    steps = still ? 1 : lite ? 4 : 7
  for (let k = 1; k < points.length; k++) {
    const age = still ? t : t - (0.4 * (k - 1)) / (points.length - 1)
    if (age < 0) break
    const a = points[k - 1],
      b = points[k]
    const alpha = Math.min(1, (1 - t) * 2.5)
    const width = (0.108 + 0.026 * e.tier) * (1 - age * 0.65)
    let x = a.x,
      y = a.y,
      z = a.z
    for (let i = 1; i <= steps; i++) {
      const f = i / steps,
        j = i === steps ? 0 : 0.32
      const phase = 41 * k + 13 * i + 4 * Math.floor(age * 6)
      const u = a.x + (b.x - a.x) * f + j * Math.sin(phase)
      const v = a.y + (b.y - a.y) * f + j * Math.cos(phase * 5)
      const w = a.z + (b.z - a.z) * f + j * Math.sin(phase * 2)
      q.line(x, y, z, u, v, w, width * 3.2, violet, alpha * 0.42)
      q.line(x, y, z, u, v, w, width, pearl, alpha)
      if (!lite && i === 3) {
        const side = k % 2 ? 1 : -1
        q.line(u, v, w, x, v + 0.47, w + 0.31 * side, width * 0.73, ice, alpha)
        q.line(x, v + 0.47, w + 0.31 * side, x - 0.5, v + 0.81, w + 0.73 * side, width * 0.57, ice, alpha, 0)
      }
      x = u
      y = v
      z = w
    }
    if (!lite) {
      q.halo(b.x, b.y, b.z, 1.18, 1.18, violet, alpha * 0.79)
      q.halo(b.x, b.y, b.z, 1.61, 0.17, ice, alpha)
    }
    q.crystal(b.x, b.y - 0.44, b.z, 1.02, 0.29, ice, alpha)
  }
}

function eruption(q, e, t, lite, still, sparks) {
  const hot = e.key === 'infMeteor'
  const { x, y, z, radius, tier } = e
  if (hot && !still && t < 0.48) {
    const h = Math.max(0, 1 - t / 0.21) ** 2 * 10
    const a = 1 - Math.max(0, t - 0.21) / 0.27
    q.line(x - h * 0.47, y + h, z, x - 5.64, y + 12, z, 1.1 + tier * 0.22, fire, a * 0.64, 0)
    q.line(x - h * 0.47, y + h, z, x - 4.7, y + 10, z, 0.65, sun, a, 0)
    q.crystal(x - h * 0.47, y + h - 0.3, z, 1.6, 0.68, gold, a)
  }
  const p = still ? 0.58 : hot ? Math.max(0, (t - 0.18) / 0.82) : t
  const r = radius * (1 - 0.91 * (1 - p) ** 3)
  const alpha = Math.min(1, (1 - t) * 2.2)
  q.ring(x, y, z, r, Math.min(r, 0.34), hot ? fire : ice, alpha, lite ? 18 : 36)
  if (!lite) q.ring(x, y + 0.08, z, r * 0.84, 0.14, hot ? sun : blue, alpha, 18, 0.27, p)
  if (hot && !p) return
  if (!lite) {
    const a = alpha * (1 - p)
    q.halo(x, y + 0.48, z, r * 0.88, hot ? 2.75 : 1.31, hot ? fire : ice, a * 0.81)
    q.halo(x, y + 0.41, z, r * 1.24, 0.26, hot ? sun : pearl, a)
  }
  const n = lite ? 6 : 9 + tier * 3
  const peak = Math.sin(Math.PI * p) ** 0.5
  for (let i = 0; i < n; i++) {
    const a = (tau * i) / n
    const u = Math.cos(a),
      v = Math.sin(a)
    const h = peak * (0.82 + tier * 0.18 + 0.54 * Math.sin(i * 8))
    const d = hot ? r * (0.47 + 0.21 * Math.sin(i * 17)) : r * 0.91
    const b = x + d * u,
      c = z + d * v
    if (hot) {
      q.line(b, y, c, b + h * u, y + h * 1.64, c + h * v, 0.45, i % 2 ? gold : fire, alpha, 0)
    } else {
      q.crystal(b, y, c, h, 0.26 * peak, i % 2 ? ice : blue, alpha)
    }
    if (sparks) q.crystal(b + u * p, y + h * 1.68, c + v * p, 0.39, 0.1, hot ? sun : pearl, alpha)
  }
}

function convoy(q, e, t, lite, still, sparks, cars) {
  const shield = e.key === 'infAegis'
  const count = cars.length
  for (let i = 0; i < count; i++) {
    const p = still ? 0.46 : (t - (0.37 * i) / count) / 0.68
    if (p < 0 || p > 1) continue
    const { x, z } = cars[i].root.position
    const alpha = still ? 0.65 * (1 - t) : Math.min(1, (1 - p) * 2.5)
    const r = 2.13 + (shield ? 0.09 : 0.68) * p
    const height = shield ? 3.18 * (1 - (1 - p) ** 6) : 0.38 + 3.05 * p
    q.ring(
      x,
      height,
      z,
      r,
      0.17,
      shield ? gold : mint,
      alpha,
      shield ? 6 : 12,
      shield ? 0.04 : 0.24,
      shield ? 0 : p,
    )
    if (still) continue
    if (!lite) q.halo(x, height, z, r * 1.31, shield ? 0.43 : 1.54, shield ? gold : mint, alpha * 0.64)
    const n = shield ? 6 : lite ? 4 : 8
    for (let j = 0; j < n; j++) {
      const a = (tau * j) / n + (shield ? 0 : p)
      const u = Math.cos(a),
        v = Math.sin(a)
      const b = x + u * r,
        c = z + v * r
      if (shield) {
        const d = x + Math.cos(a + tau / n) * r,
          f = z + Math.sin(a + tau / n) * r
        q.quad(b, 0.26, c, d, 0.26, f, d, height, f, b, height, c, gold, alpha * 0.035, sun, alpha * 0.26)
        q.line(b, height, c, b, 0.26, c, 0.12, sun, alpha, 0.13)
        if (sparks) q.crystal((b + d) / 2, height - 0.54, (c + f) / 2, 0.89, 0.21, gold, alpha)
      } else {
        q.line(
          b,
          height - 0.42,
          c,
          b - 0.56 * u,
          height + 1.23,
          c - 0.56 * v,
          0.22,
          j % 2 ? mint : ice,
          alpha,
          0,
        )
        if (sparks) q.crystal(b, height + 0.51, c, 0.55, 0.14, pearl, alpha)
      }
    }
  }
}

export class Resonance {
  active = []
  sound = new ResonanceSound()
  constructor(world) {
    this.world = world
    this.batch = new Ribbons(world.rail)
  }
  event(key, data = {}, b) {
    if (!this.world || b.infinitePhase === 'pause') return
    const menu = overlay.has(key)
    if (!menu && b.infinitePhase && b.infinitePhase !== 'battle') return
    if (key === 'infWave') {
      this.active.length = 0
      this.batch.mesh.visible = false
    }
    this.sound.play(key, data, menu || key === 'infTen' || key === 'eclipseDeath')
    if (!Object.hasOwn(life, key)) return
    if (key === 'infArc' && data.points.length < 2) return
    const current = this.active.find((e) => e.key === key)
    if (current?.age < 0.13) return
    const e = { ...data, key, age: 0 }
    if (key === 'infArc') e.points = data.points.slice(0, 16).map(({ x, y, z }) => ({ x, y, z }))
    if (current) this.active.splice(this.active.indexOf(current), 1)
    this.active.push(e)
  }
  sync(b, dt) {
    if (!this.world) return
    if (!dt || (b.infinitePhase && b.infinitePhase !== 'battle')) {
      const menu = b.infinitePhase && b.infinitePhase !== 'battle' && b.infinitePhase !== 'pause'
      if (menu) this.batch.mesh.visible = false
      return this.sound.stop(!menu)
    }
    if (!this.active.length) return
    const { view, still, cars } = this.world
    const lite = still || view.eco || view.powerSave || view.quality < 0.8 || b.enemies?.length > 120
    const sparks = !lite && view.preferences?.sparks !== false
    const q = this.batch
    q.begin(view.camera, lite)
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i]
      e.age += dt
      const t = e.age / life[e.key]
      if (t >= 1) this.active.splice(i, 1)
      else if (fusionFx[e.key]) fusionFx[e.key](q, e, t, lite, still, sparks, cars)
      else if (e.key === 'infArc') arc(q, e, t, lite, still)
      else if (e.key === 'infAegis' || e.key === 'infBoost') convoy(q, e, t, lite, still, sparks, cars)
      else eruption(q, e, t, lite, still, sparks)
    }
    q.finish()
  }
  destroy() {
    if (!this.world) return
    this.sound.stop(true)
    this.active.length = 0
    this.batch.destroy()
    this.world = null
  }
}
