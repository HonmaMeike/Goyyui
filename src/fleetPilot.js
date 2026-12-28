import { breakerCounter } from './tide/breakerBattle.js'
import { outcome, settleTide } from './tide/rewards.js'
import { startNext } from './line.js'
import { siegeOutcome } from './cataclysm/siege.js'
import { afterAction } from './cataclysm/records.js'
import { settleJourney } from './lineBattle.js'
import { dutyExperience, leadOf, levelOf } from './companions.js'
import { copyNetwork, currentLeg, cancelItinerary } from './railNetwork.js'
import { settleLeg } from './roadEvents.js'
import { rememberAway } from './fleetSupply.js'
import {
  accrue,
  plus,
  capacity,
  clearStage,
  sendTrip,
  endTrip,
  remaining,
  posts,
  carPrice,
  slotPrice,
  upgradeSlot,
  upgrade,
  units,
  errands,
} from './fleetState.js'
import { customPurchase, customBuy } from './cataclysm/duty.js'
import { passengers } from './fleetCast.js'
import { chassis, weapons } from './fleetCatalog.js'
import { Expedition } from './fleetBattle.js'
import { isBoss } from './fleetRoutes.js'
import { doctrines, previewPlan, outfit } from './fleetFormations.js'
import { dutyInterval, totals, requiredBalance, retreat } from './fleetOrders.js'
import { carLimit } from './fleetProgress.js'

function count(o, key, n = 1) {
  o.stats[key] = plus(o.stats[key], n)
}

// Identical decision rules in a live wave, a dry run and a settled offline fight.
// A repair never spends more than the normal cooldown. Hold the pulse until a
// boss telegraphs a strike, or a pack is in reach on a regular stage.
export function assist(b, orders = b.s.pilot, counters = orders.stats) {
  if (!orders.on || (b.ride && !b.s.line.auto) || b.result || b.waiting || b.hp <= 0) return
  if (orders.repair && b.hp * 100 <= orders.repair * b.kit.hp && b.use('repair'))
    counters.repairs = plus(counters.repairs, 1)
  if (!orders.pulse || b.cool.pulse > 0 || !b.enemies.length) return
  const boss = b.enemies.find((e) => e.kind === 'queen')
  if (b.tide?.boss && !breakerCounter(b)) return
  const urgent = b.hp <= b.kit.hp * 0.25
  if (!urgent && (boss ? !boss.mark : isBoss(b.stage) && b.time < 5)) return
  if (
    boss?.mark ||
    urgent ||
    b.enemies.filter((e) => Math.abs(e.z) < 5.4 && e.age > 0.5).length >= 3 ||
    (!boss && b.cursor === b.wave.length && b.enemies.some((e) => e.age >= 1.2))
  ) {
    if (b.use('pulse')) counters.pulses = plus(counters.pulses, 1)
  }
}

function diagnosis(b) {
  const { air, heavy, boss, hits } = b.incoming
  // Round the cumulative contributions, keeping every displayed subtotal
  // consistent with the hit points lost even after partial shield absorption.
  const a = Math.round(air),
    h = Math.round(air + heavy)
  return {
    stage: b.stage,
    count: b.wave.length + (b.tide?.total || 0),
    defeated: b.defeated,
    timeout: b.result.timeout,
    air: a,
    heavy: h - a,
    boss: Math.min(b.result.taken, Math.round(air + heavy + boss)) - h,
    hits,
    damage: b.result.taken,
  }
}
export function rehearsal(s, cars = s.cars, head = s.arena.owned.head) {
  // Only counters and currencies on this disposable profile may be changed.
  const b = new Expedition({
    ...s,
    arena: { ...s.arena, owned: { ...s.arena.owned, head } },
    cars,
    auto: false,
    line: { ...s.line, forks: s.line.forks.slice() },
    network: copyNetwork(s.network),
  })
  b.preview = true
  const tally = { repairs: 0, pulses: 0 }
  for (let frame = 0; !b.result && frame < 60 * (b.limit + 1); frame++) {
    assist(b, s.pilot, tally)
    b.tick(1 / 60)
  }
  return {
    ...tally,
    win: b.result.win,
    seconds: b.result.seconds,
    hits: b.incoming.hits,
    taken: b.result.taken,
    kills: b.defeated,
    bosses: b.drive.bosses,
    dodges: b.drive.dodges,
    ultimates: b.drive.ultimates,
    mail: b.voyage.delivered,
    ...(b.freighter ? { freighter: b.freighter } : {}),
    storm: siegeOutcome(b),
    tide: outcome(b.tide),
    switches: b.ride?.storm ? b.s.line.forks.slice() : null,
    loss: b.result.win ? null : diagnosis(b),
  }
}

// Prefer the player's current loadout. Never buy equipment, spend stars,
// overwrite a saved team or bring home anyone still out on a trip.
export function recommend(s) {
  const current = rehearsal(s)
  if (current.win || !s.pilot.team) return { index: -1, fight: current }
  let index = -1,
    fight = current,
    head = s.arena.owned.head,
    cars
  for (const i of doctrines.keys()) {
    const p = previewPlan(s, i)
    if (!p.changed || p.locked.length || p.pending.length) continue
    const alt = rehearsal(s, p.cars, p.head)
    if (
      alt.win &&
      (!fight.win ||
        alt.seconds < fight.seconds ||
        (alt.seconds === fight.seconds && alt.taken < fight.taken))
    ) {
      index = i
      fight = alt
      cars = p.cars
      head = p.head
    }
  }
  return { index, fight, cars, head }
}
export function autoTeam(s, plan) {
  if (!s.pilot.on || !s.pilot.team) return -1
  const pick = plan || recommend(s)
  if (pick.index < 0) return -1
  outfit(s, pick)
  s.pilot.used = pick.index
  count(s.pilot, 'swaps')
  return pick.index
}

export function nextPurchase(s) {
  if (s.tempest.order.length) return customPurchase(s)
  const o = s.pilot
  if (o.priority === 'recovery' && (!o.retry || !o.retryIn)) return null
  const pref = o.priority === 'recovery' ? 'gun' : o.priority
  if (pref === 'off') return null
  const engine = s.cars[0]
  const canRaise = engine.lv < carLimit(s, engine)
  const head = { car: 'engine', lv: engine.lv, price: carPrice(engine) }
  if (pref === 'engine') return canRaise ? head : null
  const mounted = posts(s).filter((t) => t.gun && (pref !== 'guard' || t.car === 'guard'))
  const targets = mounted
    .map(({ car, slot }) => {
      const lv = s.gear.levels[car][slot]
      return { car, slot, lv, price: slotPrice(lv) }
    })
    .filter((t) => t.lv < engine.lv)
  // Follow the prerequisite only for armed hardpoints. Never draw equipment
  // or spend the owner's duplicate cards while they are away.
  if (!targets.length && canRaise && (mounted.length || pref === 'even')) {
    return pref === 'even' ? head : { ...head, traction: true }
  }
  if (pref === 'even' && canRaise && targets.length < mounted.length) return head
  return targets.sort((a, b) => a.lv - b.lv || a.price - b.price)[0] || null
}
export function purchaseTitle(buy) {
  if (buy.kind === 'member') return passengers[buy.id].name + ' · 突破'
  if (buy.parts) return (buy.kind === 'car' ? chassis : weapons)[buy.id].name + ' · 升星'
  return chassis[buy.car].name + (buy.slot === undefined ? '' : ' · ' + (buy.slot + 1) + ' 号炮位')
}
export function provision(s) {
  const o = s.pilot
  if (!o.on && (o.priority !== 'recovery' || s.tempest.order.length)) return null
  const buy = nextPurchase(s)
  if (!buy || (buy.price && s.coins < requiredBalance(o.reserve, buy.price))) return null
  if (
    !(buy.kind
      ? customBuy(s, buy)
      : buy.slot === undefined
        ? upgrade(s, buy.car)
        : upgradeSlot(s, buy.car, buy.slot))
  )
    return null
  if (o.on) {
    count(o, 'upgrades')
    count(o, 'spent', buy.price)
  }
  return buy
}

export function dispatch(s) {
  const o = s.pilot
  if (!o.on || !o.jobs) return false
  let changed = false
  for (const t of [...s.trips]) {
    if (remaining(s, t)) continue
    const landed = endTrip(s, t.id)
    if (!landed) continue
    count(o, 'returned')
    if (landed.fresh) count(o, 'letters')
    changed = true
  }
  if (s.trips.length >= o.jobs) return changed
  const reserved = new Set([s.home.lead, ...s.guests, ...s.trips.map((t) => t.id)])
  for (const plan of [s.cars, ...s.plans, s.previous]) {
    if (!plan) continue
    for (const car of plan) {
      reserved.add(car.work)
      for (const a of car.mounts) reserved.add(a.op)
    }
  }
  const pool = s.copies
    .map((n, id) => ({ n, id, read: s.mail.includes(id) }))
    .filter((p) => p.n && !reserved.has(p.id))
    .sort((a, b) => Number(a.read) - Number(b.read))
  for (const person of pool) {
    if (s.trips.length >= o.jobs) break
    // Short runs unlock the first letters. For repeat work choose 30/60/90 min.
    const route = errands.findIndex(
      (r, i) => (!person.read || r.minutes >= 30) && !s.trips.some((t) => t.route === i),
    )
    if (sendTrip(s, route, person.id)) {
      changed = true
      count(o, 'started')
    }
  }
  return changed
}

// A failed frontier wave goes back to normal patrol. Three patrol wins are
// needed before another attempt. Choosing a map stop manually clears the order.
function settle(s, loss, advancing, allowPurchase, tide) {
  const o = s.pilot
  if (loss) {
    o.loss = loss
    if (!tide) s.freight = { ...s.freight, defeat: s.lastAt, story: false }
    if (o.on) count(o, 'losses')
    if (!tide && o.retry && (advancing || o.retryIn)) o.retryIn = 3
    return null
  }
  if (o.on) count(o, 'wins')
  // The third patrol win still qualifies for recovery before we advance.
  const purchase = allowPurchase ? provision(s) : null
  if (o.retryIn && --o.retryIn === 0) {
    s.stage = plus(s.best, 1)
    s.auto = true
  }
  return purchase
}
export function afterBattle(b, allowPurchase) {
  return settle(b.s, b.result.win ? null : diagnosis(b), b.advancing, allowPurchase, b.result.tide)
}

// Offline time is charged once against lastAt. A patrol can repeat exactly,
// so memoize results only while all combat-relevant inputs remain the same.
// Recalculate currency, unlocks and mission deadlines at every settlement.
export function settleAbsence(s, now = Date.now(), allow = true) {
  const { lastAt, bank } = s
  const result = catchUp(s, now, allow)
  rememberAway(s, lastAt, bank)
  return result
}
export function catchUp(s, now = Date.now(), allow = true) {
  const gap = Math.max(0, now - s.lastAt)
  const o = s.pilot
  if (
    !gap ||
    !allow ||
    !o.on ||
    !o.offline ||
    // Leave an explicitly manual core shot for the player. Wall-clock
    // income is still credited, just like a parked or pending pursuit.
    (s.line.active && s.tide.level && (!s.line.auto || !o.pulse)) ||
    (s.line.active &&
      (s.line.standby || s.line.duel?.state === 'active' || s.line.duel?.state === 'trail')) ||
    (s.network.plan && !s.network.plan.crew)
  ) {
    accrue(s, now)
    return { gap, report: null }
  }
  // Settle the accepted raid once, then use patrols for the rest of
  // this absence. Never block an Android cold start on up to 144 separate
  // simulations of 4,000 opponents. Resume a winning repeat order on return.
  let resumeTide = 0
  const detail = afterAction()
  const start = { ...o.stats },
    from = s.best
  const wallet = Object.fromEntries(Object.keys(units).map((k) => [k, s[k]]))
  const until = s.lastAt + Math.min(gap, capacity)
  let cache
  const stamp = () =>
    JSON.stringify([
      s.network.plan ? s.network.legs : null,
      s.home.crew.map((r) => (r ? [levelOf(r), r.tier] : 1)),
      s.arena.owned.head,
      s.tide.level,
      s.tide.limit,
      s.line.auto,
      s.tempest.socket,
      s.tempest.quarry,
      s.tempest.scar,
      leadOf(s),
      s.stage,
      s.cars,
      s.lab,
      s.gear.levels,
      s.mail.length,
      s.trips.map((t) => t.id),
    ])
  while (s.lastAt + dutyInterval - o.carry <= until) {
    accrue(s, s.lastAt + dutyInterval - o.carry)
    o.carry = 0
    if (s.line.active) startNext(s)
    dispatch(s)
    const key = stamp()
    if (key !== cache?.key) {
      const plan = recommend(s)
      autoTeam(s, plan)
      cache = { key: stamp(), fight: plan.fight }
    }
    const f = cache.fight,
      advancing = s.auto
    for (const k of ['kills', 'bosses', 'dodges', 'ultimates']) detail[k] += f[k]
    s.kills = plus(s.kills, f.kills)
    count(o, 'pulses', f.pulses)
    count(o, 'repairs', f.repairs)
    if (f.win) {
      const stage = s.stage
      const reward = clearStage(s)
      dutyExperience(s, f.seconds)
      if (f.tide) {
        settleTide(s, f.tide, true, reward.coins)
        resumeTide = s.tide.level
        s.tide.level = 0
      }
      if (s.network.plan) {
        const p = s.network.plan
        if (p.pick < 0) p.pick = 0
        if (f.switches) s.line.forks = f.switches.slice()
        const arrival = settleLeg(s, currentLeg(s), stage, reward.coins, f.mail, f.freighter)
        if (arrival && s.line.active) {
          settleJourney(s, arrival, reward, s.line.escort ? 1 << (s.line.escort - 1) : 0, f.storm)
          if (arrival.story?.storm?.final) detail.giants++
          if (arrival.story?.storm?.loot) detail.relics++
        }
      }
    } else {
      settleTide(s, f.tide, false)
      if (!f.tide) {
        cancelItinerary(s)
        retreat(s, s.stage)
      }
    }
    settle(s, f.loss, advancing, true, f.tide)
  }
  if (resumeTide) s.tide.level = resumeTide
  o.carry += until - s.lastAt
  accrue(s, now)
  dispatch(s)
  const diff = totals()
  for (const k in diff) diff[k] = o.stats[k] - start[k]
  if (!diff.wins && !diff.losses && !diff.returned) return { gap, report: null }
  const report = { ...diff, from, to: s.best, elapsed: Math.min(gap, capacity) }
  for (const k in units) report[k] = s[k] - wallet[k] + (k === 'coins' ? diff.spent : 0)
  s.tempest.report = detail
  o.away = report
  return { gap, report }
}
