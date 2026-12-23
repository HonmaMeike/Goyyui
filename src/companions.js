import { passengers } from './fleetCast.js'
import { berths, validRoom } from './dormPlan.js'
import { memories } from './personalLines.js'

// One XP per victorious combat second. XP continues to accumulate at a gate.
// These are minutes per level, not a time lock or a device-clock reward.
export const tempo = [
  3, 3.5, 4, 4.5, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 34, 40, 44, 48, 52,
  56,
]
export const thresholds = [0, 0]
for (const minutes of tempo) thresholds.push(thresholds.at(-1) + minutes * 60)
export const top = thresholds.length - 1
export const gates = [5, 15, 25, top]
export const classes = ['见习', '熟手', '骨干', '领班']
export const training = [
  ['因材施用', '擅长岗位的效能再加 6%', 240],
  ['临场直觉', '来信觉醒的天赋冷却缩短 1 秒', 1200],
  ['抢先一步', '所在岗位效能再加 8%，出任支援时提前 2 秒就绪', 3600],
]
export const gifts = [
  ['蜂蜜面包', 'bread', '#ffbb63'],
  ['羊毛围巾', 'scarf', '#fe859e'],
  ['发条小鸟', 'bird', '#75dcd5'],
  ['旅行手账', 'book', '#8cbcff'],
  ['一盆雏菊', 'daisy', '#a9e790'],
  ['星砂瓶', 'jar', '#c9a8ff'],
]
const maxXP = thresholds[top]
const novice = Object.freeze({ xp: 0, tier: 0, affection: 0, gift: -1, story: 0, worn: false })
export const homeDefaults = () => ({
  crew: passengers.map(() => null),
  lead: null,
  auto: true,
  room: berths(),
  seats: [0, 0, 0],
})
export const owns = (s, id) => Number.isInteger(id) && !!s.copies[id]
export const aboard = (s, id) => owns(s, id) && !s.trips.some((t) => t.id === id)
export const recordOf = (s, id) => s.home?.crew[id] || novice
const put = (s, id, change) => (s.home.crew[id] = { ...recordOf(s, id), ...change })
export function levelOf(r) {
  let n = gates[r.tier]
  while (n > 1 && thresholds[n] > r.xp) n--
  return n
}
export function bond(s, id) {
  const mask = s.visits[id]
  return Math.min(
    100,
    recordOf(s, id).affection +
      2 * ((mask & 1) + ((mask >> 1) & 1) + ((mask >> 2) & 1)) +
      (s.mail.includes(id) ? 4 : 0),
  )
}
export function readyToTrain(s, id) {
  const r = recordOf(s, id)
  return r.tier < training.length && r.xp >= thresholds[gates[r.tier]]
}
export function promoteMember(s, id) {
  if (!aboard(s, id) || !readyToTrain(s, id)) return false
  const r = recordOf(s, id)
  const price = training[r.tier][2]
  if (s.coins < price) return false
  s.coins -= price
  put(s, id, { tier: r.tier + 1 })
  return true
}
export const kitBonus = (r) => (r.worn ? (r.story >= 3 ? 10 : 5) : 0)
export function memberBonus(s, id, match) {
  const r = recordOf(s, id)
  return Math.floor(levelOf(r) / 2) + (r.tier >= 1 && match ? 6 : 0) + (r.tier >= 3 ? 8 : 0) + kitBonus(r)
}
export const quickMind = (s, id) => Number(recordOf(s, id).tier >= 2)
export const giftFee = (r) => (r.gift < 0 ? 0 : 90)
export const giftHearts = (id, type) => (memories[id].likes === type ? 8 : 5)
export function offerGift(s, id, type) {
  if (!aboard(s, id) || !Number.isInteger(type) || !gifts[type] || bond(s, id) >= 100) return null
  const r = recordOf(s, id),
    price = giftFee(r)
  if (r.gift > 0 || s.coins < price) return null
  const points = Math.min(100 - bond(s, id), giftHearts(id, type))
  s.coins -= price
  put(s, id, { affection: r.affection + points, gift: 2 })
  return { points, price, favourite: memories[id].likes === type }
}
// "story" records the reply, then the matching coda. Re-reading is free and
// cannot change the path or put an unequipped item back on the character.
export const chapter = (r) => (r.story >= 3 ? 2 : r.story ? 1 : 0)
export const side = (r) => (r.story ? (r.story - 1) % 2 : null)
export const storyNeed = (r) => [5, 20, 0][chapter(r)]
export function remember(s, id, reply) {
  if (!aboard(s, id)) return false
  const r = recordOf(s, id)
  if (bond(s, id) < storyNeed(r)) return false
  if (r.story === 0 && (reply === 0 || reply === 1)) put(s, id, { story: reply + 1, worn: true })
  else if ((r.story === 1 || r.story === 2) && reply === 2) put(s, id, { story: r.story + 2 })
  else return false
  return true
}
export function wear(s, id, enabled) {
  const r = recordOf(s, id)
  if (!aboard(s, id) || !r.story || typeof enabled !== 'boolean' || enabled === r.worn) return false
  put(s, id, { worn: enabled })
  return true
}
export function assignLead(s, id) {
  if (id !== null && (!aboard(s, id) || !recordOf(s, id).story)) return false
  s.home.lead = id
  return true
}
export function leadOf(s) {
  const id = s.home?.lead
  if (!aboard(s, id) || !recordOf(s, id).story) return null
  return supportOf(s, id)
}
export function supportOf(s, id) {
  const r = recordOf(s, id)
  const ready = 7 - (r.tier >= 3 ? 2 : 0)
  const scale = 1 + (r.worn ? 0.12 : 0) + (r.story >= 3 ? 0.12 : 0) + (bond(s, id) >= 50 ? 0.1 : 0)
  return { id, style: memories[id].style, ready, scale }
}
function work(s, id, seconds, trip) {
  const r = recordOf(s, id)
  const xp = Math.min(maxXP, r.xp + seconds)
  const bonus = Math.floor(xp / 120) - Math.floor(r.xp / 120) + Number(trip)
  const affection = Math.max(0, Math.min(100, r.affection + bonus))
  const gift = r.gift > 0 ? Math.max(0, r.gift - (trip ? 2 : 1)) : r.gift
  if (xp === r.xp && affection === r.affection && gift === r.gift) return false
  const next = put(s, id, { xp, affection, gift })
  return levelOf(next) > levelOf(r)
}
export function fieldExperience(s, id, minutes) {
  if (owns(s, id)) work(s, id, Math.min(600, minutes * 6) + 24, true)
}
export function dutyExperience(s, seconds, escort = false) {
  if (!s.home || !Number.isFinite(seconds) || seconds <= 0) return null
  const earned = Math.max(1, Math.round(seconds)) * (escort ? 2 : 1)
  const ids = new Set()
  for (const c of s.cars) {
    if (c.work !== null) ids.add(c.work)
    for (const a of c.mounts) if (a.op !== null) ids.add(a.op)
  }
  const lead = leadOf(s)
  if (lead) ids.add(lead.id)
  // A projected expedition may have a shallow copy of the train. Never put
  // trial experience into the source roster.
  s.home = { ...s.home, crew: s.home.crew.slice() }
  const levels = []
  for (const id of ids) if (work(s, id, earned, false)) levels.push(id)
  return { earned, people: ids.size, levels }
}
export function validHome(s, exact, whole) {
  const h = s.home
  if (
    !exact(h, ['crew', 'lead', 'auto', 'room', 'seats']) ||
    typeof h.auto !== 'boolean' ||
    !Array.isArray(h.seats) ||
    h.seats.length !== 3 ||
    !h.seats.every((seat, i) => whole(seat) && seat <= 2 && (!seat || s.guests[i] !== null)) ||
    !Array.isArray(h.crew) ||
    h.crew.length !== passengers.length
  )
    return false
  for (const [id, r] of h.crew.entries()) {
    if (r === null) continue
    if (!s.copies[id] || !exact(r, Object.keys(novice))) return false
    if (
      !whole(r.xp) ||
      r.xp > maxXP ||
      !whole(r.tier) ||
      r.tier > 3 ||
      (r.tier > 0 && r.xp < thresholds[gates[r.tier - 1]])
    )
      return false
    if (
      !whole(r.affection) ||
      r.affection > 100 ||
      !Number.isInteger(r.gift) ||
      r.gift < -1 ||
      r.gift > 2 ||
      (r.gift >= 0 && r.affection === 0 && bond(s, id) < 100)
    )
      return false
    if (!whole(r.story) || r.story > 4 || typeof r.worn !== 'boolean' || (r.worn && !r.story)) return false
    if (r.story && bond(s, id) < (r.story >= 3 ? 20 : 5)) return false
  }
  if (h.lead !== null && (!owns(s, h.lead) || !recordOf(s, h.lead).story)) return false
  return validRoom(s, h.room, exact)
}
