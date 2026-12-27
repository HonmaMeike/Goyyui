import { assignBest } from './autoFit.js'
import { passengers } from './fleetCast.js'
import { affinity, lineIndex, links, personBonus } from './fleetCatalog.js'
import { carOf, efficiency, lineCounts, posts, specialty, stats, tripOf } from './fleetState.js'
import { memberBonus } from './companions.js'

// Individual efficiency is a percentage on a real, installed post. Preview
// unowned passengers at one copy. Team bonuses belong to the fleet, not here.
export function crewRating(s, id) {
  const person = passengers[id]
  const base = personBonus(person)
  const copies = personBonus(person, s.copies[id]) - base
  let best,
    score = -1
  for (const post of posts(s)) {
    const value = efficiency(s, post, id)
    if (value > score || (value === score && post.person === id)) {
      best = post
      score = value
    }
  }
  const match = specialty(person, best)
  return { base, copies, growth: memberBonus(s, id, match), special: match ? affinity : 0, best, score }
}

function place(s, { car, slot }, id) {
  const c = carOf(s, car)
  if (slot < 0) c.work = id
  else c.mounts[slot].op = id
}

function summary(s) {
  const { dps, hp, perMin } = stats(s)
  const filled = posts(s).filter((t) => t.person !== null)
  const matched = filled.filter((t) => specialty(passengers[t.person], t)).length
  const counts = lineCounts(s)
  const pairs = counts.reduce((n, count) => n + Math.floor(count / 2), 0)
  return { dps, hp, perMin, filled: filled.length, matched, pairs, counts }
}

// Compare proportional gains across differently scaled stats. Efficiency keeps
// utility posts (e.g. repair, radar) in play even without a direct DPS effect.
function value({ dps, hp, perMin, pairs }, total, n) {
  return (
    Math.log(dps) + 0.25 * Math.log(hp) + 0.15 * Math.log(perMin) + 0.005 * pairs + 0.12 * Math.log(total / n)
  )
}

function recommend(s, seats, available, before) {
  const cars = s.cars.map((c) => ({ ...c, mounts: c.mounts.map((m) => ({ ...m })) }))
  const draft = { ...s, cars }
  const pool = [...available]
  while (pool.length < seats.length) pool.push(null)
  const levels = seats.map((t) =>
    Object.fromEntries([...available, null].map((id) => [id, efficiency(s, t, id)])),
  )
  const total = (ids) => ids.reduce((sum, id, i) => sum + levels[i][id], 0)
  const set = (ids) => seats.forEach((t, i) => place(draft, t, ids[i]))
  const n = seats.length
  const original = seats.map((t) => t.person)
  const rank = (profile, ids) => Math.round(value(profile, total(ids), n) * 1e10)
  let best = original,
    after = before,
    top = rank(before, original),
    changes = 0
  if (!available.length) return { best, after, changes }
  function consider(ids) {
    set(ids)
    const profile = summary(draft)
    if (profile.dps < before.dps || profile.hp < before.hp || profile.perMin < before.perMin) return
    const score = rank(profile, ids)
    const count = ids.filter((id, i) => id !== original[i]).length
    if (score > top || (score === top && count < changes)) {
      best = ids
      top = score
      after = profile
      changes = count
    }
  }

  // Measure each post in isolation so the initial matching is independent of
  // the previous roster. No hometown pair can skew a single-person sample.
  const empty = seats.map(() => null)
  set(empty)
  const baseline = value(summary(draft), total(empty), n)
  const weights = seats.map((t, i) => {
    const id = available.reduce((a, b) => (levels[i][a] >= levels[i][b] ? a : b))
    place(draft, t, id)
    const gain = levels[i][id] - levels[i][null]
    const unit = (value(summary(draft), total(empty) + gain, n) - baseline) / gain
    place(draft, t, null)
    return unit
  })
  // Try both pure post fit and a bias toward the two offensive lines.
  // Only actual fleet stats (including all completed pairs) decide the result.
  for (const bias of [0, 0.01, 0.02]) {
    const matrix = levels.map((row, i) =>
      pool.map((id) => {
        if (id === null) return 0
        const attack = ['damage', 'haste'].includes(links[lineIndex(id)].key)
        return weights[i] * (row[id] - row[null]) + (attack ? bias : 0)
      }),
    )
    consider(assignBest(matrix).map((col) => pool[col]))
  }

  // Refine by swaps and bench replacements. Within a hometown only its
  // best reserve per post needs a trial. Try promising moves first, but
  // always score the actual roster before accepting a move.
  const gain = (i, id) => weights[i] * (levels[i][id] - levels[i][best[i]])
  for (;;) {
    const bench = available.filter((id) => !best.includes(id))
    const moves = []
    for (const [i, id] of best.entries()) {
      const leaders = []
      for (const other of bench) {
        const line = lineIndex(other)
        const prev = leaders[line]
        if (
          prev === undefined ||
          levels[i][other] > levels[i][prev] ||
          (levels[i][other] === levels[i][prev] && other === original[i])
        )
          leaders[line] = other
      }
      for (const other of leaders) {
        if (other === undefined) continue
        const line = lineIndex(other)
        const newPair = (id === null || line !== lineIndex(id)) && after.counts[line] % 2
        if (!newPair && other !== original[i] && levels[i][other] <= levels[i][id]) continue
        moves.push({ i, other, estimate: gain(i, other) + (newPair ? 0.005 : 0) })
      }
      for (let j = 0; j < i; j++) {
        const other = best[j]
        if (other === id) continue
        if (
          other !== original[i] &&
          id !== original[j] &&
          levels[i][other] <= levels[i][id] &&
          levels[j][id] <= levels[j][other]
        )
          continue
        moves.push({ i, j, other, estimate: gain(i, other) + gain(j, id) })
      }
    }
    const current = best
    for (const { i, j, other } of moves.sort((a, b) => b.estimate - a.estimate)) {
      const next = current.slice()
      next[i] = other
      if (j !== undefined) next[j] = current[i]
      consider(next)
      if (best !== current) break
    }
    if (best === current) return { best, after, changes }
  }
}

// Session-only snapshots. Income ticks do not invalidate a preview. Reject
// changes to the actual layout, combat inputs, training or available people.
const snapshots = new WeakMap()
function signature(s) {
  return JSON.stringify([
    s.cars,
    s.copies,
    s.trips,
    s.home.crew.map((_, i) => [memberBonus(s, i, true), memberBonus(s, i, false)]),
    stats(s),
  ])
}
export function crewPlan(s) {
  const seats = posts(s)
  const ids = s.copies.flatMap((n, id) => (n && !tripOf(s, id) ? [id] : []))
  const before = summary(s)
  const { best, after, changes } = recommend(s, seats, ids, before)
  const rows = seats.map(({ person: from, ...t }, i) => {
    const to = best[i]
    return Object.freeze({
      ...t,
      from,
      to,
      oldEff: efficiency(s, t, from),
      eff: efficiency(s, t, to),
      matched: to !== null && specialty(passengers[to], t),
      changed: from !== to,
    })
  })
  const plan = Object.freeze({
    before,
    after,
    rows: Object.freeze(rows),
    changes,
    available: ids.length,
    away: s.trips.length,
  })
  if (changes) snapshots.set(plan, { before: signature(s) })
  return plan
}

export function applyCrewPlan(s, plan) {
  const snapshot = snapshots.get(plan)
  if (!snapshot || snapshot.after || snapshot.before !== signature(s)) return false
  for (const row of plan.rows) place(s, row, row.to)
  snapshot.after = JSON.stringify(s.cars)
  return true
}
export function canUndoCrewPlan(s, plan) {
  return (
    snapshots.get(plan)?.after === JSON.stringify(s.cars) &&
    plan.rows.every(({ from }) => from === null || (s.copies[from] && !tripOf(s, from)))
  )
}
export function undoCrewPlan(s, plan) {
  if (!canUndoCrewPlan(s, plan)) return false
  for (const row of plan.rows) place(s, row, row.from)
  snapshots.delete(plan)
  return true
}
