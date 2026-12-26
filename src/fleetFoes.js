import { Batch, group, place, PI, vec, rand } from './scene.js'
import { titan } from './railTitan.js'
import { machineSun } from './sunEngine.js'
import { bug } from './railArt.js'
import { hazards, regions, weatherHigh, barrier } from './fleetRoutes.js'

const sides = [-1, 1]
const navy = 0x20243c,
  iron = 0x404963,
  gold = 0xc38d32,
  ivory = 0xfde5b5

// The two wing rigs share the same hinge but have different silhouettes.
// Frost wings open in a crystal fan. The falcon's feathers sweep backwards.
function bird(root, b, l, kind, boss) {
  const ice = kind === 'rime',
    shell = ice ? 0x28629c : 0x287a85,
    rim = ice ? 0xb5f5ff : 0xf9bd57
  b.ball(navy, -0.06, 0.79, 0, 0.99, 0.38, 0.43)
  b.ball(shell, 0.1, 0.916, 0, 0.67, 0.412, 0.493)
  b.ball(ice ? 0xd4f2ff : ivory, 0.642, 0.944, 0, 0.461, 0.327, 0.371)
  b.tube(ice ? 0x3f628c : gold, 0.994, 0.893, 0, 1.42, 0.651, 0, 0.215, 0.014)
  b.tube(shell, -0.438, 0.796, 0, -1.66, 1.144, 0, 0.337, 0.025)
  for (const s of sides) {
    l.ball(0xff6645, 0.921, 1.011, 0.229 * s, 0.106, 0.066, 0.087)
    b.tube(shell, 0.654, 1.086, 0.16 * s, 0.163, 1.426, 0.33 * s, 0.125, 0.027)
    b.tube(rim, -0.66, 0.787, 0.131 * s, -1.493, 0.96, 0.527 * s, 0.166, 0)
    if (boss) {
      b.tube(rim, 0.633, 1.225, s * 0.163, 0.345, 1.772, 0.452 * s, 0.133, 0)
      l.ball(ice ? 0x45faff : 0xffad48, 0.658, 1.327, s * 0.132, 0.099, 0.098, 0.096)
    }
  }
  return sides.map((s) => {
    const wing = new Batch()
    for (let i = 0; i < 5; i++) {
      const x = 0.429 - 0.253 * i,
        tip = x - (ice ? 0.56 : 0.999) - i * 0.079
      const z = s * ((boss ? 2.36 : 1.9) - i * 0.203)
      const y = ice ? 0.867 - i * 0.163 : 0.338 - i * 0.042
      wing.tube(i % 2 ? shell : rim, x, 0, 0, tip, y, z, 0.209, 0.017, 5)
      wing.tube(i % 2 ? rim : shell, x, 0.048, 0, x - 0.49, 0.199, s * 0.909, 0.183, 0.029, 5)
      if (boss) wing.tube(rim, x, -0.138, 0.19 * s, tip + 0.018, y - 0.42, z * 0.92, 0.122, 0.01, 5)
    }
    return place(root, wing.build(), 0, 0.942, 0.193 * s)
  })
}

function machine(root, b, l, boss) {
  b.box(navy, 0, 0.808, 0, 1.66, 0.717, 1)
  b.box(gold, -0.15, 1.124, 0, 1.166, 0.164, 0.907)
  l.box(0x61f5ff, 0.844, 0.88, 0, 0.065, 0.138, 0.723)
  for (const s of sides) {
    b.box(iron, -0.553, 1.211, s * 0.377, 0.518, 0.263, 0.217)
    b.box(gold, 0.866, 0.614, 0.436 * s, 0.25, 0.312, 0.202)
  }
  if (!boss)
    return sides.map((s) => {
      const wing = new Batch()
      wing.box(iron, -0.131, 0, 0.644 * s, 0.583, 0.144, 1.051, 0, 0.391 * s)
      wing.cyl(gold, -0.294, 0.047, 1.016 * s, 0.51, 0.46, 0.237, 12)
      wing.cyl(navy, -0.294, 0.146, 1.016 * s, 0.428, 0.431, 0.135, 12)
      wing.cyl(0x62e7f4, -0.294, 0.235, 1.016 * s, 0.214, 0.245, 0.028, 8)
      wing.bar(ivory, 0.171, 0.071, s * 0.411, -0.112, 0.074, s * 1.153, 0.067)
      return place(root, wing.build(), 0, 0.71, 0)
    })
  b.shade(0, 0, 1.62, 1.59)
  b.box(iron, -0.165, 1.405, 0, 0.932, 0.725, 0.833)
  b.cyl(gold, -0.157, 1.923, 0, 0.097, 0.832, 0.498, 4, 0, PI / 4)
  l.ball(0xffe083, -0.158, 2.214, 0, 0.111, 0.16, 0.111)
  // Two clock faces on the tower and an illuminated dial on the front.
  for (const side of [-1, 0, 1]) {
    const x = side ? -0.167 : 0.311,
      z = side * 0.428
    const dial = group(root, x, 1.473, z)
    dial.rotation.y = side === 0 ? PI / 2 : side < 0 ? PI : 0
    const d = new Batch()
    d.cyl(gold, 0, 0, 0, 0.345, 0.35, 0.095, 12, 0, 0, PI / 2)
    d.cyl(ivory, 0, 0, 0.043, 0.284, 0.284, 0.073, 12, 0, 0, PI / 2)
    d.bar(navy, 0, 0, 0.091, 0.13, 0.076, 0.091, 0.046)
    d.bar(navy, 0, 0, 0.091, 0, 0.234, 0.091, 0.043)
    dial.add(d.build('light'))
  }
  return sides.map((s) => {
    const t = new Batch()
    t.box(navy, -0.038, 0.357, s * 0.752, 1.981, 0.599, 0.455)
    for (let i = -1; i <= 1; i++)
      t.cyl(gold, i * 0.593, 0.355, s * 0.981, 0.218, 0.221, 0.053, 9, 0, 0, PI / 2)
    t.box(iron, -0.066, 0.763, s * 0.751, 2.04, 0.286, 0.514)
    t.box(gold, 0, 0.901, s * 0.754, 1.961, 0.066, 0.531)
    t.tube(navy, 0.045, 1.117, s * 0.762, 1.33, 1.121, s * 0.762, 0.219)
    t.tube(gold, 1.16, 1.122, s * 0.762, 1.37, 1.121, s * 0.762, 0.236)
    return place(root, t.build())
  })
}

function crawler(root, b, l, kind, boss) {
  const magma = kind === 'coal',
    thorn = kind === 'moss'
  const shell = magma ? 0x762528 : thorn ? 0x296041 : 0x703787
  const rim = magma ? 0xff8537 : thorn ? 0x99db57 : 0xf26edc
  b.shade(0, 0, 1.658, 1.517)
  b.ball(navy, 0, 0.598, 0, 1.004, 0.556, 0.79)
  b.ball(shell, -0.264, 0.875, 0, 0.899, 0.638, 0.791)
  b.ball(shell, 0.697, 0.671, 0, 0.51, 0.385, 0.516)
  for (const s of sides) {
    l.ball(0xffcd6c, 1.063, 0.773, s * 0.229, 0.127, 0.097, 0.122)
    b.tube(ivory, 0.963, 0.551, 0.35 * s, 1.422, 0.442, 0.249 * s, 0.122, 0.007)
    b.rock(shell, 0.02, 0.816, s * 0.633, 0.597, 0.38, 0.234)
    l.box(rim, 0.034, 0.802, s * 0.823, 0.554, 0.078, 0.073)
    if (magma) {
      for (let j = 0; j < (boss ? 3 : 2); j++) {
        const x = 0.039 - 0.382 * j,
          y = 1.332 + (boss ? 0.446 : 0.155) - j * 0.134
        b.tube(navy, x, 1, 0.337 * s, x - 0.168, y, 0.524 * s, 0.241, 0.171)
        l.tube(0xff832e, x - 0.168, y, 0.524 * s, x - 0.193, y + 0.07, 0.531 * s, 0.146, 0.134)
        l.tube(0xffcc48, x - 0.193, y + 0.07, 0.531 * s, x - 0.243, y + 0.265, 0.531 * s, 0.097, 0)
      }
    } else if (thorn) {
      for (let j = 0; j < 3; j++) {
        const x = 0.342 - 0.5 * j,
          y = 1.172 - j * 0.073
        b.ball(j % 2 ? 0x639e4e : 0x518747, x, y, 0.392 * s, 0.465, 0.332, 0.373)
        b.tube(ivory, x, y + 0.094, 0.438 * s, x - 0.206, y + (boss ? 0.782 : 0.572), 0.685 * s, 0.155, 0)
      }
      b.tube(rim, 0.848, 1, 0.25 * s, 1.472, 1.484, 0.527 * s, 0.175, 0)
    } else {
      for (let j = 0; j < (boss ? 3 : 2); j++) {
        const x = 0.147 - 0.416 * j
        b.tube(
          j % 2 ? 0xb358cb : rim,
          x,
          1.086,
          0.239 * s,
          x - 0.342,
          1.528 - j * 0.1,
          s * (0.689 + j * 0.126),
          0.267,
          0.128,
          5,
        )
        l.tube(
          0xffb7ed,
          x - 0.342,
          1.528 - j * 0.1,
          s * (0.689 + j * 0.126),
          x - 0.467,
          1.714 - j * 0.1,
          s * (0.789 + j * 0.126),
          0.128,
          0,
          5,
        )
      }
      l.rock(0xff8fcb, -0.412, boss ? 1.664 : 1.435, 0, 0.396, boss ? 0.668 : 0.373, 0.413)
    }
  }
  return sides.map((s) => {
    const leg = new Batch()
    for (let j = -1; j <= 1; j++) {
      const z = j === 0 ? -s : s
      leg.tube(navy, 0.478 * j, 0.664, z * 0.466, 0.756 * j, 0.757, z * 0.97, 0.144, 0.123)
      leg.tube(shell, 0.756 * j, 0.757, z * 0.97, 1.005 * j, 0.031, z * 1.109, 0.185, 0.029)
    }
    if (boss) {
      leg.tube(navy, 0.386, 0.888, 0.564 * s, 1.184, 0.837, 1.102 * s, 0.189)
      leg.ball(shell, 1.156, 0.942, s * 1.142, 0.497, 0.381, 0.349)
      for (const r of [-1, 1])
        leg.tube(rim, 1.3, 1, s * (1.124 + 0.185 * r), 1.817, 1.118, s * (1.046 + 0.126 * r), 0.182, 0.016)
    }
    return place(root, leg.build())
  })
}
function halo(root, color, r, y) {
  const b = new Batch()
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    b.box(color, Math.sin(a) * r, y, Math.cos(a) * r, r * 0.28, 0.048, 0.077, 0, a)
  }
  return place(root, b.build('light'))
}
export const foeKey = (e) =>
  e.special === 'titan'
    ? 'titan'
    : e.warden
      ? 'sun'
      : e.wing
        ? 'wing'
        : e.kind === 'queen'
          ? 'queen-' + e.region
          : e.kind
export function makeFoe(parent, e) {
  if (e.special === 'titan') {
    const model = titan(parent)
    return { root: model.root, torso: model.body, limbs: [], model }
  }
  if (e.warden || e.wing) return machineSun(parent, !!e.wing)
  const boss = e.kind === 'queen',
    kind = boss ? regions[e.region].enemy : e.kind
  let model
  if (!hazards[kind]) model = bug(parent, e.kind)
  else {
    const root = group(parent),
      b = new Batch(),
      l = new Batch()
    const limbs =
      kind === 'drone'
        ? machine(root, b, l, boss)
        : ['rime', 'swift'].includes(kind)
          ? bird(root, b, l, kind, boss)
          : crawler(root, b, l, kind, boss)
    const torso = place(root, b.build())
    torso.add(l.build('light'))
    model = { root, limbs, torso }
  }
  if (boss) {
    model.warning = halo(model.root, 0xff4a45, 1.694, 0.162)
    if (['marsh', 'hive', 'city'].includes(e.region))
      model.field = halo(model.root, hazards[kind].color, 1.514, 0.695)
  }
  return model
}

export function animateBoss(b, e, m, still) {
  const shield = barrier(b, e)
  if (m.field) {
    m.field.visible = shield > 0
    if (!still) m.field.rotation.y = e.age
  }
  m.warning.visible = e.mark
  if (e.mark && !still) {
    m.warning.scale.setScalar(1 + Math.min(1.6, e.wait) * 0.32)
    m.warning.rotation.y = -e.age * 2.7
  }
  if (e.mark) return '即将重击 · ' + Math.ceil(e.wait * 10) / 10 + ' 秒'
  if (b.focus === e.id) return '集火 +22%'
  if (e.exposed > 0) return '破绽 +18%'
  if (shield)
    return ['marsh', 'hive'].includes(e.region) ? '减伤 ' + Math.round(shield * 100) + '%' : '点选破盾'
  return (
    (e.special === 'hive' ? '荒原母巢' : regions[e.region].boss) + (e.rage ? ' +' + e.rage * 30 + '%' : '')
  )
}

// Keep weather away from the train silhouette. The heavy effects disappear
// between fronts and do not consume the projectile budget when fire is dense.
export function weatherFront(world, dt) {
  const { view: v, battle: b, biome } = world
  if (!weatherHigh(b.time) || biome === 'rust' || v.fx.length > 62) return
  world.gustTime = (world.gustTime || 0) - dt
  if (world.gustTime > 0) return
  const side = Math.random() < 0.5 ? 1 : -1,
    z = side * rand(4.5, 8.52),
    x = rand(-11, 12)
  world.gustTime = 0.187
  if (biome === 'city') {
    const a = vec(x, 7, z),
      mid = vec(x + 0.55, 3.8, z),
      k = vec(x - 0.52, 3.21, z),
      end = vec(x + 0.24, 0.32, z)
    for (const [p, q] of [
      [a, mid],
      [mid, k],
      [k, end],
    ])
      v.streak(p, q, 0xa3e3ff, 0.067, 0.175)
    v.burst(end.x, end.y, z, 0xffca79, 5, 0.579)
    world.gustTime = 0.964
  } else if (biome === 'wind') {
    const h = rand(0.38, 2.1)
    for (let i = 0; i < 3; i++)
      v.streak(vec(x + i, h, z + i * 0.33), vec(x - 4 + i, h, z + i * 0.33), 0xceeeff, 0.025, 0.225)
  } else {
    const snow = biome === 'lake',
      fire = biome === 'forge',
      mist = biome === 'marsh'
    const color = snow ? 0xdeffff : fire ? 0xffbb39 : mist ? 0x9bfe91 : 0xffa3e6
    for (let j = 0; j < 5; j++)
      v.particle(
        x + j,
        mist ? 0.32 : rand(3, 6.32),
        z + rand(-2, 2),
        -world.velocity - (snow ? 5 : 1),
        mist ? 0.59 : -3.6,
        0.41,
        color,
        mist ? 0.262 : 0.104,
        1.32,
        0,
        mist,
      )
  }
}
