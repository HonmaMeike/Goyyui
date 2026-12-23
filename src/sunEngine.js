// Concentric bronze counter-rotors surround a floating, shielded red lens.
// The escort drones and the central engine use separately pooled models.
import { Batch, group, place, glow, PI, TAU, T, beam, vec } from './scene.js'
import { barrier } from './fleetRoutes.js'
import { wardenName } from './roadEvents.js'
const bronze = 0xb87a3d,
  rim = 0xffc763,
  red = 0xc33c27,
  iron = 0x342839,
  deep = 0x191a29
function dial(parent, radius, n, outer) {
  const rotor = group(parent),
    b = new Batch(),
    lit = new Batch()
  const z = outer ? 0 : 0.18
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n
    const block = (batch, color, d, w, h, depth, dz) =>
      batch.box(color, Math.cos(a) * d, Math.sin(a) * d, z + dz, h, w, depth, a)
    const length = 2 * radius * Math.tan(PI / n)
    block(b, iron, radius, length * 1.04, 0.21, 0.23, 0)
    block(b, i % 2 ? bronze : rim, radius, length * 0.96, 0.137, 0.261, 0.027)
    block(lit, outer ? 0xff9637 : 0xff5d2f, radius - 0.076, length * 0.97, 0.022, 0.03, 0.155)
    if (i % 2 === 0) block(b, bronze, radius + 0.117, length * 0.55, 0.116, 0.16, 0)
    if (outer && i % 3 === 0) {
      const size = i % 6 === 0 ? 0.52 : 0.32
      b.tube(
        iron,
        radius * Math.cos(a),
        radius * Math.sin(a),
        0,
        (radius + size) * Math.cos(a),
        (radius + size) * Math.sin(a),
        0.035,
        0.112,
        0.006,
        5,
      )
      block(b, red, radius + 0.013, 0.129, 0.185, 0.092, 0.159)
      block(lit, 0xffdb63, radius, 0.06, 0.122, 0.034, 0.217)
    }
  }
  rotor.add(b.build(), lit.build('light'))
  return rotor
}
function lens(root) {
  const b = new Batch(),
    li = new Batch()
  b.cyl(iron, 0, 0, 0.03, 0.55, 0.49, 0.5, 12, 0, 0, PI / 2)
  b.cyl(bronze, 0, 0, 0.284, 0.45, 0.5, 0.12, 12, 0, 0, PI / 2)
  b.cyl(deep, 0, 0, 0.354, 0.387, 0.391, 0.08, 12, 0, 0, PI / 2)
  for (const z of [-1, 1]) {
    li.rock(0xfb3019, 0, 0, z * 0.353, 0.357, 0.36, 0.19)
    li.rock(0xff9f35, 0, 0, z * 0.412, 0.234, 0.316, 0.175)
    li.rock(0xffffd6, 0, 0, z * 0.5, 0.098, 0.253, 0.122)
  }
  root.add(b.build(), li.build('light'))
  return glow(root, 0xff5620, 0, 0, 0.52, 2.1, 0.86)
}
export function machineSun(parent, escort) {
  const root = group(parent),
    torso = group(root),
    b = new Batch(),
    l = new Batch()
  const eye = lens(torso)
  const outer = dial(torso, escort ? 0.62 : 1.04, escort ? 12 : 24, !escort)
  if (escort) {
    for (let i = 0; i < 4; i++) {
      const x = 0.49 + i * 0.32,
        y = 0.52 + i * 0.174
      b.bar(bronze, x, y, -0.066, x + 0.39, y + 0.21, -0.066, 0.15, 0.23)
      b.tube(i % 2 ? bronze : rim, x + 0.14, y, 0.04, x - 0.09, y - (1.4 - i * 0.154), 0.038, 0.226, 0.025, 4)
      l.bar(0xffcb49, x + 0.14, y, 0.18, x + 0.018, y - 0.59, 0.11, 0.064)
    }
    const cable = place(
      root,
      new T.Mesh(
        new T.BoxGeometry(),
        new T.MeshBasicMaterial({ color: 0xff9b39, opacity: 0.75, transparent: true, depthWrite: false }),
      ),
    )
    torso.add(b.build(), l.build('light'))
    return { root, torso, eye, outer, cable, limbs: [] }
  }
  const inner = dial(torso, 0.68, 18, false)
  for (let i = 0; i < 8; i++) {
    const a = (i * PI) / 4
    b.bar(iron, 0, 0, -0.16, Math.cos(a), Math.sin(a), -0.16, 0.18, 0.108)
    b.bar(bronze, 0, 0, -0.08, Math.cos(a), Math.sin(a), -0.08, 0.067, 0.117)
    if (i % 2 === 0) {
      b.rock(red, Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.24, 0.21, 0.21, 0.125)
      l.bar(0xff4832, 0, 0, 0.34, Math.cos(a) * 0.71, Math.sin(a) * 0.71, 0.042, 0.062)
    }
  }
  const shield = new Batch(),
    warn = new Batch()
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    shield.box(i % 2 ? 0xf9df94 : 0x79eaff, 1.34 * Math.cos(a), 1.34 * Math.sin(a), 0, 0.031, 0.2, 0.04, a)
    warn.box(0xff2e1b, Math.cos(a), 0, Math.sin(a), 0.1, 0.044, 0.138, 0, -a)
  }
  torso.add(b.build(), l.build('light'))
  const field = place(torso, shield.build('light'))
  const warning = place(root, warn.build('light'), 0, -1.34, 0)
  return { root, torso, limbs: [], eye, outer, inner, field, warning }
}
const origin = vec(),
  endpoint = vec()
export function spinSun(b, e, m, still) {
  const tick = still ? 0 : e.age
  m.root.position.set(e.x, e.y, e.z)
  m.root.rotation.y = 0
  m.torso.rotation.set(-0.42, 0.19, 0)
  m.torso.position.y = 0
  m.eye.scale.setScalar((e.mark ? 3.5 : 2) + Math.sin(tick * 5) * 0.24 + e.flash * 3)
  m.outer.rotation.z = tick * (e.phase === 2 ? 1.31 : 0.56)
  if (e.wing) {
    const w = b.enemies.find((a) => a.warden && a.hp > 0)
    m.torso.scale.x = e.wing
    m.torso.rotation.z = Math.sin(tick * 5) * 0.117
    m.cable.visible = !!w
    if (w) {
      endpoint.set(w.x, w.y, w.z).sub(m.root.position).divideScalar(m.root.scale.x)
      beam(m.cable, origin, endpoint, 0.047)
    }
    return '翼卫'
  }
  const shield = barrier(b, e)
  m.inner.rotation.z = -tick * (e.phase === 2 ? 1.45 : 0.88)
  m.field.visible = shield > 0
  m.field.rotation.z = tick * 1.4
  m.warning.visible = e.mark
  m.warning.rotation.y = tick * 2
  m.warning.scale.setScalar(0.91 + 0.42 * e.wait)
  if (e.mark) return '日轮重击 · ' + Math.ceil(e.wait * 10) / 10 + ' 秒'
  if (shield) return '日轮护盾 · 先击破翼卫'
  return wardenName + (e.phase === 2 ? ' · 过载' : '')
}
