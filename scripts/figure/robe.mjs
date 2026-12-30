// A separate garment over the joints. The high waist, split front and
// scalloped train all follow the same folds, even during a seated animation.
import { cloth, seam, block, steps, group, v, tau, sides, belt } from './outfitTailor.mjs'
import { neckband } from './outfitCollars.mjs'
import { set, bead, cord, ring, petals, star, lathe, white, gilt } from './jewels.mjs'
import { fringe, pendant } from './dynasty.mjs'

const honey = 0xffcf5e
function trace(g, fn, n = 18, r = 0.006, c = gilt) {
  return seam(g, c, steps(n, fn), r, n + 1, c === gilt || c === honey ? 'gold' : 'velvet')
}
function border(g, path, offset, n) {
  trace(g, (t) => path(t, offset, 0.004), n, 0.009)
  trace(g, (t) => path(t, offset + 0.028, 0.005), n, 0.0039, honey)
}

// Relief embroidery. Parameter space is deliberately curved to follow the
// weave of the actual cloth. A leaf carries a narrow satin highlight.
function leaf(g, point, x, y, w, h, slant) {
  const sample = (u, t, d = 0) => {
    const r = Math.pow(Math.sin(t * Math.PI), 0.81)
    return point(x + t * slant + (u - 0.5) * w * r, y + h * t, 0.005 + d + 0.009 * r * Math.sin(u * Math.PI))
  }
  cloth(g, gilt, 4, 11, sampleWrap(sample), { flip: true }, 'gold')
  trace(g, (t) => sample(0.5, t, 0.001), 11, 0.0031, 0xffeda8)
}

const sampleWrap = (fn) => (u, t) => fn(u, t)
function damask(g, surface, x, y, size, hand = 1) {
  const vine = (t, d = 0) => {
    const a = t * 6.28,
      r = (1 - 0.74 * t) * size
    return surface(x + hand * 0.0132 * r * Math.cos(a), y - 0.151 * r * Math.sin(a), 0.009 + d)
  }
  trace(g, (t) => vine(t), 25, 0.005)
  for (let j = 0; j < 4; j++) {
    const p = 0.086 * j - 0.053
    leaf(
      g,
      surface,
      x - hand * (0.014 + 0.007 * j) * size,
      y + size * p * 0.586,
      0.0101 * size,
      0.075 * size,
      hand * (-0.016 + j * 0.006) * size,
    )
  }
  const c = vine(1)
  bead(g, honey, c.x * 300, c.y * 300, c.z * 300, 3.06, 3.47, 3.06, 'gold')
}

const hemLine = (base, folds, spread, start, flute, lift) => {
  const point = (u, t, d = 0) => {
    const a = start + (tau - 2 * start) * u
    const r = Math.cos(a * folds + 0.65 * t + 0.262)
    const ripple = t * (flute * r + 0.011 * Math.sin(24 * a + 0.5))
    const w = 0.25 + spread * t ** 0.835 + ripple + d
    const turn = -0.078 * Math.sin(t * 2.2)
    const z = 0.018 + Math.cos(a + turn) * (w - 0.036) + t * 0.033
    const rise = lift * Math.max(0, Math.cos(a)) ** 2 - 0.062 * Math.max(0, -Math.cos(a)) + 0.016 * r
    const p = v(Math.sin(a + turn) * w, (-1.08 + base + rise) * t, z)
    p.value = 0.904 + 0.095 * r
    return p
  }
  return point
}
export const overdress = (short) =>
  hemLine(short ? 0.596 : 0.21, 13, short ? 0.264 : 0.283, 0.267, 0.037, short ? 0.055 : 0.159)
function robeSkirt(g, short) {
  const hem = group(g, 'hem', 0, 1.08, 0)
  const under = hemLine(short ? 0.469 : 0.177, 17, short ? 0.195 : 0.195, 0, 0.021, short ? 0.077 : 0.055)
  cloth(hem, 'scarf', 119, 16, sampleWrap(under), { wrapU: true, flip: true }, 'velvet')
  border(hem, under, 0.951, 144)
  const outer = overdress(short)
  cloth(hem, 'coat', 128, 19, sampleWrap(outer), { flip: true }, 'velvet')
  border(hem, outer, 0.95, 143)
  // The lined reverse of the open robe is visible when turning it over.
  cloth(hem, 'lining', 128, 4, (u, t) => outer(u, 0.9 + 0.1 * t, -0.005), { flip: false }, 'cloth')
  for (const s of sides) {
    const path = (u, t, d) => outer(s === -1 ? 1 - u : u, t, d)
    const edge = set(hem)
    trace(edge, (t) => path(0, t, 0.006), 29, 0.0096)
    trace(edge, (t) => path(0.009, t, 0.007), 26, 0.0046)
    trace(edge, (t) => path(0.014, t, 0.007), 24, 0.0026, 0xffde8c)
    for (let n = 0; n < 6; n++) {
      const p = path(0.006, 0.25 + n * 0.124, 0.016)
      bead(edge, honey, p.x * 300, p.y * 300, p.z * 300, 2.31, 3.71, 2.31, 'gold')
    }
    for (let i = 0; i < 4; i++)
      damask(edge, path, 0.082 + 0.102 * i, 0.803 + (i % 2) * 0.023, short ? 0.721 : 0.841, s)
    for (let i = 0; i < 6; i++) {
      trace(
        edge,
        (t) => path(0.031 + 0.077 * i + t * 0.064, 0.914 - 0.083 * Math.sin(Math.PI * t), 0.006),
        18,
        0.0038,
      )
    }
  }
  return hem
}

function collar(g, suit) {
  const { point } = suit
  neckband(g, 'scarf', gilt)
  lathe(
    g,
    'coat',
    [
      [431, 63, 51],
      [447, 61, 53],
      [462, 47, 43],
      [473, 43, 41],
      [479, 46, 42],
      [481, 37, 35],
    ],
    'velvet',
    36,
  )
  for (const h of [453, 469])
    cord(
      g,
      gilt,
      Array.from({ length: 34 }, (_, j) => [
        (h > 460 ? 44 : 56) * Math.sin((j * tau) / 34),
        h,
        (h > 460 ? 41.86 : 51) * Math.cos((j * tau) / 34),
      ]),
      2.36,
      'gold',
      35,
      6,
      true,
    )
  for (const s of sides) {
    const stripe = (q, t, d = 0) =>
      point(s * (0.818 - 1.518 * t) + 0.361 * (q - 0.5), 1.513 - 0.366 * t, (s === 1 ? 0.015 : 0.035) + d)
    cloth(g, 'scarf', 9, 22, sampleWrap(stripe), { flip: true }, 'velvet')
    for (const v of [0.031, 0.935]) trace(g, (t) => stripe(v, t, 0.006), 25, 0.007)
    for (let j = 0; j < 16; j++) {
      const p = stripe(0.5, j / 15, 0.009)
      bead(g, j % 3 ? honey : white, p.x * 300, p.y * 300, p.z * 300, 2.77, 3.05, 2.87, 'pearl', 0, 0, 0, 8)
    }
  }
  const gem = set(g, 0, 423, 74)
  petals(gem, gilt, 22, 'badge', 'gold', 6)
  star(set(gem, 0, 0, 7), 14, honey, 'badge', 4)
  const sash = belt(suit, { leather: 'scarf', rim: gilt, h: 0.121, width: 0.118 })
  petals(set(sash, 0, 0, 9), gilt, 22, 'accent', 'gold', 8)
}

export function bellSleeves(g, s) {
  const side = s < 0 ? 'L' : 'R'
  // The named anchors merge with the existing armature in form.js.
  const shoulder = group(g, 'sleeve' + side, 0.255 * s, 1.392, 0)
  const fore = group(g, 'fore' + side, 0.255 * s, 1.178, 0)
  for (const upper of [true, false]) {
    const part = upper ? shoulder : fore
    const edge = (q, t, d = 0) => {
      const a = q * tau
      const fold = Math.cos(a * 7 + 0.327 + 0.2 * Math.sin(t * 6))
      const r = (upper ? 0.099 + 0.014 * Math.cos(5 * t) : 0.127 + t * t * 0.064) + 0.009 * fold + d
      const p = v(r * Math.sin(a), upper ? 0.025 - t * 0.208 : 0.039 - 0.219 * t, Math.cos(a) * r)
      p.value = 0.899 + 0.084 * fold + 0.024 * Math.cos(12 * t + a * 3)
      return p
    }
    cloth(part, 'coat', 42, 12, sampleWrap(edge), { wrapU: true, flip: true }, 'velvet')
    for (const t of upper ? [0.194, 0.251] : [0.636, 0.889, 0.976]) {
      trace(part, (u) => edge(u, t, 0.004), 48, upper ? 0.0047 : 0.0062)
    }
    if (upper) {
      for (let i = 0; i < 7; i++)
        trace(part, (t) => edge((i + t) / 7, 0.296 + 0.183 * Math.sin(Math.PI * t), 0.004), 12, 0.0044)
    } else {
      cloth(part, 'lining', 42, 3, (u, t) => edge(u, 0.695 + 0.298 * t, -0.005), { wrapU: true }, 'cloth')
      cloth(
        part,
        'scarf',
        42,
        3,
        (u, t) => edge(u, 0.695 + 0.148 * t, 0.006),
        { wrapU: true, flip: true },
        'velvet',
      )
      for (let i = 0; i < 13; i++)
        trace(part, (t) => edge((i + t) / 13, 0.695 + 0.136 * Math.sin(t * Math.PI), 0.009), 11, 0.0041)
    }
  }
}

export function ceremony(g, short = false) {
  const suit = block(g, { hem: 0.946, wrapped: true, puff: 0.012, finish: 'velvet' })
  const hem = robeSkirt(g, short)
  collar(g, suit)
  for (const s of sides) bellSleeves(g, s)
  const charm = set(hem, -32, -12, 93, -0.039, -0.245)
  ring(charm, gilt, 0, -8, 0, 9.4, 2.21)
  pendant(set(charm, 0, -15, 0, -0.073), short ? 32 : 51, 'badge')
  fringe(set(charm, -5, short ? -61 : -81, 0, -0.31), 'accent', short ? 42 : 60)
}
export const silkDress = (g) => ceremony(g, true)
