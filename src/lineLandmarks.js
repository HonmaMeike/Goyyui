// The railway and its signals move at wheel speed. A second, slower strip
// behind the right of way carries the skyline and the working machinery.
// All distances are in world units. The front of each building faces +Z.
import { Batch, PI, TAU, group, place, random } from './scene.js'
import { removeScenery } from './railScenery.js'

const ink = 0x4d3b39,
  steel = 0x92634b,
  brick = 0xb14e39,
  copper = 0xe6823e,
  gold = 0xffb744,
  milk = 0xffebcd,
  mint = 0x5bfaff,
  lamp = 0xffdb80,
  green = 0x497b43,
  pine = 0x205059,
  snow = 0xdaf6ff,
  rust = 0x874239
const pair = [-1, 1]
const colors = [lamp, mint, 0x94edff, 0xff9e43, 0xa8ff78]
const step = 17
const scale = 0.71
const hues = [0xae6144, 0xc6a286]

function disc(b, color, x, y, z, radius, depth = 0.24, sides = 16) {
  b.cyl(color, x, y, z, radius, radius, depth, sides, 0, 0, PI / 2)
}
function arc(b, color, x, y, z, radius, width, start = 0, length = TAU) {
  const point = (a) => [x + radius * Math.cos(a), y + radius * Math.sin(a), z]
  const n = Math.ceil((18 * length) / TAU)
  for (let i = 0; i < n; i++)
    b.bar(color, ...point(start + (length * i) / n), ...point(start + (length * (i + 1)) / n), width)
}
function motion(site, batch, x, y, z, update, light = false) {
  const mesh = place(site.root, batch.build(light ? 'light' : 'solid'), x, y, z)
  mesh.castShadow = mesh.receiveShadow = false
  site.animate = (t) => update(mesh, t)
}
function gear(site, x, y, z, radius, clock = false) {
  const { b, l, accent } = site
  const g = new Batch()
  disc(b, ink, x, y, z, radius + 0.16, 0.64)
  disc(l, clock ? lamp : accent, x, y, z + 0.34, radius - 0.08, 0.1)
  if (!clock) disc(b, steel, x, y, z + 0.4, radius * 0.64, 0.15)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      d = clock ? radius * 0.72 : radius
    const u = Math.cos(a),
      v = Math.sin(a)
    if (clock) b.box(ink, x + d * u, y + d * v, z + 0.43, 0.26, 0.092, 0.09, a)
    else g.box(gold, d * u, d * v, 0.05, 0.44, 0.32, 0.3, a)
  }
  if (clock) {
    g.bar(ink, 0, 0, 0, -0.51 * radius, 0.15 * radius, 0, 0.14)
    g.bar(ink, 0, 0, 0.01, 0.12 * radius, 0.74 * radius, 0.01, 0.13)
  } else
    for (let i = 0; i < 3; i++) {
      const a = (i * PI) / 3
      g.box(copper, 0, 0, 0, radius * 1.49, 0.19, 0.28, a)
    }
  disc(g, clock ? brick : milk, 0, 0, 0.13, 0.23)
  motion(site, g, x, y, z + 0.58, (mesh, t) => {
    mesh.rotation.z = -t * (clock ? 0.11 : 0.54)
  })
}

function clockTower(site) {
  const { b, l, realm, accent, stop } = site
  const body = realm === 4 ? milk : brick
  b.box(body, 0, 2.45, 0, 3.46, 7.24, 3)
  b.box(ink, 0, 5.35, 0.04, 3.9, 3.5, 3.4)
  for (const s of pair) {
    b.box(copper, 1.57 * s, 3.13, 1.56, 0.31, 6.4, 0.32)
    l.box(accent, 1.57 * s, 2.05, 1.75, 0.12, 3.6, 0.083)
    b.box(body, 4.05 * s, 1.1, 0, 4.67, 3.8, 2.7)
    b.box(ink, 4.05 * s, 3, 0, 4.9, 0.31, 3.15)
    for (let i = 0; i < 4; i++) {
      const x = s * (2.45 + i * 1.03)
      b.box(ink, x, 1.52, 1.39, 0.78, 1.67, 0.18)
      l.box(lamp, x, 1.79, 1.51, 0.51, 0.77, 0.08)
    }
  }
  b.box(gold, 0, 7.24, 0, 4.2, 0.34, 3.75)
  b.cyl(stop === 39 ? gold : 0xc36c41, 0, 8.22, 0, 0.18, 2.83, 1.78, 4, 0, PI / 4)
  b.box(ink, 0, 9.4, 0, 0.12, 1.3, 0.12)
  l.rock(accent, 0, 10, 0, 0.3, 0.52, 0.3)
  if (stop === 39) {
    arc(l, lamp, 0, 5.8, -2.2, 5.7, 0.16, 0, PI)
    for (let i = 0; i < 13; i++) {
      const a = (PI * i) / 12
      l.box(lamp, 6.24 * Math.cos(a), 5.8 + 6.24 * Math.sin(a), -2.2, 0.7, 0.19, 0.2, a)
    }
  }
  gear(site, 0, 5.34, 1.77, 1.42, true)
}

function rotor(site) {
  const { b, l, stop } = site
  const pump = stop === 25
  b.cyl(milk, 0, 2.5, 0, 0.39, 0.92, 8, 9)
  b.cyl(brick, 0, 3.5, 0, 0.6, 0.7, 0.52, 9)
  b.box(steel, 0, 6.14, -0.26, 1.43, 1.31, 2.36)
  l.box(lamp, 0, 6.9, -0.9, 0.31, 0.28, 0.37)
  const g = new Batch()
  for (let j = 0; j < (pump ? 10 : 3); j++) {
    const a = (TAU * j) / (pump ? 10 : 3)
    const pt = (d, q) => [Math.cos(a) * d - Math.sin(a) * q, Math.sin(a) * d + Math.cos(a) * q, 0]
    g.bar(ink, ...pt(0.2, 0), ...pt(1.76, 0), 0.2)
    g.quad(pump ? gold : 0xf3f6ff, pt(1.03, -0.31), pt(3.48, -0.2), pt(3.48, 0.32), pt(1.03, 0.59))
    g.quad(brick, pt(3.47, -0.2), pt(4.23, -0.11), pt(4.23, 0.3), pt(3.47, 0.32))
  }
  disc(g, ink, 0, 0, 0.05, 0.69, 0.58)
  disc(g, gold, 0, 0, 0.38, 0.37)
  motion(site, g, 0, 6.17, 1.14, (mesh, t) => {
    mesh.rotation.z = 0.4 - 0.78 * t
  })
}

function crane(site) {
  const { b, l, stop } = site
  const c = stop === 15 ? 0xff6444 : gold
  b.box(ink, 0, 0.06, 0, 15.4, 1.38, 4.6)
  for (const s of pair) {
    b.bar(c, -1.98 + 2.13 * s, 0.67, 0, -1.98 + 0.65 * s, 5.3, 0, 0.59, 0.94)
    b.box(ink, -1.98 + 2.13 * s, 0.79, 0, 1.31, 0.44, 1.21)
    b.bar(steel, -1.98, 8.45, 0, s * 5.98, 6.3, 0, 0.11)
    b.box(ink, 5.39 * s, 1.37, 0.23, 3.65, 1.58, 2)
    for (let j = 0; j < 8; j++)
      b.box(s > 0 ? brick : 0xeac098, 5.39 * s + j * 0.43 - 1.5, 1.37, 1.3, 0.35, 1.38, 0.15)
  }
  b.box(steel, -2, 6.3, 0, 0.5, 4.42, 0.65)
  b.box(c, -2, 5.18, 0, 2.74, 1.45, 2.1)
  b.box(ink, -1.72, 5.35, 1.09, 1.8, 0.7, 0.16)
  l.box(mint, -1.72, 5.42, 1.19, 1.53, 0.35, 0.07)
  for (const y of [5.82, 6.84]) b.box(c, 0, y, 0, 13.5, 0.28, 0.7)
  for (let j = -6; j <= 6; j++) b.box(c, j, 6.31, 0, 0.15, 1.41, 0.33, j % 2 ? 0.8 : -0.8)
  l.box(lamp, 0, 5.81, 0.38, 13.5, 0.097, 0.063)
  b.box(ink, -5.75, 5.2, 0, 2.4, 1.3, 1.5)
  l.box(0xff5344, -2, 8.71, 0, 0.23, 0.32, 0.21)
  const lift = new Batch()
  for (const s of pair) lift.box(ink, 0.74 * s, 1.42, 0, 0.08, 2.9, 0.1)
  lift.box(copper, 0, 0, 0, 2.6, 1.49, 1.68)
  for (let i = -3; i <= 3; i++) lift.box(gold, i * 0.35, 0, 0.86, 0.15, 1.31, 0.11)
  motion(site, lift, 3, 3, 0, (m, t) => {
    m.position.x = 2.49 + 1.6 * Math.sin(t * 0.61)
  })
}

function ship(site) {
  const { b, l, stop } = site
  b.box(ink, 0, 0.76, 0, 9.4, 1.34, 2.85)
  for (const s of pair) {
    b.box(ink, 5 * s, 1.05, 0, 2.14, 1.15, 2.8, s * 0.49)
    b.box(milk, 5 * s, 1.63, 0, 2.3, 0.19, 2.89, s * 0.49)
  }
  l.box(lamp, 0, 1.14, 1.45, 8.9, 0.14, 0.14)
  b.box(brick, 0, 0.35, 1.46, 8.5, 0.47, 0.14)
  if (stop === 10) return lighthouse(site)
  b.box(rust, 0, 4.6, 0, 0.19, 6.56, 0.24)
  for (const s of pair) {
    const a = [0.16 * s, 2, 0],
      c = [4.8 * s, 2.18, 0],
      d = [0.16 * s, s > 0 ? 7.44 : 6.79, 0],
      q = [1.49 * s, 3.69, 0.91]
    b.tri(0xffdaa0, a, c, q).tri(milk, c, d, q).tri(0xfff6dc, d, a, q)
  }
  b.tri(brick, [0, 8, 0], [0, 7.3, 0], [1.67, 7.64, 0])
}
function lighthouse(site) {
  const { b, l, stop } = site
  const y = stop === 10 ? 1.34 : 0
  if (!y) b.rock(steel, 0, 0, 0, 3.85, 1.46, 3)
  for (let i = 0; i < 5; i++)
    b.cyl(
      i % 2 ? 0xdb4436 : milk,
      0,
      y + 0.75 + i * 1.14,
      0,
      1.65 - 0.165 * (i + 1),
      1.65 - 0.165 * i,
      1.16,
      12,
    )
  b.cyl(ink, 0, y + 6.02, 0, 1.68, 1.31, 0.48, 12)
  l.cyl(lamp, 0, y + 6.92, 0, 0.84, 0.84, 1.46, 10)
  for (const s of pair) b.box(ink, 0.77 * s, y + 6.92, 0.56, 0.12, 1.51, 0.13)
  b.cyl(brick, 0, y + 8.03, 0, 0.09, 1.66, 1.16, 12)
  const sweep = new Batch()
  sweep.box(0xffefb4, 0, 0, 1.11, 0.83, 0.46, 0.14)
  for (const s of pair) sweep.bar(lamp, 0, 0, 0.88, 5.8 * s, -0.45, 0.88, 0.073)
  motion(
    site,
    sweep,
    0,
    y + 6.92,
    0,
    (m, t) => {
      m.rotation.y = t * 0.93
    },
    true,
  )
}

function bridge(site) {
  const { b, l, accent, stop, realm } = site
  const lift = stop === 16
  const c = realm === 4 ? milk : realm === 2 ? snow : brick
  const top = (x) => 4.6 + 0.22 * x * x
  for (const s of pair) {
    b.box(c, s * 4.1, 3.65, 0, 0.83, 9.4, 1.6)
    b.box(ink, s * 4.1, 1.2, 0, 1.68, 4.1, 2.4)
    l.box(accent, s * 4.1, 5.6, 0.84, 0.17, 4.6, 0.11)
    b.bar(c, s * 4.1, 8.32, 0, s * 8.43, 3, 0, 0.21)
    b.bar(steel, s * 4.1, 8.32, 0, s * 8.43, 3, -0.67, 0.09)
    l.box(lamp, s * 4.1, 8.49, 0, 0.34, 0.38, 0.4)
  }
  for (let i = -4; i < 4; i++) {
    b.bar(c, i, top(i), 0, i + 1, top(i + 1), 0, 0.19)
    if (!lift) b.bar(steel, i, top(i), 0, i, 2.6, 0, 0.094)
  }
  b.box(ink, 0, 2.46, 0, step, 0.76, 2.44)
  l.box(accent, 0, 2.47, 1.26, step, 0.12, 0.11)
  if (lift) {
    b.box(steel, 0, 7.62, 1, step, 0.115, 0.12)
    const car = new Batch()
    car.box(ink, 0, 1.22, 0, 0.17, 1.6, 0.16)
    car.box(brick, 0, 0, 0, 2.21, 1.74, 1.7)
    car.box(snow, 0, 0.84, 0, 2.56, 0.19, 2.1)
    for (const s of pair) car.box(0x68b7c8, 0.47 * s, 0.23, 0.89, 0.78, 0.66, 0.1)
    motion(site, car, 0, 5.76, 1, (m, t) => {
      m.position.x = 5.9 * Math.sin(t * 0.42)
    })
  } else if (stop === 12) gear(site, 0, 3.25, 1.5, 1.86)
}

function furnace(site) {
  const { b, l, stop } = site
  const hot = stop === 17 ? lamp : 0xff702c
  b.cyl(rust, 0, 2.55, 0, 2.13, 3, 6.7, 12)
  for (let i = 0; i < 4; i++) {
    const w = 3.06 - i * 0.19
    b.cyl(ink, 0, 1.2 + i * 1.48, 0, w, w + 0.13, 0.37, 12)
    l.cyl(hot, 0, 1.47 + i * 1.48, 0, w - 0.1, w - 0.08, 0.15, 12)
  }
  b.cyl(steel, 0, 6.73, 0, 1.19, 2.16, 1.74, 12)
  b.cyl(ink, 0, 7.59, 0, 1.48, 1.36, 0.38, 12)
  l.cyl(hot, 0, 7.86, 0, 1.13, 1.35, 0.23, 12)
  for (const s of pair) {
    const h = 6.6 + s * 1.58
    b.cyl(ink, s * 4.86, h / 2, 0, 0.78, 1.19, h, 9)
    for (let j = 0; j < 3; j++)
      b.cyl(j === 1 ? milk : brick, s * 4.86, h - 0.41 - j * 0.59, 0, 0.99, 1.01, 0.58, 9)
    b.tube(copper, s * 4.86, 4, 0, 0, 2, 0, 0.39)
    b.bar(steel, s * 4.86, h, 0, s * 4.86, h + 1, 0, 0.1)
    l.rock(hot, s * 4.86, h + 1, 0, 0.17, 0.28, 0.18)
  }
  gear(site, 0, 3.47, 2.75, 1.42)
}

function tower(site) {
  const { b, l, realm, stop, accent } = site
  const c = stop === 7 ? ink : realm === 2 ? steel : copper
  for (const s of pair) {
    b.bar(c, s * 2.82, -0.65, 0, s * 0.93, 7.31, 0, 0.6, 0.93)
    b.bar(c, s * 2.82, -0.65, 0, s * 0.93, 7.31, -1.9, 0.41)
    for (let j = 0; j < 3; j++)
      b.bar(c, s * (2.52 - j * 0.58), j * 2, 0, -s * (1.97 - j * 0.57), 2 + j * 2, 0, 0.21)
    l.box(accent, s * 1.13, 6.45, 1.18, 0.12, 1.88, 0.11)
  }
  b.box(ink, 0, 6.47, 0, 4.06, 1.83, 2.2)
  l.box(accent, 0, 6.41, 1.13, 3.53, 0.35, 0.07)
  b.box(c, 0, 7.4, 0, 4.53, 0.47, 2.74)
  if (stop === 3) {
    const drill = new Batch()
    drill.cyl(steel, 0, 0, 0, 0.85, 0.09, 4.1, 7)
    for (let i = 0; i < 7; i++) drill.box(gold, 0, 1.56 - 0.51 * i, 0, 2 - i * 0.2, 0.24, 0.44, 0.2, i)
    motion(site, drill, 0, 3.65, 0.41, (m, t) => {
      m.rotation.y = t * 2.3
    })
  } else if (stop === 7) {
    b.box(ink, 0, 4, 0, 3.62, 9.6, 2)
    for (const s of pair) l.box(0xff5081, 1.22 * s, 4, 1.05, 0.131, 7.1, 0.1)
    l.rock(0xff5081, 0, 9.27, 0, 0.52, 1.78, 0.53)
  } else if (stop === 21 || stop === 29) {
    b.box(ink, 0, 8.7, 0, 0.29, 3.41, 0.21)
    for (let i = 1; i <= 2; i++) arc(l, accent, 0, 8.81, 0, i * 0.82, 0.115)
    l.rock(accent, 0, 8.79, 0, 0.32, 0.71, 0.33)
  } else {
    b.cyl(c, 0, 8.3, 0, 0.27, 2.81, 1.46, 4, 0, PI / 4)
    b.bar(ink, 0, 8.7, 0, 0, 10, 0, 0.1)
    b.tri(0xef443e, [0, 10, 0], [0, 9.14, 0], [2.05, 9.51, 0])
  }
}

function dome(site) {
  const { b, l, realm, stop, accent } = site
  const glass = realm === 4
  const radius = stop === 34 ? 3.5 : 4.18
  b.cyl(steel, 0, 1.18, 0, radius + 0.21, radius + 0.48, 3.16, 16)
  l.cyl(accent, 0, 1.9, 0, radius + 0.43, radius + 0.49, 0.18, 16)
  b.ball(glass ? 0xebc897 : snow, 0, 2.54, 0, radius, radius, radius)
  for (let j = 0; j < 5; j++) {
    const phi = (j * PI) / 5
    const pt = (a) => [
      radius * Math.cos(phi) * Math.cos(a),
      2.5 + radius * Math.sin(a),
      radius * Math.sin(phi) * Math.cos(a),
    ]
    for (let i = 0; i < 9; i++)
      b.bar(glass ? gold : ink, ...pt((i * PI) / 9), ...pt(((i + 1) * PI) / 9), 0.17)
  }
  if (glass) {
    for (let i = -3; i <= 3; i++) {
      const z = 3.23 + Math.cos(i * 0.42) * 1.72
      b.rock(pine, i, 0.21, z, 0.84, 1.17, 0.81)
      l.rock(accent, i, 0.9, z, 0.16, 0.44, 0.14)
    }
  } else {
    b.tube(ink, 0, 4.28, 0, -3.86, 7.46, 0.76, 0.75, 0.97, 10)
    b.tube(copper, -3.2, 6.9, 0.61, -3.67, 7.3, 0.72, 1.13, 1.14, 10)
    l.tube(mint, -3.86, 7.46, 0.76, -3.94, 7.53, 0.79, 0.81, 0.81, 10)
  }
}
function dish(site) {
  const { b, l, stop, accent } = site
  const sun = stop === 28 || stop === 29
  b.cyl(steel, 0, 1.82, 0, 0.52, 1.4, 4.12, 10)
  for (const s of pair) b.bar(ink, 0, 0.5, 0, s * 1.73, 4.9, 0.65, 0.33)
  const g = new Batch()
  if (sun) {
    for (let i = -2; i <= 2; i++)
      for (let j = -1; j <= 1; j++) {
        g.box(gold, i * 1.51, j * 1.75, 0, 1.54, 1.79, 0.28)
        g.box(i === j ? milk : 0x69b3c8, i * 1.51, j * 1.75, 0.16, 1.36, 1.58, 0.13)
      }
  } else {
    g.cyl(snow, 0, 0, 0, 3.58, 0.79, 1.48, 16)
    g.cyl(0x4c8ab4, 0, 0.86, 0, 3.21, 3.56, 0.24, 16)
    for (const s of pair) g.bar(steel, s * 2.93, 1, 0, 0, 2.61, 0, 0.12)
    g.box(copper, 0, 2.62, 0, 0.64, 0.56, 0.75)
    l.box(accent, 0, 2.26, 0.99, 0.52, 0.34, 0.17)
  }
  motion(site, g, 0, 4.92, 0, (m, t) => {
    m.rotation.set(sun ? -0.44 : 0.56, -0.29 + 0.34 * Math.sin(t * 0.54), sun ? 0.1 : 0.46, 'YXZ')
  })
}

function gate(site) {
  const { b, l, realm, stop, accent } = site
  const ice = realm === 2
  const c = ice ? 0x89c5e3 : realm === 4 ? milk : rust
  for (const s of pair) {
    b.cyl(c, 3.87 * s, 2.32, 0, 1.11, 1.82, 5.76, 6)
    b.cyl(ink, 3.87 * s, 4.65, 0, 1.61, 1.61, 0.68, 6)
    if (ice) b.rock(snow, 3.87 * s, 5.72, 0, 1.18, 2.67, 1.16)
    l.box(accent, 3.87 * s, 2.63, 1.43, 0.26, 3.22, 0.22)
  }
  arc(b, c, 0, 4.67, 0, 3.96, 1.01, 0, PI)
  arc(l, accent, 0, 4.67, 0.54, 3.96, 0.18, 0, PI)
  if (stop === 36) {
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.37
      const h = 5.38 + 0.91 * Math.cos(i * 0.31)
      b.box(i % 3 ? 0x4fc1d7 : 0x9eeefa, x, h / 2, -0.36, 0.4, h, 0.16)
      l.box(mint, x, h * 0.39, -0.211, 0.057, h * 0.56, 0.08)
      b.rock(snow, x, 0.29, 0.12, 0.62, 0.34, 0.64)
    }
  } else if (stop === 31 || stop === 38) {
    const seed = new Batch()
    seed.rock(stop === 31 ? lamp : 0x7affda, 0, 0, 0, 0.95, 1.86, 0.95)
    arc(seed, accent, 0, 0, 0, 2.3, 0.13)
    for (let j = 0; j < 8; j++) seed.box(accent, 0, 0, 0, 5.73, 0.095, 0.1, (j * PI) / 8)
    motion(
      site,
      seed,
      0,
      4.24,
      0.44,
      (m, t) => {
        m.position.y = 4.36 + 0.35 * Math.sin(t)
        m.rotation.y = 0.48 * Math.sin(t * 0.72)
      },
      true,
    )
  }
}

function grove(site) {
  const { b, l, stop } = site
  for (let j = -2; j <= 2; j++) {
    const h = 7.5 - 1.3 * Math.abs(j),
      x = j * 2.35
    if (stop === 4) {
      b.cyl(0x50354a, x, h * 0.45, 0, 0.38, 0.82, h * 0.91, 7)
      b.cyl(0x744679, x, h * 0.9, 0, 0.75, 2.45, 1.61, 8)
      l.cyl(0xd88aff, x, h * 0.9 - 0.87, 0, 2.39, 0.86, 0.27, 8)
    } else {
      b.cyl(snow, x, h * 0.4, 0, 0.17, 0.37, h * 0.92, 7)
      for (let i = 0; i < 3; i++) {
        b.box(ink, x - 0.07, 1 + i * 0.86, 0.24, 0.31, 0.15, 0.1)
        b.rock(i === 2 ? snow : 0x42727b, x, h * 0.64 + i * 0.88, 0, 2.04, 1.57, 1.74)
      }
    }
  }
}

const works = [
  clockTower,
  rotor,
  crane,
  tower,
  grove,
  furnace,
  tower,
  tower,
  bridge,
  crane,
  ship,
  clockTower,
  bridge,
  ship,
  lighthouse,
  crane,
  bridge,
  furnace,
  grove,
  gate,
  bridge,
  tower,
  dish,
  dome,
  tower,
  rotor,
  bridge,
  furnace,
  dish,
  tower,
  furnace,
  gate,
  bridge,
  ship,
  dome,
  clockTower,
  gate,
  dome,
  gate,
  clockTower,
]

function skyline(site) {
  const { b, l, r, backdrop: realm, stop, lite } = site
  const city = realm === 0
  const forest = realm === 4
  const ice = realm === 2
  if (city || realm === 1) {
    for (let i = -2; i <= 2; i++) {
      const x = i * 3.46,
        z = r(-9, -5.4),
        h = city ? r(4.2, 12.4) : r(0.91, 4.3)
      const face = i % 2 ? hues[realm] : city ? (i < 0 ? 0x995040 : 0xdbac82) : ink
      b.box(face, x, h / 2 - 1.4, z, 3.28, h + 2.8, 3.16)
      b.box(city ? 0xcc6537 : steel, x, h, z, 3.49, 0.27, 3.46)
      if (city) {
        b.box(0xf9c46a, x, h - 0.26, z, 3.42, 0.16, 3.28)
        b.box(0xdb9a55, x, h * 0.45, z + 1.59, 3.32, 0.12, 0.17)
        if (!lite) {
          for (const side of pair) b.box(0xd59054, x + side * 1.52, h * 0.45, z + 1.6, 0.14, h * 1.1, 0.21)
          b.box(0x684641, x, h + 0.21, z, 2.91, 0.29, 2.97)
          if (!(i % 2)) b.cyl(0xffe5bc, x, h + 0.8, z, 0.64, 1.35, 1.04, 8)
        }
      }
      if (i % 2) {
        b.box(ink, x, h + 0.96, z, 0.12, 2.04, 0.16)
        l.box(0xff6349, x, h + 1.94, z, 0.24, 0.31, 0.27)
      }
      for (let y = 1; y < h - 0.48; y += lite ? 2 : 1.31) {
        const c = r() < 0.36 ? (city ? 0xfff2d6 : mint) : lamp
        if (lite || i % 2) l.box(c, x, y, z + 1.62, 2.46, 0.27, 0.1)
        else {
          const dz = z + 1.61
          for (let j = -1; j <= 1; j++) {
            if (r() < 0.28) continue
            const a = x + j * 0.9
            l.quad(
              c,
              [a - 0.31, y, dz],
              [a + 0.31, y, dz],
              [a + 0.31, y + 0.62, dz],
              [a - 0.31, y + 0.62, dz],
            )
          }
        }
        if (!lite) l.box(c, x + 1.66, y, z, 0.1, 0.27, r(0.6, 2.4))
      }
      if (city) l.box(i % 2 ? milk : lamp, x - 1.43, h * 0.53, z + 1.66, 0.11, h * 0.89, 0.14)
    }
    if (city) {
      b.box(ink, 0, -1.23, 0, step, 2.5, 5.51)
      for (const s of pair) {
        const x = s * 6.72
        b.box(0xb88767, x, 1.27, 0, 3.15, 3.28, 3.51)
        b.box(ink, x, 2.88, 0, 3.38, 0.31, 3.74)
        l.box(lamp, x, 2, 1.8, 2.39, 0.46, 0.09)
        b.rock(green, x, 3.17, 0, 1.44, 0.65, 1.38)
      }
    } else
      for (let i = 0; i < 9; i++) {
        l.box(i % 3 ? 0x53cee1 : lamp, r(-7.6, 7.6), 0.045, r(2.4, 3.18), r(0.24, 1.15), 0.047, 0.11)
      }
  } else if (forest) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 5.81,
        h = r(7.1, 12),
        z = r(-8, -4)
      b.cyl(0x623d32, x, h * 0.42, z, 0.51, 1.38, h, 7)
      for (const s of pair) {
        b.tube(rust, x, 3, z, x + 2.66 * s, h * 0.82, z, 0.66, 0.24)
        b.rock(pine, x + 2.18 * s, h * 0.78, z, 3.96, 2.41, 3.2)
        b.rock(0x739e39, x + 2.45 * s, h * 0.81 + 0.76, z, 3.19, 2.23, 3.44)
      }
      b.rock(green, x, h + 0.71, z, 3.6, 2.54, 3.44)
    }
    for (const s of pair) {
      const x = 7.11 * s
      b.rock(green, x, 0.16, 0.88, 2.65, 1.19, 2.33)
      if (stop === 32 || stop === 35) {
        b.tube(0x573f39, x, 0, 0, x, 7, 0, 1.01, 0.52)
        b.rock(green, x, 7, 0, 2.89, 1.72, 2.19)
        for (let j = 0; j < 5; j++)
          b.bar(pine, x - j * 0.64 * s, 6.86, 0.48, x - j * 0.64 * s, r(2.4, 5.4), 0.51, 0.15)
      }
      for (let i = 0; i < 4; i++)
        l.rock(i % 2 ? lamp : mint, x + r(-1.4, 1.4), r(1, 1.46), 1.75, 0.14, 0.32, 0.14)
    }
  } else {
    for (let i = -1; i <= 1; i++) {
      const x = i * 5.8,
        z = r(-9, -5),
        h = r(6, 13)
      if (ice) {
        b.cyl(0x416585, x, h * 0.44, z, 0.12, 6.48, h * 1.17, 6)
        b.cyl(snow, x, h * 0.81, z, 0.09, 2.76, h * 0.46, 6)
      } else {
        b.cyl(rust, x, h * 0.4, z, 2.79, 4.31, h, 7)
        b.cyl(0xe49047, x, h * 0.82, z, 3.13, 3.31, 0.74, 7)
        b.cyl(0xedb968, x + 0.33, h * 0.96, z, 1.93, 2.83, h * 0.19, 7)
      }
    }
    for (const s of pair) {
      const x = s * 6.95
      if (ice) {
        for (let j = 0; j < 3; j++) {
          const h = r(2.86, 5.6),
            a = x + j * 0.76 * s
          b.cyl(pine, a, h * 0.44, 1, 0.07, 1.51, h, 7)
          b.cyl(snow, a, h * 0.64, 1, 0.049, 1.28, h * 0.72, 7)
        }
      } else b.rock(0xa85439, x, 0.43, 0.71, 2.32, 1.76, 1.68)
    }
  }
}

function block(parent, stop, i, lite, backdrop) {
  const realm = Math.floor(stop / 8)
  const root = group(parent)
  const b = new Batch(),
    l = new Batch()
  const site = {
    root,
    b,
    l,
    stop,
    realm,
    backdrop,
    lite,
    accent: colors[realm],
    r: random(21513 + stop * 174 + i * 1439),
  }
  skyline(site)
  works[stop](site)
  const opaque = place(root, b.build())
  opaque.castShadow = opaque.receiveShadow = false
  place(root, l.build('light'))
  return { root, animate: site.animate }
}

// The active destination returns three times during one circuit, alternating
// with landmarks of its neighbours. At most one moving part per block.
const sequence = [0, 1, 0, 3, 5, 0, 7, 4, 7]
// In the original district each rail has its own biome. Retain it while
// interspersing the destination with compatible smaller outposts.
const oldRoad = [
  [0, 1, 6, 2],
  [1, 0, 2, 1],
  [2, 9, 5, 12],
  [3, 16, 22, 20],
  [4, 34, 32, 38],
  [5, 2, 25, 30],
  [6, 25, 26, 27],
  [7, 0, 21, 5],
]
const oldBackdrop = [0, 0, 0, 2, 4, 3, 3, 0]
function district(parent, to, lite) {
  const region = Math.floor(to / 8)
  const root = group(parent)
  const scenery = group(root)
  const blocks = sequence.map((offset, i) => {
    const stop = region ? region * 8 + ((to + offset) % 8) : oldRoad[to][offset % 4]
    const item = block(scenery, stop, i, lite, oldBackdrop[to] ?? region)
    item.root.scale.setScalar(scale)
    item.root.position.z = -12.41
    return item
  })
  // Three consecutive ranges in a single buffer. Light another bank of
  // chevrons as the train passes the relay and reaches the final chase.
  const signals = new Batch()
  for (let k = 0; k < 3; k++) {
    for (const s of pair) {
      for (let i = -4; i <= 4; i++) {
        const x = i * 11 + k * 0.43
        signals.box(k === 2 ? milk : colors[region], x, 0.13, s * 2.62, 0.24, 0.12, 0.54, 0, 0.44 * s)
      }
    }
  }
  const lamps = place(root, signals.build('light'))
  return { root, scenery, blocks, lamps }
}

export class LineLandmarks {
  constructor(parent) {
    this.parent = parent
  }
  update(world) {
    const { battle: b, view, scroll, still, biome } = world
    // The original tempest set has its own beacons and ocean.
    const to = biome === 'storm' ? undefined : b.leg?.to
    if (to !== this.to || this.lite !== view.eco) {
      this.lite = view.eco
      if (this.band) removeScenery(this.band.root)
      this.to = to
      this.band = works[to] ? district(this.parent, to, view.eco || view.powerSave) : null
      this.start = scroll
      this.offset = world.narrow ? 1.94 : -6.73
    }
    if (!this.band) return
    const { scenery, blocks, lamps } = this.band
    const sector = b.voyage?.sector || 0
    lamps.position.x = 5.5 - ((scroll + 5.5) % 11)
    lamps.geometry.setDrawRange(0, (lamps.geometry.attributes.position.count / 3) * (sector + 1))
    // On the reverse side keep the signal lights in view while clearing
    // the sightline to the train and the attackers on the near shoulder.
    scenery.visible = view.camera.position.z > -5
    if (!scenery.visible) return
    const span = blocks.length * step * scale
    const moved = ((scroll - this.start) * 0.31 + this.offset) % span
    for (let i = 0; i < blocks.length; i++) {
      const { root: item, animate } = blocks[i]
      const x = i * step * scale - moved
      item.position.x = x > span / 2 ? x - span : x < -span / 2 ? x + span : x
      if (animate) animate(still || view.powerSave ? 0 : b.time)
    }
  }
}
