import { chibiHead } from './railPeople.js'
import { Batch, PI, T, clamp, beam, glow, group, place, vec } from './scene.js'
import { approachSeconds, exitSeconds, transferSeconds } from './railRescue.js'

const dark = 0x202335,
  gunmetal = 0x566373,
  ivory = 0xffecd0,
  amber = 0xffaa21,
  red = 0xe1311f
const sides = [-1, 1]
const unit = (t) => clamp(t, 0, 1)
const ease = (t) => t * t * (3 - 2 * t)

function survivor(root, paint) {
  const person = group(root)
  const suit = new Batch(),
    gear = new Batch()
  for (const s of sides) {
    gear.box(dark, s * 0.154, 0.31, 0, 0.24, 0.46, 0.29, s * 0.083)
    gear.ball(0x302a31, s * 0.18, 0.128, 0.05, 0.164, 0.13, 0.224)
    gear.bar(gunmetal, s * 0.15, 0.54, 0.19, s * 0.21, 0.98, 0.19, 0.076)
  }
  gear.box(0x4a3431, 0, 0.79, -0.193, 0.52, 0.62, 0.22)
  suit.ball(ivory, 0, 0.768, 0, 0.421, 0.382, 0.362)
  gear.box(dark, 0, 0.507, 0, 0.62, 0.12, 0.43)
  suit.box(ivory, 0, 1.052, 0, 0.88, 0.169, 0.71)
  gear.bar(gunmetal, -0.28, 0.985, 0, -0.469, 0.656, 0.134, 0.227)
  place(person, gear.build())
  place(person, suit.build(paint))
  const heads = ['kite', 'shield', 'salvo'].map((id) => ({
    id,
    mesh: place(person, chibiHead(new Batch(), id).build()),
  }))
  const arm = group(person, 0.319, 1.061, 0.12)
  const glove = new Batch()
  glove.bar(dark, 0, 0, 0, 0.16, 0.34, -0.16, 0.183)
  glove.bar(ivory, 0.16, 0.34, -0.16, 0.23, 0.66, -0.19, 0.165)
  glove.box(dark, 0.23, 0.7, -0.19, 0.19, 0.2, 0.2)
  place(arm, glove.build())
  const flare = place(
    arm,
    new Batch().cyl(0xff532c, 0, 0.88, 0, 0.062, 0.083, 0.32).build('light'),
    0.23,
    0,
    -0.19,
  )
  glow(flare, 0xff4811, 0, 1.04, 0, 1.36)
  return { person, arm, flare, heads }
}

export function recoveryTruck(scene) {
  const root = group(scene),
    truck = group(root),
    cab = group(truck)
  const paint = new T.MeshLambertMaterial({ color: amber }),
    chassis = new Batch(),
    panels = new Batch(),
    lamps = new Batch()
  chassis.box(dark, 0, 0.69, 0, 4.62, 0.49, 1.78).box(gunmetal, 0, 1, 0, 4.84, 0.19, 1.97)
  chassis.box(dark, 2.38, 0.83, 0, 0.28, 0.36, 2.23)
  chassis.box(ivory, 1.1, 1.52, 0, 2.28, 0.94, 1.92)
  chassis.box(dark, 1.01, 2.02, 0, 1.69, 0.99, 1.96)
  panels.box(ivory, 0.94, 2.56, 0, 1.95, 0.19, 2.08)
  panels.box(ivory, 1.24, 1.38, 0, 2.28, 0.64, 2.03)
  chassis.box(0x346170, 1.876, 2.06, 0, 0.12, 0.68, 1.79, 0.16)
  chassis.box(dark, 2.397, 1.39, 0, 0.13, 0.57, 1.07)
  for (let i = -2; i <= 2; i++) chassis.box(gunmetal, 2.47, 1.39, i * 0.18, 0.04, 0.45, 0.083)
  chassis.box(dark, 1.28, 2.7, 0, 0.27, 0.15, 1.59)
  chassis.bar(gunmetal, -2.14, 1.2, -0.63, -2.2, 3.35, -0.67, 0.055)
  panels.box(ivory, -2.54, 3.18, -0.67, 0.78, 0.36, 0.065, 0.09)
  for (const s of sides) {
    chassis.box(0x356275, 0.895, 2.056, s * 0.993, 1.347, 0.651, 0.058)
    chassis.box(0x87b9b8, 0.895, 2.24, s * 1.028, 1.25, 0.114, 0.028)
    chassis.box(dark, 0.74, 2.04, s * 1.035, 0.089, 0.69, 0.061)
    panels.box(ivory, -1.167, 1.34, 0.922 * s, 2.4, 0.51, 0.159)
    for (let i = 0; i < 4; i++)
      chassis.box(dark, -0.37 - i * 0.565, 1.331, s * 1.014, 0.18, 0.45, 0.029, -0.49)
    chassis.box(ivory, 0.85, 1.399, 1.029 * s, 0.45, 0.133, 0.05)
    chassis.box(ivory, 0.85, 1.399, 1.03 * s, 0.133, 0.448, 0.05)
    chassis.box(dark, -1.16, 1.07, s * 1.105, 2.59, 0.189, 0.28)
    chassis.cyl(dark, 0.016, 1.83, 0.837 * s, 0.099, 0.108, 1.85)
    lamps.box(0xfffcd3, 2.41, 1.47, 0.794 * s, 0.095, 0.33, 0.396)
    lamps.box(0xff2424, -2.445, 0.98, 0.79 * s, 0.09, 0.16, 0.253)
    lamps.box(s > 0 ? 0xff3f18 : 0x5cffff, 1.28, 2.82, 0.44 * s, 0.192, 0.131, 0.693)
    glow(cab, 0xffd685, 2.58, 1.45, 0.793 * s, 0.97, 0.8)
  }
  place(cab, chassis.build())
  place(cab, panels.build(paint))
  place(cab, lamps.build('light'))
  place(
    truck,
    new Batch().shade(0, 0, 3.66, 1.86, 0.084, 0.82).cast(0, 0, 2.21, 0.99, 1.54, 0.064, 0.33).build(),
  )
  const wheels = []
  for (const x of [-1.77, -0.42, 1.61]) {
    const wheel = new Batch()
    for (const s of sides) {
      wheel.cyl(0x171723, 0, 0, s * 0.996, 0.554, 0.554, 0.396, 12, 0, 0, PI / 2)
      wheel.cyl(gunmetal, 0, 0, s * 1.194, 0.315, 0.315, 0.067, 10, 0, 0, PI / 2)
      wheel.box(ivory, 0, 0, s * 1.234, 0.091, 0.532, 0.035)
      wheel.cyl(dark, 0, 0, s * 1.255, 0.14, 0.14, 0.05, 8, 0, 0, PI / 2)
    }
    wheels.push(place(truck, wheel.build(), x, 0.558, 0))
  }
  const light = glow(cab, 0xff7846, 1.3, 2.97, 0.41, 1.46)
  const ropes = sides.map((s) =>
    place(
      root,
      new T.Mesh(new T.BoxGeometry(), new T.MeshBasicMaterial({ color: s === 1 ? 0xffd469 : 0x1b2432 })),
    ),
  )
  const hook = place(
    root,
    new Batch().box(amber, 0, 0, 0, 0.58, 0.34, 0.31).box(dark, 0, 0.1, 0, 0.38, 0.32, 0.38).build(),
  )
  glow(hook, 0xa8ffe1, 0, 0, 0, 0.93)
  return {
    root,
    truck,
    cab,
    paint,
    wheels,
    ropes,
    hook,
    light,
    ...survivor(root, paint),
    from: vec(),
    to: vec(),
    tip: vec(),
    dust: 0,
    flame: vec(),
  }
}

export function updateTow(art, call, game, dt) {
  const { phase, age, person: spec } = call,
    v = game.view,
    t = v.clock
  const { truck, cab, light, person, arm, flare, from, to, tip, hook, ropes } = art
  const inbound = phase === 'approach' ? 1 - unit(age / approachSeconds) : 0
  const outbound = phase === 'aboard' || phase === 'lost' ? unit(age / exitSeconds) : 0
  const matching = 1 - inbound ** 2 - outbound ** 2
  const x = 1.81 + Math.sin(t * 2.7) * 0.49 - 27 * (1 - matching)
  const z = 5.21 + Math.sin(t * 1.76) * 0.32 + (1 - matching) * 1.83
  const bounce = Math.sin(game.scroll * 1.41) * 0.046
  truck.position.set(x, 0, z)
  cab.position.y = bounce
  light.material.opacity = 0.54 + Math.sin(t * 10) * 0.36
  art.paint.color.set(spec.color)
  for (const head of art.heads) head.mesh.visible = spec.id === head.id
  for (const wheel of art.wheels) wheel.rotation.z = -(game.scroll + x) / 0.554
  const towing = phase === 'transfer'
  const f = towing ? age / transferSeconds : 0
  const lifted = ease(unit((f - 0.195) / 0.76))
  const travel = unit(f / 0.192)
  const anchor = game.cars[Math.floor(game.cars.length / 2)]
  from.set((anchor.body || anchor.root).position.x, anchor.body ? 5.15 : 2.85, 1.06)
  to.set(x - 1.11, 3.49 + bounce, z)
  tip.copy(from).lerp(to, travel)
  for (const rope of ropes) {
    rope.visible = towing && travel > 0
    if (rope.visible) {
      beam(rope, from, tip, rope === ropes[0] ? 0.119 : 0.057)
      if (rope === ropes[1]) rope.position.y += 0.074
    }
  }
  hook.visible = towing
  hook.position.copy(tip).lerp(from, lifted)
  person.visible = phase !== 'aboard'
  person.position.copy(to).lerp(from, lifted)
  person.position.y -= 2.36 + 0.125 * Math.sin(PI * lifted)
  person.rotation.y = (v.camera.aspect < 1 ? 1.08 : 0.41) - 0.18 * lifted
  person.rotation.x = -0.19 - (towing ? 0.21 * Math.sin(PI * lifted) : 0)
  arm.rotation.z = towing ? -0.51 : -0.54 + 0.346 * Math.sin(t * 7)
  flare.visible = !towing
  art.dust -= dt
  if (art.dust <= 0) {
    art.dust = 0.073
    v.particle(x - 2.27, 0.414, z + 0.84, -game.velocity - 2, 1.3, 0, 0xc79973, 0.33, 0.62, 0, true)
    v.particle(x - 2.1, 1.23, z, -game.velocity - 1, 1.95, 0, 0x44343c, 0.27, 0.76, 0, true)
    if (person.visible && flare.visible) {
      art.flame.set(0, 1.07, 0)
      flare.localToWorld(art.flame)
      const p = art.flame
      v.particle(p.x, p.y, p.z, -game.velocity * 0.59, 1.08, 0, 0xff6027, 0.14, 0.44, 0, true)
    }
  }
}

export function scout(scene) {
  const root = group(scene),
    rotors = [],
    b = new Batch()
  b.ball(amber, 0, 0.043, 0, 0.69, 0.512, 0.59)
  b.ball(dark, 0.131, 0.079, 0.349, 0.483, 0.336, 0.298)
  b.box(dark, 0, -0.399, 0, 0.38, 0.22, 0.33)
  for (const s of sides) {
    b.ball(0x8cfafe, s * 0.175 + 0.139, 0.172, 0.618, 0.061, 0.092, 0.044)
    b.ball(dark, s * 0.262, -0.326, 0.28, 0.144, 0.171, 0.124)
  }
  for (const s of sides) {
    for (const j of sides) {
      const x = 0.66 * s,
        z = 0.65 * j
      b.bar(gunmetal, 0, 0, 0, x, 0.12, z, 0.15)
      b.cyl(amber, x, 0.14, z, 0.14, 0.12, 0.19)
      const blade = new Batch()
      blade.box(dark, 0, 0, 0, 0.91, 0.06, 0.113).box(ivory, 0.36, 0, 0, 0.138, 0.07, 0.131)
      const rotor = place(root, blade.build(), x, 0.301, z)
      rotor.userData.spin = s * j
      rotors.push(rotor)
    }
  }
  place(root, b.build())
  const smile = new Batch()
  for (const s of sides) smile.bar(0x88fcff, 0.125, 0.02, 0.657, 0.125 + s * 0.089, 0.067, 0.655, 0.038)
  place(root, smile.build('light'))
  glow(root, 0x71ffff, 0.19, 0.05, 0.61, 0.672, 0.42)
  return { root, rotors }
}

export function shieldBank(coach) {
  const plates = new Batch()
  for (const s of sides) {
    plates.box(dark, 0, 1.31, s * 1.22, 3.54, 0.47, 0.19)
    for (let i = -3; i <= 3; i++) plates.box(0x69f9ff, i * 0.48, 1.3, s * 1.33, 0.293, 0.311, 0.05, -0.36)
  }
  return place(coach, plates.build('light'))
}

export function launcher(scene, coach) {
  const rack = new Batch(),
    shots = []
  for (const side of sides) {
    const z = side * 0.612
    rack.box(dark, -1.45, 3.15, z, 0.687, 0.58, 0.55)
    rack.tube(red, -1.76, 3.17, z, -1.29, 3.69, z, 0.331, 0.321, 8)
    rack.tube(dark, -1.3, 3.68, z, -1.24, 3.75, z, 0.266, 0.266, 8)
    rack.tube(ivory, -1.41, 3.56, z, -1.37, 3.6, z, 0.351, 0.351, 8)
    const root = group(scene)
    const body = new Batch()
    body.tube(red, 0, 0, -0.54, 0, 0, 0.29, 0.13, 0.134)
    body.tube(ivory, 0, 0, 0.28, 0, 0, 0.644, 0.144, 0.012)
    body.box(gunmetal, 0, 0, -0.38, 0.483, 0.064, 0.26)
    place(root, body.build())
    place(root, new Batch().tube(0xffca57, 0, 0, -0.94, 0, 0, -0.52, 0.012, 0.137).build('light'))
    glow(root, 0xff6828, 0, 0, -0.76, 1.08)
    shots.push({ root, side, start: vec(), point: vec() })
  }
  return { mount: place(coach, rack.build()), shots }
}
