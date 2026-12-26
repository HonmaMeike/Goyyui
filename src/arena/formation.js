import { T, PI, group, vec, Batch, mix, clamp, glow } from '../scene.js'
import { fleetModel } from './convoy.js'
import { equipment } from './manifest.js'
import { heads, types, combat, support } from './catalog.js'
import { locomotive, carriage, flexMain } from './models.js'
import { radius, nose } from './track.js'
const up = vec(0, 1, 0),
  offset = [nose, 2.293, -2.561, -7.366]
export function engineTrain(scene, plan, onRing = false, side = 0, honor = 0) {
  const convoy = group(scene),
    cars = []
  const line = [null, ...plan.cars]
  const kit = plan.convoy && equipment(plan.convoy)
  for (let i = 0; i < line.length; i++) {
    const car = line[i],
      root = group(convoy),
      body = group(root)
    const def = i && !kit && [...combat, ...support].find((c) => c.id === car.id)
    const actual = kit ? fleetModel(body, kit, plan.convoy.cars[i], 0) : null
    const cannon = actual
      ? actual.main
      : i
        ? carriage(body, def, car.gun)
        : locomotive(body, plan.head, plan.rank)
    const spacing = (onRing ? nose : (line.length - 1) * 2.35) - (i ? 5.14 + (i - 1) * 4.7 : 0)
    const eye = group(body, 0, i ? 2.14 : 2.24, 0)
    if (onRing) {
      const a = -(kit ? spacing : offset[i]) / radius
      root.position.set(Math.sin(a) * radius, 0.085, Math.cos(a) * radius)
      root.rotation.y = PI + a
    } else root.position.x = kit ? spacing : offset[i]
    const b = new Batch()
    b.shade(0, 0, i ? 2.742 : 3.586, 1.614, 0.031, 0.86)
    root.add(b.build())
    const marker = new Batch()
    for (const s of [-1, 1])
      marker.box(side ? 0xff6047 : 0x56e6ff, 0, 1.092, s * 1.357, i ? 3.956 : 4.815, 0.086, 0.084)
    if (!i && honor >= 1)
      for (const sign of [-1, 1]) {
        marker.box(0xffc359, 0, 1.294, sign * 1.395, 4.885, 0.137, 0.046)
        for (let k = 0; k < 3; k++)
          marker.box(0xffea97, -2 + k * 0.35, 1.646, sign * 1.395, 0.19, 0.456, 0.064, -0.54)
      }
    body.add(marker.build('light'))
    const glowFX = glow(body, side ? 0xff4522 : 0x78eaff, 0, 1.6, 0, 0.1, 0)
    cars.push({
      root,
      body,
      cannon,
      towers: actual?.towers,
      eye,
      glow: glowFX,
      tip: vec(),
      spot: vec(),
      hit: 0,
      recoil: 0,
    })
  }
  // Both locomotives move toward the same destination on separate tracks.
  function align() {
    for (const row of cars) row.eye.getWorldPosition(row.spot)
  }
  function face(dt, t, focus, hp, shot, soft) {
    for (const [i, c] of cars.entries()) {
      const turret = c.cannon,
        alive = hp[i] > 0
      c.hit = Math.max(0, c.hit - dt * 2.98)
      c.recoil = Math.max(0, c.recoil - dt * 3.2)
      c.body.position.y = alive ? (soft ? 0 : 0.017 * Math.sin(t * 11 + i)) : -0.471
      c.body.rotation.z = alive ? (soft ? 0 : c.hit * 0.053) : -0.103
      c.glow.material.opacity = c.hit * 0.78
      c.glow.scale.setScalar(c.hit * 5 + 0.01)
      const tgt = focus(i)
      if (c.towers)
        for (const gun of c.towers.values()) {
          const here = c.root.worldToLocal(gun.yaw.getWorldPosition(vec()))
          const d = c.root.worldToLocal(tgt.clone()).sub(here)
          gun.yaw.rotation.y = -Math.atan2(d.z, d.x)
          gun.pitch.rotation.z = alive
            ? ['rocket', 'barrage', 'swarm'].includes(gun.id)
              ? 0.48
              : clamp(Math.atan2(d.y - 0.5, Math.hypot(d.z, d.x)), -0.36, 0.57)
            : -0.418
          gun.kick.position.x = -Math.max(0, 1 - (t - gun.last) * 4.8) * (soft ? 0.052 : 0.247)
        }
      if (!turret) continue
      const origin = turret.yaw.getWorldPosition(vec())
      const goal = c.root.worldToLocal(tgt.clone()).sub(c.root.worldToLocal(origin))
      turret.yaw.rotation.y = -Math.atan2(goal.z, goal.x)
      const loft = i ? 0 : [0.011, 0.296, 0.075, 0.091, 0.253, 0.176, 0.011, 0.182][plan.head]
      const tilt = Math.atan2(goal.y - (i ? 0.22 : 0.691), Math.hypot(goal.z, goal.x))
      if (i) {
        turret.pitch.rotation.z = alive ? tilt + 0.068 : -0.418
        turret.kick.position.x = -c.recoil * (soft ? 0.052 : 0.247)
        turret.muzzle.getWorldPosition(c.tip)
      } else {
        const g = types[plan.head],
          age = shot ? shot.age : -1,
          dt = age - g.wind
        const open = clamp(age / g.wind, 0, 1) * clamp(1 - (dt - 0.167) / 0.51, 0, 1)
        turret.pivot.rotation.z = tilt + loft
        flexMain(turret, soft ? 0 : t, open, dt < 0 ? 0 : Math.exp(-7 * dt) * (soft ? 0.143 : 0.59))
        turret.tip.getWorldPosition(c.tip)
      }
    }
  }
  align()
  return { convoy, cars, align, face }
}
