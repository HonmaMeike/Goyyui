import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { piece } from './clay.mjs'

export const wool = 0xfff9ff,
  navy = 0x3f3b80,
  midnight = 0x262347,
  gold = 0xffbf39
export const tau = 2 * Math.PI
export const v = (x, y, z) => new T.Vector3(x, y, z)
export const mix = (a, b, t) => a + (b - a) * t
export const bell = (x) => Math.exp(-x * x)
export const steps = (count, fn) => Array.from({ length: count + 1 }, (_, i) => fn(i / count, i))
export function group(parent, name, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  g.name = name
  parent.add(g)
  return g
}

// The continuous grid rolls over the rounded hems. Wrapped edges share
// vertices, so both studio lighting and the baked occlusion stay seamless.
export function drape(
  parent,
  color,
  kind,
  nu,
  nv,
  sample,
  { wrapU = false, wrapV = false, flip = false } = {},
) {
  const width = nu + (wrapU ? 0 : 1),
    height = nv + (wrapV ? 0 : 1)
  const xyz = [],
    tint = [],
    indices = []
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const p = sample(i / nu, j / nv, i, j)
      xyz.push(p.x, p.y, p.z)
      if (p.rgb) tint.push(p.rgb.r, p.rgb.g, p.rgb.b)
      else if (p.value != null) tint.push(p.value, p.value, p.value)
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const x = (i + 1) % width,
        y = (j + 1) % height
      const a = j * width + i,
        b = j * width + x,
        c = y * width + x,
        d = y * width + i
      if (flip) indices.push(a, d, b, b, d, c)
      else indices.push(a, b, d, b, c, d)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  if (tint.length) {
    if (tint.length !== xyz.length) throw Error('incomplete garment tint')
    g.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  }
  g.setIndex(indices)
  g.computeVertexNormals()
  return piece(parent, g, color, kind)
}

export function pill(g, color, kind, x, y, z, w, h, d, n = 12, m = 8) {
  const mesh = piece(g, new T.SphereGeometry(1, n, m), color, kind)
  mesh.position.set(x, y, z)
  mesh.scale.set(w, h, d)
  return mesh
}

export function casework(g, color, kind, x, y, z, w, h, d, r, detail = 2) {
  const raw = new RoundedBoxGeometry(w, h, d, detail, r)
  raw.deleteAttribute('normal')
  raw.deleteAttribute('uv')
  const mesh = piece(g, mergeVertices(raw, 0.000002), color, kind)
  mesh.position.set(x, y, z)
  return mesh
}

export function cord(g, color, kind, points, r, n = points.length * 2, sides = 6, loop = false) {
  const curve = new T.CatmullRomCurve3(points, loop)
  const geo = new T.TubeGeometry(curve, n, r, sides, loop)
  geo.deleteAttribute('uv')
  return piece(g, mergeVertices(geo, 0.000002), color, kind)
}

export function bezel(g, color, kind, w, h, r, z, wire) {
  const nodes = []
  for (let i = 0; i < 4; i++) {
    const center = (Math.PI * (i + 0.5)) / 2
    for (let j = 0; j < 4; j++) {
      const a = (Math.PI * (i + j / 3)) / 2
      nodes.push(
        v(
          Math.sign(Math.cos(center)) * (w / 2 - r) + r * Math.cos(a),
          Math.sign(Math.sin(center)) * (h / 2 - r) + r * Math.sin(a),
          z,
        ),
      )
    }
  }
  return cord(g, color, kind, nodes, wire, 40, 8, true)
}

// Miniature naval badge, with polished shank, eye, flukes and round stops.
export function anchor(g, r, kind = 'gold', weight = 1) {
  const color = gold
  const at = (x, y, z = 0) => v(x * r, y * r, z * r)
  const eye = piece(g, new T.TorusGeometry(0.203 * r, 0.069 * r * weight, 6, 16), color, kind)
  eye.position.y = 0.654 * r
  cord(g, color, kind, [at(0, -0.686), at(0, 0.46)], r * 0.087 * weight, 2, 8)
  cord(g, color, kind, [at(-0.414, 0.222), at(0.414, 0.222)], r * 0.069 * weight, 2, 8)
  cord(
    g,
    color,
    kind,
    [at(-0.799, -0.165), at(-0.56, -0.469), at(0, -0.688), at(0.56, -0.469), at(0.799, -0.165)],
    r * 0.086 * weight,
    16,
    8,
  )
  for (const s of [-1, 1]) {
    pill(g, color, kind, s * r * 0.407, r * 0.222, 0, r * 0.095, r * 0.089, r * 0.09, 8, 5)
    const tip = piece(g, new T.ConeGeometry(r * 0.186, r * 0.345, 8), color, kind)
    tip.position.copy(at(0.786 * s, -0.115))
    tip.rotation.z = -s * 0.466
  }
  const drop = piece(g, new T.ConeGeometry(r * 0.163, r * 0.246, 8), color, kind)
  drop.position.copy(at(0, -0.754))
  drop.rotation.z = Math.PI
}
