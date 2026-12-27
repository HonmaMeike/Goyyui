import { fits, ownedCars, capacityOf, trainLimit } from '../loadout.js'
import { aims, carIds, gunIds, weapons, sockets } from '../fleetCatalog.js'
import { slotLevel } from '../fleetGear.js'
import { passengers } from '../fleetCast.js'
import { ownsTrinket } from '../fleetEpisodes.js'
import { rigAt, tuning, partLimit, partUsed } from '../fleetArsenal.js'
import { combos } from './catalog.js'

// Preserve only the equipment that actually departed. No survivor HP,
// arbitrary shot power, rewards or AI decisions are accepted from storage.
// The player may keep editing their depot while a match is suspended.
export function manifest(s) {
  const head = s.arena.owned.head
  return {
    head,
    count: s.arena.engines[head],
    charm: s.charm,
    cleared: s.hunt.records.filter((r) => r.level).length,
    cars: s.cars.map((c) => ({
      id: c.id,
      lv: c.lv,
      work: c.work,
      refit: s.engineering.refits[c.id],
      mounts: c.mounts.map((m, i) => ({
        ...m,
        level: slotLevel(s, c.id, i),
        stars: s.lab[m.gun] || 0,
        mod: s.engineering.mods[m.gun] || 0,
        ...rigAt(s, c.id, i),
      })),
    })),
  }
}
export function validManifest(s, v, exact, whole) {
  const legacy = !!v?.cars?.[0]?.mounts?.length
  if (
    !exact(v, ['head', 'count', 'charm', 'cars', 'cleared']) ||
    !whole(v.head) ||
    !whole(v.count, 1) ||
    !whole(v.cleared) ||
    v.cleared > s.hunt.records.filter((r) => r.level).length ||
    v.head >= s.arena.engines.length ||
    v.count > s.arena.engines[v.head] ||
    !(v.charm === null || ownsTrinket(s, v.charm)) ||
    !Array.isArray(v.cars) ||
    v.cars.length < 3 ||
    v.cars.length > (legacy ? 15 : trainLimit)
  )
    return false
  const staff = new Set(),
    used = new Set(),
    stars = new Map()
  function check(id) {
    if (id === null) return true
    if (!whole(id) || !s.copies[id] || staff.has(id)) return false
    staff.add(id)
    return true
  }
  for (const [i, c] of v.cars.entries()) {
    if (
      !exact(c, ['id', 'lv', 'work', 'refit', 'mounts']) ||
      !carIds.includes(c.id) ||
      used.has(c.id) ||
      (!i && c.id !== 'engine') ||
      !whole(c.lv, 1) ||
      !check(c.work) ||
      !whole(c.refit) ||
      c.refit > 2 ||
      !Array.isArray(c.mounts) ||
      c.mounts.length !== (legacy ? sockets(c.lv) : capacityOf(c.id, c.lv))
    )
      return false
    const current = ownedCars(s).find((a) => a.id === c.id)
    if (!current || c.lv > current.lv) return false
    used.add(c.id)
    for (const [j, m] of c.mounts.entries()) {
      if (
        !exact(m, ['gun', 'op', 'aim', 'level', 'stars', 'mod', 'route', 'parts']) ||
        typeof m.aim !== 'string' ||
        !Object.hasOwn(aims, m.aim) ||
        !check(m.op) ||
        !whole(m.level, 1) ||
        m.level > (legacy && !capacityOf(c.id, 1) ? s.cars[0].lv : slotLevel(s, c.id, j)) ||
        !whole(m.stars) ||
        !whole(m.mod) ||
        m.mod > 2 ||
        !whole(m.route) ||
        m.route > 3 ||
        !whole(m.parts) ||
        m.parts > 15 ||
        partUsed(m.parts) > partLimit(m.level)
      )
        return false
      if (m.gun === null) {
        if (m.aim !== 'close' || m.op !== null || m.stars || m.mod) return false
      } else {
        if (
          !gunIds.includes(m.gun) ||
          (!legacy && !fits(c.id, m.gun)) ||
          !m.stars ||
          m.stars > s.lab[m.gun] ||
          (stars.has(m.gun) && stars.get(m.gun) !== m.stars)
        )
          return false
        stars.set(m.gun, m.stars)
      }
    }
  }
  return stars.size > 0 && (!legacy || (used.has('guard') && used.has('cargo')))
}
export const captainOf = (v) =>
  v.cars[0].work ??
  v.cars.find((c) => c.work != null)?.work ??
  v.cars.flatMap((c) => c.mounts).find((m) => m.op != null)?.op ??
  null

// The 3D scene and the ballistics engine read the very same list of slots.
export function equipment(v) {
  const lab = {},
    rigs = {},
    refits = {}
  for (const c of v.cars) {
    refits[c.id] = c.refit
    c.mounts.forEach((m, i) => {
      if (m.gun) lab[m.gun] = m.stars
      if (m.route || m.parts) rigs[c.id + '-' + i] = { route: m.route, parts: m.parts }
    })
  }
  return {
    charm: v.charm,
    lab,
    hunt: { rigs, records: Array.from({ length: v.cleared }, () => ({ level: 1 })) },
    engineering: { refits },
    arena: { owned: { head: v.head }, engines: { [v.head]: v.count } },
  }
}
const builtIn = { silo: 'barrage', carrier: 'swarm' }
// Normalize the combined rate of fire in competitive play. Every fitted
// barrel has its own cadence and contributes according to its actual role.
export function hardpoints(v, fair) {
  const kit = equipment(v),
    guns = []
  v.cars.forEach((c, index) => {
    const slots = [...c.mounts]
    if (builtIn[c.id])
      slots.push({ gun: builtIn[c.id], op: c.work, level: 1, stars: c.lv, aux: true, mod: 0 })
    slots.forEach((m, j) => {
      if (!m.gun) return
      const gun = m.gun,
        def = weapons[gun],
        key = c.id + '-' + (m.aux ? 'aux' : j)
      const { route, tier, force, rpm, pierce } = m.aux
        ? { route: 0, tier: 0, force: 1, rpm: 1, pierce: 1 }
        : tuning(kit, { car: c.id, slot: j, gun })
      const trained = m.op != null && passengers[m.op].gun === (def.affinity || gun)
      const rate = fair ? 1 : rpm * (c.refit === 1 ? 1.15 : 1)
      const cd = Math.max(0.38, (m.aux ? (gun === 'barrage' ? 2.55 : 1.65) : def.cd) / rate)
      const growth = fair ? 1 : 1 + 0.075 * Math.log2(m.level * m.stars) + 0.04 * Math.log2(c.lv)
      const value = growth * (trained ? 1.12 : 1) * (m.op == null ? 0.88 : 1) * (c.work == null ? 0.95 : 1)
      const weight = (m.aux ? 0.72 : 1) * value * (fair ? 1 : force * pierce * rate)
      guns.push({
        index,
        key,
        gun,
        op: m.op,
        aux: !!m.aux,
        route,
        tier,
        mod: m.mod,
        cd,
        weight,
        trained,
        aim: m.aim || def.aim,
      })
    })
  })
  return guns
}
// Prefer a pair on neighbouring vehicles. A distant pair retains a weaker
// link. Multiple mounts on the same car still have independent trigger keys.
export function coupling(guns, strict = false) {
  let best = null
  for (const link of combos) {
    for (const source of guns.filter((g) => g.gun === link.source)) {
      for (const target of guns.filter((g) => g.gun === link.gun)) {
        const d = Math.abs(source.index - target.index)
        if (strict && d !== 1) continue
        const bonus = link.boost * (d === 1 ? 1 : d === 0 ? 0.8 : 0.6)
        if (!best || bonus > best.bonus)
          best = { ...link, bonus, a: source.index, b: target.index, first: source.key, second: target.key }
      }
    }
  }
  return best
}
export function expeditionGrowth(s, v, tier) {
  const guns = hardpoints(v, false)
  const log = (n) => Math.log2(1 + n) - 1
  const crew = [
    ...new Set(v.cars.flatMap((c) => [c.work, ...c.mounts.map((m) => m.op)]).filter((i) => i != null)),
  ]
  const training = crew.reduce(
    (n, i) => n + log(s.copies[i]) + Math.log2(1 + (s.home.crew[i]?.xp || 0) / 100),
    0,
  )
  const gunLevels = v.cars
    .flatMap((c) => c.mounts)
    .reduce((n, m) => n + (m.gun ? log(m.stars) + log(m.level) : 0), 0)
  const body = v.cars.slice(1).reduce((n, c) => n + log(c.lv) + (c.refit ? 0.65 : 0), 0)
  const parts =
    guns.reduce((n, g) => n + g.tier + (g.mod ? 0.5 : 0), 0) +
    v.cars.flatMap((c) => c.mounts).reduce((n, m) => n + partUsed(m.parts), 0)
  const addition =
    0.055 * tier +
    0.011 * training +
    0.034 * gunLevels +
    0.026 * body +
    0.013 * parts +
    0.12 * Math.log2(1 + Math.max(0, guns.length - 3)) +
    0.015 * (v.cars.length - 3)
  return { level: v.cars[0].lv, tier, bonus: Math.round((100 * 18 * addition) / (18 + addition)) }
}

// Convert the saved consist into combat geometry, independent of any edits
// made to the player's garage after entering a ranked match.
export function dispatchPlan(convoy, fair) {
  const guns = hardpoints(convoy, fair),
    pair = coupling(guns, !convoy.cars[0].mounts.length)
  const cars = convoy.cars.slice(1).map((c, i) => {
    const mounted = guns.filter((g) => g.index === i + 1)
    return { ...c, gun: mounted[0]?.gun ?? null, actual: true }
  })
  const total = guns.reduce((n, g) => n + g.weight, 0)
  const armor = cars.map((c) => (c.gun ? 798 : 606) * (fair ? 1 : 1 + 0.04 * Math.log2(c.lv)))
  const pool = armor.reduce((n, a) => n + a, 0)
  const health = [1740, ...armor.map((h) => (2202 * h) / pool)]
  const shield = cars.findIndex((c) => c.id === 'aegis')
  const ready = guns.map((g, i) => {
    const delay = g.key === pair?.first ? 0.56 : g.key === pair?.second ? 1.47 : 0.45 + ((i * 0.197) % 1.26)
    const dps = (39 * g.weight) / total
    return { ...g, delay, carry: 0, damage: dps * g.cd }
  })
  return {
    convoy,
    cars,
    head: convoy.head,
    captain: captainOf(convoy),
    position: shield,
    guns: ready,
    pair,
    health,
    coach: shield === -1 ? null : 'aegis',
  }
}
