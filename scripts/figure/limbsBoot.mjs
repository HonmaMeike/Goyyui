import { band, cord, gold, joint, loft, oval, rings, round } from './limbsClay.mjs'

const leather = 0x39355d,
  dark = 0x211d3d,
  trim = 0x554b73,
  sole = 0x53352f,
  brass = 0xc97b1d
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

// A single asymmetric shoe last defines the vamp, the edge of the gold
// welt and the rubber beneath it. Ease the big toe inward on both feet.
function last(parent, s, color, finish, rows, arch = false) {
  return rings(parent, color, finish, 28, rows, ([y, r, back, front], u, v) => {
    const z = back + (front - back) * (0.5 + 0.5 * round(v, 0.88))
    const center = -s * 0.013 * clamp((z - 0.02) / 0.22)
    const x = center + r * round(u, 0.79) * (1 + 0.078 * v)
    // A shallow bridge between the block heel and the ball of the foot.
    const heel = clamp((z + 0.01) / 0.028) * clamp((0.112 - z) / 0.095)
    const roll = 0.012 * clamp((z - 0.212) / 0.067) ** 2
    return [x, y + (arch ? heel * 0.028 * (1 - clamp(y / 0.08)) + 0.72 * roll : 0), z]
  })
}

function soleUnit(parent, s) {
  last(
    parent,
    s,
    sole,
    'sole',
    [
      [0.001, 0.003, 0.055, 0.062],
      [0.001, 0.093, -0.113, 0.249],
      [0.002, 0.112, -0.132, 0.268],
      [0.005, 0.119, -0.138, 0.275],
      [0.009, 0.122, -0.141, 0.278],
      [0.019, 0.122, -0.141, 0.278],
      [0.022, 0.12, -0.14, 0.277],
      [0.024, 0.114, -0.133, 0.268],
    ],
    true,
  )
  last(
    parent,
    s,
    gold,
    'gold',
    [
      [0.019, 0.114, -0.133, 0.268],
      [0.02, 0.12, -0.139, 0.277],
      [0.023, 0.124, -0.142, 0.281],
      [0.027, 0.125, -0.143, 0.282],
      [0.056, 0.125, -0.143, 0.282],
      [0.063, 0.124, -0.142, 0.281],
      [0.066, 0.12, -0.14, 0.277],
      [0.066, 0.11, -0.132, 0.269],
    ],
    true,
  )
  // Fine raised lips along the cast midsole, visible especially at the heel.
  last(
    parent,
    s,
    brass,
    'gold',
    [
      [0.021, 0.123, -0.141, 0.28],
      [0.024, 0.125, -0.143, 0.282],
      [0.027, 0.125, -0.143, 0.282],
    ],
    true,
  )
  last(
    parent,
    s,
    0xffd573,
    'gold',
    [
      [0.052, 0.124, -0.142, 0.28],
      [0.053, 0.126, -0.144, 0.283],
      [0.057, 0.126, -0.144, 0.283],
      [0.058, 0.124, -0.142, 0.28],
    ],
    true,
  )
  last(
    parent,
    s,
    0x2b213a,
    'sole',
    [
      [0.064, 0.118, -0.137, 0.274],
      [0.066, 0.1215, -0.14, 0.276],
      [0.071, 0.1215, -0.14, 0.276],
      [0.073, 0.118, -0.137, 0.274],
    ],
    true,
  )
  // Tread grooves under the block heel and the broad toe.
  for (const z of [-0.084, -0.049, 0.131, 0.171, 0.208]) {
    const w = z < 0 ? 0.08 : 0.09
    for (const d of [-1, 1]) {
      cord(
        parent,
        0x322332,
        'sole',
        [
          [d * 0.022, 0.004, z],
          [d * 0.042, 0.004, z],
          [d * w, 0.004, z + 0.006],
        ],
        0.004,
        4,
        6,
      )
    }
  }
}

function buckle(parent, s) {
  // Pressed brass buckle, rounded corners, a leather return and a short tongue.
  const frame = joint(parent, '', s * 0.102, 0.295, 0.049)
  frame.rotation.y = s * 1.105
  const corners = []
  for (const [x, y] of [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]) {
    const arc = [
      [x * 0.045, y * 0.03, -0.006],
      [x * 0.042, y * 0.038, -0.005],
      [x * 0.034, y * 0.039, -0.003],
    ]
    corners.push(...(x === y ? arc : arc.reverse()))
  }
  // Wrap the clasp around the boot, keeping its long rails gently convex.
  const path = []
  for (let i = 0; i < corners.length; i++) {
    const [x, y, z] = corners[i],
      next = corners[(i + 1) % corners.length]
    path.push([x, y, z + 0.008])
    if (Math.abs(x - next[0]) > 0.05) path.push([0, y, 0.011])
  }
  cord(frame, gold, 'gold', path, 0.009, 32, 8, true)
  cord(
    frame,
    0xffca62,
    'gold',
    [
      [s * 0.047, 0.001, 0.004],
      [s * 0.025, 0.001, 0.009],
      [s * 0.009, 0.001, 0.009],
    ],
    0.005,
    6,
    8,
  )
  oval(frame, brass, 'gold', s * 0.009, 0.001, 0.009, 0.008, 0.008, 0.005, 10)
  oval(frame, dark, 'leather', s * 0.009, 0.001, 0.013, 0.004, 0.004, 0.002, 8)
  oval(frame, 0xffd36e, 'gold', s * 0.045, 0.001, 0.005, 0.011, 0.012, 0.01, 10)
  // Machined bevels catch light on the long rails.
  for (const d of [-1, 1]) {
    cord(
      frame,
      0xffdd8f,
      'gold',
      [
        [-0.033, 0.041 * d, 0.011],
        [0, 0.041 * d, 0.019],
        [0.033, 0.041 * d, 0.011],
      ],
      0.0017,
      10,
      6,
    )
    const a = s * 1.105 + d * 0.61
    const tab = joint(parent, '', Math.sin(a) * 0.118, 0.295, Math.cos(a) * 0.118)
    tab.rotation.y = a
    for (const e of [-1, 1]) {
      oval(tab, brass, 'gold', 0, e * 0.028, 0.002, 0.006, 0.006, 0.003, 8)
      oval(tab, 0xffd771, 'gold', 0, e * 0.028, 0.004, 0.0045, 0.0045, 0.002, 8)
    }
  }
  for (const d of [-1, 1]) {
    const a = s * 1.105 + d * 0.61
    band(parent, 0x28203e, 'leather', 0.119, 0.295, 0.09, 0.009, 12, ([x, y, z]) => [
      Math.sin(a) * (0.11 + 0.085 * z) + Math.cos(a) * 0.12 * x,
      y,
      Math.cos(a) * (0.11 + 0.085 * z) - Math.sin(a) * 0.12 * x,
    ])
  }
}

const vamp = [
  [0.049, 0.108, -0.128, 0.25],
  [0.058, 0.117, -0.137, 0.271],
  [0.068, 0.12, -0.138, 0.274],
  [0.086, 0.119, -0.138, 0.273],
  [0.106, 0.116, -0.136, 0.269],
  [0.128, 0.112, -0.133, 0.257],
  [0.145, 0.109, -0.129, 0.242],
  [0.158, 0.106, -0.126, 0.223],
  [0.168, 0.103, -0.122, 0.198],
  [0.178, 0.101, -0.119, 0.173],
  [0.192, 0.1, -0.116, 0.147],
  [0.211, 0.097, -0.115, 0.125],
  [0.229, 0.095, -0.114, 0.106],
  [0.247, 0.096, -0.115, 0.1],
  [0.262, 0.097, -0.115, 0.097],
  [0.315, 0.098, -0.116, 0.095],
  [0.34, 0.099, -0.116, 0.095],
  [0.36, 0.099, -0.116, 0.095],
]

function onVamp(y, a, s) {
  const k = vamp.findIndex((row) => row[0] >= y)
  const p = vamp[k - 1],
    q = vamp[k],
    factor = (y - p[0]) / (q[0] - p[0])
  const [, r, back, front] = p.map((a, i) => a + (q[i] - a) * factor)
  const v = Math.cos(a)
  const z = back + (front - back) * (0.5 + 0.5 * round(v, 0.88))
  const center = -s * 0.013 * clamp((z - 0.02) / 0.22)
  const x = center + r * round(Math.sin(a), 0.79) * (1 + 0.078 * v)
  return [x, z]
}

function instep(parent, s) {
  // The upper strap wraps from the quarter panels across the sloping vamp.
  const shape = (t, offset, rise) => {
    const w = offset / 0.038
    const zeta = Math.abs(t)
    const y = 0.18 - 0.106 * t * t - w * 0.016 * (1 - zeta)
    const a = t * (1.425 - 0.192 * w)
    const [x, z] = onVamp(y, a, s)
    const v = Math.cos(a)
    return [x + Math.sin(a) * rise, y + 0.79 * rise * v, z + 0.62 * rise * v]
  }
  // Bands are lofted across the shoe so the front and back edges both
  // follow the instep. The underside sits inside the leather body.
  function strap(tint, finish, w, r, span) {
    const profile = [
      [-w, -0.01],
      [-w, r - 0.005],
      [-w + 0.002, r - 0.001],
      [-w + 0.006, r],
      [w - 0.006, r],
      [w - 0.002, r - 0.001],
      [w, r - 0.005],
      [w, -0.01],
    ].reverse()
    const angles = Array.from({ length: 31 }, (_, i) => (i / 15 - 1) * span)
    angles.unshift(-span - 0.016)
    angles.push(span + 0.016)
    rings(parent, tint, finish, profile.length, angles, (a, u, v, angle, i) => {
      const [off, h] = profile[Math.round((angle * profile.length) / (2 * Math.PI))]
      return shape(a, off, i === 0 || i === angles.length - 1 ? -0.014 + 0.16 * h : h)
    })
  }
  strap(0x423c62, 'leather', 0.038, 0.009, 1)
  strap(gold, 'gold', 0.028, 0.015, 0.61)
  for (const d of [-1, 1]) {
    const border = Array.from({ length: 11 }, (_, i) => shape((i / 5 - 1) * 0.6, d * 0.023, 0.014))
    cord(parent, 0xffd878, 'gold', border, 0.0028, 16, 6)
    for (let i = 0; i < 5; i++) {
      const start = d * (0.63 + i * 0.062)
      cord(
        parent,
        0x968099,
        'cloth',
        [shape(start, -0.028, 0.009), shape(start + d * 0.039, -0.028, 0.009)],
        0.00185,
        2,
        5,
      )
    }
    const side = shape(d * 0.68, 0, 0.01)
    oval(parent, brass, 'gold', ...side, 0.005, 0.007, 0.007, 8)
  }
}

export function boot(parent, s) {
  soleUnit(parent, s)
  last(parent, s, leather, 'leather', vamp)
  // Heel counter seams and the edge of the overlapping leather quarter.
  for (const d of [-1, 1]) {
    for (const [dy, color, r] of [
      [-0.004, dark, 0.003],
      [0, trim, 0.002],
    ]) {
      const seam = Array.from({ length: 19 }, (_, i) => {
        const t = i / 18
        const a = d * (Math.PI - 1.37 * t)
        const y = 0.226 + dy - 0.155 * t ** 3
        const [x, z] = onVamp(y, a, s)
        return [x, y, z]
      })
      cord(parent, color, 'leather', seam, r, 24, 6)
    }
  }
  instep(parent, s)
  const ankle = ([x, y, z]) => [x, y, z * 1.055 - 0.01]
  band(parent, dark, 'leather', 0.106, 0.295, 0.083, 0.008, 24, ankle)
  band(parent, 0x3a3256, 'leather', 0.111, 0.295, 0.071, 0.005, 24, ankle)
  // A short strip of gold across the front meets the buckle on the outside.
  const ribbon = Array.from({ length: 17 }, (_, i) => (i / 16) * 1.64 - 0.82)
  ribbon.unshift(-0.84)
  ribbon.push(0.84)
  const inset = (a) => (Math.abs(a) > 0.83 ? 0.009 : 0)
  rings(parent, gold, 'gold', 10, ribbon, (a, u, v) => [
    Math.sin(a) * (0.111 + 0.006 * round(u, 0.38) - inset(a)),
    0.295 + 0.027 * round(v, 0.38),
    Math.cos(a) * (0.116 + 0.006 * round(u, 0.38) - inset(a)) - 0.01,
  ])
  // Rolled borders and a neat line of eyelets in the gilded belt.
  for (const d of [-1, 1]) {
    cord(
      parent,
      0xffda70,
      'gold',
      ribbon.map((a) => [
        Math.sin(a) * (0.116 - inset(a)),
        0.295 + d * 0.023,
        Math.cos(a) * (0.121 - inset(a)) - 0.01,
      ]),
      0.002,
      20,
      6,
    )
  }
  for (const u of [-0.59, -0.384, -0.178]) {
    const a = u * s
    const cap = joint(parent, '', Math.sin(a) * 0.117, 0.295, Math.cos(a) * 0.122 - 0.01)
    cap.rotation.y = a
    oval(cap, brass, 'gold', 0, 0, 0, 0.007, 0.007, 0.003, 8)
    oval(cap, 0x533036, 'leather', 0, 0, 0.002, 0.004, 0.004, 0.002, 8)
  }
  // Saddle stitching runs around the back only; the seam is covered at
  // the sides by the keepers and across the front by the buckle.
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.145 + Math.PI
    const seam = (angle) => [Math.sin(angle) * 0.111, 0.318, Math.cos(angle) * 0.117 - 0.01]
    cord(parent, 0x9f859c, 'cloth', [seam(a - 0.05), seam(a + 0.05)], 0.00165, 2, 5)
  }
  buckle(parent, s)
  // Top roll and a dark opening around the stocking.
  loft(
    parent,
    leather,
    'leather',
    [
      [0.33, 0.097],
      [0.337, 0.101],
      [0.35, 0.102],
      [0.371, 0.107],
      [0.386, 0.108],
      [0.393, 0.106],
      [0.396, 0.101],
      [0.396, 0.091],
      [0.391, 0.088],
      [0.368, 0.086],
    ],
    26,
    ankle,
  )
  band(parent, trim, 'leather', 0.108, 0.387, 0.007, 0.002, 26, ankle)
}
