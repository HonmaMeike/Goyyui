import {
  at,
  v,
  tau,
  sides,
  box,
  ring,
  steps,
  oval,
  drum,
  face,
  turn,
  hoop,
  wire,
  star,
  cloth,
  gold,
  pale,
  copper,
  wood,
  cork,
  ivory,
  white,
} from './cargoBTools.mjs'

export function carafe(g) {
  const bottle = at(g, v(-0.023, 0, 0), 0.136, 0, 0.075)
  turn(
    bottle,
    0x13a9bf,
    [
      [-0.195, 0.002],
      [-0.192, 0.091],
      [-0.175, 0.109],
      [-0.124, 0.148],
      [-0.067, 0.162],
      [-0.033, 0.167],
      [0.011, 0.16],
      [0.059, 0.132],
      [0.092, 0.095],
      [0.109, 0.065],
      [0.136, 0.056],
      [0.176, 0.06],
    ],
    'glass',
    24,
  )
  for (const [y, r] of [
    [-0.189, 0.105],
    [-0.17, 0.117],
    [0.092, 0.095],
    [0.123, 0.064],
    [0.167, 0.066],
  ])
    hoop(bottle, gold, y, r, 0.0097)
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8
    for (const s of sides) {
      const path = steps(12, (t) => {
        const k = a + 1.516 * t * s,
          y = -0.168 + 0.26 * t
        const r = 0.169 * Math.sqrt(Math.max(0.26, 1 - ((y + 0.045) / 0.179) ** 2))
        return v(r * Math.sin(k), y, r * Math.cos(k))
      })
      wire(bottle, gold, path, 0.0039, 13)
    }
  }
  drum(bottle, gold, 0, 0.187, 0, 0.078, 0.032)
  oval(bottle, pale, 0, 0.209, 0, 0.074, 0.019, 0.074, 'gold')
  oval(bottle, gold, 0, 0.232, 0, 0.028, 0.028, 0.028, 'gold')
  wire(
    bottle,
    gold,
    [
      [0.061, 0.147, 0],
      [0.127, 0.168, 0],
      [0.188, 0.136, 0],
      [0.221, 0.074, 0],
      [0.213, -0.011, 0],
      [0.147, -0.056, 0],
    ],
    0.014,
    15,
    'gold',
    8,
  )
}

export function sheriff(g) {
  const badge = at(g, v(0, 0.021, 0), -0.175, -0.113, 0.081)
  drum(badge, wood, 0, -0.171, -0.017, 0.021, 0.188, 'leather')
  const outer = star(badge, gold, 0, 0, -0.011, 0.197)
  outer.scale.z = 2.458
  star(badge, copper, 0, 0, 0.012, 0.159)
  star(badge, pale, 0, 0, 0.023, 0.138)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    const tip = at(badge, v(0, 0, 0), 0, 0, -a)
    oval(tip, gold, 0, 0.184, 0.004, 0.021, 0.021, 0.019, 'gold')
    box(tip, gold, v(0, 0.092, 0.034), 0.009, 0.052, 0.006, 0.003, 'gold')
    oval(tip, copper, 0, 0.102, 0.039, 0.007, 0.007, 0.005, 'gold', 7, 4)
  }
  ring(badge, gold, v(0, 0, 0.036), 0.062, 0.011)
  face(badge, wood, 0, 0, 0.029, 0.061, 0.013, 'leather', 24)
  star(badge, gold, 0, 0, 0.041, 0.047)
}

export function ammonite(g) {
  // Logarithmic coiling with diagonal ribs. The inner bore darkens where
  // the last whorl opens into the shell.
  const f = at(g, v(0.024, 0.017, 0), -0.103, -0.089, 0.976)
  f.scale.setScalar(1.196)
  const point = (t, a, scale = 1) => {
    const u = t * 11.863 - 0.847,
      r = 0.018 * Math.pow(0.137 / 0.018, t)
    const ring = r * 0.554 * scale * (1 + 0.079 * Math.sin(38 * tau * t))
    const p = v(
      Math.cos(u) * (r + ring * Math.cos(a)),
      Math.sin(u) * (r + ring * Math.cos(a)),
      Math.sin(a) * ring * 1.288,
    )
    p.value = 0.858 + 0.142 * Math.sin(38 * tau * t) - 0.24 * Math.cos(7 * tau * t)
    return p
  }
  cloth(f, 0xeec28b, 202, 15, (t, u) => point(t, tau * u), { wrapV: true })
  const tip = point(0, 0)
  oval(f, 0x9a5637, tip.x, tip.y, 0, 0.026, 0.026, 0.033, 'velvet')
  for (let i = 5; i < 38; i += 2) {
    const t = (i + 0.716) / 38
    wire(
      f,
      0xc28953,
      steps(10, (u) => point(t + 0.0063 * Math.cos(tau * u), tau * u, 1.017)),
      0.0023,
      12,
      'velvet',
    )
  }
  cloth(f, 0xa16b43, 5, 16, (t, u) => point(1 - 0.046 * t, tau * u, 0.966 - 0.722 * t), {
    wrapV: true,
    flip: true,
  })
}

function crystal(g, p, angle, scale, hue) {
  const f = at(g, p, 0, 0.039, angle)
  f.scale.setScalar(scale)
  const layers = [
    [-0.131, 0.036],
    [-0.076, 0.076],
    [0.101, 0.079],
    [0.209, 0.0015],
  ]
  const colors = [hue, 0xa4fbfc, 0x60a7fc, hue, 0x72fff8, 0x4282e2]
  for (let i = 0; i < 6; i++) {
    const vertex = (j, k) => {
      const a = ((j + 0.17) * tau) / 6,
        [y, r] = layers[k]
      const p = v(r * Math.sin(a), y, r * Math.cos(a))
      p.value = k === 3 ? 1.44 : k === 0 ? 0.38 : k === 1 ? 0.65 : 1
      return p
    }
    cloth(f, colors[i], 1, 3, (u, t, j, k) => vertex(i + j, k), {}, 'glass')
    wire(f, 0xe7ffff, [vertex(i, 0), vertex(i, 1), vertex(i, 2), vertex(i, 3)], 0.002, 5, 'glass')
  }
}

export function geode(g) {
  const sample = at(g, v(0, -0.012, 0), -0.143, -0.083, 0.087)
  crystal(sample, v(0, 0.028, -0.019), 0, 1.13, 0x33d0ee)
  crystal(sample, v(-0.073, -0.004, 0.003), 0.612, 0.869, 0x8266ff)
  crystal(sample, v(0.084, -0.014, 0.006), -0.517, 0.825, 0x9af3b8)
  crystal(sample, v(-0.033, -0.069, 0.06), 0.234, 0.599, 0x9e49d6)
  crystal(sample, v(0.042, -0.082, 0.049), -0.311, 0.552, 0x66e0fa)
  oval(sample, 0x9e795d, 0, -0.124, 0, 0.166, 0.067, 0.114, 'leather')
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    const p = at(sample, v(0.13 * Math.sin(a), -0.129 + 0.014 * Math.sin(3 * a), 0.091 * Math.cos(a)), a)
    box(p, i % 2 === 0 ? ivory : cork, v(0, 0, 0), 0.093, 0.064, 0.048, 0.013, 'velvet').rotation.z =
      i * 0.523
  }
  star(sample, white, 0.037, 0.082, 0.079, 0.039, 4)
}
