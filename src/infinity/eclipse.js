import { bossId } from './bosses.js'
import { branchAim, branchAttacks, branchFire, endHazards, stepHazards } from './bossBattle.js'

// The same hull which receives the salvos is the centre of the rendered model.
// The entrance and the wreck aren't valid targets, even to automatic weapons.
export const attacks = {
  ...branchAttacks,
  beam: ['日蚀扫射', '扫射车身，炮塔暂缓装填', 2.8, 67],
  mines: ['磁暴雷阵', '破坏装甲，使抢修冷却延长', 3.2, 80],
  nova: ['超新星', '重创全车，优先用主炮打断', 3.6, 126],
}
// A long duel used to be a permanent interruption loop. Telegraph a
// quicker follow-up at cast time. A last-moment shot buys the full reprieve.
export const pursuitAt = 32
export const counterWindow = 0.85
export function arrive(b) {
  const gate = Math.max(1, Math.floor(b.plan.wave / 5))
  const boss = bossId(b.plan.boss)
  const base = 2200 + 1250 * gate ** 2.6 + Math.max(0, gate - 1) ** 4 * 5350
  // Keep early duels readable for a veteran train. Cap all three terms
  // so better equipment still matters. Draft bonuses never raise the floor.
  const trained = Math.min(6000, b.kit.dps) * Math.min(2.8, b.kit.elite * Math.sqrt(b.kit.shatter))
  // A full late-game crew can combine pierce, elemental fusions and
  // successive counters. Give it time to read both telegraphs without
  // multiplying the unbounded endgame curve or scaling with drafted perks.
  const sector = Math.min(6, Math.max(0, gate - 1))
  const hull =
    boss === 'eclipse' ? 1 : (boss === 'night' ? 1.26 : 1) * (3 + 1.4 * (trained / 16800) * sector ** 1.26)
  const health = Math.round(Math.max(base, hull * trained * (12 + 4 * Math.min(gate, 6) ** 1.45)))
  const hp = b.plan.route === 'abyss' ? Math.round(health * 1.15) : health
  const e = {
    id: ++b.index,
    eclipse: true,
    tide: false,
    kind: 'queen',
    region: 'rust',
    x: 0,
    y: 5.6,
    z: -8,
    goal: 0,
    side: -1,
    size: 2,
    age: 0,
    hp,
    max: hp,
    flash: 0,
    slow: 0,
    rage: 0,
    exposed: 0,
    wait: 0,
    mark: false,
    burn: 0,
    flame: 0,
    embers: [],
  }
  b.eclipse = {
    e,
    gate,
    boss,
    phase: 1,
    age: 0,
    turn: 0,
    attack: null,
    dead: false,
    fall: 0,
    stun: 0,
    next: boss === 'eclipse' ? 2.45 : 1.65,
  }
  // A clinger or signal jammer killed on the last swarm tick can no
  // longer influence the duel, even if no further pack is scheduled.
  if (boss !== 'eclipse' && b.tide) {
    b.tide.blocked = b.tide.jammed = b.tide.guard = b.tide.leader = 0
  }
  // A fresh defensive shot is reserved for the duel. Fighting the preceding
  // swarm with the main cannon must not invalidate the first counter window.
  b.cool.pulse = 0
  b.notify('eclipseEnter', { gate, boss })
}
export function counter(b) {
  const g = b.eclipse
  if (!g?.attack || g.dead) return
  const { type, left, rush } = g.attack
  const perfect = rush && left <= counterWindow
  g.precise = perfect
  g.attack = null
  g.e.mark = false
  g.stun = rush && !perfect ? 1.5 : 2.2
  g.e.exposed = Math.max(g.e.exposed, 3.6)
  g.next = g.age + (rush && !perfect ? 1.85 : 5.2)
  b.raiseShield()
  b.notify('eclipseStop', { type, perfect })
}
export function stepEclipse(b, dt) {
  const g = b.eclipse,
    e = g.e
  if (g.dead) {
    const ignite = g.fall < 0.62
    g.fall += dt
    if (ignite && g.fall >= 0.62 && g.boss !== 'eclipse') b.notify('eclipseCollapse', e)
    return
  }
  const entering = g.age < 1.35
  g.age += dt
  if (g.age < 1.35) return
  if (entering) b.enemies.push(e)
  const branch = g.boss && g.boss !== 'eclipse'
  if (branch) stepHazards(b, dt)
  if (b.hp <= 0 || g.dead) return
  g.stun = Math.max(0, g.stun - dt)
  if (g.stun || b.drive.freeze > 0) return
  if (!g.attack) {
    if (g.age < g.next) return
    const type = branch
      ? branchAim(b)
      : g.phase === 2 && g.turn % 2 === 0
        ? 'nova'
        : ['beam', 'mines', 'nova'][(g.gate - 1 + g.turn) % 3]
    const duration = attacks[type][2] * (g.phase > 1 ? 0.84 : 1)
    g.attack = { type, duration, left: duration, rush: g.age >= pursuitAt }
    g.turn++
    e.mark = true
    b.notify('eclipseAim', { type })
    return
  }
  g.attack.left -= dt
  if (g.attack.left > 0) return
  const { type } = g.attack
  g.attack = null
  e.mark = false
  g.next = g.age + (g.phase === 3 ? 2 : g.phase === 2 ? 2.5 : 3.2)
  if (type === 'beam') for (const c of b.cannons.values()) c.reload += 0.82
  if (type === 'mines') b.cool.repair += 3
  const force = (1 + (g.gate - 1) ** 1.6 * 0.83) * (1 + (g.phase - 1) * 0.24)
  const damage = attacks[type][3] * force * (1 + Math.max(0, g.age - pursuitAt) * 0.12)
  if (branch) branchFire(b, type, damage)
  b.notify('eclipseFire', { type })
  b.suffer(e, damage)
}
const phases = [0.5],
  nightPhases = [0.7, 0.35]
export function eclipseHit(b) {
  const g = b.eclipse
  if (g.dead) return
  if (g.e.hp <= 0) {
    g.dead = true
    g.attack = null
    g.e.mark = false
    if (g.boss !== 'eclipse') endHazards(b)
    b.notify('eclipseDeath', g.e)
    return
  }
  const gates = g.boss === 'night' ? nightPhases : phases
  while (g.phase <= gates.length && g.e.hp <= g.e.max * gates[g.phase - 1]) {
    g.phase++
    g.changed = g.age
    g.e.rage = g.phase - 1
    b.notify('eclipseRage', g.e)
  }
}

// Resolve defensive layers before Expedition applies the train's own bonuses.
export function eclipseDamage(b, power, kind) {
  const g = b.eclipse
  if (g?.wall > 0) {
    const melt = kind === 'pulse' || kind === 'ember' ? 3 : 1
    const absorbed = Math.min(g.wall, power * melt)
    g.wall -= absorbed
    if (!g.wall) b.notify('eclipseBreak', g.e)
    return Math.max(0, power - absorbed / melt)
  }
  if (g?.gravity > 0 && b.focus !== g.e.id && kind !== 'pulse') return power * 0.56
  return power
}

export function eclipseRepair(b) {
  if (b.eclipse?.heat > 0) b.eclipse.heat = 0
}
