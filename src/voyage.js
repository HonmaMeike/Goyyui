import { crossings, stations, isExpress } from './railNetwork.js'

// First five packs retain the original rescue, duel, weather and boss timings.
// Distance runs both ways. The rail fixes the timetable, never the frame rate.
const escorts = [
  ['断线追兵', 'bug', 'brute'],
  ['逐潮蜂群', 'swift', 'drone'],
  ['霜翎猎群', 'rime', 'fly'],
  ['赤砂突袭队', 'coal', 'brute'],
  ['蔓生卫队', 'moss', 'drone'],
]
export function railDistance(leg) {
  const rows = leg ? 6 + ((leg.line * 7) % 4) + Number(crossings.has(leg.line)) : 6
  // Leave the full 25–36 second escort interval clear of the late mail run.
  return leg && isExpress(leg.line) ? Math.max(13, rows + 5) * 6 : (rows + 5) * 6
}
export function voyageFor(leg) {
  const distance = railDistance(leg)
  const realm = leg ? stations[leg.to].realm : 0
  const rows = distance / 6
  const arrival = (rows - 1) * 4.2 + 1.9
  const hunt = (rows - 3) * 4.2
  return {
    realm,
    distance,
    arrival,
    hunt,
    sector: 0,
    progress: 0,
    at: leg ? stations[leg.to].landmark : '旧线哨卡',
    foe: escorts[realm][0],
    choice: '',
    choiceAt: 0,
    secured: 0,
    delivered: false,
    missed: false,
    signalAt: 0,
  }
}
export function longHaul(table, stage, leg) {
  const { realm, distance } = voyageFor(leg)
  const [, first, second] = escorts[realm]
  const rows = distance / 6
  const variation = leg?.variant ?? stage
  // Alternating flanks, runners, an escort group carrying the lost mail
  // and one final pincer. The extra enemies are mostly fragile outriders.
  for (let row = 5; row < rows; row++) {
    const end = row === rows - 1
    const count = 6 + Math.min(4, Math.floor(stage / 4)) + (end ? 3 : row % 2)
    const bearing = (row + variation) % 2 ? -1 : 1
    for (let i = 0; i < count; i++) {
      const courier = !!leg && row === rows - 3 && i < 3
      const side = i % 2 && (end || row % 3 || courier) ? -bearing : bearing
      const kind = courier
        ? first
        : i === 0
          ? row % 2
            ? second
            : first
          : i % 3 === 0
            ? first
            : (variation + row + i) % 4
              ? 'bug'
              : 'fly'
      table.push({
        at:
          row * 4.2 +
          (!end && i >= count - 2 ? 2.18 + (i % 2) * 0.23 : (i % 3) * 0.1 + Math.floor(i / 3) * 0.45),
        kind,
        side,
        courier,
        escort: !courier && (i > 0 || row % 2 === 1),
      })
    }
  }
  return table
}
export const inRange = (b) =>
  b.leg &&
  b.voyage &&
  !b.result &&
  !b.waiting &&
  !b.ride?.incoming?.engaged &&
  b.time >= 18.6 &&
  b.time < 25.5 &&
  !b.voyage.choice

export function support(b, choice) {
  if (!inRange(b) || !['cover', 'charge'].includes(choice)) return false
  const v = b.voyage
  v.choice = choice
  v.choiceAt = b.time
  if (choice === 'cover') {
    b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.22)
    b.shield = Math.max(b.shield, b.kit.hp * 0.18)
  } else b.cool.pulse = 0
  return true
}
export function chargeFactor(b) {
  const v = b.voyage
  return v?.choice === 'charge' && b.time - v.choiceAt < 18 ? 1.25 : 1
}
export function voyageTick(b) {
  const v = b.voyage
  // Horn reinforcements do not roll the train backwards. Reserve the
  // final stretch for the roadblock, without moving mail or rescue timers.
  if (b.tide) {
    const g = b.tide.boss
    v.progress = g ? 1 - 0.1 * Math.max(0, g.e.hp / g.e.max) : 0.9 * Math.min(1, b.time / b.tide.end)
  } else v.progress = Math.min(1, b.time / v.arrival)
  v.sector = Number(b.time >= 18.6) + Number(b.time >= v.hunt)
  if (inRange(b) && b.time >= 25) support(b, b.hp < b.kit.hp * 0.72 ? 'cover' : 'charge')
  if (!v.delivered && !v.missed && b.time >= v.hunt + 6) {
    v.missed = true
    v.signalAt = b.time
  }
}
export function recoverMail(b, e) {
  const v = b.voyage
  if (!e.courier || !v || v.missed || v.delivered || b.time >= v.hunt + 6) return
  v.secured++
  if (v.secured === 3) {
    v.delivered = true
    v.signalAt = b.time
  }
}
export function targetCourier(b) {
  if (!b.voyage || b.voyage.missed || b.voyage.delivered) return false
  const enemy = b.enemies.find((e) => e.hp > 0 && e.courier)
  if (!enemy) return false
  b.focus = enemy.id
  return true
}
