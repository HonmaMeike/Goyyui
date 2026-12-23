import { assign, dutyOf, sendTrip, tripOf, errands, earn } from './fleetState.js'
import { episodes, proceed, readyStory } from './fleetEpisodes.js'

// A fieldwork shortcut from a locked chapter. Confirming it can free the
// operator, but never do so if the route has just filled or another trip owns it.
export function shortTrip(s) {
  if (s.trips.length >= 3) return -1
  return errands.findIndex((r, i) => !s.trips.some((t) => t.route === i))
}
export function seekLetter(s, person, route, allowRest = false) {
  if (
    !Number.isInteger(person) ||
    !s.copies[person] ||
    tripOf(s, person) ||
    s.mail.includes(person) ||
    route < 0 ||
    route !== shortTrip(s)
  )
    return false
  const post = dutyOf(s, person)
  if (post && (!allowRest || !assign(s, post.car, post.slot, null))) return false
  return sendTrip(s, route, person)
}
export function turnPage(s, id, action) {
  const progress = proceed(s, id, action)
  if (progress?.first) earn(s, episodes[id].reward)
  return progress
}
export function unread(s) {
  return episodes.some((e) => readyStory(s, e.id) && !s.endings[e.id])
}
export const rooms = [
  {
    name: '餐车',
    title: '小满食堂',
    icon: 'cup',
    action: '递份便当',
    tag: '钟声响了，给值班的伙伴留口热的。',
    ink: '#ffb86d',
    reward: { coins: 150 },
  },
  {
    name: '宿舍',
    title: '星河卧铺',
    icon: 'moon',
    action: '送张晚安卡',
    tag: '夜灯留在枕边，明信片挂在窗前。',
    ink: '#aaaeff',
    reward: { stars: 5 },
  },
  {
    name: '工坊',
    title: '齿轮小铺',
    icon: 'gear',
    action: '一起修零件',
    tag: '拧紧最后一颗螺丝，试试新挂件。',
    ink: '#5de0c1',
    reward: { medals: 1 },
  },
]
export function available(s, id) {
  return Number.isInteger(id) && !!s.copies[id] && !tripOf(s, id)
}
export function visited(s, room, id) {
  return !!(s.visits[id] & (1 << room))
}
export function arrange(s, room, id) {
  if (!Number.isInteger(room) || !rooms[room] || !available(s, id)) return false
  if (s.guests[room] !== id) s.home.seats[room] = 0
  s.guests[room] = id
  return true
}
export function spendTime(s, room, id) {
  if (!Number.isInteger(room) || !rooms[room] || !available(s, id) || visited(s, room, id)) return null
  s.visits[id] |= 1 << room
  const reward = rooms[room].reward
  earn(s, reward)
  return reward
}
export function company(s, room) {
  const focus = s.guests[room],
    favorites = [
      [0, 3, 2],
      [12, 3, 0],
      [4, 1, 2],
    ][room]
  // Dynamically populate the scene even if the invited passenger is out.
  // A passenger coming back from fieldwork returns to their chosen seat.
  const pool = [...new Set([focus, ...favorites, ...s.copies.keys()])].filter((id) => available(s, id))
  const slot = s.home?.seats[room] || 0
  if (slot && pool[0] === focus) [pool[slot], pool[0]] = [focus, pool[slot]]
  return pool.slice(0, 3)
}
export const seatActivities = [
  ['吃饭', '吃饭', '端菜'],
  ['看书', '小睡', '看书'],
  ['检修', '检修', '散步'],
]
export function nextSeat(s, room, id) {
  const group = company(s, room),
    actions = seatActivities[room]
  if (!group.includes(id)) return -1
  const current = actions[group.indexOf(id)]
  return actions.findIndex((a) => a !== current)
}
export function swapActivity(s, room, id) {
  if (!Number.isInteger(room) || !rooms[room] || !available(s, id)) return false
  const dest = nextSeat(s, room, id)
  if (dest < 0 || !arrange(s, room, id)) return false
  s.home.seats[room] = dest
  return true
}

// Story activities have no timers in storage. Backing out mid-action leaves
// a checkpoint on that exact page, and completing the activity moves past it.
export const lamps = ['红', '金', '蓝']
const phrases = { 0: [2, 1, 0], 4: [1, 0, 2, 1], 6: [0, 1, 1, 2, 0] }
export function makeTask(i, easy = false) {
  const type = episodes[i].nodes.task.action
  const base = { type, easy, fail: false, won: false }
  if (type === 'signal') return { ...base, sequence: phrases[i], sent: [], wrong: false }
  if (type === 'cable')
    return {
      ...base,
      playing: false,
      time: 0,
      limit: easy ? 22 : 12,
      locks: 0,
      misses: 0,
      cool: 0,
      pos: 0,
      left: 0.3,
      width: easy ? 0.39 : 0.255,
    }
  // Water, steam and light each follow a different continuous, non-branching
  // three-by-two pipe path. Ports are clockwise N/E/S/W, indices 0 to 3.
  const path = { 2: [0, 1, 4, 5], 3: [0, 3, 4, 1, 2, 5], 7: [0, 3, 4, 5] }[i]
  const order = [-1, ...path, 6]
  const dest = Array(6).fill(null)
  const side = (u, v) =>
    u === 0 && v === -1 ? 3 : u === 5 && v === 6 ? 1 : { 1: 1, 3: 2, '-1': 3, '-3': 0 }[v - u]
  path.forEach((v, j) => {
    dest[v] = [side(v, order[j]), side(v, order[j + 2])]
  })
  // Distinct starting orientations, with a working inlet in the tutorial.
  const turns = { 2: [0, 3, 0, 0, 1, 1], 3: [1, 3, 2, 2, 1, 3], 7: [3, 0, 0, 1, 1, 3] }[i]
  return { ...base, dest, turns, path }
}
export const pipePorts = (a, i) => a.dest[i]?.map((d) => (d + a.turns[i]) % 4) || []
export function connected(a) {
  const lit = []
  for (const key of a.path) {
    const ports = pipePorts(a, key)
    if (!ports.includes(a.dest[key][0])) break
    lit.push(key)
    if (!ports.includes(a.dest[key][1])) break
  }
  return lit
}
export function cableTick(a, dt) {
  if (!a?.playing || a.type !== 'cable' || a.won || a.fail) return
  a.time = Math.min(a.limit, a.time + dt)
  a.cool = Math.max(0, a.cool - dt)
  const t = a.time * (a.easy ? 0.48 : 0.76)
  a.pos = 1 - Math.abs(1 - (t % 2))
  if (a.time >= a.limit) {
    a.fail = true
    a.playing = false
  }
}
export const inGreen = (a) => a.pos >= a.left && a.pos <= a.left + a.width
export function playTask(a, n) {
  if (a.won || a.fail) return false
  if (a.type === 'cable') {
    if (!a.playing) {
      a.playing = true
      return true
    }
    if (a.cool > 0) return false
    if (inGreen(a)) {
      a.locks++
      a.won = a.locks === 2
      a.left = a.easy ? 0.59 : 0.695
    } else a.misses++
    a.cool = 0.32
  } else if (a.type === 'signal') {
    if (!Number.isInteger(n) || !lamps[n]) return false
    a.wrong = n !== a.sequence[a.sent.length]
    if (a.wrong) a.sent = []
    else a.sent.push(n)
    a.won = a.sent.length === a.sequence.length
  } else {
    if (!Number.isInteger(n) || !a.dest[n]) return false
    a.turns[n] = (a.turns[n] + 1) % 4
    a.won = a.path.every((key) => a.dest[key].every((p) => pipePorts(a, key).includes(p)))
  }
  return true
}
