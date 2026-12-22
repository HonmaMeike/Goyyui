import { armored } from './fleetRoutes.js'
import { respond } from './fleetCombos.js'

export const isHeavy = (e) => armored(e) || e.kind === 'queen' || e.kind === 'titan'
export const armorFactor = (t, e) => (t.refit === 2 && isHeavy(e) ? 1.2 : 1)

// Seconds of simulation time. The 3D renderer and both combat loops use the
// same clock. A shot retains a reference to its target, never a recycled mesh.
export const flight = {
  burst: 0.145,
  rocket: 0.55,
  frost: 0.285,
  arc: 0.065,
  rail: 0.21,
  flak: 0.275,
  ember: 0.235,
  laser: 0.045,
  cannon: 0.115,
}
export const spread = {
  rocket: { radius: 3.8, factor: 0.75 },
  ember: { radius: 3.2, factor: 0.7 },
  frost: { radius: 2.65, factor: 0.64 },
}
export function blast(t) {
  if (t.gun === 'rocket')
    return {
      radius: (t.mod === 1 ? 5.4 : spread.rocket.radius) + 0.3 * (t.bonus || 0),
      factor: spread.rocket.factor,
    }
  if (t.mod === 1) {
    if (t.gun === 'rail') return { radius: 2.8, factor: 0.45 }
  }
  return spread[t.gun]
}

export function launch(battle, t, cluster) {
  for (const { e, power } of cluster) e.incoming = (e.incoming || 0) + power
  battle.inFlight.push({ t, cluster, left: flight[t.gun] })
}

// Keep the firing order for projectiles reaching their targets on the same
// tick. An enemy destroyed in flight cannot be killed a second time.
export function landShots(battle, dt, settle = turretImpact) {
  const queue = battle.inFlight
  let keep = 0
  for (const volley of queue) {
    volley.left -= dt
    if (volley.left > 1e-8) {
      queue[keep++] = volley
      continue
    }
    for (const { e, power } of volley.cluster) e.incoming = Math.max(0, e.incoming - power)
    settle(battle, volley)
  }
  queue.length = keep
}

function turretImpact(battle, volley) {
  const { t, cluster } = volley
  // Blast areas are evaluated at detonation, including enemies which
  // entered the circle during flight and excluding those that moved away.
  const area = blast(t)
  if (area) {
    const { e: target, base } = cluster[0]
    for (const e of battle.enemies) {
      if (e !== target && e.hp > 0 && Math.hypot(e.x - target.x, e.z - target.z) <= area.radius)
        cluster.push({
          e,
          power: (t.gun === 'rail' ? t.hit : base) * area.factor * armorFactor(t, e),
          splash: true,
          amount: 0,
        })
    }
  }
  for (const hit of cluster) {
    const { e, power } = hit
    if (e.hp <= 0) continue
    if (t.gun === 'frost') e.slow = Math.max(e.slow || 0, (t.mod === 1 ? 3.2 : 2) + 0.25 * (t.bonus || 0))
    if (t.gun === 'ember') {
      if (!e.burn) e.flame = 0
      e.burn = Math.max(e.burn || 0, (t.mod === 1 ? 3.6 : 2.4) + 0.3 * (t.bonus || 0))
      e.flame = Math.max(e.flame, t.hit * 1.6 * armorFactor(t, e))
    }
    const reaction = respond(t, e, battle.time)
    if (reaction) hit.combo = reaction.name
    hit.amount = battle.hurt(e, power * (reaction ? 1 + reaction.boost / 100 : 1), t.gun)
  }
  battle.notify('volleyHit', volley)
}

// The driver's gun and temporary station upgrades have their own damage
// rules but travel on exactly the same clock as the roof turrets.
export function supportImpact(game, { t, cluster }) {
  const [{ e, power }] = cluster
  if (t.gun === 'frost') {
    // A kill removes its enemy from the live list. Iterate a snapshot so
    // the next enemy in the same blast cannot be skipped.
    for (const other of [...game.enemies]) {
      if (other.hp > 0 && Math.hypot(e.x - other.x, e.z - other.z) < 3.75) {
        other.slow = Math.max(other.slow || 0, 2.23)
        game.hit(other, power, false)
      }
    }
    return
  }
  if (e.hp <= 0) return
  if (t.core && e.windup > 0 && ++e.direct >= 4) game.cancelHeavy(e)
  game.hit(e, power, t.manual)
}
