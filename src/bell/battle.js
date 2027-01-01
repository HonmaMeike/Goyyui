import { Expedition } from '../fleetBattle.js'
import { simulation } from '../infinity/battle.js'
import { mix } from '../infinity/routes.js'
import { spawnPacks } from '../tide/raid.js'
import { callSupport } from '../crewSupport.js'
import {
  awakenHeart,
  chooseEcho,
  coreDamage,
  drift,
  heartHit,
  interruptToll,
  sealedHeart,
  stepHeart,
} from './heart.js'
import { defend, formAge, shore, stepForm } from './fortress.js'
import { passage, planOK, rescueTarget, seas } from './catalog.js'

const lengths = [21, 23, 53, 26, 160]
const packet = (count, at, span) => ({ count, at, span, used: 0, pattern: true })
function swell(r) {
  const spec = seas[r.level - 1]
  const count = Math.floor(spec.wave * [1, 1.12, 1.55, 1.47, 0][r.leg - 1])
  const span = r.leg === 3 ? 20 : lengths[r.leg - 1] - 3.5
  return {
    seed: mix(r.seed + 911 * r.leg),
    level: r.level,
    breed: ['runner', 'wingbeast', 'climber', 'bomber', null][r.leg - 1],
    scale: 1,
    pressure: spec.life * (r.leg === 3 && r.level > 2 ? 1 + (r.level - 2) * 0.096 : 1),
    force: spec.force,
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
    cutoff: 0,
    end: span,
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
    packets: count ? [packet(count, 0.75, span)] : [],
  }
}
function newScene(r, s) {
  const { leg, boarded, route } = r
  const cars = new Set(s.cars.map((c) => c.id))
  return {
    age: 0,
    leg,
    route,
    boarded,
    progress: boarded,
    goal: leg === 3 ? 40 : 60,
    speed: 10,
    meters: 0,
    anchor: 0,
    decision: 0,
    leaving: false,
    departAge: 0,
    alarm: false,
    delay: 0,
    rate: 1.85 + (cars.has('cargo') ? 0.19 : 0) + (cars.has('hauler') ? 0.25 : 0),
    gunFlash: 0,
    gunX: 0,
    gunY: 1.34,
    gunZ: 0,
    shoreAt: 3.7,
    calls: 0,
    boss: null,
    crew: new Map(),
    peak: 0,
    pulses: 0,
    repairs: 0,
    dodges: 0,
    errors: 0,
    formNext: 0,
    cars,
  }
}
export class BellBattle extends Expedition {
  constructor(s, r, notify = () => {}) {
    super(simulation(s))
    this.s.speed = s.bell.speed
    this.notify = notify
    this.checkpoint = r
    this.wave = []
    this.cursor = this.index = 0
    this.enemies = []
    this.region = 'rust'
    this.tide = swell(r)
    this.bell = newScene(r, s)
    this.drive.charge = r.charge / 100
    this.hp = (this.kit.hp * r.hull) / 10000
    this.limit = lengths[r.leg - 1]
    this.assist = s.bell.auto
    this.s.home.auto = false
    if (r.leg === 5) awakenHeart(this)
  }
  // Leave time to respond to a telegraph even at 2× speed. An unattended
  // repeat order can run at full speed for the entire crossing.
  get pace() {
    if (this.s.speed === 1 || (this.assist && this.s.bell.repeat)) return this.s.speed
    return this.canChoose || this.canHorn || this.bell.boss?.attack ? 1 : 2
  }
  get canChoose() {
    const g = this.bell
    return !this.result && g.leg === 2 && this.time >= 6 && !g.route
  }
  chooseRoute(route) {
    if (!this.canChoose || !planOK(route)) return false
    this.bell.route = route
    this.notify('bellChoice', { route })
    return true
  }
  get canLeave() {
    const g = this.bell
    return !this.result && g.leg === 3 && !g.leaving && g.boarded >= 20
  }
  get rescueOrder() {
    return this.assist
      ? rescueTarget(this.s.bell.policy, this.checkpoint.level, this.kit.dps, this.hp / this.kit.hp)
      : 0
  }
  get canHorn() {
    return this.canLeave && this.bell.boarded === 40 && !this.bell.alarm
  }
  leave() {
    if (!this.canLeave) return false
    const g = this.bell
    g.leaving = true
    g.progress = g.boarded
    this.notify('bellLeave', { boarded: g.boarded })
    return true
  }
  request() {
    if (!this.canHorn) return false
    const g = this.bell
    const sea = seas[this.checkpoint.level - 1]
    const count = Math.ceil(sea.wave * 1.24)
    this.tide.total += count
    this.tide.packets.push(packet(count, this.time + 0.1, 8))
    // Only future spawns use the new pressure. Never heal enemies that
    // are already on the platform, or charge a second wave for one horn.
    this.tide.pressure *= sea.alarm
    g.alarm = true
    g.delay = 0.95
    g.goal = 60
    this.notify('bellRequest', { count })
    return true
  }
  echo(i) {
    return chooseEcho(this, i)
  }
  target(id) {
    if (this.bell.boss?.mask || this.bell.boss?.dead) return false
    return super.target(id)
  }
  coreDamage(value) {
    return coreDamage(this.bell.boss, value)
  }
  move(e, dt) {
    super.move(e, dt)
    if (e.tide && !e.clung && e.kind !== 'wingbeast' && e.hp > 0) {
      const u = Math.max(0, Math.min(1, (Math.abs(e.z) - 2.5) / 2.3))
      e.y = (e.underground ? 0.08 : e.size * 0.76) - 1.24 * u * u * (3 - 2 * u)
    }
  }
  hurt(e, value, kind, gun, burn) {
    if (e.hp <= 0) return 0
    const before = e.hp
    const damage = super.hurt(e, value, kind)
    if (!(damage > 0)) return 0
    if (e.bellHeart) heartHit(this)
    const g = this.bell
    const actual = Math.min(before, damage)
    g.peak = Math.max(g.peak, actual)
    // An unstaffed rail turret and a captain's piercing support both use
    // the rail damage type. Credit only the operator of this actual shot.
    const id = burn
      ? burn.main
        ? this.s.cars[0].work
        : (burn.person ?? burn.mount?.person)
      : gun
        ? gun.person
        : kind === 'pulse' || kind === 'awaken'
          ? this.s.cars[0].work
          : kind === 'support' || kind === 'rail'
            ? this.usedSupport?.id
            : null
    if (id != null) g.crew.set(id, (g.crew.get(id) || 0) + actual)
    return damage
  }
  use(key) {
    const g = this.bell
    if (this.result || this.hp <= 0 || g.boss?.dead) return false
    if (key === 'horn') return this.request()
    if (key === 'leave') return this.leave()
    if (key === 'drift') return drift(this)
    const counter = key === 'pulse' && g.boss?.attack?.type === 'toll'
    if (key !== 'repair' && !counter && sealedHeart(g.boss)) return false
    if (key === 'support') return callSupport(this)
    if (key === 'awaken' && formAge(this) >= 0) return false
    if (!super.use(key)) return false
    if (key === 'pulse') {
      g.pulses++
      interruptToll(this)
    }
    if (key === 'repair') g.repairs++
    if (key === 'awaken') g.formNext = 0
    return true
  }
  pilot() {
    const { boss, leaving } = this.bell
    if (this.hp <= this.kit.hp * 0.61 || this.tide.blocked >= 3) this.use('repair')
    if (sealedHeart(boss) || leaving) return
    if (!this.usedSupport && this.time >= 5) this.use('support')
    if (boss?.phase === 2 && !boss.open) return
    if (boss || this.enemies.length >= 4) {
      if (this.drive.charge >= 100 && this.use('awaken')) return
      if (!this.drive.cast && this.enemies.some((e) => e.hp > 0 && e.age > 0.56)) this.use('pulse')
    }
  }
  boarding(dt) {
    const g = this.bell
    if (g.leaving) {
      g.departAge += dt
      g.anchor = Math.max(0, 1 - g.departAge / 0.8)
      g.speed = Math.min(1, Math.max(0, (g.departAge - 0.8) / 1.4)) * 12
      return
    }
    g.speed = Math.max(0, 1 - g.age / 1.9) * 10
    g.anchor = Math.min(1, Math.max(0, (g.age - 1.45) / 1.05))
    if (g.anchor < 1) return
    defend(this, dt)
    if (g.delay > 0) g.delay -= dt
    else if (g.boarded < g.goal) {
      g.progress = Math.min(g.goal, g.progress + g.rate * dt)
      const was = g.boarded
      g.boarded = Math.floor(g.progress)
      if (was !== g.boarded && g.boarded % 20 === 0) this.notify('bellBoard', { boarded: g.boarded })
    }
    // Reassess at the two boarding breaks. An explicit horn commits the
    // captain even if the player requests it above the suggested load.
    if (g.boarded === 60 || (g.boarded === 20 && this.rescueOrder === 20)) this.leave()
    if (this.canHorn) {
      g.decision += dt
      if (this.assist && g.decision >= 3.5) {
        if (this.rescueOrder === 60) this.request()
        else this.leave()
      } else if (g.decision >= 8) this.leave()
    }
  }
  tick(dt) {
    if (this.result || !(dt > 0)) return
    const g = this.bell
    g.age = this.time += dt
    if (g.boss) {
      stepHeart(this, dt)
      if (g.boss.dead) {
        if (g.boss.fall >= 2.5) this.finish(true)
        return
      }
      if (this.hp <= 0) return this.finish(false)
    }
    if (this.canChoose && this.time >= (this.assist ? 10 : 19)) this.chooseRoute(this.s.bell.route)
    if (g.leg === 3) this.boarding(dt)
    if (g.boss) g.speed = 10 + Math.max(0, 1 - (this.time - this.dashAt) / 0.87) * 19
    g.meters += g.speed * dt
    this.voyage.progress = Math.min(
      1,
      g.boss ? 1 - g.boss.hp / g.boss.max : g.leg === 3 ? g.boarded / 60 : this.time / this.limit,
    )
    const t = this.tide
    t.acid = Math.max(0, t.acid - dt)
    if (this.time - t.last > 2.5) t.combo = 0
    if (!g.boss && !g.leaving) {
      const n = this.enemies.length
      spawnPacks(this, Math.min(160, n + 12))
      // Keep the ramp open. Swimmers climb the seaward side of the pier.
      if (g.leg === 3) {
        for (let i = n; i < this.enemies.length; i++) {
          const e = this.enemies[i]
          e.z = Math.abs(e.z)
          e.side = 1
        }
      }
    }
    shore(this, dt)
    stepForm(this)
    if (this.assist) this.pilot()
    if (!g.boss?.dead) this.combatTick(dt)
    if (this.hp <= 0) this.finish(false)
    else if (g.leg === 3) {
      if (g.departAge >= 2.5) this.finish(true)
    } else if (this.time >= this.limit && !g.boss?.dead) this.finish(!g.boss)
  }
  finish(win) {
    if (this.result) return
    const g = this.bell
    this.result = {
      win,
      leg: g.leg,
      stage: passage[g.leg - 1][0],
      timeout: !win && this.hp > 0,
      seconds: this.time,
      dealt: this.dealt,
      taken: this.taken,
    }
    this.notify('bellResult', this.result)
  }
}
