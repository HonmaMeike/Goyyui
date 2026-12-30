import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { piece } from './clay.mjs'

// Guides use the turnaround's registration grid. A point is front X, front
// Y, depth relative to the profile centre, half breadth and half thickness.
const pixel = (x, y, z) => new T.Vector3((x - 380) / 300, (240 - y) / 300, z / 300)
const TAU = Math.PI * 2
const front = [0, 0, 1],
  back = [0, 0, -1]
const violet = 0x5a447a,
  grape = 0x4e386d,
  shadow = 0x3c2b55,
  silk = 0x674f88,
  lilac = 0x725994
const clamp = (x, l = 0, h = 1) => Math.min(h, Math.max(l, x))
const smooth = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))

// Closed, shared rings keep the normals smooth on both sides of a turning
// lock. End caps are normally buried at the root or reduced to a pin tip.
function loft(parent, rings, count, hex, kind, vertex) {
  const xyz = [],
    rgb = [],
    ix = []
  for (let i = 0; i <= rings; i++) {
    for (let j = 0; j < count; j++) {
      const [v, c] = vertex(i, (j * TAU) / count)
      xyz.push(v.x, v.y, v.z)
      if (c) rgb.push(...c)
      const a = i * count + j,
        b = i * count + ((j + 1) % count)
      if (i < rings) ix.push(a, b, a + count, a + count, b, b + count)
    }
  }
  const end = rings * count
  for (let j = 1; j < count - 1; j++) ix.push(0, j + 1, j, end, end + j, end + j + 1)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  if (rgb.length) geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  geo.setIndex(ix)
  geo.computeVertexNormals()
  return piece(parent, geo, hex, kind)
}

function cubic(nodes, t) {
  const u = clamp(t) * (nodes.length - 1)
  const i = Math.min(nodes.length - 2, Math.floor(u)),
    f = u - i
  const prev = nodes[Math.max(0, i - 1)],
    a = nodes[i],
    b = nodes[i + 1],
    next = nodes[Math.min(i + 2, nodes.length - 1)]
  return a.map(
    (v, k) =>
      v +
      (b[k] - v) * f * f * (3 - 2 * f) +
      0.5 * f * (1 - f) * ((b[k] - prev[k]) * (1 - f) - (next[k] - v) * f),
  )
}

// The roots compress against the inside of the tilted cap. Blend the
// pressure out below its rolled edge to leave the flyaways free.
const band = new T.Matrix4().makeRotationFromEuler(new T.Euler(-0.622, -0.025, 0.122, 'ZXY'))
band.setPosition(-7, 34, -44)
const inverseBand = band.clone().invert()
function underHat(vertex) {
  const p = vertex.clone().multiplyScalar(300).applyMatrix4(inverseBand)
  if (p.y < -29) return
  const r = Math.hypot(p.x, 0.974 * p.z)
  if (r < 117) return
  const limit = 117 + 14 * Math.tanh((r - 117) / 14)
  const factor = 1 + (limit / r - 1) * smooth((p.y + 29) / 26)
  p.x *= factor
  p.z *= factor
  vertex.copy(p.applyMatrix4(band)).multiplyScalar(1 / 300)
}

export function lock(
  group,
  color,
  guide,
  { normal = front, steps = 3.5, sides = 12, mirror = 1, offset = null } = {},
) {
  if (color === shadow) {
    // Confined to the deep recesses; only the silhouette matters here.
    steps = 2.5
    sides = 9
  }
  if (!offset) {
    const [x, y, z, w, h] = guide[0]
    guide = [[380 + (x - 380) * 0.71, y - 28, z * 0.63, w * 0.47, h * 0.52], ...guide]
  }
  const n = Math.round((guide.length - 1) * steps)
  const path = Array.from({ length: n + 1 }, (_, i) => {
    const [x, y, z, w, h] = cubic(guide, i / n)
    const pos = pixel(380 + (x - 380) * mirror, y, z)
    if (offset) pos.sub(offset)
    return { pos, w: Math.max(0.06, w) / 300, h: Math.max(0.06, h) / 300 }
  })
  const face = new T.Vector3(normal[0] * mirror, normal[1], normal[2]).normalize()
  let across
  for (let i = 0; i <= n; i++) {
    const a = path[Math.max(0, i - 1)].pos,
      b = path[Math.min(i + 1, n)].pos
    const tangent = b.clone().sub(a).normalize()
    let side = face.clone().cross(tangent)
    if (across) {
      const transported = across.clone().addScaledVector(tangent, -tangent.dot(across)).normalize()
      if (side.dot(transported) < 0) side.negate()
      side = transported.lerp(side.normalize(), 0.42).normalize()
    } else side.normalize()
    const out = tangent.clone().cross(side).normalize()
    const p = path[i]
    // Compress the inside of tight bends rather than letting the offset
    // surface turn through itself at an upturned point.
    if (i && i < n) {
      const u = p.pos.clone().sub(a),
        v = b.clone().sub(p.pos)
      const span = (u.length() + v.length()) * 0.5
      const turn = u.normalize().sub(v.normalize())
      const k = Math.hypot(p.w * turn.dot(side), p.h * turn.dot(out)) / span
      p.limit = Math.min(1, 0.82 / k)
    }
    p.side = side
    p.out = out
    across = side
  }
  for (let i = 0; i <= n; i++) {
    let radius = 1
    for (let j = Math.max(0, i - 4); j <= Math.min(n, i + 4); j++)
      radius = Math.min(radius, (path[j].limit ?? 1) + 0.18 * Math.abs(i - j))
    path[i].w *= radius
    path[i].h *= radius
  }
  // Put extra samples on the light-facing ridge. Two strokes, one fine
  // and one broad, travel together and break up before the taper. Painting
  // directly into the surface also keeps the detail on silhouettes.
  const stroke = color !== shadow && sides >= 10 && guide.some((p) => p[3] > 9)
  const density = stroke ? sides + (sides === 10 ? 2 : 3) : sides
  const variation = Math.sin(guide[1][0] * 0.183 + guide[1][1] * 0.365 + mirror)
  return loft(group, n, density, color, 'hair', (i, angle) => {
    const p = path[i],
      t = i / n
    let glint = 0
    if (stroke) {
      const column = Math.round((angle / TAU) * density)
      const phase = 0.071 * variation + 0.52
      const width = 0.119 + 0.051 * Math.cos((t - phase) * TAU)
      const fan = [-0.45, -0.269, -width, 0, width]
      const offset = column < 5 ? fan[column] : width + ((TAU - 0.45 - width) * (column - 4)) / (density - 4)
      angle = Math.PI / 2 + offset + 0.114 * variation + 0.22 * Math.sin(t * 4.1 - 1.76)
      const middle = Math.exp(-(((t - phase) / 0.112) ** 2))
      const high = Math.exp(-(((t - phase + 0.113) / 0.077) ** 2))
      const low = Math.exp(-(((t - phase - 0.196) / 0.088) ** 2))
      if (column === 3) glint = 1.78 * middle + 0.63 * low + 0.24 * Math.sin(t * Math.PI)
      if (column === 1) glint = 1.12 * high + 0.4 * middle + 0.17 * Math.sin(t * Math.PI)
      if (column === 2) glint = -0.21 * Math.sin(t * Math.PI)
    }
    const seam = 4 * angle - 0.97 * Math.sin(4.15 * t)
    const groove = Math.cos(seam) + 0.49 * Math.cos(7 * angle + 0.7 * t)
    const f = 1 + 0.034 * groove + 0.015 * glint
    const v = p.pos
      .clone()
      .addScaledVector(p.side, p.w * f * Math.cos(angle))
      .addScaledVector(p.out, p.h * f * Math.sin(angle))
    if (!offset) underHat(v)
    const edge = 1 - Math.abs(Math.cos(angle))
    const light =
      (0.66 + 0.34 * smooth(t / 0.26)) * (0.87 + 0.193 * Math.sin(t * Math.PI) + 0.28 * groove + 0.091 * edge)
    return [v, [light + glint * 1.06, light + glint * 1.13, light * 0.94 + 0.06 + glint * 0.83]]
  })
}

function crown(head) {
  const tuft = (c, guide, options) => lock(head, c, guide, options)
  // Part on her left. Separate tapering sections open over the brow.
  tuft(shadow, [
    [380, 126, 24, 39, 34],
    [361, 146, 51, 38, 24],
    [343, 182, 55, 36, 20],
    [321, 211, 55, 16, 13],
    [309, 230, 57, 0.2, 0.2],
  ])
  tuft(
    grape,
    [
      [377, 115, 46, 19, 20],
      [392, 135, 68, 20, 14],
      [395, 174, 78, 10, 10],
      [389, 209, 87, 6, 5],
      [378, 228, 90, 3, 3],
      [367, 237, 87, 0.19, 0.18],
    ],
    { sides: 16 },
  )
  tuft(
    silk,
    [
      [364, 113, 51, 19, 16],
      [374, 145, 74, 22, 17],
      [375, 175, 83, 18, 14],
      [365, 204, 85, 14, 11],
      [348, 222, 85, 7, 7],
      [334, 228, 80, 0.16, 0.13],
    ],
    { sides: 18 },
  )
  tuft(violet, [
    [387, 120, 49, 11, 14],
    [381, 149, 81, 12, 14],
    [382, 180, 89, 10, 11],
    [374, 204, 88, 8, 9],
    [361, 221, 87, 4, 4],
    [353, 226, 84, 0.12, 0.12],
  ])
  tuft(violet, [
    [350, 122, 38, 32, 27],
    [335, 147, 56, 29, 24],
    [319, 183, 59, 23, 19],
    [306, 211, 61, 15, 14],
    [286, 234, 43, 10, 8],
    [281, 246, 37, 0.2, 0.2],
  ])
  tuft(grape, [
    [311, 135, 20, 32, 26],
    [286, 166, 20, 27, 28],
    [275, 200, 24, 24, 17],
    [268, 219, 21, 20, 17],
    [254, 249, 20, 12, 13],
    [253, 275, 25, 0.2, 0.2],
  ])
  tuft(grape, [
    [403, 128, 41, 31, 22],
    [436, 147, 41, 31, 22],
    [464, 171, 34, 25, 21],
    [481, 201, 31, 24, 16],
    [488, 230, 30, 15, 16],
    [492, 264, 31, 0.2, 0.2],
  ])
  tuft(violet, [
    [379, 117, 36, 25, 26],
    [404, 136, 55, 15, 17],
    [428, 163, 58, 13, 15],
    [445, 191, 56, 12, 14],
    [458, 219, 50, 10, 13],
    [465, 241, 42, 6, 10],
    [456, 258, 46, 0.1, 0.1],
  ])
  tuft(
    silk,
    [
      [393, 118, 42, 21, 16],
      [422, 139, 68, 16, 15],
      [452, 167, 69, 12, 13],
      [476, 196, 63, 9, 10],
      [501, 213, 55, 6, 8],
      [524, 230, 51, 5.1, 5.3],
      [533, 246, 40, 4.3, 4.9],
      [530, 259, 31, 3.8, 4.1],
      [518, 266, 21, 2.9, 3],
      [501, 261, 18, 0.08, 0.08],
    ],
    { sides: 12 },
  )
  // Two lifted hooks pass in front of the waterfall, the loose end of
  // the lower curl turns away from the temple.
  tuft(
    violet,
    [
      [365, 122, 45, 16, 16],
      [338, 152, 71, 23, 17],
      [317, 182, 70, 23, 19],
      [300, 207, 70, 18, 15],
      [274, 227, 65, 10, 10],
      [252, 229, 46, 8, 8],
      [240, 219, 33, 4, 4],
      [242, 208, 37, 0.1, 0.1],
    ],
    { sides: 16 },
  )
  tuft(
    lilac,
    [
      [367, 114, 48, 17, 18],
      [365, 143, 74, 18, 18],
      [355, 172, 91, 12, 12],
      [332, 193, 94, 9, 10],
      [303, 200, 85, 8, 10],
      [283, 193, 70, 6, 7],
      [277, 178, 54, 3.8, 4],
      [281, 165, 48, 0.12, 0.12],
    ],
    { sides: 16 },
  )
}

// The secondary strands peel away from the heavier locks. Keep their
// roots below the surface, with a smaller turn at the very end.
function flyaways(head) {
  const hair = (c, nodes, mirror = 1, normal = front) =>
    lock(head, c, nodes, { mirror, sides: 8, steps: 3, normal })
  hair(0x765999, [
    [364, 129, 71, 4, 4],
    [356, 154, 89, 3.6, 3.4],
    [344, 177, 101, 3.3, 3.3],
    [326, 190, 104, 2.7, 2.7],
    [303, 191, 95, 2.2, 2.2],
    [287, 180, 78, 0.1, 0.1],
  ])
  hair(silk, [
    [320, 163, 79, 4, 4],
    [310, 187, 87, 3, 3],
    [294, 210, 84, 2.8, 3],
    [265, 226, 72, 2.75, 2.75],
    [244, 223, 52, 1.9, 1.9],
    [233, 209, 38, 0.05, 0.06],
  ])
  hair(0x785897, [
    [406, 139, 68, 5, 4],
    [430, 162, 80, 4, 3],
    [451, 194, 73, 3.4, 2.9],
    [475, 218, 69, 2.3, 2.6],
    [502, 236, 66, 1.4, 1.6],
    [510, 251, 51, 0.08, 0.07],
  ])
  hair(silk, [
    [486, 188, 29, 4, 3],
    [502, 209, 27, 3.6, 3],
    [526, 229, 14, 2.3, 2.4],
    [543, 250, 6, 2.35, 2.35],
    [544, 265, 3, 1.75, 1.75],
    [536, 277, 2, 0.1, 0.1],
  ])
  hair(0x715691, [
    [282, 214, 52, 4, 4],
    [262, 240, 57, 3, 3],
    [251, 264, 50, 2.6, 2.6],
    [256, 288, 41, 2.3, 2.3],
    [275, 302, 39, 1.4, 1.4],
    [290, 303, 40, 0.06, 0.06],
  ])
  hair(silk, [
    [476, 231, 47, 5, 5],
    [491, 253, 56, 3.5, 3.5],
    [494, 272, 51, 2.7, 2.7],
    [484, 288, 49, 1.9, 1.9],
    [469, 293, 48, 0.06, 0.06],
  ])
  for (const side of [-1, 1]) {
    hair(
      silk,
      [
        [252, 201, -47, 7, 7],
        [251, 229, -71, 5, 5],
        [247, 256, -80, 4.5, 4.5],
        [252, 286, -71, 3.2, 3.2],
        [266, 300, -58, 1.8, 1.8],
        [282, 303, -44, 0.1, 0.1],
      ],
      side,
      [-1, 0, -0.16],
    )
    hair(
      0x795b9d,
      [
        [389, 241, -127, 5, 5],
        [402, 267, -152, 3.6, 3.6],
        [426, 283, -151, 3, 3],
        [457, 289, -141, 2.3, 2.3],
        [476, 301, -121, 1.7, 1.7],
        [483, 315, -103, 0.09, 0.09],
      ],
      side,
      back,
    )
  }
}

function cheeks(head) {
  for (const side of [-1, 1]) {
    const curl = (color, guide, options = {}) => lock(head, color, guide, { mirror: -side, ...options })
    curl(shadow, [
      [296, 153, 8, 20, 22],
      [291, 217, 4, 24, 29],
      [274, 257, 1, 24, 22],
      [289, 291, 0, 14, 17],
      [317, 298, 2, 5, 7],
    ])
    curl(shadow, [
      [278, 181, -16, 29, 39],
      [261, 223, -4, 26, 33],
      [263, 270, 0, 25, 31],
      [282, 291, 1, 19, 24],
      [320, 291, 5, 9, 12],
      [337, 288, 12, 0.1, 0.1],
    ])
    curl(violet, [
      [276, 164, 1, 20, 19],
      [253, 206, 7, 19, 18],
      [242, 244, 2, 15, 16],
      [246, 279, 1, 13, 16],
      [268, 298, 3, 8, 9],
      [294, 294, 6, 0.1, 0.1],
    ])
    curl(grape, [
      [292, 168, 21, 18, 22],
      [281, 201, 28, 24, 24],
      [259, 240, 22, 18, 22],
      [254, 271, 16, 17, 16],
      [268, 293, 11, 12, 12],
      [287, 302, 10, 7, 8],
      [307, 299, 15, 0.1, 0.1],
    ])
    curl(silk, [
      [297, 154, 24, 12, 18],
      [285, 191, 48, 16, 18],
      [265, 225, 40, 15, 16],
      [242, 247, 23, 13, 13],
      [233, 269, 11, 10, 12],
      [244, 291, 17, 7, 8],
      [272, 299, 35, 0.1, 0.1],
    ])
    // A narrow C-shaped strand catches the rim light just behind each ear.
    curl(
      silk,
      [
        [278, 174, -3, 10, 8],
        [257, 201, -17, 9, 7],
        [240, 219, -30, 8, 7],
        [232, 237, -34, 7, 6],
        [231, 253, -26, 5, 5],
        [236, 260, -11, 3, 3],
        [249, 262, -2, 0.1, 0.1],
      ],
      { normal: [-1, 0, 0], sides: 10 },
    )
    if (side === -1) {
      curl(violet, [
        [339, 148, 53, 24, 17],
        [313, 191, 57, 23, 18],
        [284, 223, 58, 16, 15],
        [265, 253, 48, 11, 13],
        [269, 279, 42, 10, 10],
        [283, 292, 52, 6, 7],
        [301, 295, 63, 0.1, 0.1],
      ])
      curl(silk, [
        [318, 187, 42, 14, 15],
        [297, 223, 49, 13, 13],
        [295, 254, 51, 12, 12],
        [306, 274, 59, 9, 8],
        [322, 282, 70, 4, 4],
        [331, 279, 72, 0.07, 0.07],
      ])
      curl(
        violet,
        [
          [281, 169, 31, 10, 11],
          [249, 195, 25, 6, 6],
          [221, 215, 20, 5.1, 4.8],
          [211, 237, 14, 5, 4.6],
          [216, 255, 8, 4.6, 4.2],
          [237, 264, 7, 3, 3],
          [258, 252, 9, 0.1, 0.1],
        ],
        { sides: 10 },
      )
    } else {
      curl(violet, [
        [309, 161, 48, 16, 17],
        [292, 200, 54, 18, 17],
        [272, 230, 54, 15, 17],
        [257, 259, 42, 13, 15],
        [259, 281, 38, 10, 11],
        [273, 294, 39, 7, 7],
        [295, 294, 46, 0.1, 0.1],
      ])
      curl(silk, [
        [317, 171, 46, 13, 13],
        [302, 202, 49, 13, 13],
        [288, 233, 51, 11, 13],
        [291, 257, 54, 9, 10],
        [303, 272, 64, 6, 6],
        [315, 276, 69, 0.13, 0.11],
      ])
    }
    curl(
      violet,
      [
        [269, 189, -31, 13, 12],
        [243, 239, -39, 10, 11],
        [226, 273, -43, 6, 8],
        [222, 294, -47, 5, 6],
        [229, 312, -56, 4, 4],
        [244, 322, -68, 3, 3],
        [262, 317, -74, 0.1, 0.1],
      ],
      { sides: 10 },
    )
  }
}

function nape(head) {
  // Lying against the skull, these two fans gather at the base of the
  // braids. The lowest blade of each fan turns under the hairline.
  lock(
    head,
    shadow,
    [
      [380, 199, -77, 59, 30],
      [380, 244, -83, 57, 34],
      [380, 281, -76, 48, 30],
      [380, 311, -67, 18, 11],
    ],
    { normal: back, sides: 10, steps: 3 },
  )
  for (const mirror of [-1, 1]) {
    const fold = (color, path, normal = back) =>
      lock(head, color, path, { mirror, normal, sides: 12, steps: 2.8 })
    fold(shadow, [
      [385, 173, -58, 59, 41],
      [405, 216, -60, 65, 54],
      [425, 254, -61, 60, 46],
      [450, 288, -62, 30, 30],
      [470, 303, -70, 5, 5],
    ])
    fold(grape, [
      [390, 195, -77, 30, 38],
      [398, 256, -93, 32, 36],
      [413, 292, -99, 29, 32],
      [444, 306, -91, 20, 20],
      [469, 304, -75, 3, 4],
    ])
    fold(violet, [
      [390, 211, -110, 24, 28],
      [390, 259, -119, 22, 30],
      [413, 293, -120, 21, 30],
      [450, 302, -105, 16, 20],
      [478, 306, -76, 2, 3],
    ])
    fold(silk, [
      [391, 195, -111, 23, 25],
      [399, 242, -122, 24, 31],
      [426, 274, -124, 21, 29],
      [462, 290, -114, 15, 25],
      [488, 307, -81, 2, 3],
    ])
    fold(
      violet,
      [
        [413, 192, -95, 29, 26],
        [430, 228, -114, 27, 31],
        [462, 258, -115, 23, 28],
        [482, 285, -95, 14, 20],
        [484, 309, -77, 1, 2],
      ],
      [0.43, 0.06, -1],
    )
    fold(
      grape,
      [
        [429, 169, -71, 32, 33],
        [460, 206, -80, 35, 34],
        [482, 243, -71, 31, 30],
        [492, 277, -58, 23, 24],
        [480, 303, -47, 11, 16],
        [469, 311, -42, 1, 1],
      ],
      [1, 0, -0.39],
    )
    fold(
      violet,
      [
        [463, 165, -40, 24, 24],
        [486, 211, -43, 28, 28],
        [496, 247, -47, 25, 23],
        [492, 279, -42, 17, 15],
        [477, 298, -41, 10, 10],
        [467, 309, -46, 1, 1],
      ],
      [1, 0, -0.4],
    )
    fold(
      grape,
      [
        [459, 147, -17, 28, 24],
        [487, 181, -18, 22, 22],
        [502, 226, -20, 21, 16],
        [504, 253, -17, 14, 17],
        [489, 281, -16, 11, 13],
        [473, 291, -23, 1, 1],
      ],
      [1, 0, 0.031],
    )
  }
}

function plait(head, side) {
  const group = new T.Group()
  group.name = side < 0 ? 'braidL' : 'braidR'
  group.position.copy(pixel(380 + side * 97, 292, -70))
  head.add(group)
  // The three bundles overlap in paired, swept folds. Carry each lobe
  // around the outside of the braid before tucking into the next seam.
  const spine = [
    [94, 277, -73],
    [117, 349, -101],
    [171, 421, -126],
    [208, 494, -149],
    [217, 557, -141],
  ]
  const center = (t) => cubic(spine, t)
  const knot = (x, y, z, w, h) => [380 + x, y, z, w, h]
  const local = { mirror: side, offset: group.position }
  // The hidden middle bundle connects both faces and keeps the weave
  // substantial in profile.
  lock(
    group,
    grape,
    spine.map(([x, y, z], i) => knot(x, y, z, 29 - i * 4, 25 - i * 3)),
    { ...local, sides: 8, steps: 3 },
  )
  for (let j = 0; j < 6; j++)
    for (const face of [-1, 1])
      for (const edge of [-1, 1]) {
        const path = []
        for (const [a, u, d, w, h] of [
          [10, -12, -5, 6, 6],
          [17, 4, 5, 15, 15],
          [19, 18, 14, 21, 20],
          [11, 32, 19, 18, 16],
          [0, 43, 17, 11, 11],
          [-9, 50, 9, 2, 2],
        ]) {
          const t = (j * 44.1 + u + edge * 6 + 3) / 267
          const [x, y, z] = center(t)
          const scale = (1 - 0.211 * t) * (1 - 0.42 * smooth((t - 0.797) / 0.17))
          const lateral = a * edge * scale
          const slope = 0.5 * Math.sin(Math.PI * t) + 0.03
          const root = j === 0 ? smooth((u + 9) / 43) : 1
          const breadth = scale * (0.73 + 0.27 * root)
          path.push(
            knot(
              x + lateral + 2 * (1 - root),
              y - lateral * slope,
              z + d * breadth * face,
              w * breadth,
              h * breadth,
            ),
          )
        }
        lock(group, edge * face > 0 ? 0x614980 : 0x664e85, path, {
          ...local,
          normal: [0.36 * edge, 0, face],
          steps: 2.2,
          sides: 10,
        })
      }
  const flick = (tone, nodes) => lock(group, tone, nodes, { ...local, sides: 8, steps: 3 })
  flick(silk, [
    [596, 566, -135, 4, 4],
    [615, 581, -130, 3.2, 3.2],
    [635, 592, -130, 2.8, 2.8],
    [645, 608, -131, 2.1, 2.1],
    [645, 621, -135, 1.3, 1.3],
    [638, 630, -139, 0.05, 0.05],
  ])
  flick(lilac, [
    [593, 575, -138, 3.7, 3.7],
    [581, 600, -108, 3, 3],
    [577, 625, -106, 2.6, 2.6],
    [567, 643, -113, 2, 2],
    [551, 652, -119, 1.1, 1.1],
    [537, 650, -127, 0.08, 0.08],
  ])
  tassel(group, side)
  binding(group, side)
}

function tassel(group, side) {
  const fan = (c, nodes) =>
    lock(
      group,
      c,
      nodes.map(([x, y, z, w, h]) => {
        const q = smooth((y - 584) / 38)
        return [x + 8, y, -141 + (z + 141) * (0.07 + 0.93 * q), w, h * (0.67 + 0.33 * q)]
      }),
      { mirror: side, offset: group.position, steps: 4, sides: 12 },
    )
  fan(violet, [
    [589, 551, -142, 9, 12],
    [600, 578, -148, 11, 15],
    [620, 602, -154, 9, 14],
    [622, 622, -155, 5, 7],
    [614, 632, -151, 0.1, 0.1],
  ])
  fan(silk, [
    [589, 552, -141, 13, 16],
    [594, 581, -133, 15, 16],
    [604, 607, -131, 12, 14],
    [603, 629, -130, 9, 11],
    [593, 640, -128, 5, 6],
    [581, 642, -126, 0.1, 0.1],
  ])
  fan(violet, [
    [589, 554, -139, 16, 19],
    [584, 584, -124, 18, 18],
    [580, 613, -124, 16, 18],
    [564, 638, -126, 12, 13],
    [546, 648, -129, 6, 6],
    [532, 644, -128, 0.1, 0.1],
  ])
  fan(silk, [
    [586, 559, -141, 14, 17],
    [576, 584, -152, 14, 18],
    [564, 610, -151, 13, 17],
    [548, 624, -153, 10, 11],
    [533, 625, -150, 5, 5],
    [523, 615, -147, 0.1, 0.1],
  ])
  fan(violet, [
    [585, 555, -144, 12, 11],
    [576, 578, -137, 12, 14],
    [563, 596, -136, 10, 10],
    [547, 605, -136, 6, 8],
    [535, 603, -135, 4, 4],
    [532, 590, -134, 0.1, 0.1],
  ])
}

// The ivory bands are part of the folded navy silk. Extra loops at the
// colour boundaries preserve crisp paint without coplanar decal geometry.
function ribbon(group, center, side) {
  const navy = new T.Color(0x423b87),
    ivory = new T.Color(0xf9f5ff),
    piping = new T.Color(0xb0a0de)
  const angles = [0, 0.18, 0.293, 0.303, 0.622, 0.635, 0.82, 1.028, 1.058, 1.145, 1.175, 1.33, Math.PI / 2]
  const n = angles.length - 1
  const sections = 9
  loft(group, sections, n * 4, 0xffffff, 'velvet', (i, phi) => {
    const k = Math.round((phi / TAU) * (n * 4))
    const quarter = Math.floor(k / n),
      index = quarter % 2 ? n - (k % n) : k % n
    const a = Math.PI * Math.ceil(quarter / 2) + (quarter % 2 ? -1 : 1) * angles[index]
    const t = i / sections,
      u = Math.sin(a),
      v = Math.cos(a)
    const width = 5 + 48 * Math.sin(t * 1.54)
    const h = 10 + 21 * Math.sin(t * 2.08)
    const d = 18 + 6 * Math.sin(t * 2.67) - 20 * smooth((t - 0.56) / 0.44)
    const lateral =
      width - 9 * t * u ** 4 + u * t * 4 - 6 * smooth((Math.abs(u) - 0.88) / 0.12) * smooth((t - 0.41) / 0.59)
    const y = u * h + t * 5 + 1.5 * u * t
    const z = -side * v * d * (1 - 0.34 * Math.exp(-u * u * 15) + 0.08 * Math.sin(Math.abs(u) * 8))
    const pos = center.clone().add(new T.Vector3(side * lateral, y, z).multiplyScalar(1 / 300))
    const stripe = index === 3 || index === 4
    const edge = index === 8 || index === 9
    const color = (stripe ? ivory : edge ? piping : navy)
      .clone()
      .multiplyScalar(0.69 + 0.39 * smooth(t * 2.4) - 0.24 * Math.exp(-u * u * 25))
    return [pos, color.toArray()]
  })
}

// A cast, bevelled silhouette rather than intersecting cylinders: the
// stem flows directly into the flukes and the curled arms of the anchor.
function anchor(group, center, facing) {
  const gold = 0xffc154
  const outline = new T.Shape()
  outline.moveTo(-1.36, 6)
  outline.lineTo(1.36, 6)
  outline.lineTo(1.36, 1.22)
  outline.lineTo(10.39, 1.22)
  outline.lineTo(10.39, -1.22)
  outline.lineTo(1.36, -1.22)
  outline.lineTo(1.36, -20.12)
  outline.bezierCurveTo(1.98, -27.9, 10.81, -23.45, 14.43, -17.18)
  outline.lineTo(11.27, -16.5)
  outline.lineTo(15.86, -10.93)
  outline.lineTo(19.52, -17.21)
  outline.lineTo(17.94, -17.52)
  outline.bezierCurveTo(15.58, -24.1, 11.02, -27.7, 6.36, -29.05)
  outline.quadraticCurveTo(2.83, -30.16, 0, -33.12)
  outline.quadraticCurveTo(-2.83, -30.16, -6.36, -29.05)
  outline.bezierCurveTo(-11.02, -27.7, -15.58, -24.1, -17.94, -17.52)
  outline.lineTo(-19.52, -17.21)
  outline.lineTo(-15.86, -10.93)
  outline.lineTo(-11.27, -16.5)
  outline.lineTo(-14.43, -17.18)
  outline.bezierCurveTo(-10.81, -23.45, -1.98, -27.9, -1.36, -20.12)
  outline.lineTo(-1.36, -1.22)
  outline.lineTo(-10.39, -1.22)
  outline.lineTo(-10.39, 1.22)
  outline.lineTo(-1.36, 1.22)
  outline.closePath()
  const cast = new T.ExtrudeGeometry(outline, {
    depth: 1.64,
    bevelSize: 1.09,
    bevelThickness: 1.6,
    bevelSegments: 2,
    curveSegments: 4,
  })
  const base = piece(group, mergeVertices(cast), gold, 'gold')
  base.scale.setScalar(1 / 300)
  base.position.copy(center)
  base.position.z += (facing * 21.7) / 300
  if (facing < 0) base.rotation.y = Math.PI
  const ring = piece(group, new T.TorusGeometry(6.48, 2.85, 7, 16), gold, 'gold')
  ring.scale.setScalar(1 / 300)
  ring.position.copy(base.position)
  ring.position.y += 11.3 / 300
  ring.position.z += (facing * 0.82) / 300
  const stud = piece(group, new T.SphereGeometry(3.38 / 300, 9, 6), 0xfff1dc, 'pearl')
  stud.position.copy(ring.position)
  stud.position.z += (facing * 0.58) / 300
}

function binding(group, side) {
  const center = pixel(380 + side * 217, 556, -141).sub(group.position)
  const bow = new T.Group()
  bow.position.copy(center)
  bow.rotation.z = side * 0.112
  group.add(bow)
  const knot = piece(bow, new T.SphereGeometry(1, 12, 8), 0x2c275e, 'velvet')
  knot.scale.set(15 / 300, 18 / 300, 22 / 300)
  for (const s of [-1, 1]) {
    ribbon(bow, new T.Vector3(), s)
    anchor(bow, new T.Vector3(), s)
  }
}

export function hairstyle(head) {
  const cap = piece(head, new T.SphereGeometry(1, 20, 11), shadow, 'hair')
  cap.position.copy(pixel(380, 201, -37))
  cap.scale.set(0.381, 0.332, 0.309)
  crown(head)
  cheeks(head)
  flyaways(head)
  nape(head)
  plait(head, -1)
  plait(head, 1)
}
