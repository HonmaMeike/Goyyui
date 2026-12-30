import { group, cloth, seam, steps, sides } from './outfitTailor.mjs'
import { set, cord, bead, petals, lathe, ring, gilt, white, star } from './jewels.mjs'
import { fringe } from './dynasty.mjs'
import { overdress } from './robe.mjs'

const butter = 0xffdd8f,
  ivory = 0xffefd2,
  wine = 0x8f1632,
  cherry = 0xd32143
function tailor(parent, surface) {
  const point = (x, y, h = 0) => surface(x / 1000, y / 1000, h / 300)
  function line(fn, r = 1.52, c = gilt, n = 24) {
    const nodes = steps(n, (t) => point(...fn(t)))
    seam(parent, c, nodes, r / 300, n, c === gilt ? 'gold' : 'pearl')
  }
  function ribbon(fn, width, c = gilt) {
    cloth(
      parent,
      c,
      5,
      21,
      (u, t) => {
        const [x, y, h = 4] = fn(t)
        const s = Math.sin(t * Math.PI)
        return point(x + width * (u - 0.5) * Math.pow(s, 0.69), y, h + 1.64 * Math.sin(u * Math.PI) * s)
      },
      { flip: true },
      c === gilt ? 'gold' : 'pearl',
    )
  }
  function sprig(x, y, side = 1, scale = 1) {
    const trail = (t) => [x + side * scale * (73 * t + 14 * Math.sin(t * 5.68)), y - 410 * t * scale, 4]
    line(trail, 1.73, gilt, 31)
    for (let k = 0; k < 6; k++) {
      const t = (k + 0.29) / 7.4
      const [px, py] = trail(t)
      const s = k % 2 ? side : -side
      const b = (f) => [
        px + scale * s * (19 * f + 8 * Math.sin(Math.PI * f)),
        py - scale * (77 * f + 10 * Math.sin(Math.PI * f)),
        5,
      ]
      ribbon(b, 12 * scale)
      line(b, 0.971, ivory, 13)
    }
    const [px, py] = trail(1)
    const p = point(px, py, 6)
    const flower = set(parent, p.x * 300, p.y * 300, p.z * 300, 0.19, -0.73)
    petals(flower, ivory, 16 * scale, 0xf99945, 'pearl')
  }
  return { point, line, ribbon, sprig }
}

function goldBird(g, panel) {
  const { point, ribbon, line, sprig } = tailor(g, panel)
  const coral = 0xf4972b
  for (let i = 0; i < 6; i++) {
    const dir = i % 2 ? 1 : -1
    const curve = (f) => [
      78 + f * (24 + 13 * i) + (0.55 + 0.111 * i) * Math.sin(f * 5.2) * 31 + 7 * i,
      440 + f * (386 - i * 21) + Math.sin(f * 5) * 24,
      6 - i * 0.39,
    ]
    ribbon(curve, 21 + 2.3 * i, i % 2 ? gilt : butter)
    line(
      (f) => {
        const [x, y, z] = curve(f)
        return [x + 2 * dir, y, z + 1.66]
      },
      1.11,
      ivory,
    )
  }
  // Crown, two curling wings and a beak, all caught by the same folds.
  for (let j = 0; j < 6; j++) {
    const plume = (t) => [
      95 + (39 + 10 * j) * t + 6 * j + 13 * Math.sin(t * 2),
      474 - 19 * j - (155 + j * 7) * t + 76 * Math.sin(Math.PI * t),
      7,
    ]
    ribbon(plume, 26, j % 3 ? gilt : butter)
    line(
      (f) => {
        const [x, y, z] = plume(f)
        return [x + 1, y, z + 2]
      },
      0.883,
      ivory,
    )
  }
  ribbon((t) => [115 - 51 * t - 17 * Math.sin(t * 3.7), 495 - 224 * t, 9], 26)
  line((t) => [76 - 16 * t - 16 * Math.sin(t * 3.7), 379 - 113 * t, 11], 1.22, ivory)
  const p = point(66, 284, 10)
  const face = set(g, p.x * 300, p.y * 300, p.z * 300, 0.067, -0.61)
  bead(face, gilt, 0, 0, 0, 10, 9, 5, 'gold')
  bead(face, wine, 1, 3, 5, 2.45, 2.17, 2.5, 'glass')
  bead(face, coral, 12, 1, 2, 7, 2.7, 3, 'gold', -0.31)
  for (let i = 0; i < 3; i++) {
    line((t) => [62 - 34 * t + 6 * i, 284 - (62 + i * 28) * t + 23 * Math.sin(t * 3.14), 8], 1.39)
  }
  sprig(236, 794, 1, 0.825)
}
function plumTree(g, panel, hue) {
  const { point, line, sprig } = tailor(g, panel)
  sprig(54, 782, 1, 1.101)
  for (let j = 0; j < 3; j++) {
    const curve = (t) => [
      52 + 39 * j + (88 - j * 8) * t + 17 * Math.sin(7 * t + j),
      702 - 456 * t + 73 * j,
      6,
    ]
    line(curve, 2.06, gilt)
    for (let i = 0; i < 3; i++) {
      const [x, y, z] = curve((i + 0.41) / 3)
      const p = point(x, y, z + 2)
      const c = set(g, p.x * 300, p.y * 300, p.z * 300, 0.36 * j, x > 100 ? 0.81 : 0.69)
      petals(c, gilt, i === 2 ? 16 : 12.8, hue, 'gold')
      petals(set(c, 1, 1, 3, 0.56), hue, i === 2 ? 13.37 : 9.8, ivory, 'velvet')
    }
  }
}
function mantle(body, hue) {
  for (const s of sides) {
    const g = set(body, s * 74, 428, 14, 0, 0.26 * s, -0.462)
    const flap = lathe(
      g,
      hue,
      [
        [-6, 33, 31],
        [-4, 37, 33],
        [3, 36, 34],
        [12, 29, 26],
        [16, 22, 21],
        [17, 11, 11],
        [19, 1, 1],
      ],
      'velvet',
    )
    flap.rotation.z = -0.172 * s
    for (let j = 0; j < 2; j++)
      ring(g, gilt, 0, -3 + j * 11, 0, 35.34 - j * 4.9, 2, 'gold', 24, 0, Math.PI * 0.5)
    petals(set(g, s * 3, 4, 31, 0.283 * s, 0.28 * s), gilt, 14, hue, 'gold', 6)
  }
}
export function regalia(g, id) {
  const short = [30, 38, 39, 44, 46, 54, 74].includes(id)
  const hem = group(g, 'hem', 0, 1.08, 0)
  const panel = overdress(short)
  const mirror = (u, t, d = 0) => panel(1 - u, t, d)
  if (id === 54) {
    for (const side of [panel, mirror]) {
      const { line, point } = tailor(hem, side)
      for (let j = 0; j < 10; j++) {
        const x = 15 + j * 49
        const edge = [
          [-22, 831],
          [0, 902],
          [22, 831],
          [0, 735],
          [-22, 831],
        ]
        for (let i = 0; i < 4; i++) {
          const [u, v] = edge[i],
            [a, b] = edge[i + 1]
          line((t) => [x + u + (a - u) * t, v + (b - v) * t, 5], 1.55, gilt, 5)
        }
        const p = point(x, 826, 6)
        bead(hem, butter, 300 * p.x, 300 * p.y, 300 * p.z, 3.81, 4.15, 3.96, 'gold')
      }
    }
  } else if (id === 44 || id === 46) {
    for (const side of [panel, mirror]) {
      const { line, sprig, point } = tailor(hem, side)
      if (id === 46) sprig(44, 788, 1, 1.197)
      for (let j = 0; j < 4; j++) {
        line(
          (t) => [19 + 49 * j + 24 * (1 - Math.cos(t * Math.PI)), 876 - 115 * Math.sin(t * Math.PI), 5],
          1.61,
          gilt,
          15,
        )
        const p = point(43 + 49 * j, 717, 5)
        star(set(hem, p.x * 300, p.y * 300, p.z * 300, 0.113, -0.61), j % 2 ? 5 : 7, gilt, ivory, 4)
      }
    }
  } else if (id === 38 || id === 39) {
    plumTree(hem, panel, id === 38 ? 0xebb9ff : 0xf9fade)
    const { sprig } = tailor(hem, mirror)
    sprig(44, 890, 1, 1.122)
    sprig(127, 850, 1, 0.89)
    for (const s of sides) {
      const border = (u, t, d = 0) => panel(0.5 + s * u, t, d)
      tailor(hem, border).sprig(58, 781, 1, 0.95)
    }
  } else if (id === 30) {
    goldBird(hem, panel)
    const { sprig } = tailor(hem, mirror)
    sprig(55, 904, 1, 1.017)
    sprig(134, 907, 1, 0.882)
    mantle(g, 0x721737)
  } else if (id === 79) {
    goldBird(hem, mirror)
    const { sprig } = tailor(hem, panel)
    sprig(49, 795, 1, 1.142)
    sprig(133, 741, 1, 0.776)
    mantle(g, wine)
    for (const s of sides) {
      const trailing = (u, t, d = 0) => panel(0.5 + s * u, t, d)
      tailor(hem, trailing).sprig(0.044 * 1000, 802, 1, 0.811)
    }
    const sash = set(hem, 10, -8, 97, -0.08)
    cord(
      sash,
      gilt,
      [
        [0, 0, -15],
        [3, -63, 22],
        [0, -127, 39],
        [-11, -167, 51],
      ],
      2.12,
      'gold',
    )
    for (let i = 0; i < 3; i++) {
      const jewel = set(sash, 4 - i * 4, -51 - 46 * i, 20 + 15 * i, 0.11)
      star(jewel, i === 1 ? 14 : 11, gilt, cherry, 4)
    }
    fringe(set(sash, -11, -163, 51, 0.202), gilt, 52)
  } else if (id === 78) {
    goldBird(hem, mirror)
    plumTree(hem, panel, white)
    mantle(g, 0x142450)
  } else if (id === 74) {
    plumTree(hem, panel, 0xff9cb7)
    plumTree(hem, mirror, 0xffc9d6)
    mantle(g, 0xed79aa)
  } else if (id === 75) {
    mantle(g, 0x28316d)
    for (const side of sides) {
      const { line } = tailor(hem, side === 1 ? panel : mirror)
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++) {
          for (let k = 0; k < 3; k++) {
            line(
              (t) => [
                45 + i * 55 + 23 * (j % 2) + (23 - k * 6) * Math.cos(t * Math.PI),
                744 - j * 157 - (94 - k * 21) * Math.sin(t * Math.PI),
                // Sink the ends of each arched stitch into the moving hem.
                0.9 + 3.9 * Math.sin(t * Math.PI),
              ],
              1.52,
              k === 2 ? gilt : ivory,
              16,
            )
          }
        }
    }
  }
}
