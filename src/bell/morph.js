import { Mechanism, ease } from './morphForge.js'
import { transformHead } from './morphHeads.js'
import { deploy, cable } from './morphCars.js'
import { sceneryLite } from './harborLight.js'

const reduced = (view) => sceneryLite(view)

// One model is enough for a rotating stand. In combat the whole train
// shares these same banks. Rebuild with the convoy when the roster changes.
export class MorphRig {
  constructor(world) {
    this.world = world
    this.reset()
  }
  reset() {
    const { view, rail, cars, state } = this.world
    const lite = reduced(view)
    this.awake?.destroy()
    this.docked?.destroy()
    this.bus?.destroy()
    this.ready = false
    this.awake = new Mechanism(rail, lite)
    this.docked = new Mechanism(rail, lite)
    this.bus = new Mechanism(rail, lite)
    this.head = cars.find((car) => car.main)?.main.index ?? state?.arena?.owned?.head
    this.next = 0
  }
  prepareHead(head) {
    const { cars } = this.world
    cars.forEach((car, i) => {
      if (car.main) transformHead(this.awake, car)
      cable(this.bus, car, cars[i + 1], i, cars.length, this.head ?? head)
    })
    this.awake.seal()
    this.bus.seal()
    this.ready = true
  }
  // At sea build one set of landing gear per approach frame. A resumed
  // siege or a single-car stand can request the full pose immediately.
  prepareDock(all) {
    const { cars } = this.world
    if (this.next >= cars.length) return
    do {
      const car = cars[this.next++]
      deploy(this.docked, car, !car.main || cars.length === 1)
    } while (all && this.next < cars.length)
    if (this.next === cars.length) this.docked.seal()
  }
  sync({ time = 0, anchor = 0, age = -1, head = 0, quiet = false }) {
    if (!this.world) return
    if (this.awake.lite !== reduced(this.world.view)) this.reset()
    if (anchor > 0 || this.world.battle?.bell) this.prepareDock(anchor > 0)
    if (!this.ready && age >= 0 && age < 10) this.prepareHead(head)
    const release = Math.min(ease(0, 1.2, age), ease(10, 9.3, age))
    const clock = quiet || this.world.still ? 0 : time
    const low = quiet || this.awake.lite || this.world.view?.preferences?.sparks === false
    this.awake.pose(release, clock, low, anchor)
    this.bus.pose(release, clock, low, anchor)
    this.docked.pose(anchor, clock, low)
  }
  destroy() {
    this.awake.destroy()
    this.docked.destroy()
    this.bus.destroy()
    this.world = null
  }
}
