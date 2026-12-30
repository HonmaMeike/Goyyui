// Foundry rigs, field specimens and aviation tools. These components are
// authored in the coat frame so the back remains aligned during a greeting.
import {
  bracket,
  trunk,
  band,
  bottle,
  dial,
  spokeWheel,
  grille,
  leaf,
  scrolls,
  set,
  bead,
  slab,
  cord,
  ring,
  stud,
  seal,
  star,
  sides,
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
  jade,
} from './fieldKit.mjs'

function forge(body) {
  const p = bracket(body, 363, 0.04)
  const f = trunk(p, 0x773034, 93, 90, 54, 14)
  // Little anvilled bellows with a cross peen hammer tucked through the loops.
  const tool = set(f, 5, 4, 4, -0.786)
  bottle(tool, birch, 139, 7.5, steel, 'leather')
  slab(tool, ink, 0, 52, 0, 63, 22, 19, 5, 'enamel')
  slab(tool, steel, -25, 52, 1, 18, 26, 21, 3, 'pearl')
  slab(tool, gilt, 1, 52, 7, 12, 23, 9, 3, 'gold')
  const iron = set(f, -5, -4, 9, 0.932)
  bottle(iron, cocoa, 137, 7, gilt, 'leather')
  for (const s of sides) ring(iron, slate, 6 * s, 63, 0, 8, 4, 'pearl', 12)
  slab(f, leather, 0, -6, 13, 69, 28, 15, 7)
  for (const s of sides) stud(f, 25 * s, -6, 22, gilt, 4.3)
  star(set(f, 0, -6, 23), 15, honey, rouge, 4)
}
function stoker(body) {
  const p = bracket(body, 370)
  const f = trunk(p, 0x36303d, 111, 104, 51, 11, 'enamel')
  for (const s of sides) {
    const chimney = set(p, 42 * s, 30, 12)
    bottle(chimney, cocoa, 87, 13, birch)
    ring(chimney, slate, 0, 44, 0, 11.3, 4, 'pearl', 16, 0, Math.PI / 2)
  }
  bead(f, rouge, 0, 5, 0, 36, 36, 9, 'enamel')
  ring(f, birch, 0, 5, 5, 34, 5.9, 'gold', 28)
  seal(
    set(f, 0, 0, 9),
    orange,
    [
      [-13, -14],
      [-21, 2],
      [-12, 20],
      [-9, 6],
      [4, 32],
      [16, 9],
      [18, -7],
      [9, -17],
    ],
    2,
    'lamp',
    2.2,
  )
  for (const i of [-2, -1, 0, 1, 2]) slab(f, ink, i * 11, 4, 12, 5, 66 - i * i * 3, 6, 2, 'enamel')
  slab(f, 0xb4623d, 0, -37, 2, 84, 16, 13, 4, 'gold')
  for (const s of sides) stud(f, 32 * s, -37, 10, gilt, 3.8)
}
function welder(body) {
  const p = bracket(body, 362)
  const f = trunk(p, 0x3c666e, 86, 76, 41, 9, 'enamel')
  for (const s of sides) {
    const tank = set(f, 24 * s, 2, 3)
    bottle(tank, s > 0 ? 0xff6b56 : 0x40d3db, 118, 22, steel)
    slab(tank, slate, 0, 57, 0, 14, 17, 13, 4, 'gold')
    ring(tank, gilt, 0, 66, 0, 10, 2.9)
    slab(tank, pearl, 0, 17, 19, 18, 19, 5, 4, 'cloth')
  }
  cord(
    f,
    cocoa,
    [
      [-24, 58, 4],
      [-47, 58, 7],
      [-58, 30, 8],
      [-55, -19, 17],
      [-32, -28, 24],
      [5, -21, 26],
    ],
    3.6,
    'leather',
    28,
  )
  slab(f, cocoa, 0, -8, 23, 102, 21, 10, 4)
  dial(f, 0, -8, 30, 14, white, steel)
}
function kitten(body) {
  const p = bracket(body, 362)
  const f = trunk(p, 0xc58be9, 105, 92, 58, 18, 'enamel')
  for (const s of sides) {
    const ear = set(p, 35 * s, 42, 30, 0.13 * s)
    seal(
      ear,
      ink,
      [
        [-15, -6],
        [s * 11, 23],
        [15, -8],
      ],
      8,
      'enamel',
      3,
    )
    seal(
      set(ear, 0, 1, 9),
      aqua,
      [
        [-7, -3],
        [s * 6, 12],
        [7, -3],
      ],
      2,
      'lamp',
      1.3,
    )
  }
  slab(f, ink, 0, 7, 3, 89, 53, 16, 11, 'glass')
  for (const s of sides) slab(f, aqua, 21 * s, 10, 12, 7, 19, 5, 2, 'lamp')
  cord(
    f,
    aqua,
    [
      [-10, 4, 12],
      [-6, 1, 12],
      [0, 4, 12],
      [6, 1, 12],
      [10, 4, 12],
    ],
    1.62,
    'lamp',
    12,
  )
  for (const i of [-2, -1, 0, 1, 2]) stud(f, i * 12, -30, 1, i === 0 ? aqua : slate, 3.5, 'lamp')
}
function tracks(body) {
  const p = bracket(body, 360)
  const f = trunk(p, 0xd8dc2e, 76, 90, 39, 10, 'enamel')
  grille(set(f, 0, 0, 2), 49, 5, 11, slate)
  for (const s of sides) {
    const tread = set(p, 49 * s, -2, 20)
    slab(tread, ink, 0, 0, 0, 29, 120, 43, 9)
    for (let i = -3; i <= 3; i++) slab(tread, slate, 0, 15 * i, 23, 33, 11, 7, 2)
    stud(tread, 0, 45, 26, steel, 3.6)
    stud(tread, 0, -45, 26, steel, 3.6)
  }
  slab(f, orange, 0, -37, 3, 54, 15, 12, 4, 'enamel')
}
function journal(body) {
  const p = bracket(body, 366, -0.127)
  const f = trunk(p, 0x664334, 97, 81, 49)
  scrolls(set(p, 0, 19, 15), [wheat, pearl, birch, wheat])
  slab(f, 0x336c53, 0, 1, 1, 76, 71, 13, 8)
  slab(f, wheat, 0, 1, 8, 51, 52, 5, 3, 'cloth')
  cord(
    f,
    leather,
    [
      [-8, -18, 10],
      [0, -3, 11],
      [2, 19, 11],
    ],
    1.67,
    'leather',
    8,
  )
  leaf(f, -2, -5, -0.708, jade)
  leaf(f, 0, -7, 0.601, 0x749e3d)
  for (const s of sides) band(f, s * 38, 0, 67, leather, gilt, 9)
}
function ranger(body) {
  const p = bracket(body, 357)
  const f = trunk(p, 0x935c36, 85, 96, 54, 10, 'cloth')
  for (const x of [-32, -16, 0, 16, 32]) slab(f, birch, x, 0, 3, 11, 84, 9, 3, 'leather')
  for (const s of sides) slab(set(f, s * 24, 45, 7, -s * 0.44), 0x2b5846, 0, 0, 0, 62, 18, 27, 4)
  stud(f, 0, 12, 9, cocoa, 19, 'leather')
  stud(f, 0, 11, 12, ink, 14, 'velvet')
  slab(f, leather, 0, -13, 14, 51, 7, 21, 3)
  leaf(f, -22, -22, 0.55, jade)
  leaf(f, -24, -21, -0.37, 0x81b547)
  for (const s of sides) stud(f, s * 28, -31, 10, gilt, 3.4)
}
function pharmacy(body) {
  const p = bracket(body, 359)
  const f = trunk(p, cobalt, 85, 78, 51, 14, 'enamel')
  for (const j of [-1, 0, 1]) {
    const g = set(f, j * 24, 0, 1, -j * 0.09)
    bottle(g, [0x5bdd92, aqua, 0x8969ee][j + 1], 93 - j * 9, 11.5, pearl, 'glass')
    slab(g, white, 0, 7, 11, 8, 24, 3, 1.3, 'cloth')
    slab(g, jade, 0, 7, 13, 4, 9, 1, 0.4)
  }
  slab(f, pearl, 0, -14, 13, 93, 12, 8, 3, 'enamel')
  for (const s of sides) stud(f, s * 36, -14, 17, steel, 3.8)
}
function balloon(body) {
  const p = bracket(body, 361)
  const f = trunk(p, birch, 105, 77, 47)
  for (const y of [-30, -19, -8, 3, 14, 25])
    slab(f, y % 2 ? 0xbf7139 : 0xebad5c, 0, y, 3, 103, 8, 11, 3, 'leather')
  for (const x of [-39, -14, 14, 39]) slab(f, wheat, x, -3, 6, 5, 66, 6, 2, 'cloth')
  for (const s of sides) {
    bottle(set(p, s * 26, 38, 25, -s * 0.2), s === 1 ? rouge : orange, 58, 21, wheat, 'cloth')
    band(f, 42 * s, -1, 73, cocoa, gilt, 10)
    const sandbag = set(f, 29 * s, -29, 11, -s * 0.217)
    bead(sandbag, wheat, 0, -7, 0, 14, 22, 11, 'cloth')
    ring(sandbag, cocoa, 0, 9, 0, 10, 2.8, 'leather', 15, 0, Math.PI / 2)
  }
  dial(f, 0, 1, 15, 16)
}
function glider(body) {
  const p = bracket(body, 370)
  const rail = trunk(p, cobalt, 54, 98, 51)
  for (const s of sides) {
    const wing = set(p, 9 * s, 0, 17, -s * 0.15)
    seal(
      wing,
      pearl,
      [
        [0, 50],
        [76 * s, -19],
        [62 * s, -42],
        [2 * s, -26],
      ],
      10,
      'cloth',
      2.6,
    )
    seal(
      set(wing, 0, 0, 11),
      0x6aa8df,
      [
        [2 * s, 38],
        [63 * s, -17],
        [52 * s, -21],
        [5 * s, 19],
      ],
      3,
      'enamel',
      1,
    )
    cord(
      wing,
      steel,
      [
        [0, 46, 14],
        [24 * s, -27, 13],
        [62 * s, -41, 10],
      ],
      2.27,
      'pearl',
      11,
    )
  }
  band(rail, 0, 0, 89, leather, gilt, 22)
}
function signal(body) {
  const p = bracket(body, 368, 0.084)
  const f = trunk(p, slate, 66, 105, 42, 14, 'enamel')
  for (const s of sides) {
    const flag = set(p, s * 45, 13, 22, -s * 0.223)
    bottle(flag, s === 1 ? rouge : jade, 113, 14, steel, 'cloth')
    band(set(flag, 0, 0, 12), 0, 1, 32, ink, steel, 12)
  }
  for (const [j, c] of [0x62eebc, 0xf7b53e, 0xfa534c].entries()) {
    const bulb = set(f, 0, 31 * (1 - j), 2)
    stud(bulb, 0, 0, 0, c, 14, 'lamp')
    ring(bulb, ink, 0, 0, 4, 14, 3, 'enamel')
    slab(bulb, ink, 0, 13, 5, 37, 5, 23, 2)
  }
}
function turbines(body) {
  const p = bracket(body, 363)
  const f = trunk(p, 0x9d5b32, 104, 90, 57, 22, 'enamel')
  stud(f, 0, 1, 0, ink, 39, 'leather')
  spokeWheel(set(f, 0, 1, 8), 7, 37, 0x71c4c5)
  for (const s of sides) {
    bottle(set(p, s * 51, -3, 9), wheat, 92, 12, birch)
    slab(f, gilt, s * 42, -6, -2, 7, 44, 12, 3, 'gold')
  }
}
function aerial(body) {
  const p = bracket(body, 357)
  const f = trunk(p, pearl, 99, 81, 44, 10, 'enamel')
  for (const s of sides) {
    const frame = set(f, 0, 0, 0, 0.64 * s)
    slab(frame, slate, 0, 1, 2, 15, 127, 11, 4)
    for (const d of sides) {
      const rotor = set(frame, 0, d * 59, 8)
      ring(rotor, cobalt, 0, 0, 0, 19, 3.5, 'enamel', 23)
      slab(rotor, steel, 0, 0, 0, 40, 6, 5, 2, 'pearl').rotation.z = d * 0.429
      stud(rotor, 0, 0, 0, aqua, 6, 'lamp')
    }
  }
  slab(f, cobalt, 0, 0, 10, 52, 45, 16, 7, 'enamel')
  stud(f, 0, 1, 15, ink, 18, 'glass')
  ring(f, steel, 0, 1, 19, 17, 2.5, 'pearl')
  stud(f, -3, 4, 28, aqua, 5, 'lamp')
}
export const toolCases = {
  24: forge,
  25: stoker,
  26: welder,
  28: kitten,
  29: tracks,
  33: journal,
  35: ranger,
  37: pharmacy,
  40: balloon,
  41: glider,
  42: signal,
  43: turbines,
  45: aerial,
}
