import { ownedCars } from '../loadout.js'
import { manifest, expeditionGrowth } from './manifest.js'
import { combos, combat, support, heads } from './catalog.js'
import { weapons } from '../fleetCatalog.js'
import { passengers } from '../fleetCast.js'
import { memberBonus } from '../companions.js'

export const seconds = 60,
  hz = 30,
  limit = hz * seconds
export const titles = ['废土新兵', '钢铁车长', '黄金先锋', '钻石统帅', '传奇指挥官', '末日列王']
export const tierAt = (score) => Math.min(titles.length - 1, Math.floor(score / 100))
export const modes = { fair: '并轨排位', peak: '巅峰争霸', boss: '世界 BOSS' }
export const honors = ['赤金涂装', '电弧尾迹', '鎏金头像框', '星环炮焰', '末日列王称号']
export const dayAt = (now) => Math.max(1, Math.floor((now + 28800000) / 86400000))
export const weekAt = (day) => Math.floor((day + 3) / 7)
export const seasonAt = (day) => Math.floor((day + 3) / 28)
export const coachFor = (gun) => combat.find((c) => c.allowed.includes(gun))
export const supportFor = (id) => support.find((c) => c.id === id)
export const nameOf = (id) => (id === 'gauss' ? '重型电磁炮' : weapons[id].name)
export const badgeFor = (crew, gun) => passengers[crew].gun === (weapons[gun].affinity || gun)
export const basePlan = (own = false) => ({
  head: 0,
  first: 'frost',
  second: own ? 'rocket' : 'rail',
  coach: own ? 'cargo' : 'aegis',
  position: 1,
  captain: own ? 3 : 11,
})
export function lineOf(p) {
  const cars = [p.first, p.second].map((gun) => ({ id: coachFor(gun).id, gun }))
  cars.splice(p.position, 0, { id: p.coach, gun: null })
  return cars
}
export function linkage(cars) {
  const pair = combos.find((c) => cars.some((v) => v.gun === c.source) && cars.some((v) => v.gun === c.gun))
  if (!pair) return null
  const a = cars.findIndex((c) => c.gun === pair.source) + 1,
    b = cars.findIndex((c) => c.gun === pair.gun) + 1
  return { ...pair, a, b, bonus: pair.boost * (Math.abs(a - b) === 1 ? 1 : 0.6) }
}
export function rankOfHead(n) {
  return Number(n >= 2) + Number(n >= 4) + Number(n >= 8)
}
export const goalForHead = (n) => [1, 2, 4, 8, 8][rankOfHead(n) + Number(n > 0)]
export const rosterStats = () => ({ score: 0, top: 0, win: 0, loss: 0, draw: 0 })
export function freshLeague() {
  return {
    day: 0,
    fair: rosterStats(),
    peak: rosterStats(),
    plan: basePlan(),
    owned: basePlan(true),
    best: 0,
    daily: 0,
    paid: 0,
    bossRuns: 0,
    serial: 0,
    played: 0,
    record: 0,
    decor: true,
    auto: true,
    engines: [1, 0, 0, 0, 0, 0, 0, 0],
    target: 1,
    miss: 0,
    grants: 0,
    weekly: 0,
    logs: [],
    pending: null,
  }
}
// Monday 00:00 UTC+8. A running match owns the calendar until it settles.
// Rolling a phone clock back must never unlock a second set of daily rewards.
export function tickCalendar(a, now = Date.now()) {
  const day = dayAt(now)
  if (a.pending || day <= a.day) return false
  if (seasonAt(day) !== seasonAt(a.day)) a.fair = rosterStats()
  if (weekAt(day) !== weekAt(a.day)) {
    a.peak = rosterStats()
    a.weekly = 0
  }
  a.daily = a.paid = 0
  a.day = day
  return true
}
export const daysLeft = (a, mode) => (mode === 'peak' ? 7 - ((a.day + 3) % 7) : 28 - ((a.day + 3) % 28))
export function eligible(s, p, borrow = false) {
  return !!(
    Number.isInteger(p?.head) &&
    heads[p.head] &&
    Number.isInteger(p.captain) &&
    passengers[p.captain] &&
    Number.isInteger(p.position) &&
    p.position >= 0 &&
    p.position <= 2 &&
    coachFor(p.first) &&
    coachFor(p.second) &&
    coachFor(p.first) !== coachFor(p.second) &&
    supportFor(p.coach) &&
    (borrow ||
      (s.arena.engines[p.head] &&
        s.lab[p.first] &&
        s.lab[p.second] &&
        s.copies[p.captain] &&
        ownedCars(s).some((c) => c.id === p.coach)))
  )
}
export const focusHead = (a, id) => {
  if (a.pending || !Number.isInteger(id) || !heads[id] || a.engines[id] >= 8) return false
  a.target = id
  return true
}
export const freeRolls = (a) =>
  Math.max(0, Math.min(a.grants, 63) - (a.engines.reduce((n, k) => n + k, 0) - 1))
export function recruitEngine(a, rng = Math.random) {
  if (a.pending || !freeRolls(a)) return null
  const options = heads.map((h, i) => i).filter((i) => a.engines[i] < 8)
  if (!options.length) return null
  const id =
    a.miss === 4 ? a.target : options[Math.min(options.length - 1, Math.floor(rng() * options.length))]
  const prev = a.engines[id]++
  const promoted = rankOfHead(a.engines[id]) > rankOfHead(prev)
  a.miss = id === a.target ? 0 : a.miss + 1
  if (a.engines[a.target] === 8) a.target = options.find((i) => i !== id) ?? -1
  return { id, first: !prev, promoted, rank: rankOfHead(prev + 1) }
}
export function growthOf(s, p) {
  const level = s.cars[0].lv
  const tier = rankOfHead(s.arena.engines[p.head])
  const crew = memberBonus(
    s,
    p.captain,
    [p.first, p.second].some((g) => badgeFor(p.captain, g)),
  )
  const guns = [p.first, p.second].reduce((n, g) => n + Math.log2(s.lab[g] + 1) - 1, 0)
  const cars = lineOf(p).map(
    (c) => s.cars.find((row) => row.id === (supportFor(c.id) || coachFor(c.gun)).body)?.lv || 1,
  )
  const body = cars.reduce((n, lv) => n + Math.log2(lv + 1) - 1, 0)
  // Aim for useful differences without letting an uncapped save overflow a match.
  const bonus = Math.round(
    100 *
      (0.055 * tier + 0.043 * guns + 0.025 * body + 0.004 * crew + 0.011 * Math.log2(s.copies[p.captain])),
  )
  return { level, tier, bonus }
}
export function enlist(s, mode, seed, now = Date.now()) {
  const a = s.arena
  if (
    !Object.hasOwn(modes, mode) ||
    a.pending ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 4294967295
  )
    return null
  tickCalendar(a, now)
  const convoy = manifest(s)
  const scale =
    mode === 'fair' ? { level: 1, tier: 0, bonus: 0 } : expeditionGrowth(s, convoy, rankOfHead(convoy.count))
  const grade = mode === 'boss' ? 0 : tierAt(a[mode].score)
  a.serial++
  a.pending = { mode, seed, ...scale, grade, tick: 0, inputs: [], auto: s.line?.auto ?? a.auto, convoy }
  // Only new ring tickets opt in. 1.1/1.2 resumptions and both ranked
  // ladders retain their original input layout and damage rules.
  if (mode === 'boss' && s.tempest) a.pending.drive = s.tempest.auto
  return a.pending
}
export const bossPay = (damage, level) =>
  damage ? Math.max(1, Math.floor((damage / 16) * (1 + 0.073 * Math.log2(level)))) : 0
export const bossGrowth = (level) => 1 + 0.144 * Math.log2(level)
export const bossHit = (level, attack) => Math.round([222, 276, 325][attack % 3] * bossGrowth(level))
export const medals = ['完胜', '限时胜利', '惜败', '平局', '撤离']
export function applyResult(s, ticket, result) {
  const a = s.arena
  if (!ticket || a.pending !== ticket || !result) return null
  const { mode } = ticket,
    prior = a[mode]?.score || 0,
    oldRecord = a.best
  let delta = 0,
    coins = 0
  const { outcome, damage } = result
  const quit = outcome === 'retreat'
  let pulls = 0
  if (mode === 'boss') {
    if (!quit) {
      a.bossRuns++
      a.best = Math.max(a.best, damage)
      a.daily = Math.max(a.daily, damage)
      coins = Math.min(Number.MAX_SAFE_INTEGER - s.coins, Math.max(0, bossPay(damage, ticket.level) - a.paid))
      a.paid += coins
      s.coins += coins
    }
  } else {
    const row = a[mode],
      won = outcome === 'win',
      flat = outcome === 'draw'
    row[won ? 'win' : flat ? 'draw' : 'loss']++
    delta = won ? 30 : flat || prior === 0 ? 0 : -Math.min(prior, 12 + ticket.grade * 2)
    row.score += delta
    row.top = Math.max(row.top, row.score)
    a.record = Math.max(a.record, row.score)
  }
  if (!quit) {
    a.played++
    if ((a.played <= 2 || a.weekly < 3) && a.grants < 63) {
      a.grants++
      if (a.played > 2) a.weekly++
      pulls = 1
    }
  }
  const log = { mode, seed: ticket.seed, day: a.day, damage, outcome, delta, coins }
  a.logs.unshift(log)
  a.logs.length = Math.min(a.logs.length, 12)
  a.pending = null
  return {
    ...log,
    pulls,
    newRecord: !quit && mode === 'boss' && damage > oldRecord,
    prior,
    score: prior + delta,
    promotion: tierAt(prior + delta) > tierAt(prior),
  }
}
