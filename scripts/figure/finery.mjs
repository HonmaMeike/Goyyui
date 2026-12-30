// Tools for details specific to one passenger. Locations use the same
// 300-unit grid as the hair; sleeves and boots are local to moving joints.
import { set, bead, cord, ring, gilt, white, lathe, petals, tau, sides, seal, star } from './jewels.mjs'
import { v, box } from './outfitTailor.mjs'
import { brush, ink, deep, violet, silk, light } from './cutsShape.mjs'
export {
  set,
  bead,
  cord,
  ring,
  gilt,
  white,
  lathe,
  petals,
  tau,
  sides,
  seal,
  star,
  brush,
  ink,
  deep,
  violet,
  silk,
  light,
}
export const pearl = 0xfff9e6,
  honey = 0xffda72,
  steel = 0xc4d5e4,
  slate = 0x39445e,
  leather = 0x643837,
  cocoa = 0x432a34,
  rouge = 0xc02545,
  cobalt = 0x203c6e
export function detailRig(body, head) {
  const joints = new Map()
  function socket(name, s, x, y, z = 0) {
    const key = name + (s < 0 ? 'L' : 'R')
    if (!joints.has(key)) {
      const joint = set(body, x * s, y, z)
      joint.name = key
      joints.set(key, joint)
    }
    return joints.get(key)
  }
  const shoulder = (s) => socket('sleeve', s, 76.5, 417.6)
  const fore = (s) => socket('fore', s, 76.5, 353.4)
  const knee = (s) => socket('knee', s, 35.4, 198, 6)
  const boot = (s) => socket('boot', s, 42.6, 94.5)
  return { body, head, shoulder, fore, knee, boot }
}
export function slab(g, color, x, y, z, w, h, d, r = 2, kind = 'leather') {
  return box(g, color, v(x / 300, y / 300, z / 300), w / 300, h / 300, d / 300, r / 300, kind)
}
export function stud(g, x, y, z, color = gilt, r = 2.66, kind = 'gold') {
  return bead(g, color, x, y, z, r, r, r * 0.81, kind, 0, 0, 0, 8)
}
export function rosette(g, c = 'badge', r = 18, hub = gilt, n = 7) {
  const t = set(g)
  t.scale.setScalar(r / 18)
  for (let i = 0; i < n; i++) {
    const p = set(t, 0, 0, 0, (tau * i) / n)
    bead(p, c, 0, 10, 0, n === 5 ? 6.56 : 5.09, 9.93, 3.96, 'velvet', -0.064, 0, 0.214, 9)
    cord(
      p,
      white,
      [
        [0, 6, 2.5],
        [0, 10, 4],
        [1, 16, 3.41],
      ],
      0.66,
      'pearl',
      5,
      4,
    )
  }
  ring(t, gilt, 0, 0, 3, 6, 1.85, 'gold', 16)
  stud(t, 0, 0, 4, hub, 5.87, hub === gilt ? 'gold' : 'glass')
}
export function lapel(g, c, gem, points = 5) {
  ring(g, gilt, 0, 0, 0, 13.54, 2.47, 'gold', 20)
  bead(g, c, 0, 0, -1, 13.7, 13.7, 4.6, 'velvet')
  star(set(g, 0, 0, 3.6), 10.6, gilt, gem, points)
}
export function chain(g, points, c = gilt, r = 1.25, n = 21) {
  const line = cord(g, c, points, r, 'gold', n, 6)
  const spline = line.geometry.parameters.path
  for (let i = 1; i < Math.ceil(n / 2); i++) {
    const p = spline.getPoint(i / Math.ceil(n / 2)).multiplyScalar(300)
    stud(g, p.x, p.y, p.z, i % 4 === 1 ? white : c, r * 1.93, i % 4 === 1 ? 'pearl' : 'gold')
  }
  return line
}
export function stripe(g, y, r = 33, c = 'accent', w = 2.3, z = 0, kind = 'velvet', slope = 0) {
  const path = Array.from({ length: 28 }, (_, i) => {
    const a = (tau * i) / 28
    return [Math.sin(a) * r, y + Math.sin(a) * slope, z + Math.cos(a) * r]
  })
  return cord(g, c, path, w, kind, 30, 6, true)
}
export function buckle(g, w = 15, h = 12, c = gilt) {
  const p = [
    [-0.5, -0.25],
    [-0.41, -0.49],
    [0.37, -0.5],
    [0.5, -0.36],
    [0.5, 0.29],
    [0.39, 0.5],
    [-0.34, 0.5],
    [-0.5, 0.37],
  ]
  cord(
    g,
    c,
    p.map(([x, y]) => [x * w, y * h, 0]),
    1.65,
    'gold',
    24,
    6,
    true,
  )
  cord(
    g,
    c,
    [
      [0.46 * w, 0, 0],
      [0.07 * w, 0, 2],
      [-0.09 * w, 0, 3],
    ],
    1.39,
    'gold',
    4,
  )
}
export function doubleBow(g, c = 'accent', stripeColor = white, r = 1) {
  const base = set(g)
  base.scale.setScalar(r)
  for (const s of sides) {
    const half = set(base, 3 * s, 0, 1, -0.32 * s)
    bead(half, c, s * 19, 0, 0, 22, 15, 7, 'velvet', 0.238 * s)
    bead(half, c, s * 31, 0, 0, 10, 17, 7, 'velvet', 0.21 * s)
    cord(
      half,
      stripeColor,
      [
        [s * 25, -14, 1],
        [s * 23, -6, 6.7],
        [s * 23, 9, 7.3],
        [s * 27, 16, 1],
      ],
      2.21,
      'pearl',
      12,
      6,
    )
    for (const d of sides)
      cord(
        half,
        c,
        [
          [s * 6, 0, 7],
          [s * 18, d * 3, 7],
          [s * 34, d * 8, 5],
        ],
        1.6,
        'velvet',
        9,
        6,
      )
    const tail = set(base, 7 * s, -8, -6, 0.443 * s)
    const edge = [
      [-9, 4],
      [9, 4],
      [13, -32],
      [0, -26],
      [-11, -34],
    ]
    seal(tail, c, edge, 3.26, 'velvet', 1.48)
    cord(
      tail,
      stripeColor,
      [
        [-7, 1, 4],
        [-7, -13, 4],
        [-8, -27, 4],
      ],
      1.24,
      'pearl',
      8,
    )
  }
  bead(base, c, 0, 0, 6, 11.5, 12.6, 7.71, 'velvet')
  stud(base, 0, 0, 13, gilt, 6.36)
  stud(base, 0, 0, 17, stripeColor, 3.2, 'glass')
}
export function trailPins(h, side, c = 'badge', d = 1) {
  for (let i = 0; i < 3; i++) {
    const a = 0.56 + i * 0.168
    const pin = set(
      h,
      118 * side * Math.sin(a),
      50 + i * 16,
      (121 - i * 6) * Math.cos(a),
      -0.162 * side,
      side * a,
      -0.42,
    )
    if (i === 1) star(pin, 12 * d, gilt, c, 4)
    else stud(pin, 0, 0, 0, i === 0 ? white : c, 5 * d, 'pearl')
  }
}
export function wisp(h, s, kind = 0, length = 0) {
  const cut = brush(h, s, 3.62)
  const high = kind === 2
  const x = high ? 12 : 0
  const z = kind === 1 ? 15 : 0
  for (let i = 0; i < 2; i++) {
    const length2 = length + 7 * i
    const a = kind === 1 ? -11 : 11
    const tip = x + 70 - a * 0.37
    cut(
      i === 0 ? violet : light,
      [
        [67 + x, 68, 24 + z, 5.16],
        [74 + x, 53, 56 + z, 7.63],
        [80 + x + i * 6, 30, 73 + z * 0.5, 9.76 - 3 * i],
        [93 + x + 3 * i, 7, 75 + z * 0.5, 6.77 - i * 2.3],
        [99 + x + 4 * i, -15, 62 + z, 5.44 - i * 2.2],
        [94 + x + 6 * i, -32 - length * 0.26, 67 + z * 0.6, 5.11 - i * 2.4],
        [82 + x + 6 * i, -44 - length2 * 0.67, 70 + z * 0.28, 3.26],
        [tip + 5 * i, -45 - length2, 68 + z * 0.3],
      ],
      [0, 0, 1],
      i === 0 ? 10 : 8,
    )
  }
}
export function epaulet(g, s, hue, medal = gilt, cords = 6) {
  const p = set(g, 14 * s, 10, 0, -0.243 * s)
  bead(p, hue, 0, 0, 0, 27, 10, 34, 'velvet', 0, 0, 0, 15)
  for (const y of [0, 6]) {
    const pts = Array.from({ length: 26 }, (_, i) => [
      Math.cos((tau * i) / 26) * 26.91,
      y,
      Math.sin((tau * i) / 26) * 33,
    ])
    cord(p, medal, pts, 2.56, 'gold', 28, 7, true)
  }
  for (let i = 0; i < cords; i++) {
    const a = 0.184 + (1.88 / cords) * i
    const x = s * 26 * Math.sin(a),
      z = 33 * Math.cos(a)
    bead(p, medal, x, -11, z, 3.6, 14.34, 3.6, 'gold', 0.108 * s, 0, -0.066, 9)
    stud(p, x, -22, z, medal, 4.9)
  }
}
export function sock(boot, s, hue = 'accent', kind = 0) {
  const b = set(boot, s * 25, -8, 21, 0, s * 0.831, -0.026)
  stripe(boot, -7, 34, hue, 3.48)
  for (const y of [-12, -2]) stripe(boot, y, 34.83, gilt, 1.26, 0, 'gold')
  if (kind === 0) buckle(b, 16, 13)
  else if (kind === 1) star(b, 12.125, gilt, hue, 5)
  else if (kind === 2) petals(b, 'badge', 11.6, gilt, 'velvet')
  else stud(b, 0, 0, 1, gilt, 7.3)
}
// Place the garnish on the moving plait. Use the same centreline as
// the interwoven ribbons so it remains fastened as the head turns.
export function plaitTip(head, s, f = 0.922) {
  const joint = set(head, 101 * s, -12, -37)
  joint.name = 'braid' + (s === 1 ? 'R' : 'L')
  return set(
    joint,
    (72 * f + 14 * Math.sin(f * 3.27)) * s,
    -277 * f,
    -46 * f + 19 * Math.sin(f * 5.72) + 24,
    -s * 0.32,
    s * 0.22,
  )
}

// Folded fur, mitten cuffs and down collars have an irregular, soft edge.
export function fleece(g, r, y, w = 8, c = pearl, d = r, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = (tau * i) / count
    bead(
      g,
      c,
      r * Math.sin(a),
      y + 1.56 * Math.sin(a * 4.7),
      d * Math.cos(a),
      (3.87 * r) / count,
      w * (1 + 0.17 * Math.sin(i * 3.6)),
      w,
      'cloth',
      i * 0.45,
      a,
      0.08,
      9,
    )
  }
}

export function whiskers(head, style = 0) {
  const bulk = style === 0 ? 0.83 : style === 1 ? 1.14 : 1
  const colour = 'beard'
  const swirls = brush(head, 1, 3.75)
  const curl = (path, tint = white) => {
    const mesh = swirls(white, path, [0, 0, 1], 11)
    mesh.userData.slot = colour
    mesh.material.color.set(tint)
  }
  const plume = 12 * bulk
  bead(head, colour, 0, -71, 34, 79, 28 * bulk, 37, 'velvet', 0, 0, 0, 26)
  for (let j = -6; j <= 6; j++) {
    const k = j / 6,
      a = k * 1.26
    const x = 76 * Math.sin(a),
      y = -65 + 22 * k * k,
      z = 64 * Math.cos(a) + 7
    const flow = j % 2 ? 0.7 : -0.43
    const len = (35 + 5 * Math.sin(4.8 * j) + 7 * Math.cos(3.16 * k)) * bulk
    const l = 7 * flow - 8 * k,
      r = plume * (1 + 0.15 * Math.cos(j * 4))
    curl(
      [
        [x * 0.96, y + 8, z - 9, 10],
        [x, y - 1, z, r],
        [x + l * 0.6, y - len * 0.4, z + 5, r * 1.14],
        [x + l, y - len * 0.79, z + 4, r * 0.72],
        [x + l * 1.7, y - len, z - 5],
      ],
      j % 2 ? 0xfffcfb : 0xe8ded9,
    )
    curl([
      [x + 3, y, z + 5, 3],
      [x + l * 0.6 + 4, y - len * 0.35, z + 13, 4.4],
      [x + l + 3, y - len * 0.74, z + 10, 3],
      [x + l * 1.44 + 4, y - len * 0.94, z + 1],
    ])
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const x = (72 + i * 4) * s,
        y = -30 - i * 2,
        z = 45 - i * 9
      curl([
        [x, y + 17, z - 12, 4],
        [x, y, z, 10],
        [x - s * 5, y - 21, z + 6, 11],
        [x - s * 16, y - 39, z + 17, 11],
        [x - s * 30, y - 50, z + 13],
      ])
    }
    const up = style === 0 ? 8 : style === 1 ? -3 : 16
    for (let i = 0; i < 3; i++) {
      const y = -31 - i * 2
      curl(
        [
          [2 * s, y, 79, 3],
          [11 * s, y + 1, 82, 6],
          [23 * s, y, 83, 6.1],
          [42 * s, y - 4, 79, 5],
          [56 * s, y - 3, 72, 4.3],
          [s * (65 + i * 2), y + up + i * 1.2, 62],
        ],
        i === 2 ? 0xdccaca : 0xffffff,
      )
    }
  }
}
export function hoodie(g, c = 'scarf', fleece = false) {
  const h = set(g, 0, 449, 6, 0, 0, 0.079)
  lathe(
    h,
    c,
    [
      [-26, 61, 54],
      [-20, 72, 64],
      [1, 71, 62],
      [17, 63, 54],
      [22, 47, 47],
      [15, 41, 40],
    ],
    'cloth',
    36,
  )
  for (let i = 0; i < 19; i++) {
    const a = (tau * i) / 19
    if (fleece)
      bead(h, white, 61 * Math.sin(a), 16, 52 * Math.cos(a), 14, 12 + (i % 3), 12, 'cloth', 0, a, 0, 9)
    else stud(h, 70 * Math.sin(a), 1, 62 * Math.cos(a), white, 2.38)
  }
  if (!fleece)
    for (const y of [8, 14])
      cord(
        h,
        gilt,
        Array.from({ length: 36 }, (_, i) => [
          66 * Math.sin((i * tau) / 36),
          y,
          59 * Math.cos((i * tau) / 36),
        ]),
        1.21,
        'gold',
        36,
        6,
        true,
      )
}
