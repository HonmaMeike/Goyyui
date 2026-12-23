import { cruise, sprint } from './track.js'
import { types } from './catalog.js'
import { lineOf, linkage, badgeFor, bossHit, bossGrowth, hz, limit } from './league.js'
import { rival, priority, triggerDelay } from './opponent.js'
import { flight } from '../ballistics.js'

const step = 1 / hz
const time = (t) => Math.round(t * hz)
const decrement = (n, by = step) => Math.max(0, n - by)
export const actions = { release: 5, fire: 8, boost: 16, auto: 32, manual: 64 }
export const bossWeapons = ['追踪弹雨', '重锤震荡', '熔炉射线']
export const boostWindow = 1.38
export const coreBonus = 1.85
export const supportLabels = {
  cargo: '每 3 发主炮返还 1.4 秒装填',
  forge: '每秒修复最受损车体 7 点耐久',
  frost: '对冰冻目标增伤 25%',
  volt: '车厢炮塔装填速度提高 24%',
  aegis: '为自身与前后各一节提供护盾',
  medic: '每 6 秒抢修最受损车体 82 点耐久',
  reactor: '所有武器伤害提高 10%',
  biolab: '对耐久过半的敌车和巨像增伤 16%',
  radar: '标记敌车，炮塔追击增伤 24%',
  hauler: '全列初始耐久提高 11%',
}
export const attackCycle = 7.35
function buildSide(p, slot, rank, power, health) {
  const cars = lineOf(p),
    pair = linkage(cars)
  const max = [1740, ...cars.map((c) => (!c.gun ? 606 : 798))].map((n) =>
    Math.round(n * health * (p.coach === 'hauler' ? 1.11 : 1)),
  )
  const ward = max.map((n, j) =>
    p.coach === 'aegis' && Math.abs(j - p.position - 1) <= 1 ? Math.round(n * 0.126) : 0,
  )
  const delays = cars.map((c) =>
    c.gun ? (pair?.source === c.gun ? 0.56 : pair?.gun === c.gun ? 1.47 : 0.766) : 0,
  )
  return {
    p: { ...p, rank, cars },
    slot,
    cars,
    pair,
    max,
    hp: max.slice(),
    ward,
    power,
    health,
    focus: 1,
    locked: false,
    shots: 0,
    shot: null,
    cd: 1.12,
    delay: 0,
    aimAt: 0,
    weak: 0,
    chill: 0,
    haste: 0,
    mark: 0,
    tempo: 0,
    delays,
    breaks: 0,
    links: 0,
    shields: 0,
    healed: 0,
    absorbed: 0,
    damage: 0,
    tags: [0, 0, 0, 0],
    done: [0, 0, 0, 0],
    online: true,
  }
}
export function protection(unit) {
  return unit.cars.reduce((n, c, j) => n + (c.gun && unit.hp[j + 1] > 0 ? 35 : 0), 0)
}
const staffed = (u, id) => u.p.coach === id && u.hp[u.p.position + 1] > 0
const liveSlots = (u) => u.hp.slice(1).filter(Boolean).length
export function judge(a, b) {
  if (!a.hp[0] && !b.hp[0]) return 'draw'
  const dif = a.hp[0] * b.max[0] - b.hp[0] * a.max[0] || liveSlots(a) - liveSlots(b)
  return dif === 0 ? 'draw' : dif > 0 ? 'win' : 'loss'
}
function strength(ticket) {
  if (ticket.mode === 'fair') return [1, 1]
  const lv = bossGrowth(ticket.level)
  const x = ticket.bonus / 100
  return [lv * (1 + x), lv * (1 + 0.452 * x)]
}
export class Contest {
  constructor(ticket, plan, send = () => {}) {
    this.ticket = ticket
    const ring = ticket.mode === 'boss'
    this.ring = ring
    const [power, health] = strength(ticket)
    this.us = buildSide(plan, 0, ticket.tier, power, health)
    this.bot = ring ? null : rival(ticket.seed, ticket.grade)
    if (!ring) {
      // In the weekly bracket the AI borrows comparable equipment. Personal
      // refits and crew training still confer an edge. Fair never reads either.
      const scaled =
        ticket.mode === 'peak' ? 1 + 0.75 * (bossGrowth(ticket.level) - 1) + 0.0021 * ticket.bonus : 1
      this.them = buildSide(this.bot, 1, 0, scaled, scaled)
    }
    this.sides = ring ? [this.us] : [this.us, this.them]
    this.us.focus = ring ? 0 : priority(this.them, 0, 4, 0)
    if (!ring) this.them.focus = priority(this.us, this.bot.style, ticket.grade, 0)
    this.queue = []
    this.auto = ticket.auto
    this.fireNow = false
    this.tick = 0
    this.spent = 0
    this.cmdIndex = 0
    this.end = null
    this.forge = {
      open: 0,
      remaining: 0,
      warn: 0,
      attack: 0,
      land: time(5.1),
      flash: 0,
      boost: 0,
      spin: 0,
      travel: 0,
      miss: 0,
      avoided: false,
      hits: 0,
      exposed: 0,
      stunned: 0,
      recoveries: 0,
    }
    this.send = () => {}
    // Replay compact commands without paying out or emitting stale visuals.
    const resumeTick = ticket.tick
    while (this.tick < resumeTick && !this.end) this.next()
    this.send = send
  }
  get t() {
    return this.tick / hz
  }
  get left() {
    return (limit - this.tick) / hz
  }
  get active() {
    return !this.end
  }
  command(cmd) {
    if (this.end) return false
    if (!Number.isInteger(cmd) || ![1, 2, 3, 4, ...Object.values(actions)].includes(cmd)) return false
    if (cmd === actions.release && this.ring) return false
    if (cmd <= 4 && (this.ring || !this.them.hp[cmd - 1])) return false
    if (cmd === 8 && (this.us.cd > 0 || this.forge.stunned > 0)) return false
    if (cmd === 16 && (!this.ring || this.forge.boost > 0 || this.forge.stunned > 0)) return false
    const list = this.ticket.inputs
    let last = list.at(-1)
    if (last?.[0] !== this.tick) {
      last = [this.tick, 0]
      list.push(last)
    }
    const mask = cmd <= actions.release ? 7 : cmd >= 32 ? 96 : cmd
    last[1] = (last[1] & ~mask) | cmd
    return true
  }
  readOrder(bits) {
    const id = (bits & 7) - 1
    if (!this.ring && id >= 0 && this.them.hp[id]) {
      this.us.focus = id
      this.us.locked = true
    }
    if ((bits & 7) === actions.release) {
      this.us.locked = false
      this.us.aimAt = 0
    }
    if (bits & 32) this.auto = true
    if (bits & 64) this.auto = false
    if (bits & 16 && this.ring && !this.forge.boost && !this.forge.stunned) {
      this.forge.boost = 4.54
      this.forge.spin = boostWindow
      this.send('dash', {})
    }
    this.fireNow = !!(bits & 8)
  }
  update(dt) {
    if (this.end || !Number.isFinite(dt) || dt <= 0) return
    this.spent += dt
    while (this.spent + 1e-9 >= step && !this.end) {
      this.spent -= step
      this.next()
    }
  }
  next() {
    const row = this.ticket.inputs[this.cmdIndex]
    if (row && row[0] === this.tick) {
      this.readOrder(row[1])
      this.cmdIndex++
    }
    this.tick++
    if (this.ring) this.foundry()
    // Both sides decide before *either* side's impacts. Shells already in
    // flight finish the same tick even in a mutual knockout.
    for (const u of this.sides) this.actor(u)
    this.fireNow = false
    const due = this.queue.filter((e) => e.at <= this.tick)
    if (due.length) {
      this.queue = this.queue.filter((e) => e.at > this.tick)
      for (const item of due) this.resolve(item)
    }
    if (this.tick >= limit || (!this.ring && (!this.us.hp[0] || !this.them.hp[0]))) {
      this.finish(this.ring ? 'time' : judge(this.us, this.them))
    } else this.ticket.tick = this.tick
  }
  finish(outcome) {
    if (this.end) return
    this.end = {
      outcome,
      damage: this.us.damage,
      elapsed: this.t,
      expired: this.tick >= limit,
      weak: this.forge.exposed,
      dodges: this.forge.miss,
      enemyDamage: this.them?.damage || 0,
    }
    this.send('end', this.end)
  }
  retire() {
    this.finish('retreat')
  }
  heal(u, n) {
    let id = -1,
      worst = 1
    for (const [j, life] of u.hp.entries())
      if (life > 0 && life / u.max[j] < worst) {
        id = j
        worst = life / u.max[j]
      }
    if (id < 0) return
    const value = Math.min(u.max[id] - u.hp[id], Math.round(n * u.health))
    u.hp[id] += value
    u.healed += value
    this.send('heal', { side: u.slot, id, value })
  }
  foundry() {
    const f = this.forge,
      u = this.us
    for (const k of ['boost', 'spin', 'open', 'flash', 'stunned']) f[k] = decrement(f[k])
    f.travel += step * (cruise + (f.spin ? sprint : 0))
    const delta = f.land - this.tick
    f.remaining = delta > 0 && delta <= time(2.23) ? delta / hz : 0
    f.warn = f.remaining ? 1 - f.remaining / 2.267 : 0
    if (delta === time(2.23)) this.send('warning', { kind: f.attack % 3 })
    if (delta === time([1.37, 0.847, 0.73][f.attack % 3])) this.send('strike', { kind: f.attack % 3 })
    if (delta !== 0) return
    const kind = f.attack % 3
    f.attack++
    f.land += time(attackCycle)
    f.open = 2.69
    f.flash = 0.413
    f.remaining = f.warn = 0
    f.avoided = f.spin > 0
    if (f.avoided) {
      u.cd = Math.max(0.02, u.cd - 0.92)
      u.delay = Math.max(0.02, u.delay - 0.92)
      f.miss++
      this.send('dodge', { kind })
      return
    }
    f.hits++
    const raw = bossHit(this.ticket.level, kind)
    const absorbed = Math.min(raw, u.ward[0])
    u.ward[0] -= absorbed
    u.absorbed += absorbed
    const damage = Math.min(u.hp[0], raw - absorbed)
    u.hp[0] -= damage
    this.send('hurt', { id: 0, side: 0, value: damage, absorbed, kind })
    if (!u.hp[0]) {
      f.stunned = 3
      f.recoveries++
      u.hp[0] = u.max[0]
      u.cd = 3
      u.shot = null
      this.send('repair', {})
    }
  }
  actor(u) {
    const enemy = u.slot ? this.us : this.them,
      ai = u.slot === 1
    for (const k of ['haste', 'mark', 'weak', 'chill', 'delay']) u[k] = decrement(u[k])
    if (u.shot) {
      const q = u.shot,
        g = types[q.k]
      q.age = (this.tick - q.born) / hz
      if (this.tick === q.born + time(g.wind)) {
        this.send('launch', { side: u.slot, shot: q })
        if (q.k === 1) {
          for (let i = 0; i < 4; i++)
            if (u.hp[i]) {
              const value = Math.round((i ? 25 : 40) * u.health)
              u.ward[i] = Math.min(Math.round(u.max[i] * 0.321), u.ward[i] + value)
            }
          u.shields++
        }
      }
      if (q.age > g.wait) u.shot = null
    }
    if (this.forge.stunned > 0) return
    const dt = step * (u.chill ? 0.805 : 1)
    u.cd = decrement(u.cd, dt)
    if (enemy && (this.tick >= u.aimAt || !enemy.hp[u.focus])) {
      if (!enemy.hp[u.focus]) u.locked = false
      if (ai || !u.locked)
        u.focus = priority(enemy, ai ? this.bot.style : 0, ai ? this.ticket.grade : 3, this.t, u.focus)
      u.aimAt = this.tick + (ai ? 25 - this.ticket.grade * 2 : 17)
    }
    if (!u.cd && !u.delay && (ai || this.auto || this.fireNow)) {
      const k = u.p.head,
        g = types[k],
        id = u.focus
      u.shots++
      u.shot = { k, id, age: 0, born: this.tick }
      u.cd = g.wait
      if (staffed(u, 'cargo') && u.shots % 3 === 0) u.cd = Math.max(g.wind + g.travel + 0.295, u.cd - 1.4)
      u.delay = u.cd + (ai ? triggerDelay(u, this.ticket) : 0)
      this.later(
        g.wind + g.travel,
        u,
        id,
        'main',
        g.damage *
          0.452 *
          (k === 0
            ? 0.92
            : k === 1
              ? 0.96
              : k === 2
                ? 1.125
                : k === 3
                  ? 0.906
                  : k === 5
                    ? 0.942
                    : k === 7
                      ? 1.17
                      : k === 4
                        ? 1.081
                        : 1),
        k,
      )
      this.send('wind', { side: u.slot, shot: u.shot })
    }
    const speed = (u.haste ? 1.38 : 1) * (staffed(u, 'volt') ? 1.24 : 1)
    for (const [j, c] of u.cars.entries()) {
      if (!c.gun || !u.hp[j + 1]) continue
      u.delays[j] = decrement(u.delays[j], dt * speed)
      if (u.delays[j]) continue
      const second = u.pair?.b === j + 1
      const trained = badgeFor(u.p.captain, c.gun)
      const amount = (second ? 47 : 38) * (trained ? 1.12 : 1)
      this.later(flight[c.gun], u, u.focus, 'aux', amount, j + 1)
      u.delays[j] = 2.2
      this.send('aux', { side: u.slot, index: j + 1, id: u.focus, gun: c.gun })
    }
    if (this.tick % hz === 0 && staffed(u, 'forge')) this.heal(u, 7)
    if (this.tick % (hz * 6) === 0 && staffed(u, 'medic')) this.heal(u, 82)
  }
  later(wait, u, id, type, n, part = -1) {
    this.queue.push({ at: this.tick + Math.max(1, time(wait)), u, id, type, n, part })
  }
  resolve({ u, id, type, n, part }) {
    const e = u.slot ? this.us : this.them
    if (type === 'repair') {
      this.heal(u, n)
      return
    }
    if (e && !e.hp[id]) {
      if (type === 'drone') id = u.focus
      else return
    }
    if (e && !e.hp[id]) return
    let chain = null
    if (type === 'aux' && u.pair) {
      const { a, b, bonus } = u.pair
      if (part === a) u.tags[id] = this.tick + time(1.56)
      if (part === b && u.hp[a] && u.hp[b] && u.tags[id] >= this.tick) {
        chain = u.pair.name
        n *= 1 + bonus * 0.01
        u.tags[id] = 0
        u.links++
      }
    }
    if (type === 'main') {
      this.send('impact', { side: u.slot, id, k: part })
      if (part === 0) u.haste = 2.43
      if (part === 1 && !this.ring) {
        for (let j = 0; j < 4; j++) if (Math.abs(j - id) === 1) this.later(0.141, u, j, 'shock', 39)
      }
      if (part === 2) {
        if (e) e.weak = 2.56
        else u.mark = 2.56
        if (e) {
          const others = e.hp.map((hp, j) => (hp && j !== id ? j : -1)).filter((j) => j >= 0)
          for (const [i, j] of others.slice(0, 2).entries()) this.later(0.179 * (i + 1), u, j, 'chain', 33)
        } else this.later(0.17, u, id, 'chain', 53)
      }
      if (part === 3) {
        if (e) e.chill = 1.56
        else u.mark = 1.56
        for (let j = 1; j <= 2; j++) this.later(0.105 * j, u, id, 'ice', 16)
      }
      if (part === 4) for (let j = 1; j <= 4; j++) this.later(0.382 * j, u, id, 'flame', 10)
      if (part === 5) {
        u.mark = 2.916
        for (let j = 1; j <= 6; j++) this.later(0.076 * j, u, id, 'drone', 10)
      }
      if (part === 6) this.later(0.641, u, id, 'repair', 60)
      if (part === 7 && e)
        for (let j = 0; j < 4; j++) if (Math.abs(j - id) === 1) this.later(0.179, u, j, 'star', 22)
    }
    let value = n * u.power
    const core = this.ring && this.forge.open > 0
    if (staffed(u, 'reactor')) value *= 1.1
    if (staffed(u, 'biolab') && (!e || e.hp[id] > e.max[id] * 0.5)) value *= 1.16
    if (
      (e?.chill ||
        (u.pair?.source === 'frost' && u.tags[id] > this.tick) ||
        (this.ring && u.p.head === 3 && u.mark)) &&
      staffed(u, 'frost')
    )
      value *= 1.25
    if (type === 'aux' && staffed(u, 'radar')) value *= 1.24
    if (e?.weak) value *= 1.16
    if (u.mark && type === 'aux') value *= 1.27
    if (core) value *= coreBonus
    if (e && id === 0) value *= 1 - protection(e) / 100
    let damage = Math.max(1, Math.round(value)),
      absorbed = 0
    if (e) {
      absorbed = Math.min(e.ward[id], damage)
      e.ward[id] -= absorbed
      e.absorbed += absorbed
      damage = Math.min(e.hp[id], damage - absorbed)
      e.hp[id] -= damage
    }
    u.damage += damage
    if (core) this.forge.exposed += damage
    u.done[type === 'aux' ? part : 0] += damage
    this.send('hit', { side: u.slot, id, damage, absorbed, type, chain, core })
    if (e && !e.hp[id]) {
      u.breaks++
      if (id === e.p.position + 1 && e.p.coach === 'aegis') e.ward.fill(0)
      this.send('wreck', { side: e.slot, id })
    }
  }
}
