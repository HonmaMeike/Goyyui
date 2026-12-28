// Rigid bodies on authored Blender pivots. Both mesh tiers preserve the
// same sight points, so hits stay on a moving wing, leg or cannon.
import { T, group, vec, clamp, PI, rand } from '../scene.js'
import { fitStock, detachStock } from '../foundry.js'
import { giants, wounded } from './catalog.js'
import { poseGiant } from './motion.js'
import { frameSight } from './framing.js'
import { aimAt } from './siege.js'

const { sin, cos, max } = Math
const sat = (x) => clamp(x, 0, 1)
const ease = (x) => x * x * (3 - 2 * x)
const curve = (x) => ease(sat(x))
const gleam = 0xff9358
export function stageAt(b) {
  const r = b?.ride
  return !r?.storm ? 0 : r.chapter === 2 ? 5.2 : r.chapter === 4 ? 7.4 : 0
}
export function giantCamera(w, b, rect, f) {
  const start = stageAt(b)
  if (!start || w.orbit.free || w.orbit.lens || w.range) return
  const t = b.time - start
  const still = w.still || !b.s.tempest.fx.cinema
  const fade = curve(t + 1.35) * (1 - curve(((w.giant?.dead || 0) - 0.7) * 0.69))
  if (!fade) return
  const v = w.view
  const pos = v.camera.position.clone(),
    dir = v.camera.getWorldDirection(vec())
  const wide = v.w > v.h
  const cast = b.drive.cast?.age
  const dramatic = still
    ? 0
    : cast !== undefined
      ? sin(PI * sat(cast / 1.48))
      : sin(PI * sat((t + 0.24) / 2.4))
  // Wheel, arrow keys, right drag and pinch change the relative pose
  // without entering free camera. Keep it through the whole encounter.
  const pose = w.orbit.pose
  const yaw = (wide ? 0.34 : 0.21) + (still ? 0 : 0.11 * sin(t * 0.63)) + dramatic * 0.165 + pose.yaw
  const pitch = clamp((wide ? 0.49 : 0.61) - dramatic * 0.133 + pose.tilt, 0.26, 1.36)
  const span = [16.8, 18, 14.9, 16.2, 16.6, 17.8][b.ride.storm.id]
  const base =
    max(17.6, (span * f) / rect.width, ((wide ? 13.2 : rect.height < 260 ? 17.7 : 14.5) * f) / rect.height) *
    (1 - dramatic * 0.074)
  const distance = max(12.5, base * pose.zoom)
  const target = vec(wide ? 0.12 : 0, 2.84 + dramatic * 0.46, -3.8 - dramatic * 1.03)
  if (wide) {
    const shift = ((distance * rect.width) / f) * 0.117
    target.x -= shift * cos(yaw)
    target.z += shift * sin(yaw)
  } else {
    // The portrait sight spans the screen. Translate along the camera's
    // local up axis to leave space for it on short and split displays.
    const pixels = clamp(99 - rect.height * 0.16, 12, rect.height * 0.199)
    const up = vec(-sin(yaw) * sin(pitch), cos(pitch), -cos(yaw) * sin(pitch))
    target.addScaledVector(up, (pixels * distance) / f)
  }
  const offset = vec(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)).multiplyScalar(distance)
  const focus = pos.clone().addScaledVector(dir, distance).lerp(target, fade)
  const eye = pos.lerp(target.clone().add(offset), fade)
  if (!still && v.shake) {
    eye.x += v.shake * sin(b.time * 113)
    eye.y += v.shake * sin(b.time * 83)
  }
  v.camera.position.copy(eye)
  v.camera.lookAt(focus)
  v.camera.updateMatrixWorld()
  v.scene.fog.density = Math.min(0.014, 0.4 / distance)
}

export class Giant {
  constructor(world, b) {
    this.world = world
    this.ride = b.ride
    this.id = this.ride.storm.id
    this.def = giants[this.id]
    this.root = group(world.rail)
    this.rig = fitStock(this.root, 'giant-' + this.def.id, 12.7)
    const j = this.rig.joints
    this.nodes = [j.SightA, j.SightB, j.Eye]
    this.points = this.nodes.map(() => vec())
    this.bound = vec()
    this.dead = 0
    this.hit = 0
    const m = new T.MeshBasicMaterial({
      color: 0x061225,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    })
    this.shadow = new T.Mesh(new T.CircleGeometry(1, 32), m)
    this.shadow.rotation.x = -PI / 2
    this.shadow.scale.set(4.6, 2.8, 1)
    this.root.add(this.shadow)
    this.sparks = 0
    this.projected = []
  }
  update(b, dt) {
    const g = b.siege,
      e = g?.e,
      w = this.world,
      v = w.view
    const time = b.time - stageAt(b)
    const rise = curve((time + 0.33) / 1.48)
    const still = w.still || !b.s.tempest.fx.cinema
    const t = still ? 0.25 : (g?.step ?? 0)
    const power = e?.mark ? 1 - sat(e.wait / 1.85) : 0
    if (g && e.hp <= 0) this.dead += dt
    const down = curve(this.dead / 1.75)
    this.hit = max(0, this.hit - dt * 3.2)
    const blink = e?.flash ?? 0
    const frame = this.rig.frame,
      j = this.rig.joints
    const enter = still ? 0 : 1 - rise
    const fleeing = g?.fleeing
    this.root.visible = this.dead < 2.2
    this.root.position.set(e?.x ?? 0, 0, e?.z ?? -7.4)
    frame.visible = true
    if (!this.root.visible) return
    this.shadow.material.opacity = 0.41 * (1 - down) * rise
    this.rig.pressure = power * 0.66 + blink * 4 + (g?.phase === 2 ? 0.35 : 0)
    const step = sin(t * 4.24)
    const y = (e?.y ?? 3.3) + (this.id === 1 || this.id === 5 ? 0 : 0.085 * step)
    let offset = 0,
      lift = 0,
      turn = 0
    if (this.id === 0) {
      lift = -enter * 2.31
      turn = 0.1 * enter
    }
    if (this.id === 1) {
      lift = enter * 6.4 - (wounded(g?.scar, 1) ? 1.75 : 0)
      offset = enter * -12
      turn = enter * 1.44
    }
    if (this.id === 2) {
      lift = -enter * 7.2
      turn = -0.21 * enter
    }
    if (this.id === 3) {
      lift = enter * 6.8
      turn = enter * 0.24
    }
    if (this.id === 4) {
      offset = enter * 16
      turn = -enter * 0.7
    }
    if (this.id === 5) {
      lift = enter * 7.6
      turn = 2 * PI * enter
    }
    frame.position.set(
      offset + (fleeing ? -down * 16 : 0),
      y + lift - (fleeing ? 0 : down * 7.3),
      enter * -1.4 - down * 3.6 + (this.id === 1 && e?.mark && g.attack === 1 ? power * 1.72 : 0),
    )
    frame.rotation.set(down * 0.13, turn - 0.076 * (e?.x || 0), 0)
    poseGiant(j, this.id, t, g || { scar: this.ride.storm.scar }, rise, power, fleeing ? 0 : down, this.hit)
    if (this.dead > 1.5) frame.scale.setScalar(1 - curve((this.dead - 1.5) / 0.7))
    this.projected = this.nodes.map((node, i) => {
      const p = node.getWorldPosition(this.points[i])
      return v.project(p.x, p.y, p.z)
    })
    if (!e || e.hp <= 0) return
    if (
      g.intro <= 0 &&
      w.sight &&
      !w.orbit.free &&
      !w.orbit.changed &&
      !w.range &&
      frameSight(v.camera, w.sight, this.points, this.projected)
    )
      this.projected = this.points.map((p) => v.project(p.x, p.y, p.z))
    w.targetScreen.set(e.id, this.projected[2])
    if (w.still || !dt || !b.s.tempest.fx.sparks || v.powerSave) return
    this.sparks -= dt
    if (this.sparks <= 0) {
      this.sparks = 0.096
      for (let i = 0; i < 2; i++)
        if (wounded(g.scar, i)) {
          const p = (i ? j.NodeB : j.NodeA).getWorldPosition(vec())
          v.particle(p.x, p.y, p.z, rand(-2, -0.46), rand(0.9, 2.9), 0.24, 0x645462, 0.48, 0.88, 0, true)
          v.particle(p.x, p.y + 0.18, p.z, rand(-0.9, 0.4), rand(1.1, 3.4), 0.16, gleam, 0.14, 0.37, 0.37)
        }
      if (this.id === 2 || this.id === 4 || (this.id === 0 && enter > 0))
        for (let i = 0; i < 4; i++)
          v.particle(
            e.x + rand(-3.9, 3.9),
            0.08,
            e.z + rand(-2, 2),
            -5,
            rand(1.3, 4),
            -1,
            0x815740,
            0.59,
            0.68,
            2,
            true,
          )
    }
  }
  aim(x, y) {
    const b = this.world.battle
    if (!b.siege || b.siege.e.hp <= 0 || this.dead) return false
    const picks = this.projected.map((p, i) => ({ i, dist: Math.hypot(p.x - x, p.y - y) }))
    const near = picks
      .filter((p) => p.dist < 39 && !wounded(b.siege.scar, p.i) && (b.siege.final || p.i !== 2))
      .sort((a, c) => a.dist - c.dist)[0]
    return !!near && aimAt(b, near.i)
  }
  dispose() {
    this.root.removeFromParent()
    this.shadow.material.dispose()
    detachStock(this.root)
  }
}
export function puppet(w, b, dt) {
  const when = stageAt(b)
  if (w.giant && (!when || w.giant.ride !== b.ride)) {
    w.giant.dispose()
    w.giant = null
  }
  if (!when || b.time < when - (b.ride.storm.id === 0 ? 2.15 : 0.55)) return
  w.giant ??= new Giant(w, b)
  w.giant.update(b, dt)
}
export const impactPoint = (world, e) =>
  e?.breaker && world.tideStage && world.battle.tide?.boss
    ? world.tideStage.breaker.point(world.battle.tide.boss.target)
    : e?.giant !== undefined && world.giant?.ride === world.battle.ride
      ? world.giant.points[world.battle.siege.aim]
      : e
