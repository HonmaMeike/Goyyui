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
  b.notify(ice ? 'infFrost' : 'infMeteor', { x: target.x, y: target.y, z: target.z, radius, tier })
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
export function triggerTactics(b) {
  if (!b.enemies.length) return
  const p = b.build
  if (p.frost && b.time >= b.frostAt && field(b, p.frost, true)) b.frostAt = b.time + 4
  if (p.meteor && b.time >= b.meteorAt && field(b, p.meteor, false)) b.meteorAt = b.time + 4
  if (p.arc && b.time >= b.arcAt && arc(b, p.arc)) b.arcAt = b.time + 1.95 / (1 + p.boost * 0.2)
}
