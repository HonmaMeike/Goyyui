// Shared by the depot, supply rolls, combat snapshots and portable saves.
import { combat } from './arena/catalog.js'
import { chassis, weapons, sockets } from './fleetCatalog.js'

export const trainLimit = 8
export const ownedCars = (s) => (s.reserve?.length ? s.cars.concat(s.reserve) : s.cars)
export const allowedGuns = (id) => combat.find((c) => c.id === id)?.allowed ?? []
export const fits = (id, gun) => allowedGuns(id).includes(gun)
export const gunCar = (gun) => combat.find((c) => c.allowed.includes(gun))?.id
export const capacityOf = (id, lv) => (allowedGuns(id).length ? sockets(lv) : 0)
export const availableGun = (s, id) => allowedGuns(id).find((g) => s.lab[g]) ?? null
export function fitLabel(id) {
  if (id === 'engine') return '车头 · 仅限一门专属主炮'
  const allowed = allowedGuns(id)
  return allowed.length
    ? '战斗 · ' + allowed.map((g) => weapons[g].name).join('、')
    : '辅助 · ' + chassis[id].trait + ' · 无炮位'
}
export const armed = (cars) => cars.some((c) => c.mounts.some((m) => fits(c.id, m.gun)))
export function park(c) {
  return { ...c, work: null, mounts: c.mounts.map((m) => ({ ...m, op: null })) }
}
// Places are physical, never clones. Crew from a detached car return to
// the passenger roster. The level and fittings remain bound to its ID.
export function switchCar(s, incoming, outgoing = null) {
  const index = s.reserve.findIndex((c) => c.id === incoming)
  const pos = s.cars.findIndex((c) => c.id === outgoing)
  if ((incoming !== null && index < 0) || (outgoing !== null && pos < 1)) return false
  if (index < 0 && pos < 1) return false
  const cars = s.cars.slice(),
    reserve = s.reserve.slice()
  const add = index < 0 ? [] : reserve.splice(index, 1)
  if (pos >= 1) reserve.push(park(cars.splice(pos, 1, ...add)[0]))
  else cars.push(...add)
  if (cars.length < 3 || cars.length > trainLimit || !armed(cars)) return false
  s.cars = cars
  s.reserve = reserve
  return true
}
