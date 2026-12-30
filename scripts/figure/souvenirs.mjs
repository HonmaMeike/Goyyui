// Tiny hand-held toys. All shapes are fixed relative to the supplied
// holder, including the pitched rotors and the rocket's painted livery.
import * as T from 'three'
import { joint, rings, loft, band, oval, cord, round, tau } from './limbsClay.mjs'
import { panel } from './gearTrim.mjs'

const sunshine = 0xffbb18,
  honey = 0xffd435,
  ochre = 0xb86c23,
  alloy = 0xb0b0c1
const graphite = 0x393544,
  rubber = 0x272436,
  glass = 0x163349,
  pixel = 0x63fffd
const red = 0xe73536,
  cherry = 0xff4645,
  oxide = 0x86203a,
  ivory = 0xfffcf6

function fan(holder, s) {
  const arm = joint(holder, '', s * 0.13, 0.097, -0.017)
  arm.rotation.z = -s * 0.905
  loft(
    arm,
    graphite,
    'leather',
    [
      [-0.022, 0.034],
      [-0.004, 0.038],
      [0.015, 0.033],
      [0.02, 0.022],
      [0.063, 0.017],
      [0.08, 0.022],
      [0.093, 0.021],
      [0.095, 0.003],
    ],
    14,
  )
  band(arm, alloy, 'pearl', 0.028, 0.024, 0.012, 0.003, 14)
  const hub = joint(holder, '', s * 0.214, 0.189, -0.017)
  hub.rotation.set(0.092, 0, -s * 0.162)
  loft(
    hub,
    graphite,
    'leather',
    [
      [-0.06, 0.002],
      [-0.057, 0.021],
      [-0.044, 0.03],
      [-0.013, 0.03],
      [0.008, 0.024],
      [0.021, 0.023],
      [0.029, 0.02],
      [0.034, 0.011],
      [0.035, 0.001],
    ],
    18,
  )
  band(hub, sunshine, 'enamel', 0.032, -0.034, 0.023, 0.005, 16)
  band(hub, alloy, 'pearl', 0.031, -0.016, 0.009, 0.002, 16)
  band(hub, alloy, 'pearl', 0.025, 0.021, 0.012, 0.003, 18)
  oval(hub, ivory, 'pearl', 0, 0.03, 0, 0.018, 0.008, 0.018, 12)
  for (const d of [-1, 1]) {
    const blade = joint(hub, '')
    blade.rotation.y = (d === 1 ? 0 : Math.PI) + s * 0.18
    // Variable pitch and rounded leading edges, with a contrasting
    // safety stripe wrapped over the end of both blade surfaces.
    const foil = (rows, color) =>
      rings(blade, color, 'enamel', 14, rows, ([x, w, h], u, v) => {
        const beta = 0.68 - x * 3
        const y = h * round(u, 0.77),
          z = -w * v
        return [
          x,
          y * Math.cos(beta) - z * Math.sin(beta) + x * x * 0.27,
          y * Math.sin(beta) + z * Math.cos(beta) + x * x * 0.74,
        ]
      })
    foil(
      [
        [0.01, 0.013, 0.007],
        [0.033, 0.019, 0.007],
        [0.062, 0.03, 0.008],
        [0.092, 0.035, 0.009],
        [0.112, 0.033, 0.0085],
        [0.126, 0.027, 0.008],
        [0.136, 0.018, 0.006],
        [0.141, 0.009, 0.003],
        [0.142, 0.001, 0.001],
      ],
      honey,
    )
    foil(
      [
        [0.108, 0.0336, 0.0088],
        [0.11, 0.034, 0.0091],
        [0.116, 0.032, 0.009],
        [0.118, 0.031, 0.0086],
      ],
      sunshine,
    )
  }
}

function skid(holder, s) {
  const pad = joint(holder, '', s * 0.088, -0.119, 0.081)
  pad.rotation.set(-0.68, 0.04, s * 0.28)
  loft(
    pad,
    rubber,
    'leather',
    [
      [-0.09, 0.001],
      [-0.088, 0.017],
      [-0.082, 0.026],
      [-0.074, 0.029],
      [-0.055, 0.029],
      [-0.048, 0.025],
      [-0.019, 0.026],
      [-0.01, 0.032],
      [0.018, 0.032],
      [0.042, 0.02],
    ],
    16,
  )
  band(pad, graphite, 'enamel', 0.033, -0.039, 0.033, 0.006, 16)
  band(pad, alloy, 'pearl', 0.033, -0.018, 0.009, 0.0025, 16)
  oval(pad, sunshine, 'enamel', 0, -0.078, 0, 0.026, 0.021, 0.026, 12)
}

function visor(holder) {
  // Wrap the panel, gasket and pixel shapes around the forward hemisphere.
  const depth = (x, y) => 0.163 * Math.sqrt(Math.max(0.01, 1 - (x / 0.177) ** 2 - (y / 0.161) ** 2))
  function lens(rows, color, finish) {
    rings(holder, color, finish, 36, rows, ([r, z], u, v) => {
      const x = 0.122 * r * round(u, 0.84)
      const y = 0.047 - 0.068 * r * round(v, 0.79) - 0.011 * (x / 0.122) ** 2
      return [x, y, depth(x, y) + z]
    })
  }
  lens(
    [
      [0.93, -0.008],
      [1, -0.003],
      [1, 0.002],
      [0.985, 0.006],
      [0.957, 0.008],
      [0.91, 0.008],
    ],
    ochre,
    'gold',
  )
  lens(
    [
      [0.955, 0.005],
      [0.953, 0.009],
      [0.91, 0.011],
      [0.899, 0.009],
    ],
    graphite,
    'leather',
  )
  lens(
    [
      [0.91, 0.007],
      [0.888, 0.011],
      [0.81, 0.013],
      [0.66, 0.015],
      [0.47, 0.016],
      [0.23, 0.017],
      [0.002, 0.017],
    ],
    glass,
    'glass',
  )
  const lcd = (path, r, n, lift = 0.018, tint = pixel) => {
    const p = path.map(([x, y]) => [x, y, depth(x, y) + lift])
    cord(holder, tint, 'pearl', p, r, n, 7)
    for (const t of [p[0], p[p.length - 1]]) oval(holder, tint, 'pearl', ...t, r, r, r, 7)
  }
  for (const s of [-1, 1]) {
    lcd(
      [
        [s * 0.027, 0.05],
        [s * 0.035, 0.066],
        [s * 0.048, 0.073],
        [s * 0.059, 0.067],
        [s * 0.068, 0.052],
      ],
      0.006,
      12,
    )
    lcd(
      [
        [s * 0.132, 0.025],
        [s * 0.135, 0.039],
        [s * 0.134, 0.052],
      ],
      0.0048,
      6,
      0.003,
    )
    oval(
      holder,
      ivory,
      'pearl',
      s * 0.074,
      0.083,
      depth(0.074, 0.083) + 0.013,
      0.009,
      0.004,
      0.004,
      8,
    ).rotation.z = -s * 0.55
  }
  lcd(
    [
      [-0.017, 0.034],
      [-0.011, 0.027],
      [-0.005, 0.026],
      [0, 0.032],
      [0.005, 0.026],
      [0.011, 0.027],
      [0.017, 0.034],
    ],
    0.0036,
    14,
  )
}

function drone(holder) {
  // The continuous yellow shell hides the seam below the glass. A low
  // equatorial band doubles as a narrow parting line for the hatch.
  oval(holder, sunshine, 'enamel', 0, 0, 0, 0.177, 0.161, 0.163, 38)
  const line = band(holder, ochre, 'enamel', 0.176, -0.026, 0.005, 0.0015, 36)
  line.scale.z = 0.921
  visor(holder)
  for (const s of [-1, 1]) {
    fan(holder, s)
    skid(holder, s)
    // Outer hand rests. Palm centres sit at ±.183, -.025, 0.
    const ear = joint(holder, '', s * 0.168, -0.025, 0)
    ear.rotation.z = (-s * Math.PI) / 2
    loft(
      ear,
      graphite,
      'leather',
      [
        [-0.02, 0.053],
        [0, 0.054],
        [0.007, 0.052],
        [0.015, 0.043],
        [0.02, 0.041],
        [0.024, 0.035],
        [0.026, 0.002],
      ],
      16,
    )
    band(ear, honey, 'enamel', 0.054, 0.003, 0.008, 0.002, 16)
    oval(ear, alloy, 'pearl', 0, 0.026, 0, 0.013, 0.004, 0.013, 8)
    // Two tiny fasteners and a small service marking flank the lower panel.
    for (const [x, y] of [
      [0.092, -0.048],
      [0.118, -0.074],
    ]) {
      const z = 0.163 * Math.sqrt(1 - (x / 0.177) ** 2 - (y / 0.161) ** 2)
      const mount = joint(holder, '', s * x, y, z)
      mount.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), mount.position.clone().normalize())
      panel(mount, null, 'enamel', 0.009, 0.009, 0.002, 0, 0, ochre, 0.95)
      oval(mount, alloy, 'pearl', 0, 0, 0.002, 0.0057, 0.0057, 0.002, 7)
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = -0.055 - i * 0.019
    const vent = joint(holder, '', 0, y, 0.163 * Math.sqrt(1 - (y / 0.161) ** 2))
    vent.rotation.x = -y * 5.6
    const w = 0.044 - i * 0.005
    panel(vent, null, 'leather', w, 0.008, 0.004, 0, 0.004, graphite)
    panel(vent, null, 'pearl', w - 0.005, 0.0046, 0.002, 0.005, 0.004, i === 2 ? 0x49c6cd : pixel)
  }
  const back = joint(holder, '', 0, 0.004, -0.16)
  back.rotation.y = Math.PI
  panel(back, null, 'leather', 0.069, 0.051, 0.008, 0, 0.013, ochre, 0.62)
  panel(back, null, 'enamel', 0.065, 0.047, 0.008, 0.004, 0.012, honey, 0.62)
  for (let i = -1; i <= 1; i++)
    panel(back, null, 'leather', 0.031, 0.004, 0.003, 0.012, 0.003, graphite).position.y = 0.013 * i
}

// Revolved toy rocket. Sample this shared curve for every seam, rivet
// and the enamel badge; the star sits flush right out to each point.
const hull = [
  [-0.207, 0.014],
  [-0.205, 0.054],
  [-0.201, 0.062],
  [-0.189, 0.067],
  [-0.171, 0.074],
  [-0.143, 0.084],
  [-0.116, 0.093],
  [-0.09, 0.101],
  [-0.055, 0.109],
  [-0.018, 0.113],
  [0.017, 0.114],
  [0.051, 0.113],
  [0.082, 0.109],
  [0.112, 0.104],
  [0.139, 0.098],
  [0.161, 0.091],
  [0.19, 0.08],
]
function radius(y) {
  const i = hull.findIndex(([h]) => h >= y)
  const [a, b] = hull[i - 1],
    [c, d] = hull[i]
  return b + ((d - b) * (y - a)) / (c - a)
}
function insignia(holder) {
  const shape = new T.Shape()
  // Round all ten corners, preserving the pronounced outer points.
  const tip = (i) => {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.516 : 1
    return new T.Vector2(Math.sin(a) * r, Math.cos(a) * r)
  }
  for (let i = 0; i < 10; i++) {
    const t = tip(i),
      p = t.clone().lerp(tip(i - 1), 0.13),
      q = t.clone().lerp(tip(i + 1), 0.13)
    if (i === 0) shape.moveTo(p.x, p.y)
    else shape.lineTo(p.x, p.y)
    shape.quadraticCurveTo(t.x, t.y, q.x, q.y)
  }
  shape.closePath()
  const points = shape.getPoints(3).slice(0, -1)
  const layer = (hex, kind, rows) =>
    rings(holder, hex, kind, points.length, rows, ([r, h], u, v, a) => {
      const p = points[Math.round((a * points.length) / tau)]
      const x = p.x * r,
        y = 0.052 + p.y * r
      return [x, y, Math.sqrt(radius(y) ** 2 - x * x) + h]
    })
  layer(ochre, 'gold', [
    [0.077, -0.007],
    [0.078, 0.001],
    [0.077, 0.004],
    [0.074, 0.006],
    [0.067, 0.007],
  ])
  layer(honey, 'enamel', [
    [0.07, 0.004],
    [0.072, 0.007],
    [0.07, 0.01],
    [0.064, 0.013],
    [0.05, 0.015],
    [0.025, 0.016],
    [0.0005, 0.017],
  ])
  oval(holder, ivory, 'pearl', -0.012, 0.085, 0.124, 0.004, 0.012, 0.002, 10).rotation.z = -0.43
}

function fin(holder, angle) {
  const mount = joint(holder, '')
  mount.rotation.y = angle
  if (angle === Math.PI * 0.5) mount.scale.y = 0.91
  // Swept fins are curved airfoils. The tip narrows but remains rounded.
  const sections = [
    [-0.278, 0.151, 0.003, 0.003],
    [-0.275, 0.15, 0.01, 0.007],
    [-0.265, 0.147, 0.017, 0.011],
    [-0.242, 0.139, 0.025, 0.014],
    [-0.216, 0.13, 0.033, 0.018],
    [-0.192, 0.116, 0.043, 0.02],
    [-0.163, 0.108, 0.047, 0.022],
    [-0.135, 0.105, 0.041, 0.022],
    [-0.104, 0.108, 0.031, 0.02],
    [-0.078, 0.109, 0.02, 0.016],
    [-0.055, 0.107, 0.01, 0.009],
    [-0.045, 0.105, 0.002, 0.002],
  ]
  rings(mount, red, 'enamel', 18, sections, ([y, x, w, d], u, v) => [
    x + w * round(u, 0.81),
    y,
    d * round(v, 0.88),
  ])
  // Separate inset at the wing root.
  for (const s of [-1, 1]) {
    cord(
      mount,
      oxide,
      'enamel',
      [
        [0.084, -0.192, 0.013 * s],
        [0.085, -0.161, 0.021 * s],
        [0.092, -0.121, 0.02 * s],
        [0.101, -0.091, 0.017 * s],
      ],
      0.0026,
      10,
      5,
    )
  }
}

function rocket(holder) {
  const prop = joint(holder, '')
  prop.rotation.z = -0.454
  loft(prop, ivory, 'pearl', hull, 44)
  loft(
    prop,
    red,
    'enamel',
    [
      [0.157, 0.088],
      [0.159, 0.091],
      [0.162, 0.092],
      [0.174, 0.088],
      [0.19, 0.081],
      [0.21, 0.071],
      [0.227, 0.061],
      [0.246, 0.047],
      [0.263, 0.033],
      [0.275, 0.02],
      [0.281, 0.012],
      [0.283, 0.004],
      [0.283, 0.001],
    ],
    44,
  )
  band(prop, oxide, 'enamel', 0.093, 0.158, 0.005, 0.0015, 40)
  band(prop, cherry, 'enamel', 0.093, 0.164, 0.007, 0.002, 40)
  const belt = (y, h, col) =>
    loft(
      prop,
      col,
      'enamel',
      [
        [y - h, 0.0],
        [y - h, 0.002],
        [y - h + 0.003, 0.003],
        [y, 0.003],
        [y + h - 0.003, 0.003],
        [y + h, 0.002],
        [y + h, 0],
      ].map(([v, d]) => [v, radius(v) + d]),
      40,
    )
  belt(-0.105, 0.018, red)
  belt(-0.075, 0.004, red)
  belt(-0.177, 0.008, oxide)
  insignia(prop)
  for (const a of [0, Math.PI, Math.PI * 0.5]) fin(prop, a)
  // Small recessed fasteners catch the edge light. Keep the white field
  // and star uncluttered when the toy is seen at character scale.
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    const rim = joint(prop, '', 0, -0.102, 0)
    rim.rotation.y = a
    panel(rim, null, 'enamel', 0.007, 0.007, 0.002, 0.101, 0, oxide, 0.99)
    oval(rim, ivory, 'pearl', 0, 0, 0.103, 0.0048, 0.0048, 0.002, 8)
  }
  // The lacquered cone gets a hand-painted tapered glint.
  const streak = joint(prop, '')
  streak.rotation.y = -0.435
  const nose = [
    [0.188, 0.081],
    [0.196, 0.079],
    [0.209, 0.072],
    [0.225, 0.063],
    [0.239, 0.053],
    [0.246, 0.047],
  ]
  rings(streak, ivory, 'pearl', 12, nose, ([y, z], u, v, a, i) => {
    const width = [0.001, 0.007, 0.01, 0.009, 0.005, 0.001][i]
    return [width * u, y, z + 0.0004 + 0.0018 * v]
  })
  oval(streak, ivory, 'pearl', 0, 0.18, 0.086, 0.0045, 0.005, 0.0025, 8)
  // Rolled nozzle lip, inset concentric faces and a warm glass core.
  loft(
    prop,
    graphite,
    'enamel',
    [
      [-0.261, 0.04],
      [-0.263, 0.055],
      [-0.261, 0.061],
      [-0.254, 0.063],
      [-0.243, 0.058],
      [-0.222, 0.046],
      [-0.208, 0.048],
      [-0.204, 0.06],
      [-0.195, 0.061],
    ],
    30,
  )
  band(prop, alloy, 'pearl', 0.063, -0.256, 0.009, 0.003, 30)
  band(prop, ochre, 'gold', 0.058, -0.208, 0.009, 0.003, 30)
  loft(
    prop,
    rubber,
    'leather',
    [
      [-0.233, 0.004],
      [-0.233, 0.028],
      [-0.241, 0.037],
      [-0.258, 0.041],
      [-0.262, 0.044],
    ],
    24,
  )
  oval(prop, sunshine, 'enamel', 0, -0.245, 0, 0.034, 0.025, 0.034, 18)
  // Flush round window on the opposite side with a turned aluminium rim.
  const port = joint(prop, '', 0, 0.046, -0.109)
  port.rotation.x = -Math.PI / 2
  loft(
    port,
    alloy,
    'pearl',
    [
      [-0.017, 0.058],
      [-0.005, 0.058],
      [0.003, 0.055],
      [0.009, 0.051],
      [0.011, 0.048],
      [0.011, 0.042],
      [0.007, 0.039],
      [0.002, 0.037],
    ],
    26,
  )
  oval(port, 0x279aba, 'glass', 0, 0.003, 0, 0.042, 0.015, 0.042, 16)
  cord(
    port,
    0x9ff8fc,
    'pearl',
    [
      [-0.019, 0.015, 0.009],
      [-0.014, 0.015, 0.016],
      [-0.006, 0.015, 0.021],
    ],
    0.0024,
    8,
    6,
  )
  oval(port, ivory, 'pearl', -0.022, 0.015, 0.001, 0.003, 0.002, 0.003, 8)
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    oval(port, ivory, 'pearl', 0.047 * Math.cos(a), 0.011, 0.047 * Math.sin(a), 0.003, 0.002, 0.003, 7)
  }
}

export function souvenir(holder, code) {
  if (code === 'drone') drone(holder)
  else if (code === 'rocket') rocket(holder)
  else throw new Error('Unknown souvenir ' + code)
}
