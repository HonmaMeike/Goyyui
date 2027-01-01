import {
  pivot,
  both,
  iron,
  coal,
  steel,
  chrome,
  gold,
  copper,
  ivory,
  white,
  cyan,
  amber,
  lamp,
  ease,
} from './morphForge.js'

const { PI, cos, sin } = Math
const red = 0xea4022,
  navy = 0x454a64,
  violet = 0x923fd4,
  ice = 0x327bc3
const orange = 0xff681c,
  honey = 0xffb72e,
  mint = lamp(0x39ffbd),
  teal = 0x199595
const lilac = lamp(0xe68aff),
  fire = lamp(0xff5314)
export const colors = [red, navy, violet, ivory, red, honey, ivory, teal]
export const cells = [cyan, amber, lilac, cyan, fire, white, mint, cyan]

// Every cab has a pair of scissor mounts attached to the lower sill. Each
// ram is constrained between the fixed axle and the sliding trunnion.
function sponson(f, base, main, k, s) {
  const color = colors[k],
    cell = cells[k]
  const deck = pivot(base)
  f.on(deck)
  f.plate(iron, 0, -0.16, 0, 3.91, 0.39, 0.89)
  f.plate(color, 0, -0.16, s * 0.46, 3.71, 0.35, 0.12)
  f.box(coal, 0, -0.16, s * 0.53, 2.4, 0.25, 0.06)
  f.box(cell, 0, -0.17, s * 0.57, 2.31, 0.079, 0.04)
  f.box(steel, 0, 0.013, 0, 3.5, 0.067, 0.94)
  f.box(iron, 0, 0.048, 0, 3.29, 0.049, 0.73)
  f.box(color, 0, 0.076, 0, 3.16, 0.026, 0.53)
  if (!f.lite)
    for (let i = -3; i <= 3; i++) {
      f.box(coal, i * 0.391, 0.093, 0, 0.191, 0.039, 0.59, 0, -0.33 * s)
      f.box(cell, i * 0.391, 0.123, 0, 0.086, 0.031, 0.353, 0, -0.33 * s)
    }
  for (const j of both) {
    f.plate(iron, 1.91 * j, -0.137, 0, 0.174, 0.391, 0.869)
    f.box(gold, 1.99 * j, -0.137, 0, 0.084, 0.229, 0.69)
    f.box(cell, 2.049 * j, -0.131, 0, 0.052, 0.106, 0.489)
  }
  for (const j of both) {
    const x = 1.55 * j
    f.on(deck)
    f.disk(iron, x, -0.14, s * 0.51, 0.295, 0.21)
    f.disk(gold, x, -0.14, s * 0.63, 0.221, 0.053, 8)
    f.disk(coal, x, -0.14, s * 0.668, 0.145, 0.043, 8)
    f.disk(cell, x, -0.14, s * 0.694, 0.085, 0.017, 6)
    const strut = pivot(base, x, 1.59, s * 1.13)
    f.on(strut)
    f.box(iron, 0, 0.11, s * 0.52, 0.48, 0.37, 1)
    f.box(color, 0, 0.32, s * 0.49, 0.5, 0.12, 0.81)
    f.tube(chrome, 0, -0.12, 0, 0, -0.12, s, 0.092)
    f.tube(copper, 0, -0.12, 0, 0, -0.12, s * 0.52, 0.155)
    f.disk(gold, 0, -0.12, s * 0.51, 0.17, 0.09, 8)
    f.on(base)
    f.disk(iron, x, 1.59, s * 1.51, 0.34, 0.32)
    f.disk(steel, x, 1.59, s * 1.7, 0.23, 0.1, 8)
    f.steps.push(() => {
      const rise = deck.position.y - 1.73
      const run = deck.position.z * s - 1.13
      strut.scale.z = Math.hypot(run, rise)
      strut.rotation.x = -s * Math.atan2(rise, run)
    })
  }
  const stage = pivot(deck)
  f.steps.unshift((a, time, quiet, anchor) => {
    const lift = ease(0.05, 0.59, a)
    const bearing = -s * sin(main.yaw.rotation.y)
    const down = ease(0.13, -0.46, main.pivot.rotation.z)
    const clear = ease(0.45, 0.95, bearing) * (0.29 + 0.71 * down)
    // The outgoing gun dips its own shoulder. Keep the opposite shoulder
    // up and the boarding lane clear even on a one-car evacuation.
    const walk = s < 0 ? ease(0.1, 0.78, anchor) : 0
    const drop = clear * (1 - walk)
    deck.position.set(
      0,
      2.02 + 0.41 * walk + (0.58 - 0.54 * drop) * lift,
      s * (1.05 + 1.24 * ease(0, 0.52, a) + 0.24 * clear),
    )
    stage.userData.clearance = drop
    stage.rotation.x = s * (k === 6 ? 0.28 : 0.51) * drop
    stage.scale.setScalar((0.16 + 0.84 * ease(0.13, 0.68, a)) * (1 - 0.19 * clear))
  })
  return stage
}

// A pair of stock-mounted shoulder plates track the yaw, pitch and recoil
// of the actual foundry gun. The weapon's port transforms stay untouched.
function mantle(f, slide, k, s) {
  const color = colors[k],
    cell = cells[k]
  const flap = pivot(slide)
  f.on(flap)
  f.plate(iron, 0, 0, 0, 1.36, 0.89, 0.24, -0.14)
  f.plate(color, 0, 0.03, s * 0.12, 1.22, 0.76, 0.18, -0.14)
  f.box(k === 6 ? gold : chrome, 0.12, 0.32, s * 0.225, 0.84, 0.073, 0.059, -0.14)
  f.disk(coal, -0.29, 0, s * 0.22, 0.25, 0.1, 10)
  f.disk(gold, -0.29, 0, s * 0.29, 0.177, 0.074, 8)
  f.disk(cell, -0.29, 0, s * 0.34, 0.107, 0.036, 6)
  for (let j = 0; j < 3; j++) {
    f.box(iron, 0.083 + j * 0.154, -0.06, s * 0.216, 0.122, 0.425, 0.043, 0.26)
    f.box(cell, 0.083 + j * 0.154, -0.06, s * 0.24, 0.076, 0.315, 0.022, 0.26)
  }
  f.glow(cell, 0.23, -0.06, s * 0.28, 0.52, 0.37)
  f.steps.push((a) => {
    flap.position.set(-0.18 - 0.29 * a, 0.12 + 0.17 * a, s * (0.51 + 0.58 * ease(0.21, 0.74, a)))
    flap.rotation.x = -s * 0.49 * a
    flap.scale.setScalar(0.22 + 0.78 * ease(0.07, 0.56, a))
  })
}

// 星火战神 – interleaved banks of rail guns. The copper sleeves stay
// fixed while the insulated rails slide back into them after each pulse.
function salvo(f, stage, s) {
  for (const j of both) {
    const slide = pivot(stage, -0.93 + j * 0.497, 0.01, 0)
    f.on(slide)
    f.box(iron, 0, -0.043, 1.02 * s, 0.361, 0.284, 2.061)
    f.box(gold, 0, -0.056, 1.85 * s, 0.387, 0.303, 0.173)
    f.tube(chrome, 0.181, 0.031, 0, 0.181, 0.031, s * 2, 0.069)
    f.steps.push((a) => (slide.scale.z = 0.09 + 0.91 * ease(0.19, 0.87, a)))
  }
  for (let j = 0; j < 3; j++) {
    const bank = pivot(stage)
    const length = 2.81 - j * 0.59
    const lift = 0.75 - j * 0.23
    f.on(bank)
    f.plate(iron, -0.58, 0, 0, 2, 0.72, 0.81)
    f.plate(red, -0.67, 0.04, 0, 1.74, 0.71, 0.85)
    f.box(iron, -0.72, -0.37 - (2 - j) * 0.12, 0, 1.14, 0.33 + (2 - j) * 0.24, 0.59)
    f.box(copper, -0.751, -0.43, 0, 1.23, 0.15, 0.681)
    f.plate(gold, -0.1, 0.04, 0, 0.19, 0.76, 0.91)
    f.box(coal, -0.72, 0.404, 0, 0.79, 0.055, 0.56)
    for (let i = 0; i < 4; i++) {
      f.box(steel, -1.02 + i * 0.19, 0.44, 0, 0.098, 0.055, 0.48)
      f.box(amber, -1.09 + i * 0.19, 0.02, s * 0.434, 0.104, 0.38, 0.039, -0.27)
    }
    f.tube(iron, 0.069, 0, 0, 1.4, 0, 0, 0.32, 0.27, 10)
    for (let i = 0; i < 4; i++) {
      const x = 0.31 + i * 0.232
      f.tube(gold, x, 0, 0, x + 0.131, 0, 0, 0.367, 0.337, 10)
      f.tube(cyan, x + 0.131, 0, 0, x + 0.18, 0, 0, 0.331)
    }
    const rails = pivot(bank)
    f.on(rails)
    f.tube(cyan, 0.97, 0, 0, length + 0.38, 0, 0, 0.12)
    for (const side of both) {
      f.box(iron, length * 0.5 + 0.61, side * 0.218, 0, length - 0.27, 0.199, 0.44)
      f.box(chrome, length * 0.5 + 0.61, side * 0.282, 0, length - 0.27, 0.092, 0.27)
      f.box(red, length + 0.34, side * 0.24, 0, 0.69, 0.256, 0.49)
      f.box(gold, length + 0.57, side * 0.24, 0, 0.106, 0.27, 0.505)
      f.box(coal, length + 0.708, side * 0.24, 0, 0.16, 0.22, 0.42)
      f.box(white, length + 0.795, side * 0.24, 0, 0.027, 0.09, 0.24)
    }
    const flare = pivot(rails, length + 0.71, 0, 0)
    f.on(flare)
    f.glow(cyan, 0, 0, 0, 1, 0.57)
    f.steps.push((a, t, quiet) => {
      const u = ease(0.23 + 0.09 * j, 0.71 + 0.11 * j, a)
      const kick = quiet ? 0 : Math.pow(Math.max(0, cos(5.5 * t - j * 1.36 + s)), 8)
      bank.position.set(
        0.18 - j * 0.38,
        lift * u - 0.32 * stage.userData.clearance,
        s * (j * 0.89 * u + 0.081),
      )
      bank.rotation.z = 0.12 * u
      rails.position.x = -0.91 * (1 - u) - 0.26 * kick
      flare.scale.setScalar(0.54 + kick * 0.84)
    })
  }
}

// 移动要塞 – overlapping shield leaves fan out like the plates of a
// bridge. Each leaf has a knuckle, a dark flexible gasket and raised boss.
function bastion(f, stage, s) {
  for (let i = -1; i <= 1; i++) {
    const leaf = pivot(stage)
    f.on(leaf)
    const h = i ? 1.99 : 2.49
    f.plate(coal, 0, h * 0.39, 0, 1.73, h, 0.55)
    f.plate(iron, 0, h * 0.39, -s * 0.263, 1.5, h * 0.87, 0.149)
    f.box(gold, 0, h * 0.66, -s * 0.32, 1.03, 0.167, 0.097)
    for (const j of both) {
      f.box(steel, j * 0.43, h * 0.362, -s * 0.363, 0.174, h * 0.533, 0.156)
      f.box(amber, j * 0.43, h * 0.42, -s * 0.45, 0.083, h * 0.29, 0.059)
    }
    f.plate(steel, 0, h * 0.4, s * 0.22, 1.65, h * 0.97, 0.34)
    f.plate(navy, 0, h * 0.4, s * 0.36, 1.5, h * 0.89, 0.23)
    f.plate(iron, 0, h * 0.35, s * 0.48, 1.08, h * 0.68, 0.11)
    f.plate(gold, 0, h * 0.75, s * 0.48, 1.36, 0.26, 0.19)
    f.box(amber, 0, h * 0.756, s * 0.59, 0.96, 0.115, 0.046)
    f.box(gold, 0, h * 0.86, 0, 0.86, 0.16, 0.78)
    for (const j of both) {
      f.box(steel, j * 0.6, h * 0.36, s * 0.48, 0.126, h * 0.61, 0.083)
      f.disk(chrome, j * 0.62, h * 0.12, s * 0.55, 0.078, 0.047, 6)
    }
    if (!i) {
      f.disk(gold, 0, 0.94, s * 0.55, 0.56, 0.21, 6)
      f.disk(coal, 0, 0.94, s * 0.68, 0.423, 0.094, 6)
      f.disk(amber, 0, 0.94, s * 0.741, 0.32, 0.054, 6)
      f.disk(white, 0, 0.94, s * 0.78, 0.192, 0.03, 6)
      f.glow(amber, 0, 0.94, s * 0.85, 1.17)
    } else {
      for (let j = 0; j < 3; j++) f.box(gold, -0.32 + j * 0.32, 0.76, s * 0.55, 0.183, 0.83, 0.086, -0.22)
    }
    f.steps.push((a) => {
      const u = ease(i ? 0.43 : 0.24, i ? 1 : 0.82, a)
      leaf.position.set(i * (1 + 0.47 * u), 0.04, s * (0.26 + (i ? 0.22 : 0.61) * u))
      leaf.rotation.y = i * s * 0.37 * u
      leaf.rotation.x = s * (1.52 - 1.29 * u + 0.42 * stage.userData.clearance)
    })
  }
}

function prow(f, base) {
  for (const s of both) {
    const plow = pivot(base)
    f.on(plow)
    f.plate(iron, 0, 0, 0, 2.18, 1.67, 0.52)
    f.plate(navy, 0, 0.02, 0.27, 2.03, 1.42, 0.24)
    f.box(gold, 0, 0.52, 0.38, 1.8, 0.21, 0.12)
    f.box(amber, 0, 0.52, 0.459, 1.23, 0.081, 0.044)
    for (let j = -2; j <= 2; j++) f.box(steel, j * 0.344, -0.11, 0.41, 0.14, 0.81, 0.15, -0.28 * s)
    f.steps.push((a) => {
      const u = ease(0, 0.59, a)
      plow.position.set(2.52 + 1.16 * u, 1.29, s * (0.51 + 0.51 * u))
      plow.rotation.set(-0.19, PI / 2 - 0.39 * s, 0, 'YXZ')
    })
  }
  const shield = pivot(base)
  f.on(shield)
  f.dome(amber, 0.17, 0.69, 0, 4.85, 5.51, 4.89)
  f.steps.push((a) => shield.scale.setScalar(0.03 + 0.97 * ease(0.62, 1, a)))
}

// Shorten low barrel fittings before the muzzle crosses a gangway.
function boardingClearance(main, anchor) {
  return (
    ease(0.26, 0.84, anchor) *
    ease(0.39, 0.84, sin(main.yaw.rotation.y)) *
    ease(0, -0.33, main.pivot.rotation.z)
  )
}

// 天罚雷神 – three contra-rotating accelerators with exposed windings.
// The last stage rides the recoiling barrel all the way to its muzzle.
function accelerator(f, slide, main) {
  for (let i = 0; i < 3; i++) {
    const ring = pivot(slide)
    const radius = [1.08, 1.37, 1.03][i]
    f.on(ring)
    f.hoop(iron, 'x', 0, 0, 0, radius, 0.21, 0.29, 16)
    f.hoop(lilac, 'x', 0.137, 0, 0, radius, 0.094, 0.064, 16, 0.09)
    f.hoop(violet, 'x', -0.04, 0, 0, radius + 0.115, 0.143, 0.217, 16, 0.16)
    for (let j = 0; j < 4; j++) {
      const a = j * PI * 0.5,
        y = cos(a) * radius,
        z = sin(a) * radius
      f.box(gold, 0, y, z, 0.47, 0.42, 0.34, 0, 0, a)
      f.box(iron, 0.22, y, z, 0.142, 0.37, 0.28, 0, 0, a)
      f.box(white, 0.31, y, z, 0.067, 0.25, 0.14, 0, 0, a)
      f.glow(lilac, 0.36, y, z, 0.72, 0.48)
    }
    f.steps.push((a, t, quiet, anchor) => {
      const depressed = ease(0.05, -0.53, main.pivot.rotation.z)
      const walk = boardingClearance(main, anchor)
      const u = ease(0.21 + 0.11 * i, 0.71 + 0.14 * i, a) * (1 - 0.57 * walk)
      const flat = 1 - 0.32 * depressed
      ring.position.x = 0.97 + (0.67 + i * 1.13) * u
      ring.rotation.x = (i === 1 ? -1.24 : 0.84) * t + (i * PI) / 4 + 1.8 * u
      ring.scale.setScalar((0.22 + 0.78 * u) * flat)
    })
  }
}

function tesla(f, stage, s) {
  for (const j of both) {
    const coil = pivot(stage, j * 1.04, 0.04, 0)
    const h = j < 0 ? 2.37 : 1.86
    f.on(coil)
    f.tube(iron, 0, -0.15, 0, 0, 0.56, 0, 0.61, 0.48, 10)
    f.tube(violet, 0, 0.24, 0, 0, 0.53, 0, 0.65, 0.53, 10)
    f.tube(lilac, 0, 0.5, 0, 0, h, 0, 0.22, 0.18)
    for (let i = 0; i < 5; i++) {
      const y = 0.58 + ((h - 0.62) * i) / 5
      const r = 0.46 - i * 0.035
      f.tube(i % 2 ? gold : steel, 0, y, 0, 0, y + 0.14, 0, r, r - 0.03, 10)
    }
    f.tube(violet, 0, h - 0.17, 0, 0, h + 0.14, 0, 0.56, 0.54, 10)
    f.tube(iron, 0, h + 0.14, 0, 0, h + 0.29, 0, 0.54, 0.34, 10)
    f.tube(white, 0, h + 0.26, 0, 0, h + 0.45, 0, 0.27, 0.16, 10)
    f.hoop(lilac, 'y', 0, h, 0, 0.55, 0.068, 0.08)
    f.glow(lilac, 0, h + 0.43, 0, 1.1, 0.82)
    f.steps.push((a) => {
      const u = ease(j < 0 ? 0.44 : 0.33, j < 0 ? 1 : 0.86, a)
      coil.position.x = j * (1.04 + 0.39 * stage.userData.clearance)
      coil.rotation.x = s * (1.37 - u * 0.89)
      coil.rotation.z = -0.24 * j * u
      coil.scale.y = 0.33 + 0.67 * u
    })
  }
  // Jagged travelling arcs, local to the same inclinable shoulder.
  if (f.fx) {
    const arc = pivot(stage, 0, 2.08, s * 1.1)
    f.on(arc)
    let y = 0.27,
      z = 0.16
    for (let i = 0; i < 9; i++) {
      const x = -1.58 + i * 0.35
      const ny = 0.27 - i * 0.048 + 0.24 * sin(i * 3.8)
      const nz = 0.11 - i * 0.026 + 0.12 * cos(i * 1.3)
      f.fx.tube(lilac, x, y, s * z, x + 0.35, ny, s * nz, 0.048, 0.03, 4)
      y = ny
      z = nz
    }
    f.steps.push((a, t) => {
      arc.scale.setScalar(0.01 + 0.99 * ease(0.84, 1, a))
      arc.rotation.x = 0.78 * sin(t * 17 + s)
    })
  }
}

// 极寒猎手 – staggered cold traps and a crown of split, faceted crystals.
function crystal(f, color, x, y, z, height, r, dx, dz) {
  const shift = [
    [0, 0, 0, r * 0.56],
    [dx * 0.5, height * 0.61, dz * 0.51, r],
    [dx, height, dz, 0.008],
  ]
  for (let i = 0; i < 6; i++) {
    const a = (i * PI) / 3,
      b = a + PI / 3
    const point = (j, angle) => {
      const [u, v, w, radius] = shift[j]
      f.point(
        i % 3 === 1 ? color : i % 3 ? ivory : cyan,
        x + u + radius * cos(angle),
        y + v,
        z + w + radius * sin(angle),
      )
    }
    for (let j = 0; j < 2; j++) {
      point(j, a)
      point(j + 1, a)
      point(j, b)
      point(j + 1, a)
      point(j + 1, b)
      point(j, b)
    }
  }
}

function frost(f, stage, s) {
  for (let i = -1; i <= 1; i++) {
    const trap = pivot(stage, i * 1.24, 0.08, s * 0.34)
    f.on(trap)
    f.tube(iron, 0, -0.17, 0, 0, 0.62, 0, 0.64, 0.52, 10)
    f.tube(ice, 0, 0.06, 0, 0, 0.43, 0, 0.65, 0.61, 10)
    f.tube(ivory, 0, 0.4, 0, 0, 0.63, 0, 0.69, 0.63, 10)
    f.hoop(cyan, 'y', 0, 0.672, 0, 0.52, 0.13, 0.093, 10)
    for (let j = -1; j <= 1; j++) {
      f.box(iron, j * 0.28, 0.22, s * (0.62 - 0.077 * Math.abs(j)), 0.18, 0.42, 0.16)
      f.box(cyan, j * 0.28, 0.22, s * (0.71 - 0.077 * Math.abs(j)), 0.094, 0.31, 0.044)
    }
    const crown = pivot(trap, 0, 0.56, 0)
    f.on(crown)
    crystal(f, 0x5ca9ff, 0, 0, 0, 2.35 - i * 0.59, 0.39, -0.92, s * 0.68)
    crystal(f, 0x72cff2, -0.22, 0, s * 0.17, 1.44, 0.23, -0.84, s * 0.56)
    crystal(f, 0x67b3fd, 0.21, 0, s * 0.22, 1.03, 0.21, -0.09, s * 0.59)
    f.glow(cyan, 0, 0.54, s * 0.53, 0.92, 0.45)
    f.steps.push((a) => {
      trap.rotation.x = s * (1.37 - ease(0.31, 0.71, a) * 1.16)
      crown.scale.setScalar(
        0.01 + 0.99 * ease(0.61 + i * 0.09, 0.92 + i * 0.08, a) * (1 - 0.46 * stage.userData.clearance),
      )
    })
  }
}

function fangs(f, slide, s) {
  const fang = pivot(slide)
  f.on(fang)
  f.blade(ice, 0, 0, 0, 2, 0.68, 0.28, -0.66)
  f.blade(ivory, 0.08, 0.04, s * 0.14, 2.31, 0.58, 0.19, -0.61)
  f.blade(cyan, 0.13, 0, s * 0.24, 2.16, 0.17, 0.05, -0.56)
  f.steps.push((a) => {
    const u = ease(0.12, 0.79, a)
    fang.position.set(0.04 + u * 1.31, 0.36, s * (0.51 + u * 0.71))
    fang.rotation.y = -0.09 * s * u
    fang.scale.setScalar(0.22 + 0.78 * u)
  })
}

// 地狱熔炉 – iris petals rotate away from a white hot crucible. The
// opaque core survives low quality, luminous outer jets are optional.
function furnace(f, stage, s) {
  const reactor = pivot(stage, 0, 0.07, s * 0.62)
  f.on(reactor)
  f.tube(iron, 0, -0.46, 0, 0, 0.81, 0, 1.08, 0.99, 14)
  f.tube(red, 0, -0.14, 0, 0, 0.39, 0, 1.18, 1.1, 14)
  f.tube(gold, 0, 0.34, 0, 0, 0.53, 0, 1.14, 1.14, 14)
  f.tube(coal, 0, 0.63, 0, 0, 0.87, 0, 1.12, 1, 14)
  f.tube(orange, 0, 0.8, 0, 0, 0.92, 0, 0.78, 0.81, 14)
  f.hoop(fire, 'y', 0, 0.55, 0, 1.04, 0.13, 0.121, 14)
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 4
    const x = cos(a),
      z = -sin(a)
    f.on(reactor)
    f.box(iron, x * 1.1, 0.02, z * 1.1, 0.29, 0.74, 0.33, 0, a)
    f.box(fire, x * 1.26, 0.04, z * 1.26, 0.05, 0.41, 0.15, 0, a)
    const petal = pivot(reactor, x, 0.79, z)
    f.on(petal)
    f.plate(iron, 0, 0.46, 0, 0.24, 1.21, 0.69)
    f.box(red, 0.124, 0.53, 0, 0.173, 0.87, 0.64)
    f.box(gold, 0.11, 0.95, 0, 0.18, 0.137, 0.69)
    f.box(amber, -0.133, 0.45, 0, 0.069, 0.76, 0.35)
    f.steps.push((a) => petal.rotation.set(0, (PI * j) / 4, 1.48 - 2.41 * ease(0.43, 0.86, a), 'YXZ'))
  }
  const plume = pivot(reactor, 0, 0.89, 0)
  f.on(plume)
  f.tube(amber, 0, 0, 0, 0, 0.59, 0, 0.72, 0.42)
  f.tube(white, 0, 0.56, 0, -0.31, 1.51, 0, 0.43, 0.009)
  f.glow(orange, 0, 0.53, 0, 2, 0.67)
  for (let i = 0; i < 7; i++) {
    const x = 0.49 * cos(i * 2.63),
      z = 0.49 * sin(i * 2.63)
    f.tube(i % 2 ? fire : amber, x, 0.13, z, x * 1.31 - 0.21, 0.76 + 0.31 * sin(i), z * 1.23, 0.24, 0.007, 5)
    if (f.fx) {
      f.fx.alpha = 0.29
      f.fx.tube(i % 2 ? orange : red, x, 0.16, z, x * 1.3 - 0.79, 2.23 + 0.66 * cos(i), z, 0.39, 0.016, 5)
      f.fx.alpha = 0.46
    }
  }
  f.steps.push((a, t) => {
    reactor.rotation.x = s * (0.97 - 0.67 * ease(0.23, 0.61, a) + 0.31 * stage.userData.clearance)
    reactor.position.x = -0.74 * stage.userData.clearance
    reactor.scale.setScalar(1 - stage.userData.clearance * 0.19)
    plume.scale.setScalar(0.01 + 0.99 * ease(0.57, 0.98, a))
    plume.scale.y *= 1.08 + 0.16 * sin(15 * t + s) + 0.082 * sin(23 * t)
    plume.rotation.z = 0.086 + 0.129 * sin(7.6 * t + s)
    plume.rotation.x = 0.057 * sin(13 * t)
  })
  for (const j of both) {
    const pipe = pivot(stage, j * 1.59, 0, 0)
    f.on(pipe)
    f.tube(iron, 0, -0.05, 0, 0, 1.32, 0, 0.31)
    f.tube(red, 0, 0.43, 0, 0, 0.81, 0, 0.36)
    f.tube(gold, 0, 1.12, 0, 0, 1.34, 0, 0.37)
    f.tube(amber, 0, 1.32, 0, 0, 1.38, 0, 0.26)
    f.glow(fire, 0, 1.44, 0, 0.87)
    f.steps.push((a) => (pipe.rotation.x = s * (1.47 - 1.18 * ease(0.28, 0.81, a))))
  }
}

// 蜂后号 – port and starboard launch decks. Blades are modelled as two
// contra-rotating bars rather than alpha textures or additional draw calls.
export function drone(f, parent, color, signal, scale) {
  const body = pivot(parent)
  body.scale.setScalar(scale)
  f.on(body)
  f.plate(color, 0, 0, 0, 0.9, 0.41, 0.51)
  f.plate(iron, 0.27, 0, 0, 0.47, 0.35, 0.55)
  f.box(coal, -0.19, 0.204, 0, 0.09, 0.046, 0.449)
  f.box(steel, -0.45, 0.142, 0, 0.127, 0.314, 0.184, 0.31)
  f.box(signal, -0.51, 0.272, 0, 0.109, 0.081, 0.204)
  f.box(signal, 0.51, 0.02, 0, 0.05, 0.13, 0.33)
  for (const j of both) {
    f.box(iron, -0.08, 0.07, j * 0.45, 0.2, 0.17, 0.57)
    f.tube(color, -0.08, 0, j * 0.7, -0.08, 0.22, j * 0.7, 0.17)
    f.tube(signal, -0.08, -0.06, j * 0.7, -0.08, 0.04, j * 0.7, 0.12)
    f.glow(signal, -0.08, -0.09, j * 0.7, 0.35)
    const blade = pivot(body, -0.08, 0.252, j * 0.7)
    f.on(blade)
    f.box(steel, 0, 0, 0, 0.93, 0.05, 0.14)
    f.box(chrome, 0, 0, 0, 0.14, 0.05, 0.8)
    f.steps.push((a, t) => (blade.rotation.y = j * t * 19))
    f.on(body)
  }
  return body
}

function flight(f, stage, s) {
  for (const j of both) {
    const rack = pivot(stage, j * 1.39, 0.022, 0.09 * s)
    f.on(rack)
    f.box(iron, 0, -0.14, s * 0.88, 0.465, 0.359, 2.11)
    f.box(steel, 0.191, -0.131, s * 0.811, 0.11, 0.181, 2.24)
    f.disk(gold, 0, -0.124, s * 1.917, 0.211, 0.191, 8)
    f.disk(coal, 0, -0.124, s * 2.014, 0.136, 0.13, 8)
    f.steps.push((a) => (rack.scale.z = 0.06 + 0.94 * ease(0.34, 0.89, a)))
  }
  for (let i = 0; i < 2; i++) {
    const deck = pivot(stage)
    const length = i ? 4.37 : 5.72
    f.on(deck)
    f.plate(honey, 0, 0, 0, length, 1.56, 0.31, 0, 0, PI / 2, 0.28)
    f.plate(iron, 0, 0.156, 0, length - 0.26, 1.41, 0.11, 0, 0, -PI / 2)
    f.plate(coal, 0, 0.217, 0, length - 0.59, 0.97, 0.03, 0, 0, -PI / 2)
    for (const j of both) {
      f.box(white, 0, 0.225, j * 0.568, length - 1, 0.034, 0.066)
      f.box(iron, 0, -0.13, j * 0.76, length - 0.81, 0.26, 0.157)
      f.box(amber, 0, -0.11, j * 0.85, length - 1.42, 0.078, 0.027)
      for (let n = 0; n < 3; n++)
        f.box(honey, length * 0.5 - 0.56 - n * 0.42, 0.245, j * 0.19, 0.12, 0.021, 0.47, 0, j * 0.59)
    }
    f.hoop(amber, 'y', -0.81, 0.246, 0, 0.406, 0.081, 0.026, 8)
    const bee = drone(f, deck, honey, amber, 0.84)
    f.steps.push((a, t) => {
      const u = ease(0.23 + 0.17 * i, 0.69 + 0.21 * i, a)
      deck.position.set(0.48 - i * 0.56, 0.16 + i * 0.16, s * (0.09 + 1.49 * i * u))
      deck.rotation.x = s * (1.52 - 1.57 * u)
      deck.rotation.z = 0.081 * u
      const fly = (s === 1) === !!i
      const beat = t * 1.72 + 2.47 * i + s
      const lift = ease(0.67, 1, a)
      bee.position.set(
        -0.81 + (fly ? 1.87 * lift + 0.56 * sin(beat) : 0),
        0.45 + (fly ? lift * (1.31 + 0.34 * cos(beat)) : 0.07),
        fly ? s * lift * (0.32 + 0.41 * sin(beat)) : 0,
      )
      bee.rotation.set(fly ? 0.21 * sin(beat) : 0, fly ? -0.24 * s : 0, fly ? -0.19 : 0)
    })
  }
}

// 圣光方舟 – a six-leaf articulated wing on each side. The envelope of
// each moving feather is determined by its hinge, not by scaling a sprite.
function wing(f, stage, s) {
  const hub = pivot(stage, 0.02, 0.34, s * 0.24)
  f.on(hub)
  f.tube(gold, -0.57, 0, 0, 0.53, 0, 0, 0.67, 0.63, 12)
  f.tube(iron, 0.45, 0, 0, 0.64, 0, 0, 0.52, 0.53, 12)
  f.tube(mint, 0.64, 0, 0, 0.74, 0, 0, 0.43, 0.37, 12)
  f.box(white, 0.768, 0, 0, 0.08, 0.51, 0.16)
  f.box(white, 0.77, 0, 0, 0.08, 0.16, 0.51)
  f.glow(mint, 0.82, 0, 0, 0.9)
  for (let i = 0; i < 6; i++) {
    const feather = pivot(hub, 0.39 - i * 0.271, 0.051 - i * 0.033, 0)
    const length = 3.71 - i * 0.096 - 0.019 * (i - 1) ** 2,
      h = 0.68 - i * 0.031
    f.on(feather)
    f.blade(gold, 0.12, 0, 0, length, h + 0.14, 0.26, 0.08)
    for (const j of both) {
      f.blade(ivory, 0.27, -0.021, j * 0.135, length - 0.14, h, 0.127, 0.09)
      f.blade(mint, 0.33, -0.09, j * 0.206, length - 0.47, h * 0.32, 0.041, 0.15)
    }
    f.blade(white, 0.55, h * 0.42, 0, length - 0.57, 0.072, 0.287, -0.11)
    f.box(iron, 0.48, 0, 0, 0.46, h, 0.46)
    f.box(gold, 0.64, 0, 0, 0.148, h + 0.08, 0.51)
    f.glow(mint, length, 0.08, -s * 0.21, 0.64, 0.57)
    f.steps.push((a) => {
      const u = ease(0.21 + i * 0.074, 0.67 + i * 0.064, a)
      feather.rotation.set(0, -s * (PI - (1.51 - 0.192 * i) * u), 0.12 + (1.014 - 0.171 * i) * u, 'YXZ')
      feather.scale.x = 0.19 + 0.81 * u
    })
  }
  f.on(hub)
  f.box(iron, -0.94, -0.092, 0, 1.27, 0.322, 0.36)
  f.box(gold, -0.94, -0.052, 0.196 * s, 1.21, 0.147, 0.081)
  f.steps.push((a, t) => {
    hub.rotation.x = s * (0.14 + 0.052 * sin(t * 1.9)) * a
    hub.position.y = 0.06 + 0.33 * ease(0.41, 0.73, a)
  })
}

function halo(f, main) {
  const halo = f.mount(main.yaw, -0.39, 2.05, 0)
  f.on(halo)
  f.hoop(gold, 'y', 0, 0, 0, 1.51, 0.13, 0.13, 24)
  f.hoop(mint, 'y', 0, -0.06, 0, 1.38, 0.074, 0.082, 24, 0.083)
  f.hoop(white, 'y', 0, 0.07, 0, 1.59, 0.074, 0.082, 24, 0.17)
  for (let j = 0; j < 6; j++) {
    const a = (PI * j) / 3
    f.box(ivory, cos(a) * 1.51, 0, -sin(a) * 1.51, 0.43, 0.23, 0.18, 0, a)
    f.glow(mint, cos(a) * 1.44, 0, -sin(a) * 1.44, 0.58, 0.63)
  }
  f.steps.push((a, t) => {
    const u = ease(0.41, 0.95, a)
    halo.scale.setScalar(0.01 + 0.99 * u)
    halo.rotation.set(0, t * 0.42, -0.05 + 0.34 * main.pivot.rotation.z, 'ZXY')
    halo.position.y = 0.83 + 1.38 * u + 0.19 * sin(t * 2) * u
  })
}

// 星轨主宰 – hinged photovoltaic arrays follow the azimuth of a dish
// suspended on a fork mount. Dark backing keeps the lattice readable.
function uplink(f, stage, s) {
  const mast = pivot(stage, -0.83, 0, s * 0.31)
  f.on(mast)
  f.tube(iron, 0, 0, 0, 0, 1.61, 0, 0.42, 0.24, 10)
  f.tube(teal, 0, 0.12, 0, 0, 0.68, 0, 0.5, 0.46, 10)
  f.tube(gold, 0, 0.59, 0, 0, 0.81, 0, 0.51, 0.48, 10)
  f.tube(cyan, 0, 1.1, 0, 0, 1.35, 0, 0.32)
  const fork = pivot(mast, 0, 1.49, 0)
  f.on(fork)
  for (const j of both) {
    f.box(gold, 0, 0.13, j * 0.46, 0.25, 0.84, 0.24)
    f.disk(steel, 0, 0.51, j * 0.45, 0.28, 0.29, 8)
    f.disk(cyan, 0, 0.51, j * 0.62, 0.15, 0.08, 8)
  }
  const dish = pivot(fork, 0, 0.52, 0)
  f.on(dish)
  f.tube(teal, -0.15, 0, 0, 0.34, 0, 0, 0.28, 1.22, 16)
  f.tube(iron, 0.33, 0, 0, 0.359, 0, 0, 1.18, 1.19, 16)
  f.hoop(gold, 'x', 0.37, 0, 0, 1.19, 0.14, 0.14, 16)
  f.hoop(cyan, 'x', 0.383, 0, 0, 0.93, 0.067, 0.05, 16, 0.1)
  f.hoop(teal, 'x', 0.382, 0, 0, 0.61, 0.24, 0.06, 16, 0.09)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    f.box(j % 3 ? steel : gold, 0.437, 0.82 * cos(a), 0.82 * sin(a), 0.121, 0.65, 0.04, 0, 0, a)
  }
  f.tube(teal, 0.33, 0, 0, 0.43, 0, 0, 0.349, 0.38, 12)
  f.tube(cyan, 0.43, 0, 0, 0.45, 0, 0, 0.26, 0.28, 12)
  for (let j = 0; j < 3; j++) {
    const a = (j * PI * 2) / 3
    f.tube(chrome, 0.42, cos(a), sin(a), 1.14, 0, 0, 0.056)
  }
  f.tube(gold, 0.94, 0, 0, 1.27, 0, 0, 0.17, 0.21)
  f.tube(cyan, 1.27, 0, 0, 1.42, 0, 0, 0.17, 0.09)
  f.glow(cyan, 1.39, 0, 0, 0.95, 0.78)
  f.steps.push((a, t) => {
    const u = ease(0.34, 0.91, a)
    mast.rotation.x = s * (1.5 - 1.09 * u)
    mast.scale.y = 0.21 + 0.79 * u
    fork.rotation.y = -s * (0.69 + 0.39 * sin(t * 1.33))
    dish.rotation.z = 0.61 * u
  })
  for (const j of both) {
    const panel = pivot(stage, j * 1.12, 0.22, s * 0.11)
    f.on(panel)
    f.plate(gold, 0, 0, 1.29, 1.92, 2.74, 0.18, 0, 0, PI / 2, 0.08)
    f.box(iron, 0, 0.1, 1.29, 1.77, 0.062, 2.55)
    for (let k = 0; k < 4; k++) {
      for (let l = 0; l < 3; l++) {
        f.box((k + l) % 2 ? 0x277ac0 : 0x47589d, -0.569 + l * 0.568, 0.142, 0.39 + k * 0.6, 0.51, 0.034, 0.54)
      }
      f.box(cyan, 0, 0.163, 0.67 + k * 0.6, 1.69, 0.026, 0.046)
    }
    f.steps.push((a) => {
      panel.rotation.set(-0.21 - 0.14 * j, s < 0 ? PI : 0, 0, 'YXZ')
      panel.rotation.x -= 1.12 * (1 - ease(0.22, 0.71, a))
      panel.scale.z = 0.13 + 0.87 * ease(0.3, 0.85, a)
    })
  }
}

// Embers and diamond dust use the existing additive palette. Every
// trajectory is a closed function of time so a replay can seek backwards.
function plumeDust(f, stage, s, hot) {
  if (!f.fx) return
  for (let i = 0; i < 7; i++) {
    const mote = pivot(stage)
    const c = hot ? (i % 2 ? amber : fire) : i % 2 ? cyan : white
    f.on(mote)
    f.fx.shard(c, 0, 0, 0, 0.044, hot ? 0.14 : 0.084, 0.044)
    f.glow(c, 0, 0, 0, hot ? 0.247 : 0.214, 0.63)
    const x = hot ? cos(2.39 * i) * 0.91 : 1.6 * sin(i * 2.74)
    const z = 0.8 + 0.66 * sin(i * 2.39)
    f.steps.push((a, t, quiet) => {
      if (quiet) return
      const u = (t * (hot ? 1.21 : 0.49) + 0.241 * i + 0.23 * s + 1) % 1
      mote.position.set(
        x - u * (hot ? 1.38 : 0.74),
        0.94 + u * 2.39,
        s * (z + u * (0.73 + 0.27 * sin(i + t * 4))),
      )
      mote.rotation.z = hot ? 0.44 : t * 3.4 + i
      mote.scale.setScalar(0.01 + ease(0.63, 1, a) * sin(PI * u))
    })
  }
}

// Follow the separate authored joints, not just the traverse. On the
// close LOD the old pressure animation opens these rails, vanes and
// rotors independently. The additional parts inherit it without writing
// into the imported rig, even halfway through a shot.
function gunHardware(f, main, slide, k) {
  const sockets = main.rig?.joints
  if (!sockets) return
  // Far tiers can omit decorative hinges. Reconstruct only their bind
  // position on an owned pivot so the attachment follows either LOD.
  const attachment = (name, x, y, z) => {
    if (sockets[name]) return f.mount(sockets[name])
    const mount = f.mount(main.slide, x, y, z)
    f.steps.push(() => {
      const socket = sockets[name]
      if (socket && mount.parent !== socket) {
        socket.add(mount)
        mount.position.set(0, 0, 0)
      }
    })
    return mount
  }
  if (k === 0) {
    for (const s of both) {
      const rail = attachment(s > 0 ? 'RailTop' : 'RailBase', 0.21, s * 0.4, 0)
      f.on(rail)
      f.box(iron, 1.41, 0, 0, 2.23, 0.193, 0.81)
      for (const j of both) {
        const fork = pivot(rail, 0.76, 0, 0.31 * j)
        f.on(fork)
        f.box(iron, 1.13, 0, 0, 2.28, 0.211, 0.204)
        f.box(gold, 1.35, s * 0.109, 0, 1.63, 0.073, 0.161)
        f.box(cyan, 1.03, 0, 0.111 * j, 1.89, 0.081, 0.041)
        f.plate(red, 2.29, 0, 0, 0.68, 0.281, 0.297)
        f.box(gold, 2.52, 0, 0, 0.128, 0.31, 0.337)
        f.box(iron, 2.71, 0, 0, 0.27, 0.26, 0.26)
        f.box(white, 2.856, 0, 0, 0.046, 0.134, 0.139)
        f.glow(cyan, 2.89, 0, 0, 0.56, 0.47)
        f.steps.push((a) => {
          const u = ease(0.41, 0.91, a)
          fork.rotation.y = -0.176 * j * u
          fork.rotation.z = 0.077 * s * u
          fork.position.x = 0.18 + 0.58 * u
        })
      }
      f.steps.push((a, time, quiet, anchor) => {
        const safe = s > 0 ? 1 : 1 - 0.6 * boardingClearance(main, anchor)
        rail.scale.setScalar(0.01 + 0.99 * ease(0.14, 0.53, a) * safe)
      })
    }
  } else if (k === 1) {
    const collar = pivot(slide)
    f.on(collar)
    f.hoop(iron, 'x', 0, 0, 0, 0.971, 0.263, 0.473, 8)
    f.hoop(gold, 'x', 0.224, 0, 0, 0.974, 0.189, 0.128, 8, 0.18)
    f.hoop(amber, 'x', 0.296, 0, 0, 0.973, 0.081, 0.083, 8, 0.33)
    for (const s of both) {
      f.box(navy, 0, 0.08, s, 0.687, 0.614, 0.317)
      f.box(gold, 0.327, 0.08, s, 0.154, 0.419, 0.259)
      f.box(white, 0.411, 0.08, s, 0.069, 0.299, 0.129)
    }
    f.steps.push((a) => {
      const u = ease(0.28, 0.87, a)
      collar.position.x = 0.71 + 1.63 * u
      collar.scale.setScalar(0.14 + 0.86 * u)
    })
  } else if (k === 4) {
    for (let j = 0; j < 6; j++) {
      const socket = attachment(
        j ? 'Vane.00' + j : 'Vane',
        0.51,
        0.61 * cos((j * PI) / 3),
        0.61 * sin((j * PI) / 3),
      )
      socket.rotation.x = (j * PI) / 3
      const vent = pivot(socket, 0.86, 0.241, 0)
      f.on(vent)
      f.plate(iron, 0.71, 0, 0, 1.71, 0.263, 0.39)
      f.box(red, 0.716, 0.13, 0, 1.36, 0.147, 0.413)
      f.box(amber, 0.93, -0.139, 0, 1.09, 0.077, 0.29)
      f.box(gold, 1.32, 0.014, 0, 0.149, 0.409, 0.441)
      f.box(fire, 1.564, 0, 0, 0.043, 0.106, 0.257)
      f.glow(orange, 1.602, 0.02, 0, 0.523, 0.44)
      f.steps.push((a, t, quiet, anchor) => {
        const safe = j > 1 && j < 5 ? 1 - 0.86 * boardingClearance(main, anchor) : 1
        const u = ease(0.26 + 0.062 * (j % 2), 0.85, a) * safe
        vent.rotation.z = u * (0.239 + 0.049 * sin(t * 5 + j))
        vent.scale.setScalar(0.063 + 0.937 * u)
      })
    }
  } else if (k === 5) {
    for (const j of both) {
      const wing = attachment(j > 0 ? 'Vane.001' : 'Vane', 0.15, 0.22, j * 0.8)
      f.on(wing)
      f.plate(iron, 0.671, 0.021, 0.491 * j, 1.24, 0.76, 0.219)
      f.disk(gold, 0.671, 0.041, 0.603 * j, 0.371, 0.149, 6)
      f.disk(coal, 0.671, 0.041, 0.707 * j, 0.281, 0.122, 6)
      for (let i = 0; i < 3; i++) {
        const a = (2 * PI * i) / 3
        f.disk(amber, 0.671 + 0.143 * sin(a), 0.041 + 0.143 * cos(a), 0.773 * j, 0.103, 0.044, 6)
      }
      const antenna = pivot(wing, 0.446, 0.353, j * 0.441)
      f.on(antenna)
      f.tube(iron, 0, 0, 0, 0, 0.796, 0, 0.129, 0.067)
      f.tube(gold, 0, 0.676, 0, 0, 0.886, 0, 0.154, 0.132)
      f.shard(white, 0, 0.911, 0, 0.117, 0.154, 0.117)
      f.glow(amber, 0, 0.931, 0, 0.56)
      f.steps.push((a) => {
        const u = ease(0.29, 0.82, a)
        wing.scale.setScalar(0.11 + 0.89 * u)
        antenna.rotation.set(j * 0.25, 0, 1.53 - 0.94 * u)
      })
    }
  } else if (k === 7) {
    const orbit = attachment('Rotor.001', 1.88, 0, 0)
    f.on(orbit)
    f.hoop(gold, 'x', 0, 0, 0, 1.349, 0.073, 0.16, 20, 0.19)
    f.hoop(cyan, 'x', 0.072, 0, 0, 1.397, 0.049, 0.082, 20, 0.08)
    for (let j = 0; j < 3; j++) {
      const a = (j * PI * 2) / 3,
        y = 1.34 * cos(a),
        z = 1.34 * sin(a)
      f.box(iron, 0, y, z, 0.559, 0.311, 0.281, 0, 0, a)
      f.box(teal, 0, y, z, 0.347, 0.389, 0.389, 0, 0, a)
      f.box(white, 0.293, y, z, 0.063, 0.131, 0.162, 0, 0, a)
      f.glow(cyan, 0.327, y, z, 0.59)
    }
    f.steps.push((a, t) => {
      orbit.scale.setScalar(0.07 + 0.93 * ease(0.24, 0.86, a))
      orbit.rotation.x = t * 0.74
    })
  }
}

const extensions = [salvo, bastion, tesla, frost, furnace, flight, wing, uplink]
export function transformHead(f, car) {
  const main = car.main,
    k = main.index
  const base = f.mount(car.root),
    slide = f.mount(main.slide)
  gunHardware(f, main, slide, k)
  for (const s of both) {
    const stage = sponson(f, base, main, k, s)
    mantle(f, slide, k, s)
    extensions[k](f, stage, s)
    if (k === 3) fangs(f, slide, s)
    if (k === 3 || k === 4) plumeDust(f, stage, s, k === 4)
  }
  if (k === 1) prow(f, base)
  if (k === 2) accelerator(f, slide, main)
  if (k === 6) halo(f, main)
  f.steps.push((a) => {
    base.scale.z = 0.53 + 0.47 * ease(0, 0.21, a)
    slide.scale.setScalar(0.05 + 0.95 * ease(0.08, 0.31, a))
  })
}
