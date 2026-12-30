import { Vector3, Quaternion, MathUtils } from 'three'
import { frameSight } from '../cataclysm/framing.js'
import { forgeBreaker } from './breakerModel.js'
import { BreakerFx } from './breakerFx.js'

const { sin, cos, PI, max, min } = Math
const { clamp, smoothstep } = MathUtils
const axis = new Vector3(0, 0, 1)
const armTarget = new Vector3()
const previous = new Vector3(),
  rotation = new Quaternion()
const a = new Vector3(),
  d = new Vector3(),
  tip = new Vector3(),
  mid = new Vector3()
const vec = () => new Vector3()
const ease = (n) => smoothstep(n, 0, 1)

const framing = Array.from({ length: 8 }, vec)
const arrival = (age) => 1 - ease((age - 0.16) / 1.68)
const clampReach = (g, art) =>
  g.grab > 0 ? 1 : 1 - ease((g.age + (g.fall || 0) - (art?.heldAt ?? -1)) / 0.63)

// Keep the antennae and the threatened car inside the clear HUD rectangle.
// The camera follows the warning before a long reach. Respect manual zoom.
function compose(world, r, g, still) {
  const v = world.view
  if (world.orbit.changed) return
  const entry = still ? 0 : arrival(g.age)
  const x = -19 * entry,
    y = 4.5 * entry * entry,
    z = -8.8 - 6 * entry
  framing[0].set(x - 1.82, y + 11.06, z - 0.85)
  framing[1].set(x + 1.82, y + 11.06, z - 0.85)
  framing[2].set(x - 6.39, y + 9.73, z + 0.32)
  framing[3].set(x + 6.39, y + 9.73, z + 0.32)
  framing[4].set(x - 7.14, y + 4.53, z + 4.1)
  framing[5].set(x + 7.74, y + 5.94, z + 4.1)
  const art = world.tideStage?.breaker
  const attack = g.attack
  const charge = attack ? ease((1 - attack.left / attack.duration) * 2.1) : 0
  const relax = art?.hit ? 1 - ease((art.hit.age - 0.26) / 0.67) : 0
  const near = (attack?.x ?? 0) * charge,
    last = (art?.hit?.x ?? 0) * relax
  const tail = -(world.cars.length - 1) * 2.325 * clampReach(g, art)
  framing[6].set(min(-3.41, tail, near, last) - 1.38, 1.32, 0.69)
  framing[7].set(max(3.41, near, last) + 1.38, 1.32, 0.69)
  const pad = min(8, r.height * 0.025)
  const sight = {
    left: r.left + pad,
    right: r.left + r.width - pad,
    top: r.top + pad,
    bottom: r.top + r.height - pad,
    cx: r.left + r.width / 2,
    cy: r.top + r.height / 2,
    height: v.h,
  }
  frameSight(
    v.camera,
    sight,
    framing,
    framing.map((p) => v.project(p.x, p.y, p.z)),
  )
}

// The focus rectangle already excludes combat controls. Pitch down enough
// to separate the train and reactor, without hiding the face under the crown.
export function breakerCamera(world, b, r, f) {
  const boss = b.tide?.boss
  if (!boss || world.orbit.free || world.orbit.lens || world.range) return
  const v = world.view,
    c = v.camera,
    pose = world.orbit.pose
  const still = world.still || v.preferences?.cinema === false
  const enter = still ? 1 : ease(boss.age / 0.95)
  const intro = still ? 0 : sin(PI * ease(boss.age / 2.5))
  const fall = boss.fall || 0
  const outro = still ? 0 : sin(PI * ease(fall / 2.24))
  const tall = r.height > r.width
  const yaw =
    (tall ? -0.09 : -0.23) +
    pose.yaw +
    (still ? 0 : 0.072 * sin(boss.age * 0.31) - intro * 0.19 + outro * 0.24)
  const pitch = clamp((tall ? 0.55 : 0.33) + pose.tilt - intro * 0.061 + outro * 0.18, 0.16, 1.42)
  const distance = max(15, max((18.7 * f) / r.width, ((tall ? 16.3 : 14.6) * f) / r.height) * pose.zoom)
  const target = a.set(-0.16, 4.61 + intro * 1.29, -5.83)
  const eye = d
    .set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
    .multiplyScalar(distance * (1 - 0.052 * intro + 0.12 * outro))
    .add(target)
  if (!still && v.shake) {
    eye.x += v.shake * sin(b.time * 113)
    eye.y += v.shake * sin(b.time * 83)
  }
  previous.copy(c.position)
  rotation.copy(c.quaternion)
  c.position.copy(eye)
  c.lookAt(target)
  c.updateMatrixWorld()
  compose(world, r, boss, still)
  if (enter < 1) {
    c.position.lerp(previous, 1 - enter)
    c.quaternion.slerp(rotation, 1 - enter)
    c.updateMatrixWorld()
  }
}

function fit(node, x, y, z, length) {
  node.position.set(x, y, z)
  d.subVectors(tip, node.position)
  node.scale.z = d.length() / length
  node.quaternion.setFromUnitVectors(axis, d.normalize())
}

function stride(m, t, damage, kneel) {
  for (const leg of m.legs) {
    const { s, i, hip, upper, lower } = leg
    const step = (t * 1.06 + (s < 0 ? 0.5 : 0) + i * 0.47 + 1) % 1
    // The planted half of the alternating tripod stroke moves backwards
    // at track speed. Lift and recover in front on a smoothed arc.
    const lift = max(0, sin(step * 2 * PI)) * (1 - kneel)
    const swing = (step < 0.5 ? 2 * ease(step * 2) - 1 : 3 - 4 * step) * (1 - kneel)
    const reach = 1 - Math.abs(i) * 0.22
    const x = s * (2.2 + 3.7 * reach)
    const z = -1.01 + i * 3.95
    mid.copy(hip.position).applyQuaternion(m.body.quaternion).add(m.body.position)
    tip.set(x + 0.32 * swing, 3.32 + 0.61 * lift - 1.71 * kneel - (damage ? 0.56 : 0), z + 0.29 * swing)
    fit(upper, mid.x, mid.y, mid.z, 3.6)
    mid.copy(tip)
    tip.set(x + s * (1.68 + 1.15 * kneel) + 2.16 * swing, 0.08 + 0.97 * lift, z + 0.79 * i)
    fit(lower, mid.x, mid.y, mid.z, 4)
  }
}

function armPose(m, handIndex, t, stretch, target, grip, stagger, windup) {
  const arm = m.arms[handIndex],
    s = handIndex ? 1 : -1
  const { base, upper, lower, hand, jaws } = arm
  a.copy(base.position).applyQuaternion(m.body.quaternion).add(m.body.position)
  mid.set(s * 5.46, a.y + 0.02 + 0.17 * sin(t * 3 + s), 1.53)
  hand.position.set(
    s * (handIndex ? 6.4 : 4.94),
    a.y + (handIndex ? 0.84 : -0.44) + 0.24 * cos(t * 2.3 + s),
    3.55,
  )
  hand.position.y -= stagger
  hand.rotation.set((handIndex ? 0.08 : 0.59) + 0.54 * stagger, s * (handIndex ? 0.4 : -0.35), s * 0.31)
  if (windup) {
    hand.position.y += windup * 1.48
    hand.position.z -= windup * 1.31
    hand.position.x += s * windup
    hand.rotation.x -= windup * 0.69
  }
  if (stretch) {
    // The wrist travels on an arc before punching down. At full extension
    // the clamp reaches the actual tail even on a fifteen-car consist.
    const rise = sin(stretch * PI)
    tip.set(target.x, 3.74, target.z - 0.26)
    hand.position.lerp(tip, stretch)
    hand.position.y += rise * 2.21
    mid.lerp(tip.lerp(a, 0.48), stretch)
    mid.y += 2.39 * stretch
    mid.x += 1.78 * s * stretch
    hand.rotation.set(0.28 + 1.23 * stretch, -s * 0.35 * (1 - stretch), s * 0.31 * (1 - stretch))
  }
  tip.copy(mid)
  fit(upper, a.x, a.y, a.z, 2.4)
  tip.copy(hand.position)
  fit(lower, mid.x, mid.y, mid.z, 2.4)
  for (const jaw of jaws) jaw.rotation.y = 0.22 + 0.31 * stretch - 0.29 * grip
}

export class BreakerArt {
  points = Array.from({ length: 6 }, vec)
  bursts = []
  recoil = 0
  constructor(view, parent = view.scene, still = false) {
    this.view = view
    this.parent = parent
    this.still = still
  }
  point(index) {
    return this.points[index + 1]
  }
  event(key, data) {
    if (!this.boss || !this.model) return
    const v = this.view
    if (key === 'breakerHit') {
      this.hit = { type: data.type, x: data.x, age: 0 }
      if (!this.still) v.kick?.(0.14)
    }
    if (key === 'breakerBreak') {
      this.bursts.push({ part: data.part, from: this.point(data.part).clone(), age: 0 })
      if (!this.still) v.kick?.(0.19)
    }
    if (key === 'breakerPhase') {
      this.recoil = 1
      if (!this.still) v.kick?.(0.2)
    }
    if (key === 'kill' && data.breaker && !this.still) v.kick?.(0.26)
  }
  sync(b, dt) {
    const g = b.tide?.boss
    if (!g) {
      if (this.model) this.destroy()
      return
    }
    const v = this.view
    const lite = !!(v.eco || ((v.detail === 'auto' || v.detail === 'lite') && min(v.w, v.h) <= 540))
    if (this.model && (this.lite !== lite || g !== this.boss)) this.destroy()
    if (!this.model) {
      this.boss = g
      this.lite = lite
      this.model = forgeBreaker(this.parent, lite)
      this.fx = new BreakerFx(this.parent, lite)
    }
    const m = this.model
    const still = this.still,
      cinema = !still && v.preferences?.cinema !== false
    const fall = g.fall || 0
    const t = still ? 0.4 : g.age + fall
    const rage = g.phase === 3 ? 1 : g.phase === 2 ? 0.48 : 0
    const attack = g.attack
    const charge = attack ? clamp(1 - attack.left / attack.duration, 0, 1) : 0
    const type = attack?.type
    const damaged = g.parts[3].hp <= 0
    const enter = cinema ? arrival(g.age) : 0
    const land = cinema ? sin(PI * ease((g.age - 1.55) / 0.73)) : 0
    const stagger = max(g.stun > 0 ? min(1, g.stun * 2) : 0, land, ease(fall / 0.81))
    const drop = ease((fall - 0.42) / 1.13)
    const drive = g.final > 0 ? 1 : rage
    this.recoil = max(0, this.recoil - dt * 1.33)
    if (this.hit && (this.hit.age += dt) > 0.93) this.hit = null
    for (let i = this.bursts.length - 1; i >= 0; i--)
      if ((this.bursts[i].age += dt) > 1.2) this.bursts.splice(i, 1)
    const rebound = still ? 0 : sin(PI * this.recoil)
    const hit = this.hit
    const kick = hit ? 1 - ease(hit.age / 0.51) : 0
    const lunge = ease((charge - 0.69) / 0.31)
    const grab = g.grab > 0
    if (grab) this.heldAt = g.age
    const reach = max(clampReach(g, this), type === 'grab' ? lunge : 0)
    const fist = type === 'fist' ? lunge : hit?.type === 'fist' ? kick : 0
    const tremor = still ? 0 : (drive * 0.04 + (g.dead ? 0.17 : 0)) * sin(t * 32)
    const bob = 0.092 * sin(t * 12.2) + tremor
    // e.x/y/z follow the selected combat proxy, never the chassis.
    m.root.position.set(-19 * enter - 5.6 * drop, 4.5 * enter * enter, -8.8 - 6 * enter)
    m.body.position.set(
      0.13 * sin(t * 3.05),
      5.36 + bob - 0.87 * stagger - 2.3 * drop + 0.35 * rebound - (damaged ? 0.36 : 0),
      -0.81 * drop,
    )
    m.body.rotation.set(
      0.12 * stagger - 0.19 * rebound + 0.46 * drop,
      0.24 * enter - 0.043 * sin(t * 2.6),
      0.038 * sin(t * 3.05) + 0.5 * drop,
    )
    m.head.rotation.set(0.045 + 0.27 * stagger - 0.14 * charge, 0.13 * cos(t * 1.43), tremor)
    for (let i = 0; i < 2; i++) {
      const fin = m.fins[i]
      const open = g.parts[i].hp > 0 ? 0.08 : 0.94 + 0.088 * drive
      fin.scale.setScalar(open)
      fin.rotation.z = (i ? 1 : -1) * (0.13 * sin(t * 4.2) + 0.23 * stagger)
    }
    const windup = sin(PI * min(1, charge / (type === 'rock' ? 0.52 : 0.91)))
    const raise = type === 'fist' || type === 'rock' ? windup : 0
    m.rackPivot.rotation.set(
      -0.22 - 0.59 * (type === 'missiles' ? charge : 0),
      -0.16 + 0.14 * sin(t * 1.71),
      0.16,
    )
    const aiming = type === 'rail' ? ease(charge * 1.31) : hit?.type === 'rail' ? kick : 0
    const aimX = (attack?.x ?? hit?.x ?? 0) - 5.24
    const yaw = clamp(Math.atan2(aimX, 8.7), -0.59, 0.46)
    const pitch = Math.atan2(6, Math.hypot(aimX, 8.7))
    m.railPivot.rotation.order = 'YXZ'
    m.railPivot.rotation.set(
      -0.086 * (1 - aiming) + pitch * aiming - raise * 0.14,
      (0.28 + 0.09 * cos(t * 1.5)) * (1 - aiming) + yaw * aiming - raise * 0.24,
      -0.12,
    )
    m.railPivot.position.set(
      4.56 + 0.68 * aiming,
      2.7,
      -0.64 + 2.5 * aiming - (hit?.type === 'rail' ? kick * 0.52 : 0),
    )
    m.crown.rotation.z = t * (0.27 + 0.45 * drive)
    m.crown.scale.setScalar(0.52 + 0.48 * drive + 0.18 * rebound)
    m.iris.rotation.z = t * 1.93
    const open = 0.21 + 0.55 * drive + 0.17 * charge + 0.45 * stagger
    m.doors[0].position.x = -open
    m.doors[1].position.x = open
    stride(m, t, damaged, drop)
    const tail = -(b.s.cars.length - 1) * 2.325
    const goal = armTarget.set(tail - m.root.position.x, 2, -m.root.position.z)
    armPose(m, 0, t, reach, goal, grab ? min(1, g.grab * 3) : 0, stagger, type === 'grab' ? windup * 0.67 : 0)
    goal.x = (attack?.x ?? hit?.x ?? -tail) - m.root.position.x
    armPose(m, 1, t, fist, goal, 0, stagger, raise)
    m.root.updateWorldMatrix(true, true)
    m.core.getWorldPosition(this.points[0])
    for (let i = 0; i < m.targets.length; i++) m.targets[i].getWorldPosition(this.points[i + 1])
    const blink = min(0.33, (g.e.flash || 0) * 2.1)
    const fire = 0.04 + 0.09 * sin(4 * t) + 0.51 * drive + 0.51 * charge + rebound
    for (const level of m.levels) level.set(fire, blink * 0.23, drive)
    const selected = m.parts[g.target] || m.reactor
    for (const node of selected) m.levels[m.nodes.indexOf(node)].y = blink
    m.levels[m.nodes.indexOf(m.crown)].z = g.phase === 1 ? -1 : drive
    for (let i = 0; i < g.parts.length; i++) {
      if (g.parts[i].hp > 0) continue
      for (const node of m.parts[i]) m.levels[m.nodes.indexOf(node)].z = -1
    }
    for (const chip of m.debris) m.levels[m.nodes.indexOf(chip)].z = -1
    if (!still && v.preferences?.sparks !== false && !v.powerSave) {
      for (const { part, from, age } of this.bursts) {
        const chip = m.debris[part]
        const sign = part % 2 ? 1 : -1
        m.levels[m.nodes.indexOf(chip)].z = drive
        m.root.worldToLocal(chip.position.copy(from))
        chip.position.x += sign * age * (4.1 + part * 0.53)
        chip.position.y += age * (3.9 - age * 10.4)
        chip.position.z += age * 1.71
        chip.rotation.set(age * 8.4, age * sign * 4.21, age * sign * 6.72)
        chip.scale.setScalar(max(0.001, 1 - ease((age - 0.56) / 0.61)))
        chip.updateMatrixWorld()
      }
    }
    m.levels[m.nodes.indexOf(m.ruin)].z = type === 'rock' ? drive : -1
    m.mesh.visible = fall < 1.21
    this.fx.draw(this, g, charge, drive, land)
  }
  destroy() {
    if (!this.model) return
    this.model.root.removeFromParent()
    this.model.mesh.geometry.dispose()
    this.model.mesh.material.uniforms.dust.value.dispose()
    this.model.mesh.material.dispose()
    this.fx.destroy()
    this.model = this.boss = this.fx = this.hit = null
    this.bursts.length = 0
    this.heldAt = -1
    this.recoil = 0
  }
}
