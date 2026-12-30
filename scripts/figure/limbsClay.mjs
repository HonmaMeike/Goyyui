import * as T from 'three'
import { piece } from './clay.mjs'

export const gold = 0xffbf39,
  navy = 0x3f3b80,
  white = 0xfff9ff
export const tau = Math.PI * 2
export const round = (x, e = 0.84) => Math.sign(x) * Math.abs(x) ** e
export function joint(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.name = name
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Adjacent sections share their indices, including the seam at the back.
// Each section runs around X/Z; by convention the path starts at the sole.
export function rings(parent, tint, finish, sides, rows, point, loop = false) {
  const coords = [],
    indices = []
  for (let i = 0; i < rows.length; i++) {
    for (let j = 0; j < sides; j++) {
      const a = (tau * j) / sides
      coords.push(...point(rows[i], Math.cos(a), Math.sin(a), a, i))
      if (i === rows.length - 1 && !loop) continue
      const n = i * sides,
        m = ((i + 1) % rows.length) * sides,
        k = (j + 1) % sides
      indices.push(n + j, m + j, n + k, n + k, m + j, m + k)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  g.setIndex(indices)
  return piece(parent, g, tint, finish)
}

export function loft(parent, tint, finish, rows, sides = 22, warp) {
  return rings(parent, tint, finish, sides, rows, ([y, rx, rz = rx, x = 0, z = 0], u, v, a, i) => {
    const p = [x + u * rx, y, z + v * rz]
    return warp ? warp(p, a, i) : p
  })
}

export function oval(parent, tint, finish, x, y, z, w, h, d, n = 12) {
  const g = new T.SphereGeometry(1, n, Math.ceil(n * 0.68))
  const m = piece(parent, g, tint, finish)
  m.scale.set(w, h, d)
  m.position.set(x, y, z)
  return m
}

// Parallel-transport the cross section rather than using Frenet normals
// (which flip where the bend in a gloved finger changes sign).
export function cord(parent, tint, finish, path, radius, steps, sides = 8, loop = false) {
  const curve = new T.CatmullRomCurve3(
    path.map(([x, y, z]) => new T.Vector3(x, y, z)),
    loop,
    'catmullrom',
    0.47,
  )
  const frames = curve.computeFrenetFrames(steps, loop)
  const rows = Array.from({ length: steps + (loop ? 0 : 1) }, (_, i) => {
    const p = curve.getPointAt(i / steps)
    const r = typeof radius === 'number' ? radius : radius(i / steps)
    return [p, frames.normals[i], frames.binormals[i], r]
  })
  return rings(
    parent,
    tint,
    finish,
    sides,
    rows,
    ([p, u, v, r], x, z) =>
      p
        .clone()
        .addScaledVector(u, x * r)
        .addScaledVector(v, -z * r)
        .toArray(),
    loop,
  )
}

// Soft rolled edge. Extend the inside wall a little way into the underlying
// surface so that highlights on the piping stay unbroken after packing.
export function band(parent, tint, finish, r, y, h, bevel = 0.005, sides = 24, warp) {
  const b = bevel,
    top = y + h * 0.5,
    low = y - h * 0.5
  return loft(
    parent,
    tint,
    finish,
    [
      [low, r - 2 * b],
      [low, r - b],
      [low + 0.25 * b, r - 0.29 * b],
      [low + b, r],
      [top - b, r],
      [top - 0.25 * b, r - 0.29 * b],
      [top, r - b],
      [top, r - 2 * b],
    ],
    sides,
    warp,
  )
}
