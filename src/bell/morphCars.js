import {
  pivot,
  both,
  iron,
  coal,
  steel,
  chrome,
  gold,
  ivory,
  white,
  cyan,
  amber,
  lamp,
  ease,
} from './morphForge.js'
import { colors, cells, drone } from './morphHeads.js'

const { PI, cos, sin } = Math
const green = lamp(0x73ffce),
  purple = lamp(0xdf99ff),
  lime = lamp(0xcaff42),
  pink = lamp(0xff9fd4)
const ember = lamp(0xff5919),
  redTip = 0xfe4324
const finish = {
  guard: [0xc5602a, amber],
  sky: [0xd04978, pink],
  silo: [0xd83c1d, amber],
  carrier: [0x0a958d, green],
  maglev: [0x375dc5, cyan],
  sprayer: [0xe35c25, ember],
  arcCar: [0x883bb5, purple],
  zenith: [0x108e99, cyan],
  cargo: [0xba7245, amber],
  forge: [0xc94822, ember],
  frost: [0x5897a8, cyan],
  volt: [0x8049b7, purple],
  aegis: [0x29579c, cyan],
  medic: [0x159672, green],
  reactor: [0x395e93, cyan],
  biolab: [0x84b431, lime],
  radar: [0xdf7830, cyan],
  hauler: [0xb46c23, amber],
}

// The +Z side deploys the equipment cradle. -Z faces the lit concourse.
// Two pin joints and a variable-length ram keep the pads horizontal and
// the piston aligned throughout deployment, in both directions.
function landingGear(f, base, s, x, color, cell) {
  const strut = pivot(base, x, 1.42, s * 1.26)
  const pad = pivot(base, x)
  f.on(strut)
  f.box(steel, 0, 0, 0.5, 0.24, 0.24, 0.99)
  f.box(iron, 0, 0, 0.27, 0.43, 0.41, 0.65)
  f.box(color, 0, 0.19, 0.27, 0.44, 0.14, 0.59)
  f.box(gold, 0, 0, 0.59, 0.49, 0.45, 0.109)
  f.box(cell, 0, 0.271, 0.33, 0.19, 0.021, 0.32)
  if (!f.lite) {
    f.tube(chrome, 0.22, 0.02, 0, 0.22, 0.02, 0.97, 0.057, 0.061, 6)
    f.tube(chrome, -0.22, 0.02, 0, -0.22, 0.02, 0.97, 0.057, 0.061, 6)
  }
  f.on(pad)
  f.plate(iron, 0, 0.105, 0, 0.79, 0.21, 0.66)
  f.box(gold, 0, 0.235, 0, 0.67, 0.111, 0.55)
  f.box(steel, 0, 0.327, 0, 0.58, 0.142, 0.38)
  f.box(cell, 0, 0.162, s * 0.34, 0.34, 0.065, 0.028)
  if (!f.lite) {
    for (const j of both) f.box(coal, j * 0.21, 0.245, 0, 0.084, 0.111, 0.57, -0.38)
    f.tube(iron, -0.31, 0.392, 0, 0.31, 0.392, 0, 0.144, 0.144, 8)
    f.tube(chrome, -0.33, 0.392, 0, 0.33, 0.392, 0, 0.077, 0.077, 6)
  }
  f.steps.push((a) => {
    const out = ease(0.03, 0.55, a)
    const down = ease(0.21, 0.84, a)
    const run = 0.09 + 0.87 * out
    pad.position.y = 1.012 - 0.997 * down
    pad.position.z = s * (1.26 + run)
    const rise = 1.42 - pad.position.y - 0.392
    strut.rotation.set(Math.atan2(rise, run), s > 0 ? 0 : PI, 0, 'YXZ')
    strut.scale.z = Math.hypot(rise, run)
  })
}

// Dock coordinates agreed with the station. The handrail lights and
// anti-slip ribs travel with the ramp, so the walkable top face ends at
// (y=.15,z=-3.8) and (y=1,z=-1.43), not the centre of the mesh.
function gangway(f, base, color, cell) {
  const door = pivot(base)
  f.on(door)
  f.plate(steel, 0, 1.68, -1.72, 1.89, 1.76, 0.26)
  f.box(coal, 0, 1.67, -1.865, 1.35, 1.55, 0.078)
  f.box(iron, 0, 2.456, -1.916, 1.77, 0.228, 0.19)
  f.box(white, 0, 2.446, -2.02, 0.89, 0.098, 0.043)
  f.box(steel, 0, 1.019, -1.919, 1.318, 0.137, 0.296)
  if (!f.lite) {
    f.box(iron, 0, 1.31, -1.91, 1.32, 0.519, 0.044)
    for (const j of both) {
      f.box(steel, j * 0.56, 1.713, -1.912, 0.097, 1.191, 0.039)
      f.box(amber, j * 0.56, 1.68, -1.936, 0.041, 0.64, 0.019)
    }
  }
  f.glow(white, 0, 2.43, -2.06, 0.53, 0.34)
  for (const j of both) {
    const leaf = pivot(door)
    f.on(leaf)
    f.plate(iron, 0, 1.63, -1.96, 0.71, 1.43, 0.19)
    f.box(color, 0, 1.63, -2.063, 0.581, 1.29, 0.066)
    f.box(coal, 0, 1.94, -2.105, 0.431, 0.389, 0.045)
    f.box(cell, 0, 1.94, -2.138, 0.327, 0.245, 0.037)
    f.box(green, -0.304 * j, 1.53, -2.12, 0.061, 0.91, 0.051)
    if (!f.lite) for (let k = 0; k < 3; k++) f.box(iron, 0, 1.14 + k * 0.116, -2.107, 0.39, 0.052, 0.047)
    f.steps.push((a) => (leaf.position.x = j * (0.348 + 0.696 * ease(0.37, 0.89, a))))
  }
  const ramp = pivot(door, 0, 1, -1.43)
  f.on(ramp)
  const len = Math.hypot(2.37, 0.85)
  f.box(steel, 0, -0.096, -len / 2, 1.48, 0.192, len)
  f.box(iron, 0, -0.032, -len * 0.52, 1.21, 0.077, len * 0.93)
  for (const j of both) {
    f.box(gold, 0.67 * j, 0.046, -len * 0.5, 0.127, 0.121, len)
    f.box(cell, 0.67 * j, 0.113, -len * 0.52, 0.067, 0.027, len * 0.76)
    f.box(iron, 0.67 * j, 0.11, -len * 0.94, 0.149, 0.091, 0.22)
    f.box(white, 0.67 * j, 0.153, -len * 0.94, 0.121, 0.039, 0.15)
    for (let k = 0; k < 2; k++)
      f.box(amber, 0.173 * j, 0.024, -1.43 - k * 0.25, 0.365, 0.038, 0.077, 0, j * 0.42)
  }
  if (!f.lite) {
    for (let j = 0; j < 8; j++) f.box(steel, 0, 0.018, -0.61 - j * 0.248, 1.15, 0.031, 0.056)
  }
  f.steps.push((a) => {
    door.position.z = 0.86 * (1 - ease(0.04, 0.39, a))
    ramp.scale.z = 0.04 + 0.96 * ease(0.28, 0.96, a)
    ramp.rotation.x = -Math.atan2(0.85, 2.37) * ease(0.35, 0.94, a)
  })
}

function cradle(f, base, color, cell, isEngine) {
  const slide = pivot(base)
  const hinge = pivot(slide, 0, 0, 0.32)
  f.on(slide)
  f.box(iron, 0, -0.14, -0.28, 3.82, 0.27, 1.25)
  f.box(steel, 0, -0.036, -0.28, 3.57, 0.084, 1.3)
  // Hinged lid shields the inboard half of the slide. It also clears
  // tall stock fuses on late-generation combat chassis.
  f.box(iron, 0, 0.039, -0.338, 3.59, 0.133, 0.439)
  f.box(color, 0, 0.094, -0.334, 3.48, 0.081, 0.257)
  if (!f.lite)
    for (const j of both) {
      f.box(gold, j * 1.54, 0.038, -0.333, 0.124, 0.253, 0.522)
      f.box(coal, j * 0.38, 0.102, -0.314, 0.088, 0.1, 0.299)
    }
  for (const j of both) {
    f.box(color, j * 1.62, -0.219, -0.25, 0.53, 0.32, 1.44)
    f.box(coal, j * 1.62, -0.203, 0.479, 0.46, 0.21, 0.087)
    f.box(cell, j * 1.62, -0.191, 0.531, 0.33, 0.099, 0.041)
  }
  f.on(hinge)
  f.plate(iron, 0, -0.356, 0, 2.68, 0.87, 0.22)
  f.plate(color, 0, -0.316, 0.113, 2.51, 0.68, 0.12)
  f.plate(coal, 0, -0.302, 0.191, 1.11, 0.46, 0.09)
  f.box(steel, 0, -0.689, 0.094, 1.612, 0.091, 0.199)
  if (!f.lite)
    for (const j of both) {
      f.disk(chrome, j * 0.54, -0.639, 0.205, 0.065, 0.049, 6)
    }
  for (const j of both) {
    f.box(gold, j * 0.702, -0.318, 0.19, 0.12, 0.63, 0.103, j * 0.27)
    if (!f.lite)
      for (let i = 0; i < 3; i++) {
        f.box(iron, j * (0.85 + 0.154 * i), -0.28, 0.18, 0.093, 0.385, 0.107, j * 0.27)
      }
    f.box(cell, 0.191 * j, -0.313, 0.245, 0.39, 0.091, 0.04, j * 0.41)
  }
  f.steps.push((a) => {
    const u = ease(0.09, 0.59, a)
    slide.position.set(0, 1.03 + (isEngine ? 0.52 : 0.75) * u, 1.04 + 1.07 * u)
    hinge.rotation.x = 1.37 - 1.66 * ease(0.34, 0.81, a)
  })
  return slide
}

function engineApron(f, slide, color, cell) {
  f.on(slide)
  for (const j of both) {
    f.plate(iron, j * 0.814, 0.215, 0, 1.52, 0.45, 0.56)
    f.box(color, j * 0.814, 0.236, 0.289, 1.33, 0.28, 0.088)
    f.disk(gold, j * 0.814, 0.221, 0.36, 0.211, 0.11, 8)
    f.disk(cell, j * 0.814, 0.221, 0.42, 0.115, 0.051, 6)
  }
}

// Military modules. Their lids and mounts stay below the stock weapon's
// traverse; the two high defensive guns cover the open-water side.
function interceptor(f, tray, color, cell, flak) {
  const turret = pivot(tray, 0, 0.19, 0.27)
  f.on(tray)
  f.tube(iron, 0, 0, 0.25, 0, 0.24, 0.25, 0.57, 0.5, 10)
  for (const j of both) {
    f.plate(color, j * 1.32, 0.33, 0.15, 0.85, 0.81, 0.69, j * -0.18)
    f.plate(iron, j * 1.32, 0.33, 0.53, 0.65, 0.61, 0.13, j * -0.18)
    for (let k = -1; k <= 1; k++) f.box(cell, j * 1.33 + k * 0.15, 0.33, 0.607, 0.072, 0.33, 0.037, 0.21)
  }
  f.on(turret)
  f.plate(color, 0, 0.39, 0, 1.29, 0.74, 0.83)
  f.box(iron, 0, 0.74, 0, 0.75, 0.139, 0.72)
  f.box(cell, 0, 0.714, 0.387, 0.54, 0.109, 0.073)
  const barrel = pivot(turret, 0, 0.33, 0.29)
  f.on(barrel)
  for (const j of both) {
    const x = j * 0.34,
      len = flak ? 1.5 : 1
    f.disk(iron, x, 0, 0.23, 0.26, 0.58, 8)
    f.disk(steel, x, 0, len * 0.48, 0.147, len, 8)
    f.disk(gold, x, 0, len * 0.78, 0.18, 0.153, 8)
    f.disk(coal, x, 0, len, 0.19, 0.27, 8)
    f.disk(cell, x, 0, len + 0.143, 0.11, 0.038, 6)
  }
  f.steps.push((a, t) => {
    turret.rotation.y = 0.36 + 0.48 * sin(t * 0.83)
    turret.scale.y = 0.11 + 0.89 * ease(0.44, 0.89, a)
    barrel.rotation.x = -0.21 - (flak ? 0.74 : 0.014) * ease(0.52, 1, a)
  })
}

function silo(f, tray, color, cell) {
  f.on(tray)
  f.plate(iron, 0, 0.27, 0, 3.51, 0.73, 1.06)
  f.box(color, 0, 0.21, 0.49, 3.18, 0.47, 0.18)
  for (let i = 0; i < 4; i++) {
    const x = i * 0.828 - 1.242
    f.on(tray)
    f.tube(gold, x, 0.61, 0, x, 0.711, 0, 0.409, 0.39, 8)
    f.tube(coal, x, 0.69, 0, x, 0.75, 0, 0.338, 0.327, 8)
    f.box(iron, x, 0.2, 0.58, 0.62, 0.36, 0.081)
    f.box(cell, x, 0.21, 0.632, 0.43, 0.117, 0.035)
    const lid = pivot(tray, x, 0.73, 0.5)
    f.on(lid)
    f.plate(color, 0, 0, -0.45, 0.757, 0.96, 0.12, 0, 0, -PI / 2)
    f.box(iron, 0, 0.064, -0.45, 0.59, 0.071, 0.72)
    for (const j of both) f.box(amber, j * 0.123, 0.111, -0.45, 0.13, 0.031, 0.61, 0, -0.31)
    const rocket = pivot(tray, x, 0.71, 0)
    f.on(rocket)
    f.tube(ivory, 0, -0.81, 0, 0, 0.12, 0, 0.241)
    f.tube(redTip, 0, 0.11, 0, 0, 0.54, 0, 0.25, 0.044)
    f.tube(iron, 0, -0.14, 0, 0, 0.014, 0, 0.251)
    f.steps.push((a) => {
      lid.rotation.x = 2.23 * ease(0.28 + i * 0.066, 0.68 + i * 0.051, a)
      rocket.position.y = 0.15 + (i % 2 ? 0.82 : 1.09) * ease(0.59 + i * 0.041, 0.93 + i * 0.023, a)
    })
  }
}

function carrier(f, tray, color, cell) {
  f.on(tray)
  f.plate(color, 0, 0.119, 0.29, 3.95, 1.59, 0.28, 0, 0, -PI / 2)
  f.box(iron, 0, 0.254, 0.29, 3.4, 0.071, 1.43)
  for (const j of both) {
    f.box(cell, 0, 0.304, 0.29 + j * 0.6, 3.2, 0.051, 0.076)
    f.hoop(white, 'y', j * 0.85, 0.305, 0.29, 0.437, 0.08, 0.034, 8)
    const craft = drone(f, tray, color, cell, 0.78)
    f.steps.push((a, t) => {
      const u = ease(0.53, 0.99, a)
      const p = t * 1.59 + j * PI
      craft.position.set(
        j * 0.85 + 0.32 * sin(p) * u,
        0.49 + u * (1.29 - j * 0.37 + 0.24 * cos(p)),
        0.29 + u * (0.87 + 0.46 * sin(p)),
      )
      craft.rotation.set(0.14 * cos(p) * u, -0.86 * u + 0.37 * sin(p), -0.14 * sin(p) * u)
    })
    f.on(tray)
  }
}

function rails(f, tray, color, cell) {
  const gun = pivot(tray, 0, 0.56, 0.421)
  f.on(tray)
  f.tube(iron, 0, 0, 0.32, 0, 0.36, 0.32, 0.59, 0.44)
  f.on(gun)
  f.plate(color, -0.83, 0, 0, 1.57, 0.76, 0.88)
  for (let i = 0; i < 4; i++) {
    f.box(iron, -1.27 + i * 0.31, 0, 0.44, 0.19, 0.58, 0.127, -0.21)
    f.box(amber, -1.27 + i * 0.31, 0, 0.51, 0.1, 0.36, 0.05, -0.21)
  }
  f.tube(cell, -0.31, 0, 0, 1.81, 0, 0, 0.121)
  for (const j of both) {
    f.box(iron, 0.96, j * 0.241, 0, 2.14, 0.232, 0.63)
    f.box(steel, 0.94, j * 0.317, 0, 1.94, 0.13, 0.38)
    f.box(color, 1.75, j * 0.244, 0, 0.45, 0.269, 0.689)
    f.box(cell, 0.69, j * 0.24, 0.317, 1.34, 0.068, 0.042)
  }
  f.glow(cell, 1.94, 0, 0, 0.54)
  f.steps.push((a, t) => {
    gun.rotation.y = -0.39 * ease(0.42, 0.9, a) + 0.11 * sin(0.94 * t)
    gun.rotation.z = 0.121
  })
}

function nozzles(f, tray, color, cell) {
  for (const j of both) {
    const jet = pivot(tray, j * 0.87, 0.33, 0.27)
    f.on(jet)
    f.plate(color, 0, 0, 0, 1.34, 0.85, 0.89)
    f.disk(iron, 0, 0, 0.46, 0.49, 0.32, 10)
    f.tube(steel, 0, 0, 0.62, 0, 0, 0.99, 0.42, 0.28)
    f.disk(gold, 0, 0, 0.85, 0.374, 0.134, 10)
    f.disk(coal, 0, 0, 0.97, 0.26, 0.094, 10)
    f.disk(cell, 0, 0, 1.03, 0.172, 0.036, 8)
    f.glow(cell, 0, 0, 1.07, 0.59)
    f.box(coal, 0, 0.431, 0, 0.71, 0.08, 0.56)
    for (let i = -1; i <= 1; i++) f.box(cell, 0.203 * i, 0.48, 0, 0.091, 0.059, 0.41)
    f.steps.push((a, t) => {
      jet.rotation.x = 0.83 - ease(0.36, 0.79, a) * 1.07
      jet.rotation.y = j * (0.29 + 0.14 * cos(t * 1.8))
    })
  }
}

function arc(f, tray, color, cell) {
  for (const j of both) {
    const pole = pivot(tray, 1.14 * j, 0.07, 0.21)
    f.on(pole)
    f.tube(iron, 0, 0, 0, 0, 1.33, 0, 0.37, 0.19)
    for (let i = 0; i < 3; i++) {
      const y = 0.13 + i * 0.28
      f.tube(color, 0, y, 0, 0, y + 0.14, 0, 0.47, 0.41)
      f.tube(cell, 0, y + 0.14, 0, 0, y + 0.227, 0, 0.35, 0.29)
    }
    f.tube(gold, 0, 0.98, 0, 0, 1.2, 0, 0.4, 0.36)
    f.shard(cell, 0, 1.29, 0, 0.344, 0.344, 0.344)
    f.glow(cell, 0, 1.31, 0, 0.89)
    f.steps.push((a) => (pole.rotation.z = j * (1.32 - 1.42 * ease(0.28, 0.93, a))))
  }
  const spark = pivot(tray, 0, 1.38, 0.21)
  f.on(spark)
  for (let i = 0; i < 8; i++) {
    const x = -1.245 + 0.312 * i
    f.fx?.tube(cell, x, 0.17 * sin(i * 2.3), 0, x + 0.312, 0.17 * sin((i + 1) * 2.3), 0, 0.047, 0.041, 4)
  }
  f.steps.push((a, t) => {
    spark.scale.setScalar(0.01 + 0.99 * ease(0.79, 1, a))
    spark.rotation.x = sin(13 * t)
  })
}

function zenith(f, tray, color, cell) {
  f.on(tray)
  for (const j of both) {
    f.plate(color, j * 1.19, 0.34, 0.21, 1.11, 0.66, 0.47, j * 0.21)
    f.plate(gold, j * 1.19, 0.34, 0.41, 0.84, 0.51, 0.15, j * 0.21)
  }
  const iris = pivot(tray, 0, 0.69, 0.27)
  f.on(iris)
  f.hoop(iron, 'z', 0, 0, 0, 0.687, 0.25, 0.47, 12)
  f.hoop(cell, 'z', 0, 0, 0.246, 0.687, 0.121, 0.071, 12, 0.16)
  f.disk(color, 0, 0, 0, 0.63, 0.26)
  f.disk(gold, 0, 0, 0.174, 0.394, 0.23, 8)
  f.disk(white, 0, 0, 0.28, 0.253, 0.17, 8)
  f.glow(cell, 0, 0, 0.419, 0.93, 0.72)
  f.steps.push((a, t) => {
    iris.rotation.set(-0.74 * ease(0.32, 1, a), 0, 1.6 * t)
  })
}

// Utility cars keep their foundry roof modules and have no weapon mounts.
// All work on this side happens on a load bed, or around the fixed roof.
function cargo(f, tray, color, cell) {
  f.on(tray)
  f.box(coal, 0, 0.063, 0.21, 3.46, 0.176, 0.97)
  for (let k = -4; k <= 4; k++) f.box(steel, k * 0.378, 0.16, 0.21, 0.23, 0.088, 0.91)
  for (const j of both) {
    const crate = pivot(tray, j * 0.77, 0.21, 0.21)
    f.on(crate)
    f.plate(color, 0, 0.407, 0, 1.17, 0.81, 0.93)
    f.box(gold, 0, 0.39, 0.474, 0.97, 0.56, 0.071)
    for (const l of both) f.box(iron, 0.359 * l, 0.398, 0, 0.109, 0.846, 1.07)
    f.box(iron, 0, 0.441, 0.554, 0.459, 0.25, 0.091)
    f.box(cell, 0, 0.441, 0.609, 0.297, 0.111, 0.043)
    f.steps.push((a, t) => {
      crate.position.x = j * (0.76 + 0.221 * ease(0.38, 0.94, a)) + 0.143 * sin(t * 2.11)
      crate.scale.y = 0.17 + 0.83 * ease(0.32, 0.89, a)
    })
  }
}

function foundry(f, tray, color, cell) {
  f.on(tray)
  f.plate(iron, 0, 0.218, 0.12, 3.3, 0.46, 0.92)
  f.box(color, 0, 0.22, 0.59, 3.06, 0.353, 0.073)
  for (let j = -3; j <= 3; j++) f.box(amber, j * 0.39, 0.22, 0.642, 0.162, 0.29, 0.051, -0.41)
  f.box(cell, 0, 0.49, 0.21, 1.04, 0.176, 0.55)
  f.box(steel, 1.146, 0.55, 0.158, 0.711, 0.24, 0.691)
  for (const j of both) f.box(gold, 1.145 + 0.209 * j, 0.56, 0.171, 0.129, 0.291, 0.73)
  const press = pivot(tray, -1.25, 0.52, 0.19)
  f.on(press)
  f.disk(gold, 0, 0, 0, 0.389, 0.718, 10)
  f.disk(coal, 0, 0, 0.361, 0.261, 0.14, 8)
  f.disk(cell, 0, 0, 0.441, 0.144, 0.067, 6)
  f.box(iron, 0.67, 0, 0, 1.48, 0.3, 0.53)
  f.box(color, 0.69, 0, 0.283, 0.84, 0.19, 0.081)
  f.plate(steel, 1.42, 0, 0, 0.68, 0.71, 0.75)
  f.box(gold, 1.42, -0.24, 0, 0.74, 0.146, 0.79)
  f.glow(amber, 1.43, -0.31, 0.31, 0.79)
  f.steps.push((a, t) => (press.rotation.z = ease(0.49, 0.94, a) * (0.57 + 0.26 * sin(t * 3.87))))
}

function chillers(f, tray, color, cell) {
  for (const j of both) {
    const cooler = pivot(tray, j * 0.889, 0.559, 0.11)
    f.on(cooler)
    f.disk(color, 0, 0, 0, 0.71, 0.74, 12)
    f.disk(coal, 0, 0, 0.349, 0.627, 0.166, 12)
    f.hoop(ivory, 'z', 0, 0, 0.432, 0.613, 0.113, 0.144, 12)
    const fan = pivot(cooler, 0, 0, 0.47)
    f.on(fan)
    f.disk(cell, 0, 0, 0.04, 0.217, 0.171, 8)
    for (let k = 0; k < 5; k++) {
      const a = k * PI * 0.4
      f.box(chrome, 0.338 * cos(a), 0.338 * sin(a), 0, 0.376, 0.209, 0.097, a + 0.24)
    }
    f.glow(cell, 0, 0, 0.091, 0.59)
    f.steps.push((a, t) => {
      cooler.rotation.x = -1.53 + 1.18 * ease(0.33, 0.92, a)
      fan.rotation.z = j * t * 4.13
    })
  }
}

function grid(f, tray, color, cell) {
  for (let j = -1; j <= 1; j++) {
    const battery = pivot(tray, j * 1.11, 0, 0.053)
    f.on(battery)
    f.tube(cell, 0, 0.12, 0, 0, 1.07, 0, 0.32)
    for (let i = 0; i < 4; i++) {
      const y = 0.05 + i * 0.31
      f.tube(i === 0 || i === 3 ? gold : color, 0, y, 0, 0, y + 0.154, 0, 0.474, 0.435)
    }
    f.tube(iron, 0, 1.13, 0, 0, 1.23, 0, 0.39, 0.34)
    f.tube(cell, 0, 1.23, 0, 0, 1.34, 0, 0.28, 0.17)
    f.glow(cell, 0, 1.35, 0, 0.59)
    f.steps.push((a, t) => {
      battery.scale.y =
        0.17 + 0.83 * ease(0.36 + j * 0.071, 0.91 + j * 0.084, a) + 0.08 * sin(t * 3.87 - j * 2)
    })
  }
}

function aegis(f, tray, color, cell, base) {
  for (let j = -1; j <= 1; j++) {
    const core = pivot(tray, j * 1.13, 0.53, 0.29)
    f.on(core)
    f.disk(iron, 0, 0, 0, 0.69, 0.654, 6)
    f.disk(color, 0, 0, 0.297, 0.563, 0.339, 6)
    f.disk(cell, 0, 0, 0.462, 0.435, 0.123, 6)
    f.disk(coal, 0, 0, 0.514, 0.317, 0.091, 6)
    for (const i of both) f.box(cell, i * 0.112, 0, 0.587, 0.293, 0.107, 0.059, i * 0.76)
    f.glow(cell, 0, 0, 0.63, 0.61, 0.46)
    f.steps.push((a) => (core.rotation.x = -1.38 + 1.12 * ease(0.37, 0.92, a)))
  }
  const shield = pivot(base)
  f.on(shield)
  f.dome(cell, 0, 0.49, 0, 4.94, 4.53, 3.89)
  f.steps.push((a, t) => shield.scale.setScalar(0.02 + ease(0.53, 1, a) * (0.98 + 0.017 * sin(t * 2.64))))
}

function repair(f, tray, color, cell) {
  const bot = pivot(tray, 0, 0.63, 0.44)
  f.on(tray)
  for (const i of both) {
    f.plate(ivory, i * 1.409, 0.267, 0.13, 0.85, 0.571, 0.736)
    f.box(color, i * 1.409, 0.271, 0.509, 0.61, 0.396, 0.064)
    f.box(white, i * 1.409, 0.271, 0.549, 0.33, 0.086, 0.041)
    f.box(white, i * 1.409, 0.271, 0.553, 0.081, 0.31, 0.041)
  }
  f.on(bot)
  f.plate(ivory, 0, 0, 0, 0.91, 0.673, 0.73)
  f.plate(color, 0, 0, 0.369, 0.64, 0.527, 0.107)
  f.box(white, 0, 0, 0.439, 0.377, 0.122, 0.06)
  f.box(white, 0, 0, 0.442, 0.116, 0.381, 0.06)
  f.plate(ivory, 0, 0.563, 0.021, 1.09, 0.69, 0.791)
  f.plate(coal, 0, 0.54, 0.419, 0.916, 0.518, 0.153)
  for (const j of both) {
    f.box(cell, j * 0.213, 0.553, 0.503, 0.121, 0.23, 0.033)
    f.glow(cell, j * 0.213, 0.553, 0.551, 0.29)
    f.tube(steel, j * 0.254, -0.339, 0.026, j * 0.254, -0.581, 0.026, 0.122)
    f.box(iron, j * 0.254, -0.568, 0.074, 0.39, 0.227, 0.509)
    const arm = pivot(bot, 0.47 * j, 0.21, 0)
    f.on(arm)
    f.box(color, j * 0.19, -0.112, 0, 0.47, 0.211, 0.339, -0.47 * j)
    f.box(iron, j * 0.44, -0.221, 0.071, 0.24, 0.297, 0.381)
    for (const side of both) f.box(chrome, j * 0.44 + side * 0.104, -0.403, 0.097, 0.095, 0.211, 0.199)
    f.steps.push((a, t) => (arm.rotation.z = j * (0.66 + 0.64 * sin(t * 2.79 + j))))
    f.on(bot)
  }
  f.steps.push((a, t) => {
    bot.position.x = 0.32 * sin(t * 1.37)
    bot.position.y = 0.681 + 0.04 * cos(t * 4.11)
    bot.scale.setScalar(0.16 + 0.84 * ease(0.35, 0.92, a))
    bot.rotation.y = 0.47 * cos(t * 1.37)
  })
}

function reactor(f, tray, color, cell, base, height) {
  f.on(tray)
  f.plate(iron, 0, 0.341, 0.15, 3.48, 0.78, 0.864)
  for (let j = -3; j <= 3; j++) {
    f.box(color, j * 0.463, 0.341, 0.579, 0.359, 0.64, 0.17, -0.17)
    f.box(cell, j * 0.463, 0.351, 0.674, 0.146, 0.484, 0.053, -0.17)
  }
  f.box(steel, 0, 0.746, 0.12, 3.13, 0.097, 0.694)
  for (const j of both) {
    f.box(gold, j * 0.84, 0.796, 0.11, 0.181, 0.126, 0.761)
    f.box(cell, j * 0.413, 0.798, 0.11, 0.593, 0.071, 0.197)
  }
  const core = pivot(base, 0, height + 1.83, 0)
  f.on(core)
  f.shard(white, 0, 0.32, 0, 0.44, 0.54, 0.44)
  f.hoop(cell, 'y', 0, 0.32, 0, 0.81, 0.089, 0.147, 12, 0.16)
  f.glow(cell, 0, 0.32, 0, 1.61, 0.76)
  for (const j of both) {
    const ring = pivot(core, 0, 0.32, 0)
    f.on(ring)
    f.hoop(j > 0 ? gold : color, 'z', 0, 0, 0, 1.28, 0.13, 0.191, 14, 0.16)
    f.steps.push((a, t) => ring.rotation.set(0.73 * j, t * 1.45 + j * 0.83, 0, 'YXZ'))
  }
  f.steps.push((a, t) => {
    core.position.y = height + 1.62 + 0.61 * ease(0.36, 0.97, a) + 0.171 * sin(t * 2.71)
    core.scale.setScalar(0.031 + 0.969 * ease(0.44, 0.94, a))
  })
}

function lab(f, tray, color, cell) {
  f.on(tray)
  f.plate(iron, 0, 0.166, 0, 3.6, 0.43, 0.94)
  f.box(color, 0, 0.148, 0.443, 3.19, 0.258, 0.139)
  for (let j = -2; j <= 2; j++) f.box(cell, j * 0.621, 0.154, 0.53, 0.347, 0.098, 0.026)
  for (let i = -2; i <= 2; i++) {
    const sample = pivot(tray, 0.654 * i, 0.33, 0.06)
    f.on(sample)
    f.tube(steel, 0, 0, 0, 0, 0.19, 0, 0.273)
    f.tube(color, 0, 0.91, 0, 0, 1.094, 0, 0.296, 0.243)
    for (const j of both) f.box(chrome, j * 0.21, 0.562, 0, 0.049, 0.791, 0.089)
    if (f.fx) {
      f.fx.alpha = 0.21
      f.fx.tube(cell, 0, 0.19, 0, 0, 0.91, 0, 0.23)
      f.fx.alpha = 0.46
    }
    f.shard(cell, 0, 0.511, 0, 0.183, 0.289, 0.164)
    f.glow(cell, 0, 0.531, 0.111, 0.53, 0.26)
    f.steps.push((a, t) => {
      sample.rotation.z = i * 0.13 * ease(0.36, 0.91, a)
      sample.scale.y =
        0.19 + 0.81 * ease(0.43 + i * 0.072, 0.84 + i * 0.067, a) + 0.06 * sin(t * 3.2 - i * 0.91)
    })
  }
}

function radar(f, tray, color, cell) {
  f.on(tray)
  f.plate(iron, 0, 0.367, 0.03, 3.69, 0.917, 0.754)
  f.box(color, 0, 0.379, 0.39, 3.423, 0.64, 0.123)
  f.box(coal, 0, 0.361, 0.461, 2.94, 0.54, 0.07)
  for (let i = -5; i < 6; i++)
    f.box(
      i % 2 ? green : cell,
      i * 0.241,
      0.351,
      0.501,
      0.129,
      0.121 + 0.249 * Math.abs(cos(i * 1.31)),
      0.043,
    )
  for (const j of both) {
    f.box(steel, j * 1.09, 0.821, 0.03, 0.92, 0.108, 0.491)
    f.box(amber, j * 1.09, 0.876, 0.031, 0.624, 0.059, 0.192)
  }
  const scope = pivot(tray, 0, 0.679, 0.369)
  f.on(scope)
  f.disk(iron, 0, 0, 0, 0.793, 0.319, 14)
  f.disk(0x0f4554, 0, 0, 0.177, 0.71, 0.063, 14)
  f.hoop(green, 'z', 0, 0, 0.219, 0.61, 0.051, 0.044, 14)
  f.hoop(green, 'z', 0, 0, 0.219, 0.31, 0.033, 0.044, 12)
  f.box(cell, 0.381, 0.273, 0.233, 0.071, 0.071, 0.047)
  f.box(cell, -0.234, -0.321, 0.233, 0.081, 0.081, 0.047)
  const sweep = pivot(scope, 0, 0, 0.25)
  f.on(sweep)
  f.box(green, 0.35, 0, 0, 0.694, 0.077, 0.049)
  f.glow(cell, 0.601, 0, 0.01, 0.438)
  if (f.fx) {
    for (let i = 0; i < 6; i++) {
      const a = -0.13 * (i + 1)
      f.fx.alpha = 0.49 - 0.071 * i
      f.fx.box(green, 0.331 * cos(a), 0.331 * sin(a), 0, 0.632, 0.092, 0.041, a)
    }
    f.fx.alpha = 0.46
  }
  f.steps.push((a, t) => {
    scope.rotation.x = -1.57 + 1.119 * ease(0.4, 0.88, a)
    sweep.rotation.z = t * 2.61
  })
}

function transport(f, tray, color, cell) {
  f.on(tray)
  f.plate(iron, 0, 0.742, 0, 3.47, 1.58, 0.917)
  f.box(coal, 0, 0.696, 0.468, 2.411, 1.32, 0.056)
  f.box(white, 0, 1.391, 0.491, 1.74, 0.093, 0.109)
  f.glow(white, 0, 1.331, 0.61, 0.71, 0.44)
  f.box(iron, 0, 1.491, 0, 3.29, 0.156, 0.748)
  for (let j = -3; j <= 3; j++) f.box(steel, j * 0.41, 1.573, 0, 0.231, 0.071, 0.686)
  f.box(steel, 0, 0.89, 0.536, 1.48, 0.38, 0.171)
  f.box(gold, 0, 0.889, 0.631, 1.236, 0.263, 0.083)
  for (const j of both) {
    f.on(tray)
    f.box(color, j * 0.429, 0.35, 0.54, 0.816, 0.661, 0.236)
    f.box(gold, j * 0.429, 0.361, 0.672, 0.617, 0.443, 0.057)
    f.box(iron, j * 0.429, 0.35, 0.719, 0.131, 0.68, 0.095)
    f.box(cell, j * 0.429, 0.351, 0.78, 0.118, 0.238, 0.061)
    f.box(steel, j * 1.11, 0.69, 0.501, 0.116, 1.228, 0.131)
    f.box(amber, j * 1.11, 0.77, 0.576, 0.092, 0.826, 0.049)
    for (const k of both) f.box(steel, j * 1.421, k * 0.491 + 0.71, 0.439, 0.452, 0.162, 0.296)
    const door = pivot(tray, 1.22 * j, 0.699, 0.689)
    f.on(door)
    f.plate(color, -0.601 * j, 0, 0, 1.182, 1.38, 0.133)
    for (const k of both) f.box(steel, -0.6 * j, k * 0.456, 0, 1.214, 0.099, 0.199)
    f.box(gold, -0.601 * j, 0.083, 0, 0.464, 0.46, 0.206, PI / 4)
    f.box(iron, -0.601 * j, 0.083, 0, 0.344, 0.338, 0.239, PI / 4)
    f.box(cell, -0.601 * j, 0.083, 0, 0.19, 0.199, 0.269, PI / 4)
    f.steps.push((a) => (door.rotation.y = 2.11 * j * ease(0.48, 0.96, a)))
  }
}

const modules = {
  guard: (f, tray, color, cell) => interceptor(f, tray, color, cell, false),
  sky: (f, tray, color, cell) => interceptor(f, tray, color, cell, true),
  silo,
  carrier,
  maglev: rails,
  sprayer: nozzles,
  arcCar: arc,
  zenith,
  cargo,
  forge: foundry,
  frost: chillers,
  volt: grid,
  aegis,
  medic: repair,
  reactor,
  biolab: lab,
  radar,
  hauler: transport,
  engine: engineApron,
}

export function deploy(f, car, board) {
  const id = car.stock?.key?.slice(4) ?? car.id
  const [color, cell] = car.main
    ? [colors[car.main.index], cells[car.main.index]]
    : finish[id] || [steel, cyan]
  const base = f.mount(car.root)
  for (const s of both)
    for (const j of both) landingGear(f, base, s, j * (car.main ? 1.94 : 1.617), color, cell)
  if (board) gangway(f, base, color, cell)
  const tray = cradle(f, base, color, cell, !!car.main)
  const build = modules[id]
  if (build) build(f, tray, color, cell, base, car.top)
  // Stow inside the sill while keeping all four sets of jacks at their
  // physical axle positions. No longitudinal or vertical drift on release.
  f.steps.push((a) => (base.scale.z = 0.5 + 0.5 * ease(0, 0.22, a)))
}

// A continuous bus below the boarding sill. Couplers bridge the actual
// distance between carriage centres; the first one is longer on a cab.
export function cable(f, car, next, index, count, head) {
  const color = cells[head] ?? cyan
  const span = car.main ? 5.36 : 4.34
  const nextSpan = next?.main ? 5.36 : 4.34
  const bridge = next ? car.root.position.x - next.root.position.x - (span + nextSpan) * 0.5 : 0
  const lag = count > 1 ? (index / (count - 1)) * 0.42 : 0
  for (const s of both) {
    const line = f.mount(car.root)
    f.on(line)
    f.box(iron, 0, 0, 0, span, 0.248, 0.201)
    f.box(color, 0, 0.034, s * 0.071, span - 0.06, 0.144, 0.152)
    f.box(white, 0, 0.089, s * 0.153, span - 0.083, 0.048, 0.031)
    for (const j of both) {
      const edge = j * (span * 0.5 - 0.12)
      f.box(steel, edge, 0, 0, 0.222, 0.331, 0.32)
      f.box(gold, edge - j * 0.194, 0, 0, 0.093, 0.297, 0.279)
      f.box(color, edge, 0, s * 0.168, 0.104, 0.191, 0.047)
      f.box(iron, edge - j * 0.461, 0.029, -s * 0.224, 0.202, 0.184, 0.421)
    }
    if (bridge > 0) {
      f.tube(coal, -span * 0.5, 0, 0, -span * 0.5 - bridge, 0, 0, 0.115, 0.111, 6)
      f.box(color, -(span + bridge) * 0.5, 0.061, s * 0.081, bridge, 0.081, 0.072)
    }
    if (f.fx) {
      const pulse = pivot(line)
      f.on(pulse)
      f.glow(color, 0, 0.091, s * 0.17, 0.93, 0.61)
      f.fx.box(color, 0, 0.072, s * 0.169, 0.541, 0.126, 0.037)
      f.steps.push((a, t) => {
        const cycle = t * 0.944 + 1 - ((index * 0.246) % 1)
        pulse.position.x = span * (0.5 - (cycle % 1))
        pulse.scale.setScalar(0.01 + 0.99 * ease(0.06 + lag, 0.41 + lag, a))
      })
    }
    f.steps.push((a, t, quiet, anchor) => {
      const u = ease(0.06 + lag, 0.41 + lag, a)
      const out = ease(0.09, 0.63, anchor)
      line.position.y = 0.809 + (s > 0 ? 0.029 : -0.122) * out
      line.position.z = s * (1.12 + u * (0.614 + (s > 0 ? 0.999 : 0) * out))
      line.scale.y = 0.03 + 0.97 * u
    })
  }
}
