import {
  coat,
  scarf,
  accent,
  brass,
  copper,
  steel,
  iron,
  graphite,
  cream,
  linen,
  hide,
  chocolate,
  emblem,
  v,
  at,
  mix,
  sides,
  tau,
  steps,
  bead,
  box,
  seam,
  ring,
  frame,
  ribbon,
  block,
  belt,
  pocket,
  stud,
  strap,
} from './outfitTailor.mjs'
import { muffler, headset, cowl, neckband } from './outfitCollars.mjs'

function zipper(suit, metal) {
  const { g, point } = suit
  const zip = steps(18, (t) => point(0, mix(1.103, 1.49, t), -0.028))
  seam(g, metal, zip, 0.006, 20, 'gold')
  const tab = at(g, point(0, 1.345, -0.019), 0, -0.157, 0.23)
  frame(tab, metal, 0.025, 0.064, 0.008, 0.0042)
  box(tab, metal, v(0, 0.032, 0), 0.027, 0.025, 0.023, 0.005, 'gold')
}

function badge(g, p, yaw, starColor = brass, c = scarf) {
  const mount = at(g, p, yaw, -0.082)
  ring(mount, starColor, v(0, 0, 0.006), 0.038, 0.006)
  bead(mount, c, v(0, 0, 0), 0.039, 0.039, 0.014, 'enamel', 14, 8)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    const point = bead(
      mount,
      starColor,
      v(0.014 * Math.sin(a), 0.014 * Math.cos(a), 0.015),
      0.008,
      0.019,
      0.005,
    )
    point.rotation.z = -a
  }
}

function tag(suit, s, metal) {
  const { g, side, hem } = suit
  const p = side(s, hem + 0.049, 0.164, 0.015)
  const label = at(g, p, 0.573 * s, 0.389, -s * 0.18)
  box(label, cream, v(0, 0, 0), 0.055, 0.068, 0.014, 0.006)
  box(label, chocolate, v(0, 0, 0.008), 0.025, 0.037, 0.006, 0.003)
  frame(label, metal, 0.03, 0.041, 0.012, 0.0043)
}

export function courier(g) {
  const suit = block(g, {
    hem: 0.887,
    sweep: 0.212,
    back: 0.035,
    puff: 0.023,
    quilt: 0.005,
    open: 0.278,
    skirt: 0.005,
    lining: cream,
  })
  const { point, side } = suit
  muffler(g, { color: scarf, trim: accent, length: 0.496 })
  headset(g)
  zipper(suit, copper)
  for (const s of sides) {
    seam(
      g,
      0x8d482d,
      steps(19, (t) => side(s, 0.919 + 0.495 * t, 0.072, 0.002)),
      0.004,
      25,
      'leather',
    )
    const a = s * 0.764
    const web = steps(13, (t) => point(a - 0.036 * Math.sin(t * 6), 1.09 + 0.305 * t, 0.002))
    seam(g, hide, web, 0.017, 17, 'leather')
    frame(at(g, point(a, 1.248, 0.02), a), brass, 0.044, 0.061, 0.005, 0.0058)
    tag(suit, s, brass)
    for (const y of [1.179, 1.282, 1.38]) stud(g, brass, side(s, y, 0.036, 0.004), 0.011, s * 0.297)
  }
  belt(suit, { leather: hide })
  for (const s of sides)
    pocket(suit, s, { color: 0x98623d, flap: 0xefbc7a, tab: hide, a: 1.027, y: 1.018, roll: -0.075 })
  badge(g, point(0.485, 1.298, 0.012), 0.485, brass, accent)
  const pack = at(g, v(0, 1.227, -0.247), Math.PI, 0.12, 0, 'flight kit')
  box(pack, hide, v(0, 0, 0), 0.346, 0.291, 0.141, 0.054, 'leather', 3)
  box(pack, coat, v(0, -0.042, 0.071), 0.308, 0.172, 0.076, 0.035, 'cloth', 2)
  box(pack, hide, v(0, 0.065, 0.087), 0.32, 0.112, 0.057, 0.025, 'leather', 2)
  for (const s of sides) {
    const f = at(pack, v(s * 0.094, 0.024, 0.123))
    box(f, chocolate, v(0, 0, 0), 0.031, 0.176, 0.017, 0.007)
    frame(f, brass, 0.045, 0.051, 0.011)
  }
}

export function radio(g) {
  const suit = block(g, {
    hem: 0.878,
    sweep: 0.176,
    open: 0.258,
    skirt: 0.016,
    puff: 0.016,
    back: 0.025,
    lining: 0x302331,
    finish: 'leather',
  })
  const { point, side } = suit
  neckband(g, cream, steel)
  muffler(g, { length: 0.489, trim: scarf, fringe: true })
  belt(suit, { rim: steel, leather: chocolate })
  for (const s of sides) {
    pocket(suit, s, {
      color: 0x7e534b,
      flap: hide,
      metal: steel,
      tab: scarf,
      a: 1.063,
      h: 0.157,
      w: 0.157,
      roll: -0.125,
    })
    tag(suit, s, steel)
    seam(
      g,
      cream,
      steps(21, (t) => side(s, mix(0.954, 1.444, t), 0.075, 0.003)),
      0.0036,
      26,
    )
    for (const y of [1.16, 1.27, 1.37]) stud(g, steel, side(s, y, 0.03, 0.004), 0.01, s * 0.264)
  }
  strap(suit, { c: chocolate, metal: steel, s: 1, buckle: 0.597, lift: 0.025 })
  badge(g, point(-0.551, 1.297, 0.012), -0.551)
  // Ribbed portable radio with push-to-talk button and telescoping aerial.
  const set = at(g, point(0.79, 1.156, 0.067), 0.79, 0.084, 0.027, 'transceiver')
  box(set, graphite, v(0, 0, 0), 0.107, 0.168, 0.062, 0.017, 'leather', 2)
  box(set, steel, v(0, 0.031, 0.032), 0.084, 0.056, 0.01, 0.004, 'gold')
  box(set, iron, v(0, 0.031, 0.038), 0.074, 0.046, 0.01, 0.004, 'glass')
  box(set, accent, v(-0.009, 0.031, 0.045), 0.044, 0.014, 0.008, 0.003, 'enamel')
  for (let i = 0; i < 4; i++) box(set, iron, v(0, -0.064 + i * 0.014, 0.033), 0.079, 0.006, 0.006, 0.002)
  bead(set, accent, v(0.027, 0.084, 0), 0.014, 0.018, 0.012, 'enamel')
  box(set, graphite, v(-0.032, 0.134, 0), 0.016, 0.133, 0.016, 0.007)
  seam(
    g,
    chocolate,
    [v(0.189, 1.231, 0.198), v(0.203, 1.203, 0.204), v(0.205, 1.157, 0.201)],
    0.007,
    7,
    'leather',
  )
  const rear = at(g, v(0, 1.262, -0.211), Math.PI)
  box(rear, chocolate, v(0, 0, 0), 0.293, 0.244, 0.085, 0.038, 'leather', 2)
  box(rear, hide, v(0, -0.041, 0.048), 0.273, 0.151, 0.058, 0.024, 'leather', 2)
  badge(rear, v(0, -0.041, 0.077), 0, cream, scarf)
}

function energyCell(g, p, yaw) {
  const f = at(g, p, yaw, 0.155)
  box(f, graphite, v(0, 0, 0), 0.102, 0.174, 0.082, 0.024, 'leather', 2)
  for (const s of sides) {
    box(f, iron, v(0, s * 0.073, 0.008), 0.111, 0.035, 0.088, 0.013, 'gold')
    box(f, steel, v(0, s * 0.07, 0.054), 0.067, 0.017, 0.012, 0.004, 'gold')
  }
  box(f, accent, v(0, 0, 0.049), 0.062, 0.093, 0.016, 0.007, 'enamel', 2)
  box(f, linen, v(-0.014, 0, 0.057), 0.008, 0.088, 0.005, 0.002, 'glass')
}

export function relay(g) {
  const suit = block(g, {
    hem: 0.907,
    sweep: 0.086,
    open: 0.094,
    skirt: 0.003,
    puff: 0.031,
    quilt: 0.016,
    back: 0.026,
    lining: graphite,
    trim: iron,
  })
  const { point } = suit
  neckband(g, graphite, steel)
  cowl(g, { rim: iron, inside: scarf })
  belt(suit, { leather: graphite, rim: steel, button: accent })
  for (const s of sides) {
    pocket(suit, s, {
      color: scarf,
      flap: iron,
      metal: steel,
      tab: accent,
      a: 1.17,
      h: 0.167,
      w: 0.159,
      kind: 'cloth',
    })
    energyCell(g, point(s * 2.07, 1.093, 0.061), s * 2.07)
    const plate = at(g, point(s * 0.695, 1.078, 0.039), s * 0.695, 0.249)
    box(plate, steel, v(0, 0, 0), 0.095, 0.079, 0.032, 0.011, 'gold', 2)
    box(plate, accent, v(0, 0, 0.017), 0.056, 0.016, 0.009, 0.004, 'enamel')
    for (const a of [0.44, 0.84]) {
      seam(
        g,
        graphite,
        steps(18, (t) => point(s * a, 1.098 + t * 0.35, 0.004)),
        0.009,
        24,
        'leather',
      )
      seam(
        g,
        accent,
        steps(10, (t) => point(s * a, 1.142 + t * 0.29, 0.012)),
        0.0043,
        15,
        'enamel',
      )
    }
  }
  // Sloping breastplate with a faceted translucent central shield.
  const outline = [
    [0, 0.152],
    [0.156, 0.088],
    [0.142, -0.033],
    [0.101, -0.105],
    [0, -0.175],
    [-0.101, -0.105],
    [-0.142, -0.033],
    [-0.156, 0.088],
  ]
  const mount = at(g, v(0, 1.291, 0.254), 0, -0.026)
  for (const [scale, d, c, kind] of [
    [1, 0, steel, 'gold'],
    [0.856, 0.013, graphite, 'leather'],
    [0.672, 0.025, accent, 'enamel'],
    [0.521, 0.034, 0x19889f, 'glass'],
    [0.416, 0.042, accent, 'enamel'],
  ]) {
    const path = outline.map(([x, y]) => [x * scale, y * scale])
    emblem(mount, c, path, d, kind, 0.004, 0.009)
  }
  for (const s of sides) {
    for (const y of [-0.012, 0.062]) bead(mount, accent, v(0.14 * s, y, 0.014), 0.008)
    const a = at(mount, v(0.098 * s, 0.084, 0.018), 0, 0, -s * 0.394)
    box(a, accent, v(0, 0, 0), 0.071, 0.014, 0.013, 0.005, 'enamel')
  }
  bead(mount, accent, v(0, -0.16, 0.013), 0.011)
  const spine = at(g, v(0, 1.238, -0.232), Math.PI)
  box(spine, graphite, v(0, 0, 0), 0.277, 0.271, 0.096, 0.036, 'leather', 2)
  box(spine, iron, v(0, 0, 0.051), 0.244, 0.23, 0.059, 0.025, 'gold', 2)
  for (let i = 0; i < 3; i++) {
    box(spine, graphite, v(0, 0.064 - 0.062 * i, 0.082), 0.179, 0.037, 0.015, 0.007)
    box(spine, accent, v(0, 0.064 - 0.062 * i, 0.091), 0.138, 0.015, 0.008, 0.003, 'enamel')
  }
}

export function medic(g) {
  const suit = block(g, { hem: 0.848, open: 0.276, skirt: 0.036, puff: 0.026, back: 0.024, lining: linen })
  const { point, side } = suit
  neckband(g, scarf, cream)
  cowl(g, { inside: scarf, rim: scarf })
  for (const s of sides) {
    ribbon(g, scarf, (q, t, d) => side(s, mix(0.871, 1.486, t), 0.052 + 0.143 * q, 0.005 + d), {
      flip: s < 0,
      length: 19,
    })
    pocket(suit, s, { color: coat, flap: linen, metal: brass, tab: scarf, kind: 'cloth' })
    for (const y of [1.21, 1.327]) stud(g, accent, side(s, y, 0.125, 0.013), 0.013, s * 0.409)
    const f = at(g, point(s * 0.793, 1.016, 0.04), s * 0.793, 0.326)
    for (const x of [-0.026, 0.026]) {
      box(f, steel, v(x, 0, 0), 0.042, 0.129, 0.041, 0.02, 'gold', 2)
      box(f, accent, v(x, -0.014, 0.017), 0.028, 0.076, 0.016, 0.008, 'glass', 2)
      box(f, graphite, v(x, 0.053, 0), 0.045, 0.026, 0.044, 0.009)
    }
  }
  belt(suit, { leather: chocolate, rim: steel, button: accent })
  const chest = at(g, point(0, 1.337, -0.002))
  const kit = at(g, v(0, 1.239, -0.26), Math.PI)
  box(kit, scarf, v(0, 0, 0), 0.387, 0.296, 0.144, 0.047, 'leather', 3)
  frame(at(kit, v(0, 0.155, 0)), accent, 0.124, 0.064, 0, 0.013)
  box(kit, linen, v(0, 0, 0.069), 0.315, 0.249, 0.068, 0.031, 'cloth', 2)
  for (const [f, r] of [
    [chest, 0.066],
    [at(kit, v(0, 0, 0.099)), 0.092],
  ]) {
    bead(f, accent, v(0, 0, 0), r, r, 0.023, 'enamel', 18, 9)
    for (const a of [0, Math.PI / 2])
      box(f, linen, v(0, 0, 0.023), r * 0.421, r * 1.34, 0.014, 0.006, 'enamel', 2).rotation.z = a
  }
}
