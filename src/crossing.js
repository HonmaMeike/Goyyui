import { clearCrossing } from './lineBattle.js'

// Hand off the same crew and equipment without recharging them. The roadway
// uses a shared pool, whereas the parallel track resolves hits per vehicle.
function exchange(from, to) {
  // Energy and the single-use emergency reactor follow the train.
  // Target references and projectiles belong only to their own battle.
  if (from.drive && to.drive) {
    for (const k of [
      'revive',
      'charge',
      'rapid',
      'mirror',
      'dodges',
      'ultimates',
      'interrupts',
      'shots',
      'kills',
      'bosses',
      'linked',
    ])
      to.drive[k] = from.drive[k]
  }
  to.usedSupport = from.usedSupport
  to.hasteUntil = to.time + Math.max(0, from.hasteUntil - from.time)
  to.shield = from.shield
  for (const [id, until] of from.nextTalent) to.nextTalent.set(id, to.time + Math.max(0, until - from.time))
  for (const skill of ['pulse', 'repair']) to.cool[skill] = from.cool[skill]
  for (const [key, c] of from.cannons) {
    const next = to.cannons.get(key)
    if (next) next.reload = c.reload
  }
}
export function boardParallel(road, duel) {
  exchange(road, duel)
  for (const car of duel.hull) car.hp = (car.max * road.hp) / road.kit.hp
  duel.assist = road.s.line.auto
}
export function rejoin(road, duel) {
  if (!clearCrossing(road, !!duel.result?.win)) return false
  exchange(duel, road)
  road.hp = Math.max(1, Math.min(road.kit.hp, duel.hp))
  road.dealt += duel.dealt
  road.taken += duel.taken
  return true
}
