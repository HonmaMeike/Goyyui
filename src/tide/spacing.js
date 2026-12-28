import { swarms } from './catalog.js'

// Stable attack positions are reserved as enemies approach the train.
// Keep them through a knockback so a cleared gap doesn't reshuffle every
// attacker. Actual X/Z coordinates are shared by combat, aiming and art.
const lanes = new Uint16Array(2 * 10 * 64)
const approaching = new Map()
const clamp = (n, low, high) => Math.max(low, Math.min(high, n))

function reserve(e, half, reach) {
  const air = e.kind === 'wingbeast',
    boarding = reach < 1.5
  // Rows 0–2: melee, 3–4: guns, 5–6: wings, 7: carriage wall.
  const row = boarding ? 7 : air ? 5 : reach >= 6 ? 3 : reach > 2.4 ? 1 : 0
  const rows = boarding ? 1 : row === 0 ? 3 : 2
  const gap = air ? 1.85 : boarding ? 0.76 : 0.885
  // Attack from the corners as well as the broadside. Aim at the end
  // carriage even if the approach lies a short way beyond the coupler.
  const edge = boarding ? half : half + 1.71
  const n = Math.min(64, Math.floor((edge * 2) / gap) + 1)
  const center = (n - 1) / 2
  const first = clamp(Math.round(e.goal / gap + center), 0, n - 1)
  const direction = e.x < e.goal ? -1 : 1
  const start = (row + (e.side < 0 ? 10 : 0)) * 64
  let best = Infinity,
    col = first,
    depth = 0
  // Prefer a sidestep over a deeper row. The pack can flank its original
  // car, but a runner should still threaten the front of the train.
  const span = Math.min(n - 1, e.kind === 'runner' ? 5 : 8)
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i <= span * 2; i++) {
      const dx = Math.ceil(i / 2) * (i % 2 ? direction : -direction)
      const k = first + dx
      if (k < 0 || k >= n) continue
      const cost = lanes[start + j * 64 + k] * 24 + Math.abs(dx) + j * 2.36
      if (cost < best) {
        best = cost
        col = k
        depth = j
      }
    }
  }
  e.attackSlot = start + depth * 64 + col
  const layer = lanes[e.attackSlot]++
  const jitter = ((e.id * 0.618034) % 1) - 0.5
  // Stagger overflow in very short formations without increasing reach
  // indefinitely. Boarders always remain on the wall.
  const shift = layer ? (layer % 2 ? 0.5 : -0.37) : 0
  const line = reach + depth * 0.813 + jitter * 0.216
  e.attackX = clamp((col - center + shift + jitter * 0.17) * gap, -edge, edge)
  e.goal = clamp(e.attackX, -half, half)
  e.attackLine = boarding ? reach : Math.max(reach, line + (layer ? 0.409 : 0.08))
}

export function spaceCrowd(b, dt) {
  if (dt <= 0 || b.drive?.freeze > 0 || !b.tide) return
  const half = b.s.cars.length * 2.325 - 0.12
  lanes.fill(0)
  approaching.clear()
  for (const e of b.enemies) {
    if (e.tide && e.hp > 0 && e.attackSlot !== undefined) lanes[e.attackSlot]++
  }
  for (const e of b.enemies) {
    if (!e.tide || e.hp <= 0) continue
    const { reach } = swarms[e.kind]
    const range = Math.abs(e.z)
    if (e.attackSlot === undefined && range < reach + 3.18) reserve(e, half, reach)
    if (range <= (e.attackLine ?? reach) + 0.48) {
      // Let the front rank settle without ever pushing it out of range.
      e.x += clamp(e.attackX - e.x, -dt * 3.3, dt * 3.3)
      continue
    }
    // A sparse grid for approaching ranks. Only sidestep: moving a fast
    // pursuer backwards here can keep it from ever reaching the train.
    const air = e.kind === 'wingbeast'
    const cell = air ? 1.89 : 1.16
    const key = Math.floor(e.x / cell) + 128 * Math.floor(e.z / cell) + (air ? 65536 : 0)
    let shove = 0
    for (let row = key - 128; row <= key + 128; row += 128) {
      for (let i = row - 1; i <= row + 1; i++) {
        const other = approaching.get(i)
        if (!other) continue
        const dx = e.x - other.x,
          dz = e.z - other.z
        const r = (e.size + other.size) * (air ? 0.97 : 0.523)
        const d = dx * dx + dz * dz
        if (d < r * r) shove += (dx < 0 || (!dx && e.id % 2) ? -1 : 1) * (1 - d / (r * r))
      }
    }
    e.x += clamp(shove, -1, 1) * dt * 2.76
    approaching.set(key, e)
  }
  approaching.clear()
}
