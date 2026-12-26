import {
  carPrice,
  slotPrice,
  goals,
  collect,
  takeGoal,
  endTrip,
  bundles,
  trade,
  bought,
  goalState,
  pending,
  remaining,
} from '../fleetState.js'
import { aboard, readyToTrain, recordOf, training, promoteMember } from '../companions.js'
import { gearStars, pools, partCost, promote } from '../fleetGear.js'
import { carLimit, ceiling } from '../fleetProgress.js'
import { requiredBalance } from '../fleetOrders.js'
import { upgradeSteps } from './records.js'

export const stepName = { engine: '车头', coach: '炮位', star: '装备升星', crew: '乘客突破' }
export function toggleStep(s, key) {
  if (!upgradeSteps.includes(key)) return false
  const order = s.tempest.order
  if (order.includes(key)) order.splice(order.indexOf(key), 1)
  else order.push(key)
  s.pilot.priority = 'off'
  return true
}
export function customPurchase(s) {
  const head = s.cars[0]
  const options = []
  for (const group of s.tempest.order) {
    if (group === 'engine' && head.lv < carLimit(s, head))
      options.push({ car: 'engine', price: carPrice(head), lv: head.lv })
    if (group === 'coach') {
      const slots = []
      for (const c of s.cars)
        for (const [slot, m] of c.mounts.entries()) {
          const lv = s.gear.levels[c.id][slot]
          if (m.gun && lv < head.lv) slots.push({ car: c.id, slot, lv, price: slotPrice(lv) })
        }
      if (slots.length) options.push(slots.sort((a, b) => a.lv - b.lv)[0])
    }
    if (group === 'star') {
      for (const kind of ['car', 'gun']) {
        const ids = kind === 'car' ? s.cars.slice(1).map((c) => c.id) : pools.gun.ids
        for (const id of ids) {
          const lv = gearStars(s, kind, id)
          if (!lv || s.gear[kind].parts[id] < partCost(lv)) continue
          const max =
            kind === 'car'
              ? carLimit(
                  s,
                  s.cars.find((c) => c.id === id),
                )
              : ceiling(s, kind, lv)
          if (lv < max) options.push({ kind, id, lv, parts: partCost(lv), price: 0 })
        }
      }
    }
    if (group === 'crew') {
      for (const id of s.copies.keys())
        if (aboard(s, id) && readyToTrain(s, id)) {
          const lv = recordOf(s, id).tier
          options.push({ kind: 'member', id, lv, price: training[lv][2] })
        }
    }
  }
  return (
    options.find((o) => !o.price || s.coins >= requiredBalance(s.pilot.reserve, o.price)) ||
    options[0] ||
    null
  )
}
export function customBuy(s, buy) {
  if (buy.kind === 'member' && s.tempest.order.includes('crew')) return promoteMember(s, buy.id)
  if (buy.parts && s.tempest.order.includes('star')) return promote(s, buy.kind, buy.id)
  return false
}

// Only routines the player could individually claim for free. No media
// requests, mock orders, trips in progress or any kind of spend.
const free = bundles.filter((b) => !Object.keys(b.cost).length && (b.daily || b.once))
export function readyCount(s, records = {}, now = Date.now()) {
  const income = pending(s)
  return (
    Number(!!(income.coins || income.tickets)) +
    free.filter((b) => !bought(s, b, now)).length +
    goals.filter((g) => goalState(s, g, records).ready).length +
    s.trips.filter((t) => !remaining(s, t)).length
  )
}
export function collectReady(s, records = {}, now = Date.now()) {
  const keys = ['coins', 'stars', 'tickets', 'medals']
  const before = Object.fromEntries(keys.map((k) => [k, s[k]]))
  const stock = { ...s.freight }
  const rows = []
  if (collect(s)) rows.push('巡航收益')
  for (const t of [...s.trips]) if (!remaining(s, t) && endTrip(s, t.id)) rows.push('接站')
  for (const item of free) if (trade(s, item.id, now)) rows.push(item.name)
  for (const g of goals) if (takeGoal(s, g.id, records)) rows.push(g.name)
  if (!rows.length) return null
  const pay = {}
  for (const k of keys) if (s[k] > before[k]) pay[k] = s[k] - before[k]
  const supplies = {}
  for (const k of ['repair', 'fuel', 'alloy'])
    if (s.freight[k] > stock[k]) supplies[k] = s.freight[k] - stock[k]
  return { rows, pay, supplies }
}
