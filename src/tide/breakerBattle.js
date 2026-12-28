import { partCoords, partLabels, threats } from './catalog.js'

const strikes = {
  fist: ['重拳砸轨', 2.35, 0.129],
  rock: ['坠楼抛击', 2.3, 0.096],
  missiles: ['导弹齐射', 2.9, 0.134, 0],
  rail: ['轨道重炮', 3.4, 0.228, 1],
  grab: ['抓取车尾', 2.65, 0.085, 2],
}
const patterns = [
  ['missiles', 'fist', 'rock'],
  ['grab', 'rail', 'missiles', 'fist', 'rock'],
  ['rail', 'missiles', 'fist', 'grab', 'rock'],
]
const integrity = [0.092, 0.118, 0.083, 0.101, 0.154]
const automatic = (b) => b.s.line.auto && (!b.s.pilot.on || b.s.pilot.pulse)
// Wait for the last part of the wind-up so the player may break the
// attacking component instead. Final charge is handled only in stepBreaker.
export function breakerCounter(b) {
  const g = b.tide?.boss
  return !!g?.attack && !g.final && !g.dead && g.attack.left <= 0.74
}
function live(g, i) {
  return g.parts[i]?.hp > 0
}

export function breakThrough(b) {
  const t = b.tide
  const max = Math.round(threats[t.level - 1].core * (1 + 0.19 * (t.scale - 1)))
  const e = {
    id: ++b.index,
    kind: 'queen',
    region: 'rust',
    breaker: true,
    side: -1,
    goal: 0,
    x: 0,
    y: 5.85,
    z: -8.8,
    age: 0,
    mark: false,
    wait: 2.5,
    hp: max,
    max,
    slow: 0,
    flash: 0,
    burn: 0,
    flame: 0,
    embers: [],
    exposed: 0,
    rage: 0,
  }
  b.enemies.push(e)
  t.spawned++
  t.boss = {
    e,
    age: 0,
    phase: 1,
    attack: null,
    grab: 0,
    final: 0,
    fall: 0,
    dead: false,
    target: -1,
    manual: false,
    next: 2.7,
    index: 0,
    stun: 0,
    phaseAt: 0,
    primed: false,
    failed: false,
    parts: partLabels.map((name, i) => {
      const hp = Math.ceil(max * integrity[i])
      return { name, hp, max: hp }
    }),
  }
  b.limit = Math.max(b.limit, b.time + 84)
  b.notify('breakerRise', e)
}
export function aimPart(b, id, manual = true) {
  const g = b.tide?.boss
  if (
    !g ||
    b.result ||
    b.waiting ||
    g.dead ||
    g.final ||
    !Number.isInteger(id) ||
    (id !== -1 && !live(g, id))
  )
    return false
  const idx = manual && g.target === id && g.manual ? -1 : id
  g.target = idx
  g.manual = manual
  const [x, y, z] = partCoords[idx] || [0, 5.85, -8.8]
  Object.assign(g.e, { x, y, z })
  b.focus = g.e.id
  return true
}
export function interruptBreaker(b) {
  const g = b.tide?.boss
  if (!g || g.dead) return
  if (g.final) {
    g.primed = true
    return
  }
  if (g.attack) {
    g.stun = 1.35
    g.e.exposed = 2.5
    g.next = g.age + 2.4
    g.attack = null
    g.e.mark = false
    b.notify('breakerStun', g.e)
  }
}
function broken(b, g, i) {
  b.tide.parts |= 1 << i
  if (i === 2) g.grab = 0
  if (strikes[g.attack?.type]?.[3] === i) interruptBreaker(b)
  g.stun = Math.max(g.stun, 0.55)
  b.notify('breakerBreak', { part: i })
  aimPart(b, -1, false)
}
function advance(b, g) {
  g.phase++
  g.phaseAt = g.age
  g.index = 0
  g.e.mark = false
  g.attack = null
  g.next = g.age + 0.95
  g.stun = 0
  b.notify('breakerPhase', { phase: g.phase })
}
function openCore(b, g) {
  aimPart(b, -1, false)
  g.final = 12
  g.e.mark = true
  g.grab = 0
  g.attack = { type: 'core', name: '反应堆暴走', left: 12, duration: 12, x: 0 }
  b.cool.pulse = 0
  b.notify('breakerFinal', g.e)
}
// Contact is resolved on the actual shell arrival. A round already in
// flight at the phase transition cannot count as the player's final shot.
export function hitBreaker(b, value, kind) {
  const g = b.tide.boss
  const e = g.e
  if (g.age < 2.5 || g.dead) return 0
  if (g.final) {
    if (kind !== 'pulse' || !g.primed) return 0
    g.dead = true
    g.e.mark = false
    g.final = 0
    g.attack = null
    g.grab = 0
    return e.hp
  }
  const i = g.target
  const p = g.parts[i]
  if (p?.hp > 0) {
    p.hp = Math.max(0, p.hp - value)
    if (!p.hp) broken(b, g, i)
    value *= 0.61
  }
  if (!live(g, 4)) value *= 1.38
  const floor = e.max * [0.7, 0.3, 0.055][g.phase - 1]
  // Do not let a single late-game shell skip the grab, the alarm and
  // the aimed core shot. No invisible extra bars are added.
  const actual = Math.min(Math.max(0, e.hp - floor), value)
  if (e.hp - actual <= floor + 1e-6 && g.age - g.phaseAt >= [6.2, 5.65, 5.15][g.phase - 1]) {
    if (g.phase === 3) openCore(b, g)
    else advance(b, g)
  }
  return actual
}
function attack(b, g) {
  const seq = patterns[g.phase - 1]
  let type
  do {
    type = seq[g.index++ % seq.length]
  } while (strikes[type][3] !== undefined && !live(g, strikes[type][3]))
  const x = (type === 'grab' ? -1 : 1) * (b.s.cars.length - 1) * 2.325
  const duration = strikes[type][1] * (live(g, 3) ? 1 : 1.35) * (g.phase === 3 ? 0.86 : 1)
  g.attack = { type, name: strikes[type][0], duration, left: duration, x }
  g.e.mark = true
  b.notify('breakerWind', g.attack)
}
function impact(b, g) {
  const a = g.attack
  g.e.goal = a.x
  if (a.type === 'grab') {
    g.grab = 5
    if (!g.manual && b.s.line.auto) aimPart(b, 2, false)
  }
  b.notify('breakerHit', a)
  b.suffer(g.e, b.kit.hp * strikes[a.type][2] * (1 + 0.065 * (b.tide.level - 1)), 'breaker')
  g.e.mark = false
  g.attack = null
  g.next = g.age + (g.phase === 3 ? 0.72 : 1.55) * (live(g, 3) ? 1 : 1.45)
}
export function stepBreaker(b, dt) {
  const g = b.tide.boss
  if (g.dead) {
    g.fall += dt
    return
  }
  g.age += dt
  g.stun = Math.max(0, g.stun - dt)
  if (g.age < 2.5) return
  // Final charge leaves one full activation window even at 2x. If the
  // player fired before the buzzer, honour the round's real travel time.
  if (g.final > 0) {
    g.final = Math.max(0, g.final - dt)
    g.attack.left = g.final
    g.e.mark = true
    if (g.final < 10.1 && automatic(b) && !g.primed) b.use('pulse')
    if (!g.final) {
      if (g.primed && b.mainRound) {
        g.final = 0.001
        return
      }
      g.failed = true
      b.notify('breakerHit', g.attack)
      b.hp = 0
    }
    return
  }
  if (g.grab > 0) {
    g.grab = Math.max(0, g.grab - dt)
    if (!g.grab && live(g, 2)) b.suffer(g.e, b.kit.hp * 0.19, 'breaker')
  }
  if (!g.manual && b.s.line.auto && g.target === -1) {
    // The conductor leaves the next phase's weapons alone until they
    // telegraph. A manual order can take them out well in advance.
    const exposed =
      g.attack && g.attack.duration - g.attack.left > 1.35 ? strikes[g.attack.type][3] : undefined
    const priority = g.grab
      ? [2]
      : [
          exposed,
          ...[
            [4, 3],
            [0, 4, 3],
            [2, 0, 4, 3],
          ][g.phase - 1],
        ]
    const i = priority.find((i) => i !== undefined && live(g, i))
    if (i !== undefined) aimPart(b, i, false)
  }
  if (g.stun || b.drive.freeze > 0) return
  if (!g.attack && g.age >= g.next) attack(b, g)
  if (g.attack) {
    g.attack.left = Math.max(0, g.attack.left - dt)
    g.e.wait = g.attack.left
    g.e.mark = true
    if (g.attack.left <= 0) impact(b, g)
  }
}
