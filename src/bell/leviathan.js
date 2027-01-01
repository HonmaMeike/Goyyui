import { Vector3, Quaternion, MathUtils } from 'three'
import { frameSight } from '../cataclysm/framing.js'
import { tower } from './leviathanTower.js'
import { flex, rigArms } from './leviathanArms.js'
import { LeviathanFx } from './leviathanFx.js'
import { sceneryLite } from './harborLight.js'

const { cos, sin, PI, max, min } = Math
const { smoothstep, clamp } = MathUtils
const ease = (u) => smoothstep(u, 0, 1)
const vec = () => new Vector3()
const aim = vec(),
  eye = vec(),
  previous = vec(),
  rotation = new Quaternion()
const bounds = Array.from({ length: 8 }, vec)
const projected = Array.from({ length: 8 }, () => ({ x: 0, y: 0, visible: false }))
const progress = (a) => (a ? clamp(1 - a.left / a.duration, 0, 1) : 0)
const recoil = (a) => (a ? 1 - smoothstep(a.age, 0.114, 0.776) : 0)
const opening = (age) => 1 - smoothstep(age, 0.23, 2.19)
const transition = (g) => (g.phase === 1 ? 0 : sin(PI * ease(g.phaseAge / 1.21)))

// The automatic lens gets its own composition inside the gameplay
// rectangle. Manual zoom remains unconstrained. Never reset an orbit or
// carry a cinematic camera transform into another route.
export function leviathanCamera(world, b, r, f) {
  const g = b.bell?.boss,
    orbit = world.orbit
  if (!g || orbit.free || orbit.lens || world.range || !r.width || !r.height) return
  const v = world.view,
    c = v.camera,
    p = orbit.pose
  const cinema = !world.still && !orbit.changed && v.preferences?.cinema !== false
  const fall = g.fall || 0
  const entry = cinema ? ease(g.age / 0.88) : 1
  const rise = cinema ? opening(g.age) : 0
  const swell = cinema ? sin(PI * ease(g.age / 2.49)) : 0
  const burst = cinema ? transition(g) : 0
  const sink = cinema ? ease(fall / 2.39) : 0
  const attack = g.attack,
    strike = g.strike
  const pull = progress(attack)
  const chase = cinema ? max(pull, recoil(strike)) : 0
  const portrait = r.height > r.width
  const t = cinema ? g.age : 0
  const yaw =
    (portrait ? 0.085 : 0.235) +
    p.yaw +
    0.091 * sin(t * 0.31) -
    0.47 * swell -
    0.082 * burst -
    0.44 * sink +
    0.067 * chase
  const pitch = clamp(
    (portrait ? 0.446 : 0.29) + p.tilt - 0.169 * swell - 0.048 * burst + 0.283 * sink + 0.041 * chase,
    0.08,
    1.45,
  )
  const distance = max(14, f * max(18.1 / r.width, 17.38 / r.height) * p.zoom)
  aim.set(0, 6.16 - 5.71 * rise + 1.04 * swell - 6.09 * sink, -6.83)
  eye
    .set(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
    .multiplyScalar(distance * (1 - 0.21 * swell - 0.034 * burst + 0.046 * chase))
    .add(aim)
  if (cinema && v.shake && v.preferences?.shake !== false) {
    eye.x += v.shake * sin(t * 53)
    eye.y += v.shake * sin(t * 43)
  }
  previous.copy(c.position)
  rotation.copy(c.quaternion)
  c.position.copy(eye)
  c.lookAt(aim)
  c.updateMatrixWorld()
  if (!orbit.changed) {
    const target = attack?.type === 'echo' ? 0 : (attack?.x ?? 0) * ease(pull * 2.21)
    const last = strike?.type === 'echo' ? 0 : (strike?.x ?? 0) * recoil(strike)
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1
      const top = 16.64 - 13.8 * rise - 11.37 * sink
      bounds[i].set(s * 1.16, top, -10.91)
      bounds[i + 2].set(s * 6.02, top - 3.76, -9.6)
      bounds[i + 4].set(s * 8.16, 5.83, -6.79)
      bounds[i + 6].set(i ? max(3.63, target, last) + 1.43 : min(-3.63, target, last) - 1.43, 0.77, 1.13)
    }
    const pad = min(7, r.height * 0.019)
    const sight = {
      left: r.left + pad,
      right: r.left + r.width - pad,
      top: r.top + pad,
      bottom: r.top + r.height - pad,
      cx: r.left + r.width / 2,
      cy: r.top + r.height / 2,
      height: v.h,
    }
    for (let i = 0; i < 8; i++) {
      const p = bounds[i]
      Object.assign(projected[i], v.project(p.x, p.y, p.z, projected[i]))
    }
    frameSight(c, sight, bounds, projected)
  }
  if (entry < 1) {
    c.position.lerp(previous, 1 - entry)
    c.quaternion.slerp(rotation, 1 - entry)
    c.updateMatrixWorld()
  }
}

function turnClock(m, pose) {
  const { t, rage, charge, attack, relax, unseal, burst, fall, drop } = pose
  const toll = attack?.type === 'toll' ? charge : 0
  const rewind = sin(PI * toll)
  const s = t % 1
  const tick = Math.floor(t) + smoothstep(s, 0.8, 1)
  // Hour and minute hands return to the drowned departure time, 06:04.
  m.minute.rotation.z = (-4 * PI) / 30 + 2 * PI * rewind
  m.hour.rotation.z = -PI - (4 * PI) / 360 + (PI / 6) * rewind
  m.second.rotation.z = (tick * PI) / 30
  m.wheel.rotation.z = t * 0.23 + 0.39 * toll
  m.dial.position.set(0, 10.91 + 1.44 * unseal + 0.34 * burst - drop * 3.1, 1.07 + 0.71 * unseal)
  m.dial.rotation.set(
    -0.186 + 0.097 * unseal + fall * 0.43,
    0.22 * unseal * sin(t),
    -0.24 * unseal + 0.18 * fall,
  )
  m.cap.position.set(-3.32 * drop, 12.15 + 1.83 * burst - 7.5 * drop, -2.07 - 4.87 * unseal)
  m.cap.rotation.z = 1.67 * drop + 0.93 * unseal
  m.cap.scale.setScalar(1 - 0.49 * unseal)
  for (const { wing, bearing, s } of m.wings) {
    wing.position.set(
      s * (2.51 + 0.37 * rage + 2.16 * unseal + 1.82 * drop),
      6.19 + 0.45 * rage - 0.42 * relax + 1.87 * unseal + 0.62 * burst - 5.81 * drop,
      -0.18 + 0.7 * rage - 0.97 * unseal,
    )
    wing.rotation.set(
      0.067 * charge,
      0.13 * s * sin(t * 0.81),
      -s * (0.24 * rage + 0.25 * charge + 0.29 * unseal + 1.31 * drop),
    )
    bearing.rotation.z = -s * (0.49 * t + 0.86 * charge)
  }
}

function ringBell(m, pose) {
  const { t, unseal, attack, charge, strike, relax, fall, drop, burst } = pose
  const toll = attack?.type === 'toll' ? charge : 0
  const knock = strike?.type === 'toll' ? relax : 0
  m.yoke.rotation.set(
    -0.46 + 0.059 * sin(1.51 * t) - 0.29 * toll - 0.28 * knock,
    0,
    0.059 * sin(t * 1.23) + 0.42 * sin(PI * toll) + 0.11 * burst,
  )
  m.tongue.rotation.z = -0.14 * sin(t * 1.25 + 0.57) - 0.35 * sin(PI * toll) + knock * 0.37
  m.tongue.scale.setScalar(1 - unseal)
  m.seal.scale.setScalar(1 - unseal)
  for (let i = 0; i < 6; i++) {
    const node = m.shell[i]
    const side = i % 2 ? 1 : -1
    const a = i * 2.399
    node.position.set(
      side * ((3.66 + 1.32 * (i % 3)) * unseal + 2.19 * drop),
      (2.63 * sin(a) + 0.48 * cos(t * 1.41 + i)) * unseal - 4.17 * drop,
      (1.42 * cos(a) + 0.39) * unseal,
    )
    node.rotation.set(
      unseal * (0.82 * cos(a) + 0.18 * sin(t)),
      side * (1 + i) * unseal + fall,
      side * (0.97 * unseal + 1.2 * drop),
    )
    node.scale.setScalar(1 - 0.32 * unseal)
  }
}

function setPose(m, pose, g, world) {
  const { t, entry, unseal, rage, charge, relax, burst, drop, fall } = pose
  const lift = sin(PI * ease((g.age - 1.55) / 1.13)) * (pose.cinema ? 1 : 0)
  m.root.position.set(-2.17 * drop, -18.32 * entry - 20.23 * drop, -10 - 3.87 * entry - 2.06 * drop)
  m.frame.position.set(
    0.14 * sin(t * 0.86),
    0.17 * sin(2 * t) + lift * 0.48 + burst * 0.68 + 0.57 * unseal,
    -0.36 * relax,
  )
  m.frame.rotation.set(
    0.019 * cos(t * 1.34) - 0.046 * burst - 0.34 * drop,
    -0.041 * sin(t * 0.78),
    0.017 * sin(t * 1.37) + 0.46 * drop,
  )
  m.skirt.rotation.y = t * 0.29
  turnClock(m, pose)
  ringBell(m, pose)
  m.drive.position.set(0, 6.01 + 0.34 * unseal, -0.67 + 3.14 * unseal - 0.31 * relax)
  m.drive.rotation.set(-0.19, 0.13 * sin(t * 0.73), 0)
  m.drive.scale.setScalar(0.74 + 0.64 * unseal + 0.08 * charge)
  m.halo.scale.setScalar(unseal)
  m.halo.rotation.z = -t * 0.44 - 0.37 * charge
  m.iris.rotation.y = 0.19 * sin(t * 2.3)
  m.rotor.rotation.z = t * 1.84 + 2.13 * charge
  for (let i = 0; i < 3; i++) {
    const node = m.echoes[i]
    node.position.set(4.93 * (i - 1), 6.69 + 0.29 * cos(2.14 * t + 0.83 * i), 5.43 + 0.23 * sin(2.73 * i + t))
    node.rotation.set(-0.32, 0.22 - 0.13 * (i - 1), 0.09 * sin(2.6 * t + 2 * i))
    // A rear or end-on manual view must not hide the truth behind the
    // gear train or swap the left / centre / right tap order.
    if (world.orbit?.changed || world.orbit?.free) {
      const c = world.view.camera
      eye.setFromMatrixColumn(c.matrixWorld, 2)
      aim.setFromMatrixColumn(c.matrixWorld, 0)
      const k = 5.94 / max(0.084, Math.hypot(eye.x, eye.z))
      node.position
        .set(eye.x * k, 6.64 + 4.92 * max(0, eye.y - 0.37), eye.z * k)
        .addScaledVector(aim, 4.93 * (i - 1) + aim.z * 3.17)
      node.quaternion.copy(c.quaternion)
    }
    node.scale.setScalar(g.mask && !g.dead ? 1 + 0.034 * sin(2.28 * t) : 0)
  }
  m.mesh.material.uniforms.beacon.value = g.revealed ? m.nodes.indexOf(m.echoes[g.truth]) : -1
  m.uniforms.heat.value.set(0.086 + 0.11 * rage + 0.32 * charge + 0.33 * burst, g.hurt || 0, unseal)
  const s = pose.strike
  const split = s?.type === 'lance' && !s.dodged && !pose.still
  const first = split ? 0 : g.mask ? m.echoStart : m.hullStart
  const last = unseal ? m.mesh.geometry.index.count : m.hullEnd
  m.mesh.geometry.setDrawRange(first, last - first)
  for (let j = 0; j < m.debris.length; j++) {
    const rail = m.debris[j]
    const u = split ? s.age : 0
    const side = j % 2 ? 1 : -1
    rail.scale.setScalar(split ? 1 - smoothstep(u, 0.57, 0.94) : 0)
    if (!split) continue
    rail.position.set(
      s.x + side * (0.31 + u * (3.21 + j)),
      0.32 + u * (9.71 + j) - 13.1 * u * u,
      10 + (j < 2 ? 1 : -1) * (1.12 + u * 2.51),
    )
    rail.rotation.set(u * (j + 3), side * u * 3.13, side * u * (j + 4))
  }
  m.root.updateWorldMatrix(true, true)
  const visible = fall < 1.99 && entry < 0.992
  m.mesh.visible = m.links.visible = visible
  if (visible) flex(m, pose)
}

export class Leviathan {
  constructor(world) {
    this.world = world
    this.points = [new Vector3(0, 6.2, -7), ...[-1, 0, 1].map((s) => new Vector3(s * 4.93, 6.69, -4.57))]
  }
  point(i = -1) {
    return this.points[i + 1]
  }
  sync(b, dt) {
    const g = b.bell?.boss
    if (!g) {
      this.destroy()
      return
    }
    const { view: v, still } = this.world
    const lite = sceneryLite(v)
    if (this.model && (g !== this.boss || lite !== this.lite)) this.destroy()
    if (!this.model) {
      const parent = this.world.rail || v.scene
      this.boss = g
      this.lite = lite
      this.model = tower(parent, lite)
      rigArms(this.model, lite)
      this.fx = new LeviathanFx(parent, lite)
    }
    const m = this.model
    const cinema = !still && v.preferences?.cinema !== false
    const fall = g.fall || 0
    const attack = g.dead ? null : g.attack
    const strike = g.dead ? null : g.strike
    const pose = {
      t: still ? 0.46 : g.age,
      fall,
      cinema,
      still,
      attack,
      strike,
      drop: smoothstep(fall, 0.49, 1.97),
      entry: cinema ? opening(g.age) : 0,
      unseal: g.phase === 4 ? (cinema ? smoothstep(g.phaseAge, 0.079, 1.28) : 1) : 0,
      burst: cinema ? transition(g) : 0,
      rage: g.phase > 2 ? 1 : g.phase === 2 ? (cinema ? ease(g.phaseAge / 1.18) : 1) : 0,
      charge: progress(attack),
      relax: recoil(strike),
    }
    setPose(m, pose, g, this.world)
    this.points[0]
      .setFromMatrixPosition(m.mark.matrixWorld)
      .lerp(aim.setFromMatrixPosition(m.pupil.matrixWorld), pose.unseal)
    for (let i = 0; i < 3; i++) this.points[i + 1].setFromMatrixPosition(m.echoes[i].matrixWorld)
    this.fx.draw(this, pose)
  }
  destroy() {
    if (!this.model) return
    const { mesh, links, root, uniforms } = this.model
    root.removeFromParent()
    this.fx.destroy()
    mesh.geometry.dispose()
    mesh.material.dispose()
    links.geometry.dispose()
    links.material.dispose()
    links.dispose()
    uniforms.grain?.value.dispose()
    this.model = this.boss = this.fx = null
    this.points[0].set(0, 6.2, -7)
    for (let i = 0; i < 3; i++) this.points[i + 1].set((i - 1) * 4.93, 6.69, -4.57)
  }
}
