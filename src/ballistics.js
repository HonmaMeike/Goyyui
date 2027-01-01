import { armored } from './fleetRoutes.js'
import { respond } from './fleetCombos.js'

export const isHeavy = (e) => armored(e) || e.kind === 'queen' || e.kind === 'titan'
export const armorFactor = (t, e) => (isHeavy(e) ? (t.refit === 2 ? 1.2 : 1) * (t.pierce || 1) : 1)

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
  void: 0.62,
  orbit: 0.83,
  swarm: 0.67,
  barrage: 0.71,
  plasma: 0.43,
  saw: 0.39,
  acid: 0.48,
  gauss: 0.26,
  cannon: 0.115,
}
export const spread = {
  rocket: { radius: 3.8, factor: 0.75 },
  ember: { radius: 3.2, factor: 0.7 },
  frost: { radius: 2.65, factor: 0.64 },
}
function areaOf(t) {
  const bonus = t.bonus || 0,
    special = t.mod === 1
  switch (t.gun) {
    case 'void':
      return { radius: (special ? 7 : 5.8) + bonus * 0.4, factor: 0.86 }
    case 'orbit':
      return { radius: (special ? 7 : 5.2) + bonus * 0.4, factor: 0.69 }
    case 'barrage':
      return { radius: 5.4 + bonus * 0.3, factor: special ? 0.9 : 0.64 }
    case 'plasma':
      return { radius: 2.6, factor: 0.58 }
    case 'acid':
      return { radius: 3.85, factor: 0.7 }
    case 'gauss':
      return { radius: special ? 8.6 : 5.6, factor: 0.42 }
  }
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

export function blast(t) {
  const area = areaOf(t)
  if (t.route !== 3 || !t.tier) return area
  return {
    radius: Math.max(area?.radius || 0, 4.8 + 0.45 * t.tier),
    factor: (area?.factor || 0) + 0.22 * t.tier,
  }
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

import { linkHit } from './cataclysm/links.js'
function burn(battle, t, e, duration, rate) {
  // Stacked flames extend the timer, but only the strongest source deals damage.
  if (!e.burn || rate > e.flame) {
    e.flame = rate
    if (battle.infinity || battle.bell) e.flameSource = { mount: t }
  }
  e.burn = Math.max(e.burn || 0, duration)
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
    if (t.gun === 'void') {
      e.slow = Math.max(e.slow || 0, t.mod === 1 ? 2.8 : 1.8)
      if (!isHeavy(e) && !e.node && !e.section && e.side === cluster[0].e.side) {
        const center = cluster[0].e
        e.x += (center.x - e.x) * 0.46
        e.z += (center.z - e.z) * 0.46
      }
    }
    if (t.gun === 'acid') {
      const duration = (t.mod === 1 ? 4 : 2.5) + 0.3 * (t.bonus || 0)
      e.exposed = Math.max(e.exposed || 0, duration)
      burn(battle, t, e, duration, t.hit * 0.68 * armorFactor(t, e))
    }
    if (t.gun === 'frost') e.slow = Math.max(e.slow || 0, (t.mod === 1 ? 3.2 : 2) + 0.25 * (t.bonus || 0))
    if (t.gun === 'ember') {
      const duration = (t.mod === 1 ? 3.6 : 2.4) + 0.3 * (t.bonus || 0)
      burn(battle, t, e, duration, t.hit * 1.6 * armorFactor(t, e))
    }
    const reaction = respond(t, e, battle.time)
    if (reaction) hit.combo = reaction.name
    hit.amount = battle.hurt(e, power * (reaction ? 1 + reaction.boost / 100 : 1), t.gun, t)
    linkHit(battle, t, e)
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
