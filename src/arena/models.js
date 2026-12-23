import { T, PI, TAU, Batch, vec, group, glow } from '../scene.js'
import { trainModel } from '../fleetModels.js'
import { chassis as runningGear } from '../railArt.js'
import { heads, types } from './catalog.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

const sides = [-1, 1]
const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 28, specular: 0x3e485c })
const pure = new T.MeshBasicMaterial({ vertexColors: true })
const corners = new Map()
class Armor extends Batch {
  box(c, x, y, z, w, h, d, rz, ry, rx) {
    const small = Math.min(w, h, d)
    if (small < 0.22 || w + h + d < 1.35) return super.box(c, x, y, z, w, h, d, rz, ry, rx)
    const id = [w, h, d].join('_')
    if (!corners.has(id)) corners.set(id, new RoundedBoxGeometry(w, h, d, 1, Math.min(0.092, small * 0.176)))
    return this.part(corners.get(id), c, x, y, z, 1, 1, 1, rz, ry, rx)
  }
}
function put(root, b, l, mat = paint, shadow = true) {
  if (b?.p.length) {
    const solid = b.build(mat)
    solid.receiveShadow = true
    solid.castShadow = shadow
    root.add(solid)
  }
  if (l?.p.length) root.add(l.build(pure))
}
function upgradeLoco(m) {
  const b = new Armor(),
    l = new Armor()
  for (const s of sides) {
    b.cyl(0x111e30, 3.0, 1.75, s * 0.838, 0.295, 0.287, 0.126, 16, PI / 2)
    b.cyl(0xf99c35, 3.062, 1.75, s * 0.838, 0.24, 0.26, 0.084, 16, PI / 2)
    l.cyl(0xffedba, 3.12, 1.75, s * 0.838, 0.189, 0.195, 0.035, 20, PI / 2)
    glow(m.root, 0xff9a2c, 3.24, 1.75, s * 0.838, 1.85, 0.78)
    l.box(0xffbb4e, 2.635, 2.475, 0.54 * s, 0.056, 0.564, 0.86, 0.25)
    l.box(0xffed9a, 2.659, 2.34, 0.54 * s, 0.047, 0.276, 0.837, 0.25)
    b.box(0x14233e, 2.71, 2.45, 0.54 * s, 0.064, 0.043, 0.924, 0.25)
    for (let i = 0; i < 3; i++) {
      l.box(0xffb356, 0.49 + i * 0.7, 2.46, s * 1.148, 0.52, 0.55, 0.035)
      l.box(0xffdf89, 0.49 + i * 0.7, 2.37, s * 1.17, 0.52, 0.275, 0.012)
    }
    b.box(0xe48830, 1.11, 2.99, s * 1.208, 2.44, 0.087, 0.044)
    l.box(0x88f3ff, -0.51, 3.245, s * 1.183, 3.48, 0.044, 0.018)
    for (let j = 0; j < 5; j++)
      b.cyl(0xd09749, 1.85 - j * 0.92, 1.24, s * 1.273, 0.041, 0.047, 0.049, 8, 0, 0, PI / 2)
  }
  for (let i = -3; i <= 3; i++)
    b.box(0xffb637, 3.153, 0.598, i * 0.354 + 0.119, 0.08, 0.296, 0.163, 0.46, 0, 0.45)
  put(m.root, b, l, paint)
}
const black = 0x132135,
  gunmetal = 0x485570,
  brass = 0xf3b14b,
  ivory = 0xefe7cf,
  graphite = 0x212b43,
  amber = 0xffbd54
const barrel = (b, c, x, y, z, r, w, n = 12) => b.cyl(c, x, y, z, r, r, w, n, PI * 0.5)
function headArt(headGroup, i) {
  const { color: c, trim: e } = heads[i]
  let root = group(headGroup)
  if (!i) {
    const model = trainModel(root, { id: 'engine', lv: 10, mounts: [] }, 0)
    upgradeLoco(model)
  } else {
    const b = new Armor(),
      l = new Armor()
    runningGear(b, 5.55)
    const rivet = (x, y, z, r = 0.043) => b.cyl(ivory, x, y, z, r, r, 0.05, 7, 0, 0, PI / 2)
    const side = (a, col, x, y, z, r, h, n = 10) => a.cyl(col, x, y, z, r, r, h, n, 0, 0, PI / 2)
    const accent = [e, brass, 0x916bc6, 0x529abb, 0xbd772c, 0xffdc63, ivory, 0xbe7c35][i]
    const dark = i === 4 ? 0x4d2725 : 0x1a2a44
    {
      b.box(dark, -0.07, 1.225, 0, 5.515, 0.553, 2.451)
      b.box(accent, -0.12, 1.116, 0, 5.53, 0.093, 2.53)
      b.box(c, -0.182, 1.794, 0, 5.228, 0.955, 2.395)
      b.box(dark, -0.56, 2.532, 0, 4.395, 1.21, 2.178)
      b.box(c, -0.819, 3.121, 0, 3.814, 0.252, 2.345)
      b.box(dark, -0.228, 3.272, 0, 2.24, 0.164, 2.031)
      for (const s of sides) {
        b.box(accent, -0.6, 2.873, s * 1.098, 4.006, 0.087, 0.101)
        for (let j = 0; j < 4; j++) {
          if (i === 7) continue
          l.box(0xf99125, -2.22 + j * 0.747, 2.52, s * 1.098, 0.549, 0.499, 0.066)
          l.box(0xffdf7f, -2.22 + j * 0.747, 2.424, s * 1.136, 0.512, 0.231, 0.037)
        }
        for (let j = 0; j < 8; j++) rivet(-2.442 + j * 0.65, 1.245, s * 1.264)
        b.box(dark, -2.622, 2.062, s * 1.157, 0.148, 1.966, 0.136)
        b.box(accent, -2.413, 2.133, s * 1.199, 0.107, 1.815, 0.09)
      }
      if (i === 4) {
        barrel(b, 0x893128, 1.418, 2.192, 0, 1.046, 2.743, 16)
        for (const x of [0.36, 1.042, 2.451, 2.774]) barrel(b, brass, x, 2.19, 0, 1.083, 0.116, 16)
        barrel(b, dark, 2.868, 2.19, 0, 0.941, 0.23, 16)
        barrel(l, 0xff8013, 3.001, 2.19, 0, 0.731, 0.054, 16)
        for (let j = -2; j <= 2; j++)
          b.box(0x632828, 3.074, 2.197, j * 0.247, 0.117, 1.52 - 0.128 * j * j, 0.071)
        for (const s of sides) {
          for (const x of [-2.188]) {
            b.cyl(dark, x, 3.754, s * 0.704, 0.353, 0.282, 1.122)
            b.cyl(brass, x, 4.212, s * 0.704, 0.433, 0.393, 0.179)
            b.cyl(black, x, 4.341, s * 0.704, 0.449, 0.45, 0.14)
            l.cyl(0xff6822, x, 3.853, s * 0.704, 0.362, 0.365, 0.245)
          }
          for (let y of [1.572, 1.932]) b.tube(accent, -2.04, y, s * 1.215, 2.092, y, s * 1.215, 0.09)
        }
      } else {
        const slope = i === 1 ? 0.361 : i === 2 ? 0.659 : 0.268
        const glass = i === 3 ? 0x63ecff : 0xffbd53
        b.box(c, 1.931, 2.146, 0, 1.608, 1.792, 2.308, slope)
        b.box(dark, 2.402, 2.49, 0, 0.715, 0.949, 2.38, slope)
        b.box(c, 1.553, 3.062, 0, 1.533, 0.182, 2.331)
        for (const s of sides) {
          l.box(glass, 2.763, 2.566, s * 0.51, 0.071, 0.616, 0.943, slope)
          l.box(i === 3 ? 0x98ffff : 0xffdf8c, 2.845, 2.419, s * 0.51, 0.044, 0.186, 0.931, slope)
          b.box(dark, 1.314, 2.506, s * 1.09, 1.567, 0.913, 0.103)
          l.box(glass, 1.498, 2.481, s * 1.156, 0.896, 0.57, 0.026)
          b.box(c, 1.492, 2.57, s * 1.202, 0.057, 0.661, 0.099)
        }
        b.box(accent, 2.951, 1.852, 0, 0.423, 0.214, 2.49, 0.22)
      }
      for (const s of sides) {
        barrel(b, dark, 3.007, 1.554, s * 0.832, 0.277, 0.285)
        barrel(b, accent, 3.15, 1.554, s * 0.832, 0.229, 0.205)
        barrel(l, 0xffe688, 3.267, 1.554, s * 0.832, 0.158, 0.024)
        glow(root, 0xffc46a, 3.36, 1.554, s * 0.832, 0.949, 0.64)
      }
      b.box(dark, 3.054, 0.817, 0, 0.393, 0.986, 2.696, 0.392)
      b.box(accent, 3.212, 0.426, 0, 0.243, 0.147, 2.696, 0.392)
      for (let j = -3; j <= 3; j++)
        b.box(i === 4 ? 0xff7339 : accent, 3.237, 0.839, j * 0.35, 0.162, 0.743, 0.101, 0.403)
      if (i === 1) {
        for (const s of sides) {
          for (const x of [-1.829, -0.368, 1.065]) {
            side(b, 0x242439, x, 1.911, 1.316 * s, 0.812, 0.315, 6)
            side(b, c, x, 1.911, 1.486 * s, 0.706, 0.157, 6)
            side(b, 0xe69725, x, 1.911, 1.579 * s, 0.49, 0.097, 6)
            for (let q = 0; q < 6; q++)
              rivet(x + Math.sin((q * PI) / 3) * 0.406, 1.911 + Math.cos((q * PI) / 3) * 0.406, 1.647 * s)
          }
          b.box(0x333746, 3.288, 1.184, s * 0.751, 0.59, 1.691, 1.616, 0.519, s * 0.318)
          b.box(brass, 3.686, 0.592, s * 0.751, 0.471, 0.204, 1.637, 0.519, s * 0.318)
          b.box(c, 2.065, 2.971, s * 0.908, 1.735, 0.284, 0.502)
          b.tube(brass, -2.487, 2.77, s * 0.746, -2.487, 3.759, s * 0.746, 0.109)
          b.tube(brass, -2.487, 3.759, s * 0.746, -1.872, 3.759, s * 0.746, 0.109)
        }
        b.box(c, 3.341, 1.412, 0, 0.642, 1.372, 0.604, 0.49)
        b.box(brass, 3.854, 0.596, 0, 0.349, 0.236, 0.587, 0.49)
      }
      if (i === 2 || i === 3) {
        for (const s of sides) {
          b.box(c, 2.784, 1.528, s * 0.769, 1.535, 0.624, 1.089, -0.416, s * 0.264)
          b.box(dark, 2.892, 1.832, s * 0.839, 1.315, 0.254, 0.718, -0.585, s * 0.217)
          l.box(e, 3.13, 1.81, s * 1.032, 0.856, 0.084, 0.376, -0.495, s * 0.081)
          b.box(c, 1.053, 1.987, 1.221 * s, 3.41, 0.727, 0.193, 0.051)
          l.box(e, 0.215, 1.687, 1.349 * s, 4.167, 0.092, 0.106, 0.164)
          for (let h = 0; h < 3; h++) {
            const x = -1.513 - h * 0.356
            if (i === 3) {
              b.cyl(
                0x52c4ee,
                x,
                3.164 + h * 0.099,
                1.132 * s,
                0.031,
                0.419,
                1.768 + h * 0.193,
                5,
                0.642,
                0,
                s * 0.193,
              )
              b.cyl(0x9be9ff, x - 0.081, 3.435 + h * 0.066, 1.123 * s, 0.031, 0.247, 1.265, 5, 0.662)
            } else {
              b.box(c, x, 2.93 - h * 0.373, s * 1.159, 1.895, 0.347, 0.371, -0.423, s * 0.261)
              b.box(0xa074ff, x - 0.178, 3.131 - h * 0.373, s * 1.164, 1.638, 0.068, 0.357, -0.42, s * 0.222)
            }
          }
          if (i === 3) {
            b.cyl(c, 1.777, 3.357, s * 0.832, 0.023, 0.457, 0.962, 4, 0.142, 0, s * 0.276)
            b.box(0x369bca, 3.394, 0.83, s * 0.679, 0.617, 0.963, 1.57, 0.467, s * 0.43)
            b.box(0xdcf8ff, 3.726, 0.489, s * 0.679, 0.417, 0.164, 1.648, 0.467, s * 0.43)
          }
        }
        b.box(c, 3.115, 1.612, 0, 1.248, 0.733, 1.186, -0.384)
        b.box(black, 3.684, 1.48, 0, 0.247, 0.265, 0.747, -0.436)
        if (i === 2) l.box(e, 3.752, 1.446, 0, 0.252, 0.074, 0.657, -0.436)
      }
      if (i === 5) {
        for (const s of sides) {
          for (let j = 0; j < 4; j++) {
            const x = -1.956 + j * 0.858,
              y = 1.784 + (j % 2) * 0.394
            side(b, black, x, y, s * 1.19, 0.584, 0.176, 6)
            side(b, c, x, y, s * 1.339, 0.471, 0.173, 6)
          }
          b.box(dark, -1.987, 3.357, s * 0.797, 1.21, 0.198, 1.048)
          b.box(c, -2.209, 3.597, s * 0.853, 1.053, 0.177, 0.92, -0.193, 0, -0.293 * s)
          b.box(0xffef93, -2.564, 3.736, s * 0.837, 0.116, 0.041, 0.79, 0, 0, -0.293 * s)
        }
      }
      if (i === 6) {
        for (const s of sides) {
          b.box(0xe9f4eb, -0.2, 2.056, s * 1.214, 1.757, 1.518, 0.257)
          l.box(0x059c77, -0.2, 2.056, s * 1.36, 1.208, 1.217, 0.038)
          l.box(0xb7ffcf, -0.2, 2.056, s * 1.412, 0.717, 0.233, 0.061)
          l.box(0xb7ffcf, -0.2, 2.056, s * 1.412, 0.233, 0.717, 0.061)
          for (const x of [-2.053, -1.402]) {
            b.cyl(ivory, x, 1.951, 1.26 * s, 0.293, 0.276, 1.217)
            b.cyl(c, x, 1.913, 1.26 * s, 0.313, 0.305, 0.784)
            l.cyl(e, x, 2.046, 1.26 * s, 0.319, 0.319, 0.175)
          }
          b.box(0xe9fff2, 1.427, 2.918, s * 1.162, 1.973, 0.298, 0.193)
        }
        b.box(0xf5f4e2, 2.334, 3.017, 0, 1.078, 0.291, 2.284, 0.152)
        l.box(e, 2.449, 3.231, 0, 0.509, 0.145, 1.029)
      }
      if (i === 7) {
        for (const s of sides) {
          for (let j = 0; j < 3; j++) {
            const x = -0.955 + j * 0.816
            side(b, brass, x, 2.425, 1.127 * s, 0.358, 0.191, 14)
            side(b, black, x, 2.425, 1.253 * s, 0.274, 0.176, 14)
            side(l, 0xffdf77, x, 2.425, 1.354 * s, 0.211, 0.048, 14)
          }
          for (let h = 0; h < 2; h++) {
            b.box(0x955436, -2.116, 1.742 + 0.73 * h, 1.289 * s, 0.977, 0.676, 0.716)
            for (const d of sides)
              b.box(brass, -2.116 + d * 0.29, 1.742 + 0.73 * h, 1.289 * s, 0.097, 0.691, 0.752)
          }
          b.box(0xe29d48, 2.694, 0.973, s * 1.327, 1.77, 0.169, 0.223, -0.624, 0)
          b.box(brass, 2.155, 1.567, 1.255 * s, 1.093, 0.242, 0.148)
        }
        b.tube(brass, -1.912, 2.887, 0, -1.912, 3.805, 0, 0.128)
        b.cyl(accent, -1.91, 3.97, 0, 0.931, 0.205, 0.436, 16, -0.687)
        b.cyl(brass, -1.773, 4.129, 0, 0.865, 0.868, 0.058, 16, -0.687)
        b.tube(accent, -1.769, 4.115, 0, -1.36, 4.738, 0, 0.032)
        l.ball(e, -1.36, 4.738, 0, 0.102, 0.102, 0.102)
      }
    }
    put(root, b, l, paint)
  }
  const base = new Armor(),
    g = new Armor()
  base.cyl(black, 0, 3.421, 0, 0.938, 1.139, 0.291, 12)
  base.cyl(i === 0 ? 0x30578c : c, 0, 3.558, 0, 0.942, 1.034, 0.169, 12)
  g.cyl(e, 0, 3.654, 0, 0.828, 0.89, 0.062, 12)
  put(root, base, g, paint)
  return root
}

function rankArt(root, index, level) {
  if (!root.userData.plating) root.userData.plating = []
  const layers = root.userData.plating
  for (const [i, r] of layers.entries()) r.visible = i < level
  for (let tier = layers.length + 1; tier <= level; tier++) {
    const r = group(root),
      b = new Armor(),
      l = new Armor(),
      tone = heads[index].trim
    {
      for (const s of sides) {
        const x = 1.18 - (tier - 1) * 0.383
        if (tier === 1) {
          b.box(black, 0.736, 1.667, 1.444 * s, 1.578, 0.71, 0.391)
          for (const sign of sides) b.box(brass, 0.736, 1.672 + sign * 0.353, 1.508 * s, 1.641, 0.087, 0.278)
          b.box(brass, 0, 3.28, 1.178 * s, 2.228, 0.14, 0.271)
          l.box(tone, 0, 3.33, 1.32 * s, 2.02, 0.055, 0.061)
        }
        if (tier === 2) {
          b.box(graphite, -1.067, 1.622, 1.341 * s, 1.642, 0.724, 0.509)
          for (const d of [-1, 0, 1]) {
            b.box(brass, -0.56 + 0.465 * d - 0.45, 1.633, 1.633 * s, 0.292, 0.682, 0.131, 0.254)
            l.box(tone, -0.56 + 0.465 * d - 0.45, 1.644, 1.709 * s, 0.116, 0.527, 0.031, 0.254)
          }
          for (const j of [-1, 1]) b.box(brass, -1.086, 1.61 + j * 0.36, 1.591 * s, 1.727, 0.061, 0.191)
        }
        if (tier === 3) {
          b.box(graphite, -1.665, 3.359, 1.199 * s, 1.841, 0.444, 0.238)
          for (const j of [0, 1, 2]) {
            const u = -1.37 - j * 0.367,
              h = 3.515 + j * 0.082
            b.box(brass, u, h, 1.322 * s, 0.245, 0.728 + 0.136 * j, 0.193, 0.551)
            l.box(tone, u - 0.026, h + 0.036, 1.429 * s, 0.101, 0.492 + 0.137 * j, 0.024, 0.551)
          }
          b.box(brass, 2.347, 1.142, 1.375 * s, 1.684, 0.231, 0.195, -0.47)
          l.box(tone, 2.34, 1.137, 1.496 * s, 1.559, 0.079, 0.049, -0.47)
        }
        for (const sign of sides)
          l.box(
            tier === 3 ? 0xffe69a : tone,
            x,
            1.67 + sign * 0.113,
            1.666 * s,
            0.135,
            0.325,
            0.065,
            sign * 0.656,
          )
      }
    }
    put(r, b, l, paint)
    layers.push(r)
  }
}
function makeMain(dock, k) {
  const yaw = group(dock, 0, 0.35, 0),
    pivot = group(yaw, 0, 0.69, 0),
    slide = group(pivot)
  const t = types[k],
    e = t.beam,
    h = t.light,
    c = heads[k].color
  const a = new Armor(),
    b = new Armor(),
    m = new Armor(),
    l = new Armor()
  const wings = [],
    ports = [],
    spinners = []
  function ring(body, col, x, y, z, r, w, d, n = 16, skip = 0, off = 0) {
    for (let j = 0; j < n; j++) {
      if (skip && (j + 1) % skip === 0) continue
      const u = (TAU * j) / n + off,
        v = u + (TAU / n) * 0.997
      body.bar(
        col,
        x,
        y + Math.cos(u) * r,
        z + Math.sin(u) * r,
        x,
        y + Math.cos(v) * r,
        z + Math.sin(v) * r,
        w,
        d,
      )
    }
  }
  function rotor(x, r, n, col, gaps = 0, rev = 1) {
    const p = group(slide, x, 0, 0),
      u = new Armor(),
      v = new Armor()
    ring(u, col, 0, 0, 0, r, 0.111, 0.115, n, gaps)
    ring(v, e, 0.012, 0, 0, r - 0.075, 0.047, 0.063, n, gaps)
    for (let j = 0; j < n; j += n / 4) {
      const w = (j * TAU) / n
      u.box(brass, 0, Math.cos(w) * r, Math.sin(w) * r, 0.211, 0.156, 0.265, 0, 0, w)
      v.box(h, 0.111, Math.cos(w) * r, Math.sin(w) * r, 0.036, 0.084, 0.164, 0, 0, w)
    }
    put(p, u, v, paint)
    spinners.push({ root: p, rev })
  }
  function hinged(off, angle, build) {
    const hinge = group(slide, ...off)
    const s = new Armor(),
      o = new Armor()
    build(s, o)
    put(hinge, s, o, paint)
    wings.push({ hinge, off, angle })
  }
  function port(x, y = 0, z = 0) {
    ports.push(group(slide, x, y, z))
  }
  {
    a.cyl(black, 0, -0.035, 0, 0.696, 0.827, 0.255, 14)
    a.box(black, -0.208, 0.4, 0, 1.056, 0.949, 1.54)
    for (const s of sides) {
      a.box(gunmetal, -0.17, 0.522, 0.765 * s, 0.928, 0.913, 0.21)
      a.cyl(brass, 0, 0.655, 0.87 * s, 0.314, 0.314, 0.168, 12, 0, 0, PI / 2)
      a.cyl(black, 0, 0.655, 0.984 * s, 0.238, 0.261, 0.084, 12, 0, 0, PI / 2)
      b.cyl(e, 0, 0.655, 1.032 * s, 0.139, 0.139, 0.04, 10, 0, 0, PI / 2)
    }
    m.box(black, -0.114, 0, 0, 1.721, 0.909, 1.279)
    m.box(c, -0.445, 0.38, 0, 1.181, 0.49, 1.341)
    m.box(graphite, -0.48, 0.63, 0, 0.741, 0.187, 1.201)
    for (let i = 0; i < 4; i++) l.box(e, -0.767 + i * 0.188, 0.732, 0, 0.096, 0.024, 0.729)
    if (k === 0) {
      barrel(m, black, 1.52, 0, 0, 0.246, 2.193)
      for (let j = 0; j < 4; j++) {
        barrel(m, brass, 0.613 + j * 0.395, 0, 0, 0.411, 0.154)
        barrel(l, e, 0.727 + j * 0.395, 0, 0, 0.37, 0.092)
      }
      for (const s of sides) {
        hinged([0.418, 0.318 * s, 0], [0, 0, s * 0.129], (u, v) => {
          u.box(gunmetal, 1.44, 0, 0, 2.906, 0.226, 0.615)
          u.box(0x265389, 2.421, 0.038 * s, 0, 0.704, 0.33, 0.719)
          v.box(e, 1.523, 0, 0.314, 2.45, 0.095, 0.044)
          v.box(e, 1.523, 0, -0.314, 2.45, 0.095, 0.044)
          u.box(brass, 2.84, 0, 0, 0.105, 0.361, 0.722)
        })
      }
      barrel(l, h, 2.58, 0, 0, 0.133, 1.54)
      rotor(2.13, 0.511, 16, 0xf3ab32, 4, 1)
      port(3.34)
    } else if (k === 1) {
      barrel(m, 0x252939, 1.116, 0, 0, 0.716, 1.896, 8)
      for (let j = 0; j < 3; j++) {
        barrel(m, j === 1 ? 0x7c5840 : brass, 0.425 + j * 0.432, 0, 0, 0.747, 0.174, 8)
        barrel(l, e, 0.576 + j * 0.432, 0, 0, 0.733, 0.101, 8)
      }
      barrel(m, gunmetal, 1.868, 0, 0, 0.886, 0.721, 8)
      barrel(m, brass, 2.168, 0, 0, 0.9, 0.174, 8)
      barrel(m, black, 2.272, 0, 0, 0.715, 0.126, 8)
      barrel(l, e, 2.359, 0, 0, 0.548, 0.053, 8)
      barrel(m, 0x6b391b, 2.411, 0, 0, 0.428, 0.06, 8)
      barrel(l, h, 2.46, 0, 0, 0.276, 0.051, 8)
      for (const s of sides)
        hinged([0.086, 0.037, 0.796 * s], [0, -s * 0.316, 0], (u, v) => {
          u.box(0x474764, 1.243, 0, 0, 1.769, 1.364, 0.223)
          u.box(brass, 1.722, 0, 0, 0.617, 1.424, 0.294)
          u.box(black, 1.74, 0, 0.141 * s, 0.431, 1.182, 0.129)
          for (let j = -1; j < 2; j++) v.box(e, 1.74, j * 0.319, 0.212 * s, 0.306, 0.135, 0.041, 0.23)
        })
      port(2.485)
    } else if (k === 2) {
      barrel(m, graphite, 1.16, 0, 0, 0.358, 1.551)
      for (let j = 0; j < 5; j++) {
        barrel(m, 0x8661ae, 0.489 + j * 0.293, 0, 0, 0.56, 0.108)
        barrel(l, e, 0.542 + j * 0.293, 0, 0, 0.499, 0.162)
      }
      l.ball(0xb97aff, 2.159, 0, 0, 0.36, 0.366, 0.366)
      l.ball(h, 2.23, 0, 0, 0.308, 0.248, 0.248)
      for (let j = 0; j < 3; j++) {
        const q = (TAU * j) / 3,
          sy = Math.cos(q),
          sz = Math.sin(q)
        hinged([0.26, 0.549 * sy, 0.549 * sz], [0, -0.162 * sz, 0.162 * sy], (u, v) => {
          u.box(0x302b51, 1.018, sy * 0.084, sz * 0.084, 1.941, 0.337, 0.449, 0, 0, q)
          u.box(0x996ddb, 1.316, sy * 0.167, sz * 0.167, 1.416, 0.278, 0.521, 0, 0, q)
          for (let d of [0.544, 0.825, 1.106])
            v.box(h, d, sy * 0.324, sz * 0.324, 0.108, 0.044, 0.48, 0, 0, q)
          u.tube(0x39205d, 1.74, sy * 0.155, sz * 0.155, 3.062, -sy * 0.253, -sz * 0.253, 0.347, 0.037, 6)
          v.tube(e, 1.84, sy * 0.36, sz * 0.36, 3.19, -sy * 0.271, -sz * 0.271, 0.117, 0.022, 6)
        })
      }
      rotor(1.525, 0.815, 12, 0x9260cb, 3, -1.6)
      port(3.38)
    } else if (k === 3) {
      for (let j = 0; j < 3; j++) {
        const z = (j - 1) * 0.541,
          y = -Math.abs(j - 1) * 0.253 + 0.227,
          x = j === 1 ? 2.18 : 1.627
        barrel(m, 0x1d4569, x * 0.625, y, z, 0.294, x + 0.27, 6)
        barrel(l, e, x * 0.82, y, z, 0.314, 0.36, 6)
        barrel(m, ivory, x, y, z, 0.332, 0.238, 6)
        m.tube(0xa5daff, x, y, z, x + 0.987, y, z, 0.305, 0.03, 5)
        l.tube(e, x + 0.097, y + 0.181, z, x + 1.196, y, z, 0.132, 0.007, 5)
        port(x + 0.928, y, z)
      }
      for (const s of sides)
        hinged([0.018, 0.165, 0.763 * s], [0, -s * 0.191, 0.086], (u, v) => {
          for (let j = 0; j < 3; j++) {
            u.tube(
              j === 2 ? 0x3c88ac : 0xddf6ff,
              0.421 + 0.32 * j,
              0,
              0,
              -0.682 + 0.772 * j,
              0.931 - 0.184 * j,
              s * 0.304,
              0.31,
              0.019,
              5,
            )
            v.tube(
              e,
              0.299 + 0.32 * j,
              0.127,
              0.161 * s,
              -0.754 + 0.755 * j,
              0.972 - 0.184 * j,
              s * 0.343,
              0.133,
              0.009,
              5,
            )
          }
        })
    } else if (k === 4) {
      barrel(m, 0x4a2825, 1.018, 0, 0, 0.642, 1.497)
      for (const x of [0.506, 0.919, 1.287]) {
        barrel(m, 0xee9c38, x, 0, 0, 0.708, 0.205)
        barrel(l, 0xff4215, x + 0.147, 0, 0, 0.685, 0.103)
      }
      l.ball(0xff660d, 2.16, 0, 0, 0.657, 0.639, 0.64)
      l.ball(0xffcf3c, 2.337, 0.051, 0, 0.53, 0.516, 0.509)
      for (let j = 0; j < 6; j++) {
        const q = (TAU * j) / 6,
          sy = Math.cos(q),
          sz = Math.sin(q)
        hinged([1.059, 0.614 * sy, 0.614 * sz], [0, -sz * 0.291, sy * 0.291], (u, v) => {
          u.box(j % 2 ? 0x5b251c : 0xbb311b, 0.755, 0.073 * sy, 0.073 * sz, 1.492, 0.284, 0.452, 0, 0, q)
          u.box(brass, 1.344, 0.044 * sy, 0.044 * sz, 0.299, 0.32, 0.447, 0, 0, q)
          u.tube(0x481c1a, 1.29, 0.027 * sy, 0.027 * sz, 1.943, -0.252 * sy, -0.252 * sz, 0.231, 0.037, 6)
          v.box(0xff741a, 0.74, 0.226 * sy, 0.226 * sz, 1.083, 0.025, 0.101, 0, 0, q)
        })
      }
      rotor(1.629, 0.858, 16, 0x7a311b, 4, 0.69)
      port(2.939)
    } else if (k === 5) {
      barrel(m, 0xc77811, 0.427, 0, 0, 1.018, 1.539, 6)
      barrel(m, black, 1.244, 0, 0, 1.057, 0.248, 6)
      for (let j = -1; j < 6; j++) {
        const q = (TAU * j) / 6,
          y = j < 0 ? 0 : Math.sin(q) * 0.608,
          z = j < 0 ? 0 : Math.cos(q) * 0.608
        barrel(m, brass, 1.407, y, z, 0.319, 0.169, 6)
        barrel(m, black, 1.495, y, z, 0.249, 0.156, 6)
        barrel(l, 0xff8b13, 1.619, y, z, 0.186, 0.11, 6)
        l.tube(h, 1.662, y, z, 1.843, y, z, 0.116, 0.018, 6)
        port(1.858, y, z)
      }
      for (const s of sides)
        hinged([0.106, 0.045, s * 0.89], [0, -0.42 * s, 0], (u, v) => {
          u.box(0xd59511, 0.267, 0, 0, 1.528, 1.39, 0.17)
          for (let j = -1; j < 2; j++)
            u.box(black, 0.348 + 0.4 * j, 0.015, 0.089 * s, 0.197, 1.229, 0.068, 0.231)
          v.box(e, 0.221, 0, 0.14 * s, 1.418, 0.098, 0.047)
        })
    } else if (k === 6) {
      barrel(m, 0xd4eadc, 0.757, 0, 0, 0.549, 1.063)
      barrel(m, 0x187877, 1.255, 0, 0, 0.642, 0.35)
      barrel(l, 0x30e7ad, 1.52, 0, 0, 0.611, 0.169)
      l.ball(h, 1.929, 0, 0, 0.563, 0.413, 0.413)
      rotor(1.199, 0.865, 24, 0xf4eedf, 6, 0.67)
      rotor(1.992, 0.95, 24, 0x1d8979, 6, -1.11)
      rotor(2.709, 0.699, 16, 0xf7f1e1, 4, 0.52)
      for (const s of sides) {
        m.box(0xddeee8, 0.463, 0.199, 0.643 * s, 1.224, 0.514, 0.272)
        l.box(0x10806a, 0.442, 0.207, 0.791 * s, 0.47, 0.127, 0.086)
        l.box(0x119f81, 0.442, 0.207, 0.795 * s, 0.136, 0.455, 0.074)
      }
      port(2.774)
    } else {
      barrel(m, black, 0.767, 0, 0, 0.423, 1.392)
      for (let i = 0; i < 4; i++) barrel(l, i % 2 ? e : brass, 0.47 + 0.254 * i, 0, 0, 0.456, 0.097)
      m.tube(0x396097, 1.374, 0, 0, 1.819, 0, 0, 0.468, 0.82, 16)
      barrel(m, brass, 1.832, 0, 0, 0.855, 0.115, 16)
      barrel(m, 0x101d3a, 1.922, 0, 0, 0.741, 0.085, 16)
      l.ball(0x4e9eee, 1.99, 0, 0, 0.287, 0.563, 0.563)
      rotor(2.128, 1.096, 32, brass, 8, 0.4)
      rotor(2.366, 0.746, 24, 0xb97c42, 6, -0.58)
      for (let j = 0; j < 4; j++) {
        const q = (TAU * j) / 4,
          sy = Math.cos(q),
          sz = Math.sin(q)
        m.tube(brass, 1.208, sy * 0.466, sz * 0.466, 2.91, sy * 0.632, sz * 0.632, 0.187, 0.02, 6)
        l.tube(h, 2.028, sy * 0.546, sz * 0.546, 3.092, sy * 0.666, sz * 0.666, 0.076, 0.019, 5)
      }
      port(2.729)
    }
  }
  put(yaw, a, b, paint)
  put(slide, m, l, paint)
  const tip = k === 3 ? ports[1] : ports[0]
  return { yaw, pivot, slide, tip, ports, spinners, wings }
}
export function flexMain(arm, t, open = 0, kick = 0) {
  arm.slide.position.x = -kick
  for (const s of arm.spinners) s.root.rotation.x = s.rev * (t * 0.613 + open * 2.81)
  for (const { hinge, angle } of arm.wings)
    hinge.rotation.set(angle[0] * open, angle[1] * open, angle[2] * open)
}

export function locomotive(root, k, rank = 0) {
  const frame = headArt(root, k)
  if (rank) rankArt(frame, k, rank)
  return makeMain(group(root, 0, 3.33, 0), k)
}
export function carriage(root, c, gun) {
  const obj = trainModel(root, { id: c.body, lv: 1, mounts: c.allowed ? [{ gun, op: 1 }] : [] }, 0)
  if (c.color) {
    const b = new Armor(),
      l = new Armor()
    for (const s of sides) {
      b.box(c.color, 0, 2.823, s * 1.106, 4.194, 0.143, 0.281)
      l.box(c.color, 0, 1.231, s * 1.369, 3.852, 0.079, 0.094)
      for (const j of [-1, 1]) b.box(c.color, 1.848 * j, 1.984, s * 1.272, 0.249, 1.433, 0.189)
      if (c.id === 'maglev')
        for (let j = -1; j < 2; j++) b.box(c.color, j * 1.068, 1.961, s * 1.269, 0.733, 0.922, 0.22, 0.21)
      if (c.id === 'sprayer')
        for (let j of [-1, 1]) {
          b.cyl(c.color, -1.312 * j, 2.188, s * 1.291, 0.294, 0.301, 1.274)
          b.cyl(black, -1.312 * j, 2.008, s * 1.291, 0.312, 0.316, 0.192)
        }
    }
    put(obj.root, b, l, paint)
  }
  if (!c.allowed && ['cargo', 'forge', 'volt', 'frost'].includes(c.id)) {
    const b = new Armor(),
      l = new Armor()
    if (c.id === 'cargo') {
      for (let x of [-1.214, 0.197, 1.301]) {
        b.box(0x70423b, x, 3.121, 0, 1.095, 0.681, 1.384)
        for (let z of sides) b.box(brass, x, 3.133, z * 0.446, 1.131, 0.71, 0.126)
      }
    } else if (c.id === 'forge') {
      for (let s of sides) {
        b.cyl(black, -1.231, 3.297, s * 0.723, 0.22, 0.263, 0.942)
        l.cyl(0xff743c, -1.231, 3.479, s * 0.723, 0.274, 0.282, 0.133)
      }
    } else
      for (let x of [-1.28, 0, 1.28]) {
        b.cyl(black, x, 3.096, 0, 0.406, 0.517, 1.07)
        for (let j = 0; j < 3; j++)
          l.cyl(c.id === 'volt' ? 0x9670fb : 0x71cfe7, x, 2.882 + j * 0.214, 0, 0.441, 0.47, 0.085)
      }
    put(obj.root, b, l, paint)
  }

  return obj.towers.get(c.body + '-0')
}
