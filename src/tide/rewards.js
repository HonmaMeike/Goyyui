import { hornRates, threats } from './catalog.js'
import { earn, plus, max } from '../fleetState.js'
import { receiveSupplies } from '../fleetSupply.js'

// A preview only returns measurements. The live arrival and offline duty
// officer each apply this function once, next to the existing train receipt.
export function outcome(t) {
  if (!t) return null
  const { level, horns, kills, best, elite, parts } = t
  return { level, horns, kills, best, elite, parts }
}
export function settleTide(s, outcome, win, base = 0) {
  if (!outcome) return null
  const { level, horns } = outcome
  const t = s.tide,
    spec = threats[level - 1]
  const first = win && !t.clears[level - 1]
  const coins = win ? Math.min(max, Math.floor((base * (spec.coins + hornRates[horns])) / 100)) : 0
  const stars = first ? 30 * level : 0
  const alloy = win ? (first ? 2 * level : Number(level >= 3)) : 0
  if (win) {
    t.clears[level - 1] = plus(t.clears[level - 1], 1)
    earn(s, { coins, stars })
    if (alloy) receiveSupplies(s, { alloy })
  }
  if (!win || !t.repeat) t.level = 0
  t.best = Math.max(t.best, outcome.best)
  t.parts |= outcome.parts
  t.last = { ...outcome, win, coins, stars, alloy }
  return t.last
}
