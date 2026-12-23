import { autoSupport, rapidRate } from './crewSupport.js'
import { stats, posts } from './fleetState.js'
import { fireVolley, lock } from './fleetBattle.js'
import { landShots } from './ballistics.js'

// Story has fixed enemy HP. Keep every turret, operator, targeting priority
// and reload speed, compressing only the damage budget of the whole consist.
// This is a read-only projection. Station checkpoints own no copy of the train.
export function storyKit(fleet) {
  const full = stats(fleet)
  const scale = 54 / (360 + full.dps)
  return {
    ...full,
    level: fleet.cars[0].lv,
    count: fleet.cars.length,
    staff: posts(fleet).filter((p) => p.person !== null).length,
    armor: Math.round((24 * (full.hp + full.armorField)) / (full.hp + full.armorField + 900)),
    dps: full.dps * scale,
    turrets: full.turrets.map((t) => ({ ...t, hit: t.hit * scale })),
  }
}

export class StoryTrain {
  shots = 0
  nextTalent = new Map()
  constructor(game, fleet, draw) {
    this.game = game
    this.s = fleet
    this.kit = storyKit(fleet)
    this.draw = draw
    this.depart()
  }
  depart() {
    this.dealt = 0
    this.usedSupport = null
    this.hasteUntil = 0
    this.nextCue = 0
    this.inFlight = []
    this.cannons = this.kit.turrets.map((t, i) => ({
      t,
      reload: (i / this.kit.turrets.length) * Math.min(0.65, t.cd),
      last: -1,
      streak: 0,
    }))
    this.nextTalent.clear()
    this.shield = 0
    this.armor = this.kit.armor
    this.kit.hp = this.game.state.maxHp
    this.mend = 6
  }
  get enemies() {
    return this.game.enemies
  }
  get time() {
    return this.game.elapsed
  }
  get hp() {
    return this.game.state.hp
  }
  get focus() {
    return this.game.locked?.id ?? -1
  }
  get protection() {
    return this.armor + Math.floor(this.shield)
  }
  absorb(damage) {
    const shield = Math.min(damage, Math.floor(this.shield))
    this.shield -= shield
    const used = Math.min(this.armor, damage - shield)
    this.armor -= used
    return damage - used - shield
  }
  notify(key, data) {
    if (key === 'support') return this.game.castSupport?.(data)
    if (key === 'volleyHit' && this.time >= (this.nextCue || 0)) {
      const triggered = data.cluster.find((hit) => hit.combo && hit.amount > 0)
      if (triggered) {
        const { e, combo } = triggered
        this.game.view?.number(e.x, e.y + 1.7, e.z, combo, '#ffe992', true)
        this.nextCue = this.time + 0.6
      }
    }
    if (key !== 'fire') return
    this.shots++
    this.draw(data)
  }
  hurt(e, value, gun) {
    if (e.hp <= 0) return 0
    const k = this.kit
    value *= 1 + Math.min(0.35, k.values.biolab)
    if (e.kind === 'queen' || e.kind === 'titan') value *= k.elite
    if (e.kind === 'brute') value *= k.heavy * (['rail', 'gauss', 'plasma'].includes(gun) ? 1 : 0.81)
    if (e.kind === 'fly') value *= k.air
    if (e.slow > 0) value *= k.shatter
    if (e.exposed > 0) value *= 1.18
    if (this.focus === e.id) value *= 1.22
    // Damage over time and dozens of low-damage shots must not round up
    // once per frame. Use a single fractional remainder per enemy.
    e.fraction = (e.fraction || 0) + value
    const damage = Math.floor(e.fraction)
    e.fraction -= damage
    if (damage) {
      const hp = e.hp
      this.game.hit(e, damage, false)
      this.dealt += hp - Math.max(0, e.hp)
    }
    return damage
  }
  tick(dt) {
    landShots(this, dt)
    this.mend -= dt
    if (this.mend <= 0 && this.kit.regen) {
      this.mend += 6
      this.game.heal(Math.min(5, Math.ceil(this.kit.regen)))
    }
    for (const e of [...this.enemies]) {
      e.age += dt
      e.exposed = Math.max(0, e.exposed - dt)
      if (e.burn > 0) {
        this.hurt(e, Math.min(e.burn, dt) * e.flame, 'ember')
        e.burn = Math.max(0, e.burn - dt)
      }
      if (e.embers.length) {
        for (const burn of e.embers) {
          this.hurt(e, Math.min(dt, burn.time) * burn.rate, 'ember')
          burn.time -= dt
        }
        e.embers = e.embers.filter((b) => b.time > 0)
      }
    }
    autoSupport(this)
    for (const c of this.cannons) {
      c.reload = Math.max(-dt, c.reload - dt * rapidRate(this))
      if (c.reload > 0) continue
      const target = lock(this.enemies, c.t.aim, this.focus, 0.55 - Math.min(0.5, this.kit.values.radar))
      if (!target) continue
      const z = target.z
      target.mark = target.windup > 0
      c.reload += c.t.cd * fireVolley(this, c.t, target, c)
      if (target.z !== z) {
        // Heavy enemies are anchored. Crew interruption can still stop a slam.
        if (target.kind === 'titan') {
          target.z = z
          if (target.hp > 0 && target.windup > 0) this.game.cancelHeavy(target)
        } else target.attack = Math.max(target.attack, target.wait)
      }
    }
  }
  summary() {
    const { level, count, staff, armor, turrets, dps } = this.kit
    return {
      level,
      count,
      staff,
      armor,
      dps,
      shots: this.shots,
      ...(this.usedSupport ? { assistCast: this.usedSupport } : {}),
      mounts: turrets.map(({ key, gun, person, aim, link, mod }) => ({ key, gun, person, aim, link, mod })),
    }
  }
}
