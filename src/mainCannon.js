import { pulseBonus } from './cataclysm/overdrive.js'
import { rankOfHead } from './arena/league.js'
import { types } from './arena/catalog.js'
import { armored } from './fleetRoutes.js'

// The locomotive takes its signature weapon onto both tracks. Resolve
// benefits once per salvo and apply offensive effects per surviving target.
// A pursuit has separate hulls. A disabled car still needs a repair crew.
export function mainSalvo(b, base, target) {
  const k = b.s.arena.owned.head
  const damage = base * pulseBonus(b, target) * (1 + 0.05 * rankOfHead(b.s.arena.engines[k]))
  const hp = b.maxHp ?? b.kit.hp
  if (k === 0) {
    for (const mount of b.cannons.values()) mount.reload = Math.max(0, mount.reload - 0.3)
  }
  if (k === 1) b.shield = Math.max(b.shield, Math.min(hp * 0.12, b.shield + hp * 0.06))
  if (k === 6) {
    if (b.hull) {
      for (const car of b.hull) if (car.hp > 0) car.hp = Math.min(car.max, car.hp + car.max * 0.05)
    } else b.hp = Math.min(hp, b.hp + hp * 0.05)
  }
  // Freeze the roster at trigger time. An enemy entering the scene during
  // flight cannot be hit by a pulse it was never warned about.
  const targets = b.enemies.filter((e) => e.hp > 0 && e.section !== 'cargo')
  const { wind, travel } = types[k]
  b.mainRound = { k, damage, target, targets, age: 0, wind, impact: wind + travel }
}

// The defensive interruption is immediate. Offensive effects use the
// very same wind-up and travel times as the weapon in the ring and PvP.
export function advanceMain(b, dt) {
  const shot = b.mainRound
  if (!shot || dt <= 0) return
  if (shot.age < shot.wind && shot.target.hp <= 0) {
    shot.target = shot.targets.find((e) => e.hp > 0) ?? shot.target
  }
  shot.age += dt
  if (shot.age + 1e-9 < shot.impact) return
  b.mainRound = null
  const { k, damage, target, targets } = shot
  const struck = []
  for (const e of targets) {
    if (e.hp <= 0) continue
    const heavy = e.kind === 'queen' || (b.hull ? e.plate > 0 || e.section === 'railgun' : armored(e))
    const boost = k === 5 && e === target ? 0.55 : k === 7 && heavy ? 0.35 : 0
    const before = e.hp
    const { x, y, z } = e
    b.hurt(e, damage * (1 + boost), 'pulse')
    if (k === 2) e.exposed = Math.max(e.exposed, 2)
    if (k === 3) e.slow = Math.max(e.slow, 2.4)
    if (k === 4 && e.hp > 0)
      e.embers.push({ time: 2, rate: damage * 0.134, ...((b.infinity || b.bell) && { main: true }) })
    if (!b.hull && e.giant === undefined && !e.breaker && !e.eclipse && !e.bellHeart) e.z += e.side * 2
    struck.push({ e, x, y, z, damage: before - e.hp })
  }
  b.notify('salvoHit', { k, target, struck, shot })
}
