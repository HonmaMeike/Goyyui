import {
  tau,
  sides,
  gilt,
  white,
  midnight,
  bronze,
  set,
  bead,
  cord,
  ring,
  lathe,
  seal,
  star,
  petals,
} from './jewels.mjs'
import { bonnet, dome, braid, brim, hat, welt } from './millinery.mjs'

const red = 0xbd1b33,
  leaf = 0x66a330,
  purple = 0x49336c
function hatband(h, c) {
  braid(h, c)
  for (let i = 0; i < 27; i++) {
    const a = (tau * i) / 27
    const badge = set(h, 140 * Math.sin(a), 10, 133.3 * Math.cos(a), 0, a)
    seal(
      badge,
      gilt,
      [
        [-8, 0],
        [0, 6],
        [8, 0],
        [0, -6],
      ],
      1,
      'gold',
      0.39,
    )
  }
}

function flower(g) {
  for (let i = -1; i <= 1; i++) bead(g, leaf, i * 23, 6 + i * 28, -4, 13, 35, 6, 'velvet', 0.656 + i * 0.17)
  petals(g, 0xffcc33, 30, 0x966027, 'velvet', 10)
  petals(set(g, 22, 23, -2), white, 12, gilt)
  petals(set(g, -22, -16, 0), white, 15, gilt)
}

function summer(h, plant) {
  const c = plant ? 0x8b5d3c : 0xc58645
  dome(h)
  brim(h, hat, plant ? 162 : 178, plant ? 6.3 : 8.4, plant ? c : white)
  braid(h, plant ? 0x523830 : 0x8fbd44)
  for (const [y, r] of [
    [38, 134],
    [47, 130],
    [58, 124],
    [71, 112],
    [85, 87],
  ]) {
    welt(h, hat, y, r, r - 7, 2.05, 'cloth')
  }
  if (plant) {
    const brooch = set(h, -85, 27, 108, 0.188, -0.72, -0.15)
    for (let i = -1; i <= 1; i++) bead(brooch, leaf, i * 12, 21, -1, 11, 36, 5, 'velvet', -0.85 * i)
    star(brooch, 17, gilt, c)
  } else {
    flower(set(h, -94, 11, 120, 0.24, -0.68, -0.2))
    for (let i = 0; i < 40; i++) {
      const a = (tau * i) / 40
      const y = 8.4 * (Math.sin(2 * a + 0.5) + 0.54 * Math.cos(3 * a))
      bead(h, white, 168 * Math.sin(a), y - 5, 163 * Math.cos(a), 15.5, 5, 10, 'cloth', 0, a, 0, 9)
    }
  }
}

function courier(h) {
  dome(h)
  braid(h, 0x2e3d74)
  const b = set(h, -4, 38, 134, 0.127, 0, -0.281)
  seal(
    b,
    white,
    [
      [-131, -35],
      [-93, 34],
      [-15, 65],
      [131, 30],
      [93, -18],
      [-25, -29],
    ],
    5,
    'cloth',
    1.49,
  )
  seal(
    set(b, -15, 1, 5.5),
    0xdde6f1,
    [
      [-106, -37],
      [0, 63],
      [13, -22],
    ],
    2,
    'enamel',
    1,
  )
  seal(
    set(b, 0, 0, 9),
    white,
    [
      [-10, -23],
      [-15, 65],
      [112, 29],
    ],
    4,
    'cloth',
    1.1,
  )
  seal(
    set(b, -55, 0, 8),
    gilt,
    [
      [-35, 4],
      [23, 25],
      [-9, -17],
      [-11, -2],
    ],
    3,
    'gold',
    1,
  )
  cord(
    b,
    bronze,
    [
      [-66, -2, 12],
      [-32, 24, 12],
    ],
    1.42,
    'gold',
    7,
  )
}

function band(head, walk) {
  const h = set(head, 0, 74, -7, 0.243, 0.031, -0.193)
  const color = walk ? 0xbf1a51 : midnight
  lathe(
    h,
    color,
    [
      [-24, 122, 114],
      [-21, 137, 132],
      [-17, 140, 135],
      [17, 137, 133],
      [21, 135, 130],
      [23, 123, 119],
    ],
    'velvet',
    42,
  )
  for (const y of [-17, 18]) welt(h, gilt, y, 140, 135, 1.64, 'gold')
  for (let i = 0; i < 22; i++) {
    const a = (tau * i) / 22
    const g = set(h, 139 * Math.sin(a), 0, 135 * Math.cos(a), 0, a)
    if (!walk) {
      seal(
        set(g, 0, 0, 0, 0),
        gilt,
        [
          [-19, 0],
          [0, 0],
          [0, 17],
          [-19, 17],
        ],
        1,
        'cloth',
        0.31,
      )
      seal(
        set(g, 0, 0, 0, 0),
        gilt,
        [
          [0, -17],
          [19, -17],
          [19, 0],
          [0, 0],
        ],
        1,
        'cloth',
        0.31,
      )
    } else {
      seal(
        g,
        gilt,
        [
          [-12, 0],
          [0, 14],
          [12, 0],
          [0, -14],
        ],
        1,
        'gold',
        0.66,
      )
      bead(g, 0xff6578, 0, 0, 3, 6, 8, 5, 'glass')
      bead(g, gilt, 0, -27, 0, 4.7, 6, 4, 'gold')
      cord(
        g,
        gilt,
        [
          [0, -17, 0],
          [0, -24, 0],
        ],
        1,
        'gold',
        4,
      )
    }
  }
  const tail = set(h, walk ? -97 : 95, -4, 80, walk ? -0.25 : 0.27, walk ? -0.41 : 0.53, -0.1)
  if (walk) {
    petals(tail, red, 30, gilt, 'velvet', 7)
    for (const t of [0, 1, 2]) {
      const piece = set(tail, -15, -13, -8, -0.324 + t * 0.13)
      seal(
        piece,
        t % 2 ? 0x831042 : 0xee3558,
        [
          [-14, -2],
          [20, 0],
          [8, -122 + t * 21],
          [-3, -108 + t * 19],
          [-15, -117 + t * 17],
        ],
        3,
        'velvet',
        2.1,
      )
    }
  } else {
    seal(
      tail,
      red,
      [
        [-9, 0],
        [24, 37],
        [58, 26],
        [17, -9],
        [53, -44],
        [25, -51],
        [-12, -12],
      ],
      6,
      'velvet',
      2.6,
    )
    bead(tail, gilt, 0, 0, 7, 14, 15, 11, 'enamel')
  }
}
function trail(h, key) {
  const ranger = key === 'ranger'
  const curtain = key === 'desert'
  lathe(
    h,
    hat,
    [
      [-4, 110, 106],
      [-5, 135, 129],
      [19, 136, 130],
      [62, 133, 126],
      [89, 136, 124],
      [94, 128, 117],
      [97, 101, 96],
      [89, 60, 54],
      [88, 1],
    ],
    'velvet',
    40,
    (p, a, i) => {
      if (i >= 5) p.y += Math.cos(a * 2.0 + 1) * 0.017
      return p
    },
  )
  brim(h, hat, ranger ? 188 : 177, ranger ? 16 : 5)
  hatband(h, ranger ? 0x7f4438 : 0x232944)
  const crest = set(h, -74, 24, 117, 0.109, -0.52, -0.14)
  if (ranger) {
    for (let i = 0; i < 3; i++)
      bead(crest, i === 1 ? red : white, -26 - 16 * i, 42, 0, 11, 45 - i * 7, 8, 'pearl', 0.317 + i * 0.19)
    star(crest, 26, gilt, red, 6)
  } else {
    petals(crest, 0xbb75e2, 25, gilt, 'velvet', 6)
  }
  if (curtain) folds(h)
}

function folds(h) {
  for (const s of sides) {
    const cotton = 0xffe9cc
    for (let k = 0; k < 3; k++) {
      const r = 130 + k * 4
      cord(
        h,
        k === 1 ? hat : cotton,
        [
          [0, 63 + k * 11, 119 - 10 * k],
          [s * 94, 44 + k * 11, 90],
          [s * r, 11 + k * 12, 10],
          [s * 117, 33 + k * 16, -64],
          [0, 76 + k * 10, -90],
        ],
        11,
        'velvet',
        27,
        9,
      )
    }
    for (let j = 0; j < 4; j++) {
      const color = j % 2 ? hat : cotton
      const angle = set(h, s * (121 + 6 * j), 22, -53 + j * 13, 0, s * 0.72, 0.37)
      lathe(
        angle,
        color,
        [
          [-174 + j * 10, 3, 4, -10],
          [-147 + j * 12, 15, 35, -7],
          [-44, 13, 36, 0],
          [10, 9, 24, 12],
          [18, 1, 1, 7],
        ],
        'velvet',
        13,
      )
    }
  }
}

function night(h, mode) {
  const magic = mode === 'wizard'
  const party = mode === 'party'
  const tint = party ? 0xb553ab : magic ? 0x227d85 : purple
  if (magic)
    lathe(
      h,
      hat,
      [
        [-6, 123, 115],
        [5, 135, 130],
        [33, 126, 123],
        [78, 99, 99],
        [114, 77, 69, -8, 11],
        [140, 45, 36, -10, 21],
        [158, 21, 18, -25, 39],
        [161, 3, 3, -36, 65],
      ],
      'velvet',
      39,
    )
  else if (mode === 'jazz')
    lathe(
      h,
      hat,
      [
        [-4, 119, 109],
        [7, 135, 126],
        [52, 123, 98],
        [65, 114, 92],
        [68, 99, 79],
        [65, 71, 64],
        [56, 42, 37],
        [49, 1],
      ],
      'velvet',
      40,
    )
  else
    lathe(
      h,
      hat,
      [
        [-2, 125, 118],
        [3, 136, 132],
        [46, 136, 130],
        [98, 146, 135],
        [106, 147, 139],
        [111, 137, 131],
        [106, 110, 103],
        [103, 1],
      ],
      'velvet',
      40,
    )
  brim(h, hat, magic ? 187 : 173, magic ? 13 : 6)
  hatband(h, tint)
  if (mode === 'jazz') welt(h, 0xffebc0, 29, 131, 116, 11, 'velvet')
  else if (!magic) welt(h, gilt, 106, 146, 137, 2.7, 'gold')
  const pin = set(h, -62, 23, 124, 0.184, -0.459, -0.237)
  bead(pin, party ? white : 0xede3cf, -29, 46, -2, 15, 58, 7, 'pearl', 0.635)
  if (party) petals(pin, 0xad54d1, 32, gilt, 'velvet', 7)
  else star(pin, 31, gilt, 0x32dfd9)
  for (let k = 0; k < (mode === 'jazz' ? 0 : 5); k++) {
    const a = (k - 2) * 0.524
    const r = magic ? 109 : 134
    const g = set(h, r * Math.sin(a), 50 + 12 * (k % 2), r * Math.cos(a), 0.25 * k, a, magic ? -0.489 : 0)
    star(g, 12 - 2 * (k % 2), gilt, white, 4)
  }
}

function jester(h) {
  const blue = 0x332250
  dome(h, red)
  braid(h, gilt)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    const j = set(h, 138 * Math.sin(a), 29, 134 * Math.cos(a), 0, a, -0.235)
    seal(
      j,
      i % 2 ? blue : red,
      [
        [-25, 0],
        [0, 31],
        [25, 0],
        [0, -35],
      ],
      3,
      'velvet',
      1.7,
    )
    bead(j, gilt, 0, -30, 3, 6, 6, 6, 'gold')
  }
  for (const s of sides) {
    const cone = set(h, 45 * s, 63, 0, -s * 1.106)
    lathe(
      cone,
      s > 0 ? red : blue,
      [
        [-45, 65, 68],
        [-24, 74, 80],
        [12, 80, 82],
        [48, 64, 68, 0],
        [83, 47, 49, 2, 13 * s],
        [113, 29, 32, 9, 36 * s],
        [137, 13, 12, 17, 66 * s],
        [143, 1, 1, 25, 82 * s],
      ],
      'velvet',
      26,
    )
    for (let i = 0; i < 5; i++) {
      const a = (tau * i) / 5
      star(set(cone, 66 * Math.sin(a), 47, 67 * Math.cos(a), 0.23, a, -0.55), 17, gilt, white, 4)
    }
    const bell = set(cone, 83 * s, 144, 24)
    bead(bell, gilt, 0, 0, 0, 21, 22, 21, 'gold', 0, 0, 0, 18)
    ring(bell, bronze, 0, 0, 0, 20.6, 2.39, 'gold', 20, 0, Math.PI / 2)
    bead(bell, midnight, 0, -11, 17, 4, 5, 3, 'leather')
  }
}

function spacesuit(h) {
  dome(h, hat, 'enamel')
  braid(h, white, 0, 'enamel')
  welt(h, 0x91d7ff, 27, 137, 134, 3, 'enamel')
  const screen = set(h, 0, 46, 112, 0, 0, -0.56)
  for (const [w, c, z] of [
    [68, white, 0],
    [61, midnight, 4],
    [55, 0x808bd0, 8],
  ])
    bead(screen, c, 0, 0, z, w, (24 * z) / 8 + 14, 12, 'glass', 0, 0, 0, 24)
  for (const s of sides) {
    bead(h, gilt, s * 129, -4, 50, 21, 35, 27, 'gold')
    bead(h, white, s * 137, -4, 57, 16, 24, 19, 'pearl')
  }
  star(set(screen, 0, 2, 21, -0.36), 25, gilt, 0xffcf59)
}

function haircloth(head) {
  const g = set(head, 0, 90, 0, 0.088)
  for (const s of sides) {
    const color = 0x386662
    const path = [
      [0, 42, 0],
      [s * 63, 33, 35],
      [s * 107, 0, 55],
      [s * 119, -36, 58],
      [s * 121, -62, 40],
    ]
    cord(g, 0xfff0c8, path, 13, 'velvet', 23, 8)
    for (let i = -1; i <= 1; i++) {
      const cur = path.map(([x, y, z]) => [x * s * (s + 0.079 * i * s), y, z + 8 * i])
      cord(g, i ? color : gilt, cur, i ? 5 : 3.5, i ? 'velvet' : 'gold', 20, 7)
    }
    petals(set(head, s * 101, 44, 77, 0.217, 0.62 * s), 0x7fc8b9, 21, gilt)
    bead(head, gilt, s * 121, 19, 52, 5, 18, 5, 'gold')
  }
}
export function routeHat(head, key) {
  switch (key) {
    case 'sunhat':
    case 'forest':
      summer(bonnet(head, 0.14, -0.154), key === 'forest')
      break
    case 'paper':
      courier(bonnet(head, 0.079, -0.131))
      break
    case 'checker':
    case 'dancer':
      band(head, key === 'dancer')
      break
    case 'ranger':
    case 'desert':
      trail(bonnet(head, 0.062, -0.137), key)
      break
    case 'veil':
      haircloth(head)
      break
    case 'jazz':
    case 'wizard':
    case 'party':
      night(bonnet(head, 0.181, -0.131), key)
      break
    case 'jester':
      jester(bonnet(head, -0.139, -0.161))
      break
    case 'bonnet':
      spacesuit(bonnet(head, 0.024, -0.057))
      break
    default:
      return false
  }
  return true
}
