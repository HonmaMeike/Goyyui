import { advancedWeapon, equipmentBay, fittedTrim } from './steelModels.js'
import { souvenir } from './fleetCharms.js'
import { Batch, group, glow, PI } from './scene.js'
import { chassis as wheels, engine } from './railArt.js'
import { chassis, weapons, bodyForm, gunStage } from './fleetCatalog.js'
const sides = [-1, 1]
const ink = 0x17222f,
  carbon = 0x354357,
  alloy = 0x647489,
  cream = 0xf3ddad,
  gold = 0xffb343,
  warm = 0xffdc86
const coats = [
  [0x307dbb, 0x71edff],
  [0xeee0bf, 0xffbb60],
  [0x463765, 0xe29cff],
  [0xc54330, 0xffd961],
  [0x12876d, 0x8cffe5],
  [0x94bbd2, 0xecfff8],
]
function wagon(b, l, id, color) {
  wheels(b, 4.24)
  const tall = id === 'cargo' || id === 'volt',
    y = tall ? 2.54 : id === 'sky' ? 1.87 : 2.24
  b.box(ink, 0, (1 + y) / 2, 0, 4.14, y - 1, 2.13)
  b.box(carbon, 0, y, 0, 4.22, 0.19, 2.33)
  b.box(ink, 0, y + 0.105, 0, 3.98, 0.09, 2.01)
  for (const j of sides) {
    b.box(color, 0, y - 0.12, 1.12 * j, 4.32, 0.19, 0.15)
    b.box(color, 0, 1.16, j * 1.08, 4.21, 0.24, 0.14)
    for (const s of sides) {
      b.box(alloy, 1.98 * s, (1 + y) / 2, j * 1.12, 0.14, y - 0.94, 0.18)
      l.box(warm, 1.98 * s, y - 0.12, j * 1.223, 0.13, 0.16, 0.025)
      b.box(ink, 1.63 * s, y + 0.08, j * 0.84, 0.65, 0.11, 0.21)
      b.box(color, 1.63 * s, y + 0.14, j * 0.84, 0.46, 0.046, 0.16)
    }
    if (id === 'guard') {
      for (let p = -2; p <= 2; p++) {
        const x = p * 0.74
        b.box(color, x, 1.64, j * 1.147, 0.66, 0.68, 0.26, 0, 0, -0.17 * j)
        b.box(ink, x, 1.71, j * 1.288, 0.53, 0.2, 0.045)
        l.box(warm, x, 1.71, j * 1.31, 0.39, 0.082, 0.026)
        b.cyl(cream, x, 1.42, j * 1.349, 0.06, 0.06, 0.04, 6, 0, 0, PI / 2)
      }
    } else if (id === 'cargo') {
      for (let p = -2; p <= 2; p++) {
        const x = p * 0.746
        b.box(0x235159, x, 1.82, j * 1.102, 0.69, 1.08, 0.12)
        l.box(warm, x, 2, j * 1.18, 0.54, 0.42, 0.04)
        b.box(color, x, 1.49, j * 1.18, 0.55, 0.09, 0.055)
      }
      for (const s of sides) {
        b.box(color, s * 1.09, 1.8, j * 1.2, 0.085, 1.09, 0.09)
        b.box(cream, 1.37 * s, 1.53, j * 1.21, 0.32, 0.18, 0.1)
      }
    } else if (id === 'forge') {
      for (let i = -1; i <= 1; i++) {
        const x = i * 1.21
        b.cyl(color, x, 1.61, j * 1.11, 0.48, 0.5, 0.21, 10, 0, 0, PI / 2)
        b.cyl(ink, x, 1.61, j * 1.24, 0.39, 0.39, 0.13, 10, 0, 0, PI / 2)
        l.cyl(0xff7838, x, 1.61, j * 1.32, 0.31, 0.31, 0.035, 10, 0, 0, PI / 2)
        for (const k of sides) b.box(ink, x + k * 0.119, 1.61, j * 1.36, 0.063, 0.67, 0.092)
      }
      for (const s of sides) {
        b.cyl(ink, 1.79 * s, y + 0.28, j * 0.82, 0.18, 0.2, 0.45)
        b.cyl(color, 1.79 * s, y + 0.55, j * 0.82, 0.22, 0.21, 0.17)
        l.cyl(0xff9928, 1.79 * s, y + 0.642, j * 0.82, 0.157, 0.157, 0.019)
      }
    } else if (id === 'frost') {
      for (const x of [-1.34, 0, 1.34]) {
        b.tube(0x43788c, x - 0.58, 1.61, j * 1.06, x + 0.58, 1.61, j * 1.06, 0.39, 0.39, 10)
        l.tube(0x82eaf6, x - 0.39, 1.61, j * 1.06, x + 0.39, 1.61, j * 1.06, 0.404, 0.404, 10)
        b.tube(cream, x - 0.1, 1.61, j * 1.06, x + 0.1, 1.61, j * 1.06, 0.42, 0.42, 10)
      }
    } else if (id === 'volt') {
      for (let i = -3; i <= 3; i++) {
        const x = i * 0.51
        b.cyl(color, x, 1.82, j * 1.12, 0.219, 0.219, 1.05)
        b.cyl(ink, x, 1.87, j * 1.13, 0.221, 0.221, 0.78)
        l.cyl(i % 2 ? 0x84e7ff : 0xee8dff, x, 1.83, j * 1.13, 0.224, 0.224, 0.59)
      }
      b.box(ink, 0, 1.8, j * 1.366, 4, 0.09, 0.08)
    } else if (id === 'sky') {
      for (let i = -2; i <= 2; i++) {
        b.box(alloy, i * 0.66, 1.5, j * 1.14, 0.6, 0.35, 0.2, 0.12)
        l.box(0x8ef9ff, i * 0.66, 1.5, j * 1.25, 0.44, 0.09, 0.04, 0.12)
      }
      b.box(color, 0, 1.73, j * 1.52, 2.64, 0.11, 1.06, 0, j * 0.38)
      b.box(ink, -1.34, 1.95, j * 1.94, 0.83, 0.44, 0.14, 0.23)
      l.box(0xff88a7, -1.24, 2.12, j * 1.94, 0.7, 0.07, 0.155, 0.23)
    } else equipmentBay(b, l, id, color, j)
  }
  return y + 0.135
}
// Upgrades add physical skirts, outriggers, a canopy and, later, rotating sets
// of fins and light bars. Chassis silhouettes and working turrets stay legible.
function trim(b, l, isLoco, top, level, color, light) {
  const { count, cycle } = bodyForm(level)
  if (count < 2) return
  const len = isLoco ? 5.3 : 4.08
  for (const j of sides) {
    b.box(ink, 0, 1, j * 1.29, len, 0.25, 0.13)
    b.box(color, 0, 1.04, j * 1.37, len - 0.08, 0.21, 0.08)
    for (const s of sides) {
      const x = len * s * 0.351
      b.box(carbon, x, 0.78, j * 1.37, len * 0.27, 0.33, 0.15)
      for (let k = -1; k <= 1; k++) l.box(light, x + k * 0.27, 0.84, j * 1.453, 0.13, 0.21, 0.018, -0.48)
    }
    if (count < 3) continue
    b.box(carbon, 0, top - 0.036, j * 1.29, len * 0.87, 0.2, 0.52)
    l.box(light, 0, top + 0.011, j * 1.545, len * 0.74, 0.052, 0.04)
    for (const s of sides) {
      b.box(color, s * len * 0.37, top + 0.045, j * 1.247, 0.74, 0.24, 0.55)
      b.box(alloy, s * len * 0.37, top - 0.37, j * 1.43, 0.45, 0.71, 0.21, 0.12)
      l.box(light, s * len * 0.37, top - 0.32, j * 1.55, 0.27, 0.39, 0.04, 0.12)
    }
    if (!cycle) continue
    const fins = 1 + ((cycle - 1) % 3)
    for (let i = 0; i < fins; i++) {
      const x = -len * 0.32 + i * 0.51
      b.box(ink, x, top + 0.26, j * 1.37, 0.35, 0.94, 0.13, 0.45)
      b.box(color, x - 0.14, top + 0.48, j * 1.38, 0.29, 0.6, 0.18, 0.45)
      l.box(light, x - 0.25, top + 0.72, j * 1.38, 0.31, 0.09, 0.2, 0.45)
    }
    const end = cycle % 2 ? 0.13 : -0.13
    b.box(ink, 0, 0.92, j * 1.5, len * 0.45, 0.45, 0.18, end)
    l.box(light, 0, 0.92, j * 1.611, len * 0.4, 0.116, 0.06, end)
    b.cyl(gold, 0, 1, j * 1.64, 0.27, 0.27, 0.18, 6, 0, 0, PI / 2)
    b.cyl(ink, 0, 1, j * 1.745, 0.179, 0.179, 0.056, 6, 0, 0, PI / 2)
    l.cyl(light, 0, 1, j * 1.79, 0.084, 0.084, 0.037, 5, 0, 0, PI / 2)
  }
}

// Mount weapon upgrades directly in the existing rigid batches. This keeps
// draw calls independent of research level even on a 28-gun train.
function gunTrim(b, l, id, stage) {
  if (!stage) return
  const paint = weapons[id].paint
  const high = id === 'rocket' || id === 'arc'
  const sight = high ? 0.86 : 0.56
  const rear = id === 'arc' ? -0.6 : -0.28
  b.box(ink, rear, sight, 0, 0.68, 0.31, 0.56)
  b.box(gold, rear, sight + 0.15, 0, 0.71, 0.075, 0.56)
  l.box(0x9ffff6, rear + 0.352, sight, 0, 0.06, 0.162, 0.38)
  if (stage < 2) return
  const [trim, glow] = stage >= 3 ? coats[(stage - 3) % coats.length] : [alloy, paint]
  for (const side of sides) {
    const z = side * (high || id === 'frost' || id === 'ember' ? 0.79 : 0.64)
    if (id === 'rail' || id === 'flak') {
      b.box(trim, 1.27, 0.1, z, 1.4, 0.38, 0.15, 0, -0.09 * side)
      l.box(glow, 1.32, 0.27, z, 1.31, 0.08, 0.162, 0, -0.09 * side)
    } else if (id === 'arc') {
      b.cyl(trim, -0.1, 0.42, z, 0.18, 0.25, 1.23, 7)
      l.ball(paint, -0.1, 1.14, z, 0.21, 0.32, 0.21)
    } else {
      b.box(trim, 0.05, 0.14, z, 1.29, 0.84, 0.17, 0, 0, -0.075 * side)
      l.box(paint, 0.06, 0.31, z + side * 0.095, 1.02, 0.145, 0.059)
    }
    if (stage >= 3) {
      b.box(carbon, -0.57, 0.34, z, 0.38, 1.32, 0.22, 0.54)
      b.box(trim, -0.74, 0.65, z, 0.62, 1.02, 0.24, 0.54)
      l.box(glow, -0.82, 0.68, z + side * 0.132, 0.15, 0.98, 0.057, 0.54)
      l.box(warm, -0.95, 1.1, z, 0.64, 0.11, 0.253, 0.54)
    }
  }
}
// The pivot yaws around Y. The barrel pitches around Z and slides back under recoil.
export function armament(root, id, x, y, z, scale, op, angle, level, rig) {
  const color = weapons[id].paint
  const yaw = group(root, x, y, z, scale)
  yaw.rotation.y = angle
  const cradle = new Batch()
  cradle.cyl(ink, 0, 0.115, 0, 0.69, 0.78, 0.28, 10)
  cradle.cyl(alloy, 0, 0.275, 0, 0.55, 0.69, 0.19, 10)
  cradle.cyl(op === null ? carbon : gold, 0, 0.36, 0, 0.52, 0.52, 0.08, 10)
  for (const j of sides) cradle.box(color, -0.075, 0.56, 0.52 * j, 0.89, 0.53, 0.2, 0.05)
  yaw.add(cradle.build())
  const pitch = group(yaw, 0, 0.75, 0),
    kick = group(pitch)
  const b = new Batch(),
    l = new Batch()
  let tip = 1.88,
    height = 0
  b.box(carbon, -0.1, -0.04, 0, 1.04, 0.67, 0.91)
  b.box(ink, -0.22, 0.31, 0, 0.81, 0.13, 0.8)
  b.box(color, -0.22, 0.365, 0, 0.59, 0.092, 0.68)
  if (op !== null) l.box(0x99ffe9, -0.645, 0, 0, 0.05, 0.22, 0.48)
  if (weapons[id].affinity) {
    ;[tip, height] = advancedWeapon(b, l, id, color)
  } else if (id === 'rocket') {
    b.box(ink, 0.16, 0.17, 0, 1.44, 0.85, 1.41, 0.11)
    b.box(color, 0.14, 0.56, 0, 1.25, 0.17, 1.34, 0.11)
    for (const j of [-1, 0, 1])
      for (const h of [0, 0.38]) {
        b.cyl(alloy, 0.89, h + 0.06, j * 0.425, 0.208, 0.208, 0.26, 8, PI / 2)
        b.cyl(ink, 1.028, h + 0.06, j * 0.425, 0.177, 0.177, 0.045, 8, PI / 2)
        l.tube(0xff673a, 1.046, h + 0.06, j * 0.425, 1.17, h + 0.06, j * 0.425, 0.125, 0.02)
      }
    tip = 1.13
    height = 0.25
  } else if (id === 'arc') {
    b.cyl(ink, 0, 0.56, 0, 0.23, 0.42, 0.49)
    for (let h = 0.51; h < 1.38; h += 0.21) {
      b.cyl(ink, 0, h, 0, 0.199, 0.199, 0.32)
      l.cyl(color, 0, h, 0, 0.449, 0.449, 0.084, 10)
    }
    b.ball(0x80779a, 0, 1.47, 0, 0.44, 0.47, 0.44)
    l.ball(0xefd4ff, 0.009, 1.56, 0, 0.43, 0.44, 0.43)
    tip = 0
    height = 1.74
  } else if (id === 'flak') {
    for (const j of sides) {
      b.box(color, 0.55, 0.12, 0.43 * j, 1.06, 0.42, 0.43, 0.065)
      b.tube(ink, 0.84, 0.16, 0.43 * j, 2.1, 0.16, 0.43 * j, 0.161, 0.13, 8)
      b.tube(alloy, 1.21, 0.16, 0.43 * j, 1.49, 0.16, 0.43 * j, 0.21, 0.21)
      l.tube(color, 1.98, 0.16, 0.43 * j, 2.11, 0.16, 0.43 * j, 0.156, 0.156)
    }
    tip = 2.1
    height = 0.16
  } else if (id === 'rail') {
    b.box(ink, 1.32, 0, 0, 2.24, 0.43, 0.54)
    for (const j of sides) {
      b.box(alloy, 1.27, 0, j * 0.32, 2.51, 0.49, 0.14)
      l.box(color, 1.53, 0.252, j * 0.3, 1.83, 0.021, 0.11)
      l.box(color, 1.47, 0.012, j * 0.41, 1.99, 0.16, 0.064)
    }
    b.box(ink, 2.47, 0, 0, 0.32, 0.55, 0.94)
    l.box(color, 2.65, 0, 0, 0.041, 0.33, 0.52)
    tip = 2.65
  } else if (id === 'burst') {
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3
      b.cyl(ink, 1.06, Math.sin(a) * 0.267, Math.cos(a) * 0.267, 0.099, 0.099, 1.6, 6, PI / 2)
    }
    b.cyl(color, 0.63, 0, 0, 0.433, 0.413, 0.48, 8, PI / 2)
    b.cyl(alloy, 1.54, 0, 0, 0.395, 0.395, 0.3, 8, PI / 2)
    l.cyl(warm, 1.69, 0, 0, 0.388, 0.388, 0.053, 8, PI / 2)
  } else if (id === 'laser') {
    b.tube(carbon, 0.29, 0, 0, 1.12, 0, 0, 0.54, 0.42, 10)
    b.cyl(gold, 1.12, 0, 0, 0.546, 0.546, 0.17, 10, PI / 2)
    l.ball(0xfff0a3, 1.26, 0, 0, 0.32, 0.41, 0.41)
    for (const j of sides) b.box(cream, 1.05, 0, j * 0.498, 1.52, 0.23, 0.151, 0, j * 0.11)
    tip = 1.58
  } else {
    const ice = id === 'frost'
    for (const j of sides) {
      b.cyl(ink, -0.48, 0.21, 0.45 * j, 0.276, 0.276, 1.12)
      l.cyl(color, -0.48, 0.31, 0.45 * j, 0.286, 0.286, 0.54)
      b.cyl(alloy, -0.48, 0.82, 0.45 * j, 0.18, 0.25, 0.16)
    }
    b.tube(ink, 0.3, 0, 0, 1.03, 0, 0, 0.31, 0.22)
    b.tube(color, 0.88, 0, 0, 1.51, 0, 0, 0.26, ice ? 0.53 : 0.43)
    b.cyl(ink, 1.55, 0, 0, 0.4, 0.4, 0.12, 8, PI / 2)
    l.cyl(color, 1.627, 0, 0, 0.313, 0.313, 0.03, 8, PI / 2)
    if (!ice) l.tube(warm, 1.67, 0, 0, 2.1, 0, 0, 0.141, 0.01)
    tip = 1.67
  }
  fittedTrim(b, l, rig, id)
  if (id === 'burst' && rig?.route) tip = [tip, 2.31, 2.64, 1.9][rig.route]
  gunTrim(b, l, id, gunStage(level))
  kick.add(b.build(), l.build('light'))
  const muzzle = group(kick, tip, height, 0)
  return { yaw, pitch, kick, muzzle, id, angle, last: -5 }
}
const decks = [
  [],
  [[0, 0]],
  [
    [1.04, 0],
    [-1.04, 0],
  ],
  [
    [1.1, 0],
    [-1, -0.749],
    [-1, 0.749],
  ],
  [
    [1.01, -0.75],
    [-1.01, -0.75],
    [1.01, 0.75],
    [-1.01, 0.75],
  ],
]
export function trainModel(scene, c, x, charm = null, refit = 0, lab = {}, rigs = {}) {
  const root = group(scene, x, 0, 0),
    isLoco = c.id === 'engine'
  const { count, cycle } = bodyForm(c.lv)
  const [paint, light] = cycle ? coats[(cycle - 1) % coats.length] : [chassis[c.id].paint, warm]
  const b = new Batch(),
    l = new Batch(),
    towers = new Map()
  let top
  if (isLoco) {
    engine(b, paint)
    top = count === 1 ? 2.836 : 3.3
    if (count > 1) {
      b.box(ink, -0.91, 2.92, 0, 2.56, 0.54, 1.9)
      b.box(paint, -0.1, 3.214, 0, 4.35, 0.17, 2.34)
    }
    for (const j of sides) {
      if (charm !== null) souvenir(root, charm, 1.42, 1.608, j * 1.336, 0.466, j < 0 ? PI : 0)
      l.cyl(light, 3.063, 1.75, j * 0.838, 0.194, 0.194, 0.08, 10, PI / 2)
      glow(root, light, 3.19, 1.75, j * 0.838, 1.95, 0.85)
    }
  } else top = wagon(b, l, c.id, paint)
  trim(b, l, isLoco, top, c.lv, paint, light)
  // The chosen package remains legible over every late-game livery.
  if (refit)
    for (const side of sides) {
      if (refit === 1) {
        for (let i = 0; i < 3; i++) {
          const x = -1.52 + i * 0.39
          b.box(ink, x, top + 0.07, side * 1.41, 0.27, 0.86, 0.16, 0.44)
          l.box(0xff9f44, x - 0.09, top + 0.25, side * 1.51, 0.13, 0.53, 0.1, 0.44)
        }
        l.box(0xffd675, 0.62, top - 0.12, side * 1.46, 1.4, 0.094, 0.13)
      } else {
        for (let i = -1; i <= 1; i++) {
          const x = i * 0.96
          b.box(ink, x, 1.54, side * 1.55, 0.924, 1.06, 0.16, 0, 0, -0.18 * side)
          b.box(0x597ca2, x, 1.58, side * 1.64, 0.83, 0.88, 0.17, 0, 0, -0.18 * side)
          l.box(0x90eaff, x, 1.65, side * 1.75, 0.55, 0.09, 0.08)
        }
      }
    }
  c.mounts.forEach(({ gun, op }, i) => {
    const [px, z] = decks[count][i],
      x = isLoco && count === 1 ? -1.03 : px
    const scale = [0, 0.97, 0.84, 0.74, 0.71][count]
    const y = top + 0.1 + (count > 2 && z < 0 ? 0.12 : 0)
    b.cyl(ink, x, y - 0.061, z, scale * 0.86, scale * 0.891, 0.11, 10)
    l.cyl(gun ? weapons[gun].paint : 0x7cedae, x, y, z, scale * 0.757, scale * 0.764, 0.035, 10)
    if (gun)
      towers.set(
        c.id + '-' + i,
        armament(
          root,
          gun,
          x,
          y,
          z,
          scale,
          op,
          (z <= 0 ? 0.51 : -0.43) + (i % 2 ? 0.62 : 0),
          lab[gun] || 1,
          rigs[c.id + '-' + i],
        ),
      )
    else {
      b.cyl(carbon, x, y + 0.04, z, scale * 0.681, scale * 0.697, 0.09, 10)
      l.box(0xa6ffe2, x, y + 0.092, z, scale * 0.81, 0.022, 0.13)
      l.box(0xa6ffe2, x, y + 0.092, z, 0.13, 0.022, scale * 0.81)
    }
  })
  if (c.id === 'silo' || c.id === 'carrier') {
    const id = c.id === 'silo' ? 'barrage' : 'swarm'
    const yaw = group(root, 0, top + 0.44, -1.24),
      pitch = group(yaw),
      kick = group(pitch),
      muzzle = group(kick)
    towers.set(c.id + '-aux', { yaw, pitch, kick, muzzle, id, angle: 0, last: -5 })
  }
  root.add(b.build(), l.build('light'))
  return { root, towers, top, id: c.id }
}
export function disposeCar(model) {
  model.root.removeFromParent()
  model.root.traverse((m) => {
    if (m.isSprite) m.material.dispose()
    else m.geometry?.dispose()
  })
}
