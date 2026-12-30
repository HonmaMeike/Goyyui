import {
  tau,
  sides,
  gilt,
  midnight,
  bronze,
  white,
  set,
  bead,
  cord,
  ring,
  lathe,
  tint,
  axis,
} from './jewels.mjs'

function frames(head, round) {
  const c = 'optic'
  for (const s of sides) {
    const eye = set(head, 43.3 * s, -6.12, 89, 0.033 * s, 0.2 * s, -0.026)
    const radius = round ? 37 : 38.6
    const height = round ? 32.56 : 30.28
    const path = (a) => [
      axis(Math.cos(a), round ? 1 : 0.689) * radius,
      axis(Math.sin(a), round ? 1 : 0.732) * height,
      0,
    ]
    const points = Array.from({ length: 36 }, (_, i) => path((i * tau) / 36))
    cord(eye, c, points, round ? 2.37 : 3.83, 'enamel', 48, 9, true)
    if (!round) {
      const seam = points.map(([x, y]) => [x * 0.94, y * 0.96, 1.3])
      cord(eye, 0x263654, seam, 1.3, 'velvet', 40, 6, true)
    }
    const highlight = Array.from({ length: 8 }, (_, i) => {
      const [x, y] = path(0.575 * Math.PI + i * 0.059)
      return [x, y + 0.34, round ? 2.1 : 3.61]
    })
    cord(eye, 0xf4faff, highlight, 0.78, 'pearl', 9, 5)
    bead(eye, c, s * radius, 8, 0, 5, 6.28, 5, 'enamel')
    bead(eye, gilt, s * radius, 8, 4.19, 2.47, 2.36, 1.63, 'gold')
    cord(
      head,
      c,
      [
        [s * 80, 1, 82],
        [s * 88, 5, 68],
        [s * 99, 5, 30],
        [s * 97, -3, 5],
      ],
      2.81,
      'enamel',
      16,
    )
  }
  cord(
    head,
    c,
    [
      [-9, 0, 96],
      [-5, 4.34, 98],
      [0, 5.3, 98.9],
      [5, 4.34, 98],
      [9, 0, 96],
    ],
    round ? 2.3 : 3.74,
    'enamel',
    12,
    8,
  )
}

function goggles(head, key) {
  const c = key === 'mask' ? 0x26213e : 0x56313a
  const lens = 'optic'
  const oval = key === 'sunglasses'
  const y = oval ? 92 : 86,
    z = oval ? 94 : 98
  const whole = set(head, 0, y, z, 0.097)
  // A padded frame, rolled bronze bezel, convex enamel, two highlights
  // and a screw at the hinge. The bridge and head strap sit behind glass.
  for (const s of sides) {
    const lensGroup = set(whole, s * 43, 0, 0, -s * 0.109, s * 0.323, -0.32)
    const local = set(lensGroup, 0, 0, 0, 0, 0, Math.PI / 2)
    const profile = oval ? 0.925 : 0.63
    const contour = (a, r, depth = 0) => [
      axis(Math.cos(a), profile) * 40.4 * r,
      depth,
      axis(Math.sin(a), profile) * 28.4 * r,
    ]
    const shell = (color, kind, list) => {
      const rows = list.map(([d, r]) => [d, r, 1])
      return lathe(local, color, rows, kind, 40, (p, a, i) => {
        const [x, y, z] = contour(a, rows[i][1], rows[i][0])
        return p.set(x / 300, y / 300, z / 300)
      })
    }
    shell(c, 'leather', [
      [-19, 0.68],
      [-17, 1.008],
      [-11, 1.05],
      [0, 1.041],
      [6, 1.035],
      [8, 1],
      [9, 0.83],
    ])
    shell(0xf4d1a3, 'gold', [
      [7, 1],
      [9.4, 0.996],
      [10, 0.958],
      [10.7, 0.895],
      [9, 0.861],
    ])
    shell(0x4d3839, 'velvet', [
      [9.6, 0.881],
      [11, 0.86],
      [11.8, 0.79],
      [10, 0.77],
    ])
    const glass = shell(lens, 'glass', [
      [10.5, 0.81],
      [12.8, 0.788],
      [15, 0.702],
      [16.6, 0.59],
      [17.8, 0.415],
      [18.9, 0.216],
      [19.12, 0.017],
    ])
    tint(glass.geometry, (x, y, z) => Math.max(135, Math.min(255, Math.round(220 + z * 1.9))) * 0x010101)
    const point = (x, y, z, w, h) => {
      bead(lensGroup, 0xfffce8, x, y, z, w, h, 1.03, 'pearl', 0.37, x * 0.015, -y * 0.019)
    }
    point(-12.6, 11, 17.48, 7.29, 3.77)
    point(-21.4, 5.3, 16.01, 2.29, 1.62)
    point(15.5, -12.18, 16.66, 2.46, 1.47)
    for (const d of [-1, 1]) bead(lensGroup, bronze, s * 38, d * 7, 9, 1.5, 1.49, 1.3, 'gold')
    cord(
      whole,
      c,
      [
        [s * 78, 0, -21],
        [s * 97, -11, -51],
        [s * 109, -34, -88],
        [s * 104, -40, -145],
      ],
      8,
      'leather',
      14,
      8,
    )
    bead(whole, gilt, s * 84, 0, -23, 5.4, 9.2, 7, 'gold')
  }
  bead(whole, midnight, 0, 5, -1, 19, 9, 12, 'leather')
  cord(
    whole,
    gilt,
    [
      [-12, 0, 11],
      [-7, 5, 12],
      [0, 6.1, 12],
      [7, 5, 12],
      [12, 0, 11],
    ],
    2.8,
    'gold',
    14,
  )
}

function phones(head, key) {
  const boom = key === 'radio'
  const frost = key === 'winterphones'
  const band = frost ? 0xcdd5f9 : 0x282137
  const shell = frost ? white : 'accent'
  const curve = Array.from({ length: 28 }, (_, j) => {
    const a = -1.7 + (3.4 * j) / 27
    return [132 * Math.sin(a), 9 + 128 * Math.cos(a), 7 + 11 * Math.cos(a)]
  })
  cord(head, band, curve, 7.5, 'velvet', 34, 8)
  for (const s of sides) {
    const cup = set(head, 123 * s, -7, 5, (-s * Math.PI) / 2)
    lathe(
      cup,
      band,
      [
        [-29, 1],
        [-27, 27],
        [-21, 36],
        [-15, 39],
        [-6, 38],
        [-2, 36],
      ],
      'leather',
      28,
    )
    lathe(
      cup,
      shell,
      [
        [-5, 35],
        [-2, 40],
        [3, 40],
        [10, 38],
        [16, 31],
        [17, 1],
      ],
      'enamel',
      28,
    )
    lathe(
      cup,
      midnight,
      [
        [12, 32],
        [16, 32],
        [20, 29],
        [21, 1],
      ],
      'velvet',
      26,
    )
    ring(cup, gilt, 0, 20, 0, 26.5, 1.45, 'gold', 27, 0, Math.PI / 2)
    if (frost) {
      for (let i = 0; i < 16; i++) {
        const a = (tau * i) / 16
        bead(cup, white, 33 * Math.sin(a), 0, 33 * Math.cos(a), 8.5, 11.3, 9.2, 'cloth')
      }
    }
    for (let i = -1; i <= 1; i++) bead(cup, shell, i * 9, 21, 0, 3.2, 2.4, i ? 9 : 17, 'enamel')
  }
  if (boom) {
    cord(
      head,
      midnight,
      [
        [124, -17, 15],
        [112, -38, 52],
        [90, -57, 81],
        [65, -56, 92],
      ],
      3.11,
      'leather',
      20,
      8,
    )
    bead(head, midnight, 60, -56, 92, 18, 11.81, 11.64, 'velvet', 0.124, 0, 0, 20)
    bead(head, 0xed4055, 53, -52.2, 102, 2.66, 2.68, 2.3, 'enamel')
  }
}
export function optics(head, key) {
  if (key === 'specs' || key === 'round') frames(head, key === 'round')
  else if (['goggles', 'sunglasses', 'mask'].includes(key)) goggles(head, key)
  else if (['phones', 'winterphones', 'headset', 'radio'].includes(key)) phones(head, key)
  else return false
  return true
}
