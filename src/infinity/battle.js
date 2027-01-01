import { Expedition } from '../fleetBattle.js'
import { spawnPacks } from '../tide/raid.js'
import { callSupport } from '../crewSupport.js'
import { wavePlan, build } from './run.js'
import { arrive, counter, eclipseDamage, eclipseHit, eclipseRepair, stepEclipse } from './eclipse.js'
import { emptyDamage, fusionLevels } from './fusion.js'
import { triggerTactics, bastion } from './tactics.js'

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
  const danger = plan.route === 'abyss' ? 1.15 : 1
  // A horde sends 7 crests per packet. Queue a few counters, never thousands
  // of enemies. Rounding the boundaries instead of the packet sizes preserves
  // the last monster even on routes with a fractional density bonus.
  const groups = plan.horde ? Math.ceil(count / 650) : 1
  const packets = Array.from({ length: groups }, (_, i) => ({
    at: 0.75 + (i * span) / groups,
    span: span / groups,
    count: Math.floor(((i + 1) * count) / groups) - Math.floor((i * count) / groups),
    used: 0,
    pattern: true,
  }))
  const pressure =
    1 + n ** 1.48 * 0.058 + Math.max(0, n - 4) ** 1.3 * 0.1 + Math.max(0, n - 18) ** 2.5 * 0.024
  // Short-lived targets feed a loop of free charge, repairs and refreshed
  // barriers. After the first two gates, gradually let the front line
  // survive a salvo without increasing burst damage or timing a loss.
  const endurance = 1 + (Math.max(0, wave - 13) / 15) ** 2
  const force = 0.73 + n ** 1.42 * 0.056 + Math.max(0, n - 25) ** 2 * 0.1
  return {
    seed,
    breed,
    scale: 1,
    level: Math.min(5, 1 + Math.floor(n / 5)),
    pressure: pressure * endurance * danger * (plan.horde ? Math.min(0.68, 0.24 + n * 0.012) : 1),
    force: force * danger * (plan.horde ? Math.min(0.5, 0.055 + n * 0.009) : 1),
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
    packets,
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
    this.fusions = fusionLevels(this.build)
    this.fields = []
    this.bastionAt = 0
    this.slayerAt = Infinity
    this.damage = emptyDamage()
    this.mainGun = {
      car: 'engine',
      damageKey: 'engine-main-' + copy.arena.owned.head,
      person: copy.cars[0].work,
    }
    this.plan = wavePlan(run)
    this.region = this.plan.region
    this.tide = surge(this.plan)
    this.eclipse = null
    this.hp = (this.kit.hp * run.hull) / 10000
    const { coil = 0, armor = 0, drive = 0 } = run.fate?.mods || {}
    this.resistance = (1 + this.build.armor * 0.12) * (1 + armor * 0.15)
    this.drive.charge = Math.min(100, run.charge + 12 * this.build.flux + 8 * drive)
    this.kit.pulseCd *= 1 - 0.15 * this.build.breach
    for (const t of this.kit.turrets) {
      t.damageKey = t.key + '-' + t.gun
      t.hit *= (1 + 0.12 * coil) * (run.fate.fitting === 'shells' ? 1.2 : 1)
      t.cd /= (1 + 0.2 * this.build.boost) * (1 + 0.1 * drive)
    }
    this.arcAt = 1.8
    this.frostAt = 1.65
    this.meteorAt = 2.5
    this.limit = Infinity
    this.assist = true
  }
  open() {
    this.notify('infWave', this.plan)
    if (this.checkpoint.fate.fitting === 'guard') this.shield = Math.max(this.shield, this.kit.hp * 0.2)
    this.raiseShield()
    if (this.build.boost) this.notify('infBoost', { tier: this.build.boost })
  }
  raiseShield() {
    const tier = this.build.aegis
    if (!tier) return
    this.shield = Math.min(this.kit.hp * 0.72, this.shield + this.kit.hp * 0.12 * tier)
    this.notify('infAegis', { tier })
    if (this.fusions.bastion) this.notify('infBastion', { tier: this.fusions.bastion })
  }
  suffer(e, raw, source) {
    const guard = this.shield
    const danger = e.eclipse && this.plan.route === 'abyss' ? 1.15 : 1
    super.suffer(e, (raw * danger) / this.resistance, source)
    if (guard > 0 && !this.shield && this.hp > 0 && this.fusions.bastion) bastion(this)
  }
  credit(amount, kind, gun, burn) {
    const d = this.damage
    const t = gun || burn?.mount || (kind === 'pulse' || burn?.main ? this.mainGun : null)
    const support = !t && (kind === 'support' || kind === 'rail')
    const id = burn?.person ?? (support ? this.usedSupport?.id : t?.person)
    // These are parallel breakdowns of actual HP removed, never raw overkill.
    d.total += amount
    if (t?.damageKey) {
      d.cars[t.car] = (d.cars[t.car] || 0) + amount
      d.guns[t.damageKey] = (d.guns[t.damageKey] || 0) + amount
    } else d.other += amount
    if (id != null) d.crew[id] = (d.crew[id] || 0) + amount
  }
  hurt(e, value, kind, gun, burn) {
    if (e.hp <= 0) return 0
    const p = this.build
    const route = this.plan.route
    let power = value * (1 + p.power * 0.12)
    if (
      (route === 'lava' && (kind === 'ember' || (kind === 'orbit' && !gun))) ||
      (route === 'ice' && kind === 'frost') ||
      (route === 'storm' && kind === 'arc')
    )
      power *= 1.35
    if (p.hunt && (e.eclipse || e.traits?.length))
      power *= 1 + 0.35 * p.hunt + (e.id === this.focus ? 0.2 : 0)
    if (kind === 'pulse' && e.eclipse) power *= 1 + 0.32 * p.breach
    if (kind === 'awaken') power *= 1 + 0.15 * p.flux
    if (e.eclipse) power = eclipseDamage(this, power, kind)
    const before = e.hp
    const damage = super.hurt(e, power, kind)
    if (damage > 0) this.credit(Math.min(before, damage), kind, gun, burn)
    if (gun && p.ignition && e.hp > 0)
      e.embers.push({ time: 1.5, rate: (value * 0.25 * p.ignition) / 1.5, mount: gun })
    if (e.eclipse) eclipseHit(this)
    if (e.hp <= 0) {
      if (route === 'storm' && e.traits?.length) {
        const { x, y, z } = e
        this.notify('infShort', { x, y, z, radius: 6 })
        for (const other of this.enemies)
          if (other.hp > 0 && other.tide && (other.x - x) ** 2 + (other.z - z) ** 2 <= 36)
            other.slow = Math.max(other.slow, 0.8)
      }
      if (p.scrap && !(this.tide.kills % 20)) {
        this.hp = Math.min(this.kit.hp, this.hp + this.kit.hp * p.scrap * 0.02)
        const tier = this.fusions.bastion
        if (tier && this.shield < this.kit.hp * 0.72) {
          this.shield = Math.min(this.kit.hp * 0.72, this.shield + this.kit.hp * tier * 0.02)
          if (this.time >= this.bastionAt) {
            this.notify('infBastion', { tier })
            this.bastionAt = this.time + 1.25
          }
        }
      }
      if (this.checkpoint.kills + this.tide.kills === 10000) this.notify('infTen', {})
    }
    return damage
  }
  target(id) {
    return this.infinitePhase === 'battle' && super.target(id)
  }
  get canHorn() {
    return (
      this.infinitePhase === 'battle' &&
      !this.result &&
      !this.eclipse &&
      !this.tide.horns &&
      this.time < this.tide.cutoff
    )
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
    if (key === 'pulse') {
      counter(this)
      if (this.fusions.slayer) this.slayerAt = this.time + this.mainRound.impact + 0.16
    }
    if (key === 'repair') eclipseRepair(this)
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
    if (this.hp <= this.kit.hp * 0.58 || t.blocked >= 3 || g?.heat > 0) this.use('repair')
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
    else if (this.plan.horde) spawnPacks(this, Math.min(160, this.enemies.length + 12))
    else spawnPacks(this)
    if (this.hp <= 0) return this.finish(false)
    if (this.assist) this.autoFire()
    triggerTactics(this)
    this.combatTick(dt)
    if (this.hp <= 0) return this.finish(false)
    if (this.eclipse) {
      if (this.eclipse.fall >= 1.9) this.finish(true)
    } else if (t.spawned === t.total && !this.enemies.length) {
      if (this.plan.gate) {
        this.fields.length = 0
        this.slayerAt = Infinity
        arrive(this)
      } else this.finish(true)
    }
  }
  finish(win) {
    if (this.result) return
    this.result = { win, kills: this.tide.kills, seconds: this.time }
  }
}
