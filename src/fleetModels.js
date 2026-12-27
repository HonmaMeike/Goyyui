import { fittedTrim } from './steelModels.js'
import { Batch, group, PI } from './scene.js'
import { chassis, weapons, bodyForm, gunStage } from './fleetCatalog.js'
import { fitStock, detachStock, liveries } from './foundry.js'
const sides = [-1, 1]
const ink = 0x17222f,
  carbon = 0x354357,
  alloy = 0x647489,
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
// Keep the existing gun finishes separate from the carriage paint cycle.
const carCoats = coats.slice()
carCoats[4] = [0xd88345, 0xffe6aa]
function trim(b, l, top, level, color, light) {
  const { count, cycle } = bodyForm(level)
  if (count < 2) return
  const len = 4.08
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
  const mount = group(root, x, y, z, scale)
  const stage = gunStage(level || 1)
  const accents = op == null ? [undefined, 0x7e93a9] : []
  const stock = fitStock(mount, 'gun-' + id, 2.35, accents)
  const { Traverse: yaw, Elevation: pitch, Slide: kick, Muzzle: muzzle } = stock.joints
  yaw.rotation.y = angle
  const ports = Object.entries(stock.joints)
    .filter(([key]) => key.startsWith('Port'))
    .map(([, node]) => node)
  if (rig?.route || rig?.parts || stage) {
    const b = new Batch(),
      l = new Batch()
    fittedTrim(b, l, rig, id)
    gunTrim(b, l, id, stage)
    if (b.p.length) kick.add(b.build())
    if (l.p.length) kick.add(l.build('light'))
    if (id === 'burst' && rig?.route) muzzle.position.x = [0, 2.34, 2.65, 2.1][rig.route]
  }
  return { yaw, pitch, kick, muzzle, ports, stock, id, angle, last: -5 }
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
export function trainModel(scene, c, x, refit = 0, lab = {}, rigs = {}) {
  const root = group(scene, x, 0, 0)
  const { count, cycle } = bodyForm(c.lv)
  const model = c.model || c.id
  const key = 'car-' + model
  const [paint, light] = cycle
    ? carCoats[(cycle - 1) % carCoats.length]
    : [liveries[key]?.[1] ?? liveries[key]?.[0] ?? chassis[c.id].paint, warm]
  const b = new Batch(),
    l = new Batch(),
    towers = new Map()
  const stock = fitStock(root, key, 4.28, cycle ? [paint] : [])
  if (stock.joints.Roof) stock.joints.Roof.visible = c.mounts.length === 0
  const top = (model === 'cargo' || model === 'volt' ? 2.54 : model === 'sky' ? 1.87 : 2.24) + 0.15
  trim(b, l, top, c.lv, paint, light)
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
      x = px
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
    const yaw = group(stock.joints.Aux),
      pitch = group(yaw),
      kick = group(pitch),
      muzzle = group(kick)
    towers.set(c.id + '-aux', { yaw, pitch, kick, muzzle, id, angle: 0, last: -5 })
  }
  if (b.p.length) root.add(b.build())
  if (l.p.length) root.add(l.build('light'))
  return { root, towers, top, stock, id: c.id }
}
export function disposeCar(model) {
  model.root.removeFromParent()
  detachStock(model.root)
}
