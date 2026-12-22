import * as T from 'three'
import { flight, blast } from './ballistics.js'
import { weapons } from './fleetCatalog.js'

const V = () => new T.Vector3()
const zAxis = new T.Vector3(0, 0, 1),
  yAxis = new T.Vector3(0, 1, 0)
const center = V(),
  direction = V(),
  unit = V(),
  right = V(),
  up = V(),
  tip = V(),
  tail = V(),
  temp = V(),
  prev = V(),
  edge = V()
const color = new T.Color(),
  q = new T.Quaternion(),
  matrix = new T.Matrix4(),
  size = V()
const full = Math.PI * 2
const sat = (x) => Math.min(1, Math.max(0, x))
const noise = (x) => {
  const a = Math.sin(x * 127.1 + 311.7) * 43758.5453
  return a - Math.floor(a)
}

// Fixed batches for the entire train. Shapes face their direction of
// travel in world space. Only the feathered light around them faces the camera.
function batch(scene, geometry, capacity, props = {}) {
  const mesh = new T.InstancedMesh(geometry, new T.MeshBasicMaterial({ fog: false, ...props }), capacity)
  mesh.count = 0
  mesh.frustumCulled = false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.setColorAt(0, color.setHex(0xffffff))
  mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  scene.add(mesh)
  return mesh
}
function halo() {
  const n = 48,
    data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) {
    const r = Math.hypot(((i % n) + 0.5) / n - 0.5, (Math.floor(i / n) + 0.5) / n - 0.5) * 2
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = 255
    data[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 2
  }
  const map = new T.DataTexture(data, n, n)
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}
function put(mesh, pos, rotation, x, y, z, tint) {
  if (x < 0.004 || z < 0.001 || mesh.count >= mesh.instanceMatrix.count) return
  matrix.compose(pos, rotation, size.set(x, y, z))
  mesh.setMatrixAt(mesh.count, matrix)
  mesh.setColorAt(mesh.count++, color.setHex(tint))
}
function axis(v) {
  return q.setFromUnitVectors(zAxis, v)
}
function basis(start, end) {
  unit.subVectors(end, start).normalize()
  right.crossVectors(unit, Math.abs(unit.y) > 0.98 ? zAxis : yAxis).normalize()
  up.crossVectors(right, unit).normalize()
}
function radius(s, i) {
  return (i + s.seed) * 2.399963
}
function arcPoint(out, s, u, hump, drift = 0) {
  out.lerpVectors(s.a, s.b, u).addScaledVector(right, 4 * u * (1 - u) * drift)
  out.y += 4 * u * (1 - u) * hump
  return out
}
export class WeaponFx {
  shots = []
  serial = 0
  fired = {}
  constructor(scene, reduced = false) {
    this.reduced = reduced
    this.shard = batch(scene, new T.OctahedronGeometry(1), 512)
    this.bolt = batch(scene, new T.BoxGeometry(), 384)
    this.body = batch(scene, new T.IcosahedronGeometry(1), 256)
    this.hoop = batch(scene, new T.RingGeometry(0.885, 1, 32), 128, { side: T.DoubleSide })
    this.light = batch(scene, new T.PlaneGeometry(), 384, {
      map: halo(),
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
    this.batches = [this.shard, this.body, this.hoop, this.light, this.bolt]
  }
  destroy() {
    this.light.material.map.dispose()
  }
  clear() {
    this.shots.length = 0
    for (const m of this.batches) m.count = 0
  }
  fire(gun, start, enemies, paint, mod = 0, bonus = 0) {
    const duration = flight[gun],
      hue = paint ?? weapons[gun].paint
    const extra =
      gun === 'rocket'
        ? 0.55
        : gun === 'frost'
          ? 0.46
          : gun === 'laser'
            ? 0.39
            : gun === 'cannon'
              ? 0.13
              : 0.29
    this.fired[gun] = (this.fired[gun] || 0) + 1
    if (this.shots.length >= 52) this.shots.shift()
    const targets = enemies.map((e) => ({ e, to: V().copy(e) }))
    this.shots.push({
      gun,
      mod,
      bonus,
      hue,
      a: start.clone(),
      b: targets[0].to,
      targets,
      age: 0,
      duration,
      extra,
      seed: ++this.serial,
    })
  }
  advance(dt) {
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i]
      s.age += dt
      if (s.age > s.duration + s.extra) {
        this.shots.splice(i, 1)
        continue
      }
      if (s.age <= s.duration + dt || s.gun === 'laser' || s.gun === 'arc') {
        for (const hit of s.targets) hit.to.copy(hit.e)
      }
    }
  }
  info() {
    return {
      fired: { ...this.fired },
      active: this.shots.map((s) => s.gun),
      instances: this.batches.map((m) => m.count),
    }
  }
  draw(camera) {
    this.eye = camera.quaternion
    this.busy = this.reduced || this.shots.length > 16
    for (const m of this.batches) m.count = 0
    for (const s of this.shots) {
      const t = s.age / s.duration
      const fade = sat((s.age - s.duration) / s.extra)
      basis(s.a, s.b)
      if (s.age < 0.1) this.glow(s.a, s.hue, (1 - 10 * s.age) * (this.busy ? 1.4 : 2.55))
      switch (s.gun) {
        case 'rocket':
          this.rocket(s, t, fade)
          break
        case 'arc':
          this.lightning(s, fade)
          break
        case 'rail':
          this.rail(s, t, fade)
          break
        case 'flak':
          this.flak(s, t, fade)
          break
        case 'laser':
          this.laser(s, fade)
          break
        case 'ember':
          this.plume(s, t, fade, true)
          break
        case 'frost':
          this.plume(s, t, fade, false)
          break
        default:
          this.bullets(s, t, fade)
      }
    }
    for (const m of this.batches) {
      m.visible = !!m.count
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor.needsUpdate = true
      }
    }
  }
  glow(p, c, r) {
    put(this.light, p, this.eye, r, r, 1, c)
  }
  orb(p, c, r) {
    put(this.body, p, q.identity(), r, r, r, c)
  }
  ring(p, normal, c, r) {
    put(this.hoop, p, axis(normal), r, r, 1, c)
  }
  dash(a, b, c, r) {
    direction.subVectors(b, a)
    const len = direction.length()
    if (len < 0.001) return
    center.lerpVectors(a, b, 0.5)
    put(this.shard, center, axis(direction.divideScalar(len)), r, r, len * 0.52, c)
  }
  sparks(s, p, f, c, count, radius) {
    const k = 1 - f
    const many = this.busy ? Math.ceil(count / 2) : count
    for (let i = 0; i < many; i++) {
      const a = (i * full) / many + s.seed,
        y = noise(i + s.seed)
      edge.set(Math.sin(a), y * 1.5 - 0.36, Math.cos(a)).normalize()
      const reach = (0.2 + Math.sqrt(f) * radius) * (0.5 + y * 0.65)
      tip.copy(p).addScaledVector(edge, reach)
      tail.copy(tip).addScaledVector(edge, -k * radius * 0.36)
      this.dash(tail, tip, i % 3 ? c : 0xfffcee, 0.093 * k)
    }
  }
  bullets(s, t, f) {
    const main = s.gun === 'cannon'
    for (let i = 0; i < (main ? 1 : 3); i++) {
      const u = t - 0.35 * i
      if (u < 0 || u > 1) continue
      const offset = main ? 0 : (i - 1) * 0.111
      tip.lerpVectors(s.a, s.b, u).addScaledVector(right, offset)
      tail.lerpVectors(s.a, s.b, Math.max(0, u - (main ? 0.31 : 0.195))).addScaledVector(right, offset)
      this.dash(tail, tip, s.hue, main ? 0.15 : 0.095)
      put(this.shard, tip, axis(unit), main ? 0.14 : 0.095, main ? 0.14 : 0.095, main ? 0.45 : 0.25, 0xfffcdd)
      this.glow(tip, s.hue, main ? 1.42 : 0.93)
    }
    if (t >= 1) {
      this.glow(s.b, s.hue, (1 - f) * 1.48)
      this.sparks(s, s.b, f, s.hue, 5, 1.14)
      if (s.targets[1] && f < 0.7) {
        tip.lerpVectors(s.b, s.targets[1].to, f / 0.7)
        tail.lerpVectors(s.b, s.targets[1].to, Math.max(0, f / 0.7 - 0.31))
        this.dash(tail, tip, 0xffd977, 0.11)
        this.glow(tip, s.hue, 1.33)
      }
    }
  }
  rocket(s, t, f) {
    const lift = Math.min(4.6, 1.6 + s.a.distanceTo(s.b) * 0.22)
    const n = this.busy ? 8 : 16
    for (let i = 0; i < n; i++) {
      const u = t - (i / n) * 0.81
      if (u <= 0 || u >= 1) continue
      const k = i / n,
        r = (0.17 + 0.24 * k) * (1 - k ** 2)
      arcPoint(tip, s, u, lift)
      tip.y += k * k * 0.75
      tip.addScaledVector(right, (noise(i + s.seed) - 0.5) * k * 0.47)
      this.orb(tip, k < 0.1 ? 0xff8024 : k < 0.24 ? 0xffc365 : k < 0.56 ? 0xe7d4be : 0x9ca5b3, r)
    }
    if (t < 1) {
      arcPoint(tip, s, t, lift)
      arcPoint(tail, s, t - 0.07, lift)
      direction.subVectors(tip, tail).normalize()
      put(this.body, tip, axis(direction), 0.212, 0.212, 0.55, 0x522b2b)
      temp.copy(tip).addScaledVector(direction, 0.22)
      put(this.body, temp, axis(direction), 0.188, 0.188, 0.35, 0xff4933)
      temp.copy(tip).addScaledVector(direction, -0.36)
      this.ring(temp, direction, 0xffdd9b, 0.24)
      temp.addScaledVector(direction, -0.175)
      put(this.shard, temp, axis(direction), 0.21, 0.21, 0.52, 0xffed81)
      this.glow(temp, 0xff721d, 2.4)
      return
    }
    const k = 1 - f
    this.glow(s.b, 0xff832e, k * 6.8)
    this.orb(s.b, 0xffeda2, 0.98 * k)
    for (let i = 0; i < (this.busy ? 5 : 10); i++) {
      const a = radius(s, i)
      temp
        .set(Math.sin(a), noise(i + s.seed), Math.cos(a))
        .multiplyScalar(0.4 + f * 1.52)
        .add(s.b)
      temp.y += f * 0.82
      this.orb(temp, f > 0.63 ? 0x80544a : i % 2 ? 0xff6226 : 0xffae33, k * (0.39 + 0.39 * noise(i)))
    }
    temp.copy(s.b)
    temp.y = Math.max(0.35, s.b.y * 0.5)
    if (f < 0.78) this.ring(temp, yAxis, f < 0.36 ? 0xffe399 : 0xff7840, blast(s).radius * (1 - k ** 3))
    this.sparks(s, s.b, f, 0xff963c, 13, 3.38)
  }
  plume(s, t, f, fire) {
    // Each strand spreads as it leaves the nozzle. Individual chunks of
    // flame tumble upward. Ice splinters travel along a widening spiral.
    const n = this.busy ? 12 : 24
    for (let i = 0; i < n; i++) {
      const u = t - (1.09 * i) / n
      if (u <= 0 || u > 1) continue
      const angle = radius(s, i) + u * (fire ? 1 : 3.3),
        k = 0.1 + u * 1.16
      const spread = k * Math.sqrt(noise(s.seed + i))
      temp
        .lerpVectors(s.a, s.b, u)
        .addScaledVector(right, Math.cos(angle) * spread)
        .addScaledVector(up, Math.sin(angle) * spread * 0.78)
      if (fire) {
        temp.y += u * u * 0.5
        const hue = u < 0.24 ? 0xfff6b0 : u < 0.6 ? 0xffb120 : i % 2 ? 0xff6820 : 0xea3726
        const r = (0.12 + u * 0.42) * (0.65 + 0.58 * noise(i * 2))
        put(this.body, temp, axis(unit), r, r, r * 1.52, hue)
        this.glow(temp, hue, r * 4.7)
      } else {
        direction.subVectors(temp, s.a).normalize()
        put(
          this.shard,
          temp,
          axis(direction),
          0.075 + u * 0.06,
          0.075 + u * 0.06,
          0.36 + u * 0.29,
          i % 3 ? 0x5be9ff : 0xf0ffff,
        )
        if (i % 2 === 0) this.glow(temp, 0x24b8ff, 1.66)
      }
    }
    if (t < 1) return
    const k = 1 - f
    const r = 0.36 + Math.sqrt(f) * (fire ? 1.18 : 1.55)
    for (let i = 0; i < (this.busy ? 5 : 10); i++) {
      const a = radius(s, i)
      temp.set(Math.sin(a) * r, 0, Math.cos(a) * r).add(s.b)
      if (fire) {
        temp.y += f * (0.6 + noise(i) * 1.6)
        this.orb(temp, i % 2 ? 0xff8024 : 0xffdea1, k * 0.188)
        this.glow(temp, 0xff6911, k * 1.4)
      } else {
        temp.y = Math.max(0.37, s.b.y * 0.68)
        direction.set(0.44 * Math.sin(a), 1, 0.44 * Math.cos(a)).normalize()
        put(
          this.shard,
          temp,
          axis(direction),
          0.22 * k,
          0.21 * k,
          (0.65 + noise(i) * 0.84) * k,
          i % 2 ? 0x55cbff : 0xc2ffff,
        )
      }
    }
    this.glow(s.b, fire ? 0xff6713 : 0x43cfff, k * 3.86)
    if (!fire && f < 0.54) {
      temp.copy(s.b)
      temp.y = Math.max(0.29, s.b.y * 0.57)
      this.ring(temp, yAxis, 0x79f6ff, 2.65 * (1 - k ** 3))
    }
  }
  lightning(s, f) {
    const power = 1 - f * f,
      tick = this.reduced ? 0 : Math.floor(s.age * 17)
    let origin = s.a
    for (const { to } of s.targets) {
      basis(origin, to)
      const n = Math.min(this.busy ? 6 : 11, Math.max(4, Math.ceil(origin.distanceTo(to) * 1.4)))
      prev.copy(origin)
      for (let i = 1; i <= n; i++) {
        const key = s.seed + tick + i * 3
        tip.lerpVectors(origin, to, i / n)
        if (i !== n) {
          tip.addScaledVector(right, (noise(key) - 0.5) * 1.3)
          tip.addScaledVector(up, (noise(key + 1) - 0.5) * 1.04)
        }
        this.dash(prev, tip, i % 2 ? 0xddacff : 0xb775ff, 0.137 * power)
        put(
          this.bolt,
          center,
          axis(direction),
          0.065 * power,
          0.074 * power,
          prev.distanceTo(tip) + 0.04,
          0xffe6ff,
        )
        this.glow(tip, 0x9e49ff, 1.5 * power)
        if (i === 2 || i === 5) {
          temp
            .copy(tip)
            .addScaledVector(right, i === 2 ? 0.98 : -1.12)
            .addScaledVector(up, 0.76)
          this.dash(tip, temp, 0xe9ceff, 0.087 * power)
        }
        prev.copy(tip)
      }
      this.orb(to, 0xe4c6ff, 0.31 * power)
      this.glow(to, 0xad64ff, 3.8 * power)
      origin = to
    }
  }
  rail(s, t, f) {
    if (t < 1.38) {
      tip.lerpVectors(s.a, s.b, Math.min(t, 1)).addScaledVector(unit, Math.max(0, t - 1) * 4.65)
      tail.copy(tip).addScaledVector(unit, -Math.min(3.64, s.a.distanceTo(tip)))
      this.dash(tail, tip, 0x20ffc6, 0.23)
      temp.copy(tip).addScaledVector(unit, 0.3)
      put(this.shard, temp, axis(unit), 0.132, 0.132, 0.81, 0xebfff5)
      this.glow(tip, 0x31ffba, 2.92)
    }
    for (let i = 0; i < 5; i++) {
      const u = (i + 1) / 6
      if (t < u || t - u > 1.08) continue
      temp.lerpVectors(s.a, s.b, u)
      // Cant the magnetic coils so they remain visible broadside.
      edge.copy(unit).addScaledVector(right, 0.58).addScaledVector(up, -0.23).normalize()
      this.ring(temp, edge, i % 2 ? 0xbcffee : 0x29f8ba, (1.08 - t + u) * 0.77)
    }
    if (t >= 1) {
      this.sparks(s, s.b, f, 0x44ffbb, 11, 2.26)
      if (s.mod === 1 && f < 0.8) this.ring(s.b, yAxis, 0x69ffd5, blast(s).radius * Math.sqrt(f))
      this.glow(s.b, 0x36ffbe, (1 - f) * 3.6)
    }
  }
  flak(s, t, f) {
    for (let j = 0; j < (s.targets[2] ? 3 : 2); j++) {
      const to = (s.targets[j] || s.targets[0]).to
      basis(s.a, to)
      if (t < 1) {
        const path = { a: s.a, b: to },
          bend = j === 2 ? 0 : j ? 0.89 : -0.89
        arcPoint(tip, path, t, 0.69, bend)
        arcPoint(tail, path, Math.max(0, t - 0.218), 0.69, bend)
        this.dash(tail, tip, 0xff65c4, 0.146)
        this.orb(tip, 0xffebfa, 0.16)
        this.glow(tip, 0xff5eac, 1.74)
      } else {
        temp.copy(to).addScaledVector(right, (j ? 1 : -1) * 0.34)
        this.glow(temp, 0xff53aa, (1 - f) * 3.88)
        this.sparks(s, temp, f, 0xff79d4, 9, 1.88)
      }
    }
  }
  laser(s, f) {
    const k = (1 - f ** 3) * (this.reduced ? 1 : 0.92 + Math.cos(s.age * 32) * 0.08)
    const len = s.a.distanceTo(s.b)
    center.lerpVectors(s.a, s.b, 0.5)
    put(this.body, center, axis(unit), 0.122 * k, 0.122 * k, len * 0.54, 0xffbc28)
    this.dash(s.a, s.b, 0xffffee, 0.169 * k)
    for (let i = 0; i < 9; i++) {
      const u = ((i + s.age * 4.4) % 9) / 9
      temp.lerpVectors(s.a, s.b, u)
      this.glow(temp, 0xffc333, k * 1.32)
    }
    this.ring(s.a, unit, 0xffe493, k * 0.41)
    this.glow(s.b, 0xff9718, k * 3.85)
    this.orb(s.b, 0xfff9cd, k * 0.33)
    this.sparks(s, s.b, f, s.hue, 6, 1.01)
  }
}
