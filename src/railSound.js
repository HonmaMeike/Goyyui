// Derive wheel and slipstream layers from the currently visible trip.
// Menus, parked trains and replay pauses have no moving rail bed.
import { audio } from './audio.js'
import { cruise, sprint, radius } from './arena/track.js'

export function travelSpeed(game) {
  if (!game || game.suspended || game.paused) return 0
  if (game.arena) {
    if (game.phase !== 'run' || !game.m) return 0
    return game.m.ring ? radius * (cruise + (game.m.forge.spin ? sprint : 0)) : 16.9
  }
  if (game.hunt) {
    const run = game.hunt
    if (run.intro || run.battle.result) return 0
    return (run.battle.index === 0 ? 21 : 17) * run.speed
  }
  if (game.fleet) {
    if (game.page !== 'fight') return 0
    return game.world.rolling ?? 0
  }
  return game.phase === 'run' || game.phase === 'arrival' ? game.velocity || 0 : 0
}

// Only resolve the event once. Neither camera motion nor rewinding the
// renderer can trigger a second wind, launch or impact in a paused frame.
export function salvoAudio(round, profile) {
  if (!round.sounded && round.age >= profile.wind) {
    round.sounded = true
    audio.cannon('launch', round.k)
  }
  if (!round.landed && round.age >= profile.wind + profile.travel) {
    round.landed = true
    audio.cannon('impact', round.k)
  }
}
