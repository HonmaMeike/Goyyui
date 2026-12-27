import { heads } from './arena/catalog.js'
import { chassis } from './fleetCatalog.js'
import { pools } from './fleetGear.js'

export function art(kind, id) {
  const pos =
    id === 'engine'
      ? pools.gun.ids.length + pools.car.ids.length
      : pools[kind].ids.indexOf(id) + (kind === 'car' ? pools.gun.ids.length : 0)
  return `<i class="geArt" aria-hidden="true" style="background-position:${((pos % 4) * 100) / 3}% ${(Math.floor(pos / 4) * 100) / 8}%"></i>`
}

export function carName(s, id) {
  return id === 'engine' ? heads[s.arena.owned.head].name : chassis[id].name
}
export function carArt(s, id) {
  return id === 'engine'
    ? `<i class="ar-unit" data-skin="${s.arena.owned.head}" aria-hidden="true"></i>`
    : art('car', id)
}
