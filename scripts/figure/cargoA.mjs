import { at } from './cargoALab.mjs'
import { aid, wrench, lantern, bread, crystal, coil, parcel, bird, scope } from './cargoATown.mjs'

import { buoy, octopus, sextant, pick, beacon, dish, rope } from './cargoATrail.mjs'
import { pup, vane, shield, aurora, mallet, spade, welder } from './cargoAField.mjs'
const models = {
  3: aid,
  4: wrench,
  5: lantern,
  6: bread,
  7: crystal,
  8: coil,
  9: parcel,
  10: bird,
  11: scope,
  13: buoy,
  14: octopus,
  15: sextant,
  16: pick,
  17: beacon,
  18: dish,
  19: rope,
  20: pup,
  21: vane,
  22: shield,
  23: aurora,
  24: mallet,
  25: spade,
  26: welder,
}

export function cargoA(holder, id) {
  // Cheng Ye's shield is already attached to the relay jacket.
  if (id === 1) return
  const build = models[id]
  if (!build) return
  const miniature = at(holder)
  miniature.scale.setScalar(0.001)
  build(miniature)
}
