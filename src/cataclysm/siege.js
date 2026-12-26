import { aimStyles, giants, wounded, strikeInterval, strikeCount } from './catalog.js'
import { checkGate, openGate, depthLife, depthForce, openingStrike } from './abyss.js'
import { gainCharge, timeCrystal } from './overdrive.js'

// A giant occupies a real slot in the regional wave. Both side parts
// contribute damage to its hull so hand-aiming never wastes a volley.
export function deployGiant(b, enemy, id, difficulty) {
  const def = giants[id]
  const final = b.ride.chapter === 4
  const scar = final ? b.s.tempest.scar : 0
  const depth = final ? b.ride.depth : 0
  const max = Math.round(
    (final ? 1450 : 1090) *
      difficulty *
      def.scale *
      depthLife(depth) *
      (b.leg.risk ? 1.22 : 1) *
      (b.s.line.beacon ? 1.25 : 1),
  )
  // A train that already outguns this territory still gets a brief
  // establishing shot. There is no level matching or health regeneration.
  const focus = b.s.tempest.target
  const parts = [0, 1].map((i) => {
    const life = Math.round(max * (final ? 0.39 : 0.65) * (i ? 0.95 : 1))
    return { hp: wounded(scar, i) ? 0 : life, max: life }
  })
  b.siege = {
    id,
    def,
    final,
    scar,
    inherited: scar,
    depth,
    plates: depth ? 2 : 0,
    locked: false,
    parts,
    e: enemy,
    aim: final ? (wounded(scar, focus) ? 2 : focus) : Math.min(focus, 1),
    attack: 0,
    cursor: openingStrike(depth, scar),
    last: -1,
    started: false,
    hits: [],
    stance: 0,
    stun: 0,
    status: 0,
    guard: 0,
    session: 0,
    fleeing: false,
    elapsed: 0,
    armor: max * 0.21,
    reflect: 0,
    step: 0,
    intro: 1.15,
    phase: 1,
    dive: 0,
    heat: 0,
    voice: '',
    until: 0,
  }
  Object.assign(enemy, {
    giant: id,
    x: 0,
    z: -7.4,
    y: 3.3,
    side: -1,
    wait: 3.6,
    max,
    hp: scar ? Math.round(max * 0.8) : max,
    mark: false,
    exposed: scar ? 3.8 : 0,
  })
  if (b.s.line.forks[0] === 1) b.shield += b.kit.hp * 0.2
  b.focus = enemy.id
  selectStrike(b.siege)
  say(b, scar ? def.break[scar - 1] : def.sight, 3.2)
  b.notify('giant', b.siege)
}
function say(b, text, seconds) {
  const a = b.siege || b.ambush
  if (!a) return
  a.voice = text
  a.until = b.time + seconds
}
export function aimAt(b, part) {
  const g = b.siege
  if (
    !g ||
    b.result ||
    b.waiting ||
    g.e.hp <= 0 ||
    !Number.isInteger(part) ||
    !aimStyles[part] ||
    (!g.final && part === 2) ||
    wounded(g.scar, part)
  )
    return false
  g.aim = part
  b.focus = g.e.id
  b.notify('reticle', g)
  return true
}
function selectStrike(g) {
  // Disabling a part actually removes its attack from the cycle. After
  // losing both the giant still has an emergency core attack.
  const order = g.phase === 2 ? [2, 1, 0, 2, 0, 1] : [0, 1, 2]
  let i
  do {
    i = order[g.cursor++ % order.length]
  } while (wounded(g.scar, i))
  g.attack = i
  g.started = false
}
function recover(g, next) {
  g.last = g.attack
  g.e.mark = false
  g.e.wait = next
  g.dive = 0
  selectStrike(g)
}
export function hitGiant(b, value, kind) {
  const g = b.siege,
    e = g.e
  if (g.intro > 0 || g.locked) return 0
  const heavy = ['rail', 'gauss', 'plasma', 'pulse', 'awaken'].includes(kind)
  value *= g.guard > 0 ? (heavy ? 0.69 : 0.23) : g.stun > 0 ? 1.34 : 1
  if (g.dive > 0) value *= 0.36
  // Layered plating absorbs concentrated overkill. A clean interrupt
  // opens the entire body. Regular trains can chip away at full power.
  if (g.stun <= 0) {
    const bypass = kind === 'awaken' ? 0.14 : kind === 'pulse' ? 0.06 : 0
    const penetrates = Math.min(value, e.max * bypass)
    const used = Math.min(g.armor, value - penetrates)
    if (value > penetrates + used + 0.01) {
      if (g.reflect <= 0) gainCharge(b, 3)
      g.reflect = 0.23
    }
    g.armor -= used
    value = penetrates + used
  }
  if (g.aim !== 2 && !wounded(g.scar, g.aim)) {
    const i = g.aim,
      part = g.parts[i]
    part.hp = Math.max(0, part.hp - value * (heavy ? 1.18 : 1) * (b.s.line.forks[0] === 2 ? 1.2 : 1))
    if (!part.hp) {
      g.scar |= 1 << i
      g.stun = i === 1 ? 2.2 : 1.25
      g.stance = g.stun
      g.guard = 0
      g.aim = 2
      e.exposed = 3.4
      gainCharge(b, 22)
      if (g.attack === i) recover(g, 3.4)
      say(b, g.def.parts[i] + ' 已击毁 · ' + g.def.effect[i], 2.6)
      b.notify('sever', { g, i })
      if (!g.final) {
        g.fleeing = true
        return e.hp
      }
      value += e.max * 0.08
    } else value *= 0.85
  }
  if (g.final && g.plates < 2 && g.id === 5 && g.phase === 1 && e.hp - value <= e.max / 2) {
    g.phase = 2
    g.guard = 1.5
    g.cursor = 0
    recover(g, 2.5)
    say(b, '第二相 · 过载核心，攻击间隔缩短！', 2.7)
    b.notify('enrage', g)
    value = Math.min(value, Math.max(0, e.hp - e.max / 2))
  }
  // The Arbiter's 50% transition sits between both seals. Apply it
  // before clamping the next hit to the one-third threshold.
  value = checkGate(b, g, value)
  // In the scouting encounter spreading fire between both targets
  // must not accidentally kill an intact giant and bypass the finale.
  return Math.min(g.final ? e.hp : Math.max(0, e.hp - 1), value)
}
export function warning(b) {
  const g = b.siege
  if (g?.e.hp > 0 && g.e.mark) return g
  if (b.ambush?.active) return b.ambush
  return null
}
export const perfectWindow = (b) => (b.s?.speed === 2 ? 0.97 : 0.62)
export function sidestep(b, pilot = false) {
  const a = warning(b)
  if (b.result || b.waiting || !a || a.dodge || b.hp <= 0) return false
  const perfect = a.e.wait <= perfectWindow(b)
  a.dodge = perfect ? 2 : 1
  b.dashAt = b.time
  if (b.kit.links.brace) {
    b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.06)
    b.drive.linked++
    b.notify('couple', { key: 'brace' })
  }
  if (perfect) {
    b.drive.dodges++
    gainCharge(b, 22)
    timeCrystal(b)
  } else gainCharge(b, 6)
  say(b, (pilot ? '自动 · ' : '') + (perfect ? '完美闪避！觉醒 +22' : '提前变速 · 减伤 65%'), 1.15)
  b.notify('drift', { perfect, pilot })
  return true
}
export function interruptGiant(b) {
  const g = b.siege
  if (!g?.e.mark || g.e.hp <= 0) return false
  g.stun = g.stance = 1.1
  openGate(b, g, true)
  g.e.exposed = 3.2
  recover(g, 3.6)
  say(b, '主炮截击 · 全车火力集中！就是现在！', 2.1)
  b.notify('rupture', g.e)
  return true
}
function warn(b, g) {
  if (g.started) return
  g.started = true
  g.dodge = 0
  g.e.mark = true
  g.session++
  if (g.id === 2 && g.attack === 1) g.dive = 1
  b.notify('siren', g)
}
function captain(b, g) {
  if (!b.s.line.auto || g.dodge || !g.e.mark) return
  // The conductor catches alternate hazards. Manual timing beats a
  // cruise with no input. Always demonstrate the fourth-leg escape.
  if ((g.session % 2 || g === b.ambush) && g.e.wait <= 0.43) sidestep(b, true)
}
function execute(b, g) {
  const i = g.attack,
    id = g.id,
    e = g.e
  const amount = (g.dodge === 2 ? 0 : g.dodge ? 0.35 : 1) * depthForce(g.depth) * (g.locked ? 1.28 : 1)
  const count = strikeCount(id, i)
  const guarded = id === 4 && i === 1
  const swarm = id === 3 && i === 0
  if (guarded) g.guard = 2.8
  if (swarm && amount) {
    // These are ordinary, targetable enemies. Insert them into the
    // unspawned suffix so cursor and victory still agree after a retry.
    const bugs = [-1, 1].map((side) => ({ at: b.time, kind: 'fly', side }))
    b.wave.splice(b.cursor, 0, ...bugs)
  }
  if (amount) {
    if (id === 2 && i === 0) g.status = 6
    if (id === 3 && i === 1) for (const c of b.cannons.values()) c.reload += 1.2 * amount
    if (id === 5 && i === 1) for (const key of ['repair', 'pulse']) b.cool[key] += 2 * amount
    if (id === 3 && i === 2) g.heat = 2.5
  }
  const amp = (i === 2 ? 0.72 : guarded || swarm ? 0.32 : 1) * g.def.scale * (g.phase === 2 ? 1.24 : 1)
  for (let n = 0; n < count; n++)
    g.hits.push({
      at: b.time + n * strikeInterval,
      rate: (amp * amount) / count,
      id,
      i,
      n,
      e,
    })
  g.armor = Math.min(e.max * 0.52, g.armor + e.max * (g.dodge === 2 ? 0.36 : 0.14))
  if (g.dodge === 2) e.exposed = 2.4
  if (openGate(b, g, g.dodge === 2))
    say(b, g.dodge === 2 ? '封锁解除！趁失衡瞄准核心' : '强袭结束 · 装甲重新打开', 1.8)
  recover(g, g.phase === 2 ? 3.2 : i === 2 ? 4.05 : 4.65)
}
export function stepGiant(b, e, dt) {
  const g = b.siege
  g.elapsed += dt
  g.reflect = Math.max(0, g.reflect - dt)
  if (g.intro <= 0) g.armor = Math.min(e.max * 0.34, g.armor + e.max * dt * (g.final ? 0.075 : 0.084))
  g.intro = Math.max(0, g.intro - dt)
  g.stun = Math.max(0, g.stun - dt)
  g.guard = Math.max(0, g.guard - dt)
  g.status = Math.max(0, g.status - dt)
  if (g.heat > 0) {
    b.suffer(e, Math.min(dt, g.heat) * 9, 'toxin')
    g.heat = Math.max(0, g.heat - dt)
  }
  const t = g.elapsed
  const move = g.stun > 0 ? 0.2 : 1
  g.step += dt * move
  const fly = g.id === 1
  e.x = Math.sin(g.step * 0.63) * (fly ? 3.5 : 1.35)
  e.z = -7.4 + Math.sin(g.step * 0.85) * 0.55
  // Bury the segmented hull, keeping the turning drill and fin above
  // the ballast. Dive and surface on the same clock as the warning.
  const u = g.dive ? Math.max(0, Math.min(1, (1.85 - e.wait) / 0.41, e.wait / 0.33)) : 0
  const sink = 1.94 * u * u * (3 - 2 * u)
  e.y =
    (fly ? 4.55 : g.id === 5 ? 4.25 : 3.3) +
    Math.cos(t * 2.6) * (fly ? 0.48 : 0.14) -
    (g.stun > 0 ? Math.sin((Math.PI * g.stun) / g.stance) * 1.2 : sink)
  if (g.intro > 0 || g.stun > 0 || b.drive.freeze > 0) return
  e.wait -= dt * (e.slow > 0 ? 0.76 : 1)
  if (e.wait <= 1.85) warn(b, g)
  captain(b, g)
  if (e.wait <= 0) execute(b, g)
  while (g.hits.length && g.hits[0].at <= b.time && b.hp > 0 && e.hp > 0) {
    const hit = g.hits.shift()
    b.notify('cataclysm', hit)
    if (hit.rate) b.suffer(e, b.force(e, 91 * hit.rate) * (g.status > 0 ? 1.22 : 1))
  }
}
export function stormStep(b, dt) {
  const r = b.ride
  if (!r?.storm) return
  if (r.chapter !== 3 || b.time < 9.6 || r.call || r.incoming || b.time < r.safeUntil) return
  if (!b.ambush) {
    const id = r.storm.id
    b.ambush = {
      active: true,
      id,
      def: giants[id],
      attack: 2,
      session: 0,
      e: { id: -3, kind: 'queen', x: 1, y: 4, z: -10, wait: 2.65, hp: 1, mark: false },
    }
    warn(b, b.ambush)
  }
  const a = b.ambush
  if (!a.active) return
  a.e.wait -= dt
  captain(b, a)
  if (a.e.wait > 0) return
  a.active = false
  a.e.mark = false
  b.notify('cataclysm', { id: a.id, i: 2, n: 0, e: a.e })
  if (a.dodge !== 2) b.suffer(a.e, b.force(a.e, a.dodge ? 22 : 65))
  else {
    b.hp = Math.min(b.kit.hp, b.hp + b.kit.hp * 0.14)
    say(b, '摆脱追击 · 回收余能，恢复 14% 耐久', 2.7)
  }
}

export function siegeOutcome(b) {
  const g = b.siege
  if (!g || g.e.hp > 0) return null
  return { id: g.id, scar: g.scar, chapter: b.ride.chapter, depth: g.depth }
}
export function siegeInfo(b) {
  const g = b.siege,
    a = warning(b)
  return {
    id: b.ride?.storm?.id ?? -1,
    ...(g && {
      hp: Math.ceil(g.e.hp),
      max: g.e.max,
      active: g.e.hp > 0,
      final: g.final,
      phase: g.phase,
      scar: g.scar,
      inherited: g.inherited,
      depth: g.depth,
      plates: g.plates,
      locked: g.locked,
      aim: g.aim,
      parts: g.parts.map((p) => Math.ceil(p.hp)),
      stun: g.stun,
      armored: g.reflect > 0,
      attack: g.attack,
      retreat: g.fleeing,
      intro: g.intro,
      session: g.session,
    }),
    warning: a?.def.skills[a.attack] || '',
    wait: a?.e.wait ?? 0,
    dodged: a?.dodge || 0,
    canDrift: !!a && !a.dodge,
  }
}
