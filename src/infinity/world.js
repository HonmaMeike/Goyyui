import { MathUtils, Quaternion, Vector3 } from 'three'
import { EclipseArt } from './eclipseArt.js'
import { Resonance } from './resonance.js'
import { SwitchLine } from './switchLine.js'

// A wave replaces Expedition, not the renderer or the sound mixer. Keep the
// selection cue playing through the switch and the crowd's instance pools warm.
export class InfinityStage {
  constructor(world) {
    this.world = world
    this.line = new SwitchLine(world)
    this.eclipse = new EclipseArt(world)
    this.resonance = new Resonance(world)
  }
  event(key, data, b) {
    this.eclipse.event(key, data, b)
    this.resonance.event(key, data, b)
  }
  sync(b, dt) {
    this.eclipse.sync(b, dt)
    this.resonance.sync(b, dt)
    const g = b.eclipse
    // The opening fly-in and the detached wings during collapse are scenery.
    if (!g || g.dead || g.e.hp <= 0 || !b.enemies.includes(g.e)) return
    const { x, y, z } = this.eclipse.core
    const p = this.world.view.project(x, y, z)
    if (p.visible) this.world.targetScreen.set(g.e.id, p)
  }
  destroy() {
    this.line.destroy()
    this.eclipse.destroy()
    this.resonance.destroy()
  }
}

const before = new Vector3()
const rotation = new Quaternion()

export function eclipseCamera(world, boss, rect, f) {
  const { view, still, orbit } = world
  if (orbit.free || orbit.lens) return
  const pose = orbit.pose
  const tall = rect.height > rect.width
  const yaw = (tall ? -0.07 : -0.2) + pose.yaw
  const pitch = MathUtils.clamp((tall ? 0.53 : 0.32) + pose.tilt, 0.16, 1.42)
  const branch = !tall && boss.boss && boss.boss !== 'eclipse'
  const base = Math.max(16, (16.7 * f) / rect.width, ((branch ? 16.4 : 14.5) * f) / rect.height)
  const distance = Math.max(12, base * pose.zoom)
  const flat = Math.cos(pitch) * distance
  const cinema = !still && view.preferences?.cinema !== false
  const enter = cinema ? MathUtils.smoothstep(boss.age, 0, 1.12) : 1
  const leave = cinema ? MathUtils.smoothstep(boss.fall || 0, 0.76, 1.64) : 0
  const weight = enter * (1 - leave)
  if (!weight) return
  const camera = view.camera
  before.copy(camera.position)
  rotation.copy(camera.quaternion)
  view.aim(0, branch ? 4.15 : 3.4, -5, Math.sin(yaw) * flat, Math.sin(pitch) * distance, Math.cos(yaw) * flat)
  if (weight < 1) {
    camera.position.lerp(before, 1 - weight)
    camera.quaternion.slerp(rotation, 1 - weight)
    camera.updateMatrixWorld()
  }
}
