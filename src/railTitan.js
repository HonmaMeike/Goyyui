import { Batch, PI, place, group, glow, mix, clamp, vec, rand } from './scene.js'
import { uniforms } from './railJourney.js'
const sides = [-1, 1]
const dark = 0x1d1b2d,
  edge = 0xdb773f,
  shell = 0x5b3850,
  tooth = 0xffdfb8

// A moving siege beetle. The mouth faces the train (+z). Armour plates slide
// back as the cannon warms up, exposing the energy chamber for a countershot.
export function titan(scene) {
  const root = group(scene),
    body = group(root)
  const hull = new Batch(),
    fire = new Batch()
  hull.shade(0, 0, 8.3, 5, 0.025, 0.86)
  hull.rock(dark, 0, 1.87, -0.43, 4.88, 1.93, 3.28)
  hull.ball(shell, 0, 2.77, -0.88, 4.33, 1.65, 2.91)
  hull.cyl(dark, 0, 2.65, 0.54, 2.27, 2.5, 2.09, 12, 0, 0, PI / 2)
  hull.cyl(edge, 0, 2.65, 1.62, 2.28, 2.29, 0.23, 12, 0, 0, PI / 2)
  hull.cyl(0x392842, 0, 2.65, 1.79, 2.05, 2.05, 0.31, 12, 0, 0, PI / 2)
  hull.cyl(dark, 0, 2.65, 1.97, 1.22, 1.6, 0.43, 10, 0, 0, PI / 2)
  for (let j = 0; j < 12; j++) {
    const a = (PI * j) / 6,
      x = Math.cos(a),
      y = Math.sin(a)
    fire.box(0xff662c, x * 1.77, 2.65 + y * 1.77, 2.04, 0.51, 0.23, 0.16, a)
    hull.tube(tooth, x * 2.2, 2.65 + y * 2.2, 1.71, x * 1.45, 2.65 + y * 1.45, 2.59, 0.19, 0.019)
  }
  for (let s of sides) {
    hull.rock(0x764152, s * 3.59, 2.29, -0.11, 2.41, 1.45, 2.14, 0.24 * s)
    hull.rock(0x6c3947, s * 4.19, 1.5, 0, 1.62, 0.98, 1.75, -0.2 * s)
    hull.tube(dark, s * 3.67, 3.33, -0.82, s * 4.73, 5.15, -1.61, 0.44, 0.29, 7)
    hull.tube(tooth, s * 4.73, 5.15, -1.61, s * 4.06, 5.91, -1.92, 0.31, 0.014, 7)
    fire.box(0xff523e, s * 3.61, 2.9, 1.41, 1.25, 0.18, 0.34, 0.09 * s)
    for (let i = 0; i < 3; i++) {
      const x = s * (2.28 + i * 0.89),
        h = 4.36 - i * 0.29
      hull.cyl(dark, x, h, -1.65, 0.46, 0.55, 1.35, 8)
      hull.cyl(edge, x, h + 0.57, -1.65, 0.52, 0.52, 0.18, 8)
      fire.cyl(0xff5a28, x, h + 0.69, -1.65, 0.38, 0.4, 0.08, 8)
      hull.box(dark, s * (3 + i * 0.38), 1.9, 1.91, 0.23, 0.72, 0.15, s * 0.3)
      fire.rock(0xff853e, s * (3 + i * 0.38), 1.9, 2.001, 0.07, 0.25, 0.13, s * 0.3)
    }
  }
  for (let j = 0; j < 4; j++) {
    const z = -1.56 - j * 0.91
    hull.rock(0x8d4452, 0, 3.41 - j * 0.4, z, 2.05, 1.02, 1.2, -0.05, 0, 0.25)
    hull.tube(edge, 0, 3.69 - j * 0.4, z, 0, 5.96 - j * 0.65, z - 0.68, 0.53, 0.038)
  }
  place(body, hull.build())
  place(body, fire.build('light'))
  const maw = new Batch()
  maw.ball(0xff5325, 0, 0, 0, 1.27, 1.28, 1.38)
  maw.rock(0xffdd87, 0, 0.29, 0.51, 0.85, 0.87, 0.97)
  maw.rock(0xfff6bf, 0, 0.45, 0.93, 0.46, 0.44, 0.68)
  const core = place(body, maw.build('light'), 0, 2.65, 1.95)
  const aura = glow(body, 0xff5127, 0, 3.21, 3.41, 4.8)
  const lids = [],
    limbs = [],
    pincers = []
  for (let s of sides) {
    const lid = new Batch()
    lid.rock(shell, s * 0.54, 2.93, 1.43, 1.27, 2.52, 2.25, 0.11 * s)
    lid.box(0xa04b31, s * 0.26, 3.52, 3.08, 0.52, 1.19, 0.73, 0.13 * s)
    for (let k = 0; k < 3; k++) lid.box(edge, s * 0.91, 3.48 - k * 0.45, 3, 0.46, 0.11, 0.56, s * 0.25)
    lids.push(place(body, lid.build()))
    const claw = new Batch()
    claw.tube(0x392333, 0, 0, 0, s * 1.22, 0.62, 1.45, 0.83, 0.52)
    claw.tube(edge, s * 1.22, 0.62, 1.45, s * 0.86, 0.81, 2.23, 0.58, 0.39)
    claw.tube(tooth, s * 0.86, 0.81, 2.23, -s * 0.45, 0.43, 2.93, 0.42, 0.03)
    claw.tube(tooth, s * 0.76, 0.63, 1.97, s * 0.03, 0.64, 2.02, 0.35, 0.03)
    pincers.push(place(body, claw.build(), s * 3.73, 1.23, 0.36))
    for (let i = 0; i < 3; i++) {
      const leg = new Batch()
      const z = 1.16 - i * 1.19
      leg.tube(dark, 0, 0, 0, 1.28 * s, 1.1, z, 0.46, 0.54)
      leg.rock(0x8d4351, s * 1.28, 1.1, z, 0.96, 0.76, 0.86)
      leg.tube(shell, 1.28 * s, 1.1, z, 2.43 * s, 0.44, z * 1.61, 0.61, 0.29)
      leg.tube(edge, 2.43 * s, 0.44, z * 1.61, 2.71 * s, -1.18, z * 1.91, 0.35, 0.13)
      leg.tube(tooth, 2.71 * s, -1.18, z * 1.91, 2.56 * s, -1.83, z * 2.07, 0.21, 0.031)
      limbs.push(place(root, leg.build(), s * (3.47 + (i % 2) * 0.41), 1.82, z))
    }
  }
  return { root, body, lids, limbs, core, aura, pincers }
}

export function animateTitan(e, v, dt) {
  const { root, body, lids, limbs, pincers, core, aura } = e.model
  const f = e.windup > 0 ? 1 - e.windup / 4 : 0
  root.position.set(e.x, e.ouch * 0.24, e.z)
  root.rotation.y = Math.sin(e.t * 0.87) * 0.15 + (v.camera.aspect < 1 ? 0.36 : 0)
  const fall = e.stun > 0 ? Math.min(1, e.stun * 2) : 0
  body.position.y = Math.sin(e.t * 3.46) * 0.145 - 0.48 * fall
  body.rotation.x = f * 0.21 - fall * 0.11
  core.scale.setScalar(0.82 + Math.sin(e.t * 9) * 0.071 + f * 0.46)
  aura.scale.setScalar(4.6 + f * 8)
  aura.material.opacity = (0.39 + 0.44 * f) * (0.81 + 0.18 * Math.cos(e.t * 17))
  for (let i = 0; i < 2; i++) {
    const s = sides[i]
    lids[i].position.x = s * (0.54 + Math.min(1, 4.3 * f) * 1.77 + fall * 1.9)
    pincers[i].rotation.y = s * (0.16 + Math.sin(e.t * 3.6 + i) * 0.14 + f * 0.47)
    pincers[i].rotation.x = Math.cos(e.t * 5.2) * 0.15 - f * 0.68
  }
  for (let i = 0; i < limbs.length; i++) {
    const phase = i * 3 + e.t * 6.32
    limbs[i].rotation.y = Math.cos(phase) * 0.184
    limbs[i].rotation.z = Math.sin(phase) * 0.058
    limbs[i].position.y = 1.78 + 0.29 * Math.abs(Math.sin(phase))
  }
  if (dt > 0 && e.puff <= 0) {
    e.puff = 0.083
    for (const s of sides) {
      const x = e.x + s * 2.27
      v.particle(x, 5.31, e.z - 1.53, -3.3, 2, 0.14, 0x483c4d, 0.49, 0.97, 0, true)
      if (f > 0.15) {
        const x1 = rand(-2.3, 2.3),
          z = rand(-1, 2.64)
        v.particle(e.x + x1, 5.3, e.z + 2 + z, -x1 * 2, -3.6, -z * 2, 0xffab42, 0.183, 0.46)
      }
    }
  }
}

export function arcCoil(parent) {
  const tower = new Batch(),
    bands = new Batch()
  tower.box(dark, 0, 2.87, 0, 0.97, 0.32, 1.54)
  for (let i = 0; i < 3; i++) {
    tower.cyl(0x303747, 0, 3.22 + i * 0.25, 0, 0.39, 0.44, 0.19, 7)
    bands.cyl(0x7bf7fb, 0, 3.36 + i * 0.25, 0, 0.32, 0.36, 0.115, 7)
  }
  tower.cyl(0x495467, 0, 3.93, 0, 0.24, 0.42, 0.17, 8)
  tower.rock(0x3c5663, 0, 4.26, 0, 0.3, 0.35, 0.3)
  bands.rock(0xa8faff, 0, 4.26, 0, 0.36, 0.41, 0.36)
  place(parent, tower.build())
  const glowCore = place(parent, bands.build('light'))
  const light = glow(parent, 0x4eeeff, 0, 4.3, 0, 2.6, 0.52)
  const beacon = new Batch()
  for (const side of sides) {
    beacon.box(0xffcc47, 1.1 * side, 3.21, 0, 0.62, 0.16, 1.24)
    beacon.cyl(0xffdd65, 1.1 * side, 3.51, 0, 0.19, 0.24, 0.61)
    beacon.ball(0xffef99, 1.1 * side, 3.91, 0, 0.33, 0.32, 0.31)
  }
  const beaconRack = place(parent, beacon.build('light'))
  for (const side of sides) glow(beaconRack, 0xff9f0a, 1.1 * side, 3.95, 0, 2.56, 0.76)
  const uniformLights = uniforms.map(({ ink }) => {
    const lamps = []
    for (let i = 0; i < 6; i++) {
      const b = new Batch()
      const x = 1.54 - (i % 3) * 0.43,
        z = i < 3 ? 1.04 : -1.04
      b.box(ink, x, 2.86, z, 0.33, 0.26, 0.194)
      lamps.push(place(parent, b.build('light')))
    }
    return lamps
  })
  return (charge, t, jobs, beacon) => {
    beaconRack.visible = !!beacon
    light.material.opacity = charge >= 100 ? 0.77 + Math.cos(t * 8) * 0.21 : charge * 0.0038
    glowCore.visible = charge > 12
    for (let i = 0; i < 3; i++) uniformLights[i].forEach((obj, j) => (obj.visible = jobs[j] === i))
  }
}

// Fast temporary stroke segments, batched through the common scene effect pool.
export function lightning(v, a, b, color = 0x95ffff) {
  const n = clamp(Math.floor(a.distanceTo(b) / 1.3), 3, 11)
  let old = a
  for (let j = 1; j <= n; j++) {
    const p =
      j === n
        ? b
        : vec(
            mix(a.x, b.x, j / n) + rand(-0.38, 0.38),
            mix(a.y, b.y, j / n) + rand(-0.55, 0.55),
            mix(a.z, b.z, j / n) + rand(-0.56, 0.56),
          )
    v.streak(old, p, color, 0.149, 0.289)
    old = p
  }
  v.burst(b.x, b.y, b.z, color, 9, 0.89)
}
