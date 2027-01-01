import { cannonScale } from './arena/catalog.js'
import { linkHeal } from './cataclysm/links.js'
import {
  startDrive,
  awaken,
  stepDrive,
  extraRate,
  damaged,
  phoenix,
  mirror,
  parry,
} from './cataclysm/overdrive.js'
import { mainSalvo, advanceMain } from './mainCannon.js'
import { autoSupport, rapidRate } from './crewSupport.js'
import { dutyExperience } from './companions.js'
import { stats, earn, plus } from './fleetState.js'
import { receiveSupplies } from './fleetSupply.js'
import { carX, fireVolley } from './fleetBattle.js'
import { landShots, flight } from './ballistics.js'
import { components } from './fleetArsenal.js'
import { rivals, eligible, tactics, targetTypes, recovered, threatLimit } from './huntData.js'
import { chassis } from './fleetCatalog.js'

const weights = {
  drive: 1.04,
  command: 1.45,
  battery: 1.12,
  ammo: 0.75,
  repair: 0.82,
  hangar: 1.05,
  frost: 0.95,
  railgun: 1.26,
  shield: 0.84,
  cargo: 0,
}
const priority = [
  ['shield', 'railgun', 'frost', 'hangar', 'ammo', 'repair', 'drive', 'command', 'battery'],
  ['drive', 'shield', 'railgun', 'hangar', 'frost', 'repair', 'command', 'ammo', 'battery'],
  ['shield', 'command', 'repair', 'railgun', 'frost', 'hangar', 'battery', 'drive', 'ammo'],
]
const live = (x) => x.hp > 0
const pct = (x) => x.hp / x.max
const total = (list) => list.reduce((n, x) => n + x.hp, 0)
const magazine = (s) => s.parts.find((e) => e.section === 'cargo')
const scaled = (v, level) => Math.round(v * (1 + 0.29 * (level - 1)) ** 2.16)
// The introductory raider also appears three stops into the tutorial.
const salvoFactor = (index) => (index ? 1.2 : 1.07)
export function threat(index, level) {
  const d = rivals[index]
  const armor = scaled(d.hull * (index ? 3.82 : 3.45), level)
  return {
    armor,
    shell: Math.round(d.shell * (d.salvo ?? 1) * salvoFactor(index) * (1 + 0.21 * (level - 1)) ** 1.39),
    seconds: d.seconds,
    recommended: Math.round(armor / (index === 0 ? 41 : 34)),
  }
}

export function recommendedThreat(s, index, kit = stats(s)) {
  const rank = Math.max(1, kit.dps / threat(index, 1).recommended)
  const fire =
    rank *
    ((kit.turrets.some((t) => t.gun === 'frost' || t.gun === 'void') ? kit.shatter : 1) +
      0.35 * (kit.heavy - 1))
  const lv = Math.round((fire ** (1 / 2.16) - 1) / 0.29) + 1
  const withstand =
    Math.floor(
      ((kit.hp / ((index === 5 ? 12 : 8) * rivals[index].shell * salvoFactor(index))) ** (1 / 1.39) - 1) /
        0.21,
    ) + 1
  return Math.max(1, Math.min(lv, withstand, threatLimit(s, index)))
}
function passengerCars(s, kit) {
  // The permanent HP budget is apportioned once. Disabled support equipment
  // stops working immediately without retroactively reducing anyone's HP.
  const budget = s.cars.map(
    (c, i) =>
      (i ? 0 : 90) +
      (40 + 13 * (c.lv - 1)) * (s.engineering.refits[c.id] === 2 ? 1.6 : 1) +
      (c.id === 'guard' ? kit.values.guard : 0),
  )
  const sum = budget.reduce((a, b) => a + b, 0)
  return s.cars.map((c, i) => {
    const max = (budget[i] * kit.hp) / sum
    return {
      id: c.id,
      index: i,
      x: carX(s.cars.length, i),
      z: 0,
      y: 1.85,
      hp: max,
      max,
      disabled: false,
      activeTime: 0,
      freeze: 0,
      hitAt: -100,
      flash: 0,
      shield: kit.cover.includes(c.id) ? kit.values.aegis : 0,
    }
  })
}
function unit(id, section, max, x, y, z) {
  const kind =
    section === 'command' ? 'queen' : section === 'drone' ? 'fly' : section === 'bug' ? 'bug' : 'brute'
  return {
    id,
    section,
    kind,
    hp: max,
    max,
    x,
    y,
    z,
    side: -1,
    flash: 0,
    age: 0,
    slow: 0,
    exposed: 0,
    flame: 0,
    burn: 0,
    embers: [],
    wait: 0,
    mark: false,
    incoming: 0,
    plate: 0,
    maxPlate: 0,
    streak: 0,
  }
}
function enemyCars(d, rating) {
  const sum = d.order.reduce((n, k) => n + weights[k], 0)
  return d.order.map((section, i) => {
    const max = Math.round(rating.armor * (section === 'cargo' ? 0.16 : weights[section] / sum))
    const part = unit(i + 1, section, max, carX(d.order.length, i), 1.74, -8.6)
    part.index = i
    part.home = part.x
    part.wait =
      {
        drive: 13.6,
        battery: 2.1 + i * 0.36,
        command: 3.3,
        repair: 5.2,
        hangar: 0.6 + i * 0.08,
        frost: 5.7 + i * 0.26,
        railgun: 7.6 + i * 0.48,
      }[section] || 0
    if (d.id === 'bastion' && section !== 'cargo') part.maxPlate = part.plate = Math.ceil(max * 0.31)
    return part
  })
}
// Resolve at the end of combat. An earned part is a physical item derived
// from the salvage history, never a blueprint, currency or random roll.
function rewards(b) {
  const { s, index, level } = b,
    r = s.hunt.records[index]
  const first = !r.cleared.includes(level),
    cargo = live(magazine(b)) && !b.stolen
  const serial = recovered(s)
  const part = cargo && serial < 240 ? serial % components.length : null
  const amount = {
    coins: Math.round(
      (first ? 165 : 36) * (1 + 0.36 * index + 0.1 * (level - 1)) * b.kit.prize * (cargo ? 1.45 : 1),
    ),
    alloy: (first ? 2 : 0) + (b.kit.values.radar && cargo ? 1 : 0),
    repair: first ? 1 : 0,
    fuel: first && cargo ? 1 : 0,
  }
  earn(s, amount)
  receiveSupplies(s, amount)
  r.wins = plus(r.wins, 1)
  if (cargo) r.recovered = plus(r.recovered, 1)
  if (first) r.cleared = [...r.cleared, level].sort((a, b) => a - b)
  if (level >= r.level) {
    const time = Math.max(1, Math.round(b.time * 10))
    r.time = level > r.level ? time : Math.min(r.time, time)
    r.level = level
  }
  if (!b.lost) r.intact = true
  return { first, cargo, part, amount, duty: dutyExperience(s, b.time, true) }
}

export class Pursuit {
  constructor(s, index = 0, level = 1, notify = () => {}, assist = true) {
    if (!eligible(s, index, level)) throw new RangeError('尚未解锁该追猎委托')
    this.s = s
    this.index = index
    this.level = level
    this.rival = rivals[index]
    this.rating = threat(index, level)
    this.activations = new Map()
    this.aid = { forge: 0, medic: 0, aegis: 0 }
    this.notify = (event, data) => {
      if (event === 'fire') {
        this.cannons.get(data.t.key).volleys++
        for (const id of data.talents || []) this.activations.set(id, (this.activations.get(id) || 0) + 1)
      }
      notify(event, data)
    }
    this.usedSupport = null
    this.hasteUntil = 0
    this.assist = assist
    this.limit = this.rating.seconds
    this.time = 0
    this.shield = 0
    this.kit = stats(s)
    this.maxHp = this.kit.hp
    this.hostileRounds = []
    this.hull = passengerCars(s, this.kit)
    // Excess damage above the rail's throughput limit is compressed once
    // using the starting loadout. Losing a weapon never boosts the survivors.
    this.homePower = this.kit.dps
    this.disabled = new Set()
    this.parts = enemyCars(this.rival, this.rating)
    this.enemies = [...this.parts]
    this.powerCars = this.parts.filter((p) => p.section !== 'cargo')
    this.max = total(this.powerCars)
    this.serial = this.enemies.length
    this.nextTalent = new Map()
    this.inFlight = []
    this.focus = -1
    this.autoTarget = -1
    this.repairTarget = -1
    this.cool = { pulse: 0, repair: 0, brace: 0 }
    this.cannons = new Map(
      this.kit.turrets.map((t, i) => [
        t.key,
        { last: -1, streak: 0, volleys: 0, reload: (i / this.kit.turrets.length) * 0.55 },
      ]),
    )
    this.damage = new Map()
    this.dealt = this.taken = this.lost = this.interrupts = 0
    this.phase = 1
    this.stolen = false
    this.brace = 0
    this.confusion = 0
    this.volley = 0
    this.mileage = 0
    this.result = null
    startDrive(this)
    this.newShield()
  }
  get hp() {
    return total(this.hull)
  }
  get enemyHp() {
    return total(this.powerCars)
  }
  get cargo() {
    return live(magazine(this)) && !this.stolen
  }
  get lock() {
    return this.enemies.find((e) => live(e) && e.id === this.focus)
  }
  get danger() {
    return this.parts.filter((e) => live(e) && e.mark).sort((a, b) => a.wait - b.wait)[0]
  }
  has(k) {
    return this.parts.some((e) => e.section === k && live(e))
  }
  get pace() {
    return (this.has('drive') ? 1 : 0.63) * (this.confusion > 0 ? 0.36 : 1) * (this.phase === 3 ? 1.32 : 1)
  }
  newShield() {
    const n = this.parts.filter((e) => e.section === 'shield' && live(e)).length
    this.shieldMax = this.barrier = n * Math.round(this.max * 0.083)
  }
  setTactic(i) {
    if (this.result || !Number.isInteger(i) || !tactics[i]) return false
    this.s.hunt.tactic = i
    this.focus = -1
    return true
  }
  target(id) {
    if (this.result || !this.enemies.some((e) => e.id === id && live(e))) return false
    this.focus = this.focus === id ? -1 : id
    return true
  }
  selectRepair(i) {
    if (this.result || !Number.isInteger(i) || !this.hull[i]) return false
    this.repairTarget = i === this.repairTarget ? -1 : i
    return true
  }
  worst() {
    return this.hull
      .filter((p) => p.hp < p.max - 0.01 || p.freeze > 0)
      .sort(
        (a, b) =>
          (a.index === 0 && pct(a) < 0.46 ? -1 : pct(a)) - (b.index === 0 && pct(b) < 0.46 ? -1 : pct(b)),
      )[0]
  }
  use(kind) {
    if (kind === 'awaken') return awaken(this)
    if (this.result || this.cool[kind] !== 0 || !this.hull[0].hp) return false
    if (kind === 'repair') {
      const car = this.hull[this.repairTarget] || this.worst()
      if (!car || (car.hp >= car.max && !car.freeze)) return false
      car.hp = Math.min(car.max, car.hp + car.max * 0.75)
      car.freeze = 0
      if (car.disabled) {
        this.disabled.delete(car.id)
        car.disabled = false
        this.refit()
      }
      this.repairTarget = -1
      this.cool.repair = 12
      linkHeal(this, true)
      this.notify('mend', car)
      return true
    }
    if (kind === 'brace') {
      this.brace = 3.4
      this.cool.brace = 15
      this.notify('brace', {})
      return true
    }
    if (kind !== 'pulse' || this.mainRound) return false
    const target = this.danger || (this.lock?.section !== 'cargo' && this.lock) || this.powerCars.find(live)
    if (!target) return false
    this.cool.pulse = this.kit.pulseCd
    mainSalvo(
      this,
      // Raise both sides of the cap so late trains benefit too. Each hull
      // is hit once. Cargo never contributes to the denominator.
      Math.min(
        this.max * cannonScale.adventure * Math.min(0.022, 0.11 / this.powerCars.length),
        this.kit.pulse * 0.47,
      ),
      target,
    )
    for (const car of this.hull) car.freeze = 0
    for (const e of this.enemies) {
      if (!live(e) || e.section === 'cargo') continue
      if (e.mark) this.interrupt(e)
    }
    this.notify('pulse', { target })
    return true
  }
  interrupt(e) {
    if (!e.mark) return
    e.mark = false
    e.wait = e.section === 'railgun' ? 11 : 7
    this.interrupts++
    parry(this)
    this.notify('interrupt', e)
  }
  refit() {
    this.kit = stats(this.s, this.disabled)
    for (const c of this.hull) if (!this.kit.cover.includes(c.id)) c.shield = 0
  }
  targetFor(t) {
    if (this.lock) return this.lock
    if ((t?.aux && t.car === 'carrier' && this.kit.links.scan) || this.drive?.relic === 'hunt') {
      const mark =
        this.danger ||
        this.enemies.find((e) => live(e) && e.section !== 'cargo' && (e.kind === 'queen' || e.exposed > 0))
      if (mark) return mark
    }
    const order = priority[this.s.hunt.tactic]
    const danger = this.danger
    let best = null,
      low = Infinity
    for (const e of this.enemies) {
      if (!live(e) || e.section === 'cargo') continue
      const extra = e.index === undefined
      let score = extra ? (e.section === 'drone' && t?.aim === 'air' ? -8 : 3.2) : order.indexOf(e.section)
      if (this.barrier > 0 && e.section === 'shield') score = -7
      if (this.index === 0 && e.section === 'drive' && this.cargo) score = -6
      if (danger === e) score -= 6
      if (this.s.hunt.tactic === 1 && this.cargo && Math.abs(e.x - magazine(this).x) < 5.1) score += 2
      if (e.plate && e.streak > 0) score -= 1.4
      if (t?.aim === 'weak') score -= 2 * (1 - pct(e))
      if (t?.aim === 'strong' && !extra) score -= 0.45
      score += pct(e) * 0.34 + (e.incoming >= e.hp + e.plate ? 40 : 0)
      if (score < low) {
        low = score
        best = e
      }
    }
    return best
  }
  shoot(dt) {
    const target = this.targetFor()
    this.autoTarget = target?.id ?? -1
    if (!target) return
    for (const t of this.kit.turrets) {
      const c = this.cannons.get(t.key)
      const car = this.hull.find((v) => v.id === t.car)
      c.reload -= dt * rapidRate(this) * extraRate(this) * (car.freeze > 0 ? 0.23 : 1)
      if (c.reload > 0) continue
      const e = this.targetFor(t)
      if (!e) break
      const z = e.z,
        marked = e.mark
      c.reload = Math.max(-dt, c.reload) + t.cd * fireVolley(this, t, e, c)
      if (e.index !== undefined) {
        e.z = z
        if (marked && !e.mark) {
          e.mark = true
          this.interrupt(e)
        }
      }
    }
  }
  hurt(e, amount, gun, t) {
    if (!live(e) || this.result) return 0
    const extra = e.index === undefined
    const environmental = gun === 'chain' || gun === 'pulse'
    if (!environmental) {
      // Soft cap the opening overkill of a very late-game squad against a
      // lower contract. Never scale the opponent to the player's DPS.
      amount /=
        Math.max(
          1,
          (this.homePower * (e.slow > 0 ? this.kit.shatter : 1)) / (this.max * this.rival.armorRate),
        ) ** 0.93
      if (e.kind === 'queen') amount *= this.kit.elite
      if (e.kind === 'brute') amount *= this.kit.heavy
      if (e.kind === 'fly') amount *= this.kit.air
      if (e.section === 'bug') amount *= 1 + this.kit.values.biolab
      if (e.exposed > 0) amount *= 1.18
      if (e.slow > 0) amount *= this.kit.shatter
      if (this.focus === e.id) amount *= 1.18
      if (e.section === 'cargo' && this.focus !== e.id) amount *= 0.48
    }
    let credit = 0
    if (!extra && !['shield', 'cargo'].includes(e.section) && this.barrier > 0 && gun !== 'chain') {
      const block = Math.min(this.barrier, amount * (gun === 'plasma' ? 0.36 : 1))
      this.barrier -= block
      amount -= block
      credit += block
      if (!this.barrier) this.notify('breach', e)
    }
    if (e.plate > 0 && gun !== 'chain' && amount > 0) {
      const penetrate = ['plasma', 'rail', 'gauss'].includes(gun) || t?.route === 2
      const strength = penetrate ? 2.45 : 1 + Math.min(e.streak * 0.13, 1.3)
      const used = Math.min(e.plate / strength, amount)
      e.plate = Math.max(0, e.plate - used * strength)
      amount -= used
      credit += used * strength
      if (this.last === e.id) e.streak++
      else {
        e.streak = 1
        this.last = e.id
      }
      if (e.plate < 0.001) {
        e.plate = 0
        this.notify('breach', e)
      }
    }
    // One burst must not skip the Ark's intermediate shield phases.
    // Preserve the surviving hull at each phase boundary until transition().
    if (this.rival.id === 'ark' && !extra && e.section !== 'cargo' && this.phase < 3 && this.drive.cast) {
      const threshold = this.max * (this.phase === 1 ? 0.7 : 0.33)
      amount = Math.min(amount, Math.max(0, this.enemyHp - Math.floor(threshold)))
    }
    credit += Math.min(e.hp, amount)
    e.hp = Math.max(0, e.hp - amount)
    e.flash = 0.135
    this.dealt += credit
    damaged(this, e, credit)
    if (t) this.damage.set(t.key, (this.damage.get(t.key) || 0) + credit)
    if (!e.hp) this.destroy(e)
    return credit
  }
  destroy(e) {
    if (e.id === this.focus) this.focus = -1
    if (e.mark) this.interrupt(e)
    this.notify('wreck', e)
    if (e.section === 'command') this.confusion = 6
    if (e.section === 'shield') {
      this.barrier = this.has('shield') ? Math.max(0, this.barrier - this.shieldMax / 2) : 0
    }
    if (e.section === 'ammo') {
      // The explosive shock wave spares the unarmed cargo container.
      for (const p of this.powerCars)
        if (live(p)) {
          this.hurt(p, p.max * (Math.abs(p.index - e.index) <= 1 ? 0.46 : 0.16), 'chain')
        }
    }
  }
  wound(c, raw, source) {
    if (!c || !c.hp) return
    let damage = raw * (this.brace > 0 ? 0.22 : 1) * (this.has('command') ? 1 : 0.7)
    const field = Math.min(c.shield, damage)
    this.aid.aegis += field
    c.shield -= field
    damage -= field
    const block = Math.min(this.shield, damage)
    this.shield -= block
    damage = Math.min(damage - block, c.hp)
    c.hp = Math.max(0, c.hp - damage)
    this.taken += damage
    c.hitAt = this.time
    c.flash = 0.23
    phoenix(this, c)
    if (this.enemies.includes(source)) mirror(this, source, raw)
    this.notify('impact', { car: c, source, damage })
    if (!c.hp) {
      this.lost++
      c.disabled = true
      c.freeze = 0
      this.disabled.add(c.id)
      this.refit()
      this.notify('disabled', c)
    }
  }
  receiveFire(dt) {
    for (let i = this.hostileRounds.length - 1; i >= 0; i--) {
      const r = this.hostileRounds[i]
      r.delay -= dt
      if (r.delay > 0) continue
      this.hostileRounds.splice(i, 1)
      if (!this.hull[0].hp) continue
      if (r.cold)
        for (const c of this.hull) if (c.hp && Math.abs(c.index - r.target.index) <= 1) c.freeze = 4.8
      this.wound(r.target, r.amount, r.source)
    }
  }
  incoming(e) {
    if (!this.hull[0].hp) return
    const choices = this.hull.filter(live)
    const aim = choices[(this.volley++ + this.index) % choices.length]
    const fired = e.section
    const base = this.rating.shell * (this.has('ammo') ? 1 : 0.79)
    e.mark = false
    switch (fired) {
      case 'drive':
        if (this.index === 0 && this.cargo) {
          this.stolen = true
          this.notify('stolen', e)
        }
        e.wait = 15
        break
      case 'battery':
      case 'command':
        this.notify('shell', { from: e, to: aim })
        this.hostileRounds.push({
          source: e,
          target: aim,
          delay: flight.cannon,
          amount: base * (fired === 'command' ? 0.61 : 1),
        })
        e.wait = this.rival.interval * (fired === 'command' ? 1.48 : 1)
        break
      case 'railgun':
        this.notify('beam', { from: e, to: aim })
        for (const c of choices)
          if (Math.abs(c.index - aim.index) <= 1) this.wound(c, base * (c === aim ? 1.8 : 0.72), e)
        e.wait = 11.4
        break
      case 'frost':
        this.notify('cold', { from: e, to: aim })
        this.hostileRounds.push({
          source: e,
          target: aim,
          delay: flight.frost,
          amount: 0.44 * base,
          cold: true,
        })
        e.wait = 9.8
        break
      case 'hangar':
        this.spawn(e)
        e.wait = 5.5
        break
      case 'repair': {
        const p = this.powerCars.filter(live).sort((a, b) => pct(a) - pct(b))[0]
        if (p && p.hp < p.max) {
          p.hp = Math.min(p.max, p.hp + p.max * 0.14)
          this.notify('heal', { from: e, to: p })
        }
        e.wait = 4.3
      }
    }
  }
  spawn(e) {
    if (this.enemies.length >= this.parts.length + 8) return
    const id = ++this.serial
    const drone = id % 2 === 0,
      max = Math.ceil(this.max * (drone ? 0.016 : 0.021))
    const add = unit(id, drone ? 'drone' : 'bug', max, e.x, drone ? 3.5 : 1, e.z)
    add.wait = drone ? 2.85 : 3.5
    add.goal = this.hull[(id + this.index) % this.hull.length]
    this.enemies.push(add)
    this.notify('launch', add)
  }
  extraMove(e, dt) {
    if (!e.goal.hp) e.goal = this.hull[0]
    const u = Math.min(1, e.age / 2.5)
    e.x += (e.goal.x - e.x) * Math.min(1, dt * 1.6)
    e.z = -8.6 + u * 5.9
    e.y = e.kind === 'fly' ? 3.26 + Math.sin(e.age * 5) * 0.49 : 0.89
    e.wait -= dt * (e.slow > 0 ? 0.48 : 1)
    if (e.wait <= 0) {
      this.wound(e.goal, this.rating.shell * (e.kind === 'fly' ? 0.35 : 0.6), e)
      e.wait = 3
      if (e.kind !== 'fly' || e.age > 10) {
        e.hp = 0
        this.notify('wreck', e)
      }
    }
  }
  move(dt) {
    const pace = this.pace
    this.mileage += dt * pace
    const offset =
      Math.sin(this.mileage * 0.55) * 1.25 +
      (this.index === 0 && this.has('drive') ? Math.sin(this.time * 0.66) * 2.1 : 0)
    for (const e of this.enemies) {
      e.age += dt
      e.flash = Math.max(0, e.flash - dt)
      if (e.index !== undefined) e.x = e.home + offset
      if (!e.hp) continue
      e.exposed = Math.max(0, e.exposed - dt)
      e.slow = Math.max(0, e.slow - dt)
      if (e.burn) {
        this.hurt(e, e.flame * Math.min(e.burn, dt), 'ember')
        e.burn = Math.max(0, e.burn - dt)
      }
      for (const b of e.embers) {
        this.hurt(e, b.rate * Math.min(b.time, dt), 'ember')
        b.time -= dt
      }
      if (e.embers.length) e.embers = e.embers.filter((b) => b.time > 0)
      if (!e.hp) continue
      if (e.index === undefined) {
        this.extraMove(e, dt)
        continue
      }
      if (!e.wait || (e.section === 'drive' && (this.index !== 0 || !this.cargo))) {
        e.mark = false
        continue
      }
      const speed = pace * (e.slow > 0 ? 0.65 : 1)
      e.wait -= dt * speed
      const alert = { drive: 5, frost: 2.4, railgun: 3.8 }[e.section]
      if (alert && e.wait <= (alert + Math.min(1.8, this.kit.values.radar * 2)) * speed && !e.mark) {
        e.mark = true
        this.notify('warning', e)
      }
      if (e.wait <= 0) this.incoming(e)
    }
    if (this.enemies.length > this.parts.length)
      this.enemies = this.enemies.filter((e) => e.index !== undefined || live(e))
  }
  recover(dt) {
    let urgent = null
    for (const c of this.hull) {
      c.flash = Math.max(0, c.flash - dt)
      c.freeze = Math.max(0, c.freeze - dt)
      if (!c.hp) continue
      c.activeTime += dt
      if (this.kit.cover.includes(c.id) && this.time - c.hitAt >= 4)
        c.shield = Math.min(this.kit.values.aegis, c.shield + dt * 5)
      const repaired = Math.min(c.max - c.hp, (dt * this.kit.values.forge) / this.hull.length)
      this.aid.forge += repaired
      c.hp += repaired
      if (!urgent || pct(c) < pct(urgent)) urgent = c
    }
    if (urgent) {
      const repaired = Math.min(urgent.max - urgent.hp, dt * this.kit.values.medic)
      this.aid.medic += repaired
      urgent.hp += repaired
    }
  }
  help() {
    const danger = this.danger,
      weak = this.worst()
    if (weak && pct(weak) < 0.46) {
      const selected = this.hull[this.repairTarget]
      if (selected && selected.hp >= selected.max && !selected.freeze) this.repairTarget = -1
      if (this.repairTarget < 0 || selected === weak || pct(selected) < 0.46) this.use('repair')
    }
    if (danger && danger.wait < 2.1) {
      if (!this.use('pulse') && danger.section === 'railgun') this.use('brace')
    } else if (!danger && !this.has('railgun') && this.time > 4 && this.time % 13 < 0.1) this.use('pulse')
    if (
      !danger &&
      !this.has('railgun') &&
      this.parts.some((p) => live(p) && p.section === 'battery' && p.wait < 0.5)
    )
      this.use('brace')
  }
  transition() {
    if (this.rival.id !== 'ark') return
    const fraction = this.enemyHp / this.max
    if (this.phase >= 3 || fraction > (this.phase === 1 ? 0.7 : 0.33)) return
    this.phase++
    this.newShield()
    const rail = this.parts.find((p) => p.section === 'railgun' && live(p))
    if (rail) rail.wait = Math.min(rail.wait, 4)
    if (this.phase === 2)
      for (const e of this.parts.filter((e) => e.section === 'hangar' && live(e))) this.spawn(e)
    this.notify('phase', { phase: this.phase })
  }
  tick(dt) {
    if (this.result || !(dt > 0) || !Number.isFinite(dt)) return
    this.time += dt
    this.confusion = Math.max(0, this.confusion - dt)
    this.brace = Math.max(0, this.brace - dt)
    for (const key of Object.keys(this.cool)) this.cool[key] = Math.max(0, this.cool[key] - dt)
    this.recover(dt)
    stepDrive(this, dt)
    advanceMain(this, dt)
    landShots(this, dt)
    if (this.enemyHp <= 0) return this.finish(true)
    this.receiveFire(dt)
    if (!this.hull[0].hp) return this.finish(false)
    autoSupport(this)
    if (this.assist) this.help()
    if (this.enemyHp <= 0) return this.finish(true)
    this.transition()
    this.shoot(dt)
    if (!this.drive.freeze) this.move(dt)
    if (!this.hull[0].hp) this.finish(false)
    else if (this.enemyHp <= 0) this.finish(true)
    else if (this.time >= this.limit) this.finish(false)
  }
  finish(win) {
    if (this.result) return
    const loot = win ? rewards(this) : null
    this.result = {
      win,
      loot,
      reason: win ? '全歼战斗车厢' : this.hull[0].hp ? '离开并轨区' : '车头失去动力',
      time: Math.round(this.time * 10) / 10,
      dealt: Math.round(this.dealt),
      taken: Math.round(this.taken),
      lost: this.lost,
      interrupts: this.interrupts,
    }
    this.notify('finish', this.result)
  }
  snapshot() {
    return {
      index: this.index,
      level: this.level,
      phase: this.phase,
      time: this.time,
      name: this.rival.name,
      hp: this.hp,
      max: this.maxHp,
      enemyHp: this.enemyHp,
      enemyMax: this.max,
      shield: this.barrier,
      focus: this.focus,
      autoTarget: this.autoTarget,
      assist: this.assist,
      tactic: this.s.hunt.tactic,
      repairTarget: this.repairTarget,
      danger: this.danger?.section || '',
      cool: { ...this.cool },
      cargo: this.cargo,
      result: this.result,
      hull: this.hull.map(({ id, hp, max, disabled, freeze, shield }) => ({
        id,
        name: chassis[id].name,
        hp,
        max,
        disabled,
        freeze,
        shield,
      })),
      parts: this.enemies.map(({ id, hp, max, section, plate, mark }) => ({
        id,
        name: targetTypes[section][0],
        section,
        hp,
        max,
        plate,
        mark,
      })),
      shots: Object.fromEntries(this.damage),
    }
  }
}
