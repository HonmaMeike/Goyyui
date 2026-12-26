// Compare actual next-leg battles on isolated copies. The only value sent
// back to the garage is the player's choice of an already owned component.
import { Expedition } from '../fleetBattle.js'
import { assist } from '../fleetPilot.js'
import { beginLine, chapterAt } from '../line.js'
import { crossing, updateOrder } from '../lineBattle.js'
import { relics } from './catalog.js'
import { ownsRelic, equipRelic } from './records.js'

export const ownedSlots = (t) => relics.flatMap((_, i) => (ownsRelic(t, i) ? [i] : []))

export function trialModes(s) {
  if (['active', 'trail'].includes(s.line.duel?.state)) return []
  if (s.line.beacon) return ['beacon']
  if (chapterAt(s) !== 4) return ['normal']
  return s.tempest.wins[s.tempest.quarry] ? ['normal', 'beacon', 'abyss'] : ['normal', 'beacon']
}

function* evaluate(base, index, mode) {
  const copy = JSON.parse(base)
  if (!equipRelic(copy, index)) return null
  copy.line.standby = false
  copy.line.auto = true
  copy.tempest.auto = 1
  beginLine(copy)
  const b = new Expedition(copy)
  let decided = mode === 'normal' || (mode === 'beacon' && copy.line.beacon)
  // Yield small groups of simulation steps. A busy phone can cancel or
  // change the scenario without waiting for all six runs to finish.
  for (let f = 0; !b.result && f < 60 * (b.limit + 20); f++) {
    if (b.waiting) b.choose(0)
    if (!decided) decided = updateOrder(b, mode)
    if (b.ride?.incoming) crossing(b, 1, true)
    assist(b)
    b.tick(1 / 60)
    if (f % 32 === 31) yield null
  }
  if (!b.result || !decided) return null
  const win = b.result.win
  const remaining = win ? Math.max(1, Math.min(100, Math.round((100 * b.hp) / b.kit.hp))) : 0
  return { index, win, remaining, taken: b.result.taken, timeout: b.result.timeout }
}

export function* compareRelics(s, mode) {
  if (s.tempest.lock || !trialModes(s).includes(mode)) return null
  const options = ownedSlots(s.tempest)
  if (!options.length) return null
  const current = s.tempest.socket
  // A player with an empty slot also needs the baseline with no equipment.
  if (current === -1) options.unshift(current)
  const base = JSON.stringify(s)
  const rows = []
  for (const index of options) {
    const row = yield* evaluate(base, index, mode)
    if (!row) return null
    rows.push(row)
    yield { done: rows.length, total: options.length }
  }
  // Prefer an actual win, then remaining hull, less damage and finally
  // the current loadout. Never propose changing gear when every run fails.
  const best = rows
    .filter((r) => r.win)
    .sort(
      (a, b) =>
        b.remaining - a.remaining ||
        a.taken - b.taken ||
        Number(b.index === current) - Number(a.index === current),
    )[0]
  return { mode, rows, best: best?.index ?? null, current }
}
