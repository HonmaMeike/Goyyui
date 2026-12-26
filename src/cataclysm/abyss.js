// The challenge is a one-battle switch, only offered on a rematch. No
// offline route, preview or defeat can opt the player into the next layer.
export function offeredDepth(b) {
  const r = b.ride
  if (
    !r?.storm ||
    r.chapter !== 4 ||
    b.waiting ||
    b.result ||
    b.preview ||
    b.time >= 6.5 ||
    r.depth ||
    b.s.line.beacon ||
    r.incoming
  )
    return 0
  const id = r.storm.id
  const t = b.s.tempest
  return t.quarry === id && t.wins[id] ? Math.min(Number.MAX_SAFE_INTEGER, t.depth[id] + 1) : 0
}
// Learn the two seals over the first three layers. Deeper rematches
// test the train even on a fixed route. Neither value reads player DPS.
// Grow hull faster than incoming damage so every warning stays useful.
const pressure = (level) => Math.max(0, level - 3)
export const depthLife = (level) =>
  level ? 1.46 + Math.log2(level) * 0.31 + 0.28 * pressure(level) ** 1.23 : 1
export const depthForce = (level) =>
  level ? 1.21 + Math.log2(level) * 0.17 + 0.046 * pressure(level) ** 0.78 : 1

// The same forecast drives the station and the actual phase-one cursor.
// A severed arm cannot open the fight, even on a replayed fifth leg.
export function openingStrike(level, scar = 0) {
  let first = pressure(level) % 3
  while (first < 2 && scar & (1 << first)) first++
  return first
}
export function forecast(def, level, scar) {
  return def.skills[openingStrike(level, scar)]
}
export const premium = (level) => ({
  stars: 8 + Math.min(18, level * 2),
  alloy: 3 + Math.min(12, level),
})

// A gate waits for one real attack. Firing the main gun during the
// warning or evading perfectly earns a stagger and an open damage window.
// Simply missing the cue still progresses the battle after a heavier hit.
export function checkGate(b, g, damage) {
  if (g.plates === 0 || g.locked) return damage
  const hp = (g.e.max * g.plates) / 3
  if (g.e.hp - damage > hp) return damage
  g.locked = true
  g.stun = 0
  g.guard = 0
  g.e.wait = Math.min(g.e.wait, 2.23)
  b.notify('gate', g)
  return Math.max(0, g.e.hp - hp)
}
export function openGate(b, g, counter) {
  if (!g.locked) return false
  g.plates--
  g.locked = false
  if (counter) {
    g.guard = 0
    g.e.exposed = 3.8
    g.stun = g.stance = 1.38
    g.armor = g.e.max * 0.39
  }
  b.notify('shatter', { g, counter })
  return true
}
