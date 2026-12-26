import { offeredDepth, premium, forecast } from './cataclysm/abyss.js'
import { currentGiant, giants } from './cataclysm/catalog.js'
import { settleStorm } from './cataclysm/records.js'
import { receiveSupplies } from './fleetSupply.js'
import { advanceCall, latch, specialists, startCall, callSnapshot } from './railRescue.js'
import { regions } from './fleetRoutes.js'
import {
  branchOptions,
  chapterAt,
  legCount,
  settleLine,
  lineRival,
  signalCrew,
  switchAt,
  setSwitch,
} from './line.js'
import { earn, plus } from './fleetState.js'
import { eligible, rivals, unlockedRivals } from './huntData.js'

// A forecast and a live wave share their actual leader, including the
// introductory miniboss and the giant on the fifth leg at fixed difficulty.
export function journeyWave(s, wave, offset = 0) {
  const chapter = chapterAt(s, offset),
    first = legCount(s) + offset < 5
  let leader = wave.find((e) => e.kind === 'queen')
  const storm = currentGiant(s) && chapterAt(s) + offset < 5 && (chapter === 4 || chapter === 2)
  if (storm || chapter === 4 || (first && chapter === 2)) {
    if (!leader) {
      leader = { kind: 'queen', side: -1, at: 8 }
      wave.push(leader)
    }
    if (storm) {
      leader.at = chapter === 2 ? 5.2 : 7.4
      leader.giant = s.tempest.quarry
      leader.special = 'colossus'
    } else if (first) {
      leader.at = chapter === 4 ? 7.4 : 10.2
      leader.special = chapter === 4 ? 'titan' : 'hive'
    }
    wave.sort((a, c) => a.at - c.at)
  }
  return leader
}

export function leaderTitle(leader, region) {
  if (!leader) return ''
  if (leader.giant !== undefined) return giants[leader.giant].name
  return leader.special === 'titan'
    ? '铁脊巨兽'
    : leader.special === 'hive'
      ? '荒原母巢'
      : regions[region].boss
}

// The caller stops this clock during a pursuit, a blocking radio message,
// time in the depot or an OS suspension.
export function prepareRide(b) {
  const { s, leg } = b
  if (!leg || !s.line?.active) return null
  const chapter = chapterAt(s),
    first = legCount(s) < 5,
    l = s.line
  const member = specialists.findIndex((p, i) => p.stage === chapter && !signalCrew(s, i))
  const turn = switchAt(s)
  const ride = {
    chapter,
    storm: currentGiant(s) ? { id: s.tempest.quarry, scar: s.tempest.scar } : null,
    first,
    serial: leg.serial,
    member,
    turn,
    call: null,
    safeUntil: 0,
    depth: 0,
    started: false,
    timedOut: false,
    autoWait: 0,
    volley: 6,
    pickup: l.escort ? 1 << (l.escort - 1) : 0,
    message: '',
    until: 0,
    signal: null,
    incoming: null,
    taken: false,
    danger: false,
  }
  if (journeyWave(s, b.wave)) b.limit = Math.max(42, b.limit)
  if (ride.storm) {
    if (chapter === 0) {
      ride.message = currentGiant(s).trace
      ride.until = 5
    }
    if (chapter === 2 || chapter === 4) b.limit += 12
  }
  if (l.joins & 2 || ride.pickup === 2)
    b.shield = Math.max(b.shield, Math.min(b.kit.hp * 0.12, 24 + b.stage * 1.6))
  return ride
}
export function updateOrder(b, choice) {
  const { s, ride } = b
  if (!ride || b.result || b.waiting || ride.incoming?.engaged) return false
  if (ride.depth) return false
  if (choice === 'abyss') {
    const tier = offeredDepth(b)
    if (!tier) return false
    ride.depth = tier
    b.limit += 14
    const first = forecast(giants[ride.storm.id], tier, ride.storm.scar)
    voice(
      b,
      '深渊 ' +
        tier +
        ' 层 · ' +
        (tier > 3 ? '首招「' + first + '」 · 留主炮破封锁' : '迎击或完美闪避，解除封锁'),
      3,
    )
  } else if (choice === 'beacon') {
    if (ride.chapter !== 4 || s.line.beacon || b.time >= 6.5) return false
    s.line.beacon = true
    voice(b, '火种已点亮 · 强敌锁定了列车')
  } else {
    if (b.time >= 5.1 || !setSwitch(s, choice)) return false
    const [place, , effect] = branchOptions(ride)[choice - 1]
    voice(b, place + ' · ' + effect)
  }
  b.notify('switch', choice)
  return true
}
function voice(b, text, seconds = 2.4) {
  b.ride.message = text
  b.ride.until = b.time + seconds
}
function callEvent(b, key) {
  if (!key) return
  const r = b.ride
  if (key === 'transfer') {
    r.pickup = 1 << r.member
    if (r.pickup === 2) b.shield = Math.max(b.shield, Math.min(b.kit.hp * 0.12, 24 + b.stage * 1.6))
    if (!b.preview) b.s.line.escort = r.member + 1
  }
  if (key === 'lost') r.timedOut = true
  if (key === 'done') {
    r.call = null
    if (r.storm && r.chapter === 3) r.safeUntil = b.time + 0.9 * b.s.speed
  }
  b.notify('cable', key)
}
export function grip(b) {
  if (!b.ride?.call || b.result || b.waiting) return false
  const result = latch(b.ride.call)
  callEvent(b, result)
  return !!result
}
export function rideSummary(b) {
  if (!b.ride) return null
  const r = b.ride
  return {
    chapter: r.chapter,
    depth: r.depth,
    serial: r.serial,
    member: r.member,
    call: callSnapshot(r.call),
    pickup: r.pickup,
    missed: r.timedOut,
    turn: r.turn,
    incoming: r.incoming && { ...r.incoming },
    message: r.message,
    enemy: b.enemies.find((e) => e.special)?.special,
    duel: b.s.line.duel && { ...b.s.line.duel },
  }
}
export function lineDamage(b) {
  if (!b.ride) return 1
  return (
    (b.s.line.forks[0] === 2 ? 1.12 : 1) * (b.s.line.duel?.state === 'won' && b.leg?.pick !== 2 ? 1.12 : 1)
  )
}
export function onboard(b, bit) {
  return !!(b.ride && (b.s.line.joins | b.ride.pickup) & bit)
}
function salute(b) {
  const target = b.enemies.filter((e) => e.hp > 0).sort((a, c) => c.max - a.max)[0]
  if (!target) return
  const n = b.kit.dps * 0.28
  b.notify('escortFire', target)
  b.hurt(target, n, 'rocket')
  if (target.hp > 0) b.hurt(target, n, 'rocket')
  b.ride.volley = b.time + 6
}
// Dispatches are saved before leaving the running encounter. "gone" also
// survives a reload so neither a retreat nor a win can replay a free prize.
export function watchTracks(b, dt) {
  const { s, ride: r, leg, time } = b
  if (!r || b.result) return
  if (r.turn >= 0 && time >= 5.1 && !s.line.forks[r.turn]) {
    const pair = (s.line.tickets >> (2 * r.turn)) & 3
    const side = pair === 1 ? 2 : 1
    // Rehearsals have their own detached copy. The conductor can commit
    // this choice with the simulated arrival without mutating the preview.
    setSwitch(s, side)
    if (!b.preview) {
      voice(b, '列车长选路 · ' + branchOptions(r)[side - 1][0], 1.4)
      b.notify('switch', side)
    }
  }
  if (onboard(b, 4) && time >= r.volley) salute(b)
  if (b.preview) return
  if (!r.started && r.member >= 0 && !r.pickup && time >= (r.turn === -1 ? 1.25 : 5.55)) {
    r.started = true
    r.call = startCall(specialists[r.member])
    // Use real seconds even when the player switches to 2× mid-call.
    b.limit = Math.max(b.limit, time + (r.call.person.duration + 7) * 2)
    b.notify('cable', 'approach')
  }
  if (r.call) {
    const realStep = dt / s.speed
    const key = advanceCall(r.call, realStep)
    callEvent(b, key)
    if (r.call?.inside && leg.crew) {
      r.autoWait += realStep
      if (r.autoWait >= 0.47) grip(b)
    } else r.autoWait = 0
  }
  if (r.incoming && !r.incoming.engaged) r.incoming.left = Math.max(0, r.incoming.left - dt / s.speed)
  if (
    r.incoming ||
    r.taken ||
    time < 1 ||
    (r.member >= 0 && !r.started && !r.pickup) ||
    r.call ||
    (r.turn >= 0 && time < 5.25)
  )
    return
  const order = s.line.duel
  if (r.storm && !order && [2, 3, 4].includes(r.chapter)) return
  if (order?.state === 'trail') return
  if (leg.event === 6 && !leg.crew && !order) return
  const auto = leg.event === 6 && leg.crew && !order
  const enemy = auto && r.chapter !== 2 ? leg.variant % unlockedRivals(s) : lineRival(s)
  if (enemy < 0) return
  // The pursuit starts from the running scene. The first one is telegraphed,
  // and there is always a free escape. A pending mission survives a restart.
  if (eligible(s, enemy, order?.level || 1)) {
    r.incoming = { id: enemy, name: rivals[enemy].name, at: time + 3.8 * s.speed, left: 3.8, engaged: false }
    b.limit = Math.max(b.limit, r.incoming.at + 1)
    b.notify('rival', r.incoming)
  }
}
export function clearCrossing(b, won) {
  const d = b.s.line.duel
  if (!d || d.state !== 'active') return false
  d.state = won ? 'won' : 'gone'
  if (b.ride) {
    b.ride.incoming = null
    b.ride.taken = true
    voice(b, won ? '复线清空 · 本程火力 +12%' : '脱离追击 · 继续原定路线', 3)
  }
  return true
}
export function crossing(b, level, evade = false) {
  const r = b.ride,
    a = r?.incoming
  if (!a || a.engaged || b.result || b.waiting || !eligible(b.s, a.id, level)) return false
  b.s.line.duel = { id: a.id, level, state: 'active' }
  a.engaged = true
  if (evade) clearCrossing(b, false)
  return true
}
// A call still underway keeps the train in motion until the transfer is safe.
// No loot is granted until the same combat simulation reports arrival.
export function onApproach(b) {
  const r = b.ride
  if (r?.storm && r.chapter === 3 && (!b.ambush || b.ambush.active)) return true
  return !!(r && !b.preview && (r.call || r.incoming || (!r.started && r.member >= 0 && !r.pickup)))
}

// Called only after the real network advances. This transaction is shared
// by the online train and the explicitly enabled offline duty officer.
export function settleJourney(s, arrival, reward, pickup, outcome = null) {
  const story = settleLine(s, pickup)
  arrival.story = story
  const seed = (s.network.seed ^ Math.imul(s.network.legs, 0x9e3779b1)) >>> 0
  const storm = settleStorm(s, outcome, seed)
  if (storm) {
    story.storm = storm
    const salvage = storm.final ? { alloy: storm.loot?.duplicate ? 8 : 3, stars: 10 } : { alloy: 1 }
    if (storm.depth) {
      const extra = premium(storm.depth)
      salvage.stars += extra.stars
      salvage.alloy += extra.alloy
    }
    earn(s, salvage)
    receiveSupplies(s, salvage)
    for (const [k, n] of Object.entries(salvage)) arrival.loot[k] = plus(arrival.loot[k] || 0, n)
  }
  const recovered = signalCrew(s, 0) ? Math.ceil(reward.coins * 0.12) : 0
  const beacon = story.light ? Math.ceil(reward.coins * 0.5) : 0
  const coins = recovered + beacon
  if (coins) {
    earn(s, { coins })
    arrival.loot.coins = plus(arrival.loot.coins || 0, coins)
    story.salvage = recovered
    story.beacon = beacon
  }
}
