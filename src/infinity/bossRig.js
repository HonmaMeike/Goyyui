import { MathUtils, Vector3 } from 'three'
import { Forge, pivot } from '../tide/breakerRig.js'
import { panel } from './eclipseModel.js'

const { sin, cos, max, min, PI } = Math
export const sides = [-1, 1]
export const turn = PI * 2
export const steel = 0x425373,
  iron = 0x202038,
  ink = 0x080921
export const bronze = 0xb7642b,
  gold = 0xffc655,
  ivory = 0xfff1cc
export const pearl = 0x1fff8db
const ease = (f) => MathUtils.smoothstep(f, 0, 1)

// A joint is both an animated rigid part and a detachable chunk of wreck.
// Store just one transform per part. Its armour, bolts and inlaid markings
// use the same matrix palette and render in the same draw as the hull.
export class BossRig extends Forge {
  parts = []
  ports = []
  constructor(parent, lite) {
    super(lite)
    this.root = pivot(parent)
    this.body = pivot(this.root)
    this.on(this.body)
  }
  joint(x, y, z, pose, parent = this.body) {
    const node = pivot(parent, x, y, z)
    this.parts.push({ node, x, y, z, pose })
    this.on(node)
    return node
  }
  port(x, y, z) {
    this.ports.push(pivot(this.nodes[this.id], x, y, z))
  }
  target(x, y, z) {
    this.eye = pivot(this.nodes[this.id], x, y, z)
  }
  cut(s, c, z, depth, ...coords) {
    const xy = []
    for (let i = 0; i < coords.length; i += 2) xy.push([coords[i], coords[i + 1]])
    panel(this, s, c, z, depth, xy)
  }
  // A diamond-section spear, feather or ice facet between two points.
  blade(c, x, y, z, X, Y, Z, width, thickness = width * 0.56) {
    const dx = X - x,
      dy = Y - y
    const k = width / Math.hypot(dx, dy)
    const h = thickness
    const p = (u, w, d) =>
      new Vector3(x + u * dx + w * k * dy, y + u * dy - w * k * dx, z + u * (Z - z) + d * h)
    const section = (u, f) => [p(u, f, 0), p(u, 0, -f), p(u, -f, 0), p(u, 0, f)]
    this.loft(c, [section(0, 0.48), section(0.24, 1), section(1, 0.008)], 0, 0, 0)
  }
  // Concentric flanges with recessed lights and fastening dogs.
  hub(x, y, z, r, casing, rim, lamp, n = 8) {
    this.disk(ink, x, y, z, r, r * 0.54, 16)
    this.disk(casing, x, y, z + 0.24 * r, r * 0.93, r * 0.27, 16)
    this.disk(rim, x, y, z + 0.37 * r, r * 0.73, r * 0.16, 16)
    this.disk(ink, x, y, z + 0.43 * r, r * 0.61, r * 0.15, 16)
    this.disk(lamp, x, y, z + 0.5 * r, r * 0.48, r * 0.11, 16)
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n
      const X = x + cos(a) * r * 0.84,
        Y = y + sin(a) * r * 0.84
      this.box(i % 2 ? ink : rim, X, Y, z + 0.41 * r, 0.28 * r, 0.1 * r, 0.13 * r, a)
      if (!this.lite) this.disk(lamp, X, Y, z + 0.48 * r, 0.038 * r, 0.04 * r, 6)
    }
  }
  hoop(c, r, z, width, pieces = 36) {
    const n = this.lite ? Math.ceil(pieces * 0.6) : pieces
    for (let i = 0; i < n; i++) {
      const a = (i * turn) / n
      this.box(c, r * cos(a), r * sin(a), z, width, 2 * (r + width * 0.5) * Math.tan(PI / n), width, a)
    }
  }
  finish() {
    this.mesh = this.build(this.root)
    // Release temporary JS geometry arrays now that typed buffers own them.
    this.points = this.paint = this.joints = null
    return this
  }
}

export function animateBranch(art, g, t, charge, folded, stun, recoil, fall) {
  const m = art.model,
    { still } = art.world
  const alive = !g.dead
  const open = max(charge, recoil)
  const elapsed = g.age - (g.changed ?? -1)
  const change = still ? 1 : ease(elapsed * 1.23)
  const rage = g.phase === 1 ? 0 : g.phase === 2 ? change : 1
  const last = g.phase === 3 ? change : 0
  const drop = ease((fall - 0.48) / 1.04)
  const shake = still ? 0 : (stun * 0.04 + (alive ? 0 : 0.08)) * sin(t * 41)
  const frame = { t, open, rage, last, recoil, folded, g }
  m.root.position.set(g.e.x, g.e.y, g.e.z)
  m.body.position.set(0, -0.3 - 0.63 * stun, -0.61 * recoil)
  m.body.rotation.set(-0.33 + 0.34 * stun - recoil * 0.12, 0.067 * sin(t * 1.6), shake)
  m.motion(m.body, frame)
  const cinema = !still && art.world.view.preferences?.cinema !== false
  if (cinema) {
    m.body.position.y -= 5.5 * drop
    m.body.rotation.z += drop * 0.97
    m.body.rotation.x += drop * 0.5
  }
  m.body.scale.setScalar(max(0.001, 1 - ease((fall - 0.95) * 2.06)))
  const flash = min(0.17, (g.e.flash || 0) * 1.73)
  const glow = 0.17 + 0.083 * sin(3.7 * t) + 0.18 * rage + 0.41 * open + drop
  for (const level of m.levels) level.set(glow, flash, last * 0.52)
  for (let j = 0; j < m.parts.length; j++) {
    const { node, x, y, z, pose } = m.parts[j]
    node.position.set(x, y, z)
    node.rotation.set(0, 0, 0)
    node.scale.setScalar(1)
    pose(node, frame)
    const u = cinema ? max(0, fall - ((j * 7) % 11) * 0.048) : 0
    if (u) {
      const side = x ? Math.sign(x) : j % 2 ? 1 : -1
      node.position.x += side * (2.3 + (j % 4)) * u
      node.position.y += u * (4.1 + 1.3 * (j % 3) - 9.81 * u)
      node.position.z += sin(3.81 * j) * 5.2 * u
      node.rotation.x += u * (2.3 + (j % 4))
      node.rotation.z += side * u * (2.1 + (j % 3))
    }
  }
  m.root.updateWorldMatrix(true, true)
  art.core.setFromMatrixPosition(m.eye.matrixWorld)
  for (let j = 0; j < 2; j++) art.nozzles[j].setFromMatrixPosition(m.ports[j].matrixWorld)
  m.mesh.visible = fall < 1.43
  art.drive = rage
  art.fx.draw(art, g, t, charge)
}
