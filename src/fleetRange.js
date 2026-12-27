import { gunCar } from './loadout.js'
import { Batch, group, PI } from './scene.js'
import { trainModel, disposeCar } from './fleetModels.js'
import { fireVolley } from './fleetBattle.js'
import { landShots } from './ballistics.js'
import { weapons } from './fleetCatalog.js'
import { audio } from './audio.js'

// A detached, repeatable exercise. No profile, currency, stage or battle
// timers are available here. The gun uses the normal targeting and hit code.
function targets(parent) {
  const b = new Batch(),
    l = new Batch()
  b.cyl(0x151f2f, 9.7, -0.43, 0, 3.98, 4.14, 0.54, 48)
  b.cyl(0x344256, 9.7, -0.119, 0, 3.85, 3.92, 0.12, 48)
  l.cyl(0xdb6365, 9.7, -0.089, 0, 3.76, 3.79, 0.08, 48)
  b.cyl(0x172734, 9.7, -0.043, 0, 3.67, 3.69, 0.06, 48)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    l.box(
      i % 4 ? 0x596c86 : 0xff9081,
      9.7 + 3.45 * Math.cos(a),
      0,
      3.45 * Math.sin(a),
      0.21,
      0.06,
      0.06,
      0,
      -a,
    )
  }
  for (const z of [-1.4, 1.4]) {
    b.box(0x364862, 5, -0.42, z, 6, 0.132, 0.37)
    for (let i = 0; i < 6; i++) l.box(0xffcd6f, 3.2 + i * 0.52, -0.32, z, 0.25, 0.05, 0.28, 0, 0.42)
  }
  parent.add(b.build(), l.build('light'))
  return [
    ['brute', 8.42, 1.31, 0.52],
    ['fly', 10.83, 3.93, -1.73],
    ['fly', 10.95, 2.58, 2.16],
    ['bug', 9.77, 1.03, -2.69],
    ['bug', 12.68, 1.04, -0.05],
    ['fly', 7.23, 3.44, -1.61],
  ].map(([kind, x, y, z], i) => {
    const node = group(parent, x, y, z),
      metal = new Batch(),
      lamp = new Batch()
    const size = i ? 0.59 : 1
    metal.cyl(0x445470, 0, 0, 0, size * 0.93, size, 0.79, 10)
    metal.cyl(0x161f2a, 0, 0, 0, size * 1.03, size * 1.06, 0.43, 10)
    lamp.cyl(0xff6457, 0, 0, 0, size * 1.07, size * 1.08, 0.16, 10)
    metal.cyl(0xebe0c6, 0, 0.46, 0, size * 0.65, size * 0.88, 0.26, 10)
    lamp.cyl(0xff5d54, 0, 0.61, 0, size * 0.41, size * 0.44, 0.09, 10)
    for (const s of [-1, 1]) {
      const arm = kind === 'fly' ? 1.68 : 0.87
      metal.box(0x273342, 0, -0.02, s * arm * size, 0.48, 0.25, arm * size, 0, 0, 0.19 * s)
      lamp.box(0xffbaa1, 0, 0.08, s * arm * 1.36 * size, 0.54, 0.13, 0.17)
    }
    node.add(metal.build(), lamp.build('light'))
    return { node, id: i + 1, kind, x, y, z, base: y, max: 1e6, hp: 1e6, age: 1, flash: 0 }
  })
}
export class ShootingRange {
  constructor(view, pad, gun, drawVolley) {
    this.view = view
    this.root = group(pad)
    this.enemies = targets(this.root)
    this.drawVolley = drawVolley
    this.change(gun)
  }
  change({ gun, mod }) {
    if (gun === this.gun && mod === this.mod) return
    this.view.ordnance.clear()
    if (gun !== this.gun) {
      if (this.model) disposeCar(this.model)
      this.model = trainModel(this.root, { id: gunCar(gun), lv: 1, mounts: [{ gun, op: null }] }, 0)
    }
    this.gun = gun
    this.mod = mod
    this.towers = this.model.towers
    this.t = { key: gunCar(gun) + '-0', gun, hit: weapons[gun].hit, mod }
    this.control = { last: -1, streak: 0 }
    this.target = this.enemies[gun === 'flak' ? 1 : 0]
    this.focus = this.target.id
    this.inFlight = []
    this.time = this.hits = this.shots = this.damage = 0
    this.wait = 0.11
    for (const e of this.enemies) Object.assign(e, { flash: 0, burn: 0, flame: 0, slow: 0, incoming: 0 })
  }
  hurt(e, amount) {
    this.damage += amount
    e.flash = 0.18
    this.hits++
    return amount
  }
  notify(event, data) {
    if (event === 'fire') {
      this.drawVolley(this, data)
      this.shots++
    }
    if (event === 'volleyHit' && this.gun === 'rocket') audio.fx('boom')
  }
  tick(dt) {
    const v = this.view
    this.time += dt
    v.update(dt)
    landShots(this, dt)
    this.wait -= dt
    if (this.wait <= 0) {
      fireVolley(this, this.t, this.target, this.control)
      this.wait += weapons[this.gun].cd
    }
    for (const e of this.enemies) {
      e.flash = Math.max(0, e.flash - dt)
      e.slow = Math.max(0, e.slow - dt)
      if (e.burn > 0) {
        this.damage += e.flame * Math.min(e.burn, dt)
        e.burn = Math.max(0, e.burn - dt)
      }
      const twitch = e.flash / 0.18
      e.y = e.base + (v.ordnance.reduced ? 0 : Math.sin(e.id + this.time * 2.7) * 0.13)
      e.node.position.set(e.x + twitch * 0.23, e.y, e.z)
      e.node.rotation.z = -twitch * 0.23
      e.node.rotation.y = this.time * 0.27
    }
    const tower = this.towers.get(this.t.key)
    tower.kick.position.x = -0.26 * Math.max(0, 1 - (v.clock - tower.last) / 0.22)
  }
  aim(r, f) {
    const portrait = r.width < r.height * 1.24
    const dist = Math.max(
      13,
      f * Math.max((portrait ? 14.8 : 17.2) / r.width, (portrait ? 14.9 : 9.66) / r.height),
    )
    if (portrait) this.view.aim(4.47, 1.93, 0, -0.624 * dist, 0.536 * dist, 0.569 * dist)
    else this.view.aim(4.36, 2.68, 0, 0.182 * dist, 0.38 * dist, 0.907 * dist)
  }
  info() {
    return {
      gun: this.gun,
      mod: this.mod,
      shots: this.shots,
      hits: this.hits,
      damage: this.damage,
      time: this.time,
      wait: this.wait,
    }
  }
  destroy() {
    this.view.ordnance.clear()
    disposeCar(this)
  }
}
