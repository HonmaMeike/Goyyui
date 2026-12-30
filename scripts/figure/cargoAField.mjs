import {
  at,
  box,
  cut,
  disc,
  drum,
  line,
  orb,
  ring,
  rod,
  row,
  sides,
  spin,
  star,
  tau,
  brass,
  cream,
  dark,
  flame,
  gold,
  ice,
  iron,
  ivory,
  navy,
  oak,
  pink,
  red,
  steel,
} from './cargoALab.mjs'
import { snow } from './cargoATown.mjs'

export function pup(holder) {
  const g = at(holder, 0, 0, 0, -0.41)
  const fur = 0xfff3e6,
    stone = 0x9d8c94
  spin(
    g,
    fur,
    [
      [-177, 19, 16],
      [-156, 52, 48],
      [-130, 77, 70],
      [-92, 102, 89],
      [-42, 116, 96],
      [-4, 119, 97],
      [30, 111, 91],
      [68, 87, 71],
      [91, 53, 48],
    ],
    25,
    'cloth',
  )
  orb(g, ivory, 0, 80, 0, 128, 109, 103, 24, 'cloth')
  for (const s of sides) {
    const fin = orb(g, fur, 98 * s, 0, 49, 41, 75, 32, 14, 'cloth')
    fin.rotation.z = s * 0.71
    orb(g, ivory, 30 * s, -181, 2, 37, 76, 24, 14, 'cloth').rotation.z = s * 0.39
    for (let i = 0; i < 2; i++)
      line(
        g,
        stone,
        [
          [27 * s, -168, 23],
          [(29 + 11 * i) * s, -209, 24],
          [(39 + i * 15) * s, -232, 14],
        ],
        1.8,
        6,
      )
    line(
      g,
      dark,
      [
        [s * 43, 91, 96],
        [s * 55, 101, 92],
        [s * 68, 102, 86],
        [s * 77, 96, 79],
      ],
      5,
      11,
    )
    orb(g, pink, 69 * s, 70, 86, 16, 8, 4)
    orb(g, fur, 15 * s, 69, 103, 25, 17, 9, 12, 'cloth')
    line(
      g,
      dark,
      [
        [0, 75, 113],
        [10 * s, 64, 114],
        [20 * s, 65, 113],
      ],
      2.8,
      8,
    )
    for (let i = 0; i < 3; i++) {
      orb(g, stone, (24 + i * 6) * s, 69 - (i % 2) * 6, 110, 2, 2, 2, 6)
      line(
        g,
        iron,
        [
          [s * 36, 73 - 6 * i, 102],
          [s * 61, 74 - 11 * i, 102],
          [s * 89, 76 - 17 * i, 95],
        ],
        1.4,
        6,
        5,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = 0.73 + i * 0.25,
        y = -75 + (i % 3) * 23
      const stem = at(g, 0, y, 0, 0, s * a)
      orb(stem, i % 2 ? 0xcebdc0 : 0xb4a5ab, 0, 0, 97 + 9 * Math.sin(a) ** 2, 7 + i * 0.7, 8, 6, 7, 'cloth')
    }
  }
  orb(g, dark, 0, 82, 113, 13, 8, 5)
  orb(g, ivory, -4, 85, 117, 3)
  orb(g, 0xfd8b71, 0, 53, 107, 8, 9, 6)
}

export function vane(g) {
  const mast = at(g, 6, 4, 0, -0.204)
  drum(mast, iron, 0, 0, 0, 11, 440)
  drum(mast, gold, 0, -92, 0, 21, 195)
  drum(mast, dark, 0, -94, 0, 23, 129)
  rod(mast, steel, [0, -95, 0], [-79, -95, 0], 13)
  for (let i = -3; i <= 3; i++) drum(mast, brass, 0, -94 + i * 16, 0, 24, 7, 2, 10)
  for (const y of [-181, 8, 81, 200]) drum(mast, steel, 0, y, 0, 20, 20)
  orb(mast, gold, 0, 223, 0, 17)
  const wind = at(mast, 17, 163, 0, -1.6)
  spin(
    wind,
    red,
    [
      [-7, 39],
      [-3, 44],
      [11, 45],
      [42, 38],
      [73, 32],
      [95, 26],
      [119, 22],
      [147, 19],
    ],
    18,
  )
  for (const [y, r] of [
    [36, 41],
    [92, 29],
  ])
    spin(
      wind,
      ivory,
      [
        [y - 14, r + 3],
        [y, r + 1],
        [y + 14, r - 2],
      ],
      18,
    )
  ring(wind, brass, 0, -5, 0, 42, 4).rotation.x = Math.PI / 2
  drum(wind, 0x973238, 0, 147, 0, 17, 4, 1)
  // The mast is authored in millimetres. Keep the moving joint in metres
  // like the rest of the skeleton and restore the drawing grid below it.
  const hub = at(mast, 0, 101, 0, 0, -0.29)
  hub.name = 'anemometer'
  hub.scale.setScalar(1000)
  const axle = at(hub)
  axle.scale.setScalar(0.001)
  for (let i = 0; i < 3; i++) {
    const cup = at(axle, 0, 0, 0, 0, (i * tau) / 3)
    rod(cup, iron, [0, 0, 0], [97, 0, 0], 6)
    const head = at(cup, 97, 0, 0, 0, 0, 1.57)
    spin(
      head,
      iron,
      [
        [-25, 3],
        [-19, 21],
        [-9, 28],
        [0, 30],
        [3, 29],
        [0, 24],
        [-12, 15],
        [-16, 3],
      ],
      14,
    )
    drum(head, steel, 0, 0, 0, 31, 5, 1)
  }
  orb(axle, iron, 0, 0, 0, 20)
  // The portable weather readout clips directly to the handle.
  const panel = at(g, -86, -109, 0, -0.11)
  box(panel, steel, 0, 0, 0, 155, 107, 62, 14)
  box(panel, navy, 0, 0, 31, 137, 92, 12, 11)
  box(panel, 0x2898be, 0, 0, 37, 126, 81, 9, 10)
  for (const [x, y, r] of [
    [-21, 6, 12],
    [0, 15, 19],
    [20, 6, 12],
  ])
    disc(panel, ice, x, y, 43, r, 6)
  box(panel, ice, 0, 4, 45, 48, 17, 4)
  for (const x of [-18, 0, 18]) rod(panel, ice, [x, -15, 44], [x - 5, -28, 44], 3, 6)
}

export function shield(g) {
  const profile = [
    [0, 219],
    [84, 175],
    [179, 132],
    [175, -7],
    [148, -87],
    [89, -163],
    [0, -227],
    [-89, -163],
    [-148, -87],
    [-175, -7],
    [-179, 132],
    [-84, 175],
  ]
  for (const [scale, c, z, h] of [
    [1, brass, 0, 56],
    [0.98, gold, 28, 17],
    [0.92, navy, 38, 12],
    [0.91, ivory, 42, 11],
    [0.86, steel, 50, 9],
    [0.836, 0xebeafa, 56, 9],
  ]) {
    cut(
      g,
      c,
      profile.map(([x, y]) => [x * scale, y * scale]),
      z,
      h,
      0.026,
    )
  }
  for (const s of sides) {
    for (const [x, y] of [
      [46, 141],
      [132, 93],
      [127, -13],
      [80, -101],
    ])
      orb(g, iron, x * s, y, 61, 7, 7, 5, 8)
    line(
      g,
      brass,
      [
        [0, -161, 63],
        [60 * s, -107, 63],
        [106 * s, -37, 63],
      ],
      4,
      15,
    )
    for (let i = 0; i < 5; i++) {
      const a = (i + 0.5) / 5
      orb(g, gold, s * (18 + 87 * a), -144 + 99 * a, 68, 7, 16, 4, 9).rotation.z = -s * (i % 2 ? 0.2 : 1.12)
    }
    box(g, oak, s * 141, -9, -32, 45, 159, 34, 14)
    for (const y of [-52, 38]) disc(g, brass, s * 141, y, -54, 11)
  }
  for (const [c, w, z] of [
    [brass, 10, 62],
    [gold, 7, 70],
  ]) {
    snow(at(g, 0, 27, 0), 107, z, c, w)
  }
  disc(g, gold, 0, 25, 75, 25, 14, 4, 6)
  disc(g, ice, 0, 25, 84, 15, 10, 2, 6)
  star(g, gold, 0, -142, 72, 25)
}

export function aurora(g) {
  const violet = 0x44318e
  spin(
    g,
    navy,
    [
      [-140, 125, 74],
      [-119, 133, 82],
      [-75, 139, 87],
      [72, 134, 86],
      [109, 132, 73],
      [126, 109, 65],
    ],
    24,
  )
  spin(
    g,
    violet,
    [
      [-128, 138, 89],
      [27, 152, 96],
      [93, 146, 93],
      [116, 133, 83],
    ],
    26,
    'glass',
  )
  for (const s of sides) {
    const rim = drum(g, gold, 0, s * 125, 0, 145, 18, 5, 24)
    rim.scale.z = 0.649
  }
  drum(g, iron, 0, 142, 0, 143, 25, 6, 22).scale.z = 0.64
  drum(g, steel, 0, 157, 0, 137, 11, 3, 22).scale.z = 0.64
  drum(g, gold, 0, 166, 0, 60, 13).scale.z = 0.77
  const loopHandle = ring(g, brass, 0, 169, 0, 42, 7)
  loopHandle.scale.y = 0.74
  for (const d of [0, Math.PI]) {
    const f = at(g, 0, 0, 0, 0, d)
    const surface = (x, y, k = 0) => [x, y, 96 * Math.sqrt(1 - (x / 152) ** 2) + k]
    // Undulating curtains cross the glass, above a skyline of tiny pines.
    for (let i = 0; i < 10; i++) {
      const t = i / 9
      const band = row(29, (j) => {
        const u = j / 28
        const y = 24 * Math.sin(u * 8) + 13 * Math.sin(u * 13) + 12 * u
        const h = 33 + 22 * Math.sin(u * 7 + 1)
        return surface(u * 248 - 124 + 6 * t, y + h * t, 5 - 3 * t)
      })
      const colors = [
        0x33c6e7, 0x64fcf6, 0x8efde6, 0x79fdda, 0x5aeccd, 0x4ae6ef, 0x5bd7ff, 0x6bc2ff, 0x829cff, 0x9383fe,
      ]
      line(f, colors[i], band, (q) => 3.6 + 2 * Math.sin(q * 7 + 1), 36, 5)
    }
    for (let i = 0; i < 12; i++) {
      const x = i * 19 - 103,
        y = -81 + 8 * Math.sin(i * 2)
      const z = surface(x, y, 5)[2]
      const h = 53 + 18 * Math.sin(i * 14)
      cut(
        f,
        0x102846,
        [
          [-15, -26],
          [-9, 1],
          [-13, 1],
          [-6, 18],
          [-10, 18],
          [0, h],
          [10, 18],
          [6, 18],
          [13, 1],
          [9, 1],
          [15, -26],
        ],
        0,
        6,
      ).position.set(x, y, z)
    }
    line(
      f,
      ice,
      row(13, (i) => surface((i - 6) * 18, -102 + 7 * Math.cos(i * 0.8), 10)),
      8,
      16,
      7,
    )
    for (let i = 0; i < 7; i++) {
      const [x, y, z] = surface(i * 31 - 93, 88 + 13 * Math.cos(i * 2), 5)
      if (i % 3 === 0) star(f, ice, x, y, z, 9, 5, 4)
      else orb(f, ivory, x, y, z, 3, 3, 3, 6)
    }
  }
}

export function mallet(holder) {
  const g = at(holder, 0, 0, 0, 1.095)
  drum(g, iron, 0, 30, 0, 26, 391)
  for (const [y, h, r, c] of [
    [-151, 26, 32, gold],
    [-84, 103, 28, dark],
    [6, 23, 31, gold],
    [58, 38, 32, brass],
    [109, 29, 34, gold],
  ]) {
    drum(g, c, 0, y, 0, r, h)
  }
  for (let i = -3; i < 4; i++) drum(g, oak, 0, -84 + i * 14, 0, 29, 5, 1, 10)
  const head = at(g, 0, 189)
  box(head, iron, 0, 0, 0, 230, 113, 105, 15)
  for (const s of sides) {
    box(head, steel, 104 * s, 0, 0, 71, 144, 123, 12)
    box(head, iron, 115 * s, 0, 62, 36, 98, 6, 7)
    for (const y of [-32, 32]) disc(head, steel, 114 * s, y, 68, 7)
    for (const y of [-28, 0, 28]) box(head, iron, 140 * s, y, 0, 5, 11, 90, 2)
    box(head, brass, 76 * s, 0, 0, 9, 144, 121, 3)
    box(head, cream, 76 * s, 0, 62, 3, 94, 3, 1)
  }
  disc(head, iron, 0, 0, -56, 41, 14)
  star(head, gold, 0, 0, -66, 32)
  box(head, brass, 0, 0, 47, 144, 108, 23, 8)
  box(head, 0xff581e, 0, 0, 61, 126, 94, 12, 8)
  star(head, gold, 0, 0, 71, 54, 10, 8)
  disc(head, cream, 0, 0, 78, 27, 9)
  disc(head, flame, 0, 0, 84, 17, 5)
  for (const s of sides) for (const y of [-29, 29]) orb(head, cream, s * 48, y, 70, 5, 5, 5, 7)
}

export function spade(holder) {
  // A small, angular lump of coal on the other glove, in the same hand rig.
  const coal = at(holder, 466, 175, 0)
  for (let i = 0; i < 11; i++) {
    const a = (tau * i) / 11
    const r = i === 0 ? 0 : 49
    orb(
      coal,
      i % 3 ? 0x292536 : 0x493547,
      r * Math.cos(a),
      (i % 4) * 11,
      r * Math.sin(a),
      i === 0 ? 60 : 34,
      39,
      i === 0 ? 56 : 31,
      5,
      'leather',
    ).rotation.z = i * 1.55
  }
  const g = at(holder, 0, 106, 0, 0.136)
  drum(g, oak, 0, -65, 0, 21, 324)
  rod(g, 0xdf9451, [0, -198, 18], [0, 69, 18], 6)
  for (const y of [68, -180]) drum(g, brass, 0, y, 0, 25, 24)
  line(
    g,
    iron,
    [
      [0, 70, 0],
      [-51, 109, 0],
      [-60, 154, 0],
      [0, 158, 0],
      [60, 154, 0],
      [51, 109, 0],
      [0, 70, 0],
    ],
    13,
    25,
    8,
  )
  rod(g, dark, [-58, 158, 0], [58, 158, 0], 16)
  for (const s of sides) {
    disc(g, gold, 56 * s, 145, 9, 7)
    line(
      g,
      cream,
      [
        [10 * s, 49, 17],
        [10 * s, -33, 17],
        [9 * s, -129, 18],
      ],
      2.5,
      8,
    )
    drum(g, iron, 0, s * 73 - 50, 0, 22, 10)
  }
  const blade = [
    [-97, -160],
    [97, -160],
    [96, -227],
    [79, -268],
    [55, -296],
    [25, -317],
    [0, -328],
    [-25, -317],
    [-55, -296],
    [-79, -268],
    [-96, -227],
  ]
  cut(g, steel, blade, 0, 31, 0.11)
  cut(
    g,
    iron,
    blade.map(([x, y]) => [x * 0.91, -224 + (y + 224) * 0.91]),
    17,
    10,
    0.17,
  )
  rod(g, steel, [0, -160, 18], [0, -266, 24], 10)
  for (const s of sides) {
    line(
      g,
      steel,
      [
        [s * 74, -176, 24],
        [s * 71, -219, 24],
        [s * 58, -255, 22],
        [s * 22, -291, 23],
      ],
      4,
      14,
    )
    disc(g, steel, s * 20, -179, 25, 8)
    disc(g, iron, s * 20, -179, 30, 4)
  }
  for (const s of sides) rod(g, steel, [s * 91, -154, 13], [s * 24, -154, 13], 9)
  // Small faceted chunks of coal, held in the scoop by the curved tip.
  for (let i = 0; i < 12; i++) {
    const a = i * 2.38,
      r = 52 * Math.sqrt(i / 12),
      x = r * Math.cos(a),
      y = -251 + r * Math.sin(a)
    const m = orb(g, i % 3 ? dark : 0x4d455f, x, y, 31 + 7 * Math.cos(i), 17 + (i % 4), 17, 16, 5, 'sole')
    m.material.flatShading = true
    m.rotation.set(i, 0.61 * i, 1.2 * i)
  }
}

export function welder(holder) {
  const g = at(holder, -21, 0, 0, -0.414)
  drum(g, brass, 0, 0, 0, 28, 233)
  drum(g, iron, 0, 0, 0, 32, 139)
  for (let i = -3; i <= 3; i++) drum(g, dark, 0, 15 * i, 0, 34, 8, 2, 12)
  for (const s of sides) {
    drum(g, gold, 0, 80 * s, 0, 38, 22, 5, 8)
    drum(g, steel, 0, 103 * s, 0, 31, 16, 4, 8)
  }
  rod(g, brass, [0, 97, 0], [0, 143, 0], 18)
  line(
    g,
    gold,
    [
      [0, 141, 0],
      [2, 165, 0],
      [18, 189, 0],
      [38, 196, 0],
      [104, 196, 0],
    ],
    12,
    17,
    8,
  )
  rod(g, iron, [84, 196, 0], [124, 196, 0], 18)
  rod(g, steel, [119, 196, 0], [144, 196, 0], 13)
  const tip = at(g, 141, 196, 0, -Math.PI / 2)
  spin(
    tip,
    flame,
    [
      [0, 11],
      [32, 15],
      [64, 5],
      [79, 1],
    ],
    12,
  )
  spin(
    tip,
    cream,
    [
      [0, 8],
      [23, 11],
      [53, 1],
    ],
    10,
  ).position.z = 6
  rod(g, gold, [0, -110, 0], [0, -146, 0], 16)
  line(
    g,
    dark,
    [
      [0, -133, 0],
      [0, -168, 0],
      [-24, -195, 0],
      [-105, -191, 0],
      [-149, -116, 0],
      [-148, -54, -1],
    ],
    13,
    25,
    8,
  )
  const tank = at(g, -150, 1, 0, 0.186)
  spin(
    tank,
    0x916886,
    [
      [-87, 13],
      [-84, 34],
      [-76, 42],
      [48, 42],
      [57, 39],
      [68, 19],
      [78, 16],
    ],
    16,
  )
  drum(tank, brass, 0, 0, 0, 44, 38)
  drum(tank, gold, 0, 87, 0, 24, 25)
  rod(tank, iron, [-24, 97, 0], [24, 97, 0], 6)
  disc(tank, gold, 0, 88, 14, 20, 13)
  disc(tank, ivory, 0, 88, 22, 15, 5)
  rod(tank, red, [0, 88, 26], [7, 97, 26], 2)
  star(tank, cream, 0, 0, 46, 14, 5, 4)
  for (const s of sides) {
    drum(tank, iron, 0, 48 * s, 0, 44, 13)
    drum(tank, steel, 0, 48 * s, 0, 45, 6, 2)
    disc(g, steel, 22 * s, 88, 18, 6)
  }
  drum(g, iron, 0, -128, 0, 20, 11)
}
