import { autoStaff, posts, tripOf, carOf } from './fleetState.js'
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
    order: ['arc', 'rocket', 'ember', 'frost', 'arc', 'rocket'],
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
export function layout(s) {
  return s.cars.map(({ id, work, mounts }) => ({
    id,
    work,
    mounts: mounts.map(({ gun, op, aim }) => ({ gun, op, aim })),
  }))
}
const signature = (s) => JSON.stringify(layout(s))
export function suggest(s, i) {
  const d = doctrines[i]
  let index = 0
  const cars = s.cars.map((c) => ({
    ...c,
    work: null,
    mounts: c.mounts.map(() => {
      const at = index++ % d.order.length,
        favorite = d.order[at]
      const gun = s.lab[favorite]
        ? favorite
        : at === 2 && !s.lab[d.order[0]]
          ? i === 0
            ? 'frost'
            : 'rocket'
          : d.backup
      return { gun, op: null, aim: d.aim }
    }),
  }))
  autoStaff({ ...s, cars })
  return layout({ cars })
}
export function keepPlan(s, i, clear = false) {
  if (!Number.isInteger(i) || !doctrines[i]) return false
  s.plans[i] = clear ? null : layout(s)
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
    const owned = carOf(s, c.id)
    if (!owned) locked.push(chassis[c.id].name + '未加挂')
    else if (c.mounts.length > owned.mounts.length) locked.push(chassis[c.id].name + '炮位不足')
    for (const a of c.mounts) if (a.gun && !s.lab[a.gun]) locked.push(weapons[a.gun].name + '未解锁')
  }
  if (locked.length) return { locked: [...new Set(locked)], pending, changed: false }
  const cars = layout(s).map((c, k) => {
    const old = wanted.find((v) => v.id === c.id)
    if (old) {
      c.work = staff(old.work)
      old.mounts.forEach((v, j) => {
        c.mounts[j] = { ...v, op: staff(v.op) }
      })
    }
    extra += c.mounts.length - (old?.mounts.length || 0)
    return { ...c, lv: s.cars[k].lv }
  })
  for (const c of cars) {
    const old = wanted.find((v) => v.id === c.id)
    if (!old && reserved.has(c.work)) c.work = null
    for (const a of c.mounts.slice(old?.mounts.length || 0)) if (reserved.has(a.op)) a.op = null
  }
  const list = posts({ cars })
  return {
    cars,
    locked,
    pending,
    extra,
    changed: signature(s) !== signature({ cars }),
    guns: list.filter((t) => t.gun).length,
    staff: list.filter((t) => t.person !== null).length,
  }
}
export function applyPlan(s, i, allowAway = false) {
  const plan = previewPlan(s, i)
  if (!plan?.changed || plan.locked.length || (plan.pending.length && !allowAway)) return false
  s.previous = layout(s)
  s.cars = plan.cars
  return true
}
// Use the actual battle step on a detached profile. No currency, awards,
// personal cooldowns or enemies cross over into the playable expedition.
export function trial(s, stage, cars = s.cars) {
  const spare = { ...s, cars, stage, auto: false }
  const b = new Expedition(spare)
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) b.tick(1 / 60)
  return {
    ...b.result,
    hp: Math.max(0, Math.ceil(b.hp)),
    max: b.kit.hp,
    defeated: b.defeated,
    total: b.wave.length,
  }
}
export function comparePlans(s, stage) {
  const memo = new Map()
  const sample = (cars) => {
    const key = signature({ cars })
    if (!memo.has(key)) memo.set(key, trial(s, stage, cars))
    return memo.get(key)
  }
  return {
    current: sample(s.cars),
    plans: doctrines.map((d, i) => {
      const p = previewPlan(s, i)
      return p.cars ? sample(p.cars) : null
    }),
  }
}
export function validPlan(s, plan, exact) {
  if (plan === null) return true
  if (!Array.isArray(plan) || plan.length < 3 || plan.length > carIds.length) return false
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
      (i < 3 && c.id !== carIds[i]) ||
      !staff(c.work) ||
      !Array.isArray(c.mounts) ||
      c.mounts.length < 1 ||
      c.mounts.length > 4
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
      } else if (!gunIds.includes(m.gun)) return false
      else armed = true
    }
  }
  return armed
}
