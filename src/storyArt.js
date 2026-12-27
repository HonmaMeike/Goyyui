import { armament, trainModel } from './fleetModels.js'
import { fitStock } from './foundry.js'
import { locomotive } from './arena/models.js'
import { Batch, group, vec, clamp } from './scene.js'
import { fleetModel } from './arena/convoy.js'
import { drawVolley } from './fleetWorld.js'
import { StoryTrain } from './storyTrain.js'

// Rush has a fixed formation and never draws equipment from the player's fleet.
export function rescueCar(scene, type) {
  if (type === 'loco') {
    const body = group(scene)
    return { body, type, t: 0, main: locomotive(body, 0) }
  }
  if (type === 'coach') {
    const body = group(scene)
    const rig = fitStock(body, 'car-cargo', 4.28)
    rig.joints.Roof.visible = false // the rescue coil occupies the roof
    return { body, type }
  }
  const id = type === 'ice' ? 'sprayer' : 'guard'
  const { root: body, towers } = trainModel(
    scene,
    { id, lv: 1, mounts: [{ gun: type === 'ice' ? 'frost' : 'burst', op: 1 }] },
    0,
  )
  return { body, type, mount: towers.get(id + '-0'), t: 0 }
}

export function pointSupport(mount, target, clock) {
  const start = mount.pitch.getWorldPosition(vec())
  const delta = target.clone().sub(start)
  mount.yaw.rotation.y = Math.atan2(-delta.z, delta.x)
  mount.pitch.rotation.z = clamp(Math.atan2(delta.y, Math.hypot(delta.x, delta.z)), -0.26, 0.56)
  mount.last = clock
  return mount.muzzle.getWorldPosition(vec())
}

// Story equipment attaches to the outer rail and nose. The permanent roof
// sockets, their operators and the locomotive charm remain untouched.
export function attachSupport(cars, type, i) {
  const car = cars[1 + (i % (cars.length - 1))]
  const side = i < cars.length - 1 ? 1 : -1
  const x = i < 2 * (cars.length - 1) ? -0.84 : 0.84
  const base = new Batch()
  base.box(0x233249, x, 1.581, side * 1.556, 1.11, 0.167, 1.425)
  base.box(0x718799, x, 1.451, side * 1.393, 0.637, 0.244, 1.126)
  car.body.add(base.build())
  const mount = armament(
    car.body,
    type === 'ice' ? 'frost' : 'burst',
    x,
    1.671,
    side * 1.946,
    0.671,
    null,
    -side * 1.16,
    1,
  )
  return { body: car.body, mount, type, t: 0 }
}

export function mountTrain(game, fleet) {
  const world = { view: game.view, towers: new Map(), lastAudio: -1, still: true }
  game.roofMounts = world.towers
  game.cars = fleet.cars.map((c, i) => {
    const { root, towers, main } = fleetModel(game.view.scene, fleet, c, 0)
    for (const [key, mount] of towers) world.towers.set(key, mount)
    const car = { body: root, type: i ? c.id : 'loco', t: 0 }
    if (!i) {
      car.main = main
    }
    return car
  })
  game.support = game.state.cars.slice(2).map((type, i) => attachSupport(game.cars, type, i))
  return new StoryTrain(game, fleet, (data) => drawVolley(world, data))
}
