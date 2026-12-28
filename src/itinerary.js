import { suggestion, previewLeg, nextLeg } from './line.js'
import { leaderTitle } from './lineBattle.js'
import { assist } from './fleetPilot.js'
import { Expedition } from './fleetBattle.js'
import { recommendedThreat } from './huntBattle.js'
import { unlockedRivals, rivals } from './huntData.js'
import { pathsBetween, forecastLeg } from './railNetwork.js'

export function intercept(s, leg) {
  const id = leg.variant % unlockedRivals(s)
  return { id, name: rivals[id].name, level: recommendedThreat(s, id) }
}
export function chart(s, id) {
  const n = s.network,
    p = n.plan
  if (p)
    return {
      path: p.path.slice(p.index - 1),
      crew: p.crew,
      loop: p.loop,
      risk: p.risk,
      advance: s.auto,
      edit: false,
      step: 1,
    }
  // Preview the same first leg that the station's departure button uses.
  const eclipse = id === 'eclipse' && n.at !== 7
  const path = eclipse ? pathsBetween(n.lines, n.at, 7, n.bridges)[0] : [n.at, suggestion(s)]
  return {
    path,
    risk: eclipse,
    crew: false,
    loop: false,
    advance: s.auto,
    edit: false,
    step: eclipse ? path.length - 1 : 1,
  }
}
// Do a real dry run of the selected leg. This is intentionally a projection:
// same gear and crew, no optional purchases, detours or manual shots.
export function estimate(s, m) {
  const { path, risk, advance, step, difficulty = s.stage } = m
  const p = s.network.plan
  const from = path[step - 1],
    to = path[step],
    offset = step - 1
  const key = [
    from,
    to,
    offset,
    risk,
    advance,
    difficulty,
    s.wins,
    s.network.legs,
    s.works.yards.map(y=>y.level[0]).join(''),
    s.pilot.on,
    s.pilot.pulse,
    s.pilot.repair,
    p?.pick,
  ].join(',')
  if (m.check?.key === key) return m.check
  const stage = advance ? Math.min(Number.MAX_SAFE_INTEGER, difficulty + offset) : difficulty
  const leg = p && step === 1 ? nextLeg(s) : forecastLeg(s.network, from, to, risk, offset)
  m.check = { key, ...forecastBattle(s, leg, stage) }
  return m.check
}
export function forecastBattle(s, leg, stage) {
  const sample = previewLeg(s, leg, stage)
  const b = new Expedition(sample)
  b.preview = true
  const counters = { repairs: 0, pulses: 0 }
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) {
    assist(b, s.pilot, counters)
    b.tick(1 / 60)
  }
  const readout = b.result?.win ? Math.ceil((100 * b.hp) / b.kit.hp) : 0
  return {
    wave: b.wave,
    leg,
    stage,
    readout,
    won: b.result?.win,
    boss: leaderTitle(
      b.wave.find((e) => e.kind === 'queen' && !e.warden),
      leg.region,
    ),
    dps: Math.round(b.kit.dps),
    radar: b.kit.values.radar > 0,
  }
}
