import { carX } from '../fleetBattle.js'
import { gainCharge, timeCrystal } from '../cataclysm/overdrive.js'
import { mix } from '../infinity/routes.js'
import { seas } from './catalog.js'

export const strikes = {
  lance: ['裂轨突刺', 3.1, 99],
  toll: ['寂静钟声', 3.6, 134],
  echo: ['镜海回音', 6.5, 84],
  storm: ['落日海啸', 3.4, 173],
}
const sequence = Object.keys(strikes)
export const listening = (s) => s.cars.some((c) => c.work === 12 || c.mounts.some((m) => m.op === 12))
export const perfectWindow = (b) => (b.bell.cars.has('radar') ? 1.25 : 0.86)
const floorOf = (g) => (g.max * (4 - g.phase)) / 4
const armorLeft = (g) => floorOf(g) + (g.open ? 0 : g.max * 0.055)
export const sealedHeart = (g) =>
  !!g && (g.dead || g.age < 2.5 || g.phaseAge < 1.2 || g.mask || g.hp <= armorLeft(g))
export function awakenHeart(b) {
  const max = seas[b.checkpoint.level - 1].core
  const e = {
    id: ++b.index,
    bellHeart: true,
    kind: 'queen',
    side: -1,
    region: 'rust',
    x: 0,
    y: 6.2,
    z: -8,
    goal: 0,
    age: 0,
    hp: max,
    max,
    mark: false,
    wait: 0,
    flash: 0,
    burn: 0,
    flame: 0,
    slow: 0,
    exposed: 0,
    embers: [],
  }
  b.enemies.push(e)
  const g = (b.bell.boss = {
    e,
    age: 0,
    phase: 1,
    phaseAge: 0,
    hp: max,
    max,
    hurt: 0,
    attack: null,
    strike: null,
    mask: false,
    truth: 0,
    wrong: -1,
    miss: 0,
    revealed: b.bell.route === 'light' || listening(b.s),
    dead: false,
    fall: 0,
    count: 0,
    rounds: 0,
    next: 3.1,
    open: false,
    blocked: 0,
  })
  b.focus = e.id
  return g
}
// Keep the four faces of the clock readable even to an end-game train.
// Until the first telegraph resolves a ring of armor guards the last sliver
// of this phase. Damage records always use the HP that actually came off.
export function coreDamage(g, value) {
  if (sealedHeart(g)) return 0
  const fence = armorLeft(g)
  return Math.max(0, Math.min(value, g.e.hp - fence))
}
export function heartHit(b) {
  const g = b.bell.boss
  g.hp = Math.max(0, g.e.hp)
  g.hurt = 1
  if (!g.hp && !g.dead) {
    g.dead = true
    g.attack = null
    g.strike = null
    g.mask = false
    b.notify('bellSink', {})
  }
}
function telegraph(b, g) {
  const type = sequence[g.phase - 1]
  const [, duration] = strikes[type]
  const mark = mix(b.checkpoint.seed + g.count * 997)
  const n = b.s.cars.length
  const x = carX(n, mark % n)
  g.count++
  g.rounds++
  g.attack = { type, x, left: duration, duration, dodge: 0 }
  g.e.mark = type === 'toll'
  if (type === 'echo') {
    g.mask = true
    g.truth = mix(mark + 133) % 3
    g.wrong = -1
    g.miss = 0
  }
  b.notify('bellWarn', g.attack)
}
function strike(b, g, guard = 0) {
  const { type, x } = g.attack
  g.attack = null
  g.e.mark = false
  g.strike = { type, x, age: 0, dodged: guard === 2 }
  g.next = g.age + (type === 'echo' ? 8.4 : 4.6)
  g.mask = false
  g.open = true
  const full = guard === 2
  if (full) {
    g.e.exposed = Math.max(g.e.exposed, 4)
    gainCharge(b, 12)
  } else {
    if (type === 'toll') {
      for (const c of b.cannons.values()) c.reload += 1.8
      b.cool.pulse = Math.max(2.5, b.cool.pulse)
    }
    const level = b.checkpoint.level
    const force = seas[level - 1].force * (1 + 0.085 * (level - 1) ** 2)
    b.suffer(g.e, strikes[type][2] * force * (guard === 1 ? 0.35 : 1) * (1 + 0.11 * (g.rounds - 1)))
  }
  b.notify('bellStrike', { type, guard })
}
export function drift(b) {
  const g = b.bell.boss
  const a = g?.attack
  if (!a || a.dodge || !(a.type === 'lance' || a.type === 'storm')) return false
  const perfect = a.left <= perfectWindow(b)
  a.dodge = perfect ? 2 : 1
  b.dashAt = b.time
  if (b.kit.links.brace) {
    b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.06)
    b.drive.linked++
    b.notify('couple', { key: 'brace' })
  }
  if (perfect) {
    b.drive.dodges++
    b.bell.dodges++
    timeCrystal(b)
  }
  gainCharge(b, perfect ? 10 : 6)
  b.notify('bellDash', { perfect })
  return true
}
export function interruptToll(b) {
  const g = b.bell.boss
  if (g?.attack?.type === 'toll') strike(b, g, 2)
}
export function chooseEcho(b, i) {
  const g = b.bell.boss
  if (b.result || !g?.mask || g.miss > 0 || ![0, 1, 2].includes(i)) return false
  if (i === g.truth) {
    b.focus = g.e.id
    b.cool.pulse = 0
    strike(b, g, 2)
    b.notify('bellTrue', {})
  } else {
    b.bell.errors++
    g.miss = 0.8
    g.wrong = i
    b.notify('bellWrong', { i })
  }
  return true
}
export function stepHeart(b, dt) {
  const g = b.bell.boss
  g.age += dt
  g.phaseAge += dt
  g.hurt = Math.max(0, g.hurt - dt * 5)
  if (g.dead) {
    g.fall += dt
    return
  }
  if (g.strike && (g.strike.age += dt) > 1.1) g.strike = null
  if (g.miss > 0 && (g.miss -= dt) <= 0) g.wrong = -1
  if (g.attack) {
    const a = g.attack
    a.left -= dt
    if (b.assist) {
      if (a.type === 'echo' && a.left <= a.duration - (g.revealed ? 1.9 : 3.7)) chooseEcho(b, g.truth)
      else if (a.type === 'toll' && a.left <= 1.7) b.use('pulse')
      else if (a.left <= 1.45) b.use('drift')
    }
    if (g.attack && a.left <= 0) strike(b, g, a.dodge)
    return
  }
  if (g.open && g.phase < 4 && g.hp <= floorOf(g) && !g.strike) {
    g.phase++
    g.phaseAge = 0
    g.next = g.age + 1.6
    g.open = false
    g.rounds = 0
    // A fresh capacitor makes the counter available even if the previous
    // phase ended on a shot. Manual players can wait for the toll.
    if (g.phase === 2) b.cool.pulse = 0
    b.notify('bellPhase', { phase: g.phase })
  } else if (g.age >= g.next && !g.strike) telegraph(b, g)
}
