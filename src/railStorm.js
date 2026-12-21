import { T, PI, Batch, place, vec, random } from './scene.js'
import { TILE, tracks } from './railArt.js'
import { audio } from './audio.js'

const navy = 0x20243b,
  iron = 0x485576,
  teal = 0x4eedeb,
  orange = 0xff7225,
  ice = 0xcdfffa
const sides = [-1, 1]

// A wet causeway above a tidal power station. Lights reflected in broken
// strips of water stay part of the same static mesh as the deck.
export function seaBridge(b, l, r, index, root) {
  b.box(0x45496a, 0, -0.52, 0, TILE, 1.04, 18.3)
  b.box(0x195776, 0, -2.61, 0, TILE, 0.2, 96)
  tracks(b, r)
  for (const s of sides) {
    b.box(navy, 0, -0.04, 8.9 * s, TILE, 0.65, 0.46)
    b.box(0x949ac6, 0, 0.033, 2.1 * s, TILE, 0.05, 0.083)
    b.box(navy, 0, 0.055, 2.4 * s, TILE, 0.092, 0.29)
    l.box(teal, 0, 0.113, 2.397 * s, TILE, 0.021, 0.063)
    b.box(navy, 0, 0.025, 7.36 * s, TILE, 0.04, 0.32)
    l.box(orange, 0, 0.05, 7.36 * s, TILE, 0.019, 0.082)
    for (let i = 0; i < 6; i++) {
      const x = -6 + i * 2.4
      b.box(0x313a57, x, 0.013, 4.87 * s, 0.078, 0.024, 4.67)
      b.box(iron, x, 0.096, 2.397 * s, 0.24, 0.191, 0.47)
      b.box(iron, x, 0.43, s * 8.92, 0.26, 0.864, 0.49)
      l.box(i % 3 ? teal : orange, x, 0.876, s * 8.92, 0.24, 0.106, 0.461)
      l.box(0x56b0c1, x, 0.029, 8.16 * s, 0.117, 0.026, r(0.11, 0.61))
      if (i % 3 === 0) {
        for (const z of sides) b.box(0xb9c0d0, x, 0.031, s * 4.68 + z * 0.4, 0.26, 0.02, 1.16, 0, -z * 0.62)
      }
    }
    for (let i = 0; i < 43; i++) {
      const x = r(-7, 7),
        z = r(9.47, 27) * s
      const w = r(0.51, 2.16)
      const y = -2.482 + r(0, 0.044)
      b.tri(i % 2 ? 0x4d9fab : 0x307491, [x - w, y, z], [x, y, z + 0.25], [x + w, y, z - 0.12])
      if (i < 14) l.box(i % 4 ? 0x45b2b9 : 0xe9875a, x, y + 0.04, z, r(0.18, 1.43), 0.031, 0.057)
    }
    for (let i = 0; i < 12; i++) {
      const x = r(-7, 7),
        z = r(2.84, 7.13) * s
      b.rock(0x3c4362, x, 0.02, z, r(0.31, 1.19), 0.008, r(0.19, 0.62))
    }
    b.box(navy, 0, 0.66, 8.92 * s, TILE, 0.083, 0.086)
    b.box(iron, 0, -1.69, 8.36 * s, 1.39, 3.54, 0.95)
  }
  // Red-white navigation beacons alternate with sea walls and substations.
  if (index % 3 === 0) {
    const z = -14.4
    b.cyl(navy, 0, -1, z, 2.84, 3.51, 3, 10)
    for (let i = 0; i < 5; i++) {
      const radius = 1.66 - i * 0.177
      b.cyl(i % 2 ? 0x9c303e : 0xc0cef1, 0, 1.26 + i * 1.52, z, radius - 0.177, radius, 1.54, 10)
    }
    b.cyl(navy, 0, 8.19, z, 1.53, 1.36, 0.41, 10)
    l.cyl(0xffc777, 0, 8.94, z, 0.79, 0.79, 1.1, 10)
    b.cyl(0xc03d3c, 0, 9.94, z, 0.124, 1.238, 1, 10)
    for (const s of sides) {
      b.bar(navy, 0.69 * s, 8.18, z + 0.58, 0.69 * s, 9.58, z + 0.58, 0.085)
      b.bar(iron, 1.31 * s, 8.33, z, 1.31 * s, 9, z, 0.084)
    }
    const cone = new Batch()
    for (const s of sides) cone.tube(ice, 0, 0, 0, 11 * s, -1.6, 0, 0.11, 1.31, 7)
    const mat = new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.105,
      color: 0xffe6a1,
      depthWrite: false,
    })
    root.userData.beacon = place(root, cone.build(mat), 0, 8.94, z)
  } else {
    const z = -14.5,
      h = 3 + (index % 4)
    b.box(navy, 0, -0.72, z, 10.06, 3.76, 6.51)
    for (const s of sides) {
      const x = s * 2.36
      b.box(iron, x, h * 0.5, z, 3.9, h, 4.64)
      b.box(navy, x, h, z, 4.16, 0.41, 4.88)
      b.bar(navy, x, h, z, x, h + 3.46, z, 0.18)
      l.ball(orange, x, h + 3.54, z, 0.15, 0.15, 0.15)
      for (let j = 0; j < 4; j++) {
        const px = x - 1.21 + j * 0.8
        l.box(j % 3 ? teal : orange, px, h - 0.81, z + 2.35, 0.49, 0.42, 0.06)
        b.box(navy, px, h - 1.74, z + 2.34, 0.4, 0.79, 0.1)
      }
    }
    b.box(iron, 0, h + 2.61, z, 5.3, 0.12, 0.19)
    for (const s of sides) b.bar(navy, s * 2.33, h, z, 0, h + 2.6, z, 0.11)
  }
}

export function stormWeather(game, dt) {
  const view = game.view
  const scene = view.scene
  if (!game.squall) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const rng = random(657)
    const points = new Float32Array((reduced ? 76 : 410) * 6)
    for (let i = 0; i < points.length; i += 6) {
      points[i] = rng(-21, 21)
      points[i + 1] = rng(0, 14)
      points[i + 2] = rng(-15, 12)
    }
    const geometry = new T.BufferGeometry()
    const attr = new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('position', attr)
    const lines = new T.LineSegments(
      geometry,
      new T.LineBasicMaterial({ color: 0xbce7ff, transparent: true, opacity: 0.32, depthWrite: false }),
    )
    lines.frustumCulled = false
    scene.add(lines)
    game.squall = { attr, reduced, nextBolt: 6.25, rng }
  }
  const { attr, reduced, rng } = game.squall
  const points = attr.array
  const drift = game.velocity + 5.23
  for (let i = 0; i < points.length; i += 6) {
    points[i] -= dt * drift
    points[i + 1] -= dt * 19.28
    if (points[i] < -21) points[i] += 42
    if (points[i + 1] < 0) points[i + 1] += 14
    points[i + 3] = points[i] + drift * 0.032
    points[i + 4] = points[i + 1] + 0.615
    points[i + 5] = points[i + 2] - 0.08
  }
  attr.needsUpdate = true
  for (const tile of game.tiles) {
    const lamp = tile.userData.beacon
    if (lamp) lamp.rotation.y = view.clock * 0.93 + ((tile.id % 3) * PI) / 6
  }
  if (game.elapsed >= game.squall.nextBolt) {
    game.squall.nextBolt += rng(9, 14)
    audio.fx('thunder')
    if (reduced) return
    let a = vec(rng(-9, 9), 16, -13.6)
    for (let j = 0; j < 9; j++) {
      const next = vec(a.x + rng(-1.36, 1.36), a.y - 1.95, a.z + 0.079)
      view.streak(a, next, ice, 0.13, 0.365)
      view.streak(a, next, 0x84a8ff, 0.272, 0.145)
      a = next
    }
    view.burst(a.x, a.y, a.z, 0x97eaff, 25, 1.8)
  }
}
