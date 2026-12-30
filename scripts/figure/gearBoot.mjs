import { joint, loft, oval, rings, round, cord } from './limbsClay.mjs'
import { chalk, brass, ice, gunmetal, dye, panel, feather, star } from './gearTrim.mjs'

const rubber = 0x352a30,
  tread = 0x27212b
const clamp = (x) => Math.max(0, Math.min(1, x))

// Each shoe is built on the same anatomical last. The inside toe is
// longer, the sole curls slightly under the toe, and the heel is square.
function last(y, r, back, tip, u, v, s) {
  const z = back + (tip - back) * (0.5 + 0.5 * round(v, 0.83))
  const x = r * round(u, 0.8) * (1 + 0.074 * v) - s * 0.011 * clamp(z / 0.23)
  return [x, y, z]
}
function shoe(parent, s, slot, hex, kind, rows, arch = false) {
  return dye(
    rings(parent, hex, kind, 26, rows, ([y, r, b, f], u, v) => {
      const p = last(y, r, b, f, u, v, s)
      const z = p[2]
      if (arch)
        p[1] +=
          (1 - clamp(y / 0.09)) *
          (0.026 * clamp((z + 0.018) / 0.036) * clamp((0.112 - z) / 0.085) +
            0.011 * clamp((z - 0.199) / 0.084) ** 2)
      return p
    }),
    slot,
  )
}
function footing(parent, s, code) {
  const dress = code === 'officer' || code === 'royal'
  const armor = code === 'tech'
  const base = armor ? 0x343344 : rubber
  shoe(
    parent,
    s,
    null,
    base,
    'sole',
    [
      [0.001, 0.004, 0.047, 0.055],
      [0.001, 0.09, -0.12, 0.247],
      [0.002, 0.112, -0.136, 0.271],
      [0.007, 0.121, -0.142, 0.277],
      [0.015, 0.123, -0.143, 0.279],
      [0.03, 0.123, -0.143, 0.279],
      [0.034, 0.12, -0.141, 0.276],
      [0.036, 0.114, -0.13, 0.267],
    ],
    true,
  )
  shoe(
    parent,
    s,
    dress || armor ? null : 'boot',
    dress ? brass : armor ? 0x93a5b8 : 0xded6d3,
    dress ? 'gold' : armor ? 'pearl' : 'leather',
    [
      [0.026, 0.119, -0.141, 0.275],
      [0.029, 0.124, -0.145, 0.28],
      [0.033, 0.125, -0.146, 0.281],
      [0.055, 0.125, -0.146, 0.281],
      [0.063, 0.123, -0.144, 0.279],
      [0.066, 0.119, -0.138, 0.274],
      [0.066, 0.115, -0.133, 0.269],
    ],
    true,
  )
  shoe(
    parent,
    s,
    null,
    dress ? 0xffd778 : base,
    dress ? 'gold' : 'sole',
    [
      [0.056, 0.122, -0.143, 0.277],
      [0.058, 0.126, -0.147, 0.282],
      [0.063, 0.126, -0.147, 0.282],
      [0.066, 0.121, -0.143, 0.277],
    ],
    true,
  )
  if (!dress) {
    // Separate rubber blocks leave a gap below the instep.
    for (const z of [-0.108, -0.066, -0.027, 0.14, 0.176, 0.21, 0.24]) {
      const w = z > 0.224 ? 0.082 : z < -0.1 ? 0.084 : 0.111
      const rise = z > 0.224 ? 0.004 : 0
      cord(
        parent,
        tread,
        'sole',
        [
          [-w, 0.008 + rise, z],
          [-w * 0.42, 0.008 + rise, z + 0.009],
          [w * 0.42, 0.008 + rise, z - 0.005],
          [w, 0.008 + rise, z + 0.005],
        ],
        0.0078,
        8,
        6,
      )
    }
  }
}

const upper = [
  [0.054, 0.104, -0.128, 0.253],
  [0.063, 0.117, -0.139, 0.27],
  [0.075, 0.12, -0.14, 0.275],
  [0.092, 0.12, -0.14, 0.274],
  [0.115, 0.117, -0.137, 0.269],
  [0.132, 0.114, -0.134, 0.259],
  [0.15, 0.111, -0.128, 0.241],
  [0.17, 0.108, -0.124, 0.213],
  [0.187, 0.105, -0.12, 0.176],
  [0.202, 0.102, -0.117, 0.146],
  [0.225, 0.099, -0.117, 0.123],
  [0.248, 0.098, -0.116, 0.11],
  [0.264, 0.099, -0.116, 0.103],
  [0.297, 0.1, -0.116, 0.1],
  [0.339, 0.104, -0.117, 0.099],
  [0.377, 0.104, -0.117, 0.099],
]

// Sample the actual upper, not the footprint, to wrap the soft tongue,
// piping, eyelets and crisscrossed laces around the sloping instep.
function onShoe(s, y, a, rise = 0) {
  const i = upper.findIndex((row) => row[0] >= y)
  const p = upper[i - 1],
    q = upper[i]
  const k = (y - p[0]) / (q[0] - p[0])
  const [, r, b, f] = p.map((v, j) => v + k * (q[j] - v))
  const v = Math.cos(a),
    u = Math.sin(a)
  const [x, , z] = last(y, r, b, f, u, v, s)
  return [x + rise * u, y + rise * v * 0.52, z + rise * v * 0.8]
}

// A local mounting point on the leather toe guard for custom embroidery.
export function vamp(s, t, lift, rise = 0.011) {
  const [x, y, z] = onShoe(s, 0.062 + lift * 0.086 * (1 - 0.33 * Math.abs(t) ** 3), t * 0.72, rise)
  return [x * 300, (y - 0.315) * 300, z * 300]
}
function toe(parent, s, code) {
  const field = code === 'utility',
    armor = code === 'tech'
  // Reinforced toe guard crest, with a rolled leather strip where the
  // cap passes under the welt. The top of the crest arches over the toe.
  const path = Array.from({ length: 21 }, (_, i) => i / 10 - 1)
  const section = [
    [0, -0.005],
    [0, 0.002],
    [0.05, 0.006],
    [0.48, 0.009],
    [0.92, 0.009],
    [1, 0.004],
    [1, -0.006],
  ]
  dye(
    rings(parent, armor ? ice : chalk, armor ? 'pearl' : 'leather', section.length, path, (t, u, v, a) => {
      const [l, h] = section[Math.round((a * section.length) / (2 * Math.PI))]
      const k = 1 - 0.33 * Math.abs(t) ** 3
      const y = 0.062 + l * (armor ? 0.103 : 0.086) * k
      return onShoe(s, y, t * (armor ? 1.28 : 0.72), Math.abs(t) < 1 ? h : -0.003 + h * 0.08)
    }),
    armor ? null : field ? 'accent' : 'boot',
  )
  const lip = path.map((t) =>
    onShoe(
      s,
      0.062 + (armor ? 0.103 : 0.086) * (1 - 0.33 * Math.abs(t) ** 3),
      t * (armor ? 1.28 : 0.72),
      0.005,
    ),
  )
  dye(cord(parent, armor ? gunmetal : 0xcabdc2, 'leather', lip, 0.0036, 22, 6), armor ? null : 'boot')
  if (!armor && !field) {
    for (let i = -6; i <= 6; i++) {
      const seam = (a) => onShoe(s, 0.137 - 0.027 * Math.abs(a / 0.72) ** 3, a, 0.009)
      dye(
        cord(parent, 0xffeecc, 'cloth', [seam(i * 0.087 - 0.026), seam(i * 0.087 + 0.026)], 0.0016, 2, 5),
        'boot',
      )
    }
  }
  if (armor) {
    const tab = joint(parent, '', -s * 0.009, 0.082, 0.279)
    tab.rotation.x = -0.2
    panel(tab, null, 'sole', 0.068, 0.03, 0.009, 0, 0.018, gunmetal)
  }
}

function laces(parent, s, code) {
  const court = code === 'royal'
  const work = code === 'work'
  const rows = Array.from({ length: 13 }, (_, i) => 0.151 + ((work ? 0.096 : 0.19) * i) / 12)
  // Backing is recessed into the shoe. Bind both outside edges.
  const rim = [
    [-0.54, -0.009],
    [-0.54, 0.001],
    [-0.51, 0.008],
    [-0.32, 0.009],
    [0, 0.01],
    [0.32, 0.009],
    [0.51, 0.008],
    [0.54, 0.001],
    [0.54, -0.009],
  ].reverse()
  dye(
    rings(parent, 0xb0a5ac, 'leather', rim.length, rows, (y, u, v, a) => {
      const [angle, h] = rim[Math.round((a * rim.length) / (2 * Math.PI))]
      return onShoe(s, y, angle, h)
    }),
    'boot',
  )
  for (const d of [-1, 1]) {
    dye(
      cord(
        parent,
        0xe4d2ce,
        'leather',
        rows.map((y) => onShoe(s, y, d * 0.52, 0.007)),
        0.004,
        16,
        6,
      ),
      'boot',
    )
    const count = work ? 3 : 4
    const pitch = work ? 0.027 : 0.039
    for (let i = 0; i < count; i++) {
      const y = (work ? 0.174 : 0.185) + i * pitch
      const start = onShoe(s, y, d * 0.405, 0.014)
      oval(parent, brass, 'gold', ...start, 0.009, 0.01, 0.01, 8)
      if (i === count - 1) continue
      const lace = Array.from({ length: 7 }, (_, j) => {
        const t = j / 6
        return onShoe(s, y + pitch * t, d * 0.405 * (1 - 2 * t), 0.018 + 0.004 * d * Math.sin(t * Math.PI))
      })
      cord(parent, court ? 0xffdb76 : brass, 'leather', lace, 0.0053, 9, 6)
    }
  }
}

function strap(parent, s, code) {
  const armor = code === 'tech',
    field = code === 'utility',
    signal = code === 'radio'
  const y = armor ? 0.263 : 0.275
  const roundShaft = ([x, h, z]) => [x, h, z * 1.058 - 0.007]
  for (const [r, b, h, tint] of [
    [0.109, y, 0.094, 0.69],
    [0.114, y, 0.077, 1],
  ]) {
    const hex = tint === 1 ? chalk : 0xbebaba
    dye(
      loft(
        parent,
        hex,
        'leather',
        [
          [b - h * 0.5, r - 0.009],
          [b - h * 0.5, r - 0.004],
          [b - h * 0.4, r],
          [b + h * 0.4, r],
          [b + h * 0.5, r - 0.004],
          [b + h * 0.5, r - 0.01],
        ],
        22,
        roundShaft,
      ),
      'boot',
    )
  }
  // Rounded logo patch, with a curved, inset coloured enamel bar.
  const plaque = joint(parent, '', 0, y, 0.117)
  panel(plaque, 'boot', 'leather', 0.08, 0.041, 0.01, 0, 0.025, 0xc5bbc0)
  panel(plaque, 'accent', 'enamel', 0.064, 0.025, 0.007, 0.011, 0.017)
  panel(plaque, null, 'pearl', 0.05, 0.0034, 0.001, 0.018, 0.011, 0xfffce3, 0.49).position.y = 0.009
  if (armor) panel(plaque, null, 'pearl', 0.05, 0.0034, 0.001, 0.018, 0.011, ice, 0.49).position.y = -0.008
  const side = joint(parent, '', 0, y, -0.008)
  side.rotation.y = s * 1.43
  panel(side, 'boot', 'leather', 0.046, 0.049, 0.009, 0.114, 0.011, 0xb6a39e)
  if (field || signal || armor) {
    panel(
      side,
      armor ? null : 'accent',
      armor ? 'pearl' : 'enamel',
      0.029,
      0.016,
      0.006,
      0.123,
      0.005,
      armor ? ice : chalk,
    )
  } else {
    // Squared buckle with articulated pin.
    const shape = [
      [-0.038, 0.019],
      [-0.033, 0.029],
      [0, 0.029],
      [0.033, 0.029],
      [0.038, 0.019],
      [0.038, -0.019],
      [0.033, -0.029],
      [0, -0.029],
      [-0.033, -0.029],
      [-0.038, -0.019],
    ]
    cord(
      side,
      brass,
      'gold',
      shape.map(([x, h]) => [x, h, 0.129 - x * x * 3]),
      0.0075,
      26,
      7,
      true,
    )
    cord(
      side,
      brass,
      'gold',
      [
        [s * 0.038, 0, 0.124],
        [s * 0.018, 0, 0.13],
        [-s * 0.005, 0, 0.13],
      ],
      0.005,
      5,
      6,
    )
  }
}

// A leather pull tab is caught under both sides of the back seam.
function pull(parent, s, code) {
  const ornate = code === 'royal' || code === 'officer'
  const h = code === 'officer' ? 0.466 : code === 'royal' ? 0.397 : 0.355
  const z = ornate ? -0.123 : -0.122
  const keeper = joint(parent, '', 0, h - 0.023, z)
  keeper.rotation.y = Math.PI
  panel(keeper, 'boot', 'leather', 0.028, 0.031, 0.006, 0.001, 0.002, 0xccc4bd)
  oval(keeper, brass, 'gold', 0, -0.01, 0.008, 0.007, 0.007, 0.004, 8)
  dye(
    cord(
      parent,
      0xe8deda,
      'leather',
      [
        [0, h - 0.018, z - 0.005],
        [0, h + 0.018, z - 0.024],
        [0, h + 0.036, z - 0.018],
        [0, h + 0.032, z + 0.001],
        [0, h + 0.008, z + 0.007],
      ],
      0.009,
      12,
      7,
    ),
    'boot',
  )
  if (ornate) return
  // Raised split vamp and rolled piping for boots without laces.
  if (code === 'work') return
  for (const d of [-1, 1]) {
    const seam = Array.from({ length: 12 }, (_, i) => {
      const t = i / 11
      const a = code === 'tech' ? 0.91 - 0.38 * t : 0.664 + 0.122 * Math.sin(4 * t) - 0.068 * t
      return onShoe(s, 0.118 + 0.129 * t, d * a, 0.001)
    })
    dye(cord(parent, 0xb4acb4, 'leather', seam, 0.0038, 16, 6), 'boot')
    const stud = onShoe(s, 0.173, d * (code === 'tech' ? 0.748 : 0.756), 0.005)
    oval(
      parent,
      code === 'tech' ? ice : brass,
      code === 'tech' ? 'pearl' : 'gold',
      ...stud,
      0.0075,
      0.0075,
      0.0075,
      8,
    )
  }
}
function shaft(parent, s, code) {
  const winter = code === 'winter',
    officer = code === 'officer',
    court = code === 'royal',
    tech = code === 'tech'
  const h = officer ? 0.52 : court ? 0.44 : winter ? 0.458 : tech ? 0.407 : 0.392
  const r = officer || court ? 0.112 : tech ? 0.124 : 0.116
  // Ease into the calf above the ankle. The front of the shaft rises
  // slightly on the parade boot, as on a riding boot.
  const bend = ([x, y, z]) => [
    x,
    y + (officer ? (0.017 * z) / 0.11 : 0),
    z * 1.044 - 0.009 + 0.003 * clamp((y - 0.344) / 0.15),
  ]
  dye(
    loft(
      parent,
      chalk,
      'leather',
      [
        [0.328, 0.097],
        [0.336, 0.105],
        [0.346, 0.108],
        [h - 0.029, r - 0.004],
        [h - 0.018, r],
        [h - 0.01, r + 0.001],
        [h - 0.004, r],
        [h, r - 0.005],
        [h, r - 0.016],
        [h - 0.01, r - 0.021],
      ],
      22,
      bend,
    ),
    'boot',
  )
  // Raised stitching where the quarter wraps around the ankle.
  shoe(parent, s, 'boot', 0xc5b8c7, 'leather', [
    [0.329, 0.102, -0.115, 0.099],
    [0.332, 0.107, -0.12, 0.103],
    [0.334, 0.11, -0.124, 0.106],
    [0.339, 0.11, -0.124, 0.106],
    [0.341, 0.103, -0.117, 0.1],
  ])
  if (winter) feather(parent, h - 0.04, 0.127, 0.091)
  else {
    const ornate = officer || court
    dye(
      loft(
        parent,
        ornate ? brass : 0xd3c8ca,
        ornate ? 'gold' : 'leather',
        [
          [h - 0.03, r - 0.006],
          [h - 0.029, r],
          [h - 0.025, r + 0.002],
          [h - 0.016, r + 0.002],
          [h - 0.014, r - 0.005],
        ],
        22,
        bend,
      ),
      ornate ? null : 'boot',
    )
    if (ornate) {
      const tab = joint(parent, '', 0, h - 0.04, 0.11)
      tab.rotation.x = -0.13
      star(tab, 0.008, 0.026)
      for (const d of [-1, 1]) {
        const seam = Array.from({ length: 10 }, (_, i) => {
          const a = 0.19 + i * 0.095
          return bend([
            d * (r - 0.003) * Math.sin(a),
            h - 0.029 - 0.03 * Math.sin(a * 2.75),
            (r - 0.003) * Math.cos(a),
          ])
        })
        cord(parent, brass, 'gold', seam, 0.003, 10, 5)
      }
    }
  }
}

export function footwear(parent, s, code) {
  const boot = joint(parent, '', 0, -0.315, 0)
  footing(boot, s, code)
  shoe(boot, s, 'boot', chalk, 'leather', upper)
  for (const d of [-1, 1]) {
    const edge = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15
      return onShoe(s, 0.226 - 0.162 * t ** 2.6, d * (Math.PI - 1.31 * t))
    })
    dye(cord(boot, 0xbeb1bf, 'leather', edge, 0.0031, 18, 6), 'boot')
  }
  toe(boot, s, code)
  if (['officer', 'royal', 'work'].includes(code)) laces(boot, s, code)
  if (!['officer', 'royal'].includes(code)) strap(boot, s, code)
  shaft(boot, s, code)
  pull(boot, s, code)
}
