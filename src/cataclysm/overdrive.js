import { linkHeal } from './links.js'
import { artifact, awakenings, impactTimes, sealed } from './catalog.js'

// This clock runs on combat time, never wall time. Neither a cut-in nor
// a backgrounded WebView can release a second salvo. All state is per run.
const swarmBurst = 20
export function startDrive(b) {
  b.drive = {
    charge: 0,
    swarmCharge: swarmBurst,
    lastSwarmHit: 0,
    cast: null,
    rapid: 0,
    mirror: 0,
    freeze: 0,
    revive: false,
    chain: 0,
    streak: 0,
    last: -100,
    shots: 0,
    lastPulse: -1,
    repeats: 0,
    dodges: 0,
    ultimates: 0,
    interrupts: 0,
    bosses: 0,
    kills: 0,
    linked: 0,
    flux: 0,
    volley: 0,
    cooldown: 0,
    relic: artifact(b.s),
  }
}
export function gainCharge(b, delta) {
  const r = b.drive
  if (!r || r.cast || r.charge >= 100) return
  r.charge = Math.min(100, r.charge + delta)
  if (r.charge === 100) b.notify('awakenReady', b.s.arena.owned.head)
}
export function timeCrystal(b) {
  if (b.drive?.relic !== 'clock') return
  for (const k of ['repair', 'pulse']) b.cool[k] = Math.max(0, b.cool[k] - 4)
  b.notify('relic', 'clock')
}
export function parry(b) {
  if (!b.drive) return
  b.drive.interrupts++
  gainCharge(b, 18)
  timeCrystal(b)
}
export function damaged(b, e, value) {
  const r = b.drive
  if (!r || !(value > 0)) return
  let charge = Math.min(6, (value / Math.max(1, b.kit.dps)) * 4)
  if (e.hp <= 0) {
    r.kills++
    if (e.kind === 'queen') r.bosses++
    charge += 3
  }
  if (e.tide) {
    // One area hit on a dense packet used to refill an entire awakening.
    // Share a rolling allowance across swarm damage and kills. Passive,
    // parry, single-boss and ordinary rail charge still work independently.
    const rate = b.infinity ? 10 : b.bell ? 12 : 14
    const available = Math.min(swarmBurst, r.swarmCharge + (b.time - r.lastSwarmHit) * rate)
    r.lastSwarmHit = b.time
    charge = Math.min(available, charge)
    r.swarmCharge = available - charge
  }
  gainCharge(b, charge)
}
export function pulseBonus(b, e) {
  const r = b.drive
  if (r?.relic !== 'core') return 1
  r.repeats = r.lastPulse === e.id ? Math.min(3, r.repeats + 1) : 0
  r.lastPulse = e.id
  if (r.repeats) b.notify('relic', 'core')
  return 1 + r.repeats * 0.18
}
export function extraRate(b) {
  const r = b.drive
  return r ? (r.rapid > 0 ? 1.42 : 1) * (1 + r.chain * 0.025) : 1
}
export function phoenix(b, car) {
  const r = b.drive
  if (!r || r.relic !== 'phoenix' || r.revive) return false
  if (b.hull && (car !== b.hull[0] || car.hp > 0)) return false
  if (!b.hull && b.hp > 0) return false
  if (car) car.hp = car.max * 0.3
  else b.hp = b.kit.hp * 0.3
  r.revive = true
  b.notify('relic', 'phoenix')
  return true
}
const eligible = (e) => e.hp > 0 && e.section !== 'cargo'
function targets(b) {
  return b.enemies
    .filter(eligible)
    .sort(
      (a, c) =>
        Number(c.id === b.focus) - Number(a.id === b.focus) ||
        Number(c.kind === 'queen') - Number(a.kind === 'queen') ||
        c.max - a.max,
    )
}
export function turboShot(b, t, target) {
  const r = b.drive
  if (!r) return
  r.shots++
  if (r.relic === 'chain') {
    r.chain = b.time - r.last > 2.5 ? 0 : Math.min(r.chain + 1, 10)
    r.last = b.time
  }
  if (r.relic === 'void' && r.shots % 24 === 0) {
    b.notify('vortex', target)
    for (const e of b.enemies)
      if (eligible(e) && Math.hypot(e.x - target.x, e.z - target.z) < 7) {
        if (e.kind !== 'queen' && e.section === undefined) {
          e.x += (target.x - e.x) * 0.55
          e.z += (target.z - e.z) * 0.55
        }
        e.slow = Math.max(e.slow, 1)
        b.hurt(e, b.kit.dps * 0.36, 'void')
      }
  }
}
export function mirror(b, e, raw) {
  if (!(b.drive?.mirror > 0) || !e || !eligible(e)) return
  const n = Math.min(b.kit.pulse * 0.5, raw * 2.5)
  b.hurt(e, n, 'awaken')
  b.notify('returnFire', e)
}
export function awaken(b) {
  const r = b.drive
  if (!r || b.result || b.waiting || b.ride?.incoming?.engaged || r.charge < 100 || r.cast || b.hp <= 0)
    return false
  const target = targets(b)[0]
  if (!target || sealed(b)) return false
  const k = b.s.arena.owned.head
  const power = b.hull ? Math.min(b.kit.pulse * 0.57, b.max * 0.065) : b.kit.pulse
  r.charge = 0
  r.ultimates++
  r.formAt = b.time
  r.cast = { k, name: awakenings[k][0], age: 0, index: 0, power, target }
  b.notify('awaken', r.cast)
  return true
}
function resolve(b, c) {
  const all = targets(b)
  const { k, power: p, index: n } = c
  const hit = (e, f) => {
    if (!e || !eligible(e)) return
    b.hurt(e, p * f, b.hull ? 'pulse' : 'awaken')
  }
  const focus = all[0]
  if (focus) c.target = focus
  const d = b.drive
  if (k === 0) {
    d.rapid = 5
    for (const e of all) hit(e, 2.32)
  }
  if (k === 1) {
    d.mirror = 5
    b.shield = Math.max(b.shield, (b.maxHp ?? b.kit.hp) * 0.44)
    for (const e of all) hit(e, 1.2)
  }
  if (k === 2) {
    for (const e of all) {
      e.exposed = 3.5
      hit(e, e === focus ? 0.51 : 0.22)
    }
  }
  if (k === 3) {
    if (!n) d.freeze = 2.1
    for (const e of all) {
      if (n && !(e.glacier > 0)) continue
      e.glacier = n ? 0 : 1
      e.slow = 3.2
      hit(e, n ? 1.36 : 0.84)
    }
  }
  if (k === 4) {
    for (const e of all) {
      hit(e, 1.68)
      if (e.hp > 0) e.embers.push({ time: 3, rate: p * 0.37, ...(b.bell && { main: true }) })
    }
  }
  if (k === 5) {
    // Ten launches of ten drones. Reacquire after each victim falls.
    for (let i = 0; i < 10; i++) {
      const e = all.filter(eligible)
      if (!e.length) break
      hit(e[i % 3 === 0 ? i % e.length : 0], 0.034)
    }
  }
  if (k === 6) {
    d.mirror = 2.5
    if (b.hull) {
      for (const car of b.hull) if (car.hp > 0) car.hp = Math.min(car.max, car.hp + car.max * 0.3)
    } else b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.3)
    for (const e of all) hit(e, 1.42)
  }
  if (k === 7) {
    const strongest = all.sort((a, c) => c.max - a.max)[0]
    if (strongest) c.target = strongest
    for (const e of all) hit(e, e === strongest ? 1.28 : 0.27)
  }
  b.notify('overload', { ...c, targets: all })
}
export function stepDrive(b, dt) {
  const r = b.drive
  if (!r) return
  if (b.kit.links.repair && b.time >= r.cooldown + 6) {
    r.cooldown = b.time
    linkHeal(b)
  }
  r.rapid = Math.max(0, r.rapid - dt)
  r.mirror = Math.max(0, r.mirror - dt)
  r.freeze = Math.max(0, r.freeze - dt)
  if (r.chain && b.time - r.last > 2.5) r.chain = 0
  const c = r.cast
  if (c) {
    c.age += dt
    const times = impactTimes[c.k]
    while (c.index < times.length && c.age >= times[c.index]) {
      resolve(b, c)
      c.index++
    }
    if (c.age >= times[times.length - 1] + 0.3) r.cast = null
    return
  }
  if (b.enemies.some(eligible)) gainCharge(b, dt * 2.25)
  const auto = b.s.tempest.auto
  if (r.charge < 100 || !auto || (b.hull ? !b.assist : !b.ride || !b.s.line.auto)) return
  if (auto === 2 || b.hull || b.enemies.some((e) => eligible(e) && e.kind === 'queen')) awaken(b)
}
export function driveInfo(b) {
  const r = b.drive
  if (!r) return null
  return {
    charge: Math.floor(r.charge),
    cast: r.cast?.name || '',
    k: r.cast?.k ?? b.s.arena.owned.head,
    step: r.cast?.index,
    shots: r.shots,
    dodges: r.dodges,
    interrupts: r.interrupts,
    ultimates: r.ultimates,
    revive: r.revive,
    relic: r.relic,
    linked: r.linked,
  }
}
