import { bellDefaults, validBell } from './bell/catalog.js'
import { validStage } from './fleetRoutes.js'
import { infinityDefaults, upgradeInfinity, validInfinity } from './infinity/catalog.js'
import { tideDefaults, validTide } from './tide/catalog.js'
import { stormDefaults, validStorm } from './cataclysm/records.js'
import { validArena } from './arena/validation.js'
import { heads } from './arena/catalog.js'
import { lineDefaults, validLine } from './line.js'
import { freshLeague } from './arena/league.js'
import { homeDefaults, validHome } from './companions.js'
import { worksDefaults, validWorks } from './railWorks.js'
import { expressDefaults, networkDefaults, validNetwork, stations } from './railNetwork.js'
import { huntDefaults } from './huntData.js'
import { validHunt } from './fleetArsenal.js'
import { freightDefaults, validFreight } from './fleetSupply.js'
import { SaveSlot, MAX_SAVE_SIZE, browserStorage } from './saves.js'
import { fits, trainLimit, capacityOf, availableGun, ownedCars, park } from './loadout.js'
import { weapons } from './fleetCatalog.js'
import {
  slotPrice,
  plus,
  newFleet,
  journeyDefaults,
  capacity,
  hour,
  bundles,
  goals,
  railHonours,
  charges,
  errands,
} from './fleetState.js'
import { gearDefaults, validGear } from './fleetGear.js'
import { validPlan } from './fleetFormations.js'
import { newOrders, validOrders, recoverLegacyPatrol } from './fleetOrders.js'
import { progressDefaults, validProgress } from './fleetProgress.js'
import { episodes, ownsTrinket, readyStory } from './fleetEpisodes.js'
import { passengers } from './fleetCast.js'
import { carIds, gunIds, aims, sockets, chassis } from './fleetCatalog.js'
const whole = (v, min = 0) => Number.isSafeInteger(v) && v >= min
const exact = (v, keys) =>
  !!v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k))
const keys = Object.keys(newFleet(1))
// Formats 15 and 16 have identical keys but different patrol semantics.
const v18 = keys.filter((k) => k !== 'bell')
const v16 = v18.filter((k) => k !== 'infinity')
const v14 = v16.filter((k) => k !== 'tide')
const v13 = v14.filter((k) => k !== 'works')
const oldNetwork = Object.keys(networkDefaults(1)).filter((k) => !Object.hasOwn(expressDefaults(), k))
const v12 = v13.filter((k) => k !== 'reserve' && k !== 'vouchers')
const v11 = v12.filter((k) => k !== 'tempest')
const v10 = v11.filter((k) => k !== 'line')
const v9 = v10.filter((k) => k !== 'arena')
const v8 = v9.filter((k) => k !== 'home')
const v7 = v8.filter((k) => k !== 'network')
const v6 = v7.filter((k) => k !== 'hunt')
const v5 = v6.filter((k) => k !== 'freight')
const v4 = v5.filter((k) => k !== 'gear')
const v3 = v4.filter((k) => k !== 'engineering')
const v2 = v3.filter((k) => k !== 'pilot')
const older = v2.filter((k) => !Object.hasOwn(journeyDefaults(), k))
const fixed = (array, n) => Array.isArray(array) && array.length === n
function validJourney(s) {
  if (!fixed(s.plans, 3) || ![...s.plans, s.previous].every((plan) => validPlan(s, plan, exact))) return false
  if (!fixed(s.guests, 3) || !s.guests.every((k) => k === null || (whole(k) && s.copies[k]))) return false
  if (
    !fixed(s.visits, passengers.length) ||
    !s.visits.every((v, i) => whole(v) && v <= 7 && (!v || s.copies[i]))
  )
    return false
  if (!fixed(s.endings, episodes.length) || !fixed(s.bookmarks, episodes.length)) return false
  for (const { id, nodes } of episodes) {
    const mask = s.endings[id],
      page = s.bookmarks[id]
    if (!whole(mask) || mask > 3) return false
    if (page !== null && (typeof page !== 'string' || !Object.hasOwn(nodes, page))) return false
    if ((mask || page) && !readyStory(s, id)) return false
  }
  return s.charm === null || ownsTrinket(s, s.charm)
}
// Decode the previous shape strictly before adding defaults. Never accept a
// format number edited down to smuggle partial progress or unknown fields.
const oldCars = ['engine', 'guard', 'cargo', 'forge', 'frost', 'volt', 'sky']
const oldGuns = ['burst', 'frost', 'rocket', 'arc', 'rail', 'flak', 'ember', 'laser']
function legacyLayout(cars) {
  return (
    Array.isArray(cars) && cars.every((c, i) => oldCars.includes(c?.id) && (i >= 3 || c.id === oldCars[i]))
  )
}
function extendCatalog(s, format) {
  if (
    !exact(s.lab, oldGuns) ||
    !legacyLayout(s.cars) ||
    !Array.isArray(s.plans) ||
    ![...s.plans, s.previous].every((p) => p === null || legacyLayout(p))
  )
    return s
  const p = s.engineering,
    g = s.gear
  if (format >= 4 && (!exact(p?.refits, oldCars) || !exact(p?.mods, oldGuns))) return s
  if (
    format >= 5 &&
    (!exact(g?.levels, oldCars) || !exact(g?.car?.parts, oldCars.slice(1)) || !exact(g?.gun?.parts, oldGuns))
  )
    return s
  const base = progressDefaults(),
    gear = gearDefaults()
  return {
    ...s,
    format: 7,
    hunt: huntDefaults(),
    lab: { ...base.mods, ...s.lab },
    engineering: { ...p, refits: { ...base.refits, ...p.refits }, mods: { ...base.mods, ...p.mods } },
    gear: {
      ...g,
      levels: { ...gear.levels, ...g.levels },
      car: { ...g.car, parts: { ...gear.car.parts, ...g.car.parts } },
      gun: { ...g.gun, parts: { ...gear.gun.parts, ...g.gun.parts } },
    },
  }
}
export function migrateFleet(raw) {
  if (raw?.format >= 19) return raw
  const s = raw?.format === 18 ? raw : toFate(raw)
  if (s?.format !== 18 || !exact(s, v18)) return raw
  return { ...s, format: 19, bell: bellDefaults() }
}
function toFate(raw) {
  if (raw?.format === 17) {
    if (!exact(raw, v18) || !validInfinity(raw, exact, whole, true)) return raw
    return { ...raw, format: 18, infinity: upgradeInfinity(raw.infinity) }
  }
  const s = raw?.format === 16 ? raw : toAdvance(raw)
  if (s?.format !== 16 || !exact(s, v16)) return raw
  return { ...s, format: 18, infinity: infinityDefaults() }
}
// A freely selected challenge may now exceed the previous record. Only
// interpret a stopped patrol as a pending retry while upgrading an old save.
function toAdvance(raw) {
  const s = toTide(raw)
  if (s?.format !== 15 || !exact(s, v16)) return raw
  const old = s.pilot
  if (
    s.stage > s.best + 1 || s.best > s.wins ||
    old?.loss?.stage > s.best + 1 ||
    (old?.retryIn && !old.on) ||
    (old?.away && old.away.to - old.away.from > old.away.wins)
  ) return raw
  return recoverLegacyPatrol({ ...s, format: 16 })
}
function toTide(s) {
  const format = s?.format
  if (s?.format === 1 && exact(s, older)) s = { ...s, ...journeyDefaults(), format: 2 }
  if (s?.format === 2 && exact(s, v2)) s = { ...s, pilot: newOrders(), format: 3 }
  if (s?.format === 3 && exact(s, v3))
    s = { ...s, engineering: progressDefaults(charges.indexOf(s.lastPack)), format: 4 }
  if (
    s?.format === 4 &&
    exact(s, v4) &&
    Array.isArray(s.cars) &&
    s.cars.every((c) => carIds.includes(c?.id) && s.lab?.[chassis[c.id].start])
  ) {
    // All former levels already have the same stat scaling and hardpoints.
    // No reroll, re-equip or lossy refund, even above present traction limits.
    s = { ...s, gear: gearDefaults(), format: 5 }
  }
  if (s?.format === 5 && exact(s, v5)) s = { ...s, freight: freightDefaults(), format: 6 }
  if (s?.format === 6 && exact(s, v6)) s = extendCatalog(s, format)
  if (s?.format === 7 && exact(s, v7) && whole(s.lastAt, 1))
    s = { ...s, format: 8, network: networkDefaults(s.lastAt) }
  if (s?.format === 8 && exact(s, v8)) s = { ...s, format: 9, home: homeDefaults() }
  if (s?.format === 9 && exact(s, v9)) s = { ...s, format: 10, arena: freshLeague() }
  if (s?.format === 10 && exact(s, v10) && whole(s.network?.legs))
    s = { ...s, format: 11, line: { ...lineDefaults(s.network.legs), auto: s.arena?.auto ?? true } }
  if (s?.format === 11 && exact(s, v11)) s = { ...s, format: 12, tempest: stormDefaults() }
  if ((s?.format === 12 && exact(s, v12)) || (s?.format === 13 && exact(s, v13))) {
    // Only our own migration from versions 1–7 creates today's network.
    if (format >= 8 && !exact(s.network, oldNetwork)) return s
    const upgraded = {
      ...s,
      network: { ...s.network, ...expressDefaults() },
      works: worksDefaults(),
      tide: tideDefaults(),
    }
    if (s.format === 13) return { ...upgraded, format: 15 }
    const result = refitLegacy(upgraded, format)
    return result.format === 15 ? result : s
  }
  if (s?.format === 14 && exact(s, v14)) return { ...s, tide: tideDefaults(), format: 15 }
  return s
}
const claimIds = new Set([...goals, ...bundles.filter((b) => b.once)].map((b) => b.id))
// Validate the original, unmodified slots and every crew reference before
// converting. Removed hardpoints return their base cost and loose parts.
function refitLegacy(input, source) {
  const s = structuredClone(input)
  const before = carIds.slice(0, 15)
  if (source >= 7) {
    if (
      !exact(s.engineering?.refits, before) ||
      !exact(s.gear?.levels, before) ||
      !exact(s.gear?.car?.parts, before.slice(1))
    )
      return input
    for (const id of carIds.slice(15)) {
      s.engineering.refits[id] = 0
      s.gear.levels[id] = [1, 1, 1, 1]
      s.gear.car.parts[id] = 0
    }
  }
  s.reserve = []
  s.vouchers = 0
  if (!validate(s, true)) return input
  function convert(cars, live = false) {
    if (!cars) return null
    const cleaned = cars.map((c) => {
      if (!capacityOf(c.id, 1)) {
        if (live)
          c.mounts.forEach((_, i) => {
            const level = s.gear.levels[c.id][i]
            if (level > 1) s.coins = plus(s.coins, slotPrice(1, level - 1))
            s.gear.levels[c.id][i] = 1
            delete s.hunt.rigs[c.id + '-' + i]
          })
        return { ...c, mounts: [] }
      }
      return {
        ...c,
        mounts: c.mounts.map((m) => {
          if (!m.gun || fits(c.id, m.gun)) return m
          const gun = availableGun(s, c.id)
          return gun ? { ...m, gun, aim: weapons[gun].aim } : { gun: null, op: null, aim: 'close' }
        }),
      }
    })
    const active = cleaned.slice(0, trainLimit)
    if (!active.some((c) => c.mounts.some((m) => m.gun))) {
      const guard = cleaned.find((c) => c.id === 'guard')
      if (!active.includes(guard)) active[trainLimit - 1] = guard
      guard.mounts[0] = { gun: 'burst', aim: weapons.burst.aim, op: null }
    }
    if (live) s.reserve = cleaned.filter((c) => !active.includes(c)).map(park)
    return active
  }
  s.cars = convert(s.cars, true)
  s.plans = s.plans.map((p) => convert(p))
  s.previous = convert(s.previous)
  s.format = 15
  return s
}
export function validFleet(s) {
  return validate(s, false)
}
function validate(s, legacy) {
  if (
    !exact(s, legacy ? v16 : keys) ||
    s.format !== (legacy ? 12 : 19) ||
    typeof s.auto !== 'boolean' ||
    ![1, 2].includes(s.speed)
  )
    return false
  if (
    ![
      'coins',
      'vouchers',
      'stars',
      'tickets',
      'medals',
      'best',
      'wins',
      'kills',
      'draws',
      'sinceSR',
      'sinceSSR',
      'orders',
      'daily',
      'ticketMs',
      'idleMs',
    ].every((k) => whole(s[k]))
  )
    return false
  if (
    !validStage(s.stage) ||
    (s.best > 0 && !s.wins) ||
    s.sinceSR > 9 ||
    s.sinceSSR > 39 ||
    s.sinceSR > s.sinceSSR ||
    s.sinceSSR > s.draws
  )
    return false
  if (
    !whole(s.lastAt, 1) ||
    s.idleMs > capacity ||
    s.ticketMs >= capacity + hour ||
    s.ticketMs < s.idleMs ||
    s.ticketMs - s.idleMs >= hour ||
    !Number.isFinite(s.bank) ||
    s.bank < 0 ||
    s.bank > Number.MAX_SAFE_INTEGER
  )
    return false
  if (s.daily > 99991231 || (s.orders ? !charges.includes(s.lastPack) : s.lastPack !== 0)) return false
  if (
    !Array.isArray(s.claimed) ||
    s.claimed.length !== new Set(s.claimed).size ||
    !s.claimed.every((k) => claimIds.has(k))
  )
    return false
  if (
    !Array.isArray(s.copies) ||
    s.copies.length !== passengers.length ||
    !s.copies.every((n) => whole(n)) ||
    ![0, 1, 2, 3, 4, 12].every((i) => s.copies[i])
  )
    return false
  if (
    !Array.isArray(s.log) ||
    s.log.length !== Math.min(40, s.draws) ||
    !s.log.every(
      (r) =>
        exact(r, ['id', 'first', 'medals']) &&
        whole(r.id) &&
        s.copies[r.id] &&
        typeof r.first === 'boolean' &&
        r.medals === (r.first ? 1 : [2, 4, 8][passengers[r.id].rank]),
    )
  )
    return false
  if (!exact(s.lab, gunIds) || !gunIds.every((id) => whole(s.lab[id]))) return false
  if (
    !Array.isArray(s.reserve) ||
    !Array.isArray(s.cars) ||
    s.cars.length < 3 ||
    s.cars.length > (legacy ? 15 : trainLimit) ||
    ownedCars(s).length > carIds.length
  )
    return false
  const seen = new Set(),
    staff = new Set()
  function unique(id) {
    if (id === null) return true
    if (!whole(id) || !s.copies[id] || staff.has(id)) return false
    staff.add(id)
    return true
  }
  if (
    !Array.isArray(s.trips) ||
    s.trips.length > 3 ||
    !Array.isArray(s.mail) ||
    s.mail.length > passengers.length
  )
    return false
  if (!s.mail.every((v) => whole(v) && s.copies[v]) || new Set(s.mail).size !== s.mail.length) return false
  const routes = new Set()
  for (const t of s.trips) {
    if (
      !exact(t, ['id', 'route', 'at']) ||
      !whole(t.route) ||
      !errands[t.route] ||
      routes.has(t.route) ||
      !whole(t.at, 1) ||
      t.at > s.lastAt ||
      !whole(t.id) ||
      !unique(t.id)
    )
      return false
    routes.add(t.route)
  }
  let armed = false
  for (const [i, c] of ownedCars(s).entries()) {
    const parked = i >= s.cars.length
    if (
      !exact(c, ['id', 'lv', 'work', 'mounts']) ||
      !carIds.includes(c.id) ||
      (legacy && carIds.indexOf(c.id) >= 15) ||
      (parked && c.work !== null) ||
      seen.has(c.id) ||
      (i === 0 && c.id !== 'engine')
    )
      return false
    seen.add(c.id)
    if (
      !whole(c.lv, 1) ||
      !unique(c.work) ||
      !Array.isArray(c.mounts) ||
      c.mounts.length !== (legacy ? sockets(c.lv) : capacityOf(c.id, c.lv))
    )
      return false
    for (const a of c.mounts) {
      if (
        !exact(a, ['gun', 'op', 'aim']) ||
        typeof a.aim !== 'string' ||
        !Object.hasOwn(aims, a.aim) ||
        (parked && a.op !== null) ||
        !unique(a.op)
      )
        return false
      if (a.gun === null) {
        if (a.op !== null || a.aim !== 'close') return false
      } else {
        if (!gunIds.includes(a.gun) || !s.lab[a.gun] || (!legacy && !fits(c.id, a.gun))) return false
        if (!parked) armed = true
      }
    }
  }
  return (
    armed &&
    oldCars.slice(0, 3).every((id) => seen.has(id) && s.lab[chassis[id].start]) &&
    validHunt(s, exact, whole) &&
    validNetwork(s, exact, whole) &&
    validWorks(s, exact, whole) &&
    validTide(s, exact, whole) &&
    (legacy || (validInfinity(s, exact, whole) && validBell(s, exact, whole))) &&
    railHonours.every((g) => !s.claimed.includes(g.id) || g.metric(s) >= g.target) &&
    validLine(s, exact, whole) &&
    validStorm(s, exact, whole) &&
    validProgress(s, exact) &&
    validGear(s, exact, whole) &&
    validFreight(s, exact, whole) &&
    (!s.orders || s.engineering.packs[charges.indexOf(s.lastPack)]) &&
    validJourney(s) &&
    validHome(s, exact, whole) &&
    validArena(s, exact, whole) &&
    validOrders(s, whole, exact)
  )
}
export function archive(s) {
  const total = s.copies.filter(Boolean).length
  return {
    label: `${heads[s.arena?.owned?.head]?.name || '列车'} Lv.${s.cars[0].lv} · 难度 ${s.stage}`,
    detail:
      `${s.cars.length} 节车厢 · ${total} 位乘客` +
      (s.network?.legs ? ' · ' + stations[s.network.at].name : ''),
    data: s,
  }
}
// Reuse transactional writes, backup recovery, key isolation, conflict detection
// and the in-memory fallback used by the story, with a different payload schema.
export class FleetSlot extends SaveSlot {
  constructor(storage = browserStorage()) {
    super('rail.fleet', (data) => validFleet(migrateFleet(data)), storage)
  }
  get protected() {
    return this.status === 'bad' || this.status === 'newer'
  }
  get message() {
    if (this.status === 'bad')
      return '本机存档损坏，原文件已保留。本次进度仅暂存，请导出后再导入有效的远征存档。'
    if (this.status === 'newer') return '本机存档需要更新版本才能读取。本次进度仅暂存，关闭前请导出。'
    return super.message
  }
  parse(raw) {
    const result = super.parse(raw)
    if (result.value && (!result.value.run || result.value.wins !== 0)) return { problem: 'bad' }
    if (result.value) {
      const { run } = result.value
      result.sourceFormat = run.data.format
      result.migrated = run.data.format < 19
      if (result.migrated) run.data = migrateFleet(run.data)
    }
    if (!result.value && typeof raw === 'string' && raw.length <= MAX_SAVE_SIZE) {
      try {
        const x = JSON.parse(raw)
        if (x?.game === 'rail.fleet' && x?.run?.data?.format > 19) return { problem: 'newer' }
      } catch {
        /* Handled by the shared decoder. */
      }
    }
    return result
  }
  snapshot(now = Date.now()) {
    const source = this.value.run?.data
    return source ? JSON.parse(JSON.stringify(source)) : newFleet(now)
  }
  persist(s) {
    if (this.protected) {
      // Keep a valid exportable session without ever replacing unreadable data.
      const parsed = this.parse(JSON.stringify({ ...this.value, at: Date.now(), run: archive(s) }))
      if (parsed.value) this.value = parsed.value
      return false
    }
    return this.save(archive(s))
  }
}
