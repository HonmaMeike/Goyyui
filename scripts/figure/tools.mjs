import { bead, cord, gilt, lathe, midnight, ring, seal, set, sides, star, white } from './jewels.mjs'
const steel = 0xa9bbda,
  teal = 0x257388,
  brass = 0xbc7438

// Hand tools are authored from the gripping point. The tray and field
// guide are supported by both hands and pivot about their centre.
function hammer(parent) {
  lathe(
    parent,
    0x663838,
    [
      [-54, 1],
      [-53, 10],
      [-48, 12],
      [-43, 10],
      [44, 9],
      [56, 12],
      [67, 8],
    ],
    'leather',
    16,
  )
  for (const y of [-45, 31, 42]) ring(parent, gilt, 0, y, 0, 10.2, 2.1, 'gold', 16, 0, Math.PI / 2)
  const head = set(parent, 0, 76, 0, 0, 0, Math.PI / 2)
  lathe(
    head,
    midnight,
    [
      [-51, 1],
      [-50, 24],
      [-47, 27],
      [-39, 27],
      [-34, 20],
      [-25, 22],
      [24, 22],
      [34, 21],
      [39, 27],
      [45, 27],
      [50, 22],
      [50, 1],
    ],
    'leather',
    20,
  )
  for (const s of sides) {
    lathe(
      set(head, 0, 34 * s, 0, s === 1 ? 0 : Math.PI),
      steel,
      [
        [-9, 22],
        [-7, 24],
        [-2, 24],
        [0, 21],
        [4, 21],
      ],
      'pearl',
      20,
    )
    ring(head, gilt, 0, s * 19, 0, 22, 2, 'gold', 20, 0, Math.PI / 2)
    bead(head, gilt, 21 * s, 0, 0, 2, 9, 9, 'gold')
  }
}

function spoon(parent) {
  lathe(
    parent,
    teal,
    [
      [-35, 1],
      [-32, 8],
      [-27, 9],
      [3, 7],
      [24, 6],
      [26, 2],
    ],
    'enamel',
    12,
  )
  ring(parent, gilt, 0, 21, 0, 6, 1.8, 'gold', 16, 0, Math.PI / 2)
  lathe(
    parent,
    steel,
    [
      [22, 4],
      [87, 3],
      [98, 10],
    ],
    'pearl',
    12,
  )
  bead(parent, steel, 0, 109, 0, 16, 23, 6, 'pearl', 0, 0, 0.17, 18)
  bead(parent, 0xffbe4e, 0, 110, 6, 12, 14, 7, 'velvet')
  bead(parent, 0xfd8852, 3, 110, 11, 7, 6, 5, 'velvet')
}

function tray(parent) {
  lathe(
    parent,
    teal,
    [
      [-9, 1],
      [-9, 78],
      [-6, 95],
      [0, 102],
      [6, 103],
      [7, 99],
      [-2, 92],
      [-3, 1],
    ],
    'enamel',
    34,
  )
  ring(parent, gilt, 0, 6, 0, 101, 1.86, 'gold', 32, 0, Math.PI / 2)
  for (const x of [-44, 36]) {
    const cup = set(parent, x, 0, x < 0 ? -2 : 20)
    lathe(
      cup,
      white,
      [
        [-2, 10],
        [1, 19],
        [3, 21],
        [41, 27],
        [47, 27],
        [48, 24],
        [37, 23],
        [30, 21],
      ],
      'pearl',
      23,
    )
    ring(cup, gilt, 0, 45, 0, 26.6, 1.6, 'gold', 24, 0, Math.PI / 2)
    ring(cup, white, x > 0 ? 26 : -26, 23, 0, 12, 4.5, 'pearl', 17)
    bead(cup, 0x682c2c, 0, 41, 0, 24, 1.6, 24, 'enamel', 0, 0, 0, 18)
    bead(cup, 0xfdda92, 0, 42, -1, 19, 1.9, 19)
    for (const s of sides) bead(cup, white, s * 5, 44, 1, 5.5, 1, 12, 'pearl', 0, -s * 0.48)
    star(set(cup, 0, 23, 25), 12)
  }
}

function book(parent) {
  const spine = 0x7c343a
  for (const s of sides) {
    const leaf = set(parent, 0, 0, 0, 0, 0.353 * s)
    seal(
      leaf,
      spine,
      [
        [0, -56],
        [88 * s, -56],
        [88 * s, 58],
        [0, 58],
      ],
      3,
      'leather',
      1.73,
    )
    seal(
      set(leaf, 0, 0, -9),
      0xffecc7,
      [
        [2 * s, -51],
        [84 * s, -51],
        [84 * s, 54],
        [2 * s, 54],
      ],
      8,
      'cloth',
      0.85,
    )
    for (const w of [0, 4]) {
      const r = 78 - w
      cord(
        leaf,
        gilt,
        [
          [16 * s, -44 + w, 4],
          [r * s, -44 + w, 4],
          [r * s, 46 - w, 4],
          [16 * s, 46 - w, 4],
        ],
        1,
        'gold',
        3,
        5,
        true,
      )
    }
    const logo = set(leaf, s * 46, 2, 5)
    ring(logo, brass, 0, 0, 0, 21, 2.6)
    star(logo, 17, gilt, teal, 4)
    for (let k = -4; k <= 4; k++)
      cord(
        leaf,
        0xb8997b,
        [
          [s * 14, k * 9, -10],
          [s * 45, k * 9, -10],
          [s * (63 + 9 * Math.cos(k)), k * 9, -10],
        ],
        1.23,
        'cloth',
        4,
      )
  }
  lathe(
    parent,
    spine,
    [
      [-58, 3],
      [-57, 9],
      [56, 9],
      [59, 3],
    ],
    'leather',
    14,
  )
  for (const y of [-46, 38, 46]) ring(parent, gilt, 0, y, 0, 9, 1.64, 'gold', 16, 0, Math.PI / 2)
  cord(
    parent,
    teal,
    [
      [8, 2, -7],
      [11, -50, -8],
      [13, -79, -2],
    ],
    3.62,
    'velvet',
    12,
  )
}

export function tool(holder, code) {
  return { hammer, book, tray, spoon }[code](holder)
}
