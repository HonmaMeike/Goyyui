import { Group, TorusGeometry, Vector3, OctahedronGeometry } from 'three'
import { piece } from './clay.mjs'
import { pt, lattice, fillet, dots } from './turning.mjs'
const tau = Math.PI * 2
const gold = 0xffbd3c,
  cream = 0xfff9f6,
  deep = 0x292449,
  navy = 0x393060,
  pearl = 0xfff2e7

function loop(parent, tone, kind, radius, thick, at, x = 0, n = 32) {
  const part = piece(parent, new TorusGeometry(radius / 300, thick / 300, 8, n), tone, kind)
  part.position.copy(pt(...at))
  part.rotation.x = x
  return part
}

function anchor(parent, at, r, tilt = 0, yaw = 0, roll = 0) {
  const group = new Group()
  group.position.copy(pt(...at))
  group.scale.setScalar(r)
  group.rotation.set(tilt, yaw, roll, 'YXZ')
  parent.add(group)
  const stem = 0xffbf3d
  loop(group, stem, 'gold', 9.4, 3.85, [0, 23, 0])
  fillet(
    group,
    stem,
    'gold',
    [
      [0, -27, 0],
      [0, 0, 0],
      [0, 15, 0],
    ],
    4.5,
    7,
    10,
  )
  fillet(
    group,
    stem,
    'gold',
    [
      [-16, 2.4, 0],
      [0, 2, 0],
      [16, 2.4, 0],
    ],
    3.7,
    8,
    8,
  )
  for (const side of [-1, 1]) {
    dots(group, stem, 'gold', side * 16.4, 2.37, 0, 3.2, 5.44, 4, 0, 0, 0, 10)
    fillet(
      group,
      stem,
      'gold',
      [
        [0, -25, 0],
        [side * 9, -23.6, 0],
        [side * 18, -20.8, 0],
        [side * 24, -15.7, 0],
        [side * 26, -11, 0],
      ],
      4.2,
      12,
      9,
    )
    const tip = piece(
      group,
      lattice(
        [
          [-17.4, 27, 4.5, 2.75],
          [-13.7, 25, 8.8, 4.1],
          [-11.8, 25, 9.4, 4.2],
          [-7.1, 26, 6.8, 3.45],
          [-2.4, 27, 3.9, 2.4],
          [1.1, 28.2, 0.39, 0.28],
        ].map(([dy, x, w, d]) =>
          Array.from({ length: 10 }, (_, i) => {
            const a = (tau * i) / 10
            return pt(side * x + Math.sin(a) * w, dy, Math.cos(a) * d)
          }),
        ),
      ),
      stem,
      'gold',
    )
    tip.rotation.z = -side * 0.063
  }
  dots(group, stem, 'gold', 0, -25.9, 0, 5.58, 5.8, 4.83, 0, 0, 0, 12)
  if (r > 0.5) {
    // Enamel compass set into the gold bridge.
    dots(group, 0xc07b2a, 'gold', 0, 2, 4.3, 6.9, 6.88, 1.9)
    dots(group, 0x1b4168, 'enamel', 0, 2, 5.1, 5.24, 5.24, 1.59)
    const gem = piece(group, new OctahedronGeometry(1, 0), 0x65d5f8, 'glass')
    gem.position.copy(pt(0, 2, 6.49))
    gem.scale.copy(pt(2.86, 4.37, 1.1))
    for (const side of [-1, 1]) {
      dots(group, cream, 'pearl', side * 13, 2.5, 3.49, 1.36, 1.38, 0.81)
      fillet(
        group,
        0xffeca0,
        'gold',
        [
          [side * 3, -25, 4.2],
          [side * 13, -22.6, 4.2],
          [side * 21, -18.7, 4.25],
        ],
        0.49,
        6,
        4,
      )
    }
  }
  return group
}

function brim(hat) {
  // Raised cloth piping sits just below the crown seam. A twin row of
  // short inlaid stitches follows the reverse of the brim as she turns.
  for (const [h, r, d] of [
    [41, 147.4, 151],
    [90, 154.7, 158.7],
  ]) {
    fillet(
      hat,
      h === 41 ? 0xdcd5e5 : 0xfff9fa,
      'cloth',
      Array.from({ length: 56 }, (_, i) => {
        const a = (i * tau) / 56
        return [r * Math.sin(a), h, d * Math.cos(a)]
      }),
      1.25,
      72,
      6,
      true,
    )
  }
  for (let i = -9; i <= 9; i++) {
    const a = i * 0.118
    const seam = []
    for (let j = -1; j <= 1; j++) {
      const b = a + j * 0.035
      seam.push([151.49 * Math.sin(b), 54.5, 156.95 * Math.cos(b)])
    }
    fillet(hat, 0xd4b9ca, 'cloth', seam, 0.47, 2, 5)
  }
  const track = (indices, n, c, k) => {
    const g = lattice(
      indices.map(([h, x, z, center = 0]) =>
        Array.from({ length: n }, (_, j) => {
          const a = (j * tau) / n
          return pt(x * Math.sin(a), h, center + z * Math.cos(a))
        }),
      ),
    )
    piece(hat, g, c, k)
  }
  track(
    [
      [-3, 124, 130],
      [-1, 134, 139],
      [3, 137, 141],
      [27, 139, 145],
      [39, 139, 145],
      [42, 133, 141],
    ],
    52,
    navy,
    'velvet',
  )
  track(
    [
      [31, 131, 137],
      [33, 140, 146],
      [36, 142, 148],
      [39, 146, 150],
      [51, 151, 156],
      [68, 154, 158],
      [89, 155, 159],
      [102, 153, 156],
      [111, 148, 152],
      [118, 140, 145],
      [125, 122, 127],
      [131, 94, 100],
      [134, 52, 56],
      [135, 0.15, 0.2],
    ],
    64,
    cream,
    'cloth',
  )
  track(
    [
      [94.5, 154.1, 158.1],
      [96, 155, 158.76],
      [97.8, 155, 158.8],
      [99.5, 154.2, 158.2],
    ],
    60,
    0xf6eded,
    'cloth',
  )

  // Sweep the peak out from beneath the dark hat band, tapering the
  // projection towards both ears. A hand-rolled edge catches the window.
  const rows = [
    [-0.05, -2],
    [0.66, -3.4],
    [0.97, -4.5],
    [1, -4.2],
    [1.04, -2.35],
    [1.034, -0.5],
    [0.968, 0.59],
    [0.66, 1.37],
    [-0.05, 1.24],
  ]
  const lip = rows.map(([u, h]) =>
    Array.from({ length: 42 }, (_, i) => {
      const a = (i / 41 - 0.5) * 2.7
      const v = Math.max(0.02, Math.cos(a * 1.163))
      const r = 1.3 + u * (4 + 22 * v * v)
      return pt(Math.sin(a) * (135 + r), h - 9.2 * u * v * v, Math.cos(a) * (138 + r))
    }),
  )
  piece(hat, lattice(lip, true, false), deep, 'enamel')
  const seam = lip[4].map((p, i) =>
    p
      .clone()
      .multiplyScalar(300)
      .add(new Vector3(0, 0, 0.63 * Math.sin((Math.PI * i) / 41)))
      .toArray(),
  )
  fillet(hat, 0x716397, 'velvet', seam, 0.98, 42, 6)
  // Two interleaving strands make a twisted cord which remains dimensional
  // on the rear and at the silhouette. This is not a printed yellow stripe.
  for (let sign = 0; sign < 2; sign++) {
    const points = []
    for (let i = 0; i < 233; i++) {
      const a = (tau * i) / 233,
        b = 32 * a + sign * Math.PI
      const radial = Math.cos(b) * 2.74
      points.push([
        (140.7 + radial) * Math.sin(a),
        19 + 2.5 * Math.sin(b) - 1.7 * Math.cos(2 * a),
        (146.1 + radial) * Math.cos(a),
      ])
    }
    fillet(hat, sign ? 0xffbb39 : 0xffc849, 'gold', points, 4.67, 240, 6, true)
  }
  for (const side of [-1, 1]) {
    dots(hat, gold, 'gold', 137.7 * side, 18.8, 38, 6, 10.55, 10, 0.03, -0.184 * side)
  }
}

function bow(head) {
  const knot = new Group()
  knot.position.copy(pt(102, 98, 78))
  knot.rotation.set(-0.16, 0.255, -0.113, 'YXZ')
  head.add(knot)
  // Cross the ribbon over itself in depth, rounding the fold by the outer
  // edge. A stripe goes all the way from clasp, around the loop and back.
  const pattern = [0x302c59, 0x50488e, 0xfff7f9, 0x36316c, 0x464181, 0xf9f4ff, 0x3f3977, 0x302a5c]
  const warp = [-1, -0.93, -0.72, -0.46, 0, 0.28, 0.56, 0.92, 1]
  function loop(dx, dy, len, width, tail = false) {
    const rail = tail
      ? [
          [0, 9, -8],
          [15, 18, -10],
          [36, 21, -11],
          [51, 20, -18],
          [61, 17, -25],
          [65, 14, -30],
        ]
      : [
          [0, 8, -2],
          [7, 11, 3],
          [16, 17, 6],
          [29, 22, 8],
          [39, 24, 6],
          [44, 24, 3],
          [47, 23, -2],
          [48, 22, -8],
          [47, 22, -15],
          [44, 21, -22],
          [37, 20, -26],
          [26, 17, -26],
          [17, 12, -23],
          [6, 7, -14],
        ]
    const grid = rail.map(([u, w, z]) =>
      warp.map((t) => {
        const v = t * w * width
        const s = u * len
        return pt(s * dx - v * dy, s * dy + v * dx, z + w * 0.081 * (1 - t * t) + Math.sin(t * 4.6) * 1.7)
      }),
    )
    const mesh = lattice(grid, false, false)
    const smooth = mesh.attributes.normal
    for (let j = 0; j < pattern.length; j++) {
      const g = lattice(
        grid.map((row) => [row[j], row[j + 1]]),
        false,
        false,
      )
      for (let k = 0; k < grid.length; k++) {
        for (let h = 0; h <= 1; h++) {
          const index = k * warp.length + j + h
          g.attributes.normal.setXYZ(2 * k + h, smooth.getX(index), smooth.getY(index), smooth.getZ(index))
        }
      }
      piece(knot, g, pattern[j], 'velvet')
    }
  }
  loop(-0.558, 0.829, 1.04, 1)
  loop(0.946, 0.324, 0.98, 0.97)
  loop(0.531, -0.847, 1, 0.87, true)
  for (let j = -2; j <= 2; j++) {
    const a = j * 0.392
    dots(
      knot,
      gold,
      'gold',
      10 * Math.sin(a),
      9 * Math.cos(a),
      12 - 1.7 * Math.abs(j),
      5.18,
      13.12,
      4.88,
      -a,
      0.047,
      0,
      16,
    )
  }
  for (let j = -2; j <= 2; j++) {
    const a = j * 0.392
    fillet(
      knot,
      0xffe99b,
      'gold',
      [
        [0.7, 2, 16.72],
        [12 * Math.sin(a), 13 * Math.cos(a), 17 - 0.97 * Math.abs(j)],
        [19 * Math.sin(a), 19 * Math.cos(a), 15.16 - 1.37 * Math.abs(j)],
      ],
      0.72,
      8,
      5,
    )
  }
  dots(knot, 0x65b7fc, 'glass', 1, -1, 16, 4.86, 4.79, 3.73)
  for (let j = 0; j < 3; j++)
    dots(knot, pearl, 'pearl', -20 + j * 11, -5 - j * 5.7, 13 + j * 1.3, 7.36, 7.16, 7.48, 0, 0, 0, 16)
}
export function headdress(head) {
  const hat = new Group()
  head.add(hat)
  hat.position.copy(pt(-7, 34, -44))
  hat.rotation.set(-0.622, -0.025, 0.122, 'ZXY')
  brim(hat)
  anchor(hat, [0, 61, 159], 1.142, 0.084)
  bow(head)
  for (const side of [-1, 1]) {
    const x = side * 78
    dots(head, gold, 'gold', x, -52, 43, 5.3, 5.8, 5.12, 0, 0, 0, 12)
    fillet(
      head,
      gold,
      'gold',
      [
        [x, -52, 43],
        [x, -59, 46],
        [x, -65, 46],
      ],
      1.5,
      4,
      6,
    )
    const earring = new Group()
    earring.name = side < 0 ? 'dropL' : 'dropR'
    earring.position.copy(pt(x, -55, 45))
    head.add(earring)
    loop(earring, 0xfad36d, 'gold', 3.2, 1.3, [0, -2.6, 1], 0, 12).rotation.y = Math.PI / 2
    anchor(earring, [0, -21, 1], 0.444, 0, side * 0.11, -0.094 * side)
    dots(head, 0x5babf9, 'glass', x, -52, 48, 3.1, 3.3, 1.6, 0, 0, 0, 12)
  }
}
