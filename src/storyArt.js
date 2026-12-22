import { Batch, group, place, PI } from './scene.js'
import { trainModel } from './fleetModels.js'
import { drawVolley } from './fleetWorld.js'
import { StoryTrain } from './storyTrain.js'

// Story equipment attaches to the outer rail and nose. The permanent roof
// sockets, their operators and the locomotive charm remain untouched.
function cannon(body, x, y, z, color, size) {
  const head = group(body, x, y, z)
  head.scale.setScalar(size)
  const metal = new Batch()
  metal.cyl(0x243041, 0, 0.18, 0, 0.43, 0.52, 0.37, 10)
  metal.box(color, -0.07, 0.48, 0, 0.84, 0.52, 0.9)
  metal.box(0x28313c, 0.12, 0.68, 0, 0.56, 0.26, 0.58)
  metal.cyl(0x192331, 0.83, 0.55, 0, 0.15, 0.2, 1.16, 8, PI / 2)
  metal.cyl(color, 1.34, 0.55, 0, 0.21, 0.21, 0.24, 8, PI / 2)
  place(head, metal.build())
  return head
}
export function attachSupport(cars, type, i) {
  const car = cars[1 + (i % (cars.length - 1))]
  const side = i < cars.length - 1 ? 1 : -1
  const x = i < 2 * (cars.length - 1) ? -0.84 : 0.84
  const tower = cannon(car.body, x, 1.66, side * 1.38, type === 'ice' ? 0x7affff : 0xff9347, 0.71)
  tower.rotation.y = -side * 1.16
  return { body: car.body, tower, type, t: 0 }
}

export function mountTrain(game, fleet) {
  const world = { view: game.view, towers: new Map(), lastAudio: -1, still: true }
  game.roofMounts = world.towers
  game.cars = fleet.cars.map((c, i) => {
    const { root, towers } = trainModel(
      game.view.scene,
      c,
      0,
      fleet.charm,
      fleet.engineering.refits[c.id],
      fleet.lab,
      fleet.hunt.rigs,
    )
    for (const [key, mount] of towers) world.towers.set(key, mount)
    const car = { body: root, type: i ? c.id : 'loco', t: 0 }
    if (!i) car.tower = cannon(root, 2.45, 2.39, 0, 0xffc655, 1)
    return car
  })
  game.support = game.state.cars.slice(2).map((type, i) => attachSupport(game.cars, type, i))
  return new StoryTrain(game, fleet, (data) => drawVolley(world, data))
}
