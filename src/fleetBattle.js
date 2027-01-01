import { spaceCrowd } from './tide/spacing.js'
import { swarms } from './tide/catalog.js'
import {
  startTide,
  stepTide,
  moveSwarm,
  tideKill,
  tideHit,
  heldForTide,
  horn,
  clearAcid,
} from './tide/raid.js'
import { breakerCounter, hitBreaker, interruptBreaker } from './tide/breakerBattle.js'
import { outcome, settleTide } from './tide/rewards.js'
import { startFreighter, stepFreighter } from './freightRun.js'
import { departureAid, aidFor } from './railWorks.js'
import { chargeFactor, voyageFor, longHaul, voyageTick, recoverMail } from './voyage.js'
import { fireLine } from './cataclysm/catalog.js'
import { linkedShot, linkHeal } from './cataclysm/links.js'
import {
  startDrive,
  stepDrive,
  turboShot,
  extraRate,
  damaged,
  phoenix,
  mirror,
  parry,
  awaken,
} from './cataclysm/overdrive.js'
import {
  deployGiant,
  hitGiant,
  stepGiant,
  stormStep,
  siegeOutcome,
  interruptGiant,
  sidestep,
} from './cataclysm/siege.js'
import { startNext } from './line.js'
import { prepareRide, watchTracks, onApproach, lineDamage, settleJourney } from './lineBattle.js'
import { mainSalvo, advanceMain } from './mainCannon.js'
import { autoSupport, rapidRate } from './crewSupport.js'
import { retreat } from './fleetOrders.js'
import { experience } from './fleetProgress.js'
import { stats, clearStage, plus, travel } from './fleetState.js'
import { dutyExperience } from './companions.js'
import { stations, completed, currentLeg, cancelItinerary } from './railNetwork.js'
import {
  readSignal,
  respond,
  weatherAt,
  frontierPower,
  frontierSpeed,
  frontierDamage,
  frontierRegen,
  settleLeg,
} from './roadEvents.js'
import { activate } from './fleetTalents.js'
import { launch, landShots, isHeavy, armorFactor } from './ballistics.js'
import {
  zone,
  isBoss,
  hazards,
  localEnemy,
  weatherHigh,
  weatherPower,
  barrier,
  airborne,
  armored,
} from './fleetRoutes.js'
export { sectors, zone, isBoss } from './fleetRoutes.js'
export const carX = (n, i) => ((n - 1) / 2 - i) * 4.65 + (i ? -0.16 : 0.46)
export const monsters = {
  ...swarms,
  ...hazards,
  bug: { name: '沙虫', life: 58, damage: 14, speed: 2.9, reach: 2.05, attack: 1.75, size: 0.78 },
  fly: { name: '飞翼', life: 45, damage: 12, speed: 3.85, reach: 4.7, attack: 2.15, size: 0.73 },
  brute: { name: '重甲虫', life: 138, damage: 27, speed: 2.12, reach: 2.45, attack: 2.35, size: 1.1 },
  queen: { name: '母巢', life: 680, damage: 94, speed: 1.73, reach: 4.5, attack: 4.7, size: 1.68 },
}
export const operations = { pulse: '车头主炮', repair: '紧急抢修' }
export function difficulty(n) {
  const d = n - 1
  // Leave the three training stops intact. The extra slope is capped so
  // repeated circuits still follow the original quadratic progression.
  const grade = 1 + Math.min(2.1, 0.04 * Math.max(0, d - 2))
  return (1 + 0.195 * d + 0.016 * d * d) * grade
}
// The first chapter ends at a titan even on a retry at a lower stop.
// Let the armour ease off on the way back to a safe patrol.
function leaderArmor(stage, special, leader) {
  if (special === 'titan') return 1 + Math.min(2, Math.max(0, stage - 3))
  return leader && stage >= 5 ? 1.1 : 1
}
// Waves are reproducible after a reload and identical in tests and 3D combat.
export function wave(n, region = zone(n), leg = null) {
  const table = [],
    boss = isBoss(n)
  for (let row = 0; row < 5; row++) {
    const air = region === 'lake' || region === 'wind'
    const heavy = region === 'marsh'
    const size = 3 + Number((row + n) % 3 === 0) + Number(region === 'hive' || region === 'forge')
    for (let i = 0; i < size; i++) {
      const t = (row * 3 + n * 5 + i * 7) % 11
      let kind = t < (air ? 6 : 2) ? 'fly' : t >= (heavy ? 7 : 10) ? 'brute' : 'bug'
      kind = boss && row === 1 && !i ? 'queen' : localEnemy(region, kind, row, i)
      table.push({
        at: row * 4.2 + i * 0.34,
        kind,
        side: kind === 'queen' ? -1 : (n + row + i) % 3 === 0 ? 1 : -1,
      })
    }
    // Light escorts flank the core wave. Arrival, direction and spacing
    // are deterministic so replays, forecasts and unattended runs agree.
    const extra = 3 + Math.min(4, Math.floor(n / 4)) + (row === 4 ? 2 : 0)
    for (let i = 0; i < extra; i++)
      table.push({
        at: row * 4.2 + 0.055 * Math.floor(i / 2) + (i < 3 ? 0 : 1.45),
        kind: air && i % 3 === 1 ? 'fly' : 'bug',
        side: (i + n + row) % 2 ? 1 : -1,
        escort: true,
      })
  }
  return longHaul(table, n, leg).sort((a, b) => a.at - b.at)
}
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
function weight(e, mode) {
  const danger = Math.max(0, Math.abs(e.z) - (monsters[e.kind]?.reach ?? 5))
  if (mode === 'weak') return e.hp
  if (mode === 'strong') return -e.max + danger * 0.01
  if (mode === 'air' && airborne(e)) return danger - 100
  return danger
}
export function lock(enemies, mode, focus = -1, delay = 0) {
  let pick = null,
    score = Infinity
  for (const e of enemies)
    if (e.hp > 0) {
      if (e.id === focus) return e
      if (e.age < delay) continue
      // Avoid pointing an entire formation at a nearly dead bug when
      // another turret already has lethal damage on its way.
      const value = weight(e, mode) + (e.incoming >= e.hp ? 1e18 : 0)
      if (value < score) {
        score = value
        pick = e
      }
    }
  return pick
}
// Both journeys use the same weapon handling, including multi-target shots,
// reload effects and individual crew talent cooldowns. Each supplies its own
// enemy damage, objectives and rewards.
export function fireVolley(battle, t, target, c) {
  const type = t.gun,
    special = t.mod === 1,
    bonus = t.bonus || 0,
    cluster = []
  const mods = activate(battle, t, target)
  const hit = (e, mult) => {
    const precise = t.mod === 2 && (battle.focus === e.id || e.kind === 'queen' || e.kind === 'titan')
    const base = t.hit * mult * (mods?.factor || 1)
    const power =
      base *
      (battle.drive?.relic === 'hunt' && (e.kind === 'queen' || e.exposed > 0) ? 1.24 : 1) *
      armorFactor(t, e) *
      (precise ? 1.35 : 1)
    cluster.push({ e, amount: 0, power, base })
  }
  c.streak = target.id === c.last ? Math.min(5, c.streak + 1) : 0
  c.last = target.id
  // Cargo can take splash damage, but it is never a secondary direct target.
  const secondary = battle.hull ? battle.enemies.filter((e) => e.section !== 'cargo') : fireLine(battle)
  if (type === 'swarm' || type === 'saw') {
    const sky = type === 'swarm'
    const spread = sky ? 18 : 6.5 + bonus
    const list = secondary
      .filter((e) => e !== target && e.hp > 0 && dist(e, target) <= spread)
      .sort(
        (a, b) => (sky ? Number(airborne(b)) - Number(airborne(a)) : 0) || dist(a, target) - dist(b, target),
      )
      .slice(0, special ? 3 : 2)
    const power = (e) => (sky && airborne(e) ? 1.65 + 0.1 * bonus : 1)
    hit(target, power(target) * (list.length ? 1 : special ? 1.84 : 1.5))
    list.forEach((e, i) => hit(e, power(e) * (0.78 - i * 0.14)))
  } else if (type === 'gauss') hit(target, isHeavy(target) ? 1.6 + 0.1 * bonus : 1)
  else if (type === 'plasma') hit(target, isHeavy(target) ? (special ? 1.71 : 1.36) + 0.08 * bonus : 1)
  else if (type === 'arc') {
    let last = target
    for (let n = 0; n < (special ? 6 : 4) && last; n++) {
      hit(last, 1 - 0.13 * n)
      let best = 6 + 0.6 * bonus,
        next
      for (const e of secondary)
        if (e.hp > 0 && !cluster.some((v) => v.e === e) && dist(e, last) < best) {
          best = dist(e, last)
          next = e
        }
      last = next
    }
  } else if (type === 'flak') {
    hit(target, airborne(target) ? 2 + 0.15 * bonus : 0.74)
    const next = lock(
      secondary.filter((e) => e !== target),
      'air',
    )
    if (next) hit(next, airborne(next) ? 1.3 : 0.32)
    if (special) {
      const third = lock(
        secondary.filter((e) => e !== target && e !== next && airborne(e)),
        'air',
      )
      if (third) hit(third, 1.3)
    }
  } else if (type === 'laser')
    hit(target, 1 + Math.min(1.5 + 0.15 * bonus, c.streak * ((special ? 0.6 : 0.3) + 0.03 * bonus)))
  else if (type === 'rail') hit(target, isHeavy(target) ? 1.7 + 0.1 * bonus : 1)
  else hit(target, 1)
  if (type === 'burst' && special) {
    const next = lock(
      secondary.filter((e) => e !== target),
      'close',
    )
    if (next) hit(next, 0.45)
  }
  if (mods?.echo) {
    const next = lock(
      secondary.filter((e) => e !== target),
      'close',
    )
    if (next) hit(next, 0.8 * mods.echo)
    else if (target.hp > 0) hit(target, 0.4 * mods.echo)
  }
  battle.lastShot = t
  launch(battle, t, cluster)
  battle.notify('fire', { t, cluster, talents: mods?.ids })
  if (linkedShot(battle, t, target)) {
    const extra = [{ e: target, amount: 0, base: t.hit, power: t.hit * armorFactor(t, target) }]
    launch(battle, t, extra)
    battle.notify('fire', { t, cluster: extra })
  }
  turboShot(battle, t, target)
  return mods?.reload || 1
}

export class Expedition {
  constructor(s, notify = () => {}) {
    this.s = s
    this.notify = notify
    this.index = 0
    this.start()
  }
  start() {
    this.stage = this.s.stage
    this.leg = currentLeg(this.s)
    this.departWins = this.s.wins
    this.region = this.leg?.region || zone(this.stage)
    this.answered = false
    this.waiting = false
    this.charged = false
    this.dealt = this.taken = 0
    this.incoming = { air: 0, heavy: 0, boss: 0, hits: 0 }
    this.voyage = voyageFor(this.leg)
    this.freighter = startFreighter(this.leg)
    // Lock a departure benefit for this journey. Refitting or visiting the
    // district office mid-battle may not grant another shield or another buff.
    this.aid = departureAid(this.s, this.leg)
    this.wave = wave(this.stage, this.region, this.leg)
    this.stamps = Array.from({ length: 5 }, (_, i) => !!this.leg && completed(this.s.network.lines, i))
    this.time = 0
    this.cursor = 0
    this.defeated = 0
    this.enemies = []
    this.inFlight = []
    this.mainRound = null
    this.focus = -1
    this.cool = { pulse: 0, repair: 0 }
    this.cannons = new Map()
    this.nextTalent = new Map()
    this.usedSupport = null
    this.hasteUntil = 0
    this.lastTalent = null
    this.shield = 0
    this.kit = null
    this.refit()
    if (this.leg && stations[this.leg.to].profile === 0) this.shield = this.kit.hp * 0.12
    if (this.stamps[0]) this.shield += this.kit.hp * 0.05
    this.shield += this.kit.hp * aidFor(this, 0)
    this.breakTime = 0
    this.result = null
    this.lastShot = null
    this.limit = Math.ceil(this.voyage.arrival) + (isBoss(this.stage) ? 24 : 17)
    this.siege = null
    this.ambush = null
    this.dashAt = -100
    startDrive(this)
    this.ride = prepareRide(this)
    this.tide = startTide(this, difficulty(this.stage))
    this.advanceWave()
  }
  refit() {
    const initial = this.kit ? this.hp / this.kit.hp : 1
    const was = this.kit
    this.kit = stats(this.s)
    // Refitting during a wave cannot refill a depleted shield.
    this.field = was ? Math.min(this.field, this.kit.armorField) : this.kit.armorField
    this.hp = initial * this.kit.hp
    this.shield = Math.min(this.shield, (0.18 + aidFor(this, 0)) * this.kit.hp)
    // Keep the reload on the hardpoint, even through a quick formation
    // change or a detach/reattach. Switching must not generate a free shot.
    for (const t of this.kit.turrets) {
      const was = this.cannons.get(t.key)
      if (was?.gun !== t.gun)
        this.cannons.set(t.key, { gun: t.gun, reload: was?.reload || 0, streak: 0, last: -1 })
    }
  }
  jump(n, auto) {
    if (this.s.network.plan || !travel(this.s, n, auto)) return false
    this.start()
    return true
  }
  advanceWave() {
    while (this.cursor < this.wave.length && this.time >= this.wave[this.cursor].at) {
      const lane = this.cursor++,
        { kind, side, wing, warden, special, giant, escort, courier } = this.wave[lane],
        m = monsters[kind],
        anvil = kind === 'queen'
      const hp = Math.round(
        (warden ? 790 : wing ? 78 : special === 'hive' ? 315 : special === 'titan' ? 555 : m.life) *
          difficulty(this.stage) *
          (escort ? 0.34 : anvil || warden || wing ? 1 : 0.82) *
          leaderArmor(this.stage, special, anvil) *
          (this.leg?.risk ? 1.28 : 1) *
          (this.ride && anvil && this.s.line.beacon ? 1.25 : 1),
      )
      const pos = (this.stage + lane * 5 + Math.floor(lane / 4)) % this.s.cars.length
      const goal = wing ? wing * 4 : anvil ? 0 : carX(this.s.cars.length, pos) + Math.sin(lane * 13.7) * 1.6
      this.enemies.push({
        id: ++this.index,
        escort: !!escort,
        courier: !!courier,
        kind,
        side,
        region: special ? 'rust' : this.region,
        ...(special ? { special } : {}),
        ...(warden ? { warden: true, phase: 1 } : wing ? { wing } : {}),
        rage: 0,
        x: warden ? 0 : wing ? goal * 1.35 : goal * 0.7 + Math.cos(lane * 3.47) * 2.72,
        goal,
        z: side * ((side > 0 ? 6.35 : 7.25) + (lane % 4) * 0.65),
        y:
          special === 'titan'
            ? 3.04
            : warden
              ? 2.45
              : airborne({ kind, region: this.region })
                ? 3
                : anvil
                  ? 1.66
                  : 0.73 * m.size,
        hp,
        max: hp,
        age: 0,
        wait: anvil ? 2 : kind === 'swift' ? 0.31 : 0.53,
        slow: 0,
        flash: 0,
        burn: 0,
        flame: 0,
        mark: false,
        embers: [],
        exposed: 0,
      })
      if (giant !== undefined) deployGiant(this, this.enemies.at(-1), giant, difficulty(this.stage))
    }
  }
  target(id) {
    if (this.result || this.waiting) return false
    this.focus = this.focus === id || !this.enemies.some((e) => e.id === id) ? -1 : id
    return this.focus === id
  }
  hurt(e, value, kind) {
    if (e.hp <= 0) return 0
    const k = this.kit
    value *=
      (1 + k.values.biolab) *
      lineDamage(this) *
      chargeFactor(this) *
      (1 + aidFor(this, 1)) *
      (kind === 'pulse' ? 1 + aidFor(this, 3) : 1) *
      (this.stamps[3] && kind === 'pulse' ? 1.08 : 1)
    value *= this.leg ? frontierPower(this, e, kind, armored(e)) : weatherPower(this.region, kind, this.time)
    if (e.kind === 'queen') {
      value *= k.elite
      if (e.warden || !(e.region === 'marsh' && kind === 'rail')) value *= 1 - barrier(this, e)
    }
    if (armored(e)) value *= k.heavy * (['rail', 'gauss', 'plasma'].includes(kind) ? 1 : 0.81)
    if (airborne(e)) value *= k.air
    if (e.slow > 0) value *= k.shatter
    if (e.exposed > 0) value *= 1.18
    if (e.id === this.focus) value *= 1.22
    if (e.tide) value = tideHit(this, e, value, kind)
    if (e.breaker) value = hitBreaker(this, value, kind)
    if (e.bellHeart) value = this.coreDamage(value)
    if (e.giant !== undefined) value = hitGiant(this, value, kind)
    if (value <= 0) return 0
    const actual = Math.min(e.hp, value)
    this.dealt += actual
    e.hp -= value
    damaged(this, e, actual)
    e.flash = 0.095
    if (e.warden && e.phase === 1 && e.hp > 0 && e.hp <= e.max * 0.5) {
      e.phase = 2
      e.rage = 1
      e.wait = Math.min(e.wait, 2)
      this.notify('eclipse', e)
    }
    if (e.hp <= 0) {
      recoverMail(this, e)
      if (this.tide) tideKill(this, e)
      this.defeated++
      this.s.kills = plus(this.s.kills, 1)
      if (this.focus === e.id) this.focus = -1
      this.notify('kill', e)
    }
    return value
  }
  fire(t, target, c) {
    return fireVolley(this, t, target, c)
  }
  choose(id) {
    return respond(this, id)
  }
  use(key) {
    if (key === 'horn') return horn(this)
    if (key === 'awaken') return awaken(this)
    if (key === 'drift') return sidestep(this)
    if (this.waiting || !Object.hasOwn(operations, key) || this.result || this.cool[key] > 0) return false
    let target
    if (key === 'pulse') {
      if (
        this.mainRound ||
        this.tide?.boss?.age < 2.5 ||
        (this.siege?.intro > 0 && this.focus === this.siege.e.id)
      )
        return false
      target = this.enemies.find((e) => e.id === this.focus && e.hp > 0) || this.enemies.find((e) => e.hp > 0)
      if (!target) return false
      const interrupted = this.enemies.some((e) => e.hp > 0 && e.mark)
      mainSalvo(this, this.kit.pulse, target)
      if (interrupted) interruptGiant(this)
      if (this.tide?.boss) interruptBreaker(this)
      for (const e of this.enemies) {
        if (e.giant !== undefined || e.breaker) continue
        if (e.kind === 'queen' && !e.warden && e.region === 'city') e.exposed = 3
        if (e.special === 'titan' && e.mark) {
          e.exposed = 3.5
          e.wait = 5.8
          this.notify('rupture', e)
        }
        e.wait = Math.max(e.wait, e.kind === 'queen' ? 3 : 1.2)
        e.mark = false
      }
      this.cool.pulse =
        this.kit.pulseCd *
        (this.leg && stations[this.leg.to].profile === 3 ? 0.8 : 1) *
        (this.stamps[2] ? 0.95 : 1) *
        (1 - aidFor(this, 2)) *
        (this.ride && this.s.line.forks[1] === 1 ? 0.7 : 1)
      if (interrupted) parry(this)
    } else {
      if (this.hp >= this.kit.hp && !this.tide?.acid && !this.tide?.blocked && !this.eclipse?.heat)
        return false
      clearAcid(this)
      this.hp = Math.min(this.kit.hp, this.hp + this.kit.hp * 0.36)
      linkHeal(this, true)
      this.cool.repair = weatherAt(this.leg, this.time) === 'mist' ? 12 : 16
    }
    this.notify(key, target ? { target } : {})
    return true
  }
  move(e, dt) {
    e.age += dt
    e.flash = Math.max(0, e.flash - dt)
    e.slow = Math.max(0, e.slow - dt)
    e.exposed = Math.max(0, e.exposed - dt)
    const kind = e.kind,
      m = monsters[kind]
    if (e.embers.length) {
      for (const burn of e.embers) {
        this.hurt(e, Math.min(dt, burn.time) * burn.rate, 'ember', undefined, burn)
        burn.time -= dt
      }
      let kept = 0
      for (const burn of e.embers) if (burn.time > 0) e.embers[kept++] = burn
      e.embers.length = kept
      if (e.hp <= 0) return
    }
    if (e.burn > 0) {
      this.hurt(e, Math.min(dt, e.burn) * e.flame, 'ember', undefined, e.flameSource)
      e.burn = Math.max(0, e.burn - dt)
      if (e.hp <= 0) return
    }
    if (e.tide) return moveSwarm(this, e, dt)
    if (e.breaker || e.eclipse || e.bellHeart) return
    if (e.giant !== undefined) return stepGiant(this, e, dt)
    if (this.drive.freeze > 0) return
    const air = airborne(e),
      high = !this.leg && weatherHigh(this.time),
      sky = weatherAt(this.leg, this.time)
    if (air) e.y = 2.85 + 0.24 * Math.sin(e.age * 5)
    if (kind === 'moss' && high && !e.burn && !e.embers.length)
      e.hp = Math.min(e.max, e.hp + e.max * 0.04 * dt)
    e.x += (e.goal - e.x) * Math.min(1, dt * 1.14)
    const step = e.slow ? (kind === 'queen' ? 0.78 : 0.52) : 1
    const range = Math.abs(e.z)
    const reach = e.special === 'titan' ? 6.6 : m.reach
    if (range > reach) {
      const gust = sky === 'snow' ? 0.75 : air && this.region === 'lake' && high ? 1.35 : 1
      e.z = e.side * Math.max(reach, range - m.speed * dt * step * 0.73 * gust)
    } else {
      e.wait -=
        dt * (e.slow ? 0.8 : 1) * (sky === 'mist' ? 0.82 : air && this.region === 'wind' && high ? 1.5 : 1)
      e.mark = kind === 'queen' && e.wait < 1.6
      if (e.wait <= 0) {
        e.wait += e.warden
          ? e.phase === 2
            ? 3
            : 4.7
          : kind === 'queen' && e.region === 'wind'
            ? 3
            : m.attack
        e.mark = false
        const raw = this.force(e, m.damage)
        if (kind === 'queen' && !e.warden) {
          if (e.region === 'forge') e.rage = Math.min(3, e.rage + 1)
          if (e.region === 'lake') for (const t of this.kit.turrets) this.cannons.get(t.key).reload += 0.6
        }
        this.suffer(e, raw)
      }
    }
  }
  force(e, power) {
    return (
      power *
      (e.escort ? 0.33 : 1) *
      Math.sqrt(difficulty(this.stage)) *
      (1 + (e.rage || 0) * 0.3) *
      (this.leg ? frontierDamage(this) : 1) *
      (this.stamps[4] ? 0.96 : 1) *
      (1 - aidFor(this, 4)) *
      (this.ride && this.s.line.forks[1] === 2 ? 0.8 : 1)
    )
  }
  suffer(e, raw, source = 'hit') {
    const kind = e.kind,
      air = airborne(e)
    const blocked = Math.min(raw, this.shield),
      guarded = Math.min(this.field, raw - blocked),
      value = raw - blocked - guarded
    this.field -= guarded
    this.shield -= blocked
    const damage = Math.min(this.hp, value)
    this.taken += damage
    if (damage > 0) this.incoming.hits++
    if (kind === 'queen') this.incoming.boss += damage
    else if (air) this.incoming.air += damage
    else if (armored(e)) this.incoming.heavy += damage
    this.hp = Math.max(0, this.hp - value)
    phoenix(this)
    if (source === 'hit' && this.enemies.includes(e)) mirror(this, e, raw)
    this.notify('impact', { e, value, blocked, source })
  }
  finish(win) {
    if (this.result || this.waiting) return
    // A changed ticket invalidates this fight. Never let a low-level battle
    // pay the prize or advance the record of a newly selected high level.
    if (this.stage !== this.s.stage) return this.start()
    if (win) this.voyage.progress = 1
    const first = this.stage > this.s.best
    const before = experience(this.s)
    this.advancing = this.s.auto
    const reward = win ? clearStage(this.s, this.kit.prize) : {}
    const duty = win && !this.preview ? dutyExperience(this.s, Math.round(this.time * 10) / 10) : null
    const arrival =
      win && this.leg
        ? settleLeg(this.s, this.leg, this.stage, reward.coins, this.voyage.delivered, this.freighter)
        : null
    if (arrival && this.ride && !this.preview)
      settleJourney(this.s, arrival, reward, this.ride.pickup, siegeOutcome(this))
    if (!win && !this.tide) {
      if (this.leg) cancelItinerary(this.s)
      retreat(this.s, this.stage)
    }
    const tide = this.preview ? null : settleTide(this.s, outcome(this.tide), win, reward.coins)
    this.result = {
      ...(tide ? { tide } : {}),
      win,
      first,
      engineering: experience(this.s) - before,
      reward,
      ...(duty ? { duty } : {}),
      ...(arrival ? { arrival } : {}),
      stage: this.stage,
      timeout: this.time >= this.limit && this.hp > 0,
      dealt: Math.round(this.dealt),
      taken: Math.round(this.taken),
      seconds: Math.round(this.time * 10) / 10,
    }
    this.breakTime = tide ? 12 : arrival?.terminus ? 4.8 : arrival ? 3.5 : win ? 2.3 : 4.6
    this.notify('result', this.result)
  }
  tick(dt) {
    if (this.result) {
      this.breakTime -= this.result.tide ? dt / this.s.speed : dt
      if (this.breakTime <= 0) {
        if (this.ride && this.s.line.standby) return
        if (this.ride) startNext(this.s)
        this.start()
      }
      return
    }
    if (this.waiting || this.ride?.incoming?.engaged) return
    this.time += dt
    if (this.leg) {
      readSignal(this)
      if (this.waiting) return
      if (!this.charged && this.leg.sky === 'storm' && this.time >= 12) {
        this.charged = true
        this.cool.pulse = 0
        this.notify('charged', this.leg)
      }
    }
    voyageTick(this)
    stepFreighter(this)
    this.advanceWave()
    watchTracks(this, dt)
    stormStep(this, dt)
    stepTide(this, dt)
    if (this.hp <= 0) return this.finish(false)
    this.combatTick(dt)
    if (this.hp <= 0) this.finish(false)
    else if (!heldForTide(this) && this.cursor === this.wave.length && !this.enemies.length) {
      if (!onApproach(this)) this.finish(true)
    } else if (this.time >= this.limit && !onApproach(this)) this.finish(false)
  }
  // Campaign and endurance runs share the same guns, passengers, cooldowns,
  // projectiles and damage resolution. Scheduling and settlement stay separate.
  combatTick(dt) {
    stepDrive(this, dt)
    advanceMain(this, dt)
    landShots(this, dt)
    this.hp = Math.min(
      this.kit.hp,
      this.hp + (this.kit.regen + (this.leg ? frontierRegen(this) : 0)) * dt * (this.tide?.acid ? 0.4 : 1),
    )
    for (const key of Object.keys(this.cool)) this.cool[key] = Math.max(0, this.cool[key] - dt)
    autoSupport(this)
    if (this.ride && this.s.line.auto && !this.s.pilot.on) {
      if (this.hp <= this.kit.hp * 0.48) this.use('repair')
      const boss = this.enemies.find((e) => e.kind === 'queen')
      if (
        this.tide?.boss
          ? breakerCounter(this)
          : boss?.mark ||
            (!boss && this.time > 3 && this.enemies.length >= 3) ||
            (this.cursor === this.wave.length && this.enemies.some((e) => e.age > 1.1))
      )
        this.use('pulse')
    }
    const firing = fireLine(this)
    const rate =
      (this.tide?.blocked ? 1 - Math.min(0.36, this.tide.blocked * 0.09) : 1) *
      (this.tide?.jammed ? 0.84 : 1) *
      (this.stamps[1] ? 1.03 : 1) *
      (this.leg ? frontierSpeed(this) : 1) *
      (this.ride && this.s.line.forks[0] === 1 ? 1.12 : 1)
    for (const t of this.kit.turrets) {
      const cannon = this.cannons.get(t.key)
      cannon.reload = Math.max(-dt, cannon.reload - dt * rapidRate(this) * extraRate(this))
      if (cannon.reload > 0) continue
      // Let newcomers enter the frame before the crew acquires them. A manual
      // focus overrides the delay, even on a very high-level train.
      const smart =
        (this.drive.relic === 'hunt' || (t.aux && t.car === 'carrier' && this.kit.links.scan)) &&
        this.focus === -1
          ? firing.find((e) => e.hp > 0 && (e.kind === 'queen' || e.exposed > 0))?.id
          : undefined
      const target = lock(firing, t.aim, smart ?? this.focus, 0.55 - Math.min(0.5, this.kit.values.radar))
      if (!target) continue
      cannon.reload += (t.cd * this.fire(t, target, cannon)) / rate
    }
    for (const e of this.enemies) if (e.hp > 0 && this.hp > 0) this.move(e, dt)
    if (this.tide && !this.tide.boss) spaceCrowd(this, dt)
    let live = 0
    for (const e of this.enemies) if (e.hp > 0) this.enemies[live++] = e
    this.enemies.length = live
  }
}
