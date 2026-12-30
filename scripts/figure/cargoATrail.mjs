import * as T from 'three'
import { piece } from './clay.mjs'
import {
  at,
  box,
  cut,
  disc,
  drum,
  line,
  loop,
  orb,
  ring,
  rod,
  row,
  sides,
  spin,
  star,
  smile,
  brass,
  cream,
  dark,
  flame,
  gold,
  iron,
  ivory,
  oak,
  pink,
  red,
  steel,
} from './cargoALab.mjs'
import { lantern } from './cargoATown.mjs'

export const beacon = (g) => lantern(g, true)

export function buoy(g) {
  ring(g, red, 0, 0, 0, 147, 58, 52, 18)
  for (let i = 0; i < 4; i++) {
    const stripe = piece(g, new T.TorusGeometry(147, 59.5, 18, 10, 0.723), cream, 'enamel')
    stripe.rotation.z = (i * Math.PI) / 2 + 0.418
    for (const d of [0.413, 1.143]) {
      const seam = piece(g, new T.TorusGeometry(147, 60, 16, 2, 0.027), 0xf8cc87, 'leather')
      seam.rotation.z = (i * Math.PI) / 2 + d
    }
    const tie = at(g, 0, 0, 0, (i * Math.PI) / 2 + 0.785)
    for (const y of [-11, 0, 11]) {
      const knot = ring(tie, y === 0 ? gold : brass, 148, y, 0, 65, 6, 18)
      knot.rotation.x = Math.PI / 2
    }
  }
  for (const s of sides) {
    const path = loop(200, (a) => {
      const r = 214 + 8 * Math.cos(a * 4) + 5 * s * Math.cos(a * 53)
      return [r * Math.sin(a), r * Math.cos(a), 5 * s * Math.sin(a * 53)]
    })
    line(g, s > 0 ? 0xf0bd72 : cream, path, 6, 264, 5, true, 'cloth')
  }
}

export function octopus(g) {
  const skin = 0xffbc16,
    light = 0xffdd45
  // Curl each arm around a separate axis. The small discs follow the
  // inside of each coil and turn up towards the viewer at the tip.
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const arm = at(
        g,
        s * (56 - i * 7),
        -13,
        [-58, -16, 12, 47][i],
        s * (1.52 - i * 0.421),
        s * (0.48 - i * 0.26),
      )
      const l = 113 + i * 6
      const path = [
        [0, 0, 0],
        [s * 18, -39, 6],
        [s * 10, -l + 38, 12],
        [s * 17, -l, 22],
        [s * 49, -l - 16, 26],
        [s * 68, -l + 1, 30],
        [s * 61, -l + 18, 29],
        [s * 49, -l + 19, 26],
      ]
      line(arm, i % 2 ? skin : 0xffab15, path, (t) => 31 - 14 * t - 16 * t ** 6, 28, 10)
      for (let j = 0; j < 4; j++) {
        orb(arm, cream, s * (14 - j), -42 - j * 18, 35 + j, 6 - j * 0.49, 6 - j * 0.49, 3, 6)
      }
    }
  }
  orb(g, light, 0, 58, 0, 134, 121, 110, 24)
  smile(g, 0, 60, 107, 1.47)
  for (const s of sides) {
    orb(g, pink, 57 * s, 45, 98, 15, 7, 5)
    orb(g, ivory, -36 + s * 14, 146, 69 - s * 6, 9, 5, 6).rotation.z = 0.49
  }
}

export function sextant(g) {
  const sweep = (r, start, end, count = 25, z = 0) =>
    row(count, (i) => {
      const a = start + ((end - start) * i) / (count - 1)
      return [r * Math.sin(a), 118 - r * Math.cos(a), z]
    })
  // An ivory scale between two rolled brass rims. Longer ticks denote
  // the main divisions and the index arm pivots above the scale.
  const frame = [...sweep(263, -0.79, 0.79), ...sweep(218, 0.79, -0.79)].map(([x, y]) => [x, y])
  cut(g, brass, frame, 0, 44, 0.024)
  cut(g, cream, frame, 24, 7, 0.023)
  for (const r of [213, 268]) {
    line(g, gold, sweep(r, -0.81, 0.81, 27, 20), 9, 32, 7)
    line(g, brass, sweep(r, -0.802, 0.802, 27, -20), 6, 30, 6)
  }
  for (let i = -15; i <= 15; i++) {
    const a = i * 0.05
    const point = (r) => [r * Math.sin(a), 118 - r * Math.cos(a), 30]
    rod(g, i % 5 === 0 ? red : oak, point(251), point(i % 5 === 0 ? 222 : 237), i % 5 === 0 ? 3 : 1.8, 5)
  }
  for (const s of sides) {
    const h = at(g, 0, 118, 0, s * 0.777)
    box(h, brass, 0, -121, 0, 40, 261, 38, 10)
    box(h, gold, 0, -121, 18, 30, 248, 10, 9)
    box(h, 0x713784, 0, -141, 26, 11, 125, 5)
    disc(h, brass, 0, -237, 24, 21, 10)
    disc(h, gold, 0, -237, 32, 9, 7)
  }
  line(g, gold, sweep(159, -0.73, 0.73, 21), 9, 24, 8)
  const arm = at(g, 0, 118, 41, 0.097)
  box(arm, gold, 0, -121, 0, 23, 263, 14, 8)
  cut(
    arm,
    red,
    [
      [-9, -221],
      [0, -247],
      [9, -221],
    ],
    12,
    6,
  )
  disc(g, brass, 0, 118, 11, 43, 95, 7)
  ring(g, gold, 0, 118, 64, 31, 8)
  disc(g, 0x8b3fc0, 0, 118, 64, 23, 12)
  star(g, cream, 0, 118, 75, 17, 6)
  ring(g, gold, 0, 179, 0, 22, 7)
  const scope = at(g, 106, 79, 9, -Math.PI / 2, -0.25)
  drum(scope, oak, 0, 0, 0, 26, 135)
  for (const [y, r, h] of [
    [-66, 32, 18],
    [-28, 29, 9],
    [20, 32, 14],
    [66, 36, 25],
  ])
    drum(scope, gold, 0, y, 0, r, h)
  disc(g, brass, -93, 49, 18, 33, 26)
  disc(g, 0x8e3ad9, -93, 49, 36, 21, 14)
  ring(g, gold, -93, 49, 41, 22, 5)
}

export function pick(holder) {
  const g = at(holder, 0, -56, 0, -0.389)
  drum(g, gold, 0, 17, 0, 23, 423)
  box(g, flame, 0, 6, 18, 18, 368, 10, 7)
  drum(g, iron, 0, -174, 0, 36, 51)
  drum(g, dark, 0, -194, 0, 39, 16)
  disc(g, steel, 0, -171, 35, 12, 6)
  const blade = [
    [-175, 122],
    [-152, 159],
    [-105, 192],
    [-49, 211],
    [14, 218],
    [73, 210],
    [125, 189],
    [159, 161],
    [177, 127],
    [132, 153],
    [78, 166],
    [21, 172],
    [-35, 171],
    [-87, 163],
    [-134, 145],
  ]
  cut(g, iron, blade, 0, 49, 0.038)
  cut(
    g,
    steel,
    blade.map(([x, y]) => [x * 0.94, y * 0.79 + 44]),
    22,
    13,
    0.04,
  )
  box(g, dark, 0, 199, 0, 86, 74, 67, 9)
  box(g, steel, 0, 202, 34, 72, 57, 10, 9)
  disc(g, iron, 0, 201, 46, 19, 12, 3, 6)
  disc(g, gold, 0, 201, 54, 10, 4, 1, 6)
  for (const s of sides) {
    drum(g, iron, 0, s * 85, 0, 26, 14)
    drum(g, brass, 0, s * 99, 0, 26, 9)
    line(
      g,
      cream,
      [
        [s * 52, 206, 28],
        [s * 88, 196, 28],
        [s * 133, 170, 28],
      ],
      2.4,
      10,
    )
    disc(g, iron, 24 * s, 201, 40, 4, 6, 1, 8)
    for (let i = 0; i < 3; i++)
      box(g, dark, s * (53 + 15 * i), 185 - i * 3, 29, 6, 18, 5, 1).rotation.z = -s * 0.25
  }
}

export function dish(g) {
  for (const s of sides) {
    rod(g, iron, [0, 48, -47], [s * 99, -184, 1], 13)
    rod(g, steel, [s * 82, -137, -7], [s * 101, -181, 1], 17)
    rod(g, dark, [s * 102, -186, 1], [s * 108, -202, 2], 21)
  }
  rod(g, dark, [0, 70, -68], [0, -178, -78], 14)
  drum(g, brass, 0, -91, 0, 37, 31).scale.x = 2.1
  const d = at(g, 0, 54, 0, -0.27, 0.57, 1.058)
  spin(
    d,
    iron,
    [
      [-87, 41],
      [-78, 72],
      [-49, 128],
      [-23, 153],
      [-8, 161],
      [1, 162],
    ],
    28,
    'enamel',
    true,
  )
  spin(
    d,
    steel,
    [
      [0, 163],
      [8, 166],
      [11, 163],
      [10, 152],
      [-13, 120],
      [-37, 64],
      [-44, 22],
    ],
    32,
    'pearl',
    true,
  )
  for (let i = 0; i < 8; i++) {
    const arm = at(d, 0, 0, 0, 0, (i * Math.PI) / 4)
    line(
      arm,
      ivory,
      [
        [0, -45, 20],
        [0, -37, 63],
        [0, -17, 108],
        [0, 8, 154],
      ],
      3,
      9,
      5,
    )
  }
  for (const [r, y] of [
    [38, -38],
    [100, -19],
    [155, 7],
  ])
    ring(d, 0x958cac, 0, y, 0, r, 2.5, 26).rotation.x = Math.PI / 2
  for (let i = 0; i < 4; i++) {
    const pin = at(d, 0, 0, 0, 0, (i * Math.PI) / 2 + 0.38)
    orb(pin, gold, 159, 13, 0, 6)
  }
  const rim = ring(d, 0x85729d, 0, 7, 0, 164, 6, 32)
  rim.rotation.x = Math.PI / 2
  drum(d, iron, 0, -31, 0, 33, 46)
  drum(d, steel, 0, -6, 0, 23, 19)
  rod(d, iron, [0, 0, 0], [0, 123, 0], 9)
  drum(d, brass, 0, 113, 0, 18, 21)
  orb(d, gold, 0, 135, 0, 26, 28, 26, 13)
}

export function rope(g) {
  const hook = (g, x, y, a) => {
    const f = at(g, x, y, 53, a)
    line(
      f,
      steel,
      [
        [-22, 29, 0],
        [-29, 0, 0],
        [-24, -39, 0],
        [-9, -56, 0],
        [12, -56, 0],
        [26, -42, 0],
        [28, 29, 0],
        [10, 54, 0],
        [-10, 54, 0],
        [-22, 29, 0],
      ],
      10,
      32,
      7,
      true,
    )
    rod(f, iron, [-26, -10, 0], [-25, 25, 0], 12)
    rod(f, gold, [-26, -4, 0], [-25, 14, 0], 13)
  }
  for (let i = 0; i < 4; i++) {
    const f = at(g, 12 * i - 20, 7 * i - 14, 13 * i - 25, -0.21 + 0.062 * i)
    const loopPath = loop(42, (a) => [106 * Math.sin(a), 147 * Math.cos(a), 10 * Math.sin(a * 2)])
    line(f, i % 2 ? 0xdd6320 : 0xff9021, loopPath, 18, 58, 9, true, 'cloth')
    const stitch = loop(176, (a) => [
      (106 + 17 * Math.cos(a * 26)) * Math.sin(a),
      (147 + 17 * Math.cos(a * 26)) * Math.cos(a),
      10 * Math.sin(a * 2) + 17 * Math.sin(a * 26),
    ])
    line(f, 0xffc64f, stitch, 3.5, 160, 5, true, 'cloth')
  }
  const tie = at(g, 0, 140, 0, Math.PI / 2)
  for (let i = 0; i < 6; i++)
    ring(tie, i === 2 ? gold : iron, 0, 13 * i - 32, 0, 42, 9, 18).rotation.x = Math.PI / 2
  line(
    g,
    brass,
    [
      [108, -67, 10],
      [116, -58, 42],
      [97, -65, 56],
      [76, -74, 43],
      [92, -84, 14],
    ],
    8,
    16,
    6,
    true,
  )
  line(
    g,
    brass,
    [
      [-64, -109, 12],
      [-59, -102, 49],
      [-43, -108, 59],
      [-32, -124, 55],
      [-49, -134, 13],
    ],
    8,
    16,
    6,
    true,
  )
  hook(g, 92, -108, -0.22)
  hook(g, -46, -148, -0.18)
}
