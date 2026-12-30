import {
  at,
  v,
  tau,
  sides,
  box,
  ring,
  steps,
  emblem,
  oval,
  drum,
  face,
  turn,
  hoop,
  wire,
  star,
  rod,
  smile,
  gold,
  pale,
  copper,
  ivory,
  white,
  steel,
  iron,
  black,
  sky,
  red,
  aqua,
  navy,
  yellow,
} from './cargoBTools.mjs'

const graphite = 0x383447

// Railroad pressure gauge with an inset dial, red warning sector and
// a brass valve stem low enough to hold without hiding the needle.
export function gauge(g) {
  const d = at(g, v(0, 0.052, 0), -0.14, -0.082, -0.162)
  drum(d, copper, 0, -0.207, 0, 0.033, 0.18)
  for (const y of [-0.16, -0.273, -0.302]) drum(d, gold, 0, y, 0, 0.048, 0.021)
  face(d, copper, 0, 0, -0.011, 0.164, 0.097, 'gold', 32)
  face(d, gold, 0, 0, 0.012, 0.176, 0.056, 'gold', 32)
  face(d, ivory, 0, 0, 0.0425, 0.151, 0.012, 'pearl', 32)
  ring(d, iron, v(0, 0, 0.048), 0.144, 0.0054, 'leather', 36)
  ring(d, gold, v(0, 0, 0.038), 0.161, 0.017, 'gold', 36)
  for (let i = 0; i <= 20; i++) {
    const a = -2.326 + (4.652 * i) / 20
    const h = i % 4 === 0 ? 0.032 : 0.017
    const t = at(d, v(0, 0, 0), 0, 0, -a)
    box(t, i >= 16 ? red : black, v(0, 0.129 - h * 0.5, 0.049), 0.0078, h, 0.004, 0.0016, 'enamel')
  }
  wire(
    d,
    red,
    steps(11, (t) => v(0.124 * Math.sin(1.412 + t * 0.901), 0.124 * Math.cos(1.412 + t * 0.901), 0.051)),
    0.0036,
    14,
    'enamel',
  )
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    oval(d, copper, 0.161 * Math.sin(a), 0.161 * Math.cos(a), 0.054, 0.006, 0.006, 0.004, 'gold', 7, 4)
  }
  const needle = at(d, v(0, 0, 0.054), 0, 0, -0.952)
  emblem(
    needle,
    red,
    [
      [-0.009, -0.046],
      [-0.011, 0.018],
      [0, 0.132],
      [0.011, 0.018],
      [0.009, -0.046],
    ],
    0,
    'enamel',
    0.001,
    0.003,
  )
  face(d, iron, 0, 0, 0.061, 0.024, 0.014)
  face(d, gold, 0, 0, 0.071, 0.014, 0.009)
  star(d, gold, 0, -0.081, 0.047, 0.023)
  for (const s of sides) {
    box(d, navy, v(s * 0.042, -0.081, 0.05), 0.023, 0.006, 0.005, 0.002, 'enamel')
    face(d, copper, s * 0.105, -0.117, 0.055, 0.006, 0.007)
  }
}

export function kitten(g) {
  const head = at(g, v(0, 0.067, 0.008), -0.056, -0.051, 0.082)
  for (const s of sides) {
    const ear = at(head, v(s * 0.106, 0.076, -0.001), s * 0.29, 0.08, -s * 0.257)
    const outline = [
      [-0.056, 0.003],
      [0, 0.098],
      [0.052, 0.003],
      [0, -0.027],
    ]
    for (const [i, c] of [white, black, aqua].entries()) {
      emblem(
        ear,
        c,
        outline.map(([x, y]) => [x * (1 - 0.225 * i), y * (1 - 0.222 * i)]),
        -0.031 + i * 0.03,
        'enamel',
        0.008,
        0.032,
      )
    }
  }
  oval(head, white, 0, 0, 0, 0.173, 0.136, 0.123, 'pearl', 20, 11)
  oval(head, navy, 0, 0.003, 0.063, 0.156, 0.109, 0.082, 'glass', 20, 11)
  for (const s of sides) {
    const a = at(head, v(s * 0.065, 0.018, 0.135), s * 0.225)
    wire(
      a,
      aqua,
      [
        [-0.024, -0.01, 0],
        [-0.015, 0.004, 0],
        [0, 0.014, 0],
        [0.015, 0.004, 0],
        [0.024, -0.01, 0],
      ],
      0.0074,
      8,
      'enamel',
      6,
    )
    oval(head, 0xff92ac, s * 0.092, -0.014, 0.126, 0.016, 0.006, 0.006, 'enamel', 8, 5)
    const ear = at(head, v(s * 0.16, -0.009, 0.019), s * 1.227)
    face(ear, gold, 0, 0, 0, 0.048, 0.042)
    face(ear, iron, 0, 0, 0.026, 0.032, 0.016)
    face(ear, aqua, 0, 0, 0.035, 0.02, 0.007, 'enamel')
  }
  smile(head, 0, -0.012, 0.146, 0.016, aqua)
  oval(g, white, 0, -0.116, 0, 0.132, 0.129, 0.102, 'pearl', 16, 9)
  for (const s of sides) {
    oval(g, iron, s * 0.083, -0.206, 0.052, 0.059, 0.05, 0.058)
    oval(g, white, s * 0.121, -0.096, 0.054, 0.054, 0.062, 0.06, 'pearl')
  }
  ring(g, gold, v(0, -0.126, 0.101), 0.043, 0.008, 'gold', 16)
  star(g, 0xffca37, 0, -0.126, 0.105, 0.028)
  wire(
    g,
    white,
    [
      [0.088, -0.174, -0.024],
      [0.199, -0.129, -0.046],
      [0.227, -0.055, -0.054],
      [0.215, 0.006, -0.063],
    ],
    0.021,
    13,
    'pearl',
    7,
  )
  oval(g, aqua, 0.215, 0.006, -0.063, 0.027)
}

export function controller(g, drone = false) {
  const c = drone ? 0x2466af : yellow
  const unit = at(g, v(0, drone ? -0.065 : -0.013, 0), 0, -0.209)
  box(unit, black, v(0, 0, 0), 0.399, 0.217, 0.129, 0.043, 'leather', 3)
  box(unit, c, v(0, 0.014, 0.019), 0.357, 0.206, 0.127, 0.038, 'enamel', 2)
  box(unit, graphite, v(0, 0.018, 0.081), 0.203, 0.129, 0.017, 0.008, 'leather')
  box(unit, 0x05638c, v(0, 0.018, 0.092), 0.176, 0.099, 0.012, 0.005, 'glass')
  for (let i = 0; i < 5; i++) {
    box(
      unit,
      aqua,
      v(-0.041 + i * 0.021, 0.005 + i * 0.004, 0.1),
      0.012,
      0.016 + i * 0.009,
      0.005,
      0.002,
      'enamel',
    )
  }
  for (const s of sides) {
    const joystick = at(unit, v(s * 0.137, 0.018, 0.08))
    face(joystick, iron, 0, 0, 0, 0.039, 0.014)
    face(joystick, black, 0, 0, 0.015, 0.024, 0.024)
    oval(joystick, navy, 0, 0.003, 0.031, 0.025, 0.024, 0.016)
    face(joystick, drone ? sky : red, 0, -0.064, 0, 0.012, 0.018, 'enamel', 10)
    for (let j = -1; j < 2; j++) {
      box(unit, iron, v(s * 0.081, 0.001 + j * 0.021, 0.104), 0.009, 0.006, 0.004, 0.002, 'enamel')
    }
    for (const y of [-0.077, 0.089]) face(unit, steel, s * 0.153, y, 0.072, 0.007, 0.009, 'gold', 8)
    drum(unit, iron, s * 0.11, 0.118, 0, 0.022, 0.036)
    if (!drone || s === 1) {
      const tip = v(s * 0.149, drone ? 0.22 : 0.274, 0)
      rod(unit, graphite, v(s * 0.11, 0.1, 0), tip, 0.009)
      oval(unit, drone ? sky : yellow, tip.x, tip.y, 0, 0.018)
    }
  }
  if (drone) {
    const craft = at(g, v(0.398, 0.33, 0.056), 0.16, 0.217, 0.103)
    craft.name = 'flyer'
    let blade = 0
    oval(craft, white, 0, 0, 0, 0.09, 0.046, 0.075, 'pearl')
    face(craft, navy, 0, -0.012, 0.062, 0.04, 0.031)
    face(craft, aqua, 0, -0.012, 0.084, 0.024, 0.019, 'glass')
    for (const s of sides) {
      for (const z of [-1, 1]) {
        const p = v(0.138 * s, 0.006, 0.082 * z)
        rod(craft, iron, v(0, 0, 0), p, 0.011)
        drum(craft, navy, p.x, 0.011, p.z, 0.056, 0.022, 'gold', 14)
        drum(craft, aqua, p.x, 0.019, p.z, 0.058, 0.01, 'enamel', 14)
        const bladeGroup = at(craft, v(p.x, 0.034, p.z))
        bladeGroup.name = 'rotor' + ++blade
        oval(bladeGroup, steel, 0, 0, 0, 0.053, 0.006, 0.013, 'pearl', 10, 6)
        oval(bladeGroup, aqua, 0, 0.005, 0, 0.011, 0.008, 0.011, 'lamp', 8, 5)
      }
    }
  }
}

export function lamp(g) {
  const glass = 0xaf4cff
  turn(
    g,
    glass,
    [
      [-0.157, 0.061],
      [-0.147, 0.101],
      [-0.121, 0.128],
      [0.11, 0.128],
      [0.154, 0.108],
      [0.167, 0.068],
    ],
    'glass',
    22,
  )
  for (const s of sides) {
    const base = at(g, v(0, 0.162 * s, 0))
    drum(base, navy, 0, 0, 0, 0.145, 0.058, 'gold', 22)
    for (const y of [-0.026, 0.026]) hoop(base, gold, y, 0.145, 0.008)
    drum(base, iron, 0, 0.041 * s, 0, 0.119, 0.028, 'gold', 20)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8
      oval(base, gold, 0.145 * Math.sin(a), 0, 0.145 * Math.cos(a), 0.008, 0.008, 0.008, 'gold', 7, 4)
    }
    for (const k of sides) {
      const a = k * 0.734
      const path = steps(12, (t) =>
        v(0.133 * Math.sin(a * (t * 2 - 1)), 0.268 * t - 0.134, 0.133 * s * Math.cos(a * (t * 2 - 1))),
      )
      wire(g, navy, path, 0.007, 14)
    }
    for (const z of sides) {
      drum(g, iron, s * 0.118, 0, z * 0.085, 0.012, 0.281)
      drum(g, gold, s * 0.118, 0.115, z * 0.085, 0.015, 0.037)
    }
  }
  for (const y of [-0.118, 0.118]) {
    hoop(g, 0xffa5ff, y, 0.128, 0.006, 'enamel', 24)
  }
  for (let i = 0; i < 4; i++) {
    const a = (i * tau) / 4
    star(g, pale, 0.133 * Math.sin(a), 0.165, 0.133 * Math.cos(a), 0.021, 4).rotation.y = a
  }
  ring(g, gold, v(0, 0.237, 0), 0.045, 0.012)
  star(g, 0xffb8fb, 0, 0, 0.134, 0.039, 4, 'enamel')
}
