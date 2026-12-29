// The same hull which receives the salvos is the centre of the rendered model.
// The entrance and the wreck aren't valid targets, even to automatic weapons.
export const attacks = {
  beam: ['日蚀扫射', '扫射车身，炮塔暂缓装填', 2.8, 67],
  mines: ['磁暴雷阵', '破坏装甲，使抢修冷却延长', 3.2, 80],
  nova: ['超新星', '重创全车，优先用主炮打断', 3.6, 126],
}
export function arrive(b) {
  const gate = b.plan.wave / 5
  const base = 1800 + 700 * gate ** 2.55 + Math.max(0, gate - 5) ** 4 * 500
  // Keep early duels readable for a veteran train. Cap all three terms
  // so better equipment still matters. Draft bonuses never raise the floor.
  const trained = Math.min(6000, b.kit.dps) * Math.min(2.8, b.kit.elite * Math.sqrt(b.kit.shatter))
  const hp = Math.round(Math.max(base, trained * (12 + 4 * Math.min(gate, 6) ** 1.45)))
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
  b.eclipse = { e, gate, phase: 1, age: 0, turn: 0, attack: null, dead: false, fall: 0, stun: 0, next: 2.45 }
  // A fresh defensive shot is reserved for the duel. Fighting the preceding
  // swarm with the main cannon must not invalidate the first counter window.
  b.cool.pulse = 0
  b.notify('eclipseEnter', { gate })
}
export function counter(b) {
  const g = b.eclipse
  if (!g?.attack || g.dead) return
  const { type } = g.attack
  g.attack = null
  g.e.mark = false
  g.stun = 2.2
  g.e.exposed = Math.max(g.e.exposed, 3.6)
  g.next = g.age + 5.2
  b.raiseShield()
  b.notify('eclipseStop', { type })
}
export function stepEclipse(b, dt) {
  const g = b.eclipse,
    e = g.e
  if (g.dead) {
    g.fall += dt
    return
  }
  const entering = g.age < 1.35
  g.age += dt
  if (g.age < 1.35) return
  if (entering) b.enemies.push(e)
  g.stun = Math.max(0, g.stun - dt)
  if (g.stun || b.drive.freeze > 0) return
  if (!g.attack) {
    if (g.age < g.next) return
    const type =
      g.phase === 2 && g.turn % 2 === 0 ? 'nova' : ['beam', 'mines', 'nova'][(g.gate - 1 + g.turn) % 3]
    const duration = attacks[type][2] * (g.phase === 2 ? 0.84 : 1)
    g.attack = { type, duration, left: duration }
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
  g.next = g.age + (g.phase === 2 ? 2.5 : 3.2)
  if (type === 'beam') for (const c of b.cannons.values()) c.reload += 0.82
  if (type === 'mines') b.cool.repair += 3
  const force = (1 + (g.gate - 1) ** 1.6 * 0.83) * (g.phase === 2 ? 1.24 : 1)
  b.notify('eclipseFire', { type })
  b.suffer(e, attacks[type][3] * force * (1 + Math.max(0, g.age - 32) * 0.12))
}
export function eclipseHit(b) {
  const g = b.eclipse
  if (g.dead) return
  if (g.e.hp <= 0) {
    g.dead = true
    g.attack = null
    g.e.mark = false
    b.notify('eclipseDeath', g.e)
  } else if (g.phase === 1 && g.e.hp <= g.e.max / 2) {
    g.phase = 2
    g.e.rage = 1
    b.notify('eclipseRage', g.e)
  }
}
