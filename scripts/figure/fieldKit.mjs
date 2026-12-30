// Passenger-specific backs. Coordinates use the 300-unit tailoring grid.
// Each load clips onto a harness on the coat, facing away from the train.
// Return the outer mounting plane so hardware follows the depth of the case.
import {
  set,
  bead,
  slab,
  cord,
  lathe,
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
} from './finery.mjs'

export {
  set,
  bead,
  slab,
  cord,
  lathe,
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
}
export const birch = 0xd89955,
  orange = 0xff7730,
  aqua = 0x64eaf3,
  ink = 0x272641,
  jade = 0x32806c,
  wheat = 0xffe4ad

export function bracket(body, y = 370, roll = 0) {
  const p = set(body, 0, y, -76, roll, Math.PI, 0.156)
  slab(p, cocoa, 0, 0, -12, 73, 66, 41, 11)
  for (const s of sides) {
    const loop = set(p, s * 34, 17, -12, -s * 0.28)
    slab(loop, leather, 0, 0, -4, 15, 71, 22, 5)
    stud(loop, 0, 27, 7, gilt, 2.6)
  }
  return p
}
export function trunk(g, tone, width = 108, height = 86, depth = 49, radius = 12, material = 'leather') {
  const base = depth / 2 - 7
  slab(g, tone, 0, 0, base, width, height, depth, radius, material)
  return set(g, 0, 0, depth - 7)
}
export function band(g, x, y, h, c = leather, metal = gilt, w = 12) {
  const strap = set(g, x, y)
  slab(strap, c, 0, 0, 2, w, h, 7, 2.5)
  slab(strap, c, 0, 0, 4, w + 2, 13, 8, 3)
  buckle(set(strap, 0, 0, 9), w + 6, 14, metal)
  stud(strap, 0, -0.32 * h, 6, metal, 2.3)
}
export function bottle(g, c, h = 82, r = 16, cap = steel, kind = 'enamel') {
  const a = h * 0.5
  lathe(
    g,
    c,
    [
      [-a, 0.5],
      [-a, r * 0.71],
      [-a + 4, r],
      [a - 13, r],
      [a - 8, r * 0.9],
      [a - 4, r * 0.6],
      [a - 4, 0.5],
    ],
    kind,
    16,
  )
  lathe(
    g,
    cap,
    [
      [a - 9, r * 0.51],
      [a - 6, r * 0.68],
      [a + 1, r * 0.68],
      [a + 2, 0.5],
    ],
    'gold',
    12,
  )
  for (const y of [-a + 10, a - 20]) ring(g, cap, 0, y, 0, r, 2.3, 'gold', 16, 0, Math.PI / 2)
}
export function roll(g, tone, length = 131, r = 18, binding = cocoa) {
  const a = length / 2
  const tube = set(g, 0, 0, 0, -Math.PI / 2)
  lathe(
    tube,
    tone,
    [
      [-a, 1],
      [-a, r * 0.85],
      [-a + 4, r],
      [a - 4, r],
      [a, r * 0.85],
      [a, 1],
    ],
    'cloth',
    18,
  )
  for (const s of sides) {
    cord(
      tube,
      binding,
      Array.from({ length: 28 }, (_, j) => {
        const t = j / 27
        return [r * t * Math.cos(12 * t), s * (a + 0.2 - t * t), r * t * Math.sin(12 * t)]
      }),
      1.28,
      'leather',
      29,
      5,
    )
    const strap = set(tube, 0, a * 0.55 * s)
    lathe(
      strap,
      binding,
      [
        [-6, r * 0.91],
        [-5, r + 1.22],
        [5, r + 1.22],
        [6, r * 0.91],
      ],
      'leather',
      16,
    )
    stud(strap, 0, 0, r + 1, gilt, 2.5)
  }
}
export function dial(p, x, y, z, r, c = pearl, metal = gilt, hand = rouge) {
  const g = set(p, x, y, z)
  bead(g, slate, 0, 0, -1, r + 2, r + 2, 7, 'leather', 0, 0, 0, 14)
  bead(g, c, 0, 0, 3, r, r, 4, 'enamel', 0, 0, 0, 16)
  ring(g, metal, 0, 0, 4, r, 3.5, 'gold')
  for (let j = 0; j < 12; j++) {
    const t = set(g, 0, 0, 6, (j * tau) / 12)
    slab(t, metal, 0, r - 5, 0, j % 3 ? 1.9 : 3.1, j % 3 ? 3 : 7, 2, 0.75, 'gold')
  }
  const needle = set(g, 0, 0, 8, -0.69)
  slab(needle, hand, 0, r * 0.275, 0, 3.4, r * 0.97, 2.7, 1.2, 'enamel')
  stud(needle, 0, 0, 1, metal, 3.3)
}
export function arc(p, c, r, start, angle, width, z = 0, kind = 'enamel') {
  cord(
    p,
    c,
    Array.from({ length: 12 }, (_, i) => {
      const a = start + (angle * i) / 11
      return [r * Math.cos(a), r * Math.sin(a), z]
    }),
    width,
    kind,
    16,
    7,
  )
}
export function spokeWheel(g, n, r, c, hub = gilt) {
  ring(g, ink, 0, 0, 0, r, 5.3, 'leather')
  ring(g, hub, 0, 0, 2.4, r - 3, 2.1)
  for (let j = 0; j < n; j++) {
    const blade = set(g, 0, 0, 2, (j * tau) / n)
    bead(blade, c, -3, r * 0.51, 0, r * 0.2, r * 0.48, 4, 'enamel', 0.32, 0, 0, 9)
  }
  stud(g, 0, 0, 3, hub, r * 0.23)
}
export function grille(g, w, n, spacing, c) {
  for (let k = 0; k < n; k++)
    slab(g, c, 0, spacing * (k - (n - 1) * 0.5), 0, w, spacing * 0.48, 6, 1.6, 'enamel')
}
export function leaf(g, x, y, angle, c) {
  const sprout = set(g, x, y, 1, angle)
  bead(sprout, c, 0, 13, 0, 7, 16, 4, 'velvet', 0, 0, 0, 10)
  cord(
    sprout,
    wheat,
    [
      [0, 0, 1],
      [0, 7, 4],
      [0, 22, 3],
    ],
    1.08,
    'cloth',
    5,
  )
}
export function shield(g, c, w = 32) {
  const p = set(g)
  p.scale.setScalar(w / 32)
  seal(
    p,
    c,
    [
      [-30, 26],
      [0, 32],
      [30, 26],
      [28, -6],
      [19, -21],
      [0, -34],
      [-19, -21],
      [-28, -6],
    ],
    6,
    'enamel',
    2.4,
  )
  return p
}
export function scrolls(g, colors) {
  for (const [j, c] of colors.entries()) {
    const tube = set(
      g,
      (j - (colors.length - 1) / 2) * 22,
      j % 2 ? 5 : -4,
      0,
      (j - (colors.length - 1) / 2) * -0.082,
    )
    bottle(tube, c, 95 - j * 3, 11, leather, 'cloth')
  }
}
