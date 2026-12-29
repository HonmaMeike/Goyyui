import { MathUtils } from 'three'
import { clamp, mix } from '../scene.js'
import { Corridor, landscapes, bank, section, sides } from './switchTerrain.js'
import { frame, length, span, Points, path } from './switchPoints.js'
import { Air } from './switchSky.js'
import { SwitchRig } from './switchRig.js'

const ease = MathUtils.smoothstep
const waiting = 10.8
function distance(t, train) {
  // The cab clears the second arc just after halfway. The rest of the
  // shot gives even a long formation time to cross before combat resumes.
  if (t <= 0.54) {
    const u = t / 0.54
    return mix(-waiting, length, u * u * (1.61 - 0.61 * u))
  }
  const u = (t - 0.54) / 0.46
  return length + (train + 28) * (u + 0.56 * u * u * (1 - u))
}

export class SwitchLine {
  rig = new SwitchRig()
  constructor(world) {
    this.world = world
  }
  get junction() {
    const b = this.world.battle
    return (b.infinitePhase === 'junction' || b.infinitePhase === 'switching') && b.junction
  }
  get active() {
    return !!(this.junction || landscapes[this.world.battle.plan.route])
  }
  enter(j) {
    const { rail, view, cars } = this.world
    this.points = new Points(rail, j.routes)
    this.exits = j.routes.map((id) => new Corridor(rail, id, view.eco))
    this.positions = cars.map((car) => car.root.position.x)
    const head = this.positions[0]
    this.tail = head - this.positions.at(-1)
    this.start = head + waiting + 13
    // Keep the very same sleepers under the player at the start of the shot.
    if (this.road) {
      const x = this.origin - this.world.scroll
      this.road.offset = Math.ceil((head + waiting + 1 - x) / section)
      this.start = x + section * this.road.offset
    } else this.road = new Corridor(rail, j.from || 'yard', view.eco)
    this.held = 0
    this.baseClock = view.clock
    view.ordnance.clear()
    // Flush the short-lived smoke and impact meshes before their next
    // paused update. The old battle clock and flight time stay frozen.
    view.update(2, 0)
    view.clock = this.baseClock
    this.world.round = null
    this.world.effects?.single(null)
  }
  restore() {
    this.world.cars.forEach(({ root }, i) => {
      root.position.set(this.positions[i], 0, 0)
      root.rotation.y = 0
    })
  }
  leave(id) {
    const { world: w } = this
    this.restore()
    this.points.destroy()
    this.road.destroy()
    this.road = null
    for (const road of this.exits) {
      if (road.id === id) this.road = road
      else road.destroy()
    }
    this.origin = w.scroll + this.positions[0] + length - distance(1, this.tail)
    this.exits = this.points = null
    // A skip, a reduced-motion cut and a resize can all bypass the last
    // interpolation frame. Restore the HUD projection in that same draw.
    const { view, box } = w
    if (box)
      view.camera.setViewOffset(
        view.w,
        view.h,
        (view.w - box.width) / 2 - box.left,
        (view.h - box.height) / 2 - box.top,
        view.w,
        view.h,
      )
  }
  pass(j) {
    const w = this.world,
      v = w.view
    if (!this.points) this.enter(j)
    const switching = w.battle.infinitePhase === 'switching'
    const side = switching ? j.side : 0
    const cinema = !w.still && v.preferences?.cinema !== false
    const time = j.time || 0
    const p = switching ? clamp(time / j.duration, 0, 1) : 0
    const t = cinema ? p : 0
    if (!switching) this.held = time
    const elapsed = switching ? this.held + time : time
    const enter = cinema ? ease(elapsed, 0, 0.95) : 1
    const weight = enter * (1 - ease(t, 0.59, 1))
    const head = this.positions[0]
    const d = distance(t, this.tail) + (head + waiting - this.start) * (1 - enter) ** 2
    const pos = path(d, side)
    const x = head - pos.x,
      z = -pos.z
    if (d <= 0 || d >= length + this.tail) this.restore()
    else
      for (let i = 0; i < w.cars.length; i++) {
        const root = w.cars[i].root
        const car = path(d + this.positions[i] - head, side)
        root.position.set(x + car.x, 0, z + car.z)
        root.rotation.y = -car.angle
      }
    frame(w, weight, side, t, head, cinema)
    const points = this.points
    points.root.position.set(x, 0, z)
    points.light(time, side, !cinema)
    this.road.position(v, x, z, -1)
    const clear = t > 0.54
    for (let i = 0; i < 2; i++) {
      const s = sides[i],
        line = this.exits[i]
      line.root.visible = !clear || side === s
      if (line.root.visible) line.position(v, x + span, z + s * bank, 1, s, ease(t, 0.54, 0.64))
    }
    const id = side ? j.routes[side < 0 ? 0 : 1] : ''
    this.air.sync(j.from, id, side ? ease(t, 0.12, 0.6) : 0, this.baseClock + (cinema ? elapsed : 0), true)
    v.odometer = w.scroll + this.start - head + d
  }
  sync(b) {
    const w = this.world,
      v = w.view,
      j = this.junction
    const id = b.plan.route
    this.rig.sync(w, b, v.clock)
    if (this.points && !j) this.leave(id)
    if (j || landscapes[id]) this.air ??= new Air(w)
    if (j) return this.pass(j)
    if (this.road && this.road.id !== id) {
      this.road.destroy()
      this.road = null
    }
    if (!landscapes[id]) {
      this.air?.destroy()
      this.air = null
      return
    }
    if (!this.road) {
      this.road = new Corridor(w.rail, id, v.eco)
      this.origin = w.scroll - section / 2
    }
    this.road.position(v, this.origin - w.scroll, 0)
    this.air.sync(id, id, 1, v.clock, false)
  }
  destroy() {
    if (this.points) this.leave('')
    this.road?.destroy()
    this.rig.destroy()
    this.air?.destroy()
  }
}
