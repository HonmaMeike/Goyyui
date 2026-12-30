import {
  set,
  seal,
  bead,
  stud,
  slab,
  ring,
  star,
  sides,
  gilt,
  white,
  cocoa,
  chain,
  cord,
  leather,
} from './finery.mjs'
import { v, cloth, seam, steps } from './outfitTailor.mjs'

// Curved velvet pennants. Stitch the inlay and edge binding on the same
// surface as the pleats so the chart also reads from the rear.
export function sextantCloak(body) {
  for (const side of sides) {
    const point = (u, t, height = 0) => {
      const rib = u * 15.2 + 0.62 * Math.cos(t * 5) + side * 0.24
      const flare = t * t * (1.07 - 0.17 * u)
      const x = side * (3 + u * (76 + 88 * flare) + flare * 16)
      const y = 429 - 15 * u - (263 + 12 * side) * t + flare * (23 * Math.sin(u * 5.4) + 29 * u * u)
      const z =
        -79 + 51 * u * u - 63 * flare + 15 * Math.sin(t * 4.1) * u + (3.7 + t * 9.4) * Math.cos(rib) + height
      return v(x / 300, y / 300, z / 300)
    }
    for (const face of sides) {
      const h = face * 2.4
      cloth(
        body,
        face > 0 ? 0x234660 : 0x252842,
        22,
        21,
        (u, t) => point(u, t, h),
        { flip: face === side },
        'velvet',
      )
      for (const [f, s] of [
        [0.824, 0.004],
        [0.873, 0.009],
        [0.97, 0.004],
      ]) {
        seam(
          body,
          gilt,
          steps(28, (u) => point(u, f, h * 1.33)),
          s,
          30,
          'gold',
        )
      }
      const stars = [
        [0.1, 0.47],
        [0.27, 0.4],
        [0.36, 0.55],
        [0.54, 0.598],
        [0.75, 0.53],
        [0.78, 0.683],
        [0.92, 0.745],
      ]
      const mark = ([u, t]) => point(u, t, h * 1.62)
      for (let k = 1; k < stars.length; k++) {
        const [u, t] = stars[k - 1],
          [x, y] = stars[k]
        seam(
          body,
          gilt,
          steps(4, (p) => mark([u + p * (x - u), t + p * (y - t)])),
          0.0043,
          5,
          'gold',
        )
      }
      stars.forEach((p, i) => {
        const a = mark(p).multiplyScalar(300)
        const node = set(body, a.x, a.y, a.z, i * 0.72, face < 0 ? Math.PI : 0)
        if (i === 3 || i === 5) star(node, i === 3 ? 9 : 8, gilt, white, 4)
        else stud(node, 0, 0, 0, white, 3.21, 'pearl')
      })
    }
    for (const u of [0, 1]) {
      seam(
        body,
        gilt,
        steps(22, (t) => point(u, t)),
        0.012,
        27,
        'gold',
      )
    }
    seam(
      body,
      gilt,
      steps(25, (u) => point(u, 1)),
      0.012,
      32,
      'gold',
    )
  }
  const compass = set(body, 86, 298, 62, -0.27, 0.58)
  ring(compass, gilt, 0, 0, 21, 20, 3.4, 'gold', 26)
  bead(compass, 0x163c52, 0, 0, 18, 20, 20, 6, 'glass')
  star(set(compass, 0, 0, 23), 18, white, gilt, 8)
  seal(
    set(compass, 0, 0, 26, -0.41),
    0xdf4e4e,
    [
      [0, 16],
      [4, 0],
      [0, -15],
      [-3, 0],
    ],
    2,
    'enamel',
    0.56,
  )
  chain(
    body,
    [
      [29, 304, 74],
      [58, 278, 78],
      [70, 299, 81],
      [87, 321, 74],
    ],
    gilt,
    1.6,
    16,
  )
}

export function courierRoll(body) {
  const satchel = set(body, 95, 308, 48, -0.17, 0.83)
  slab(satchel, leather, 0, -8, 6, 62, 75, 29, 9)
  for (const s of sides) {
    const paper = set(satchel, 4 * s, 14, 7 + 5 * s, -s * 0.25)
    slab(paper, white, 0, 5, 0, 52, 47, 5, 2, 'cloth')
    cord(
      paper,
      0xd57261,
      [
        [-25, 26, 3],
        [0, 10, 3],
        [25, 27, 3],
      ],
      1.61,
      'velvet',
      7,
    )
    stud(paper, 0, 10, 4, 0xbd332b, 5.5, 'enamel')
    slab(satchel, cocoa, 15 * s, -13, 19, 10, 64, 7, 1.72)
    slab(satchel, gilt, 15 * s, -12, 24, 15, 8, 5, 2, 'gold')
  }
  slab(satchel, 0xa56d44, 0, -14, 17, 57, 54, 14, 6)
  for (let i = 0; i < 7; i++) slab(satchel, 0xffdea0, -23 + 7.5 * i, -33, 25, 4.6, 1.53, 1, 0.5, 'cloth')
  // A mail tube slung diagonally across the back with a rolled railway map.
  const tube = set(body, 0, 364, -95, -1.177)
  bead(tube, leather, 0, 0, 0, 29, 129, 29, 'leather', 0, 0, 0, 18)
  for (const s of sides) {
    const cap = set(tube, 0, s * 93, 0, 0, 0, Math.PI / 2)
    ring(cap, gilt, 0, 0, 0, 24, 4, 'gold', 18)
    bead(cap, 0xf2d2a4, 0, 0, -s * 14, 19, 19, 31, 'cloth')
    ring(cap, cocoa, 0, 0, -s * 41, 10, 2.72, 'leather', 14)
  }
  slab(tube, 0xbe794a, 0, 0, -26, 53, 68, 9, 6)
  const strap = set(tube, 0, 0, -31, 0, Math.PI)
  star(strap, 19, gilt, white, 5)
}
