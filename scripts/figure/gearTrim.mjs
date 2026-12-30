// Common tailoring tools, in uncoloured fabric. The bake keeps separate
// dye channels even when the pieces are combined into one joint.
import { rings, loft, band, cord, round, oval } from './limbsClay.mjs'
export const chalk = 0xffffff,
  linen = 0xfff0d6,
  brass = 0xffbe42,
  ice = 0xd8ecff,
  gunmetal = 0x55576e
export function dye(mesh, slot) {
  if (slot) mesh.userData.slot = slot
  return mesh
}

// A low-domed press stud, light panel or appliqué. Bow the back of the
// plate to match the sleeve, instead of balancing a flat box on a cylinder.
export function panel(parent, slot, finish, w, h, bevel, z, bow = 0, hex = chalk, power = 0.4) {
  const rows = [
    [0.8, -bevel],
    [0.96, -0.6 * bevel],
    [1, 0],
    [0.965, 0.55 * bevel],
    [0.87, 0.9 * bevel],
    [0.58, bevel],
    [0.002, bevel],
  ]
  return dye(
    rings(parent, hex, finish, 16, rows, ([r, d], u, v) => {
      const x = r * round(u, power),
        y = -r * round(v, power)
      return [w * x, h * y, z + d - bow * x * x]
    }),
    slot,
  )
}

export function feather(parent, y, r, h) {
  // Break up the rim with a soft fluted profile and short tufts along
  // its edge. The tufts grow out of the roll on both sides of the seam.
  const fluff = ([x, b, z], a) => {
    const k = 1 + 0.031 * Math.sin(13 * a + b * 26) + 0.017 * Math.cos(7 * a)
    return [x * k, b + y + 0.003 * Math.sin(7 * a), z * k]
  }
  loft(
    parent,
    linen,
    'cloth',
    [
      [-h * 0.47, r * 0.7],
      [-h * 0.53, r * 0.89],
      [-h * 0.41, r * 0.97],
      [-h * 0.27, r],
      [0, r * 1.016],
      [h * 0.31, r],
      [h * 0.46, r * 0.95],
      [h * 0.5, r * 0.84],
      [h * 0.29, r * 0.71],
    ],
    36,
    fluff,
  )
  for (let i = 0; i < 14; i++) {
    const a = (i * Math.PI) / 7
    oval(
      parent,
      i % 3 ? linen : 0xfff6e7,
      'cloth',
      Math.cos(a) * r * 0.83,
      y + h * 0.175 * Math.cos(i * 2.45),
      Math.sin(a) * r * 0.83,
      r * 0.25,
      h * 0.42,
      r * 0.26,
      8,
    )
  }
}

// Looped piping following an embroidered wave or chevron.
export function filigree(parent, r, y, height, turns = 8, metal = brass) {
  const points = Array.from({ length: turns * 6 }, (_, i) => {
    const a = (2 * Math.PI * i) / (turns * 6)
    return [r * Math.sin(a), y + height * Math.cos(a * turns), r * Math.cos(a)]
  })
  cord(parent, metal, 'gold', points, 0.0023, turns * 8, 5, true)
}

export function star(parent, z, size) {
  return rings(
    parent,
    brass,
    'gold',
    10,
    [
      [1, -0.003],
      [1, 0.001],
      [0.8, 0.005],
      [0.007, 0.01],
    ],
    ([r, d], u, v, a) => {
      const k = Math.round((a * 5) / Math.PI) % 2 ? 0.45 : 1
      return [v * k * size * r, u * k * size * r, z + d]
    },
  )
}

export function binding(parent, slot, kind, r, y, h, hex = chalk, bevel = 0.003, n = 20) {
  return dye(band(parent, hex, kind, r, y, h, bevel, n), slot)
}
