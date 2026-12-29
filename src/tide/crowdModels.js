import { BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute, Vector3 } from 'three'
import { swarms } from './catalog.js'

// All machines face +X. Gaits use paired hinges, so moving limbs and body
// armour can share the same geometry and draw call even at close range.
const sides = [-1, 1]
const black = 0x181927,
  iron = 0x393951,
  steel = 0x737b90,
  bone = 0xffdfad,
  red = 0xbc3033
const lamp = -1,
  white = -2

// Vertical extent, gait in radians/s, swing amplitude in radians.
export const rigs = {
  infected: [1.53, 12, 0.52],
  runner: [1.03, 19, 0.72],
  climber: [1.08, 16, 0.38],
  bomber: [1.44, 13, 0.46],
  spitter: [1.22, 11, 0.41],
  burrow: [1.47, 8, 0.29],
  wingbeast: [1.42, 13, 0.71],
  ironhide: [1.32, 10, 0.36],
  leech: [1.12, 15, 0.56],
  caller: [1.88, 8, 0.39],
}

class Forge {
  points = []
  normals = []
  tints = []
  pivots = []
  indices = []
  pivot = [0, 0, 0, 0]
  constructor(kind, near) {
    this.near = near
    this.glow = swarms[kind].color
  }
  // 1 = sagittal swing, 2 = wing, 3 = horizontal sweep. Sign selects phase.
  joint([x, y, z] = [0, 0, 0], axis = 0) {
    this.pivot = [x, y, z, axis]
  }
  face(ink, a, b, c, d) {
    const rgb = ink === lamp ? this.glow : ink === white ? 0xfff6cd : ink
    const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize()
    const i = this.points.length / 3
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      this.points.push(p.x, p.y, p.z)
      this.normals.push(normal.x, normal.y, normal.z)
      this.tints.push(rgb >> 16, (rgb >> 8) & 255, rgb & 255, ink < 0 ? 255 : 0)
      this.pivots.push(...this.pivot)
    }
    this.indices.push(i, i + 1, i + 2)
    if (d) this.indices.push(i, i + 2, i + 3)
  }
  // Sweep a faceted plate or tusk from the first socket to the second.
  // Scale the two cross section axes independently for flat blades.
  part(ink, a, b, r, end = r, width = 1, facets = 4) {
    const start = new Vector3(...a),
      tip = new Vector3(...b)
    const axis = new Vector3().subVectors(tip, start).normalize()
    const across = Math.abs(axis.z) < 0.95 ? new Vector3(0, 0, 1) : new Vector3(1, 0, 0)
    const up = new Vector3().crossVectors(across, axis).normalize()
    across.crossVectors(axis, up).multiplyScalar(width)
    const n = this.near ? facets : Math.min(4, facets)
    const bevel = this.near && ink >= 0 && end > 0.09 && (facets >= 6 || width > 1.6)
    const base = [],
      rim = [],
      top = []
    for (let j = 0; j < n; j++) {
      const angle = (j + 0.5) * ((2 * Math.PI) / n)
      const dir = up.clone().multiplyScalar(Math.cos(angle)).addScaledVector(across, Math.sin(angle))
      base.push(start.clone().addScaledVector(dir, r))
      if (bevel) rim.push(tip.clone().lerp(start, 0.14).addScaledVector(dir, end))
      if (end) top.push(tip.clone().addScaledVector(dir, bevel ? end * 0.83 : end))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      if (bevel) {
        this.face(ink, base[i], base[j], rim[j], rim[i])
        this.face(ink, rim[i], rim[j], top[j], top[i])
      } else this.face(ink, base[i], base[j], top[j] || tip, top[i])
    }
    for (let i = 1; i < n - 1; i++) {
      this.face(ink, base[0], base[i + 1], base[i])
      if (end) this.face(ink, top[0], top[i], top[i + 1])
    }
  }
  // A pair of offset pyramids makes a creased shell with a long, raked back.
  shell(ink, x, y, z, length, height, width, rake = 0) {
    const nose = new Vector3(x + length, y, z)
    const tail = new Vector3(x - length, y, z)
    const ring = [],
      n = this.near ? 7 : 5
    for (let i = 0; i < n; i++) {
      const a = (i * Math.PI * 2) / n
      ring.push(new Vector3(x + rake, y + height * Math.cos(a), z + width * Math.sin(a)))
    }
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      this.face(ink, ring[i], ring[j], nose)
      this.face(ink, ring[j], ring[i], tail)
    }
  }
  geometry() {
    const g = new BufferGeometry()
    g.setIndex(this.indices)
    g.setAttribute('position', new Float32BufferAttribute(this.points, 3))
    g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
    g.setAttribute('paint', new Uint8BufferAttribute(this.tints, 4, true))
    g.setAttribute('hinge', new Float32BufferAttribute(this.pivots, 4))
    return g
  }
}

// The visor wraps around the mask so the running lights read side-on too.
function mask(m, x, y, size, ink = bone) {
  const socket = (d, h) => [x + d * size, y + h * size, 0]
  m.part(black, socket(-0.19, 0), socket(0.23, -0.06), 0.29 * size, 0.2 * size, 1.28)
  m.part(lamp, socket(0.13, 0.03), socket(0.26, 0.01), 0.087 * size, 0.061 * size, 3.64)
  m.part(ink, socket(-0.19, 0.09), socket(0.22, 0.08), 0.21 * size, 0.094 * size, 1.82)
  if (m.near) {
    m.part(
      ink === bone ? red : bone,
      socket(-0.196, 0.226),
      socket(0.127, 0.166),
      0.033 * size,
      0.017 * size,
      2.38,
    )
    m.part(iron, socket(0.13, -0.11), socket(0.24, -0.15), 0.12 * size, 0.076 * size, 1.55)
    m.part(white, socket(0.25, 0.01), socket(0.268, 0.01), 0.032 * size, 0.029 * size, 3)
  }
}

function walkers(m, ink, height, reach) {
  for (const s of sides) {
    const hip = [-0.09, height, s * 0.14],
      knee = [0.08, height * 0.56, s * 0.18]
    const heel = [-0.12, 0.09, s * 0.19]
    m.joint(hip, s)
    m.part(iron, hip, knee, 0.166, 0.114)
    m.part(ink, knee, heel, 0.143, 0.084)
    if (m.near) {
      m.part(black, heel, [0.1, 0.065, s * 0.19], 0.113, 0.069, 1.7)
      m.shell(steel, ...knee, 0.116, 0.097, 0.12)
    }
    const shoulder = [0, height + 0.36, s * 0.32]
    const elbow = [-0.09, height + 0.1, s * 0.44]
    m.joint(shoulder, -s)
    m.part(iron, shoulder, elbow, 0.15, 0.12)
    m.shell(s > 0 ? ink : steel, ...shoulder, 0.28, 0.19, 0.21, 0.067)
    m.part(s > 0 ? ink : black, elbow, [reach, height - 0.15, s * 0.4], 0.197, 0.098)
    m.part(bone, [reach - 0.06, height - 0.1, s * 0.42], [reach + 0.19, height - 0.3, s * 0.34], 0.086, 0)
    if (m.near)
      m.part(lamp, [-0.103, height + 0.05, s * 0.51], [reach, height - 0.17, s * 0.46], 0.042, 0.021)
  }
  m.joint()
}

function infected(m) {
  walkers(m, red, 0.68, 0.24)
  m.part(black, [-0.09, 0.61, 0], [0.06, 1.13, 0], 0.22, 0.36, 1.15, 6)
  m.shell(red, -0.08, 1.07, 0, 0.31, 0.24, 0.34, -0.108)
  m.part(lamp, [-0.26, 0.83, 0], [-0.23, 1.23, 0], 0.11, 0.067)
  m.part(iron, [-0.09, 1.11, 0.17], [-0.38, 1.47, 0.28], 0.152, 0)
  if (m.near) {
    m.part(bone, [0.257, 0.96, 0], [0.298, 1.107, 0], 0.091, 0.079, 2.6)
    m.part(lamp, [0.295, 0.997, 0], [0.334, 1.078, 0], 0.043, 0.028, 2)
    m.part(bone, [-0.24, 1.29, 0.22], [-0.39, 1.49, 0.28], 0.072, 0)
    for (const y of [0.84, 0.96]) m.part(steel, [0.125, y, 0], [0.18, y + 0.074, 0], 0.098, 0.076, 3)
  }
  mask(m, 0.236, 1.258, 0.96)
}

function paws(m, ink, weight = 1) {
  for (const s of sides)
    for (const j of sides) {
      const hip = [j * 0.359, 0.6, s * 0.255 * weight]
      const knee = [j * 0.222, 0.31, s * 0.344 * weight]
      const tip = [j * 0.461, 0.052, s * 0.358 * weight]
      m.joint(hip, s * j)
      m.part(ink, hip, knee, 0.215 * weight, 0.12 * weight)
      m.part(black, knee, tip, 0.139 * weight, 0.087 * weight)
      if (m.near) {
        m.shell(steel, ...hip, 0.193 * weight, 0.205, 0.171 * weight)
        m.part(bone, tip, [tip[0] + 0.155, 0.01, tip[2]], 0.083 * weight, 0)
      }
    }
  m.joint()
}

function runner(m) {
  paws(m, red)
  m.shell(iron, -0.11, 0.574, 0, 0.826, 0.29, 0.386, 0.16)
  m.part(black, [-0.56, 0.53, 0], [-1.05, 0.92, 0], 0.125, 0)
  for (const s of sides) {
    m.part(0xf36a23, [0.286, 0.71, s * 0.21], [-0.457, 0.992, s * 0.343], 0.211, 0)
    m.part(lamp, [0.24, 0.723, s * 0.322], [-0.33, 0.941, s * 0.36], 0.079, 0)
    if (m.near) m.part(red, [0.64, 0.77, s * 0.13], [0.38, 1, s * 0.2], 0.091, 0)
  }
  mask(m, 0.613, 0.651, 0.843)
  m.part(iron, [0.67, 0.57, 0], [0.988, 0.481, 0], 0.141, 0.08, 1.9)
}

function stilts(m, ink, span, height) {
  for (const s of sides)
    for (let i = -1; i <= 1; i++) {
      const root = [0.25 * i, 0.413, 0.13 * s]
      const bend = [0.46 * i, height, s * span * (i === 0 ? 0.92 : 0.713)]
      const foot = [0.553 * i, 0.016, s * span * (i === 0 ? 1.13 : 0.808)]
      m.joint(root, s * (i ? 1 : -1))
      m.part(iron, root, bend, 0.097, 0.075, 1, 3)
      m.part(ink, bend, foot, 0.128, 0, 1, 3)
      if (m.near) m.shell(steel, ...bend, 0.092, 0.086, 0.106)
    }
  m.joint()
}

function climber(m) {
  stilts(m, 0x9a284d, 0.681, 0.739)
  m.shell(black, -0.134, 0.55, 0, 0.605, 0.41, 0.404, -0.14)
  m.shell(0xb82f5c, -0.27, 0.73, 0, 0.43, 0.3, 0.358)
  m.shell(lamp, -0.251, 0.922, 0, 0.256, 0.141, 0.143)
  mask(m, 0.339, 0.497, 0.804, steel)
  for (const s of sides) {
    const p = [0.743, 0.646, s * 0.298]
    m.part(iron, [0.312, 0.363, s * 0.207], p, 0.091, 0.12)
    m.part(bone, p, [0.804, 0.319, s * 0.109], 0.103, 0)
  }
}

function bomber(m) {
  stilts(m, black, 0.593, 0.483)
  m.part(red, [-0.091, 0.32, 0], [-0.091, 0.865, 0], 0.393, 0.611, 1, 8)
  m.part(lamp, [-0.091, 0.841, 0], [-0.091, 1.227, 0], 0.628, 0.299, 1, 8)
  m.part(iron, [-0.091, 1.17, 0], [-0.091, 1.32, 0], 0.417, 0.333, 1, 8)
  m.part(white, [-0.091, 1.29, 0], [-0.091, 1.392, 0], 0.23, 0.158, 1, 6)
  for (const s of sides) {
    m.part(black, [-0.091, 0.734, s * 0.551], [-0.091, 1.318, s * 0.24], 0.17, 0.129)
    if (m.near) {
      m.part(0xffac25, [-0.09, 0.839, s * 0.528], [-0.09, 1.003, s * 0.444], 0.19, 0.17)
      m.part(black, [-0.424, 0.613, s * 0.289], [-0.65, 1.113, s * 0.266], 0.15, 0.11, 1, 6)
    }
  }
  if (m.near) {
    for (const s of sides) {
      m.part(iron, [-0.09, 0.623, s * 0.572], [-0.09, 0.636, s * 0.623], 0.192, 0.174, 1, 6)
      m.part(bone, [-0.09, 0.628, s * 0.612], [-0.09, 0.632, s * 0.646], 0.098, 0.088, 1, 6)
    }
  }
  mask(m, 0.425, 0.608, 0.85, red)
}

function spitter(m) {
  paws(m, 0x446050, 0.94)
  m.shell(black, -0.12, 0.6, 0, 0.786, 0.369, 0.414)
  m.part(0x54733d, [0.17, 0.585, 0], [0.552, 0.985, 0], 0.288, 0.199, 1, 6)
  m.part(iron, [0.455, 0.923, 0], [0.832, 1.013, 0], 0.24, 0.298, 1, 6)
  m.part(lamp, [0.792, 1.005, 0], [0.868, 1.022, 0], 0.22, 0.198, 1, 6)
  if (m.near) {
    m.part(black, [0.864, 1.021, 0], [0.882, 1.025, 0], 0.154, 0.136, 1, 6)
    m.part(white, [0.871, 1.022, 0], [0.898, 1.027, 0], 0.084, 0.072, 1, 6)
  }
  for (const s of sides) {
    m.shell(0x7ba234, -0.302, 0.828, s * 0.192, 0.472, 0.376, 0.28, 0.067)
    m.shell(lamp, -0.284, 0.956, s * 0.25, 0.321, 0.277, 0.198, 0.047)
    if (m.near) {
      m.shell(white, 0.634, 0.978, s * 0.231, 0.065, 0.042, 0.049)
      m.part(bone, [0.236, 0.796, s * 0.122], [0.022, 1.25, s * 0.283], 0.096, 0)
    }
  }
}

function burrow(m) {
  for (let i = 0; i < 3; i++) {
    const x = -0.25 + i * (i - 1) * 0.101,
      y = i * 0.317
    m.part(black, [x, y, 0], [x, y + 0.39, 0], 0.37, 0.311, 1, 6)
    m.part(i ? 0xb26029 : steel, [x, y + 0.037, 0], [x, y + 0.261, 0], 0.53, 0.363, 1, 6)
    if (m.near) m.part(lamp, [x, y, 0], [x, y + 0.056, 0], 0.429, 0.44, 1, 6)
  }
  m.joint([-0.14, 0.753, 0], 1)
  m.shell(0xe48222, 0.161, 1.055, 0, 0.64, 0.366, 0.461)
  m.part(black, [0.272, 1.016, 0], [0.53, 1.043, 0], 0.334, 0.281, 1, 6)
  m.part(lamp, [0.51, 1.043, 0], [0.706, 1.041, 0], 0.213, 0)
  for (const s of sides) {
    if (m.near) {
      m.part(black, [0.082, 1.242, s * 0.184], [0.261, 1.216, s * 0.24], 0.128, 0.084)
      m.shell(lamp, 0.208, 1.234, s * 0.293, 0.093, 0.037, 0.042)
    }
    m.part(steel, [0.26, 1.09, s * 0.223], [0.627, 1.179, s * 0.39], 0.171, 0.12)
    m.part(bone, [0.627, 1.179, s * 0.39], [0.84, 0.951, s * 0.156], 0.125, 0)
  }
}

function wingbeast(m) {
  m.shell(0x423570, -0.043, 0.759, 0, 0.846, 0.274, 0.328, 0.097)
  mask(m, 0.455, 0.786, 0.786)
  for (const s of sides) {
    m.part(iron, [-0.336, 0.671, s * 0.119], [-1.021, 0.81, s * 0.352], 0.116, 0)
    const pivot = [0.195, 0.776, s * 0.188]
    const bend = [0.382, 1.052, s * 0.737]
    m.joint(pivot, -2 * s)
    m.part(0x8061ac, pivot, bend, 0.165, 0.106)
    m.part(bone, bend, [0.443, 1.267, s * 0.896], 0.099, 0)
    for (let i = 0; i < 3; i++) {
      const a = [0.299 - 0.183 * i, 0.99 - 0.105 * i, s * (0.694 - 0.109 * i)]
      const b = [-0.281 - 0.282 * i, 1.185 - 0.193 * i, s * (1.516 - 0.279 * i)]
      m.part(i === 1 ? 0x9660d3 : 0x61489d, a, b, 0.105, 0, 4.47)
      if (!i || m.near) m.part(lamp, [a[0], a[1] + 0.073, a[2]], b, 0.061, 0, 1.316)
    }
  }
}

function ironhide(m) {
  paws(m, iron, 1.276)
  m.part(black, [-0.686, 0.677, 0], [0.558, 0.694, 0], 0.427, 0.508, 1.194, 6)
  for (let i = 0; i < 3; i++) {
    const x = i * 0.345 - 0.787
    m.part(i === 2 ? 0x446586 : 0x607a94, [x, 0.776, 0], [x + 0.386, 0.727, 0], 0.574, 0.463, 1.177, 6)
    if (m.near) m.part(bone, [x, 0.776, 0], [x + 0.05, 0.771, 0], 0.583, 0.574, 1.183, 6)
  }
  mask(m, 0.664, 0.638, 1.358, steel)
  for (const s of sides) {
    if (m.near) {
      m.part(iron, [-0.755, 0.828, s * 0.268], [-0.825, 0.86, s * 0.268], 0.192, 0.176, 1, 6)
      m.part(black, [-0.823, 0.86, s * 0.268], [-0.844, 0.872, s * 0.268], 0.139, 0.125, 1, 6)
      m.part(lamp, [-0.839, 0.872, s * 0.268], [-0.869, 0.884, s * 0.268], 0.092, 0.078)
    }
    m.part(iron, [0.378, 0.788, s * 0.36], [0.736, 0.53, s * 0.479], 0.287, 0.202)
    m.part(bone, [0.697, 0.508, s * 0.46], [1.013, 0.939, s * 0.428], 0.157, 0)
    m.part(lamp, [0.154, 1.003, s * 0.221], [-0.278, 1.201, s * 0.281], 0.093, 0.058)
  }
}

function leech(m) {
  m.shell(0x136563, 0.053, 0.538, 0, 0.606, 0.346, 0.371)
  mask(m, 0.413, 0.499, 0.883, 0x50a6a2)
  for (const s of sides) {
    m.joint([0.159, 0.557, s * 0.213], 3 * s)
    m.part(iron, [0.146, 0.554, s * 0.153], [0.417, 0.326, s * 0.493], 0.145, 0.096)
    m.part(bone, [0.399, 0.347, s * 0.483], [0.786, 0.208, s * 0.292], 0.127, 0)
  }
  if (m.near)
    for (const s of sides) {
      const hip = [-0.049, 0.432, s * 0.149],
        knee = [-0.282, 0.306, s * 0.415]
      m.joint(hip, s)
      m.part(iron, hip, knee, 0.104, 0.076)
      m.part(0x278478, knee, [-0.033, 0.024, s * 0.408], 0.121, 0)
    }
  m.joint([-0.169, 0.57, 0], 3)
  m.part(iron, [-0.167, 0.568, 0], [-0.73, 0.823, 0], 0.194, 0.126)
  m.part(0x278478, [-0.718, 0.821, 0], [-0.522, 1.186, 0], 0.147, 0.101)
  m.shell(lamp, -0.492, 1.151, 0, 0.198, 0.167, 0.144)
  m.part(bone, [-0.431, 1.167, 0], [-0.211, 0.921, 0], 0.088, 0)
}

function caller(m) {
  walkers(m, 0x6c3272, 0.731, 0.129)
  m.part(0x682659, [-0.143, 0.489, 0], [0, 1.169, 0], 0.428, 0.249, 1, 6)
  if (m.near) {
    m.part(iron, [-0.121, 0.477, 0], [-0.113, 0.577, 0], 0.459, 0.435, 1, 6)
    m.part(bone, [-0.121, 0.521, 0], [-0.114, 0.562, 0], 0.459, 0.447, 1, 6)
    m.part(steel, [-0.506, 0.569, 0], [-0.218, 1.284, 0], 0.118, 0.164, 1.41)
    m.part(lamp, [-0.55, 0.579, 0], [-0.294, 1.304, 0], 0.054, 0.063)
  }
  mask(m, 0.076, 1.284, 1.037)
  for (const s of sides) {
    const stem = [-0.14, 1.338, s * 0.503]
    m.part(iron, [-0.169, 0.861, s * 0.186], stem, 0.195, 0.137)
    m.part(0xa83b86, stem, [-0.169, 1.87, s * 0.317], 0.182, 0)
    m.part(lamp, [-0.031, 1.247, s * 0.477], [-0.082, 1.741, s * 0.347], 0.072, 0)
    if (m.near) m.part(bone, [-0.192, 1.242, s * 0.504], [-0.264, 1.561, s * 0.747], 0.089, 0)
  }
  m.shell(lamp, -0.19, 1.683, 0, 0.169, 0.262, 0.167)
  if (m.near) m.shell(white, -0.093, 1.689, 0, 0.101, 0.132, 0.066)
}

const forms = { infected, runner, climber, bomber, spitter, burrow, wingbeast, ironhide, leech, caller }

// The canyon machines keep their species' gait and footprint. Insulated
// metal ailerons and the exposed power rail are opaque parts of each rig.
function interceptor(m) {
  m.part(iron, [-0.84, 0.75, 0], [0.38, 0.76, 0], 0.18, 0.33, 1.19, 6)
  m.part(lamp, [-0.88, 0.76, 0], [0.18, 1.02, 0], 0.09, 0.13)
  mask(m, 0.49, 0.78, 0.91, 0xf6ab2a)
  for (const s of sides) {
    const pivot = [0.19, 0.78, s * 0.18]
    m.joint(pivot, -2 * s)
    const tip = [-0.3, 1.17, s * 1.47]
    m.part(0xb9cbe1, pivot, tip, 0.21, 0.08, 3.45)
    m.part(0xffa521, tip, [-0.62, 1.54, s * 1.47], 0.13, 0)
    m.part(black, [-0.28, 0.87, s * 0.63], [-0.9, 1.12, s * 0.69], 0.21, 0.18, 1, 6)
    m.part(lamp, [-0.75, 1.08, s * 0.69], [-1.02, 1.16, s * 0.69], 0.179, 0.08)
    m.part(lamp, [0.24, 0.92, s * 0.33], tip, 0.077, 0.044)
    if (m.near) {
      m.part(steel, [-0.14, 0.85, s * 0.63], [-0.63, 1.04, s * 0.68], 0.25, 0.21, 1, 7)
      m.part(0xffa521, [-0.69, 1.06, s * 0.68], [-0.76, 1.08, s * 0.69], 0.207, 0.201, 1, 7)
    }
  }
}
function capacitor(m) {
  paws(m, steel, 1.276)
  m.part(black, [-0.82, 0.71, 0], [0.59, 0.74, 0], 0.52, 0.6, 1.25, 6)
  m.part(0xe38e1e, [-0.41, 0.92, 0], [0.46, 0.91, 0], 0.5, 0.38, 1.66)
  mask(m, 0.66, 0.64, 1.36, 0xd0ddee)
  m.part(lamp, [-0.69, 1.15, 0], [0.42, 1.23, 0], 0.13, 0.086, 1.27)
  for (const s of sides) {
    const socket = [-0.16, 1.01, s * 0.41]
    m.part(iron, socket, [-0.72, 1.49, s * 0.49], 0.29, 0.18, 1, 6)
    m.part(lamp, [-0.52, 1.32, s * 0.47], [-0.82, 1.56, s * 0.51], 0.21, 0.137, 1, 6)
    m.part(0xbad0e8, [0.17, 0.9, s * 0.58], [0.86, 0.46, s * 0.58], 0.33, 0.19)
    if (m.near) {
      m.part(0xffbc30, socket, [-0.39, 1.21, s * 0.45], 0.31, 0.3, 1, 6)
      m.part(iron, [0.59, 0.52, s * 0.58], [1.04, 0.66, s * 0.53], 0.21, 0.086)
    }
  }
}

export function crowdModel(kind, near, mechanical = false) {
  const m = new Forge(kind, near)
  if (mechanical) {
    m.glow = 0x46fcff
    if (kind === 'wingbeast') interceptor(m)
    else capacitor(m)
  } else forms[kind](m)
  return m.geometry()
}
