import { allowedGuns } from '../loadout.js'
import { gunIds, weapons } from '../fleetCatalog.js'
import { heads, combos, support } from './catalog.js'
import { passengers } from '../fleetCast.js'
import { badgeFor } from './league.js'

// This stream only generates a roster. Delays are indexed by volley, never
// by rendered frames, so a slow phone and a restored game get the same AI.
export function series(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}
const call = [
  '落日',
  '灰烬',
  '断桥',
  '绯红',
  '逆风',
  '远山',
  '旧港',
  '锈海',
  '海雾',
  '白夜',
  '雪原',
  '暮光',
  '零号',
  '离岛',
  '雾都',
  '铁岭',
]
const sign = [
  '信使',
  '巡弋者',
  '萤火',
  '猎手',
  '哨兵',
  '海鸥',
  '短笛',
  '工程师',
  '旅人',
  '观测员',
  '黑猫',
  '游骑',
  '灯塔',
  '守望者',
  '流星',
  '飞艇',
]
export const policies = [
  ['截击', '优先打断重炮联动'],
  ['拆盾', '优先摧毁防护设施'],
  ['压制', '削弱前排再攻击车头'],
  ['追击', '瞄准最脆弱的车厢'],
  ['奇袭', '开局直取车头，随后转火'],
]
export function rival(seed, grade = 0) {
  const next = series(seed),
    pick = (a) => a[Math.floor(next() * a.length)]
  const name = pick(call) + pick(sign),
    pair = pick(combos),
    head = Math.floor(next() * heads.length)
  const style = Math.floor(next() * policies.length)
  const coach = next() < 0.31 ? pick(['aegis', 'reactor', 'medic', 'volt']) : pick(support).id
  const position = coach === 'aegis' && next() < 0.65 ? 1 : Math.floor(next() * 3)
  const reverse = next() < 0.5
  const trained = passengers.filter((p) => badgeFor(p.id, pair.gun) || badgeFor(p.id, pair.source))
  const captain = pick(next() < 0.44 + grade * 0.1 && trained.length ? trained : passengers).id
  return {
    name,
    style,
    head,
    first: reverse ? pair.gun : pair.source,
    second: reverse ? pair.source : pair.gun,
    coach,
    position,
    captain,
  }
}
// Sample only visible armor, stations, surviving weapons and public warnings.
// Steady targets are reconsidered on a cadence, not on every hit.
export function priority(target, style, grade, t, focus = -1) {
  const { hp, max, ward, cars, pair } = target
  const attackers = cars.map((c, j) => (c.gun && hp[j + 1] > 0 ? j + 1 : 0)).filter(Boolean)
  if (!attackers.length || hp[0] < max[0] * 0.12) return 0
  if (t > 54 && hp[0] / max[0] < 0.68) return 0
  if (style === 4 && t < Math.max(0, 8 - grade * 1.6)) return 0
  const support = cars.findIndex((c) => !c.gun) + 1
  const defended =
    support > 0 && hp[support] > 0 && ['aegis', 'medic', 'reactor', 'forge'].includes(cars[support - 1].id)
  if (style === 1 && defended && attackers.length === 2 && grade < 2 && t < 11) return support
  if (style === 2 && attackers.length < 2 && t < 32 && grade < 3) return 0
  if (style === 2 && grade < 2) return attackers[0]
  if (style === 2 && grade >= 4 && attackers.length === 2 && ward[attackers[1]] === 0) return attackers[1]
  if ((style === 0 || style === 4) && pair && hp[pair.b] && hp[pair.a] && grade < 4) return pair.b
  let best = -Infinity,
    choice = 0
  for (const index of attackers) {
    const exposure = 1 - (hp[index] + ward[index]) / max[index]
    const rating = exposure + (index === focus ? 0.2 : 0) + (pair?.b === index && style !== 3 ? 0.073 : 0)
    if (rating > best) {
      choice = index
      best = rating
    }
  }
  return choice
}
export function triggerDelay(side, ticket) {
  const phase = (ticket.seed ^ Math.imul(side.shots + 1, 0x9e3779b9)) >>> 0
  const delay = series(phase)()
  return delay * Math.max(0, 0.24 - ticket.grade * 0.085)
}

// Local opponents get the same number of vehicles, turret sockets and
// intrinsic launchers. Only the public starting manifest is sampled, never
// the player's commands, mid-battle HP or random frame timings.
export function rivalManifest(ticket, bot) {
  const next = series(ticket.seed ^ 0xe31da57b)
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor((i + 1) * next())
      ;[list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const original = ticket.convoy
  if (!original.cars[0].mounts.length) {
    const crew = shuffle(passengers.map((p) => p.id).filter((id) => id !== bot.captain))
    const cars = [original.cars[0], ...shuffle(original.cars.slice(1))].map((c, i) => {
      const allowed = allowedGuns(c.id)
      const mounts = c.mounts.map((slot) => {
        if (!slot.gun) return { ...slot }
        const gun =
          [bot.first, bot.second].find((g) => allowed.includes(g)) ||
          allowed[Math.floor(next() * allowed.length)]
        return { ...slot, gun, aim: weapons[gun].aim, op: slot.op == null ? null : crew.pop() }
      })
      return { ...c, mounts, work: i ? (c.work == null ? null : crew.pop()) : bot.captain }
    })
    return { ...original, head: bot.head, cars, charm: null }
  }
  const ids = original.cars.slice(1).map((c) => c.id)
  if (ids.length > 2 && !ids.includes(bot.coach)) {
    const replace = ids.findIndex((id) => !['guard', 'cargo', 'silo', 'carrier'].includes(id))
    if (replace >= 0) ids[replace] = bot.coach
  }
  shuffle(ids)
  const crew = shuffle(passengers.map((p) => p.id).filter((id) => id !== bot.captain))
  const slots = original.cars.flatMap((c) => c.mounts).filter((m) => m.gun)
  const choices = shuffle(gunIds.slice())
  let n = 0
  const cars = original.cars.map((c, i) => {
    const mounts = c.mounts.map((slot) => {
      if (!slot.gun) return { ...slot }
      const gun = n === 0 ? bot.first : n === 1 ? bot.second : choices[n % choices.length]
      const sample = slots[n++]
      return { ...sample, gun, op: slot.op == null ? null : crew.pop() }
    })
    return {
      ...c,
      id: i ? ids[i - 1] : 'engine',
      work: i ? (c.work == null ? null : crew.pop()) : bot.captain,
      mounts,
    }
  })
  return { ...original, head: bot.head, cars, charm: null }
}
