import { pools } from './fleetGear.js'

export function art(kind, id) {
  const pos =
    id === 'engine'
      ? pools.gun.ids.length + pools.car.ids.length
      : pools[kind].ids.indexOf(id) + (kind === 'car' ? pools.gun.ids.length : 0)
  return `<i class="geArt" aria-hidden="true" style="background-position:${((pos % 4) * 100) / 3}% ${(Math.floor(pos / 4) * 100) / 7}%"></i>`
}
