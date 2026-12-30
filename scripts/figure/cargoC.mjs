import { set } from './cargoClay.mjs'
import { show } from './cargoConcert.mjs'
import { workshop } from './cargoCircuit.mjs'
import { festival } from './cargoCelebration.mjs'
export function cargoC(holder, id) {
  const sculpt = show[id] || workshop[id] || festival[id]
  if (sculpt) sculpt(set(holder))
  else if (id !== 77) throw Error('Unknown souvenir ' + id)
}
