// Life at the first station and on the snow line. The large silhouettes
// (rescue buoy, antenna, rope coil) carry the role even with the coat hidden.
import {
  bracket,
  trunk,
  band,
  bottle,
  roll,
  dial,
  arc,
  grille,
  set,
  bead,
  slab,
  cord,
  ring,
  stud,
  seal,
  star,
  buckle,
  sides,
  tau,
  slate,
  leather,
  cocoa,
  gilt,
  pearl,
  steel,
  white,
  rouge,
  honey,
  cobalt,
  birch,
  orange,
  aqua,
  ink,
  wheat,
} from './fieldKit.mjs'

function fitter(body) {
  // Same frame as the drive pinion and pair of spanners in detailStation.
  const p = bracket(body, 370.5)
  const face = trunk(p, leather, 110, 95, 52)
  slab(face, cocoa, 0, 0, 1, 91, 79, 16, 9)
  for (const s of sides) band(face, 32 * s, 0, 66, leather)
  slab(face, birch, 0, -30, 10, 41, 8, 5, 3, 'gold')
}
function coolant(body) {
  const p = bracket(body, 334)
  const caseback = trunk(p, cobalt, 96, 74, 40, 11, 'enamel')
  for (const s of sides) bottle(set(caseback, 34 * s, 0, 2), aqua, 85, 16, steel, 'glass')
  dial(caseback, 0, -4, 5, 20, ink, steel, aqua)
  const coil = set(caseback, 0, 0, 8)
  for (const y of [-25, 26])
    cord(
      coil,
      steel,
      [
        [-39, y, 0],
        [0, y, 2],
        [39, y, 0],
      ],
      3.3,
      'pearl',
      7,
    )
}
function post(body) {
  const p = bracket(body, 363, -0.087)
  const f = trunk(p, 0x945332, 119, 92, 63, 12)
  for (let i = 0; i < 3; i++) {
    const letter = set(f, 1 - i * 4, 28 + i * 6, -23 + i * 4, (i - 1) * 0.21)
    slab(letter, i === 1 ? 0xa2ced7 : wheat, 0, 0, 0, 88, 45, 4, 1, 'cloth')
  }
  slab(f, cocoa, 0, -6, 3, 113, 66, 11, 5)
  slab(f, birch, 0, -6, 10, 89, 53, 8, 6)
  const flap = set(f, 0, -5, 15)
  slab(flap, pearl, 0, 0, 0, 68, 39, 4, 1.5, 'cloth')
  cord(
    flap,
    leather,
    [
      [-33, 17, 2],
      [0, -7, 3],
      [33, 17, 2],
    ],
    1.45,
    'leather',
    9,
  )
  stud(flap, 0, -5, 4, rouge, 7, 'enamel')
  star(set(flap, 0, -5, 9), 4.9, gilt, wheat, 4)
  for (const s of sides) band(f, s * 47, 0, 74, cocoa, gilt, 8)
}
function lookout(body) {
  const p = bracket(body, 368)
  const f = trunk(p, ink, 102, 74, 47)
  const tripod = set(f, 0, 6, 5, 0.79)
  for (const side of sides) bottle(set(tripod, side * 10, -2), 0xa96c41, 145, 10, gilt, 'leather')
  slab(f, cocoa, 0, -7, 16, 44, 38, 11, 7)
  ring(f, gilt, 0, -7, 21, 15, 2.5)
  star(set(f, 0, -7, 23), 10, honey, cobalt, 4)
  for (const s of sides) {
    const wing = set(f, 20 * s, -6, 19, 0.39 * s)
    for (let i = 0; i < 3; i++)
      bead(wing, gilt, (9 + i * 2) * s, 8 - i * 6, 1, 16 - i, 4, 3, 'gold', 0.17 * s, 0, 0, 8)
  }
}
function rescue(body) {
  const p = bracket(body, 371)
  const f = trunk(p, cobalt, 77, 83, 39)
  ring(f, orange, 0, 0, 3, 46, 15.5, 'enamel', 40)
  for (let i = 0; i < 4; i++) {
    const a = (tau * (i + 0.5)) / 4
    arc(f, white, 46, a - 0.21, 0.42, 16.6, 3, 'cloth')
    const knot = set(f, 0, 0, 3, a)
    slab(knot, wheat, 0, 54, 0, 7, 23, 6, 3, 'cloth')
  }
  ring(f, wheat, 0, 0, 3, 64, 2.45, 'cloth', 42)
  for (const s of sides) {
    const hook = set(f, 0, 0, 0, s * 0.264)
    slab(hook, leather, 0, 46, 1, 10, 29, 39, 3)
    stud(hook, 0, 47, 21, gilt, 3.7)
  }
  stud(f, 0, 0, 0, pearl, 17, 'pearl')
  star(set(f, 0, 0, 12), 12, gilt, orange, 5)
}
function pinkIce(body) {
  const p = bracket(body, 366)
  const pink = 0xdc507d
  const f = trunk(p, pink, 100, 91, 58, 21, 'cloth')
  for (const s of sides) {
    bead(f, pearl, 37 * s, 38, -6, 20, 21, 16, 'cloth')
    bead(f, 0xff89a7, 37 * s, 40, 6, 13, 12, 6, 'velvet')
    const pick = set(p, 60 * s, -2, 13, -s * 0.18)
    bottle(pick, pink, 98, 8, steel)
    slab(pick, steel, 0, 45, 0, 43, 11, 10, 4, 'pearl').rotation.z = -0.16 * s
  }
  bead(f, pearl, 0, 1, 0, 49, 40, 13, 'cloth', 0, 0, 0, 16)
  bead(f, wheat, 0, -10, 11, 19, 13, 7, 'velvet')
  for (const s of sides) stud(f, 17 * s, 5, 12, cocoa, 4, 'enamel')
  stud(f, 0, -4, 16, cocoa, 5, 'leather')
  slab(f, pink, 0, -34, 4, 86, 13, 11, 5, 'velvet')
}
function guide(body) {
  const p = bracket(body)
  const f = trunk(p, 0x17587a, 105, 88, 52)
  roll(set(p, 0, 46, 14), 0xe49742, 125, 18, cobalt)
  roll(set(p, -53, -5, 12, Math.PI / 2), pearl, 82, 14)
  for (const s of sides) band(f, s * 36, -2, 72, cocoa, steel)
  // A four-post storm lantern clipped onto the blanket.
  ring(f, steel, 0, 18, 6, 14, 3)
  bead(f, 0xffbf36, 0, -8, 10, 17, 20, 15, 'lamp')
  for (const s of sides) {
    slab(f, slate, 15 * s, -8, 17, 5, 40, 6, 2, 'enamel')
    slab(f, slate, 0, -8 + 20 * s, 10, 40, 9, 27, 4, 'enamel')
  }
  stud(f, 0, -9, 23, wheat, 5, 'lamp')
}
function uplink(body) {
  const p = bracket(body, 364)
  const f = trunk(p, slate, 106, 114, 60, 17, 'enamel')
  for (const s of sides) {
    const post = set(p, 45 * s, 46, 29, -s * 0.24)
    bottle(post, steel, s === 1 ? 92 : 61, 5, slate)
    stud(post, 0, s === 1 ? 46 : 31, 0, rouge, 6, 'lamp')
  }
  slab(f, ink, 0, 4, 1, 90, 89, 9, 10)
  slab(f, 0x1f6898, 0, 16, 6, 76, 40, 4, 5, 'glass')
  cord(
    f,
    aqua,
    [
      [-33, 15, 9],
      [-18, 15, 9],
      [-12, 28, 9],
      [-6, 6, 9],
      [2, 19, 9],
      [17, 15, 9],
      [32, 15, 9],
    ],
    2,
    'lamp',
    21,
  )
  grille(set(f, -12, -20, 6), 44, 3, 9, steel)
  for (const y of [-12, -28]) stud(f, 27, y, 7, y === -12 ? aqua : orange, 6, 'lamp')
  cord(
    p,
    cocoa,
    [
      [47, 41, 24],
      [65, 24, 24],
      [65, -31, 28],
      [46, -37, 30],
    ],
    3.6,
    'leather',
    15,
  )
}
function climbing(body) {
  const p = bracket(body, 363)
  const f = trunk(p, 0x693e31, 99, 91, 43, 13, 'cloth')
  for (const s of sides) band(f, 38 * s, 0, 85, slate, steel, 11)
  for (let i = 0; i < 4; i++) {
    // Wind four different lengths over the same hook. Keep a dark channel
    // between adjacent loops and wrap the knot above the buckle.
    const coil = set(f, 0, 0, 5 + i * 1.5, (i - 1.5) * 0.042)
    const line = Array.from({ length: 40 }, (_, k) => {
      const t = (k * tau) / 40
      return [
        (19 + i * 5) * Math.sin(t) * (0.91 - 0.28 * Math.cos(t)),
        6 - 4 * i + (24 + i * 4) * Math.cos(t),
        3 * Math.sin(t),
      ]
    })
    cord(coil, i % 2 ? 0xffbe5d : 0xf58436, line, 3.1, 'cloth', 46, 7, true)
  }
  cord(
    f,
    wheat,
    [
      [4, 33, 12],
      [15, 15, 16],
      [16, -2, 18],
      [-3, -7, 21],
      [-13, -3, 14],
      [-4, 3, 15],
      [5, -17, 16],
      [15, -38, 14],
    ],
    3.23,
    'cloth',
    35,
  )
  slab(f, ink, 0, 40, 7, 25, 26, 18, 5)
  buckle(set(f, 0, 41, 17), 18, 14, steel)
  const pick = set(p, 57, 5, 26, -0.207)
  bottle(pick, slate, 142, 7.4, steel)
  cord(
    pick,
    steel,
    [
      [-26, 63, 0],
      [-9, 70, 0],
      [11, 68, 0],
      [26, 57, 0],
    ],
    5,
    'pearl',
    10,
  )
  for (const s of sides) {
    const clip = set(f, 30 * s, -31, 12, -0.41 * s)
    ring(clip, steel, 0, 0, 0, 11, 3.4, 'gold', 19).scale.y = 1.43
    slab(clip, orange, s * 10, 0, 0, 6, 16, 6, 2, 'enamel')
  }
}
function shelter(body) {
  const p = bracket(body, 365)
  const f = trunk(p, 0x508167, 112, 96, 56, 19, 'cloth')
  roll(set(p, 0, -42, 35), 0xffe9aa, 125, 16)
  slab(f, leather, 0, 9, 1, 84, 62, 16, 12)
  // A tiny passenger peeks over the fleece rim of the rescue carrier.
  const cub = set(f, 0, 21, 8, -0.14)
  for (const s of sides) {
    const ear = set(cub, 19 * s, 16, -2, 0.08 * s)
    seal(
      ear,
      birch,
      [
        [-9, -5],
        [s * 7, 17],
        [10, -7],
      ],
      7,
      'velvet',
      2,
    )
  }
  bead(cub, birch, 0, 0, 3, 28, 22, 14, 'velvet')
  bead(cub, wheat, 0, -8, 13, 12, 8, 6, 'velvet')
  for (const s of sides) stud(cub, s * 12, 2, 15, cocoa, 3.8, 'enamel')
  stud(cub, 0, -5, 19, cocoa, 3, 'enamel')
  slab(f, 0xd98940, 0, -12, 17, 87, 31, 13, 5, 'cloth')
  for (let i = -4; i <= 4; i++) bead(f, pearl, i * 10, 1, 23, 8, 7, 7, 'cloth', 0, 0, 0, 8)
  for (const s of sides) band(f, s * 47, 2, 66, leather, gilt, 8)
}
function forecast(body) {
  const p = bracket(body)
  const f = trunk(p, leather, 96, 90, 54, 15)
  dial(f, -7, 1, 5, 31, wheat, gilt, cobalt)
  roll(set(p, -51, 2, 22, 1.49), wheat, 112, 14)
  const post = set(p, 50, 4, 27)
  bottle(post, cobalt, 121, 9, gilt, 'enamel')
  for (let j = 0; j < 3; j++) {
    const vane = set(post, 0, 55, 1, (j * tau) / 3, 0, -0.12)
    slab(vane, gilt, 14, 0, 0, 28, 4, 4, 1, 'gold')
    bead(vane, pearl, 29, 1, 0, 8, 6, 7, 'enamel')
  }
  stud(post, 0, 55, 4, orange, 5.3)
}
function aurora(body) {
  const p = bracket(body, 358)
  const f = trunk(p, ink, 107, 78, 51, 15, 'enamel')
  for (let i = -2; i <= 2; i++) {
    const vial = set(f, i * 18, 2, 1, -i * 0.135)
    bottle(
      vial,
      [0x8b66eb, 0xb57aff, aqua, 0x55e7a8, 0x2f97ff][i + 2],
      96 - 10 * Math.abs(i),
      8.4,
      steel,
      'glass',
    )
  }
  slab(f, cobalt, 0, -5, 12, 102, 18, 13, 5)
  star(set(f, 0, -4, 20), 15, gilt, aqua, 4)
}
export const expedition = {
  4: fitter,
  7: coolant,
  9: post,
  11: lookout,
  13: rescue,
  16: pinkIce,
  17: guide,
  18: uplink,
  19: climbing,
  20: shelter,
  21: forecast,
  23: aurora,
}
