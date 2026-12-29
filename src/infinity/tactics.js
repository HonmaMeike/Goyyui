// Bounded work even at 220 attackers. Sample at most twelve centres, then do
// one exact blast test against each enemy. Every struck target takes real damage.
const distance = (a, b) => (a.x - b.x) ** 2 + (a.z - b.z) ** 2
function centre(b, radius) {
  const group = b.enemies
  let best = 0,
    point
  for (let i = 0; i < group.length; i += Math.ceil(group.length / 12)) {
    const target = group[i]
    if (target.hp <= 0) continue
    let n = 0
    for (const e of group) if (e.hp > 0 && distance(target, e) <= radius ** 2) n++
    if (n > best) {
      point = target
      best = n
    }
  }
  return point
}
function field(b, tier, ice) {
  const radius = ice ? 7 + tier * 2 : 3 + tier * 2
  const target = centre(b, radius)
  if (!target) return false
  const base = b.kit.dps * (ice ? 0.05 + 0.04 * tier : 0.52 + 0.26 * tier)
  const { x, y, z } = target
  b.notify(ice ? 'infFrost' : 'infMeteor', { x, y, z, radius, tier })
  const fusion = ice ? b.fusions.prison : b.fusions.star
  if (fusion) {
    // Pin the field to its point of impact. New enemies walking through it
    // can be hit, while the original target can move out or be destroyed.
    b.fields.push({ x, y, z, radius, tier: fusion, ice, at: b.time + 0.38, left: 3 })
  }
  for (const e of b.enemies) {
    if (e.hp <= 0 || distance(target, e) > radius ** 2) continue
    if (ice) e.slow = Math.max(e.slow, 1 + tier)
    const ignite = !ice && (e.burn > 0 || e.embers.length)
    b.hurt(e, base * (ignite ? 2 : 1), ice ? 'frost' : 'orbit')
  }
  return true
}
function arc(b, tier) {
  const points = [{ x: (b.s.cars.length - 1) * 2.325, y: 2.85, z: 0 }]
  let last = points[0]
  for (let i = 0; i < 2 + tier * 4; i++) {
    let pick,
      best = Infinity
    for (const e of b.enemies) {
      if (e.hp <= 0 || e.arcAt === b.time) continue
      const d = distance(e, last)
      if (d >= best) continue
      best = d
      pick = e
    }
    if (!pick) break
    pick.arcAt = b.time
    points.push(pick)
    b.hurt(pick, b.kit.dps * (0.18 + tier * 0.11) * (pick.slow > 0 ? 2 : 1), 'arc')
    last = pick
  }
  if (points.length < 2) return false
  b.notify('infArc', { points, tier })
  return true
}
function aftershock(b, f) {
  const { ice, x, y, z, radius, tier } = f
  const base = b.kit.dps * (ice ? 0.075 + tier * 0.045 : 0.095 + tier * 0.07)
  b.notify(ice ? 'infPrison' : 'infStar', { x, y, z, radius, tier, pulse: 3 - f.left })
  for (const e of b.enemies) {
    if (e.hp <= 0 || distance(e, f) > radius ** 2) continue
    const boost = ice ? e.slow > 0 : e.burn > 0 || e.embers.length
    if (ice) e.slow = Math.max(e.slow, 1 + 0.4 * tier)
    b.hurt(e, base * (boost ? 2 : 1), ice ? 'arc' : 'ember')
    if (!ice && e.hp > 0) e.embers.push({ time: 0.74, rate: base * 0.22 })
  }
}

export function bastion(b) {
  const tier = b.fusions.bastion
  b.notify('infBastion', { tier, broken: true })
  for (const e of b.enemies) {
    if (e.hp <= 0) continue
    if (!e.eclipse) e.wait = Math.max(e.wait, 0.9 + 0.35 * tier)
    b.hurt(e, b.kit.dps * (0.18 + 0.1 * tier), 'bastion')
  }
}

// Reacquire after the original salvo resolves. The same ray is used for the
// beam and its damage. Nothing on the opposite side of the engine is struck.
function pierce(b) {
  let target,
    score = -1
  for (const e of b.enemies) {
    if (e.hp <= 0) continue
    const priority = e.eclipse ? 3 : e.traits?.length ? 2 : e.id === b.focus ? 1 : 0
    if (priority > score || (priority === score && e.hp > target.hp)) {
      score = priority
      target = e
    }
  }
  if (!target) return
  b.slayerAt = Infinity
  const tier = b.fusions.slayer
  const origin = { x: (b.s.cars.length - 1) * 2.325 + 0.46, y: 2.92, z: 0 }
  const { x, y, z } = target
  const dx = x - origin.x
  const length = Math.max(0.001, Math.hypot(dx, z))
  const radius = 1.45 + tier * 0.55
  b.notify('infSlayer', { x, y, z, origin, tier, radius })
  for (const e of b.enemies) {
    if (e.hp <= 0) continue
    const u = e.x - origin.x
    if (u * dx + e.z * z < 0 || Math.abs(u * z - e.z * dx) > radius * length) continue
    e.exposed = Math.max(e.exposed, 1.75 + 0.5 * tier)
    b.hurt(e, b.kit.pulse * (0.28 + tier * 0.16) * (e === target ? 1 : 0.5), 'pulse')
  }
}

export function triggerTactics(b) {
  if (b.eclipse?.dead) return
  for (let i = b.fields.length - 1; i >= 0; i--) {
    const f = b.fields[i]
    if (b.time < f.at) continue
    aftershock(b, f)
    f.at += 0.6
    if (!--f.left) b.fields.splice(i, 1)
  }
  if (!b.enemies.length) return
  if (b.time >= b.slayerAt) pierce(b)
  const p = b.build
  if (p.frost && b.time >= b.frostAt && field(b, p.frost, true)) b.frostAt = b.time + 4
  if (p.meteor && b.time >= b.meteorAt && field(b, p.meteor, false)) b.meteorAt = b.time + 4
  if (p.arc && b.time >= b.arcAt && arc(b, p.arc)) b.arcAt = b.time + 1.95 / (1 + p.boost * 0.2)
}
