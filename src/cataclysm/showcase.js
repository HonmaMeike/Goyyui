import { vec, clamp } from '../scene.js'
import { poseGiant } from './motion.js'
import { bossArt } from './strikes.js'
import { debris } from './artillery.js'
import { celestial } from './fireworks.js'
import { giants, strikeCount, strikeInterval } from './catalog.js'

const unit = (t) => clamp(t, 0, 1)
const armature = (room) => room.rig.joints

export function displayPose(room) {
  const j = armature(room)
  const id = room.item.k
  const attack = room.event?.startsWith('warning') ? Number(room.event.at(-1)) : -1
  const ruin = room.event === 'destroy'
  const elapsed = room.time
  const tick = room.soft ? 0 : room.clock || 0
  const power = attack < 0 ? 0 : unit(elapsed) * unit((1.33 - elapsed) * 3)
  const mark = power > 0
  const recoil = attack < 0 ? 0 : unit(1 - Math.abs(elapsed - 1.13) * 5)
  const level = ruin ? (elapsed > 1.63 ? 3 : elapsed > 0.51 ? 1 : 0) : 0
  const pose = { attack, e: { mark }, scar: level, phase: attack === 2 ? 2 : 1 }
  const shock = ruin ? unit(1 - Math.abs(elapsed - 1.73) * 2.3) : 0
  room.rig.pressure = power + recoil
  poseGiant(j, id, tick, pose, 1, power, room.soft ? 0 : shock, recoil)
}

export function exhibitFX(room, g) {
  const { item, event: action, time: t, soft } = room
  if (!item || !action) return
  if (action === 'awaken') {
    if (t > 3.1 || !room.muzzle) return
    const tip = room.muzzle.getWorldPosition(vec())
    celestial(g, item.k, t, tip, room.target, vec(0, 2, 0), soft)
    return
  }
  if (item.kind !== 'giant') return
  const j = armature(room)
  const k = item.k
  const cols = giants[k]
  if (action === 'roar') {
    const eye = j.Eye.getWorldPosition(vec())
    const power = unit(t * 3) * unit(2 - t)
    g.glow(eye, cols.glow, power * 2.4)
    if (!soft && power > 0)
      for (let i = 0; i < 3; i++) {
        const f = (t * 1.5 + i / 3) % 1
        g.field.disk(6, vec(0, 0.26, 0), cols.color, 2.95 * f, power * (1 - f), 0, f)
      }
    return
  }
  if (action === 'destroy') {
    for (const [i, node] of [j.SightA, j.SightB].entries()) {
      const age = t - (i ? 1.63 : 0.51)
      const from = node.getWorldPosition(vec())
      if (age < 0) g.field.plate(1, from, cols.glow, 1.4, 1.4, 0.86, 0.22, t)
      else if (age < 1.1 && !soft) debris(g, { from, ink: cols.color }, age, unit(1 - age / 1.1))
    }
    return
  }
  const i = Number(action.at(-1))
  const from = [j.SightA, j.SightB, j.Eye][i].getWorldPosition(vec())
  const to = vec(-2.4, 1.1, 4.85)
  if (t < 1) {
    g.field.plate(1, from, cols.color, 1.75, 1.75, 0.93, 0.35, t)
    g.glow(from, cols.glow, 1.78 * t)
    g.field.disk(6, to, 0xff6445, 1.65, 0.72, t)
  }
  // Use the same projectile display function as the actual encounter.
  const n = strikeCount(k, i)
  for (let shot = 0; shot < n; shot++) {
    const age = t - 1 - strikeInterval * shot
    if (age >= 0 && age <= 0.88) {
      const end = to.clone()
      end.x += shot * 0.86
      bossArt(g, { id: k, i, n: shot, from, to: end, ink: cols.color }, age, soft)
    }
  }
}
