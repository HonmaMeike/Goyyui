import { Vector3 } from 'three'
import { Forge, pivot } from '../tide/breakerRig.js'

const { sin, cos, PI } = Math
const black = 0x090c1c,
  iron = 0x202237,
  steel = 0x515975
const wine = 0x951537,
  scarlet = 0xf53928,
  brass = 0xb86827,
  gold = 0xffc356
const fire = 0x1ff3312,
  ember = 0x1ff871d,
  sun = 0x1fff3a0
const sides = [-1, 1]

// Bevelled armour cut to a silhouette, mirrored around the central furnace.
export function panel(b, s, tint, z, depth, xy, bevel = 0.84) {
  const points = xy.map(([x, y]) => new Vector3(x * s, y, z))
  const mean = new Vector3()
  let area = 0
  for (let i = 0; i < points.length; i++) {
    const p = points[i],
      q = points[(i + 1) % points.length]
    mean.add(p)
    area += p.x * q.y - p.y * q.x
  }
  if (area < 0) points.reverse()
  mean.divideScalar(points.length)
  const layer = (offset, scale) =>
    points.map((p) =>
      p
        .clone()
        .lerp(mean, 1 - scale)
        .setZ(z + offset),
    )
  b.loft(tint, [layer(-depth, 1), points, layer(depth * 0.35, bevel)], 0, 0, 0)
}

function halo(b) {
  const count = b.lite ? 24 : 48
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * PI) / count,
      x = cos(a),
      y = sin(a)
    for (const [r, w, z, tint] of [
      [3.72, 0.34, 0, iron],
      [3.87, 0.077, 0.16, gold],
      [3.5, 0.098, 0, fire],
    ]) {
      b.box(tint, x * r, y * r, z, w, 2.02 * r * Math.tan(PI / count), 0.24, a)
    }
    if (!b.lite) b.box(ember, x * 3.7, y * 3.7, 0.14, 0.11, 0.24, 0.09, a)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      x = cos(a),
      y = sin(a)
    b.box(brass, x * 3.72, y * 3.72, 0.04, 0.66, 0.36, 0.52, a)
    b.shard(gold, x * 4.04, y * 4.04, 0.09, i % 3 ? 0.44 : 0.83, 0.19, 0.23, a)
    b.box(black, x * 3.72, y * 3.72, 0.32, 0.43, 0.26, 0.11, a)
    b.shard(sun, x * 3.72, y * 3.72, 0.4, 0.16, 0.1, 0.07, a)
  }
}

function furnace(b) {
  b.tube(iron, 0, 0, -3.45, 0, 0, -1.3, 1.31, 2.45, 16)
  b.disk(black, 0, 0, -3.44, 1.21, 0.21)
  b.disk(ember, 0, 0, -3.57, 0.89, 0.11)
  b.disk(iron, 0, 0, -3.63, 0.7, 0.12)
  for (const s of sides) {
    b.tube(steel, 1.22 * s, 0, -1.7, s * 2.96, 0.52, -1.22, 0.77, 0.55)
    panel(b, s, wine, -1.2, 0.88, [
      [0, 2.38],
      [1.46, 2.6],
      [2.43, 1.23],
      [2.28, -1.3],
      [0, -2.77],
    ])
    panel(b, s, scarlet, -0.88, 0.54, [
      [0, -2],
      [1.54, -1.46],
      [1.07, -2.81],
      [0, -3.83],
    ])
    panel(b, s, gold, -0.62, 0.22, [
      [0.06, -2],
      [0.48, -2.24],
      [0.06, -3.86],
    ])
  }
  for (const [r, z, c] of [
    [2.15, -1.06, iron],
    [1.89, -0.81, brass],
    [1.73, -0.66, black],
    [1.55, -0.51, fire],
    [1.45, -0.37, iron],
    [1.27, -0.22, gold],
    [1.21, -0.11, black],
    [1.07, -0.02, fire],
    [0.92, 0.09, ember],
    [0.8, 0.16, sun],
  ])
    b.disk(c, 0, 0, z, r, 0.26, 24)
  b.shard(black, 0, 0, 0.32, 0.36, 0.92, 0.26)
  b.shard(fire, 0, 0, 0.54, 0.14, 0.53, 0.14)
  b.shard(sun, 0, 0, 0.66, 0.055, 0.32, 0.09)
}

function armour(b, s) {
  // The upper mask flares into a pair of swept horns.
  panel(b, s, black, -0.22, 1.14, [
    [0.02, 1.41],
    [0.91, 2.52],
    [2.68, 1.99],
    [2.4, 0.95],
    [1.77, 0.47],
  ])
  panel(b, s, scarlet, 0.06, 0.71, [
    [0.08, 1.52],
    [0.73, 2.6],
    [2.75, 2.23],
    [1.87, 1.05],
  ])
  panel(b, s, gold, 0.39, 0.33, [
    [0, 1.06],
    [0.18, 1.79],
    [2.63, 2.67],
    [1.77, 1.87],
  ])
  panel(b, s, brass, 0.08, 0.51, [
    [0.62, 2.11],
    [1.27, 2.35],
    [1.72, 3.94],
  ])
  panel(b, s, gold, 0.29, 0.25, [
    [0.79, 2.4],
    [1.17, 2.37],
    [1.72, 3.94],
  ])
  panel(b, s, sun, 0.04, 0.22, [
    [1.05, 1.12],
    [1.84, 0.78],
    [2.25, 1.17],
  ])
  panel(b, s, steel, -0.36, 0.94, [
    [1.42, -1.35],
    [1.93, 0.83],
    [2.74, 0.49],
    [2.69, -0.78],
    [1.01, -2.64],
  ])
  panel(b, s, iron, -0.12, 0.51, [
    [1.58, -1.17],
    [1.99, 0.75],
    [2.71, 0.49],
    [2.5, -0.83],
    [1.07, -2.53],
  ])
  panel(b, s, scarlet, 0.07, 0.38, [
    [1.83, -1.06],
    [2.16, 0.59],
    [2.86, 0.57],
    [2.65, -0.86],
    [1.34, -2.56],
  ])
  panel(b, s, gold, 0.31, 0.31, [
    [1.32, -1.37],
    [2.6, -0.66],
    [0.78, -2.83],
  ])
  for (let i = 0; i < 3; i++) {
    const x = (2.42 - i * 0.065) * s,
      y = 0.23 - i * 0.27
    b.box(black, x, y, 0.21, 0.49, 0.17, 0.1, 0.21 * s)
    b.box(ember, x, y, 0.28, 0.32, 0.075, 0.08, 0.21 * s)
  }
}

function feather(b, s, i) {
  const lead = i === 0
  panel(b, s, iron, 0, 0.56, [
    [-0.42, -0.06],
    [0.11, 0.62],
    [2.71, 0.93],
    [5.26, 0.52],
    [3.21, -0.29],
    [1.04, -0.73],
  ])
  panel(b, s, lead ? gold : wine, 0.24, 0.32, [
    [0.32, 0.43],
    [2.81, 0.99],
    [5.34, 0.55],
    [2.71, 0.37],
  ])
  panel(b, s, lead ? scarlet : steel, 0.24, 0.42, [
    [0.55, -0.27],
    [0.88, 0.54],
    [2.48, 0.73],
    [4.18, 0.49],
    [2.08, -0.35],
  ])
  panel(b, s, lead ? wine : iron, 0.4, 0.21, [
    [1.75, -0.16],
    [2.16, 0.36],
    [4.98, 0.51],
  ])
  panel(b, s, lead ? sun : fire, 0.53, 0.12, [
    [2.07, 0],
    [2.32, 0.23],
    [4.81, 0.5],
  ])
  panel(b, s, gold, 0.34, 0.29, [
    [0.64, -0.51],
    [1.01, -0.58],
    [1.67, 0.68],
    [1.38, 0.61],
  ])
  if (!b.lite) {
    b.box(black, 1.74 * s, 0.31, 0.42, 0.14, 0.62, 0.09, -0.48 * s)
    b.box(gold, 1.91 * s, 0.4, 0.41, 0.063, 0.51, 0.07, -0.48 * s)
    b.tube(brass, 0.17 * s, 0, -0.47, 3.17 * s, 0.35, -0.47, 0.19, 0.11)
  }
}

function gauntlet(b, s) {
  b.tube(iron, 0, 0, 0, 1.66 * s, -1.27, 1.43, 0.45, 0.7)
  b.tube(gold, 0.44 * s, 0, 0, 1.82 * s, -1.09, 1.48, 0.14)
  panel(b, s, iron, 1.58, 1.2, [
    [0.49, -1.23],
    [1.64, 0.07],
    [2.44, -0.79],
    [2.18, -2.19],
    [1.34, -2.58],
  ])
  panel(b, s, scarlet, 1.84, 0.62, [
    [1.73, -0.07],
    [2.61, -0.63],
    [2.39, -2.61],
    [1.63, -1.71],
  ])
  panel(b, s, gold, 2, 0.32, [
    [0.47, -1.21],
    [1.73, -0.07],
    [1.95, -0.52],
    [0.67, -1.56],
  ])
  panel(b, s, brass, 1.91, 0.6, [
    [1.7, -1.88],
    [2.33, -1.77],
    [2.04, -3.2],
    [0.91, -3.84],
  ])
  panel(b, s, gold, 2.2, 0.37, [
    [1.91, -2.06],
    [2.18, -2.21],
    [2, -3.14],
    [0.91, -3.84],
  ])
  panel(b, s, iron, 1.94, 0.48, [
    [0.77, -1.44],
    [1.33, -1.88],
    [0.96, -3.08],
    [0.63, -2.38],
  ])
  for (const [r, z, c] of [
    [0.9, 1.98, black],
    [0.78, 2.23, steel],
    [0.63, 2.37, iron],
    [0.52, 2.45, fire],
    [0.31, 2.53, sun],
  ])
    b.disk(c, 1.4 * s, -1.38, z, r, 0.23)
}

export function forgeEclipse(parent, lite) {
  const b = new Forge(lite),
    root = pivot(parent),
    body = pivot(root)
  const corona = pivot(body, 0, 0, -2.56),
    iris = pivot(body)
  const rays = pivot(corona),
    wings = [],
    mines = []
  furnace(b.on(body))
  halo(b.on(corona))
  // A second rotor emerges from behind the brass teeth at half health.
  b.on(rays)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    const spike = (c, z, coords) =>
      panel(
        b,
        1,
        c,
        z,
        0.14,
        coords.map(([x, y]) => [x * cos(a) - y * sin(a), y * cos(a) + x * sin(a)]),
      )
    spike(iron, -0.23, [
      [3.28, -0.07],
      [3.99, -0.45],
      [5.29, 0.94],
      [3.73, 0.4],
    ])
    spike(scarlet, -0.11, [
      [3.74, 0.21],
      [4, -0.38],
      [5.29, 0.94],
    ])
    spike(ember, -0.03, [
      [3.94, 0.14],
      [4.06, -0.06],
      [5.19, 0.87],
    ])
  }
  b.on(iris)
  for (let i = 0; i < 16; i++) {
    const a = (PI * i) / 8
    b.box(i % 4 ? ember : sun, 1.41 * cos(a), 1.41 * sin(a), -0.17, i % 4 ? 0.19 : 0.36, 0.11, 0.18, a)
  }
  for (const s of sides) {
    const face = pivot(body),
      joint = pivot(body, 2.65 * s, 0.46, -1.53)
    const claw = pivot(joint)
    const muzzle = pivot(claw, 1.4 * s, -1.38, 2.73)
    armour(b.on(face), s)
    gauntlet(b.on(claw), s)
    b.on(joint)
    for (const [r, z, c] of [
      [0.96, 0.25, black],
      [0.84, 0.58, gold],
      [0.69, 0.75, iron],
      [0.5, 0.89, scarlet],
      [0.24, 1, ember],
    ])
      b.disk(c, 0, 0, z, r, 0.32)
    const blades = []
    for (let i = 0; i < 4; i++) {
      const node = pivot(joint, 0, 0, -i * 0.32)
      feather(b.on(node), s, i)
      blades.push(node)
    }
    wings.push({ s, face, joint, claw, muzzle, blades })
  }
  for (let i = 0; i < 6; i++) {
    const node = pivot(root)
    b.on(node)
    b.shard(iron, 0, 0, 0, 0.42, 0.42, 0.42)
    b.disk(gold, 0, 0, 0, 0.48, 0.13, 8)
    b.disk(fire, 0, 0, 0, 0.49, 0.069, 8)
    for (const s of sides) b.shard(ember, 0, 0, 0.39 * s, 0.18, 0.18, 0.29)
    mines.push(node)
  }
  return {
    root,
    body,
    corona,
    rays,
    iris,
    wings,
    mines,
    mesh: b.build(root),
    levels: b.levels,
    nodes: b.nodes,
  }
}
