import { allowedGuns } from './loadout.js'
import { weapons } from './fleetCatalog.js'
import { posts, stats, autoStaff, efficiency, tripOf } from './fleetState.js'
import { layout } from './fleetFormations.js'

// Maximum weight matching for rectangular rows (one per usable slot).
// Extra columns are empty seats. No passenger can operate two weapons.
export function assignBest(rows) {
  const n = rows.length,
    m = rows[0].length
  const u = Array(n + 1).fill(0),
    v = Array(m + 1).fill(0),
    at = Array(m + 1).fill(0),
    via = Array(m + 1)
  for (let i = 1; i <= n; i++) {
    at[0] = i
    let col = 0
    const seen = new Set(),
      cost = Array(m + 1).fill(Infinity)
    do {
      seen.add(col)
      const r = at[col]
      let delta = Infinity,
        next
      for (let j = 1; j <= m; j++)
        if (!seen.has(j)) {
          const gap = -rows[r - 1][j - 1] - u[r] - v[j]
          if (gap < cost[j]) {
            cost[j] = gap
            via[j] = col
          }
          if (cost[j] < delta) {
            delta = cost[j]
            next = j
          }
        }
      for (let j = 0; j <= m; j++) {
        if (seen.has(j)) {
          u[at[j]] += delta
          v[j] -= delta
        } else cost[j] -= delta
      }
      col = next
    } while (at[col])
    do {
      const prev = via[col]
      at[col] = at[prev]
      col = prev
    } while (col)
  }
  const res = []
  for (let j = 1; j <= m; j++) if (at[j]) res[at[j] - 1] = j - 1
  return res
}

export function bestPlan(s) {
  const cars = s.cars.map((c) => ({ ...c, mounts: c.mounts.map((m) => ({ ...m })) }))
  const draft = { ...s, cars }
  const slots = []
  for (const c of cars) {
    const choices = allowedGuns(c.id).filter((g) => s.lab[g])
    if (!choices.length) continue
    for (const [i, m] of c.mounts.entries()) {
      const variants = choices.slice().sort((a, b) => Number(b === m.gun) - Number(a === m.gun))
      slots.push({ id: c.id, i, m, variants, old: { ...m }, values: [] })
      m.op = null
    }
  }
  if (!slots.length) return null
  // Sample the actual combat stats for each compatible design. A given
  // weapon can be reused. Operator efficiency is a linear factor in DPS.
  for (let k = 0; k < Math.max(...slots.map((x) => x.variants.length)); k++) {
    for (const x of slots) x.m.gun = x.variants[k] || x.variants[0]
    const kit = stats(draft).turrets.filter((t) => !t.aux)
    slots.forEach((x, j) => {
      if (x.variants[k]) x.values.push(kit[j].hit / kit[j].cd / 50)
    })
  }
  const fixed = new Set(cars.map((c) => c.work))
  const available = s.copies.flatMap((n, id) => (n && !fixed.has(id) && !tripOf(s, id) ? [id] : []))
  while (available.length < slots.length) available.push(null)
  const choices = slots.map((x) =>
    available.map((person) => {
      let top = -1,
        choice
      x.variants.forEach((gun, k) => {
        const d = x.values[k] * efficiency(s, { slot: x.i, car: x.id, gun }, person)
        if (d > top) {
          top = d
          choice = gun
        }
      })
      return { gun: choice, score: top + (person === x.old.op ? 1e-7 : 0) }
    }),
  )
  const match = assignBest(choices.map((row) => row.map((y) => y.score)))
  let guns = 0
  slots.forEach((x, j) => {
    x.m.op = available[match[j]]
    x.m.gun = choices[j][match[j]].gun
    if (x.m.gun !== x.old.gun) {
      x.m.aim = weapons[x.m.gun].aim
      guns++
    }
  })
  autoStaff(draft)
  const before = layout(s),
    after = JSON.stringify(layout(draft)),
    from = stats(s).dps,
    to = stats(draft).dps
  if (to + 1e-6 < from || JSON.stringify(before) === after) return null
  return { cars, before, after, from, to, guns, crew: posts(draft).filter((t) => t.person !== null).length }
}
export function bestFit(s) {
  const plan = bestPlan(s)
  if (plan) s.cars = plan.cars
  return plan
}
export const fitResult = (change) =>
  change
    ? '已配装 · 秒伤 ' +
      Math.round(change.from) +
      ' → ' +
      Math.round(change.to) +
      ' · ' +
      change.crew +
      ' 人在岗'
    : '当前已是最佳配装'
