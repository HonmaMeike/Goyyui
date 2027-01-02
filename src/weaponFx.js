import * as T from 'three'
import { drawStrike } from './hostileFx.js'
import { drawSupport } from './supportFx.js'
import { Radiance } from './radiance.js'
import { flight, blast } from './ballistics.js'
import { weapons } from './fleetCatalog.js'
import { PixelStrike } from './pixelStrike.js'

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
  edge = V(),
  eyeNormal = V(),
  along = V(),
  across = V(),
  midpoint = V(),
  flame = V()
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
  strikes = []
  serial = 0
  fired = {}
  constructor(scene, reduced = false) {
    this.reduced = reduced
    this.field = new Radiance(scene)
    this.firePosition = this.field.firePosition
    this.fireColor = this.field.fireColor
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
    this.pixel = new PixelStrike(scene)
    this.batches = [this.shard, this.body, this.hoop, this.light, this.bolt, this.pixel.mesh]
  }
  destroy() {
    // All five batches belong to this effect pass. Detach them before
    // the station or inspection room disposes the rest of the scene.
    this.clear()
    this.field.destroy()
    this.light.material.map.dispose()
    this.pixel.destroy()
    for (const batch of this.batches) {
      if (batch === this.pixel.mesh) continue
      batch.removeFromParent()
      batch.dispose()
      batch.geometry.dispose()
      batch.material.dispose()
    }
  }
  clear() {
    this.field.clear()
    this.shots.length = 0
    this.strikes.length = 0
    this.pixel.clear()
    for (const m of this.batches) m.count = 0
  }
  fire(gun, start, enemies, paint, mod = 0, bonus = 0, route = 0, tier = 0, mouths) {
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
      route,
      tier,
      hue,
      a: start.clone(),
      mouths,
      b: targets[0].to,
      targets,
      age: 0,
      duration,
      extra:
        {
          void: 0.74,
          orbit: 0.53,
          swarm: 0.42,
          barrage: 0.52,
          plasma: 0.48,
          acid: 0.82,
          saw: 0.38,
          gauss: 0.46,
        }[gun] || extra,
      seed: ++this.serial,
    })
  }
  strike(kind, source, target) {
    if (this.reduced) return
    if (this.strikes.length >= 3) this.strikes.shift()
    this.strikes.push({ kind, source: V().copy(source), target: V().copy(target), age: 0 })
  }
  advance(dt) {
    for (let j = this.strikes.length - 1; j >= 0; j--) {
      if ((this.strikes[j].age += dt) >= 0.81) this.strikes.splice(j, 1)
    }
    this.field.advance(dt)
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
      lightField: {
        visible: this.field.mesh.geometry.instanceCount,
        peak: this.field.peak,
        overflow: this.field.lost,
      },
      active: this.shots.map((s) => s.gun),
      instances: this.batches.map((m) => m.count),
    }
  }
  draw(camera) {
    this.eye = camera.quaternion
    eyeNormal.copy(zAxis).applyQuaternion(this.eye)
    this.busy = this.reduced || this.shots.length > 16
    for (const m of this.batches) m.count = 0
    if (!this.reduced) {
      this.field.support()
      for (const event of this.field.events) drawSupport(this, event, camera)
      for (const strike of this.strikes) drawStrike(this, strike)
    }
    for (const s of this.shots) {
      const t = s.age / s.duration
      const fade = sat((s.age - s.duration) / s.extra)
      basis(s.a, s.b)
      const pressure = !this.reduced && this.field.turret(s, t, fade, this.busy)
      if (!this.reduced && !this.lite) this.ignition(s, t, fade)
      if (s.age < 0.1) this.glow(s.a, s.hue, (1 - 10 * s.age) * (this.busy ? 1.4 : 2.55))
      // Ejected shells follow a short ballistic arc, not the target.
      if (
        !this.busy &&
        ['burst', 'cannon', 'flak', 'gauss', 'rail', 'barrage'].includes(s.gun) &&
        s.age < 0.41
      ) {
        const d = s.age
        tip
          .copy(s.a)
          .addScaledVector(unit, -0.85 - d)
          .addScaledVector(right, 3.8 * d)
        tip.y += d * (3.3 - 15 * d)
        const spin = direction.set(Math.sin(d * 22), Math.cos(d * 22), 0.3).normalize()
        put(this.bolt, tip, axis(spin), 0.077, 0.077, 0.2, 0xfad08a)
      }
      if (s.route && !this.busy) {
        const p = [0, 0xffcf57, 0x68ceff, 0xff7150][s.route]
        if (t < 1) {
          tip.lerpVectors(s.a, s.b, t)
          this.ring(tip, unit, p, 0.21 + 0.085 * s.tier)
        } else if (s.route === 3) this.ring(s.b, yAxis, p, (4.8 + 0.45 * s.tier) * Math.sqrt(fade))
      }
      switch (s.gun) {
        case 'void':
          this.singularity(s, t, fade)
          break
        case 'orbit':
          this.orbital(s, t, fade)
          break
        case 'swarm':
        case 'barrage':
          this.squad(s, t, fade)
          break
        case 'plasma':
          this.plasma(s, t, fade)
          break
        case 'saw':
          this.blade(s, t, fade)
          break
        case 'acid':
          this.corrosion(s, t, fade)
          break
        case 'gauss':
          this.magnetic(s, t, fade)
          break
        case 'rocket':
          this.rocket(s, t, fade, pressure)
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
    this.extraFx?.(this, camera)
    if (!this.reduced) {
      for (const s of this.shots) this.pixel.shot(s, this.busy || this.lite)
      for (const event of this.field.events) this.pixel.skill(event, this.busy || this.lite)
      this.pixel.cannon(this.field)
    }
    this.field.salvo = null
    this.pixel.finish()
    this.field.finish()
    for (const m of this.batches) {
      m.visible = !!m.count
      if (m.count) {
        m.instanceMatrix.needsUpdate = true
        m.instanceColor.needsUpdate = true
      }
    }
  }
  // The extra layers share the transient field with warnings and skills.
  // Reserve their slots first. A crowded frame keeps the simple solid VFX.
  detail(cost = 1) {
    return !this.busy && !this.lite && this.field.count + cost <= 56
  }
  filament(a, b, hue, width, alpha, t = 0, seed = 0) {
    if (!this.detail()) return
    along.subVectors(b, a)
    const length = along.length()
    if (length < 0.04) return
    along.divideScalar(length)
    across.crossVectors(eyeNormal, along).normalize()
    midpoint.lerpVectors(a, b, 0.5)
    this.field.plate(11, midpoint, hue, length * 0.5, width, alpha, t, seed, along, across)
  }
  ignition(s, t, f) {
    const { gun, a, b, hue, age } = s
    const explosive = gun === 'rocket' || gun === 'barrage'
    const heavy = explosive || gun === 'gauss' || gun === 'orbit' || gun === 'plasma' || gun === 'cannon'
    // Each round of the three-shot burst has its own discharge.
    const delay = gun === 'burst' ? s.duration * 0.35 : 0
    const d = delay ? age - Math.min(2, Math.floor(age / delay)) * delay : age
    const heat = sat(1 - d / (delay ? 0.07 : heavy ? 0.18 : 0.136))
    if (heat > 0) {
      this.field.illuminate(a, hue, heat ** 2 * (heavy ? 2.15 : 1.32), heavy ? 5.6 : 4.2)
      if (!explosive && gun !== 'orbit' && gun !== 'swarm' && this.detail()) {
        flame.copy(a).addScaledVector(unit, (heavy ? 2.65 : 1.76) * (0.56 + 0.44 * heat))
        this.filament(a, flame, hue, (heavy ? 1.09 : 0.72) * heat, heat, 1 - heat, 1 + (s.seed % 23))
      }
    }
    if (t >= 1) {
      const hit = sat(1 - f * (explosive ? 1.36 : 1.8))
      this.field.illuminate(b, hue, hit ** 2 * (heavy ? 2.12 : 1.08), heavy ? 6 : 3.68)
    }
  }
  // A cluster of rolling lobes continues upward after the pressure wave.
  // Offset each lobe towards the visible surface to avoid burying the
  // whole burst under the armour of a large target.
  fireball(s, p, f, scale, n, offset = 0) {
    for (let i = n - 1; i >= 0; i--) {
      const a = radius(s, i + offset)
      const k = noise(a)
      const spread = scale * (i ? (0.16 + 0.91 * Math.sqrt(f)) * (0.63 + k) : 0)
      flame.copy(p).addScaledVector(eyeNormal, scale * (i ? 0.42 : 0.71))
      flame.x += Math.cos(a) * spread
      flame.y += scale * f * (0.63 + k) + Math.sin(a) * spread
      flame.z += Math.sin(a * 3) * spread * 0.64
      const r = scale * (0.89 + 0.61 * Math.sqrt(f)) * (i ? 0.49 + 0.49 * k : 1.06)
      const cool = sat(f + (i ? 0.1 * k : -0.075))
      this.field.plate(9, flame, 0xff6931, r, r * 1.1, 0.91 * (1 - f * f), cool, k * 31)
    }
  }
  shrapnel(s, f) {
    if (this.sparksEnabled === false) return
    // Position and tail are sampled analytically on the same trajectory.
    // The remaining fragments cool, slow and drop behind the rolling flame.
    for (let i = 0; i < 13; i++) {
      const a = radius(s, i)
      const k = noise(a + 1)
      const age = f / (0.67 + 0.33 * k)
      if (age >= 1) continue
      const lag = Math.max(0, f - (0.09 + 0.12 * k) * (1 - age))
      edge.set(Math.cos(a), noise(a) * 1.3 - 0.48, Math.sin(a)).multiplyScalar(2.21 + 2.74 * k)
      tip.copy(s.b).addScaledVector(edge, 1 - (1 - f) ** 3)
      tail.copy(s.b).addScaledVector(edge, 1 - (1 - lag) ** 3)
      tip.y -= 2.6 * f * f
      tail.y -= 2.6 * lag * lag
      if (tip.y < 0) continue
      const ember = i % 3 ? 0xff9c34 : 0xffeb9a
      this.dash(tail, tip, ember, 0.052 * (1 - age))
      if (i % 2) this.filament(tail, tip, ember, 0.27, 1.25 * (1 - age))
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
  singularity(s, t, f) {
    arcPoint(tip, s, sat(t), 1.85)
    const r = t < 1 ? 0.52 : (1 - f) * 1.27
    this.glow(tip, 0x803cff, 7.6 * r)
    this.orb(tip, 0x100b23, r)
    edge.set(0.25, 0.55, 1).normalize()
    this.ring(tip, edge, 0xf1cfff, r * 1.14)
    this.ring(tip, yAxis, 0xb460fa, r * 1.65)
    const n = this.busy ? 3 : 10
    for (let i = 0; i < n; i++) {
      const a = (i * full) / n + s.age * 8
      const k = (i % 3) * 0.65 + 1.5
      temp.copy(tip).addScaledVector(yAxis, Math.sin(a * 2) * r * 0.4)
      temp.x += Math.cos(a) * r * k
      temp.z += Math.sin(a) * r * k
      this.orb(temp, i % 2 ? 0xa666ff : 0xffe4ff, r * 0.14)
    }
  }
  orbital(s, t, f) {
    temp.copy(s.b)
    temp.y += 0.36
    const radius = blast(s).radius
    this.ring(temp, yAxis, 0xfbb645, (t < 1 ? 1.14 - t * 0.85 : Math.sqrt(f)) * radius)
    if (t < 1) {
      this.ring(temp, yAxis, 0xffefb4, 0.47 + t * 0.48)
      for (let i = 0; i < 4; i++) {
        const a = (i * full) / 4 + s.age * 3
        edge.set(Math.sin(a), 0, Math.cos(a))
        tip.copy(temp).addScaledVector(edge, 1.12)
        tail.copy(temp).addScaledVector(edge, 1.72)
        this.dash(tip, tail, s.hue, 0.106)
      }
      tip.copy(temp)
      tip.y += 2 + 29 * (1 - t)
      this.ring(tip, yAxis, s.hue, 0.64)
    } else {
      tip.copy(temp)
      tip.y += 26
      this.dash(tip, temp, 0xffb120, 1.32 * (1 - f))
      this.dash(tip, temp, 0xfffdd8, 0.74 * (1 - f))
      this.glow(temp, s.hue, 9 * (1 - f))
      this.sparks(s, temp, f, 0xffc235, 16, 5.1)
    }
  }
  squad(s, t, f) {
    const drone = s.gun === 'swarm',
      n = drone ? Math.max(3, s.targets.length) : this.busy ? 3 : 5
    for (let i = 0; i < n; i++) {
      const to = s.targets[i % s.targets.length].to
      basis(s.a, to)
      const bend = (i - (n - 1) / 2) * (drone ? 1.6 : 1.04)
      const path = { a: s.mouths?.length ? s.mouths[i % s.mouths.length] : s.a, b: to },
        h = (drone ? 2.54 : 3.88) + (i % 2) * 0.86
      if (t < 1) {
        const u = sat((t - 0.054 * i) / (1 - 0.054 * i))
        arcPoint(tip, path, u, h, bend)
        arcPoint(tail, path, Math.max(0, u - 0.22), h, bend)
        edge.subVectors(tip, tail).normalize()
        this.dash(tail, tip, drone ? 0x57efcf : 0xff7235, 0.083)
        this.glow(tip, s.hue, drone ? 1.25 : 1.96)
        put(this.body, tip, axis(edge), 0.13, 0.14, drone ? 0.29 : 0.46, drone ? 0xe1fcff : 0xfff6d2)
        if (drone) {
          put(this.bolt, tip, axis(edge), 0.9, 0.064, 0.18, 0x41c2bb)
          for (const side of [-1, 1]) {
            temp.copy(tip).addScaledVector(right, side * 0.38)
            this.orb(temp, 0x114159, 0.135)
          }
        }
      } else {
        temp.copy(to).addScaledVector(right, bend * (drone ? 0.22 : 0.78))
        this.glow(temp, s.hue, (1 - f) * (drone ? 2.16 : 4.7))
        this.sparks(s, temp, f, s.hue, drone ? 4 : 6, drone ? 1.44 : 2.55)
        if (!drone) {
          if (this.detail(2)) this.fireball(s, temp, f, 0.88, 2, i * 11)
          else this.orb(temp, i % 2 ? 0xff813a : 0xffd185, 1.15 * (1 - f))
        }
      }
    }
  }
  plasma(s, t, f) {
    tip.lerpVectors(s.a, s.b, sat(t))
    const r = t < 1 ? 0.42 + 0.14 * Math.sin(t * 10) : (1 - f) * 1.28
    this.orb(tip, 0xeaffff, r)
    this.glow(tip, s.hue, 8 * r)
    for (let i = 0; i < 3; i++) {
      const a = s.age * 9 + (i * full) / 3
      edge.copy(unit).addScaledVector(right, Math.cos(a)).addScaledVector(up, Math.sin(a)).normalize()
      this.ring(tip, edge, i ? 0x2ad5ff : 0xc9faff, r * 1.53)
    }
    if (t >= 1) this.sparks(s, s.b, f, 0x5de9ff, 12, 2.1)
    else {
      tail.lerpVectors(s.a, s.b, t * 0.52)
      this.dash(tail, tip, 0x1bbff2, 0.26)
    }
  }
  blade(s, t, f) {
    const n = this.busy ? 5 : 10
    for (const [j, hit] of s.targets.entries()) {
      const path = { a: j ? s.targets[j - 1].to : s.a, b: hit.to }
      const u = sat(t * s.targets.length - j)
      if (!u) continue
      arcPoint(temp, path, u, 0.85, j % 2 ? -1.5 : 1.5)
      const scale = 1 - f
      this.ring(temp, yAxis, 0xffcf79, 0.58 * scale)
      this.orb(temp, 0x8c5a35, 0.24 * scale)
      for (let i = 0; i < n; i++) {
        const a = s.age * 15 + (full * i) / n
        edge.set(Math.cos(a), 0, Math.sin(a))
        tip.copy(temp).addScaledVector(edge, 0.56 * scale)
        tail.copy(tip).addScaledVector(edge, 0.2 * scale)
        tail.z += Math.cos(a) * 0.23 * scale
        tail.x -= Math.sin(a) * 0.23 * scale
        this.dash(tip, tail, 0xfff2d2, 0.128 * scale)
      }
      if (t >= 1) this.sparks(s, hit.to, f, s.hue, 7, 1.5)
    }
  }
  corrosion(s, t, f) {
    const n = this.busy ? 4 : 11
    for (let i = 0; i < n; i++) {
      const a = radius(s, i)
      arcPoint(tip, s, sat(t), 1.44 + noise(a), Math.cos(a))
      if (t >= 1) {
        tip.x += Math.sin(a) * 3 * Math.sqrt(f)
        tip.z += Math.cos(a) * 3 * Math.sqrt(f)
        tip.y += f * 1.32
      } else tip.y += Math.sin(a) * 0.32
      const r = (0.18 + 0.19 * noise(a)) * (t < 1 ? 1 : 3.4 * (1 - f))
      this.orb(tip, i % 2 ? 0x69be37 : 0xbfe75e, r)
      this.glow(tip, 0x96ed3c, r * 5)
    }
    if (t >= 1) this.ring(s.b, yAxis, s.hue, 3.85 * Math.sqrt(f))
  }
  magnetic(s, t, f) {
    tip.lerpVectors(s.a, s.b, Math.min(1.34, t))
    if (t < 1.34) {
      tail.copy(tip).addScaledVector(unit, -4.26)
      this.filament(s.a, tip, s.hue, 1.26, 0.81)
      this.dash(tail, tip, 0xf0faff, 0.41)
      this.glow(tip, s.hue, 4.36)
      for (const side of [-1, 1]) {
        temp.copy(s.a).addScaledVector(right, side * 0.23)
        edge.copy(tip).addScaledVector(right, side * 0.23)
        this.dash(temp, edge, 0x4c79ff, 0.14)
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = i / 8
      if (t < u) break
      temp.lerpVectors(s.a, s.b, u)
      this.ring(temp, unit, i % 2 ? 0x90dafe : 0x9176fa, 1.14 * (1 - f))
    }
    if (t >= 1) {
      this.sparks(s, s.b, f, 0xb6ddff, 17, 3.75)
      this.ring(s.b, yAxis, 0x769eff, blast(s).radius * Math.sqrt(f))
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
      this.filament(tail, tip, s.hue, main ? 0.64 : 0.36, 0.71)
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
  rocket(s, t, f, pressure) {
    const lift = Math.min(4.6, 1.6 + s.a.distanceTo(s.b) * 0.22)
    const smoke = this.detail(12)
    const n = this.busy ? 8 : smoke ? 12 : 16
    for (let i = 0; i < n; i++) {
      const u = t - (i / n) * 0.81
      if (u <= 0 || u >= 1) continue
      const k = i / n,
        variance = noise(i + s.seed)
      arcPoint(tip, s, u, lift)
      tip.y += k * k * 0.75
      tip.addScaledVector(right, (variance - 0.5) * k * 0.47)
      if (smoke) {
        const size = (0.46 + 0.62 * k) * (0.91 + variance * 0.22)
        this.field.plate(10, tip, 0xe3dce0, size, size, 0.68 * (1 - k), k, i)
      } else {
        const r = (0.17 + 0.24 * k) * (1 - k ** 2)
        this.orb(tip, k < 0.1 ? 0xff8024 : k < 0.24 ? 0xffc365 : k < 0.56 ? 0xe7d4be : 0x9ca5b3, r)
      }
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
    if (this.detail(6)) {
      this.fireball(s, s.b, f, 1.24, 6)
      this.shrapnel(s, f)
      return
    }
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
    if (!pressure && f < 0.78)
      this.ring(temp, yAxis, f < 0.36 ? 0xffe399 : 0xff7840, blast(s).radius * (1 - k ** 3))
    this.sparks(s, s.b, f, 0xff963c, 13, 3.38)
  }
  plume(s, t, f, fire) {
    // Each strand spreads as it leaves the nozzle. Individual chunks of
    // flame tumble upward. Ice splinters travel along a widening spiral.
    const clouds = fire && this.detail(25)
    if (clouds && t < 2) {
      tail.lerpVectors(s.a, s.b, sat(t - 1))
      tip.lerpVectors(s.a, s.b, sat(t))
      this.filament(tail, tip, 0xff621b, 1.08, 1 - f, t, 1 + (s.seed % 13))
    }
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
        if (clouds) this.field.plate(9, temp, hue, r * 2.27, r * 2.18, 0.78, u * 0.49, i)
        else put(this.body, temp, axis(unit), r, r, r * 1.52, hue)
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
      this.filament(s.a, tip, s.hue, 0.64, 0.94)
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
        const path = { a: s.mouths?.[j] || s.a, b: to },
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
    if (this.detail()) this.filament(s.a, s.b, 0xff9726, 0.81 * k, 1.08 * k)
    else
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
