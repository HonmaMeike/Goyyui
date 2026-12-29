import { Expedition } from '../fleetBattle.js'
import { spawnPacks } from '../tide/raid.js'
import { callSupport } from '../crewSupport.js'
import { wavePlan, build } from './run.js'
import { arrive, counter, eclipseHit, stepEclipse } from './eclipse.js'
import { triggerTactics } from './tactics.js'

// The copies live for one outing. No ordinary route, patrol, summons or
// accepted rescue orders are advanced by the challenge simulation.
export function simulation(s) {
  const copy = JSON.parse(JSON.stringify(s))
  copy.stage = 1
  copy.network.plan = null
  copy.line.auto = false
  copy.tide.level = 0
  copy.speed = s.infinity.speed
  return copy
}
function surge(plan) {
  const { wave, seed, breed, count, span } = plan
  const n = wave - 1
  return {
    seed,
    breed,
    scale: 1,
    level: Math.min(5, 1 + Math.floor(n / 5)),
    pressure: 1 + n ** 1.48 * 0.027 + Math.max(0, n - 23) ** 2.5 * 0.011,
    force: 0.65 + n ** 1.42 * 0.042 + Math.max(0, n - 25) ** 2 * 0.1,
    combo: 0,
    best: 0,
    last: -9,
    kills: 0,
    elite: 0,
    detonated: 0,
    total: count,
    spawned: 0,
    horns: 0,
    readyAt: 0,
    cutoff: span - 1,
    end: span + 0.75,
    parts: 0,
    warning: '',
    until: 0,
    acid: 0,
    blocked: 0,
    jammed: 0,
    guard: 0,
    leader: 0,
    alert: -1,
    boss: null,
    extra: 0,
    extraLimit: Math.floor(count * 0.1),
    deferred: [],
    number: 0,
    packets: [{ at: 0.75, span, count, used: 0, pattern: true }],
  }
}
export class InfinityBattle extends Expedition {
  constructor(copy, run, notify = () => {}) {
    super(copy)
    this.notify = notify
    this.infinity = true
    this.infinitePhase = 'battle'
    this.wave = []
    this.cursor = this.index = 0
    this.enemies = []
    this.checkpoint = run
    this.build = build(run)
    this.plan = wavePlan(run)
    this.region = this.plan.region
    this.tide = surge(this.plan)
    this.eclipse = null
    this.hp = (this.kit.hp * run.hull) / 10000
    this.drive.charge = Math.min(100, run.charge + 12 * this.build.flux)
    this.kit.pulseCd *= 1 - 0.15 * this.build.breach
    for (const t of this.kit.turrets) t.cd /= 1 + 0.2 * this.build.boost
    this.arcAt = 1.8
    this.frostAt = 1.65
    this.meteorAt = 2.5
    this.limit = Infinity
    this.assist = true
  }
  open() {
    this.notify('infWave', this.plan)
    this.raiseShield()
    if (this.build.boost) this.notify('infBoost', { tier: this.build.boost })
  }
  raiseShield() {
    const tier = this.build.aegis
    if (!tier) return
    this.shield = Math.min(this.kit.hp * 0.72, this.shield + this.kit.hp * 0.12 * tier)
    this.notify('infAegis', { tier })
  }
  suffer(e, raw, source) {
    super.suffer(e, raw / (1 + this.build.armor * 0.12), source)
  }
  hurt(e, value, kind, gun) {
    if (e.hp <= 0) return 0
    const p = this.build
    let power = value * (1 + p.power * 0.12)
    if (p.hunt && (e.eclipse || e.traits?.length))
      power *= 1 + 0.35 * p.hunt + (e.id === this.focus ? 0.2 : 0)
    if (kind === 'pulse' && e.eclipse) power *= 1 + 0.32 * p.breach
    if (kind === 'awaken') power *= 1 + 0.15 * p.flux
    if (gun && p.ignition) e.embers.push({ time: 1.5, rate: (value * 0.25 * p.ignition) / 1.5 })
    const damage = super.hurt(e, power, kind)
    if (e.eclipse) eclipseHit(this)
    if (e.hp <= 0) {
      if (p.scrap && !(this.tide.kills % 20))
        this.hp = Math.min(this.kit.hp, this.hp + this.kit.hp * p.scrap * 0.02)
      if (this.checkpoint.kills + this.tide.kills === 10000) this.notify('infTen', {})
    }
    return damage
  }
  get canHorn() {
    return !this.result && !this.eclipse && !this.tide.horns && this.time < this.tide.cutoff
  }
  use(key) {
    if (this.result || this.infinitePhase !== 'battle' || this.hp <= 0) return false
    if (key === 'horn') {
      if (!this.canHorn) return false
      const t = this.tide,
        count = this.plan.burst
      t.horns = 1
      t.total += count
      t.packets.push({ at: this.time + 0.2, span: 3.5, count, used: 0 })
      this.notify('tideHorn', { index: 1, count })
      return true
    }
    if (key === 'support') return callSupport(this)
    if (key === 'pulse' && this.eclipse?.attack) this.eclipse.e.mark = true
    if (!super.use(key)) return false
    if (key === 'pulse') counter(this)
    if (key === 'repair' && this.build.scrap) {
      this.shield = Math.max(this.shield, this.kit.hp * 0.05 * this.build.scrap)
      this.notify('infAegis', { tier: this.build.scrap })
    }
    return true
  }
  interruptEclipse() {
    counter(this)
  }
  autoFire() {
    const g = this.eclipse,
      t = this.tide,
      live = this.enemies.length
    if (this.hp <= this.kit.hp * 0.58 || t.blocked >= 3) this.use('repair')
    if (g?.attack?.left <= 1.28) this.use('pulse')
    if (!live) return
    if (
      !g &&
      !this.mainRound &&
      !this.drive.cast &&
      this.cool.pulse <= 0 &&
      (live >= Math.min(60, Math.ceil(t.total * 0.2)) || t.spawned === t.total)
    )
      this.use('pulse')
    if (
      !this.mainRound &&
      this.drive.charge >= 100 &&
      (g || live >= Math.min(38, Math.ceil(t.total * 0.14)) || t.spawned === t.total)
    )
      this.use('awaken')
  }
  tick(dt) {
    if (this.result || this.infinitePhase !== 'battle' || dt <= 0) return
    this.time += dt
    const t = this.tide
    if (this.time - t.last > 2.85) t.combo = 0
    t.acid = Math.max(0, t.acid - dt)
    if (this.eclipse) stepEclipse(this, dt)
    else spawnPacks(this)
    if (this.hp <= 0) return this.finish(false)
    if (this.assist) this.autoFire()
    triggerTactics(this)
    this.combatTick(dt)
    if (this.hp <= 0) return this.finish(false)
    if (this.eclipse) {
      if (this.eclipse.fall >= 1.9) this.finish(true)
    } else if (t.spawned === t.total && !this.enemies.length) {
      if (this.plan.gate) arrive(this)
      else this.finish(true)
    }
  }
  finish(win) {
    if (this.result) return
    this.result = { win, kills: this.tide.kills, seconds: this.time }
  }
}
