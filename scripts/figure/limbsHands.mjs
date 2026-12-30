import * as T from 'three'
import { piece } from './clay.mjs'
import { band, cord, gold, joint, loft, oval, rings, tau } from './limbsClay.mjs'

const glove = 0xfffaff,
  stitch = 0xe9dae6
const highlight = 0xffce55,
  amber = 0xda831e,
  root = 0x8c491c
const clamp = (x) => Math.max(0, Math.min(1, x))
function digit(parent, path, radius) {
  // The tips are rounded, with a slight pinch where the last joint bends.
  const tip = (t) => Math.sqrt(1 - clamp((t - 0.83) / 0.17) ** 2)
  cord(
    parent,
    glove,
    'cloth',
    path,
    (t) => radius * (1 - 0.15 * t + 0.04 * Math.cos(4 * Math.PI * t)) * (0.013 + 0.987 * tip(t) * tip(1 - t)),
    22,
    12,
  )
}

export function leftGlove(parent) {
  loft(
    parent,
    glove,
    'cloth',
    [
      [-0.111, 0.018, 0.008],
      [-0.108, 0.047, 0.023],
      [-0.1, 0.056, 0.033],
      [-0.085, 0.068, 0.041],
      [-0.067, 0.07, 0.045],
      [-0.05, 0.064, 0.046],
      [-0.029, 0.054, 0.044],
      [-0.015, 0.051, 0.043],
      [-0.003, 0.05, 0.044],
      [0.009, 0.053, 0.043],
      [0.021, 0.051, 0.041],
      [0.033, 0.044, 0.034],
      [0.041, 0.026, 0.022],
      [0.044, 0.004, 0.004],
    ],
    20,
  )
  band(parent, stitch, 'cloth', 0.052, -0.012, 0.006, 0.002, 18, ([x, y, z]) => [x, y, z * 0.88])
  // Straight index and opposing thumb pinch the edge of the cap. Flex the
  // other three fingers as a group at their metacarpal joints.
  digit(
    parent,
    [
      [-0.046, -0.075, 0.004],
      [-0.049, -0.106, 0.008],
      [-0.055, -0.134, 0.007],
      [-0.062, -0.157, -0.003],
      [-0.071, -0.176, -0.012],
      [-0.077, -0.188, -0.026],
    ],
    0.0198,
  )
  digit(
    parent,
    [
      [-0.047, -0.045, -0.011],
      [-0.073, -0.063, -0.025],
      [-0.084, -0.081, -0.037],
      [-0.095, -0.116, -0.045],
      [-0.094, -0.176, -0.058],
    ],
    0.022,
  )
  const knuckles = joint(parent, 'gripL', 0, -0.087, 0)
  for (let i = 0; i < 3; i++) {
    const x = [-0.015, 0.018, 0.048][i],
      l = [0.102, 0.092, 0.069][i]
    const spread = (i - 0.7) * 0.006
    digit(
      knuckles,
      [
        [x, 0.023, 0.005],
        [x, 0.0, 0.013],
        [x + spread * 0.2, -l * 0.28, 0.014],
        [x + spread * 0.59, -l * 0.64, 0.006],
        [x + spread, -l * 0.9, -0.005],
        [x + spread * 0.85, -l, -0.017],
      ],
      [0.019, 0.018, 0.0165][i],
    )
  }
  // The backs of the gloves are darted rather than painted.
  for (const x of [-0.023, 0, 0.023]) {
    cord(
      parent,
      stitch,
      'cloth',
      [
        [x * 0.72, -0.037, 0.041],
        [x * 0.9, -0.057, 0.045 - x * x * 5],
        [x, -0.083, 0.041 - x * x * 4],
      ],
      (t) => 0.0018 * (1 - 0.83 * (t - 0.5) ** 2 * 4),
      7,
      6,
    )
  }
}

// HandR stays in the same plane as the handle; arm twists are taken out
// at the wrist. The thumb and curled fingertips overlap the actual stem.
export function rightGlove(parent) {
  loft(
    parent,
    glove,
    'cloth',
    [
      [-0.123, 0.004, 0.004, -0.011, 0.038],
      [-0.117, 0.04, 0.029, -0.012, 0.035],
      [-0.109, 0.057, 0.042, -0.008, 0.035],
      [-0.09, 0.068, 0.05, -0.004, 0.031],
      [-0.066, 0.071, 0.055, -0.006, 0.027],
      [-0.038, 0.069, 0.051, -0.008, 0.021],
      [-0.017, 0.057, 0.049, -0.009, 0.009],
      [0.009, 0.053, 0.047],
      [0.03, 0.051, 0.043],
    ],
    18,
  )
  for (let i = 0; i < 4; i++) {
    const y = -0.015 - 0.029 * i,
      z = 0.056 + i * 0.002,
      h = i * 0.005
    digit(
      parent,
      [
        [0.031 - h, y + 0.013, z - 0.04],
        [0.038 - h, y - 0.001, z - 0.015],
        [0.029 - h, y + 0.002, z + 0.011],
        [0.004 - h, y + 0.009, z + 0.032],
        [-0.025 + h * 0.52, y + 0.009, z + 0.043],
        [-0.05 + h * 0.77, y - 0.002, z + 0.046],
        [-0.067 + h, y - 0.012, z + 0.03],
      ],
      0.0205 - i * 0.001,
    )
  }
  digit(
    parent,
    [
      [-0.034, -0.067, -0.003],
      [-0.062, -0.063, 0.002],
      [-0.079, -0.06, 0.023],
      [-0.085, -0.054, 0.051],
      [-0.081, -0.031, 0.073],
      [-0.069, -0.033, 0.09],
    ],
    0.025,
  )
  bell(joint(parent, 'bell', -0.06, -0.053, 0.062))
}

function bell(g) {
  // Bellmetal is thicker at the strike point. Return the spun shell along
  // its inside edge to leave a hollow mouth and a real swinging clapper.
  const profile = [
    [-0.355, 0.147],
    [-0.356, 0.157],
    [-0.355, 0.163],
    [-0.351, 0.167],
    [-0.345, 0.168],
    [-0.334, 0.166],
    [-0.324, 0.162],
    [-0.307, 0.149],
    [-0.29, 0.14],
    [-0.266, 0.133],
    [-0.226, 0.122],
    [-0.19, 0.114],
    [-0.166, 0.108],
    [-0.148, 0.101],
    [-0.137, 0.091],
    [-0.124, 0.075],
    [-0.116, 0.059],
    [-0.111, 0.04],
    [-0.11, 0.019],
    [-0.11, 0.003],
  ]
  loft(g, gold, 'gold', profile, 42)
  loft(
    g,
    root,
    'gold',
    [
      [-0.12, 0.003],
      [-0.12, 0.035],
      [-0.136, 0.07],
      [-0.148, 0.083],
      [-0.17, 0.094],
      [-0.229, 0.107],
      [-0.288, 0.122],
      [-0.323, 0.137],
      [-0.35, 0.146],
      [-0.355, 0.147],
    ],
    36,
  )
  // Chased lip with beaded fillet and an engraved wave between two rails.
  for (const [r, y, h, col] of [
    [0.162, -0.328, 0.004, amber],
    [0.165, -0.33, 0.004, highlight],
    [0.154, -0.311, 0.004, amber],
    [0.156, -0.312, 0.003, highlight],
    [0.097, -0.139, 0.008, amber],
    [0.1, -0.141, 0.004, highlight],
  ])
    band(g, col, 'gold', r, y, h, 0.0014, 44)
  const border = Array.from({ length: 128 }, (_, i) => {
    const a = (tau * i) / 128
    const y = -0.32 + 0.0051 * Math.cos(16 * a)
    const r = 0.159 - 0.72 * (y + 0.32)
    return [r * Math.cos(a), y, r * Math.sin(a)]
  })
  cord(g, 0xc9741a, 'gold', border, 0.0023, 160, 6, true)
  band(g, amber, 'gold', 0.148, -0.297, 0.012, 0.003, 40)
  band(g, highlight, 'gold', 0.149, -0.3, 0.008, 0.002, 40)
  band(g, highlight, 'gold', 0.1685, -0.344, 0.007, 0.002, 40)

  loft(
    g,
    amber,
    'gold',
    [
      [-0.349, 0.009],
      [-0.335, 0.011],
      [-0.129, 0.012],
      [-0.117, 0.013],
    ],
    14,
  )
  oval(g, highlight, 'gold', 0, -0.366, 0.009, 0.043, 0.041, 0.043, 20)
  // Sculpted crown and hanger.
  loft(
    g,
    gold,
    'gold',
    [
      [-0.122, 0.028],
      [-0.114, 0.033],
      [-0.111, 0.04],
      [-0.105, 0.041],
      [-0.094, 0.039],
      [-0.086, 0.031],
      [-0.082, 0.022],
      [-0.078, 0.017],
      [-0.068, 0.015],
      [-0.028, 0.014],
      [-0.018, 0.019],
      [-0.013, 0.022],
      [-0.006, 0.019],
      [0.011, 0.016],
      [0.017, 0.013],
      [0.024, 0.008],
    ],
    24,
    ([x, y, z]) => [x - Math.max(0, y + 0.055) * 0.34, y, z],
  )
  band(g, highlight, 'gold', 0.04, -0.108, 0.006, 0.002, 24)
  const loop = piece(g, new T.TorusGeometry(0.044, 0.0108, 12, 40), gold, 'gold')
  loop.position.set(-0.039, 0.061, 0)
  const spine = piece(g, new T.TorusGeometry(0.044, 0.0028, 6, 32), highlight, 'gold')
  spine.position.set(-0.039, 0.061, 0.009)
  anchor(g, profile)
}

// Cast raised relief on the turned surface. The convex section has a
// burnished top, bevelled rim and dark patinated edge where it joins the body.
function anchor(g, profile) {
  const surface = (x, y, d = 0) => {
    const i = profile.findIndex((p) => p[0] >= y)
    const [a, b] = profile[i - 1],
      [c, h] = profile[i]
    const radius = b + ((h - b) * (y - a)) / (c - a)
    return [x, y, Math.sqrt(radius ** 2 - x ** 2) + d]
  }
  function ribbon(path) {
    const section = [
      [1.14, -0.004],
      [1.14, 0.002],
      [0.89, 0.005],
      [0.7, 0.008],
      [0, 0.009],
      [-0.7, 0.008],
      [-0.89, 0.005],
      [-1.14, 0.002],
      [-1.14, -0.004],
    ]
    // Horizontal normal to each point on the blade centreline.
    const edge = path.map(([x, y, w], i) => {
      const [ax, ay] = path[Math.max(0, i - 1)],
        [bx, by] = path[Math.min(path.length - 1, i + 1)]
      const k = w / Math.hypot(bx - ax, by - ay)
      return [x, y, k * (by - ay), k * (ax - bx)]
    })
    const mesh = rings(g, 0xffffff, 'gold', section.length, edge, ([x, y, dx, dy], u, v, a) => {
      const [w, h] = section[Math.round((a * section.length) / tau)]
      return surface(x + w * dx, y + w * dy, h)
    })
    const colors = []
    for (let j = 0; j < edge.length; j++)
      for (const [, h] of section) {
        const col = h < 0.003 ? 0xa05419 : h < 0.007 ? 0xffbb37 : 0xffda70
        colors.push(...new T.Color(col).toArray())
      }
    mesh.geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    mesh.material.vertexColors = true
  }
  const loop = Array.from({ length: 20 }, (_, i) => [
    0.013 * Math.cos((tau * i) / 20),
    -0.177 + 0.013 * Math.sin((tau * i) / 20),
  ])
  for (const [col, r, d] of [
    [0xa15319, 0.006, 0.001],
    [highlight, 0.0048, 0.005],
  ]) {
    cord(
      g,
      col,
      'gold',
      loop.map(([x, y]) => surface(x, y, d)),
      r,
      24,
      8,
      true,
    )
  }
  ribbon([
    [0, -0.188, 0.006],
    [0, -0.205, 0.0058],
    [0, -0.232, 0.005],
    [0, -0.256, 0.007],
    [0, -0.267, 0.012],
    [0, -0.274, 0.006],
    [0, -0.281, 0.0005],
  ])
  ribbon([
    [-0.032, -0.205, 0.005],
    [-0.016, -0.205, 0.004],
    [0, -0.205, 0.004],
    [0.016, -0.205, 0.004],
    [0.032, -0.205, 0.005],
  ])
  for (const s of [-1, 1]) {
    ribbon([
      [0, -0.269, 0.006],
      [s * 0.013, -0.264, 0.007],
      [s * 0.025, -0.259, 0.0074],
      [s * 0.036, -0.251, 0.0068],
      [s * 0.045, -0.241, 0.005],
      [s * 0.049, -0.232, 0.004],
    ])
    ribbon([
      [s * 0.048, -0.238, 0.012],
      [s * 0.049, -0.236, 0.0126],
      [s * 0.051, -0.231, 0.008],
      [s * 0.053, -0.225, 0.004],
      [s * 0.056, -0.218, 0.0005],
    ])
    oval(g, highlight, 'gold', ...surface(s * 0.031, -0.205, 0.006), 0.0067, 0.0067, 0.0067, 10)
  }
}
