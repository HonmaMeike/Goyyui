import { gauge, kitten, controller, lamp } from './cargoBWorkshop.mjs'
import { watering, herbal, mushroom, nest, honey, sprout, cactus } from './cargoBGarden.mjs'
import { bird, fan, balloon, paperPlane, flags, pinwheel, sheep } from './cargoBPageant.mjs'
import { carafe, sheriff, ammonite, geode } from './cargoBDesert.mjs'

const castings = [
  gauge,
  kitten,
  (g) => controller(g),
  bird,
  lamp,
  watering,
  herbal,
  mushroom,
  nest,
  honey,
  (g) => sprout(g),
  fan,
  (g) => sprout(g, true),
  balloon,
  paperPlane,
  flags,
  pinwheel,
  sheep,
  (g) => controller(g, true),
  bird,
  bird,
  cactus,
  carafe,
  sheriff,
  ammonite,
  geode,
]

export function cargoB(holder, id) {
  const build = castings[id - 27]
  if (!build) throw new RangeError('Unknown passenger accessory ' + id)
  build(holder, id)
}
