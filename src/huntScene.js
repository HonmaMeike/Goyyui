import { warn } from './hostileFx.js'
import { T, PI, Batch, group, glow, clamp, vec, rand, mix } from './scene.js'
import { rivalCar, interceptor } from './huntModels.js'
import { HuntTrack, atmosphere, releaseTrack } from './huntTrack.js'
import { audio } from './audio.js'
import { compact } from './fleetCatalog.js'
import { targetTypes } from './huntData.js'

const amber = 0xff9947,
  red = 0xff5b4c,
  green = 0x65ffc9
const point = (p, dy = 0) => vec(p.x, p.y + dy, p.z)
function damageSkin(root, top) {
  const b = new Batch(),
    l = new Batch()
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = -1.52 + i * 0.85
      b.box(0x302a31, x, 1.52, s * 1.52, 0.83, 0.94, 0.13, i % 2 ? 0.28 : -0.13)
      l.box(0xfd643e, x, 1.57, s * 1.61, 0.046, 0.73, 0.079, i % 2 ? 0.61 : -0.66)
    }
    b.box(0x332e35, 0.5, top, s * 0.86, 1.81, 0.16, 0.51, 0.17)
  }
  const cover = group(root)
  cover.add(b.build(), l.build('light'))
  cover.visible = false
  return cover
}
function wreck(root) {
  const b = new Batch(),
    l = new Batch()
  for (const i of [-1, 0, 1]) {
    b.box(0x282837, i * 1.23, 1.33, 0, 1.18, 0.67, 2.1, i * 0.23)
    l.box(0xed5933, i * 1.23, 1.63, 0.32, 1.03, 0.14, 1.12, -i * 0.17)
    b.rock(0x303141, i * 1.22, 1.89, 0.06, 0.88, 0.85, 1.1, i * 0.54)
  }
  const r = group(root)
  r.add(b.build(), l.build('light'))
  r.visible = false
  return r
}
function recoil(t, clock) {
  t.kick.position.x = -0.26 * Math.max(0, 1 - (clock - t.last) / 0.24)
}
function scraps(parent) {
  const b = new Batch()
  b.box(0x576176, 0, 0, 0, 0.49, 0.11, 0.41)
  b.box(0xd48543, 0, 0.066, 0.09, 0.43, 0.031, 0.18)
  const plate = b.build()
  return Array.from({ length: 28 }, () => {
    const m = plate.clone()
    m.visible = false
    m.castShadow = false
    parent.add(m)
    return { m, v: vec(), life: 0 }
  })
}
export class HuntScene {
  constructor(world, run) {
    this.world = world
    this.run = run
    this.b = run.battle
    this.v = world.view
    this.still = world.still
    this.root = group(this.v.scene)
    this.far = this.v.camera.far
    this.v.camera.far = 360
    this.track = new HuntTrack(this.root, this.b.index, this.v)
    this.pieces = scraps(this.root)
    this.plane = 0
    this.smoke = 0
    this.pass = group(this.root)
    this.models = this.b.parts.map((e) => {
      const model = rivalCar(this.pass, this.b.rival, e.section, e.x, e.z)
      model.scrap = wreck(model.root)
      model.damage = damageSkin(model.root, 1.85)
      model.flare = glow(model.root, red, 0, 2.16, 0, 4, 0.85)
      model.charge = glow(model.root, 0xff6588, 0, 3.8, 0, 5, 0.95)
      model.since = -1
      return model
    })
    this.barrier = new T.Mesh(
      new T.SphereGeometry(1, 20, 10),
      new T.MeshBasicMaterial({
        color: 0x5ca7ff,
        transparent: true,
        opacity: 0.23,
        depthWrite: false,
        wireframe: true,
      }),
    )
    this.barrier.scale.set(this.b.parts.length * 2.56, 6, 3.35)
    this.pass.add(this.barrier)
    this.brace = new T.Mesh(
      new T.SphereGeometry(1, 22, 10),
      new T.MeshBasicMaterial({
        color: 0x7affdb,
        transparent: true,
        opacity: 0.21,
        depthWrite: false,
        wireframe: true,
      }),
    )
    this.brace.scale.set(this.b.hull.length * 2.67, 5.28, 3.36)
    this.brace.position.y = 1
    this.root.add(this.brace)
    this.fleet = world.cars.map((model) => {
      this.root.add(model.root)
      const fx = group(this.root, model.root.position.x, 0, 0)
      const frost = glow(fx, 0x68eaff, 0, 2.52, 0, 5, 0.95)
      const flare = glow(fx, 0xff6a4b, 0, 1.72, 0.47, 4, 0.86)
      const shield = glow(fx, 0x37baff, 0, 0.57, 1.38, 4, 0.66)
      return { model, damage: damageSkin(fx, model.top), frost, flare, shield }
    })
    this.pool = []
    this.spots = new Map()
    this.headlights = []
    this.beamMat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.115,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xffe6a3,
    })
    for (let i = 0; i < 2; i++) {
      const m = new T.Mesh(new T.ConeGeometry(1.63, 9.7, 12, 1, true), this.beamMat)
      m.rotation.z = PI * 0.5 - 0.13
      this.root.add(m)
      this.headlights.push(m)
    }
    this.v.ordnance.clear()
    this.clock = this.dust = this.move = 0
    this.v.shake = 0
  }
  layout() {
    const v = this.v
    const box = document.querySelector('.htSpace').getBoundingClientRect()
    this.box = box
    v.camera.setViewOffset(
      v.w,
      v.h,
      (v.w - box.width) / 2 - box.left,
      (v.h - box.height) / 2 - box.top,
      v.w,
      v.h,
    )
  }
  aim() {
    if (!this.box) this.layout()
    const { v, b, run } = this,
      { width, height } = this.box
    const narrow = v.w < v.h || width < height * 1.12
    const { yaw, tilt, zoom } = this.world.orbit.pose
    const intro = this.still ? 0 : clamp(run.intro / run.duration, 0, 1)
    const cut = intro * intro * (3 - 2 * intro)
    const cinematic = run.camera === 3 && !this.still
    const cycle = cinematic ? this.clock * 0.37 : 0
    let a = narrow ? 1.38 : 0.175
    let pitch = narrow ? 0.864 : 0.58
    if (run.camera === 2) {
      a = narrow ? PI / 2 : 0
      pitch = 1.48
    } else if (cinematic) {
      a += Math.sin(cycle) * 0.51
      pitch += Math.sin(0.72 * cycle) * 0.19
    }
    const lead = run.camera === 1
    const focus = b.lock || b.parts.find((e) => e.id === b.autoTarget) || b.parts[0]
    const ox = b.parts[0].x - b.parts[0].home
    const len = Math.max(b.parts.length, b.hull.length) * 2.34 + 1.01
    // Interpolate a front three-quarter tracking shot into the player-set
    // perspective. The default frame accounts for both rails in portrait.
    const cx = lead ? this.b.hull[0].x : cinematic ? focus.x * 0.29 : ox * 0.47
    let x = mix(cx, b.parts[0].x - 1.42, cut)
    let y = mix(lead ? 2.16 : 1.75, 2.17, cut)
    let z = mix(lead ? -2.68 : -4.3, -8.6, cut)
    if (lead) {
      a = 1.02
      pitch = 0.36
    }
    a = mix(a, 1.04, cut) + yaw
    pitch = clamp(mix(pitch, 0.29, cut) + tilt, 0.14, 1.536)
    const sin = Math.sin(a),
      cos = Math.cos(a),
      flat = Math.cos(pitch),
      up = Math.sin(pitch)
    const focal = v.h / (2 * Math.tan(PI / 9))
    const xt = (2 * focal) / Math.max(120, width * 0.965),
      yt = (2 * focal) / Math.max(100, height * 0.985)
    const support = (dx, dy, dz) => len * Math.abs(dx) + 2.46 * Math.abs(dy) + 6.15 * Math.abs(dz)
    let distance = 12
    for (const sign of [-1, 1]) {
      const w = sign * xt,
        h = sign * yt
      distance = Math.max(
        distance,
        support(sin * flat + cos * w, up, cos * flat - sin * w),
        support(sin * (flat - up * h), up + flat * h, cos * (flat - up * h)),
      )
    }
    if (lead) distance = Math.max(14.55, (focal * 9.5) / Math.max(120, width))
    if (cinematic) distance *= 0.696 + 0.16 * Math.cos(cycle)
    distance = mix(distance, Math.max(12.23, (focal * 9.2) / width), cut)
    if (run.outro > 0 && b.result?.win && !this.still) {
      const t = 1 - run.outro / 0.98
      x = mix(x, this.lastKill?.x || 0, t * 0.53)
      z = mix(z, -8.6, t * 0.53)
      distance *= 1 - 0.37 * t
    }
    distance = clamp(distance * zoom, 8.6, 266)
    v.scene.fog.density = Math.min(0.018, 0.39 / distance)
    v.aim(x, y, z, distance * flat * sin, distance * up, distance * flat * cos)
    this.track.reveal(v.camera)
  }
  pick(x, y) {
    let best = Infinity,
      chosen = null
    for (const { point: p, unit: e } of this.spots.values()) {
      if ((!e.hp && e.section) || !p.visible) continue
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < best && d < clamp(this.box.width * 0.09, 28, 68)) {
        best = d
        chosen = e
      }
    }
    return chosen
  }
  project() {
    const { v, b } = this
    this.spots.clear()
    const stamp = (p, own) => {
      const key = own ? 'p' + p.index : 'e' + p.id
      const pos = v.project(p.x, p.y, p.z)
      const mark = this.run.labels.get(key)
      if (mark) {
        const top = v.project(p.x, own ? 1.14 : 3.85, p.z)
        const show =
          !!(p.hp || own) &&
          top.visible &&
          top.x > -10 &&
          top.x < v.w + 10 &&
          top.y > this.box.top - 5 &&
          top.y < this.box.bottom + 4
        mark.hidden = !show
        if (show)
          mark.style.transform = `translate3d(${top.x.toFixed(1)}px,${top.y.toFixed(1)}px,0) translate(-50%,${own ? '66%' : '-115%'})`
      }
      this.spots.set(key, { unit: p, point: pos })
    }
    for (const c of b.hull) stamp(c, true)
    for (const p of b.enemies) stamp(p, false)
  }
  damage(p, model, emit, own = false) {
    const percent = p.hp / p.max
    model.damage.visible = percent > 0 && percent < 0.54
    model.flare.visible = p.flash > 0.01
    if (!emit || percent > 0.54) return
    const { x, y, z } = p
    const hot = percent < 0.27
    this.v.particle(
      x + rand(-0.54, 0.6),
      y + 0.54,
      z,
      -rand(2, 5),
      rand(1.65, 4.7),
      0.28,
      hot ? 0x393246 : 0x78838b,
      hot ? 0.42 : 0.23,
      rand(0.49, 1.22),
      -2,
      true,
    )
    if (hot) {
      this.v.particle(
        x + rand(-1, 1),
        y + 0.19,
        z + rand(-0.48, 0.5),
        -1.5,
        rand(1.25, 4),
        0,
        Math.random() < 0.54 ? 0xff673a : 0xffda4b,
        own ? 0.38 : 0.31,
        0.52,
      )
    }
  }
  scatter(p) {
    for (let i = 0; i < (this.v.eco ? 2 : 6); i++) {
      const q = this.pieces[this.plane++ % this.pieces.length]
      q.life = rand(0.54, 1.2)
      q.m.visible = true
      q.m.position.copy(p)
      q.v.set(rand(-7, 1), rand(1, 7.61), rand(-5, 5))
      q.m.scale.setScalar(rand(0.47, 1.51))
    }
  }
  event(key, data) {
    const v = this.v
    if (key === 'wreck' || key === 'disabled') {
      const { x, y, z } = data,
        large = data.index !== undefined
      if (large) this.lastKill = data
      if (!this.still && large) this.scatter(data)
      v.burst(x, y, z, amber, large ? 24 : 8, large ? 1.48 : 0.75)
      v.wave(x, 1, z, amber, large ? 3.5 : 1.45, 0.49)
      if (large) {
        v.kick(0.16)
        if (this.clock - (this.lastCrash || -2) > 0.28) {
          this.lastCrash = this.clock
          audio.fx('destroy', { pan: -0.216 })
        }
        v.number(
          x,
          3.7,
          z,
          key === 'disabled' ? '失能' : targetTypes[data.section][0] + '击破',
          key === 'disabled' ? '#ff8b79' : '#ffce87',
          true,
        )
      }
    } else if (['shell', 'heal', 'cold', 'beam'].includes(key)) {
      const { from, to } = data,
        m = this.models[from.index]
      if (m.weapon) {
        m.weapon.yaw.rotation.y = Math.atan2(from.z - to.z, to.x - from.x)
        m.since = this.clock
      }
      const a = m.weapon?.muzzle.getWorldPosition(vec()) || point(from, 1.19)
      if (key !== 'beam')
        audio.fx(key === 'shell' ? 'gun-gauss' : key === 'cold' ? 'gun-frost' : 'repair', {
          pan: -0.36,
          level: 0.73,
        })
      if (key === 'shell') v.ordnance.fire('cannon', a, [to], red)
      else if (key === 'cold') v.ordnance.fire('frost', a, [to])
      else if (key === 'heal') v.streak(a, point(to), green, 0.11, 0.48)
      else {
        const end = point(to)
        if (v.ordnance.reduced) v.streak(a, end, 0xeb88ff, 0.24, 0.25)
        else v.ordnance.strike('railgun', a, end)
        v.kick(0.28)
        audio.fx('gun-gauss')
      }
    } else if (key === 'pulse') {
      this.world.fireMain(data.target)
    } else if (key === 'brace') {
      v.wave(0, 0.64, 0, green, 8, 0.55)
      audio.fx('guard')
    } else if (key === 'impact') {
      const p = data.car
      v.burst(p.x, p.y, p.z, 0xff8351, 9, 0.88)
      if (data.damage > 0.5) v.number(p.x, 2.18, 0, '−' + compact(Math.round(data.damage)), '#ff8367')
      v.kick(0.065)
      audio.fx('hurt', { pan: 0.24, gap: 0.29 })
    } else if (key === 'mend') {
      v.wave(data.x, 1.22, 0, green, 3.1)
      v.number(data.x, 2.83, 0, '抢修', '#86ffda', true)
      audio.fx('repair')
    } else if (key === 'phase') {
      v.wave(0, 2, -8.6, 0xff5285, 22, 0.95)
      v.kick(0.17)
      audio.fx('warning2')
    } else if (key === 'breach' || key === 'interrupt') {
      v.burst(data.x, data.y, data.z, 0xacceff, 18)
      v.number(data.x, 3.95, data.z, key === 'breach' ? '击穿' : '打断', '#90ffef', true)
    }
  }
  draw(dt, paused) {
    const { b, v, run } = this
    const delta = paused ? 0 : dt * (run.outro > 0 ? 0.23 : run.intro > 0 ? 1 : run.speed)
    this.clock += delta
    this.track.update(delta * (this.still ? 0.27 : 1))
    this.smoke -= delta
    const emit = delta > 0 && this.smoke <= 0 && !this.still
    if (emit) this.smoke = v.eco ? 0.19 : 0.075
    if (!this.still) atmosphere(v, b.index, delta)
    this.pass.position.x = run.intro > 0 ? -2.5 * (run.intro / run.duration) ** 2 : 0
    for (const p of b.parts) {
      const m = this.models[p.index]
      m.root.position.x = p.x
      m.hull.visible = !!p.hp
      m.scrap.visible = !p.hp
      m.charge.visible = !!p.mark
      if (p.mark)
        m.charge.scale.setScalar(3.2 + Math.cos(this.clock * 7) * 0.7 + Math.max(0, 4 - p.wait) * 0.42)
      if (p.mark && !this.still && p.section !== 'drive')
        warn(
          v.ordnance,
          m.weapon?.muzzle.getWorldPosition(vec()) ?? point(p, 1.38),
          null,
          1 - p.wait / (p.section === 'frost' ? 2.4 : 3.8),
          p.section === 'frost' ? 'lake' : 'railgun',
        )
      if (m.weapon) m.weapon.slide.position.x = -0.42 * Math.max(0, 1 - (this.clock - m.since) / 0.25)
      this.damage(p, m, emit)
    }
    this.barrier.visible = b.barrier > 0
    this.barrier.position.set(b.parts[0].x - b.parts[0].home, 1.32, -8.6)
    this.brace.visible = b.brace > 0
    for (const car of b.hull) {
      const m = this.fleet[car.index]
      this.damage(car, m, emit, true)
      m.model.root.rotation.z = car.disabled ? 0.061 : 0
      m.frost.visible = car.freeze > 0
      m.shield.visible = car.shield > 0
      for (const tower of m.model.towers.values()) {
        tower.yaw.visible = !car.disabled
        recoil(tower, v.clock)
      }
    }
    this.headlights[0].position.set(b.hull[0].x + 7.61, 1.09, 0)
    this.headlights[1].position.set(b.parts[0].x + 7.32, 1.09, -8.6)
    this.headlights[1].visible = !!b.parts[0].hp
    for (const entry of this.pool) entry.node.visible = false
    for (const p of b.enemies) {
      if (p.index !== undefined) continue
      const fly = p.kind === 'fly'
      let entry = this.pool.find((q) => q.fly === fly && !q.node.visible)
      if (!entry) {
        entry = { node: interceptor(this.root, fly), fly }
        this.pool.push(entry)
      }
      const m = entry.node
      m.visible = true
      m.position.copy(p)
      m.rotation.y = this.clock * (fly ? 3.01 : 0.64)
    }
    for (const q of this.pieces)
      if (q.m.visible) {
        q.life -= delta
        q.v.y -= delta * 14
        q.m.position.addScaledVector(q.v, delta)
        q.m.rotation.z += delta * 5
        q.m.rotation.y += delta * 7
        if (q.life <= 0 || q.m.position.y < 0) q.m.visible = false
      }
    this.world.drawMain(delta)
    this.world.stormFx.draw(this.run.battle, delta)
    v.odometer = this.clock * (this.track.index === 0 ? 21 : 17) * (this.still ? 0.27 : 1)
    v.update(delta, 0)
    this.aim()
    this.project()
    v.draw(dt)
  }
  destroy() {
    for (const { model } of this.fleet) {
      this.world.rail.add(model.root)
      model.root.rotation.z = 0
      for (const t of model.towers.values()) {
        t.yaw.visible = true
        t.yaw.rotation.y = t.angle
        t.kick.position.x = 0
      }
    }
    this.barrier.material.dispose()
    this.brace.material.dispose()
    this.beamMat.dispose()
    releaseTrack(this.root)
    this.v.ordnance.clear()
    this.v.camera.far = this.far
    this.v.camera.clearViewOffset()
    this.world.lighting = null
  }
}
