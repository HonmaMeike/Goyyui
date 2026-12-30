import { bag } from './wardrobeBag.mjs'
import { bow } from './wardrobeBow.mjs'
import { cape } from './wardrobeCape.mjs'
import { wool, navy, gold, tau, v, steps, bell, mix, drape, pill, cord, group } from './wardrobeTools.mjs'

// Measurements in the neutral torso frame, from the hem to the neck.
// The underlap closes below the bow, then opens into a soft inverted V.
const rows = [
  // y, half-width, half depth, centre Z, half opening
  [0.914, 0.334, 0.291, 0.026, 0.057],
  [0.922, 0.339, 0.297, 0.026, 0.055],
  [0.941, 0.334, 0.291, 0.026, 0.051],
  [0.971, 0.325, 0.282, 0.026, 0.045],
  [0.997, 0.312, 0.273, 0.026, 0.039],
  [1.035, 0.293, 0.261, 0.025, 0.031],
  [1.069, 0.276, 0.248, 0.024, 0.023],
  [1.107, 0.257, 0.237, 0.023, 0.015],
  [1.141, 0.241, 0.227, 0.022, 0.008],
  [1.174, 0.228, 0.218, 0.021, 0.003],
  [1.206, 0.221, 0.212, 0.021, 0.001],
  [1.235, 0.218, 0.209, 0.021, 0.001],
  [1.258, 0.217, 0.207, 0.02, 0.001],
  [1.281, 0.218, 0.205, 0.02, 0.001],
  [1.309, 0.222, 0.206, 0.019, 0.001],
  [1.35, 0.231, 0.207, 0.018, 0.001],
  [1.391, 0.237, 0.198, 0.015, 0.001],
  [1.434, 0.233, 0.181, 0.01, 0.001],
  [1.47, 0.203, 0.157, 0.003, 0.001],
  [1.513, 0.127, 0.118, 0.001, 0.001],
  [1.539, 0.092, 0.094, 0.001, 0.001],
]

function section(y) {
  if (y <= rows[0][0]) return rows[0]
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1],
      b = rows[i]
    if (y <= b[0]) return a.map((p, j) => mix(p, b[j], (y - a[0]) / (b[0] - a[0])))
  }
  return rows.at(-1)
}

function coat(a, y, lift = 0) {
  const [, w, d, z] = section(y)
  const x = Math.sin(a),
    f = Math.cos(a)
  const crease = bell((y - 1.245 + 0.048 * f) / 0.08) * x * x
  const fold =
    0.004 * Math.sin(12 * a - 4 * y) * bell((y - 1.42) / 0.14) +
    0.004 * Math.sin(9 * a + 0.8) * bell((y - 0.922) / 0.152) +
    0.008 * Math.sin(65 * y + 2.8 * f + 0.53 * x) * crease +
    0.005 * Math.sin(23 * a - 4 * y) * bell((y - 1.357) / 0.101) +
    0.007 * bell((y - 1.154 + 0.092 * f - 0.03 * x) / 0.028) * x * x -
    0.006 * bell((y - 1.191 + 0.079 * f - 0.03 * x) / 0.026) * x * x
  const seam =
    0.0048 * bell((Math.abs(x) - 0.619) / 0.048) +
    0.0038 * bell((Math.abs(x) - 0.337) / 0.063) * (f < 0 ? 1 : 0)
  const h = y + 0.021 * x * x * bell((y - 0.914) / 0.14)
  // The soft lower front compresses where the mail bag rests.
  const press = 0.064 * bell((y - 0.916) / 0.148) * bell((1 - Math.cos(a + 0.923)) / 0.112)
  const r = lift + fold - seam - press
  return v(x * (w + r), h, z + f * (d + r))
}

function slit(y, extra = 0) {
  const [, w, , , opening] = section(y)
  return Math.asin((opening + extra) / w)
}

function jacket(g) {
  // Wrap the fabric back under at the hem so a low camera sees the lining.
  const hem = [
    [0.917, -0.017],
    [0.912, -0.013],
    [0.91, -0.007],
    [0.911, -0.002],
    ...rows.flatMap(([y], i) =>
      y > 1.03 && y < 1.4
        ? [
            [y, 0],
            [mix(y, rows[i + 1][0], 0.5), 0],
          ]
        : [[y, 0]],
    ),
    [1.54, -0.019],
    [1.421, -0.022],
    [1.226, -0.024],
    [1.103, -0.022],
    [0.994, -0.018],
  ]
  drape(
    g,
    wool,
    'cloth',
    76,
    hem.length,
    (u, _, i, j) => {
      const [y, offset] = hem[j]
      const a = slit(y)
      return coat(mix(a, tau - a, u), y, offset)
    },
    { wrapV: true },
  )
  for (const s of [-1, 1]) {
    drape(
      g,
      wool,
      'cloth',
      5,
      rows.length - 1,
      (u, _, i, j) => {
        const y = rows[j][0]
        return coat(s * slit(y, -0.0021 * Math.sin(u * Math.PI)), y, -0.009 + 0.009 * Math.cos(u * Math.PI))
      },
      { flip: s > 0 },
    )
    const seam = steps(21, (t) => coat(s * (0.655 + 0.046 * t), 0.913 + t * 0.482, 0.0008))
    cord(g, 0xd8cad9, 'cloth', seam, 0.0022, 30, 5)
    cord(
      g,
      wool,
      'cloth',
      seam.map((p) => p.clone().add(v(s * 0.005, 0, 0.001))),
      0.0024,
      30,
      5,
    )
    const dart = steps(18, (t) => coat(s * (Math.PI - 0.332 - 0.058 * t), 0.913 + t * 0.459, 0.0025))
    cord(g, 0xdccbd5, 'cloth', dart, 0.0032, 24, 6)
    const edge = steps(20, (t) => {
      const y = 0.919 + t * 0.566
      return coat(s * slit(y, 0.002), y, -0.004)
    })
    cord(g, 0xe7dae2, 'cloth', edge, 0.0053, 27)
  }
  // One continuous rolled gold braid turns both lower corners.
  const trim = (y) => coat(slit(y, 0.018), y, 0.0024)
  const right = steps(17, (t) => trim(1.396 - 0.395 * t))
  right.push(coat(slit(0.988, 0.022), 0.989, 0.003), coat(slit(0.984, 0.031), 0.983, 0.003))
  const arc = slit(0.982, 0.042)
  const trunk = steps(52, (t) => coat(mix(arc, tau - arc, t), 0.982, 0.0028))
  const left = right.map((p) => v(-p.x, p.y, p.z)).reverse()
  const braid = [...right, ...trunk, ...left]
  cord(g, gold, 'gold', braid, 0.0118, 144, 8)
  // Narrow self-coloured soutache runs inside the wider rolled braid.
  const inside = steps(58, (t) => coat(mix(arc + 0.014, tau - arc - 0.014, t), 1.005, 0.002))
  cord(g, 0xcd9040, 'gold', inside, 0.0033, 84, 6)
  for (const s of [-1, 1]) {
    const inset = steps(23, (t) => {
      const y = 1.008 + t * 0.37
      const x = 0.147 - 0.044 * t + 0.009 * Math.sin(t * Math.PI)
      return coat(s * Math.asin(x / section(y)[1]), y, 0.003)
    })
    cord(g, 0xf0af4c, 'gold', inset, 0.0046, 28, 6)
    for (const p of [inset[0], inside[s === 1 ? 0 : inside.length - 1]]) {
      pill(g, gold, 'gold', p.x, p.y, p.z, 0.0058, 0.0055, 0.0055, 8, 5)
    }
  }
  for (const s of [-1, 1]) {
    for (const [x, y, r] of [
      [0.036, 1.278, 0.026],
      [0.067, 1.181, 0.028],
      [0.091, 1.089, 0.031],
    ]) {
      // The upper left seat is hidden by the shoulder strap.
      if (s < 0 && y > 1.24) continue
      const a = s * Math.asin(x / section(y)[1]),
        p = coat(a, y, 0.004)
      const mount = group(g, 'button', ...p.toArray())
      mount.rotation.set(0.266, a * 0.91, 0, 'YXZ')
      // Rolled button rim, recessed seat and convex gilt centre.
      pill(mount, 0x937340, 'cloth', -s * 0.007, 0, -0.002, r * 1.32, 0.009, 0.004, 10, 5)
      pill(mount, 0xaf5c1b, 'gold', 0, 0, 0.003, r, r, r * 0.35)
      pill(mount, 0xffca4f, 'gold', 0, 0, 0.009, r * 0.82, r * 0.82, r * 0.4, 14, 7)
      cord(
        mount,
        gold,
        'gold',
        steps(13, (t) =>
          v(r * 0.872 * Math.sin((t * tau * 13) / 14), r * 0.872 * Math.cos((t * tau * 13) / 14), 0.009),
        ),
        r * 0.12,
        20,
        6,
        true,
      )
    }
  }
  pocket(g)
}

function pocket(g) {
  // The pocket follows the conical lower panel rather than hanging flat.
  const patch = (u, t, depth = 0) => {
    const a = 0.72 + 0.4 * u
    const y = 1.023 + 0.146 * t + 0.01 * Math.cos(u * tau) * (1 - t) ** 3
    return coat(a, y, depth + 0.004 + 0.017 * Math.sin(u * Math.PI) * (0.63 + 0.37 * Math.sin(t * Math.PI)))
  }
  drape(g, wool, 'cloth', 10, 8, (u, t) => patch(u, t))
  cord(
    g,
    0xe3d5dc,
    'cloth',
    [
      ...steps(7, (t) => patch(0, 1 - t)),
      ...steps(8, (u) => patch(u, 0)).slice(1),
      ...steps(7, (t) => patch(1, t)).slice(1),
    ],
    0.004,
    33,
    6,
  )
  drape(g, 0xe6dbdd, 'cloth', 14, 4, (u, t) => patch(u, 0.626 + t * 0.306, 0.009))
  drape(g, gold, 'gold', 14, 6, (u, t) => patch(u, 0.66 + t * 0.268, 0.0095 + 0.007 * Math.sin(t * Math.PI)))
  cord(
    g,
    wool,
    'cloth',
    steps(10, (t) => patch(t, 0.929, 0.012)),
    0.0039,
    16,
    6,
  )
  const p = patch(0.5, 0.801, 0.02)
  pill(g, 0xffdc90, 'gold', p.x, p.y, p.z, 0.018, 0.018, 0.009).rotation.y = 0.826
}

function skirt(g) {
  // Knife pleats alternate a broad convex face with a tight return fold.
  // The underside rolls around the lip and gathers towards the waist.
  const pleats = 18
  const facets = [0.004, 0.005, 0.004, 0.001, -0.005, -0.029, -0.032, -0.007]
  const profiles = [
    [0.802, -0.016],
    [0.797, -0.009],
    [0.798, -0.003],
    [0.803, 0],
    [0.813, 0],
    [0.824, 0],
    [0.858, 0],
    [0.897, 0],
    [0.952, 0],
    [1.026, 0],
    [1.14, 0],
    [1.14, -0.018],
    [1.021, -0.016],
    [0.922, -0.015],
    [0.843, -0.015],
  ]
  drape(
    g,
    navy,
    'velvet',
    pleats * 8,
    profiles.length,
    (u, _, i, j) => {
      const [y, depth] = profiles[j],
        t = (y - 0.797) / 0.343
      const a = u * tau + 0.095 - 0.071 * t
      const flute = facets[i % 8] * (1 - 0.66 * t)
      const ripple = 0.0045 * Math.sin(5 * a - 0.17) + 0.003 * Math.cos(3 * a)
      const w = 0.369 - 0.169 * t + flute + depth + ripple,
        d = 0.29 - 0.11 * t + flute + depth + ripple
      const h =
        y + (1 - t) * (0.023 * Math.sin(a) ** 2 + 0.004 * Math.cos(a * pleats) + 0.003 * Math.sin(a * 5))
      const p = v(Math.sin(a) * w, h, 0.022 + Math.cos(a) * d)
      p.value = 0.99 + flute * 9 - 0.31 * bell((y - 0.957) / 0.067) - 0.245 * bell((y - 0.808) / 0.008)
      if (j >= 11) p.value *= 0.65
      return p
    },
    { wrapU: true, wrapV: true },
  )
}

export function wardrobe(torso) {
  const g = group(torso, 'uniform')
  pill(g, 0xffd3b8, 'skin', 0, 1.57, 0, 0.085, 0.139, 0.082, 24, 12)
  skirt(g)
  jacket(g)
  cape(torso)
  bow(g)
  bag(torso, coat)
}
