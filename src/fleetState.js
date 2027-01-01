import { bellDefaults } from './bell/catalog.js'
import { infinityDefaults } from './infinity/catalog.js'
import { tideDefaults } from './tide/catalog.js'
import { worksDefaults, workShift } from './railWorks.js'
import { capacityOf, fits, ownedCars } from './loadout.js'
import { activeLinks, linkPower } from './cataclysm/links.js'
import { stormDefaults } from './cataclysm/records.js'
import { journeyComplete, lineDefaults } from './line.js'
import { cannonScale } from './arena/catalog.js'
import { freshLeague } from './arena/league.js'
import { homeDefaults, fieldExperience, memberBonus, quickMind } from './companions.js'
import { networkDefaults, visited, countBits, tracks, stampsFor } from './railNetwork.js'
import { huntDefaults, beaten, recovered } from './huntData.js'
import { tuning } from './fleetArsenal.js'
import { freightDefaults, receiveSupplies, stock, alloyDiscount } from './fleetSupply.js'
import {
  carIds,
  chassis,
  weapons,
  gunIds,
  aims,
  lineIndex,
  links,
  affinity,
  personBonus,
  exchangeCost,
} from './fleetCatalog.js'
import { passengers, byGrade } from './fleetCast.js'
import { newOrders } from './fleetOrders.js'
import { circuit, isBoss, validStage } from './fleetRoutes.js'
import { linked } from './fleetCombos.js'
import { progressDefaults, rankOf, carLimit, chooseSSR, packRanks } from './fleetProgress.js'
import { gearDefaults, createCar, slotLevel, slotPower } from './fleetGear.js'
import { starBonus } from './fleetCatalog.js'
import { talentCooldown } from './fleetTalents.js'

// General wallet. The workshop tracks earned supply draws and copies separately.
export const units = { coins: '铆币', stars: '星晶', tickets: '招募券', medals: '信章' }
export const hour = 3600000,
  capacity = 12 * hour,
  max = Number.MAX_SAFE_INTEGER
export const plus = (x, y) => Math.min(max, x + y)
export const carOf = (s, id) => s.cars.find((c) => c.id === id)
export const countCrew = (s) => s.copies.filter(Boolean).length
const mount = (gun = null, op = null) => ({ gun, op, aim: gun ? weapons[gun].aim : 'close' })
export function journeyDefaults() {
  return {
    plans: [null, null, null],
    previous: null,
    guests: [null, null, null],
    visits: passengers.map(() => 0),
    endings: Array(8).fill(0),
    charm: null,
    bookmarks: Array(8).fill(null),
  }
}
export function newFleet(now = Date.now()) {
  const cars = [createCar('engine', 12), createCar('guard', 1, 4), createCar('cargo', 0)]
  return {
    format: 19,
    bell: bellDefaults(),
    infinity: infinityDefaults(),
    tide: tideDefaults(),
    works: worksDefaults(),
    reserve: [],
    vouchers: 0,
    tempest: stormDefaults(),
    line: lineDefaults(),
    arena: freshLeague(),
    home: homeDefaults(),
    network: networkDefaults(now),
    hunt: huntDefaults(),
    freight: freightDefaults(),
    gear: gearDefaults(),
    engineering: progressDefaults(),
    pilot: newOrders(),
    ...journeyDefaults(),
    coins: 1650,
    stars: 60,
    tickets: 10,
    medals: 0,
    cars,
    lab: Object.fromEntries(gunIds.map((g) => [g, Number(cars.some((c) => chassis[c.id].start === g))])),
    copies: passengers.map((p) => Number([0, 1, 2, 3, 4, 12].includes(p.id))),
    draws: 0,
    sinceSR: 0,
    sinceSSR: 0,
    log: [],
    trips: [],
    mail: [],
    best: 0,
    stage: 1,
    auto: true,
    speed: 1,
    wins: 0,
    kills: 0,
    lastAt: now,
    idleMs: 0,
    bank: 0,
    ticketMs: 0,
    claimed: [],
    daily: 0,
    orders: 0,
    lastPack: 0,
  }
}
export function earn(s, reward) {
  if (reward.vouchers) s.vouchers = plus(s.vouchers, reward.vouchers)
  for (const key of Object.keys(units)) if (reward[key]) s[key] = plus(s[key], reward[key])
}
export function canPay(s, cost) {
  return Object.entries(cost).every(
    ([k, n]) => Object.hasOwn(units, k) && Number.isSafeInteger(n) && n >= 0 && s[k] >= n,
  )
}
function pay(s, cost) {
  if (!canPay(s, cost)) return false
  for (const [k, n] of Object.entries(cost)) s[k] -= n
  return true
}
// A slot of -1 always means the car's work bench. Zero is a real turret.
export function posts(s) {
  const all = []
  for (const c of s.cars) {
    all.push({ car: c.id, slot: -1, person: c.work, gun: null, name: chassis[c.id].role })
    c.mounts.forEach(({ op, gun }, slot) => {
      if (fits(c.id, gun))
        all.push({ car: c.id, slot, person: op, gun, name: slot + 1 + ' 号 · ' + weapons[gun].name })
    })
  }
  return all
}
export const dutyOf = (s, id) => posts(s).find((t) => t.person === id)
export const postAt = (s, car, slot) => posts(s).find((t) => t.car === car && t.slot === slot)
export const specialty = (p, t) =>
  t.slot === -1
    ? p.car === (chassis[t.car]?.affinity || t.car)
    : p.gun === (weapons[t.gun]?.affinity || t.gun)
export function efficiency(s, t, id = t.person) {
  if (id === null) return t.slot === -1 ? 100 : 50
  const p = passengers[id]
  const match = specialty(p, t)
  return 100 + personBonus(p, s.copies[id]) + (match ? affinity : 0) + memberBonus(s, id, match)
}
function place(s, t, id) {
  const c = carOf(s, t.car)
  if (t.slot === -1) c.work = id
  else c.mounts[t.slot].op = id
}
export function assign(s, car, slot, id) {
  const to = postAt(s, car, slot)
  if (!to || to.person === id || (id !== null && (!Number.isInteger(id) || !s.copies[id] || tripOf(s, id))))
    return false
  const from = id === null ? null : dutyOf(s, id)
  // Moving into an occupied post swaps workers. Nobody can be in two places.
  if (from) place(s, from, to.person)
  place(s, to, id)
  return true
}
export function autoStaff(s, priorityCar) {
  const all = posts(s),
    on = new Set(all.map((t) => t.person)),
    filled = new Set()
  for (const trip of s.trips) on.add(trip.id)
  const pool = []
  for (const t of all.filter((t) => t.person === null)) {
    for (const p of passengers)
      if (!on.has(p.id) && s.copies[p.id])
        pool.push({
          id: p.id,
          t,
          weight: efficiency(s, t, p.id) - efficiency(s, t) + (priorityCar === t.car ? 200 : 0),
        })
  }
  for (const { id, t } of pool.sort((a, b) => b.weight - a.weight)) {
    if (filled.has(t) || on.has(id)) continue
    place(s, t, id)
    on.add(id)
    filled.add(t)
  }
  return filled.size
}
export function lineCounts(s, disabled) {
  const result = links.map(() => 0)
  for (const { person, car } of posts(s))
    if (person !== null && !disabled?.has(car)) result[lineIndex(person)]++
  return result
}
export function pairBonus(s, disabled) {
  const counts = lineCounts(s, disabled)
  return Object.fromEntries(links.map((link, i) => [link.key, (Math.floor(counts[i] / 2) * link.buff) / 100]))
}
// Arithmetic progressions allow late-game upgrades without a level table.
function batchPrice(first, step, n) {
  return n * (first + ((n - 1) * step) / 2)
}
// Add fabrication costs from each threshold onward. This is equivalent to
// buying one level at a time even for a six-figure batch.
function fabrication(lv, n, rows) {
  return rows.reduce((total, [start, price, step]) => {
    const first = Math.max(lv, start),
      count = Math.max(0, lv + n - first)
    return total + batchPrice(price + (first - start) * step, step, count)
  }, 0)
}
export function carPrice(c, n = 1) {
  if (c.id !== 'engine') return Infinity
  return fabrication(c.lv, n, [
    [1, 120, 34],
    [3, 170, 64],
    [5, 390, 141],
    [9, 1150, 265],
    [14, 1750, 410],
  ])
}
export function slotPrice(level, n = 1) {
  return fabrication(level, n, [
    [1, 70, 24],
    [3, 85, 37],
    [6, 235, 82],
    [10, 620, 150],
    [15, 1040, 215],
  ])
}
export function upgradeSlot(s, id, index, n = 1, useAlloy = false) {
  const lv = slotLevel(s, id, index)
  if (
    !carOf(s, id) ||
    !lv ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    !Number.isSafeInteger(lv + n) ||
    lv + n > s.cars[0].lv ||
    (useAlloy && (n !== 1 || s.freight.alloy < stock.alloyCost))
  )
    return false
  const price = slotPrice(lv, n)
  if (!pay(s, { coins: useAlloy ? price - alloyDiscount(price) : price })) return false
  if (useAlloy) s.freight.alloy -= stock.alloyCost
  s.gear.levels[id][index] += n
  return true
}
export function upgrade(s, id, n = 1) {
  const c = carOf(s, id)
  if (
    id !== 'engine' ||
    !c ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    !Number.isSafeInteger(c.lv + n) ||
    c.lv + n > carLimit(s, c) ||
    !pay(s, { coins: carPrice(c, n) })
  )
    return false
  c.lv += n
  return true
}
export function install(s, id, i, gun) {
  const slot = carOf(s, id)?.mounts[i]
  if (!Number.isInteger(i) || !slot || slot.gun === gun) return false
  if (gun === null) {
    if (posts(s).filter((t) => t.gun).length <= 1) return false
    Object.assign(slot, mount())
    return true
  }
  if (!fits(id, gun) || !s.lab[gun]) return false
  Object.assign(slot, mount(gun, slot.op))
  return true
}
export function aimAt(s, id, i, aim) {
  const a = carOf(s, id)?.mounts[i]
  if (!a?.gun || !Object.hasOwn(aims, aim)) return false
  a.aim = aim
  return true
}

export function benefits(s, c) {
  const amp = efficiency(s, { car: c.id, slot: -1, person: c.work }) / 100
  const base = {
    engine: 0.08 + 0.035 * (c.lv - 1),

    guard: 72 + 18 * (c.lv - 1),
    cargo: 9 + 3 * (c.lv - 1),
    forge: 2.5 + 0.62 * (c.lv - 1),
    frost: 0.24 + 0.045 * (c.lv - 1),
    volt: 0.12 + 0.026 * (c.lv - 1),
    silo: 22 + 4 * (c.lv - 1),
    carrier: 15 + 3 * (c.lv - 1),
    aegis: 22 + 5 * (c.lv - 1),
    medic: 3.1 + 0.63 * (c.lv - 1),
    reactor: 0.12 + 0.02 * (c.lv - 1),
    biolab: 0.2 + 0.025 * (c.lv - 1),
    radar: 0.28 + 0.04 * (c.lv - 1),
    hauler: 0.13 + 0.015 * (c.lv - 1),
    sky: 0.22 + 0.04 * (c.lv - 1),
  }
  const a =
    amp *
    (base[c.id] ?? 0.06 + Math.min(0.1, (c.lv - 1) * 0.01)) *
    (s.engineering.refits[c.id] === 1 && !capacityOf(c.id, 1) ? 1.25 : 1)
  return c.id === 'volt' ? a / (1 + a / 2) : a
}
export const carPower = (lv) => 1 + 0.13 * (lv - 1)
export const gunPower = (lv) => 1 + 0.11 * (lv - 1)
export function stats(s, disabled = null) {
  const b = pairBonus(s, disabled)
  const links = linkPower(activeLinks(s.cars, disabled))
  const freight = links.freight ? 1.18 : 1
  const values = Object.fromEntries(carIds.map((id) => [id, 0]))
  let hp = 90
  for (const c of s.cars) {
    if (!disabled?.has(c.id)) values[c.id] = benefits(s, c)
    hp += (40 + 13 * (c.lv - 1)) * (s.engineering.refits[c.id] === 2 ? 1.6 : 1)
  }
  const haste = 1 + b.haste + values.volt,
    power = (1 + values.engine) * (1 + b.damage) * (1 + values.reactor)
  const turrets = posts(s)
    .filter((t) => t.gun && !disabled?.has(t.car))
    .map((t) => {
      const c = carOf(s, t.car),
        g = weapons[t.gun]
      const refit = s.engineering.refits[c.id],
        rapid = refit === 1
      const level = slotLevel(s, c.id, t.slot)
      const stars = s.lab[t.gun]
      const bonus = starBonus(stars)
      const tuningData = tuning(s, t)
      const hit =
        (c.id === 'guard' ? 2.35 : 1.65) *
        (1 +
          (chassis[c.id].affinity && ['sprayer', 'maglev', 'arcCar', 'zenith'].includes(c.id)
            ? values[c.id]
            : 0)) *
        tuningData.force *
        ((g.hit * power * carPower(c.lv) * gunPower(stars) * slotPower(level) * efficiency(s, t)) / 100) *
        (rapid ? 0.92 : 1)
      const talents = [c.work, t.person].filter((id) => id !== null && s.mail.includes(id))
      const delays = Object.fromEntries(
        talents.map((id) => [id, talentCooldown(s.copies[id]) - quickMind(s, id)]),
      )
      const link = t.person === null ? null : linked(c, t.gun, s.cars, disabled)
      return {
        ...t,
        ...tuningData,
        key: t.car + '-' + t.slot,
        hit,
        stars,
        level,
        bonus,
        cd: g.cd / tuningData.rpm / haste / (rapid ? 1.25 : 1) / (t.gun === 'burst' ? 1 + 0.04 * bonus : 1),
        aim: c.mounts[t.slot].aim,
        talents,
        delays,
        refit,
        link,
        mod: s.engineering.mods[t.gun],
      }
    })
  for (const [id, gun, cd] of [
    ['silo', 'barrage', 2.55],
    ['carrier', 'swarm', 1.65],
  ]) {
    if (!values[id]) continue
    const c = carOf(s, id),
      refit = s.engineering.refits[id]
    turrets.push({
      car: id,
      slot: -2,
      aux: true,
      person: c.work,
      gun,
      key: id + '-aux',
      name: chassis[id].trait,
      hit: values[id] * power * (refit === 1 ? 0.92 : 1),
      cd: cd / haste / (refit === 1 ? 1.25 : 1),
      stars: c.lv,
      level: 1,
      bonus: starBonus(c.lv),
      aim: weapons[gun].aim,
      talents: [],
      delays: {},
      refit,
      link: null,
      mod: 0,
    })
  }
  const pos = s.cars.findIndex((c) => c.id === 'aegis')
  const cover = values.aegis ? s.cars.slice(pos - 1, pos + 2).map((c) => c.id) : []
  const dps = turrets.reduce((v, t) => v + t.hit / t.cd, 0)
  return {
    turrets,
    links,
    hp: Math.round((hp + values.guard) * (1 + b.armor)),
    cover,
    armorField: Math.round(cover.length * values.aegis),
    regen: values.forge + values.medic,
    haste,
    dps,
    power,
    values,
    pulse: dps * (1.55 + b.pulse) * cannonScale.adventure,
    pulseCd: 12 / Math.sqrt(haste * (1 + values.reactor)),
    air: 1 + values.sky + b.antiAir,
    elite: 1 + values.sky + b.elite,
    heavy: 1 + b.heavy,
    shatter: 1 + values.frost + b.shatter,
    prize: (1 + b.prize) * (1 + values.hauler) * freight,
    perMin: Math.min(max, Math.round((14 + values.cargo + 2 * s.best) * (1 + b.rate) * (1 + values.hauler) * freight)),
  }
}

// Accrue real time at the rate in effect BEFORE any change to the roster/level.
// Time is capped across sessions. A backwards wall clock cannot mint rewards.
export function accrue(s, now = Date.now(), perMin = stats(s).perMin) {
  const elapsed = Math.max(0, now - s.lastAt)
  s.lastAt = Math.max(s.lastAt, now)
  workShift(s, elapsed)
  const ms = Math.min(capacity - s.idleMs, elapsed)
  s.idleMs += ms
  s.bank = plus(s.bank, (ms * perMin) / 60000)
  s.ticketMs += ms
  return ms
}
export const pending = (s) => ({ coins: Math.floor(s.bank + 1e-8), tickets: Math.floor(s.ticketMs / hour) })
export function collect(s) {
  const result = pending(s)
  if (!result.coins && !result.tickets) return null
  earn(s, result)
  s.bank = Math.max(0, s.bank - result.coins)
  s.ticketMs %= hour
  s.idleMs = 0
  return result
}
export function drawChances(s) {
  // SR-or-better protection converts R to SR and leaves SSR at 5%.
  return s.sinceSSR === 39 ? [0, 0, 100] : s.sinceSR === 9 ? [0, 95, 5] : [65, 30, 5]
}
export function recruit(s, n, rng = Math.random) {
  if (![1, 10].includes(n) || !pay(s, { tickets: n })) return null
  const drawn = []
  for (let i = 0; i < n; i++) {
    const [r, sr] = drawChances(s),
      roll = rng() * 100
    const rank = roll < r ? 0 : roll < r + sr ? 1 : 2
    const list = byGrade[rank],
      sample = rng(),
      p = rank === 2 ? chooseSSR(s, list, sample) : list[Math.floor(sample * list.length)]
    s.sinceSSR = rank === 2 ? 0 : s.sinceSSR + 1
    s.sinceSR = rank > 0 ? 0 : s.sinceSR + 1
    const first = !s.copies[p.id],
      medals = first ? 1 : [2, 4, 8][rank]
    s.copies[p.id] = plus(s.copies[p.id], 1)
    earn(s, { medals })
    s.draws = plus(s.draws, 1)
    const result = { id: p.id, first, medals }
    drawn.push(result)
    s.log.unshift(result)
  }
  s.log.length = Math.min(40, s.log.length)
  return drawn
}
export function invite(s, id) {
  if (
    !Number.isInteger(id) ||
    !passengers[id] ||
    s.copies[id] ||
    !pay(s, { medals: exchangeCost(passengers[id]) })
  )
    return false
  s.copies[id] = 1
  return true
}

export const bundles = [
  {
    id: 'welcome',
    tab: 'gifts',
    icon: 'gift',
    name: '启程见面礼',
    once: true,
    cost: {},
    reward: { coins: 450, tickets: 2, medals: 3 },
  },
  {
    id: 'morning',
    tab: 'gifts',
    icon: 'sun',
    name: '每日补给',
    daily: true,
    cost: {},
    reward: { stars: 60, tickets: 1, coins: 250 },
  },
  {
    id: 'workshop',
    tab: 'gifts',
    icon: 'gear',
    name: '整备站礼包',
    once: true,
    cost: { stars: 120 },
    reward: { coins: 1500, tickets: 1 },
  },
  {
    id: 'meet',
    tab: 'gifts',
    icon: 'people',
    name: '同乡邀请函',
    once: true,
    cost: { stars: 300 },
    reward: { medals: 30, tickets: 3 },
  },
  {
    id: 'express',
    tab: 'gifts',
    icon: 'formation',
    name: '首列整备包',
    once: true,
    cost: { stars: 120 },
    reward: { vouchers: 3, coins: 900 },
  },
  {
    id: 'equipment',
    tab: 'shop',
    icon: 'gear',
    name: '装备补给券',
    cost: { stars: 60 },
    reward: { vouchers: 1 },
  },
  {
    id: 'equipmentFive',
    tab: 'shop',
    icon: 'formation',
    name: '定向五抽券包',
    cost: { stars: 270 },
    reward: { vouchers: 5 },
  },
  { id: 'one', tab: 'shop', icon: 'ticket', name: '招募券', cost: { stars: 60 }, reward: { tickets: 1 } },
  {
    id: 'ten',
    tab: 'shop',
    icon: 'ticket',
    name: '十连招募券',
    cost: { stars: 540 },
    reward: { tickets: 10 },
  },
  { id: 'coins', tab: 'shop', icon: 'chest', name: '铆币箱', cost: { stars: 60 }, reward: { coins: 900 } },
  {
    id: 'post',
    tab: 'shop',
    icon: 'journal',
    name: '远方来信',
    cost: { coins: 4200 },
    reward: { medals: 2 },
  },
]
export const charges = [120, 680, 1680]
export const packReward = (i) => ({ stars: charges[i], vouchers: [2, 5, 10][i] })
export function simulate(s, index) {
  if (
    !Number.isInteger(index) ||
    !charges[index] ||
    s.engineering.packs[index] ||
    rankOf(s) < packRanks[index]
  )
    return false
  s.engineering.packs[index] = true
  s.orders = plus(s.orders, 1)
  s.lastPack = charges[index]
  earn(s, packReward(index))
  return true
}
export function localDay(now = Date.now()) {
  const d = new Date(now)
  return d.getFullYear() * 10000 + 100 * (d.getMonth() + 1) + d.getDate()
}
export function bought(s, item, now = Date.now()) {
  return item.daily ? s.daily >= localDay(now) : item.once && s.claimed.includes(item.id)
}
export function trade(s, id, now = Date.now()) {
  const item = bundles.find((b) => b.id === id)
  if (!item || bought(s, item, now) || !pay(s, item.cost)) return false
  if (item.once) s.claimed.push(id)
  if (item.daily) s.daily = localDay(now)
  if (item.id === 'morning') receiveSupplies(s, stock.morning)
  earn(s, item.reward)
  return true
}
// These milestones share the task ledger. Opening, traversing and taking
// the high-risk route leave independent impressions on the same rail pass.
export const railHonours = [
  {
    id: 'firstBridge',
    name: '第一声汽笛',
    desc: '修好任意一座专线桥',
    target: 1,
    reward: { coins: 320, tickets: 1 },
    metric: (s) => countBits(s.network.bridges),
  },
  {
    id: 'fiveBridges',
    name: '六点零二分',
    desc: '修复五座专线桥',
    target: 5,
    reward: { tickets: 3, stars: 200 },
    metric: (s) => countBits(s.network.bridges),
  },
  {
    id: 'silverPass',
    name: '跨越五境',
    desc: '乘车跑通五条专线',
    target: 5,
    reward: { tickets: 4, medals: 10 },
    metric: (s) => countBits(s.network.express),
  },
  {
    id: 'gildedPass',
    name: '逆风邮差',
    desc: '在高风险下跑通五条专线',
    target: 5,
    reward: { tickets: 5, stars: 480 },
    metric: (s) => countBits(s.network.redExpress),
  },
]
export const goals = [
  {
    id: 'second',
    name: '一车双炮',
    desc: '一节车厢装上 2 座炮塔',
    target: 2,
    reward: { coins: 500, medals: 3 },
    metric: (s) => Math.max(...s.cars.map((c) => c.mounts.filter((a) => a.gun).length)),
  },
  {
    id: 'branch',
    name: '加挂新车',
    desc: '列车扩充至 4 节',
    target: 4,
    reward: { coins: 800, medals: 4 },
    metric: (s) => ownedCars(s).length,
  },
  {
    id: 'boss',
    name: '穿过锈谷',
    desc: '远征通关第 5 关',
    target: 5,
    reward: { coins: 1000, tickets: 1 },
    metric: (s) => s.best,
  },
  {
    id: 'dozen',
    name: '满座',
    desc: '招募 12 位不同的乘客',
    target: 12,
    reward: { medals: 8, coins: 300 },
    metric: countCrew,
  },
  {
    id: 'engine',
    name: '进化星海',
    desc: '星火机车升到 10 级',
    target: 10,
    reward: { coins: 1800, tickets: 3 },
    metric: (s) => s.cars[0].lv,
  },
  {
    id: 'crew',
    name: '万里同乡',
    desc: '同时安排 4 名同乡上岗',
    target: 4,
    reward: { medals: 6, stars: 30 },
    metric: (s) => Math.max(...lineCounts(s)),
  },
  {
    id: 'full',
    name: '移动要塞',
    desc: '列车扩充至 7 节',
    target: 7,
    reward: { coins: 2400, tickets: 4 },
    metric: (s) => ownedCars(s).length,
  },
  {
    id: 'story',
    name: '曙光城的来信',
    desc: '完成五程铁路护送或持有旧线通关记录',
    target: 1,
    reward: { medals: 15, tickets: 5 },
    metric: (s, r) => r.wins || Number(journeyComplete(s)),
  },
  {
    id: 'saved',
    name: '一张旧合影',
    desc: '接回三位队友，获得重逢车票',
    target: 1,
    reward: { medals: 15, stars: 300 },
    metric: (s, r) => Number(!!r.reunion || !!(s.line.tickets & 32)),
  },
  {
    id: 'rush',
    name: '海岸电台',
    desc: '应答红色信号弹并牵引救援，或持有旧版急援纪录',
    target: 1,
    reward: { coins: 1600, tickets: 3 },
    metric: (s, r) => Number(r.rush > 0 || s.network.saved > 0),
  },
  {
    id: 'rivals',
    name: '双轨追逐',
    desc: '击破不同种类的敌方列车',
    target: 3,
    reward: { coins: 800, medals: 5 },
    metric: beaten,
  },
  {
    id: 'spoils',
    name: '完好交付',
    desc: '胜利后累计缴获物资车',
    target: 8,
    reward: { coins: 1800, tickets: 2 },
    metric: recovered,
  },
  {
    id: 'ark',
    name: '穿越永夜',
    desc: '摧毁终焉方舟号',
    target: 1,
    reward: { stars: 300, medals: 10 },
    metric: (s) => s.hunt.records[5].wins,
  },
  {
    id: 'unbroken',
    name: '一个也不能少',
    desc: '分别战胜六种敌车且每战均无车厢失能',
    target: 6,
    reward: { stars: 400, tickets: 4 },
    metric: (s) => s.hunt.records.filter((r) => r.intact).length,
  },
  {
    id: 'traverse',
    name: '八站重逢',
    desc: '点亮旧路腹地全部八座车站',
    target: 8,
    reward: { tickets: 3, medals: 8 },
    metric: (s) => countBits(stampsFor(s.network.lines, 0)),
  },
  {
    id: 'siding',
    name: '重绘时刻表',
    desc: '走遍旧路腹地十三条线路',
    target: 13,
    reward: { stars: 200, coins: 900 },
    metric: (s) => countBits(s.network.lines % 8192),
  },
  {
    id: 'letters',
    name: '八段电波',
    desc: '带着不同类别的沿途事件记录到站',
    target: 8,
    reward: { stars: 120, tickets: 2 },
    metric: (s) => countBits(s.network.signals),
  },
  {
    id: 'eclipse',
    name: '日落之前',
    desc: '击破隐藏首领归零日轮并到站',
    target: 1,
    reward: { tickets: 2, medals: 5 },
    metric: (s) => s.network.guards,
  },
  {
    id: 'arsenal',
    name: '钢铁长城',
    desc: '收集 15 节车体（含待命）',
    target: 15,
    reward: { coins: 5000, tickets: 5 },
    metric: (s) => ownedCars(s).length,
  },
  {
    id: 'family',
    name: '灯火长街',
    desc: '集齐 80 位乘客',
    target: 80,
    reward: { stars: 1200, coins: 80000 },
    metric: countCrew,
  },
  ...['雾潮列港', '霜冠山脊', '赤镜荒海', '天穹林海'].map((name, i) => ({
    id: 'region' + (i + 1),
    name: ['潮汐如约', '雪线以北', '追日旅人', '林海之上'][i],
    desc: '收齐' + name + '八封来信',
    target: 8,
    reward: { coins: 1100, medals: 5, tickets: 2 },
    metric: (s) => countBits(stampsFor(s.network.lines, i + 1)),
  })),
  {
    id: 'meridian',
    name: '六点零一分',
    desc: '收齐五境全部站台来信',
    target: 40,
    reward: { tickets: 6, stars: 500 },
    metric: visited,
  },
  {
    id: 'spectrum',
    name: '山海相连',
    desc: '走遍 52 条铁路与联络线',
    target: tracks.length,
    reward: { tickets: 5, stars: 800 },
    metric: (s) => countBits(s.network.lines),
  },
  ...railHonours,
]
export function goalState(s, g, record = {}) {
  const done = s.claimed.includes(g.id),
    value = done ? g.target : Math.min(g.target, g.metric(s, record))
  return { value, done, ready: !done && value >= g.target }
}
export function takeGoal(s, id, record = {}) {
  const g = goals.find((g) => g.id === id)
  if (!g || !goalState(s, g, record).ready) return false
  s.claimed.push(g.id)
  earn(s, g.reward)
  return true
}
export function stagePrize(s, stage, prize = stats(s).prize) {
  const first = s.best < stage,
    boss = isBoss(stage)
  // Only the stop that sets a new record earns crystals and tickets.
  // Skipped stops and later replays never pay another first-clear bonus.
  const tier = stage > circuit ? 2 : 1
  const tickets = stage % circuit === 0 ? 5 : stage > circuit ? 2 : Math.ceil(stage / 10)
  return {
    coins: Math.min(max, Math.round((45 + stage * 5) * (boss ? 1.7 : 1) * (first ? 2 : 1) * prize)),
    stars: first ? (boss ? 30 : 5) * tier : 0,
    tickets: first && boss ? tickets : 0,
  }
}
export function clearStage(s, prize) {
  const reward = stagePrize(s, s.stage, prize)
  if (s.stage > s.best && isBoss(s.stage)) receiveSupplies(s, stock.firstBoss)
  earn(s, reward)
  s.wins = plus(s.wins, 1)
  s.best = Math.max(s.best, s.stage)
  if (s.auto) s.stage = plus(s.stage, 1)
  return reward
}
export function travel(s, n, auto = false) {
  if (!validStage(n) || typeof auto !== 'boolean') return false
  s.stage = n
  s.auto = auto
  s.pilot.retryIn = 0
  return true
}

// Reserve passengers can run one errand each. Only wall time already accounted
// for by accrue() counts. No background timers, duplicate awards or paid skips.
export const errands = [
  ['修好旧电台', 1, 65, 2, 0],
  ['为灯塔送电', 5, 210, 6, 0],
  ['接引雪山向导', 15, 480, 14, 1],
  ['护送炉芯', 30, 840, 24, 2],
  ['收集越冬种子', 60, 1400, 36, 3],
  ['勘察新桥', 90, 1850, 46, 4],
  ['补给缺水驿站', 120, 2300, 58, 5],
  ['搭建巡演舞台', 180, 3100, 68, 6],
  ['运回旧城图纸', 240, 3800, 85, 7],
  ['点亮全街花灯', 360, 5400, 120, 9],
].map(([title, minutes, coins, stars, medals], i) => ({
  title,
  minutes,
  ms: minutes * 60000,
  reward: { coins, stars, medals },
  line: links[i].line,
}))
export const tripOf = (s, id) => s.trips.find((t) => t.id === id)
export const remaining = (s, t) => Math.max(0, errands[t.route].ms - (s.lastAt - t.at))
export function errandPay(route, id) {
  const reward = { ...errands[route].reward }
  if (lineIndex(id) === route) reward.coins = Math.round(reward.coins * 1.5)
  return reward
}
export function sendTrip(s, route, id) {
  if (
    s.trips.length >= 3 ||
    !Number.isInteger(route) ||
    !errands[route] ||
    s.trips.some((t) => t.route === route)
  )
    return false
  if (!Number.isInteger(id) || !s.copies[id] || tripOf(s, id) || dutyOf(s, id)) return false
  s.trips.push({ id, route, at: s.lastAt })
  return true
}
export function endTrip(s, id, recall = false) {
  const t = tripOf(s, id)
  if (!t) return null
  const ms = remaining(s, t)
  if (ms && !recall) return null
  s.trips.splice(s.trips.indexOf(t), 1)
  if (ms) return { reward: {}, recalled: true }
  const reward = errandPay(t.route, id)
  earn(s, reward)
  const fresh = !s.mail.includes(id)
  if (fresh) s.mail.unshift(id)
  fieldExperience(s, id, errands[t.route].minutes)
  return { reward, fresh, recalled: false }
}
