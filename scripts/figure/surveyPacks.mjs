// Desert and satellite crews. Mount equipment clear of the large braids,
// feathered shoulders, veils and wires already present in the original art.
import {
  bracket,
  trunk,
  band,
  roll,
  bottle,
  dial,
  grille,
  shield,
  leaf,
  set,
  slab,
  bead,
  cord,
  stud,
  star,
  ring,
  seal,
  sides,
  slate,
  leather,
  cocoa,
  gilt,
  white,
  pearl,
  steel,
  rouge,
  birch,
  wheat,
  ink,
  aqua,
  cobalt,
  jade,
} from './fieldKit.mjs'

function raven(body) {
  const p = bracket(body, 372)
  const f = trunk(p, 0x312260, 101, 78, 45, 14, 'velvet')
  const crest = shield(set(f, 0, 0, 3), ink, 35)
  ring(crest, gilt, 0, 1, 7, 20, 3)
  stud(crest, 7, 4, 10, ink, 17, 'velvet')
  star(set(crest, 9, -3, 25), 9, gilt, white, 4)
  for (const s of sides) {
    slab(f, ink, s * 43, 12, -13, 19, 78, 31, 6)
    const pin = set(f, 42 * s, 22, 0, -s * 0.354)
    for (const j of [-1, 0, 1])
      bead(pin, 0x805dbc, j * 6, -21, 3, 6, 28 - j * j * 5, 5, 'velvet', s * 0.286, 0, 0, 9)
    stud(pin, 0, 0, 8, gilt, 5)
  }
}
function garden(body) {
  const p = bracket(body, 355)
  const f = trunk(p, 0xcc7f43, 107, 74, 58, 11, 'leather')
  slab(f, 0x76412e, 0, 21, 0, 112, 16, 12, 4)
  for (const x of [-42, -21, 0, 21, 42]) slab(f, birch, x, -8, 3, 11, 43, 7, 3)
  slab(f, slate, 0, -22, 4, 113, 9, 11, 3)
  const c = set(p, -6, 50, 21, 0.163)
  bead(c, 0x70c33b, 0, 0, 0, 19, 37, 13, 'velvet')
  for (const s of sides) {
    bead(c, jade, 24 * s, -3, 0, 11, 22, 10, 'velvet', -s * 0.39)
    for (let j = -1; j <= 1; j++) stud(c, 6 * s, 12 * j, 12, wheat, 1.96)
  }
  for (let k = 0; k < 5; k++) bead(set(c, 0, 31, 4, k * 1.257), 0xed4a83, 0, 8, 0, 6, 9, 4, 'velvet')
  stud(c, 0, 31, 9, gilt, 6)
  bottle(set(p, 44, 26, 6, -0.29), aqua, 80, 11, steel, 'glass')
  leaf(set(f, -31, 30, -19), 0, 0, 0.85, jade)
}
function spring(body) {
  const p = bracket(body, 355)
  const f = trunk(p, cobalt, 83, 77, 45)
  const c = set(f, -5, -5, 6, 0.127)
  bead(c, 0x267598, 0, 0, 0, 44, 42, 17, 'enamel', 0, 0, 0, 18)
  ring(c, gilt, 0, 0, 6, 40, 2.55)
  slab(c, leather, 0, 46, 0, 26, 26, 24, 5)
  slab(c, wheat, 0, 59, 0, 32, 11, 26, 4)
  const icon = set(c, 0, 0, 17, -0.112)
  seal(
    icon,
    aqua,
    [
      [0, 24],
      [14, 1],
      [13, -10],
      [7, -16],
      [0, -18],
      [-7, -16],
      [-13, -10],
      [-14, 1],
    ],
    2,
    'glass',
    2,
  )
  stud(icon, -5, -6, 4, white, 3.44, 'pearl')
  cord(
    f,
    wheat,
    [
      [-39, 5, 11],
      [-50, -29, 9],
      [-18, -51, 11],
      [31, -39, 7],
      [46, 8, 5],
    ],
    3.3,
    'cloth',
    20,
  )
}
function marshal(body) {
  const p = bracket(body, 362, -0.127)
  const f = trunk(p, leather, 104, 82, 50)
  roll(set(p, 0, 44, 16), 0x913536, 119, 14)
  for (const s of sides) band(f, s * 39, 0, 67, cocoa, gilt, 10)
  const shieldFace = shield(set(f, 0, 0, 1), rouge, 29)
  star(set(shieldFace, 0, 1, 8), 24, gilt, wheat, 6)
  for (let i = 0; i < 6; i++) {
    const tip = set(shieldFace, 0, 1, 8, (i * Math.PI) / 3)
    stud(tip, 0, 23, 0, gilt, 3.1)
  }
}
function fossil(body) {
  const p = bracket(body, 359)
  const f = trunk(p, birch, 105, 82, 53, 10)
  for (const y of [-32, 32]) slab(f, leather, 0, y, 2, 108, 15, 14, 3)
  slab(f, wheat, 0, 0, 5, 82, 58, 7, 5, 'cloth')
  const shell = set(f, -4, 0, 10, -0.21)
  cord(
    shell,
    cocoa,
    Array.from({ length: 46 }, (_, j) => {
      const t = j / 45,
        a = 13.65 * t,
        r = 2 + 22 * t
      return [r * Math.cos(a), r * Math.sin(a), 0]
    }),
    2.72,
    'leather',
    42,
  )
  for (let i = 0; i < 7; i++) {
    const rib = set(shell, 0, 0, 1, 0.806 * i)
    slab(rib, leather, 0, 14 + i * 0.91, 0, 3, 8, 4, 1)
  }
  const brush = set(p, -54, 7, 16, 0.268)
  bottle(brush, leather, 106, 6, gilt)
  slab(brush, wheat, 0, 53, 3, 23, 20, 18, 4, 'cloth')
  slab(brush, steel, 0, 44, 3, 27, 8, 17, 2, 'pearl')
}
function crystals(body) {
  // Low sample tray so the pale hair falls uninterrupted over the waist.
  const p = set(body, 68, 307, -56, -0.096, 2.316, 0.23)
  const f = trunk(p, cobalt, 72, 54, 43, 10)
  for (let i = -1; i <= 1; i++) {
    const c = set(f, 18 * i, 6, 1, -i * 0.203)
    seal(
      c,
      [0x87b6ff, aqua, 0xc391ff][i + 1],
      [
        [0, 37 - i * i * 9],
        [9, 16],
        [7, -10],
        [-8, -10],
        [-8, 19],
      ],
      12,
      'glass',
      1,
    )
    slab(c, pearl, -3, 10, 12, 2, 24, 2, 1, 'pearl')
  }
  slab(f, 0x275f7e, 0, -11, 12, 73, 37, 15, 6)
  slab(f, gilt, 0, 3, 18, 74, 6, 7, 2, 'gold')
  star(set(f, 0, -7, 21), 12, gilt, white, 4)
}
function broadcast(body) {
  const p = bracket(body, 364)
  const f = trunk(p, 0x935032, 113, 95, 60, 16)
  const pole = set(p, -46, 55, 24, 0.25)
  bottle(pole, steel, 93, 4.5, leather)
  stud(pole, 0, 46, 0, gilt, 5.6)
  stud(f, -18, 1, 0, cocoa, 29, 'velvet')
  ring(f, gilt, -18, 1, 4, 29, 3.6)
  grille(set(f, -18, 1, 9), 46, 5, 8, birch)
  slab(f, wheat, 28, 14, 4, 24, 39, 11, 5, 'glass')
  for (let i = 0; i < 4; i++) slab(f, cocoa, 26, 4 + i * 7, 11, 11 + (i % 2) * 4, 2, 3, 1)
  for (const x of [18, 38]) stud(f, x, -22, 6, x === 18 ? steel : gilt, 8)
}
function hourglass(body) {
  const p = bracket(body, 350)
  const f = trunk(p, 0x225b67, 70, 88, 44, 21, 'velvet')
  for (const s of sides) {
    const end = set(f, 0, 0, 0, s > 0 ? 0 : Math.PI)
    slab(end, gilt, 0, 36, 6, 65, 10, 18, 3, 'gold')
    seal(
      set(end, 0, 0, 4),
      aqua,
      [
        [-22, 30],
        [22, 30],
        [2, 0],
        [-2, 0],
      ],
      6,
      'glass',
      1.8,
    )
    seal(
      set(end, 0, 0, 11),
      gilt,
      s > 0
        ? [
            [-13, 19],
            [13, 19],
            [2, 0],
            [-2, 0],
          ]
        : [
            [-20, 30],
            [20, 30],
            [4, 17],
            [-4, 17],
          ],
      2,
      'gold',
      0.9,
    )
    slab(end, birch, 27, 0, 6, 6, 69, 7, 2, 'gold')
  }
  stud(f, 0, 0, 13, white, 2.41, 'pearl')
  dial(set(p, -39, -12, 26, 0.22, -0.47), 0, 0, 0, 14, wheat, gilt, cobalt)
}
function projector(body) {
  const p = bracket(body, 357)
  const f = trunk(p, 0x8670bc, 89, 101, 60, 15, 'enamel')
  ring(f, ink, 0, 0, 0, 38, 6, 'enamel')
  ring(f, aqua, 0, 0, 5, 36, 2, 'lamp')
  for (const s of sides) {
    for (const j of [1, -1]) {
      const g = set(f, 7 * s, 0, 3, -s * j * 0.54)
      bead(g, j === 1 ? 0x65e9f0 : 0xcaadff, 0, 12 * j, 0, 9, j === 1 ? 21 : 14, 6, 'glass')
    }
  }
  slab(f, ink, 0, 0, 9, 6, 33, 7, 3)
  stud(f, 0, 15, 10, white, 5.3, 'lamp')
  for (const s of sides) stud(f, s * 29, -40, 1, pearl, 4)
}
function chip(body) {
  // The power cells, coils and enclosure are part of the professor's harness.
  const p = set(body, -19, 351, -110, 0, Math.PI)
  slab(p, 0x267579, 0, 0, 0, 93, 111, 9, 7, 'enamel')
  for (const s of sides) {
    for (let j = -2; j <= 2; j++) {
      const path = [
        [19 * s, 6 * j, 7],
        [28 * s, 6 * j, 8],
        [35 * s, 12 * j, 7],
        [42 * s, 12 * j, 7],
      ]
      cord(p, gilt, path, 1.6, 'gold', 8)
      stud(p, 42 * s, 12 * j, 7, gilt, 3.25)
    }
    grille(set(p, 0, s * 42, 6), 63, 3, 7, ink)
  }
  slab(p, ink, 0, 0, 8, 52, 51, 12, 6, 'enamel')
  slab(p, aqua, 0, 0, 14, 35, 35, 5, 3, 'lamp')
  slab(p, cobalt, 0, 0, 17, 26, 26, 5, 2)
  star(set(p, 0, 0, 21), 10, pearl, aqua, 4)
}
function oxygen(body) {
  const harness = set(body, 0, 371, -95, 0, Math.PI)
  for (const s of sides) {
    const tank = set(harness, 23 * s, 0, 4)
    bottle(tank, s < 0 ? 0x118b94 : 0x2fbbc7, 115, 20, wheat)
    slab(tank, pearl, 0, 14, 17, 15, 26, 5, 3, 'enamel')
    slab(tank, slate, 0, 14, 20, 5, 11, 4, 2, 'leather')
    stud(tank, 0, 57, 6, 0xf48932, 6)
    cord(
      tank,
      slate,
      [
        [0, 54, 3],
        [21 * s, 49, 6],
        [28 * s, 21, 9],
        [15 * s, 2, 17],
      ],
      3,
      'leather',
      14,
    )
  }
  slab(harness, slate, 0, -13, 22, 92, 18, 12, 4)
  dial(harness, 0, -13, 30, 13, pearl, steel, rouge)
}
function violetFurnace(body) {
  const p = set(body, 0, 370, -93, 0, Math.PI)
  const f = trunk(p, ink, 112, 103, 23, 11, 'enamel')
  stud(f, 0, 1, -8, 0x4d277d, 43, 'glass').scale.z = 0.52
  ring(f, steel, 0, 0, 3, 42, 4.6, 'pearl')
  seal(
    set(f, 0, 0, 6),
    0xfb68fc,
    [
      [-23, -8],
      [-20, 14],
      [-13, 3],
      [1, 34],
      [8, 5],
      [17, 20],
      [26, -8],
      [12, -27],
      [-11, -28],
    ],
    4,
    'lamp',
    1.9,
  )
  seal(
    set(f, 0, -2, 11),
    white,
    [
      [0, 16],
      [11, -9],
      [5, -17],
      [-9, -16],
      [-13, -4],
    ],
    3,
    'lamp',
    1.4,
  )
  for (const s of sides) slab(f, 0xab58e8, 47 * s, 1, 4, 8, 63, 16, 4, 'enamel')
}
function flightRecorder(body) {
  const f = set(body, 0, 370, -97, 0, Math.PI)
  slab(f, ink, 0, 0, 0, 78, 83, 23, 7)
  ring(f, steel, 0, 0, 12, 30, 3.6, 'pearl')
  for (const s of sides) {
    const vane = set(f, 9 * s, -1, 12, 0.52 * s)
    slab(vane, aqua, 0, 0, 0, 10, 43, 5, 2, 'lamp')
    slab(f, 0x3472ad, 34 * s, -26, 13, 6, 18, 4, 1)
  }
  for (const i of [-2, -1, 0, 1, 2]) stud(f, i * 9, 34, 12, i === 2 ? rouge : gilt, 2.73, 'lamp')
}
export const surveyPacks = {
  14: oxygen,
  31: violetFurnace,
  70: flightRecorder,
  47: raven,
  48: garden,
  49: spring,
  50: marshal,
  51: fossil,
  52: crystals,
  53: broadcast,
  55: hourglass,
  66: projector,
  69: chip,
}
