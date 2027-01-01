import { breeds, mutations, swarms, threats, hornRates, tideScale, traits } from './catalog.js'
import { breakThrough, stepBreaker } from './breakerBattle.js'

// A fixed seed and independent indices keep the live train, rehearsal and
// offline train on the same timetable. Rendering never rolls the next pack.
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d)
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b)
  return (n ^ (n >>> 16)) >>> 0
}
const maxLive = 220
export function startTide(b, scale) {
  const { level, limit } = b.s.tide || {}
  if (!level || !b.ride || b.ride.storm) return null
  const spec = threats[level - 1]
  // Patrol difficulty is quadratic. Folding it into the full horde a
  // second time would make 3,000 attackers unkillable on a late route.
  const pressure = tideScale(level, scale)
  const end = b.voyage.arrival + [0, 5, 14, 32, 56][level - 1]
  b.limit = Math.ceil(end + 105)
  const seed = mix(b.s.network.seed ^ Math.imul(b.leg.serial + 77, 11781) ^ level)
  return {
    seed,
    scale: pressure,
    force: Math.sqrt(pressure / scale) * (1 + level * 0.08),
    level,
    limit,
    horns: 0,
    readyAt: 1.5,
    cutoff: end - 6,
    end,
    combo: 0,
    best: 0,
    last: -9,
    kills: 0,
    detonated: 0,
    elite: 0,
    total: spec.count + 1,
    spawned: 0,
    warning: '六点零三分 · 掩护居民撤离',
    until: 3.9,
    boss: null,
    parts: 0,
    acid: 0,
    blocked: 0,
    jammed: 0,
    guard: 0,
    leader: 0,
    packets: [{ at: 1.35, span: end - 3, count: spec.count, used: 0, pattern: true }],
    deferred: [],
    extra: 0,
    number: 0,
    alert: -1,
  }
}
function message(b, text, seconds = 2.2) {
  b.tide.warning = text
  b.tide.until = b.time + seconds
}
export function horn(b) {
  const t = b.tide
  if (
    !t ||
    t.boss ||
    b.result ||
    b.waiting ||
    b.ride?.incoming?.engaged ||
    b.hp <= 0 ||
    b.time < t.readyAt ||
    b.time >= t.cutoff ||
    t.horns >= 3
  )
    return false
  const spec = threats[t.level - 1]
  t.horns++
  t.packets.push({ at: b.time + 0.8, span: Math.min(5.4, t.end - b.time - 1), count: spec.burst, used: 0 })
  t.total += spec.burst
  t.readyAt = b.time + 9
  message(b, ['', '侧翼来袭', '精英增援', '两面围攻'][t.horns] + ' · 鸣笛 +' + hornRates[t.horns] + '%')
  b.notify('tideHorn', { index: t.horns, count: spec.burst })
  return true
}
function queue(b, e, count) {
  const t = b.tide
  if (t.extra + count > (t.extraLimit ?? Math.ceil(threats[t.level - 1].count * 0.08))) return
  for (let i = 0; i < count; i++) t.deferred.push({ x: e.x + (i ? 1 : -1) * 0.7, z: e.z, side: e.side })
  t.extra += count
  t.total += count
}
const has = (e, trait) => e.traits.includes(trait)
function spawn(b, reinforcement, child) {
  const t = b.tide,
    i = t.number++,
    h = mix(t.seed + i),
    r = t.pressure ?? threats[t.level - 1].pressure
  const kind = child
    ? 'infected'
    : t.breed && (h >>> 5) % 100 < 28
      ? t.breed
      : i < 10
        ? breeds[i]
        : h % 100 < 40
          ? 'infected'
          : h % 100 < 60
            ? 'runner'
            : breeds[2 + ((h >>> 9) % 8)]
  const m = swarms[kind],
    n = b.s.cars.length
  const elite =
    !child &&
    (i === 12 || (i + 13) % [30, 22, 17, 15, 12][t.level - 1] === 0 || (reinforcement && i % 13 === 1))
  const mods = []
  if (elite) {
    const a = h % 7
    mods.push(mutations[a])
    if (t.level >= 3) mods.push(mutations[(a + 2 + ((h >>> 8) % 2)) % 7])
    if (t.level >= 5) mods.push(mutations[(a + 4 + ((h >>> 13) % 2)) % 7])
    if (t.until <= b.time && b.time - t.alert > 5) {
      message(b, m.name + ' · ' + mods.map((k) => traits[k]).join(' / '), 1.6)
      t.alert = b.time
    }
  }
  const hp = Math.ceil(
    m.life * r * (1 + 0.28 * (t.scale - 1)) * (b.leg?.risk ? 1.18 : 1) * (child ? 0.6 : elite ? 3.8 : 1),
  )
  const side = child?.side ?? (h & 1 ? -1 : 1)
  const car = kind === 'runner' ? 0 : (h >>> 10) % n
  const goal = ((n - 1) / 2 - car) * 4.65 + (((h >>> 17) % 120) - 60) / 34
  const x = child?.x ?? goal * 0.82 + (((h >>> 6) % 180) - 90) * 0.093
  const z = child?.z ?? side * (7.2 + ((h >>> 13) % 64) * 0.084)
  const size = m.size * (elite ? 1.25 : child ? 0.75 : 0.87 + ((h >>> 21) % 18) / 100)
  const e = {
    tide: true,
    id: ++b.index,
    kind,
    side,
    goal,
    region: 'rust',
    size,
    x,
    z,
    y: kind === 'wingbeast' ? 2.95 : kind === 'burrow' ? 0.08 : 0.76 * size,
    hp,
    max: hp,
    age: 0,
    wait: kind === 'bomber' ? 0.93 : 0.68 + (h % 10) * 0.07,
    traits: mods,
    underground: kind === 'burrow',
    clung: false,
    called: false,
    variance: 0.94 + ((h >>> 6) % 15) / 100,
    mark: false,
    flash: 0,
    slow: 0,
    exposed: 0,
    embers: [],
    burn: 0,
    flame: 0,
    rage: 0,
  }
  b.enemies.push(e)
  t.spawned++
}
export function tideHit(b, e, value, kind) {
  const t = b.tide
  if (e.underground && !['rocket', 'barrage', 'pulse', 'orbit', 'plasma', 'awaken'].includes(kind))
    value *= 0.24
  if (has(e, 'plate') && !['rail', 'gauss', 'plasma', 'pulse', 'acid'].includes(kind)) value *= 0.53
  if (t.guard && !has(e, 'guard')) value *= 0.76
  if (e.kind === 'climber' && kind === 'arc') value *= 1.8
  if (e.kind === 'runner' && (kind === 'frost' || kind === 'burst')) value *= 1.55
  if (e.kind === 'ironhide' && !['rail', 'gauss', 'plasma', 'pulse', 'acid'].includes(kind)) value *= 0.68
  return value
}
export function tideKill(b, e) {
  const t = b.tide
  t.kills++
  t.combo = b.time - t.last <= 2.85 ? t.combo + 1 : 1
  t.best = Math.max(t.best, t.combo)
  t.last = b.time
  if (!e.tide) return
  if (e.traits.length) t.elite++
  if (has(e, 'split')) queue(b, e, 2)
}
export function clearAcid(b) {
  if (!b.tide) return
  b.tide.acid = 0
  for (const e of b.enemies) if (e.tide && e.kind === 'leech' && e.clung) b.hurt(e, e.max * 10, 'repair')
}
export function moveSwarm(b, e, dt) {
  if (b.drive.freeze > 0) return
  const t = b.tide,
    m = swarms[e.kind]
  const speed = e.variance * (e.slow > 0 ? 0.53 : 1)
  if (has(e, 'regen') && !e.burn && !e.embers.length) e.hp = Math.min(e.max, e.hp + e.max * dt * 0.049)
  if (e.underground && e.age > 1.85) {
    e.underground = false
    e.y = e.size * 0.76
  }
  if (e.kind === 'wingbeast') e.y = 2.85 + 0.28 * Math.sin(e.age * 5.6)
  e.x += (e.goal - e.x) * Math.min(1, dt * (e.kind === 'runner' ? 1.6 : 0.73))
  const range = Math.abs(e.z),
    reach = e.attackLine ?? m.reach
  if (range > reach) {
    e.z = e.side * Math.max(reach, range - m.speed * speed * dt)
    return
  }
  if (e.kind === 'leech' || e.kind === 'climber') {
    e.clung = true
    e.y = Math.min(1.93, e.y + dt * 1.62)
  }
  const fury = has(e, 'rage') ? 1 + (1 - e.hp / e.max) * 1.64 : 1
  e.wait -= dt * speed * fury * (t.leader ? 1.15 : 1)
  if (e.wait > 0) return
  e.wait += m.attack
  if (e.kind === 'spitter') t.acid = 3.6
  if (e.kind === 'caller' && !e.called) {
    queue(b, e, 2)
    e.called = true
    b.notify('tideCall', e)
  }
  const raw =
    b.force(e, m.damage) *
    t.force *
    (t.level === 1 ? 0.89 : 1) *
    (t.leader ? 1.15 : 1) *
    (e.traits.length ? 1.23 : 1)
  b.suffer(e, raw)
  if (e.kind === 'bomber' && e.hp > 0) {
    // A self-detonation clears a threat but earns neither a kill nor a
    // combo, and must not look like a surviving enemy after the fight.
    t.detonated++
    e.hp = 0
    if (b.focus === e.id) b.focus = -1
    b.notify('tideBlast', e)
  }
}
// Release in short groups, with a breather between each crest. A full
// playfield defers actual births rather than faking damage or counting
// cosmetic silhouettes. Reinforcements cannot summon or split again.
function due(packet, now) {
  if (now < packet.at) return false
  const ratio = packet.used / packet.count
  const row = ratio * 7
  const progress = packet.pattern ? (Math.floor(row) + (row % 1) * 0.65) / 7 : ratio
  return now >= packet.at + progress * packet.span
}
export function stepTide(b, dt) {
  const t = b.tide
  if (!t) return
  if (b.time - t.last > 2.85) t.combo = 0
  t.acid = Math.max(0, t.acid - dt)
  if (t.boss) return stepBreaker(b, dt)
  if (t.horns < t.limit && b.s.line.auto && b.time >= 3.25 + t.horns * Math.max(10.5, (t.cutoff - 5.75) / 2))
    horn(b)
  spawnPacks(b)
  if (
    b.time >= t.end &&
    t.spawned === t.total - 1 &&
    b.cursor === b.wave.length &&
    !b.enemies.length &&
    !b.ride?.call &&
    !b.ride?.incoming
  )
    breakThrough(b)
}
export function spawnPacks(b, limit = maxLive) {
  const t = b.tide
  let slots = Math.min(maxLive, limit) - b.enemies.length
  while (slots > 0 && t.deferred.length) {
    spawn(b, false, t.deferred.pop())
    slots--
  }
  for (const packet of t.packets) {
    while (slots > 0 && packet.used < packet.count && due(packet, b.time)) {
      packet.used++
      spawn(b, !packet.pattern, null)
      slots--
    }
  }
  t.blocked = t.guard = t.leader = t.jammed = 0
  for (const e of b.enemies) {
    if (!e.tide || e.hp <= 0) continue
    if (e.clung && e.kind === 'leech') t.blocked++
    if (!e.traits.length) continue
    if (has(e, 'guard')) t.guard++
    if (has(e, 'leader')) t.leader++
    if (has(e, 'jam') && e.age % 5.5 < 1.3) t.jammed++
  }
  if (t.jammed && b.focus !== -1 && b.enemies.some((e) => e.id === b.focus && e.tide)) {
    b.focus = -1
    message(b, '信号干扰 · 目标丢失', 1.4)
  }
}
export const heldForTide = (b) => b.tide && !(b.tide.boss?.dead && b.tide.boss.fall >= 2.4)
export function tideInfo(b) {
  if (!b.tide) return null
  const {
    level,
    limit,
    horns,
    readyAt,
    cutoff,
    total,
    spawned,
    kills,
    detonated,
    elite,
    combo,
    best,
    boss,
    parts,
    acid,
    blocked,
    jammed,
  } = b.tide
  return {
    level,
    limit,
    horns,
    readyAt,
    cutoff,
    total,
    spawned,
    kills,
    detonated,
    elite,
    combo,
    best,
    parts,
    acid,
    blocked,
    jammed,
    boss: boss && { ...boss, e: { id: boss.e.id, hp: boss.e.hp, max: boss.e.max } },
  }
}
