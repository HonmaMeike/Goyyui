import { allowedGuns, fits, park, ownedCars, trainLimit } from './loadout.js'
import { routes, recommendedOrder, activeLinks } from './cataclysm/links.js'
import { autoStaff, posts, tripOf, carOf, install, efficiency, specialty } from './fleetState.js'
import { combinations, readyPair } from './fleetCombos.js'
import { previewLeg } from './line.js'
import { copyNetwork } from './railNetwork.js'
import { Expedition } from './fleetBattle.js'
import { chassis, weapons, aims, carIds, gunIds } from './fleetCatalog.js'
import { passengers } from './fleetCast.js'

// First use chooses equipment the player has already learned. A saved slot
// replaces that suggestion with the precise layout, including empty posts.
export const doctrines = [
  {
    name: '清群队',
    icon: 'flame',
    ink: '#ffab73',
    focus: '压制成群近敌',
    tip: '雷暴线圈接力跳电，火箭覆盖敌群。',
    order: ['arc', 'arc', 'ember', 'frost', 'arc', 'rocket'],
    aim: 'close',
    backup: 'rocket',
  },
  {
    name: '防空队',
    icon: 'wing',
    ink: '#86deff',
    focus: '拦截飞翼',
    tip: '猎空双联追击第二个目标，机炮补刀。',
    order: ['flak', 'flak', 'burst', 'arc', 'flak'],
    aim: 'air',
    backup: 'burst',
  },
  {
    name: '首领队',
    icon: 'shot',
    ink: '#d2adff',
    focus: '击穿重甲',
    tip: '磁轨穿甲，激光持续锁定，优先攻击高耐久目标。',
    order: ['rail', 'laser', 'rail', 'frost', 'flak', 'rail'],
    aim: 'strong',
    backup: 'burst',
  },
]
// The locomotive is the traction anchor. Movement carries a car's physical
// mounts, crew, upgrade levels and fittings; it never creates or deletes a car.
export function reorder(s, from, to) {
  const a = s.cars.findIndex((c) => c.id === from),
    b = s.cars.findIndex((c) => c.id === to)
  if (a < 1 || b < 1 || a === b) return false
  const [car] = s.cars.splice(a, 1)
  s.cars.splice(b, 0, car)
  return true
}
export function layout(s) {
  return s.cars.map(({ id, work, mounts }) => ({
    id,
    work,
    mounts: mounts.map(({ gun, op, aim }) => ({ gun, op, aim })),
  }))
}
// A change of carriage level can expose more hardpoints. Do not remove
// those upgrades or import the old shape when rolling back an outfit.
const signature = (s) => JSON.stringify(layout(s))
const copyCars = (s) => layout(s).map((car, i) => ({ ...car, lv: s.cars[i].lv }))

// Unlike swapping formations, a quick fit is strictly additive. Work on
// a draft so previewing it never changes the player's roster or wallet.
export function quickFitPlan(s, priority) {
  const cars = copyCars(s)
  const draft = { ...s, cars }
  const used = new Set(posts(s).map((t) => t.person))
  const reserve = passengers.filter((p) => s.copies[p.id] && !used.has(p.id) && !tripOf(s, p.id))
  const available = gunIds.filter((gun) => s.lab[gun] > 0)
  const count = Object.fromEntries(available.map((gun) => [gun, 0]))
  for (const { gun } of posts(s)) if (gun) count[gun]++
  let guns = 0
  for (const c of [...cars].sort((a, b) => Number(b.id === priority) - Number(a.id === priority))) {
    for (const [i, mount] of c.mounts.entries()) {
      if (mount.gun) continue
      // Prefer a waiting gunner's specialty, then diversify with known designs.
      const partner = (gun) =>
        combinations.some(
          (p) =>
            [p.source, p.gun].includes(gun) &&
            cars.some(
              (v, j) =>
                Math.abs(j - cars.indexOf(c)) === 1 &&
                Math.max(c.lv, v.lv) >= 6 &&
                v.mounts.some((m) => m.gun === (gun === p.gun ? p.source : p.gun)),
            ) &&
            !c.mounts.some((m) => m.gun === gun),
        )
      const score = (gun) =>
        Number(partner(gun)) * 6 +
        Number(reserve.some((p) => specialty(p, { slot: i, gun }))) * 4 +
        Math.log2(s.lab[gun]) -
        count[gun] +
        Number(chassis[c.id].start === gun) * 0.1
      const gun = available.filter((g) => fits(c.id, g)).sort((a, b) => score(b) - score(a))[0]
      if (!gun || !install(draft, c.id, i, gun)) continue
      const p = reserve.findIndex((person) => specialty(person, { slot: i, gun }))
      if (p >= 0) reserve.splice(p, 1)
      count[gun]++
      guns++
    }
  }
  const staff = autoStaff(draft, priority)
  return { cars, staff, guns, changed: !!(guns || staff) }
}

export function quickFit(s, priority) {
  const plan = quickFitPlan(s, priority)
  if (!plan.changed) return null
  const before = layout(s)
  s.cars = plan.cars
  return { before, after: signature(s), staff: plan.staff, guns: plan.guns }
}
// Guns live on different classes. Link only two staffed, adjacent cars.
export function pairPlan(s, id, index) {
  const pair = combinations[index],
    car = carOf(s, id)
  if (!car || !pair || readyPair(car, pair, s.cars)) return null
  const a = [pair.source, pair.gun].find((g) => fits(id, g))
  if (!a) return null
  const b = a === pair.source ? pair.gun : pair.source
  const pos = s.cars.indexOf(car),
    other = s.cars.find((c, i) => Math.abs(i - pos) === 1 && fits(c.id, b))
  if (!other || Math.max(car.lv, other.lv) < 6 || !s.lab[a] || !s.lab[b]) return null
  const busy = new Set(posts(s).map((t) => t.person))
  const free = passengers.filter((p) => s.copies[p.id] && !busy.has(p.id) && !tripOf(s, p.id))
  const cars = copyCars(s),
    draft = { ...s, cars },
    slots = []
  for (const [key, gun] of [
    [id, a],
    [other.id, b],
  ]) {
    const c = carOf(draft, key)
    let n = c.mounts.findIndex((m) => m.gun === gun && m.op !== null)
    if (n < 0) n = c.mounts.findIndex((m) => m.gun === gun)
    if (n < 0) n = c.mounts.findIndex((m) => !m.gun && free.length)
    if (n < 0)
      n = Math.max(
        0,
        c.mounts.findIndex((m) => m.op !== null),
      )
    const m = c.mounts[n]
    if (m.gun !== gun && !install(draft, key, n, gun)) return null
    const score = (p) => efficiency(s, { car: key, slot: n, gun }, p.id)
    if (m.op === null) m.op = free.sort((a, b) => score(b) - score(a)).shift()?.id ?? null
    slots.push({ key, n })
  }
  return readyPair(carOf(draft, id), pair, cars) ? { cars, slots } : null
}
export function fitPair(s, id, index) {
  const plan = pairPlan(s, id, index)
  if (!plan) return null
  const before = layout(s)
  s.cars = plan.cars
  return { before, after: signature(s) }
}
// Session-only undo. Never roll back currency, upgrades, later manual
// changes, departures, or the user's saved formation/withdrawal history.
export const canUndoFit = (s, change) =>
  !!change &&
  signature(s) === change.after &&
  posts({ cars: change.before }).every((t) => t.person == null || !tripOf(s, t.person))
export function undoFit(s, change) {
  if (!canUndoFit(s, change)) return false
  s.cars = change.before.map((car, i) => ({ ...car, lv: s.cars[i].lv }))
  return true
}
export function suggest(s, i) {
  const d = doctrines[i]
  const cars = copyCars(s)
  for (const c of cars) {
    c.work = null
    const guns = [...new Set([...d.order, d.backup, ...allowedGuns(c.id)])].filter(
      (g) => fits(c.id, g) && s.lab[g],
    )
    c.mounts = c.mounts.map((_, i) =>
      guns.length
        ? { gun: guns[i % guns.length], aim: d.aim, op: null }
        : { gun: null, aim: 'close', op: null },
    )
  }
  autoStaff({ ...s, cars })
  return layout({ cars })
}
export function keepPlan(s, i, clear = false) {
  if (!Number.isInteger(i) || !doctrines[i]) return false
  s.plans[i] = clear ? null : layout(s)
  s.tempest.heads[i] = clear ? -1 : s.arena.owned.head
  return true
}
// Rules for a partial restore:
// • A trip owns a passenger until the player collects or recalls them.
// • New cars and extra mounts keep their equipment. Only move a worker if
//   the saved layout explicitly assigns that same person to another post.
// • A missing blueprint or socket never buys anything or mutates a car.
export function previewPlan(s, i) {
  const key = i === -1 ? s.previous : s.plans[i]
  if (!Number.isInteger(i) || (!key && !doctrines[i])) return null
  const wanted = key || suggest(s, i)
  const recorded = key ? s.tempest.heads[i < 0 ? 3 : i] : -1
  const head = recorded < 0 ? s.arena.owned.head : recorded
  const reserved = new Set()
  const pending = [],
    locked = []
  let extra = 0
  const staff = (id) => {
    if (id === null) return null
    if (tripOf(s, id)) {
      pending.push(id)
      return null
    }
    reserved.add(id)
    return id
  }
  for (const c of wanted) {
    const owned = ownedCars(s).find((v) => v.id === c.id)
    if (!owned) locked.push(chassis[c.id].name + '未加挂')
    else if (c.mounts.length > owned.mounts.length) locked.push(chassis[c.id].name + '炮位不足')
    for (const a of c.mounts)
      if (a.gun && (!fits(c.id, a.gun) || !s.lab[a.gun])) locked.push(weapons[a.gun].name + '未解锁')
  }
  if (locked.length) return { locked: [...new Set(locked)], pending, changed: false }
  const active = [...s.cars]
  for (const c of wanted) {
    if (!active.some((v) => v.id === c.id)) {
      if (active.length >= trainLimit)
        active.splice(
          active.findLastIndex((v) => !wanted.some((w) => w.id === v.id)),
          1,
        )
      active.push(s.reserve.find((v) => v.id === c.id))
    }
  }
  const cars = layout({ cars: active }).map((c, k) => {
    const old = wanted.find((v) => v.id === c.id)
    if (old) {
      c.work = staff(old.work)
      old.mounts.forEach((v, j) => {
        c.mounts[j] = { ...v, op: staff(v.op) }
      })
    }
    extra += c.mounts.length - (old?.mounts.length || 0)
    return { ...c, lv: active[k].lv }
  })
  for (const c of cars) {
    const old = wanted.find((v) => v.id === c.id)
    if (!old && reserved.has(c.work)) c.work = null
    for (const a of c.mounts.slice(old?.mounts.length || 0)) if (reserved.has(a.op)) a.op = null
  }
  // Restore recorded order by ID. Later acquisitions keep their relative order.
  const rank = new Map(wanted.map((c, j) => [c.id, j]))
  cars.sort((a, b) => (rank.get(a.id) ?? Infinity) - (rank.get(b.id) ?? Infinity))
  const list = posts({ cars })
  return {
    cars,
    locked,
    pending,
    extra,
    head,
    changed: head !== s.arena.owned.head || signature(s) !== signature({ cars }),
    guns: list.filter((t) => t.gun).length,
    staff: list.filter((t) => t.person !== null).length,
  }
}
export function applyPlan(s, i, allowAway = false) {
  const plan = previewPlan(s, i)
  if (!plan?.changed || plan.locked.length || (plan.pending.length && !allowAway)) return false
  outfit(s, plan)
  return true
}
export function outfit(s, plan) {
  s.previous = layout(s)
  s.tempest.heads[3] = s.arena.owned.head
  s.reserve = ownedCars(s)
    .filter((c) => !plan.cars.some((a) => a.id === c.id))
    .map(park)
  s.cars = plan.cars
  if (plan.head !== undefined && s.arena.engines[plan.head]) s.arena.owned.head = plan.head
}
export function linkPlan(s, index) {
  const order = recommendedOrder(s.cars, index)
  if (!order) return null
  const route = routes[index]
  const head = route.head.find((i) => s.arena.engines[i]) ?? s.arena.owned.head
  const fill = quickFitPlan(s, order[1])
  const cars = order.map((id) => fill.cars.find((c) => c.id === id))
  for (const c of cars) for (const m of c.mounts) if (m.gun) m.aim = route.aim
  return {
    ...fill,
    cars,
    head,
    links: activeLinks(cars),
    changed: head !== s.arena.owned.head || signature(s) !== signature({ cars }),
  }
}
export function applyLinks(s, index) {
  const plan = linkPlan(s, index)
  if (!plan?.changed) return false
  outfit(s, plan)
  return true
}
// Use the actual battle step on a detached profile. No currency, awards,
// personal cooldowns or enemies cross over into the playable expedition.
export function trial(s, stage, cars = s.cars, leg = null) {
  const spare = leg
    ? { ...previewLeg(s, leg, stage), cars }
    : {
        ...s,
        cars,
        stage,
        auto: false,
        line: { ...s.line, forks: s.line.forks.slice() },
        network: copyNetwork(s.network),
      }
  const b = new Expedition(spare)
  b.preview = true
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) b.tick(1 / 60)
  return {
    ...b.result,
    hp: Math.max(0, Math.ceil(b.hp)),
    max: b.kit.hp,
    defeated: b.defeated,
    total: b.wave.length,
  }
}
export function comparePlans(s, stage, leg = null) {
  const memo = new Map()
  const sample = (cars, head = s.arena.owned.head) => {
    const key = head + signature({ cars })
    const selected = { ...s, arena: { ...s.arena, owned: { ...s.arena.owned, head } } }
    if (!memo.has(key)) memo.set(key, trial(selected, stage, cars, leg))
    return memo.get(key)
  }
  return {
    current: sample(s.cars),
    plans: doctrines.map((d, i) => {
      const p = previewPlan(s, i)
      return p.cars ? sample(p.cars, p.head) : null
    }),
  }
}
export function validPlan(s, plan, exact) {
  if (plan === null) return true
  if (!Array.isArray(plan) || plan.length < 3 || plan.length > (s.format === 12 ? 15 : trainLimit))
    return false
  const ids = new Set(),
    people = new Set()
  const staff = (id) => {
    if (id === null) return true
    if (!Number.isInteger(id) || !passengers[id] || !s.copies[id] || people.has(id)) return false
    people.add(id)
    return true
  }
  let armed = false
  for (const [i, c] of plan.entries()) {
    if (
      !exact(c, ['id', 'work', 'mounts']) ||
      !carIds.includes(c.id) ||
      ids.has(c.id) ||
      (i === 0 && c.id !== 'engine') ||
      !staff(c.work) ||
      !Array.isArray(c.mounts) ||
      (s.format === 12
        ? c.mounts.length < 1 || c.mounts.length > 4
        : allowedGuns(c.id).length
          ? c.mounts.length < 1 || c.mounts.length > 4
          : c.mounts.length !== 0)
    )
      return false
    ids.add(c.id)
    for (const m of c.mounts) {
      if (
        !exact(m, ['gun', 'op', 'aim']) ||
        !staff(m.op) ||
        typeof m.aim !== 'string' ||
        !Object.hasOwn(aims, m.aim)
      )
        return false
      if (m.gun === null) {
        if (m.op !== null || m.aim !== 'close') return false
      } else if (!gunIds.includes(m.gun) || (s.format !== 12 && !fits(c.id, m.gun))) return false
      else armed = true
    }
  }
  return armed && (s.format !== 12 || ['engine', 'guard', 'cargo'].every((id) => ids.has(id)))
}
