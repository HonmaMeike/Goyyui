// The foundry turns on its own bearing. Armor petals, hands and missile
// cradles are separate pivots, so the wind-up remains readable from above.
import { T, Batch, PI, TAU, group, vec, glow, clamp, mix } from '../scene.js'

const sides = [-1, 1]
const iron = 0x272337,
  ink = 0x17172c,
  steel = 0x48425a,
  edge = 0x8d8496,
  red = 0xb34534,
  oxide = 0x7c3437,
  copper = 0xe58235,
  brass = 0xffb944,
  hot = 0xff5722,
  straw = 0xffbf35
const armor = new T.MeshPhongMaterial({ vertexColors: true, specular: 0x675b6a, shininess: 18 })
const half = PI / 2
function forge(p, b, l) {
  if (b.p.length) p.add(b.build(armor))
  if (l?.p.length) p.add(l.build('light'))
}
function drum(b, color, x, y, z, r, h, n = 16, rb = r) {
  b.cyl(color, x, y, z, r, rb, h, n, 0, 0, half)
}
function band(b, c, x, y, z, r, width, depth, n = 24, skip = 0, phase = 0) {
  const d = TAU / n
  for (let j = 0; j < n; j++) {
    if (skip && j % skip === skip - 1) continue
    const u = d * j + phase
    b.box(c, x + r * Math.sin(u), y + r * Math.cos(u), z, 2 * r * Math.tan(d / 2) + 0.012, width, depth, -u)
  }
}
function turretBase(scene) {
  const b = new Batch(),
    l = new Batch()
  b.cyl(ink, 0, -8, 0, 6.18, 7.2, 18, 28)
  for (let i = 0; i < 3; i++) {
    const h = -2.95 + i * 1.77,
      r = 7.27 - i * 0.24
    b.cyl(iron, 0, h, 0, r - 0.1, r, 1.18, 32)
    b.cyl(steel, 0, h + 0.51, 0, r + 0.03, r + 0.03, 0.21, 32)
    l.cyl(hot, 0, h + 0.26, 0, r - 0.025, r - 0.025, 0.17, 32)
  }
  b.cyl(steel, 0, 1.06, 0, 5.83, 6.49, 0.57, 32)
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    const tower = (s, c, d, y, w, h, f) => s.box(c, Math.sin(a) * d, y, Math.cos(a) * d, w, h, f, 0, a)
    tower(b, j % 2 ? steel : iron, 6.73, 0.246, 1.12, 1.8, 0.93)
    tower(b, edge, 6.73, 1.138, 1.17, 0.097, 0.97)
    tower(b, iron, 6.92, -4, 0.89, 7.38, 0.86)
    tower(b, steel, 7.1, -2.38, 1.53, 2.7, 0.96)
    tower(l, j % 3 === 1 ? straw : hot, 7.64, -2.83, 0.72, 0.155, 0.054)
    tower(l, hot, 6.15, 1.016, 0.288, 0.245, 0.125)
    if (j % 3 !== 0) for (const e of [-0.27, 0, 0.27]) tower(l, hot, 7.207, 0.307 + e, 0.687, 0.124, 0.051)
    if (!(j % 3)) glow(scene, hot, Math.sin(a) * 7.67, -2.22, Math.cos(a) * 7.67, 2.64, 0.91)
  }
  forge(scene, b, l)
}
function motor(p) {
  const wheel = group(p, 0, 6.18, -2.47),
    b = new Batch(),
    l = new Batch()
  band(b, iron, 0, 0, 0, 5.21, 1.36, 1.18, 36)
  band(b, copper, 0, 0, 0.579, 4.684, 0.15, 0.22, 36)
  band(l, hot, 0, 0, 0.605, 5.154, 0.36, 0.084, 36, 3)
  band(l, straw, 0, 0, 0.611, 5.111, 0.115, 0.094, 36, 3)
  for (let j = 0; j < 12; j++) {
    const u = (TAU * j) / 12,
      x = Math.sin(u),
      y = Math.cos(u)
    b.box(steel, x * 5.91, y * 5.91, 0, 1.113, 1.73, 1.53, -u)
    b.box(iron, x * 5.223, y * 5.223, 0.71, 1.033, 1.59, 0.29, -u)
    b.box(oxide, x * 5.849, y * 5.849, 0.739, 1.124, 0.499, 0.373, -u)
    b.box(edge, x * 6.38, y * 6.38, 0, 1.124, 0.186, 1.58, -u)
    drum(b, edge, x * 5.26, y * 5.26, 0.92, 0.151, 0.115, 6)
  }
  forge(wheel, b, l)
  return wheel
}
function helmet(p) {
  const skull = group(p, 0, 8.61, 1.275),
    b = new Batch(),
    l = new Batch()
  b.cyl(ink, 0, -0.72, 0, 1.498, 1.623, 1.932, 10)
  b.cyl(steel, 0, 0.442, 0, 1.072, 1.63, 1.361, 10)
  b.box(iron, 0, 0.752, 0.038, 0.901, 1.06, 2.109)
  b.box(steel, 0, 0.866, 0.778, 0.42, 0.854, 1.188)
  b.box(oxide, 0, -0.838, 1.419, 1.086, 0.845, 0.731)
  b.box(ink, 0, -0.84, 1.787, 0.622, 0.672, 0.29)
  for (let i = -1; i <= 1; i++) b.box(steel, i * 0.176, -0.84, 1.93, 0.067, 0.493, 0.051)
  for (const s of sides) {
    const t = s * 0.43
    b.box(ink, s * 0.69, -0.177, 1.278, 1.309, 0.792, 0.585, t)
    b.box(steel, s * 0.832, 0.263, 1.229, 1.52, 0.47, 0.912, t)
    b.box(iron, s * 0.715, 0.376, 1.304, 1.534, 0.211, 0.924, t)
    b.box(red, s * 1.243, -0.32, 0.698, 0.57, 1.507, 1.19, t * 0.6)
    b.box(steel, s * 0.963, -1, 1.287, 0.65, 0.948, 0.81, -s * 0.194)
    b.box(edge, s * 0.957, -1, 1.701, 0.136, 0.379, 0.065, -s * 0.194)
    l.box(0xff301a, s * 0.71, -0.142, 1.608, 0.971, 0.202, 0.102, t)
    l.box(0xffb05e, s * 0.63, -0.145, 1.667, 0.532, 0.068, 0.082, t)
    glow(skull, 0xff2209, s * 0.688, -0.176, 1.749, 2.31, 0.985)
    for (let i = 0; i < 2; i++)
      b.cyl(iron, i * 0.282 * s + s * 1.573, -0.24, -0.413, 0.124, 0.158, 1.268 + i * 0.871, 7)
    const horns = [
      [1.03, 0.211, 0.388, 0.499],
      [1.849, 0.584, 0.366, 0.388],
      [2.06, 1.109, 0.271, 0.265],
      [1.928, 1.861, 0.09, 0.157],
      [1.789, 2.568, 0.287, 0.018],
    ]
    for (let j = 1; j < horns.length; j++) {
      const a = horns[j - 1],
        d = horns[j]
      b.tube([0, copper, brass, copper, brass][j], s * a[0], a[1], a[2], s * d[0], d[1], d[2], a[3], d[3], 7)
    }
  }
  forge(skull, b, l)
  return skull
}
function palm(root, s) {
  const hand = group(root, -s * 0.528, -0.323, 3.829)
  const b = new Batch(),
    l = new Batch()
  drum(b, iron, 0, 0, 0.28, 1.078, 1.042, 8)
  drum(b, oxide, 0, 0, 0.367, 1.17, 0.376, 8)
  drum(b, ink, 0, 0, 0.873, 0.857, 0.299, 8)
  drum(l, hot, 0, 0, 1.03, 0.369, 0.061, 8)
  for (const i of [-1, 0, 1]) {
    const x = s * (0.216 + 0.482 * i)
    const w = 1.03 - Math.abs(i) * 0.137
    b.box(steel, x, -0.674, 0.926, 0.417, 0.733, 1.29, -s * 0.137, 0, 0.346)
    b.box(iron, x, -1.047, 1.653, 0.401, 0.59, 1.065, 0, 0, 0.229)
    b.box(copper, x, -0.751, 1.126, 0.432, 0.773, 0.122, 0, 0, 0.34)
    b.tube(steel, x, -1.103, 1.913, x - s * 0.082, -0.765, 2.335 * w + 0.29, 0.305, 0.115, 6)
  }
  b.box(iron, -s * 0.922, 0.491, 1.068, 0.572, 0.718, 1.424, -s * 0.5, -s * 0.457, -0.143)
  b.box(steel, -s * 1.107, 0.596, 1.899, 0.623, 0.632, 1.068, 0, s * 0.193, 0.346)
  b.box(copper, -s * 0.924, 0.706, 2.465, 0.416, 0.389, 0.211, 0, s * 0.133, 0.422)
  forge(hand, b, l)
  return hand
}
function gauntlet(p, s) {
  const shoulder = group(p, 5.41 * s, 6.673, 0.01),
    b = new Batch(),
    l = new Batch()
  for (const [x, r, h, col] of [
    [0.28, 2.41, 3.34, iron],
    [1.75, 1.939, 1.3, ink],
    [2.07, 2.063, 0.32, copper],
    [2.49, 1.746, 0.624, steel],
  ]) {
    b.cyl(col, x * s, -0.338, 0, r, r, h, 12, half)
  }
  b.box(red, s * 0.302, 1.031, 0, 4.844, 2.021, 4.913, -s * 0.241)
  b.box(iron, s * 0.292, 0.551, 0, 5.145, 1.178, 5.069, -s * 0.241)
  b.box(oxide, s * 0.1, 1.62, -0.04, 4.406, 1.152, 4.933, -s * 0.24)
  b.box(steel, -s * 1.352, 1.329, 0.011, 0.444, 1.851, 5.23, -s * 0.227)
  b.box(copper, s * 1.855, 1.003, 0.017, 1.204, 1.79, 5.056, -s * 0.248)
  b.box(brass, s * 1.981, 1.68, 0.026, 1.245, 0.332, 5.107, -s * 0.25)
  for (const sign of sides)
    for (let i = -1; i <= 1; i++) {
      drum(b, iron, s * (0.26 + 1.894 * sign), 1.128 + 0.445 * i - sign * 0.468, 2.596, 0.11, 0.26, 6)
    }
  drum(b, ink, 2.353 * s, -1.458, 0.365, 1.78, 2.091, 12)
  drum(b, steel, 2.353 * s, -1.458, 1.417, 1.463, 0.541, 10)
  drum(l, hot, 2.353 * s, -1.458, 1.723, 1.1, 0.174, 10)
  drum(b, ink, 2.353 * s, -1.458, 1.856, 0.792, 0.214, 10)
  glow(shoulder, hot, 2.12 * s, -1.47, 2.287, 2.47, 0.81)
  for (let k = 0; k < 3; k++)
    b.tube(
      k === 2 ? brass : steel,
      s * 2.522,
      -1.945 + k * 0.277,
      -0.6,
      4.199 * s,
      -3.214 + k * 0.529,
      2.14,
      0.188,
    )
  forge(shoulder, b, l)
  const pod = group(shoulder, s * 0.546, 2.18, 0.42),
    c = new Batch(),
    led = new Batch()
  pod.rotation.z = -s * 0.175
  c.box(copper, 0, 0, 0, 2.735, 1.189, 2.396)
  c.box(ink, 0, 0.347, 0, 2.536, 1.09, 2.189)
  for (const x of [-0.783, 0, 0.783])
    for (const z of [-0.497, 0.497]) {
      c.cyl(steel, x, 1.017, z, 0.33, 0.335, 0.442, 9)
      c.cyl(ink, x, 1.248, z, 0.29, 0.298, 0.197, 9)
      c.cyl(0xd33327, x, 1.506, z, 0.055, 0.244, 0.466, 9)
      led.cyl(0xff7b38, x, 1.339, z, 0.232, 0.224, 0.054, 9)
    }
  forge(pod, c, led)
  const elbow = group(shoulder, s * 4.456, -2.506, 1.271),
    u = new Batch(),
    v = new Batch()
  for (const [z, r, h, col] of [
    [0, 1.54, 1.91, ink],
    [0.424, 1.692, 0.342, copper],
    [1.127, 1.85, 1.611, steel],
    [1.874, 1.774, 0.37, red],
    [2.21, 1.608, 0.624, iron],
    [2.89, 1.331, 0.756, copper],
    [3.42, 1.136, 0.44, steel],
  ]) {
    drum(u, col, 0, 0, z, r, h, 10)
  }
  for (let j = 0; j < 8; j++) {
    const t = (j * TAU) / 8
    u.box(j % 2 ? iron : steel, Math.sin(t) * 1.817, Math.cos(t) * 1.817, 1.177, 1.137, 0.388, 2.214, -t)
    v.box(straw, Math.sin(t) * 1.655, Math.cos(t) * 1.655, 2.234, 0.628, 0.103, 0.153, -t)
  }
  forge(elbow, u, v)
  elbow.scale.set(1.16, 1.18, 1.213)
  const hand = palm(elbow, s)
  hand.scale.setScalar(1.237)
  return { s, shoulder, elbow, hand, pod, port: group(pod, 0, 1.76, 0) }
}

export function foundry(scene) {
  turretBase(scene)
  const rotor = group(scene),
    body = group(rotor),
    halo = motor(body),
    skull = helmet(body)
  body.scale.setScalar(1.081)
  const arms = sides.map((s) => gauntlet(body, s))
  const b = new Batch(),
    l = new Batch()
  b.cyl(iron, 0, 3.695, 0, 4.682, 3.633, 5.438, 14)
  b.cyl(oxide, 0, 6.576, 0, 4.221, 5.266, 2.199, 12)
  b.cyl(steel, 0, 7.628, 0, 3.22, 4.219, 0.51, 12)
  b.cyl(ink, 0, 1.67, 0, 4.871, 5.249, 0.866, 16)
  for (const s of sides) {
    b.box(steel, 3.397 * s, 5.377, 1.451, 2.462, 5.265, 4.519, -0.22 * s)
    b.box(red, 3.419 * s, 5.368, 2.019, 2.534, 4.74, 3.918, -s * 0.23)
    b.box(iron, 4.31 * s, 6, 2.086, 0.408, 4.866, 4.122, -0.247 * s)
    for (let i = 0; i < 4; i++) {
      b.box(iron, s * (3.229 - 0.317 * i), 2.99 - i * 0.52, 2.676, 2.911, 0.38, 1.778, s * 0.285)
      l.box(hot, s * (3.493 - 0.317 * i), 2.947 - i * 0.52, 3.567, 0.827, 0.091, 0.039, s * 0.285)
    }
    for (let j = 0; j < 3; j++)
      b.tube(
        ink,
        s * (2.986 + j * 0.246),
        6.83,
        0.418,
        s * (2.339 + j * 0.256),
        9.504 - 0.372 * j,
        -0.133,
        0.245,
        0.192,
        8,
      )
  }
  const core = group(body, 0, 4.832, 4.176)
  drum(b, ink, 0, 4.832, 3.76, 3.402, 1.285, 28)
  drum(b, steel, 0, 4.832, 4.359, 2.889, 0.558, 28)
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    drum(b, edge, Math.sin(a) * 3.14, 4.832 + Math.cos(a) * 3.14, 4.445, 0.1, 0.136, 6)
  }
  forge(body, b, l)
  const rim = new Batch(),
    fire = new Batch(),
    fins = []
  for (const [n, r, d, c, light] of [
    [0, 2.82, 0.376, iron],
    [1, 2.5, 0.191, copper],
    [2, 2.32, 0.212, iron],
    [3, 2.119, 0.154, hot, true],
    [4, 1.87, 0.476, oxide],
    [5, 1.583, 0.232, steel],
    [6, 1.386, 0.154, hot, true],
    [7, 1.198, 0.319, 0xff901f, true],
    [8, 0.921, 0.303, straw, true],
    [9, 0.723, 0.246, 0xffefa0, true],
  ]) {
    drum(light ? fire : rim, c, 0, 0, 0.494 + n * 0.087, r, d, 28)
  }
  band(rim, brass, 0, 0, 0.711, 2.62, 0.19, 0.23, 24, 3)
  band(fire, 0xff5c14, 0, 0, 0.945, 1.921, 0.277, 0.235, 24, 4)
  band(fire, straw, 0, 0, 0.996, 1.732, 0.109, 0.216, 24, 4)
  fire.ball(0xffffde, 0, 0, 1.323, 0.739, 0.76, 0.446)
  forge(core, rim, fire)
  for (let j = 0; j < 8; j++) {
    const a = (TAU * j) / 8 + PI / 8,
      panel = group(core),
      u = new Batch(),
      v = new Batch()
    panel.rotation.z = -a
    const off = group(panel)
    u.box(iron, 0, 1.97, 1.394, 1.325, 1.586, 0.521)
    u.box(j % 2 ? oxide : steel, 0, 2.198, 1.639, 1.522, 0.906, 0.33)
    u.box(copper, 0, 1.61, 1.686, 1.255, 0.327, 0.28)
    u.box(steel, 0, 1.113, 1.501, 0.859, 0.529, 0.246)
    v.box(hot, 0, 1.226, 1.674, 0.626, 0.141, 0.118)
    for (const s of sides) drum(u, edge, 0.529 * s, 2.46, 1.862, 0.073, 0.116, 6)
    forge(off, u, v)
    fins.push(off)
  }
  const light = new T.PointLight(0xff5514, 60, 8, 1.6)
  core.add(light)
  light.position.set(0, 0, 2.67)
  const flame = glow(core, 0xff4c0a, 0, 0, 2.21, 7.32, 0.91)
  const sun = glow(core, 0xffc12e, 0, 0, 2.311, 3.5, 0.73)
  const eye = group(core, 0, 0, 1.997)
  return {
    eye,
    arms,
    rotor,
    core,
    update(angle, t, open, warn, stagger, soft, attack, remaining) {
      const motion = soft ? 0 : 1
      const prepare = clamp(warn * 3.41, 0, 1)
      const punch = attack === 1 && remaining ? clamp((1.13 - remaining) / 0.293, 0, 1) ** 2 : 0
      const slam = prepare * Number(attack === 1) * (0.31 + 0.69 * motion)
      const raised = slam * (1 - punch)
      const hammer = punch * slam * clamp((remaining - 0.1) * 2.1, 0, 1)
      rotor.rotation.y = angle
      const breathe = Math.sin(t * 1.981) * motion
      body.position.y = 0.093 * breathe
      body.rotation.x = -0.087 * stagger + 0.014 * breathe + 0.098 * hammer - 0.108 * raised
      skull.rotation.y = 0.132 * Math.sin(t * 1.036) * motion
      skull.rotation.x = 0.061 * warn - 0.054 * open + 0.046 * breathe
      halo.rotation.z = t * (soft ? 0.027 : 0.121) + warn * warn * motion * PI * 2
      core.rotation.z = open * 0.251
      for (const f of fins) f.position.y = 0.019 + 0.929 * open
      for (const { s, shoulder, elbow, hand, pod } of arms) {
        shoulder.rotation.z =
          s * (0.039 * breathe + 0.147 * warn - 0.084 * open + 0.42 * raised - 0.242 * hammer)
        shoulder.rotation.y = -s * (0.055 + 0.064 * open)
        elbow.rotation.y = -s * (0.157 + 0.066 * breathe + 0.166 * warn)
        elbow.rotation.x =
          -0.028 + 0.098 * Math.sin(t * 1.67 + s) * motion - 0.169 * warn - 0.941 * raised + 1.038 * hammer
        hand.rotation.z = -s * (0.19 + 0.233 * warn + 0.13 * breathe)
        pod.rotation.x = 0.684 + 0.308 * warn + 0.07 * breathe - 0.582 * prepare * Number(attack === 0)
      }
      const flare = 1 + 0.052 * Math.sin(t * 7.12) * motion
      light.intensity = (44 + open * 58 + warn * 24) * flare
      flame.scale.setScalar((6.132 + open * 3.262) * flare)
      sun.scale.setScalar((3.1 + open * 2.2) * flare)
    },
  }
}
