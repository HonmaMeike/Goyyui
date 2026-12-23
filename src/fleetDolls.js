import { SphereGeometry, TorusGeometry, Color } from 'three'
import { Batch, group, PI } from './scene.js'
import { looks } from './fleetLooks.js'

const orb = new SphereGeometry(1, 14, 10),
  small = new SphereGeometry(1, 9, 7)
const ring = new TorusGeometry(1, 0.125, 6, 20)
const dark = 0x291e34,
  white = 0xfff9ef,
  gold = 0xffc24a,
  red = 0xe94352
const mix = (c, a, t) => new Color(c).lerp(new Color(a), t).getHex()
function puff(b, c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
  b.part(w > 0.51 ? orb : small, c, x, y, z, w, h, d, rz, ry, rx)
}
function details(b, look) {
  const { hair, coat, accent, flags, style } = look
  const has = (flag) => flags.includes(flag),
    shade = mix(hair, dark, 0.37)
  const curls = (x, y, z, sign = 1) => {
    for (let i = 0; i < 4; i++) {
      const size = 0.2 - i * 0.022
      puff(
        b,
        i % 2 ? hair : shade,
        x + sign * 0.032 * (i % 2),
        y - i * 0.205,
        z + 0.035 * i,
        size,
        0.182,
        size,
      )
    }
    puff(b, accent, x, y - 0.7, z + 0.14, 0.12, 0.07, 0.104)
  }
  // An angled fringe frames the eyes. Separating the rear silhouette and
  // temple locks keeps facial details visible at both cabin camera angles.
  puff(b, shade, 0, 0.104, -0.097, 0.708, 0.676, 0.608)
  puff(b, hair, 0, 0.24, -0.042, 0.7, 0.58, 0.624)
  if (style === 'long') puff(b, shade, 0, -0.418, -0.38, 0.69, 0.922, 0.343)
  if (style === 'tail') {
    puff(b, accent, 0.37, 0.45, -0.43, 0.25, 0.25, 0.22)
    puff(b, hair, 0.596, 0.039, -0.52, 0.343, 0.76, 0.35, 0.32)
  }
  for (const s of [-1, 1]) {
    if (style === 'twin') puff(b, hair, 0.71 * s, -0.22, -0.222, 0.247, 0.75, 0.22, s * 0.27)
    if (style === 'braids') curls(0.57 * s, -0.2, 0.08, s)
    if (style === 'buns') {
      puff(b, accent, 0.48 * s, 0.454, -0.131, 0.239, 0.21, 0.26)
      puff(b, hair, 0.552 * s, 0.557, -0.14, 0.28, 0.293, 0.29)
      puff(b, accent, 0.637 * s, 0.485, 0.08, 0.092, 0.092, 0.087)
    }
    puff(b, hair, 0.577 * s, -0.028, 0.105, 0.161, style === 'tuft' ? 0.317 : 0.499, 0.28, -s * 0.107)
    puff(b, hair, 0.472 * s, 0.168, 0.346, 0.13, 0.302, 0.126, s * 0.365, 0.2 * s)
  }
  for (let i = -2; i <= 2; i++) {
    const x = i * 0.193,
      y = 0.413 - 0.055 * Math.abs(i) + 0.026 * ((i + 2) % 2)
    puff(b, hair, x, y, 0.482 - x * x * 0.675, 0.145, 0.264, 0.14, i < 1 ? -0.61 : -0.37, 0.68 * x)
    puff(
      b,
      mix(hair, white, 0.28),
      x - 0.025,
      y + 0.061,
      0.621 - x * x * 0.852,
      0.063,
      0.018,
      0.014,
      i * 0.06,
      0.84 * x,
    )
  }
  if (style === 'tuft')
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.194
      b.tube(hair, x, 0.55, 0.01, x + 0.235, 0.903 - x * x * 0.79, 0.008, 0.201, 0, 9)
    }
  if (has('cap') || has('sailor')) {
    const c = has('sailor') ? white : coat
    b.cyl(c, 0, 0.663, -0.027, 0.7, 0.59, 0.22, 14)
    b.cyl(gold, 0, 0.565, -0.027, 0.628, 0.628, 0.062, 16)
    puff(b, 0x353048, 0, 0.528, 0.471, 0.55, 0.075, 0.29)
    b.rock(gold, 0, 0.672, 0.627, 0.114, 0.118, 0.053)
  }
  if (has('beanie') || has('hood') || has('lion')) {
    const hat = has('lion') ? red : coat
    puff(b, hat, 0, 0.397, -0.066, 0.741, 0.533, 0.634)
    b.cyl(has('beanie') ? mix(hat, white, 0.18) : white, 0, 0.474, 0, 0.719, 0.74, 0.142, 20)
    if (has('beanie'))
      for (let i = -5; i <= 5; i++)
        puff(b, hat, 0.73 * Math.sin(i * 0.22), 0.48, 0.727 * Math.cos(i * 0.22), 0.028, 0.087, 0.025)
  }
  if (has('straw')) {
    b.cyl(coat, 0, 0.69, -0.04, 0.398, 0.574, 0.403, 18)
    b.cyl(accent, 0, 0.595, -0.04, 0.551, 0.565, 0.107, 18)
    b.cyl(0xe4b67a, 0, 0.549, 0, 0.86, 0.956, 0.092, 20, -0.085)
  }
  if (has('chef'))
    for (let i = -1; i <= 1; i++) puff(b, white, 0.339 * i, 0.695 - 0.11 * Math.abs(i), 0, 0.323, 0.269, 0.47)
  if (has('nurse')) {
    b.box(white, -0.066, 0.57, 0.386, 0.664, 0.337, 0.26, -0.036)
    b.box(red, -0.061, 0.61, 0.523, 0.217, 0.063, 0.05)
    b.box(red, -0.061, 0.61, 0.529, 0.069, 0.203, 0.05)
  }
  if (has('tophat')) {
    b.cyl(coat, -0.25, 0.84, -0.05, 0.39, 0.348, 0.51, 14, 0.32)
    b.cyl(0x51315f, -0.2, 0.623, 0, 0.525, 0.55, 0.064, 16, 0.32)
    b.cyl(accent, -0.193, 0.701, 0, 0.36, 0.36, 0.11, 14, 0.32)
  }
  if (has('visor')) b.box(0x74baf4, 0, 0.587, 0.54, 1.04, 0.303, 0.145, 0.11)
  if (has('halo')) b.part(ring, gold, 0, 1.014, 0, 0.49, 0.49, 0.32, 0.2, -0.12, 1.27)
  for (const s of [-1, 1]) {
    if (has('phones') || has('radio')) {
      b.cyl(accent, 0.679 * s, 0.006, 0.02, 0.262, 0.256, 0.19, 12, PI / 2)
      b.cyl(coat, 0.792 * s, 0.006, 0.02, 0.19, 0.19, 0.06, 12, PI / 2)
      puff(b, gold, 0.822 * s, 0, 0.027, 0.049, 0.1, 0.1)
    }
    if (has('glasses')) {
      b.part(ring, has('deep') ? gold : 0x43354a, 0.229 * s, -0.042, 0.575, 0.185, 0.188, 0.18, 0, 0.29 * s)
      b.bar(0x43354a, 0.41 * s, 0.002, 0.526, 0.599 * s, 0.057, 0.154, 0.04)
      b.box(0x43354a, 0, 0.012, 0.59, 0.118, 0.031, 0.026)
    }
    if (has('goggles') || has('lion')) {
      b.cyl(0x432738, s * 0.243, 0.553, 0.526, 0.225, 0.225, 0.183, 14, 0, 0.22 * s, PI / 2)
      b.cyl(gold, s * 0.259, 0.554, 0.611, 0.195, 0.195, 0.071, 14, 0, 0.22 * s, PI / 2)
      puff(
        b,
        has('lion') ? white : mix(accent, 0x357fc1, 0.48),
        s * 0.27,
        0.556,
        0.654,
        0.156,
        0.15,
        0.046,
        0,
        0.22 * s,
      )
      puff(b, has('lion') ? dark : white, s * 0.26 - 0.043, 0.607, 0.694, 0.063, 0.034, 0.02, 0.37)
    }
    if (has('beard')) {
      puff(b, hair, 0.122 * s, -0.223, 0.558, 0.167, 0.078, 0.073, 0.301 * s)
      puff(b, hair, 0.292 * s, -0.365, 0.298, 0.188, 0.169, 0.184)
    }
    if (has('ears') || has('lion')) {
      b.tube(coat, 0.485 * s, 0.476, 0.02, 0.608 * s, 0.981, 0.027, 0.25, 0.042)
      b.tube(accent, 0.479 * s, 0.519, 0.114, 0.601 * s, 0.874, 0.134, 0.168, 0.029)
    }
    if (has('antler')) {
      b.bar(0x9d6943, 0.47 * s, 0.39, 0, 0.76 * s, 0.926, 0, 0.073)
      b.bar(0x9d6943, 0.61 * s, 0.646, 0, 0.931 * s, 0.77, 0, 0.068)
    }
    if (has('aerial')) {
      b.tube(dark, 0.416 * s, 0.619, 0, 0.602 * s, 1.097, 0, 0.023)
      puff(b, accent, 0.602 * s, 1.1, 0, 0.098, 0.096, 0.092)
    }
    if (has('wing')) {
      for (let j = 0; j < 3; j++)
        puff(b, white, (0.687 + j * 0.048) * s, 0.3 - j * 0.109, 0.12, 0.103, 0.273, 0.089, -s * 0.851)
    }
  }
  if (has('beard')) puff(b, hair, 0, -0.485, 0.322, 0.304, 0.18, 0.192)
  if (has('lamp')) {
    b.cyl(dark, 0, 0.644, 0.556, 0.202, 0.202, 0.16, 12, 0, 0, PI / 2)
    puff(b, 0xfffcab, 0, 0.644, 0.645, 0.163, 0.163, 0.03)
  }
  if (has('radio')) {
    b.tube(dark, 0.71, -0.064, 0.118, 0.406, -0.317, 0.49, 0.03)
    puff(b, dark, 0.403, -0.312, 0.493, 0.103, 0.071, 0.074)
  }
  if (has('bow')) {
    for (const s of [-1, 1]) puff(b, accent, 0.638 + s * 0.123, 0.378, 0.42, 0.133, 0.105, 0.069, s * 0.393)
    puff(b, coat, 0.638, 0.378, 0.484, 0.085, 0.074, 0.069)
  }
  if (has('star') || has('crown')) {
    for (let j = 0; j < 5; j++) {
      const a = j * PI * 0.4
      b.tube(
        gold,
        -0.51,
        0.374,
        0.416,
        -0.51 + Math.sin(a) * 0.219,
        0.383 + Math.cos(a) * 0.203,
        0.466,
        0.083,
        0,
      )
    }
  }
  if (has('crown')) {
    b.cyl(gold, 0, 0.676, 0, 0.564, 0.649, 0.142, 15)
    for (let i = -2; i <= 2; i++)
      b.tube(
        gold,
        0.219 * i,
        0.743,
        0.502 - i * i * 0.032,
        0.263 * i,
        0.99 - Math.abs(i) * 0.08,
        0.519 - i * i * 0.03,
        0.111,
        0.013,
      )
    b.rock(0xed4555, 0, 0.81, 0.56, 0.077, 0.102, 0.056)
  }
  if (has('flower')) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * PI * 2
      puff(
        b,
        has('nurse') ? red : accent,
        0.497 + Math.cos(a) * 0.11,
        0.203 + Math.sin(a) * 0.11,
        0.497,
        0.08,
        0.08,
        0.07,
      )
    }
    puff(b, gold, 0.497, 0.203, 0.532, 0.083, 0.086, 0.055)
  }
}
function head(parent, look, skin) {
  const scene = group(parent, 0, 0.974, 0),
    b = new Batch(),
    eye = new Batch(),
    grin = new Batch(),
    lips = new Batch(),
    highlight = new Batch()
  const yaw = group(scene, 0, 0.498, 0.017)
  puff(b, skin, 0, -0.013, 0.039, 0.614, 0.546, 0.54)
  for (const s of [-1, 1]) {
    puff(b, skin, 0.599 * s, -0.067, 0.006, 0.097, 0.128, 0.088)
    puff(b, 0xf29191, 0.36 * s, -0.176, 0.449, 0.082, 0.036, 0.03, 0.02, 0.63 * s, -0.26)
    // The tiny white catchlights are unlit, so both eyes stay readable
    // under the warm work lamp and the cooler bunk-carriage lighting.
    const x = 0.216 * s,
      a = s * 0.36
    puff(eye, white, x, 0, 0.532, 0.132, 0.163, 0.043, 0, a)
    puff(eye, dark, x, 0, 0.554, 0.107, 0.149, 0.038, 0, a)
    puff(eye, look.iris, x, -0.021, 0.571, 0.091, 0.117, 0.034, 0, a)
    puff(eye, dark, x, -0.002, 0.59, 0.056, 0.085, 0.02, 0, a)
    puff(eye, dark, x + 0.01 * s, 0.116, 0.549, 0.142, 0.037, 0.025, 0.13 * s, a)
    puff(highlight, 0xffffff, x - 0.031, 0.055, 0.616 + 0.012 * s, 0.042, 0.044, 0.013, 0, a)
    puff(highlight, 0xffffff, x + 0.038, -0.056, 0.608 - 0.011 * s, 0.019, 0.018, 0.01, 0, a)
    b.tube(look.hair, s * 0.14, 0.143, 0.531, s * 0.302, 0.162, 0.477, 0.018, 0.011)
    lips.tube(0x9b4750, 0, 0, 0, s * 0.065, 0.034, 0, 0.014, 0.01)
    // Closed crescent eyes follow the curvature of the cheeks.
    for (let i = -3; i < 3; i++) {
      const px = (i) => x + i * 0.04,
        py = (i) => 0.028 - i * i * 0.007,
        pz = (i) => 0.59 - px(i) ** 2 * 0.67
      grin.tube(dark, px(i), py(i), pz(i), px(i + 1), py(i + 1), pz(i + 1), 0.019, 0.02)
    }
    for (let i = -1; i <= 1; i++)
      grin.tube(
        0xf08489,
        s * (0.306 + i * 0.04),
        -0.085,
        0.53 - i * 0.018,
        s * (0.285 + i * 0.04),
        -0.139,
        0.52 - i * 0.018,
        0.008,
      )
  }
  puff(lips, 0x972b4c, 0, -0.01, 0, 0.064, 0.043, 0.017)
  puff(lips, 0xff8585, 0, -0.021, 0.009, 0.049, 0.025, 0.011)
  details(b, look)
  yaw.add(b.build())
  const eyes = group(yaw, 0, -0.048, 0)
  eyes.add(eye.build(), highlight.build('light'))
  const joy = group(yaw, 0, -0.048, 0),
    mouth = group(yaw, 0, -0.215, 0.559)
  joy.add(grin.build())
  joy.visible = false
  mouth.add(lips.build())
  return { scene, eyes, joy, mouth }
}
function arm(parent, look, skin, side, tool) {
  const b = new Batch(),
    joint = group(parent, 0.292 * side, 0.835, 0.003)
  puff(b, look.coat, 0.05 * side, -0.13, 0, 0.125, 0.211, 0.144, side * 0.305)
  b.cyl(look.accent, 0.093 * side, -0.221, 0.008, 0.123, 0.114, 0.094, 10, 0.265 * side)
  puff(b, skin, 0.095 * side, -0.343, 0.012, 0.102, 0.136, 0.099)
  if (tool === 'spoon') {
    b.tube(0xd0e3fa, 0.09 * side, -0.366, 0.14, -0.146 * side, -0.449, 0.214, 0.025)
    puff(b, white, -0.174 * side, -0.475, 0.221, 0.103, 0.069, 0.059)
    puff(b, 0xe29d3b, -0.175 * side, -0.484, 0.181, 0.077, 0.055, 0.036)
  }
  if (tool === 'hammer') {
    b.tube(0xc87c3b, 0.093 * side, -0.358, -0.15, 0.093 * side, -0.4, 0.419, 0.042)
    b.box(0x485463, 0.093 * side, -0.407, 0.371, 0.156, 0.31, 0.162, 0.123)
    b.box(0x91afc0, 0.076 * side, -0.524, 0.371, 0.17, 0.08, 0.173, 0.123)
  }
  joint.add(b.build())
  return joint
}
function leg(parent, look, side, seated) {
  const b = new Batch(),
    joint = group(parent, 0.129 * side, 0.441, 0)
  b.tube(0x30374f, 0, 0, 0, 0, -0.214, 0, 0.109, 0.104)
  const shin = group(joint, 0, -0.18, 0),
    shoe = new Batch()
  shoe.cyl(0x634150, 0, -0.091, 0, 0.112, 0.119, 0.172, 9)
  shoe.cyl(look.accent, 0, -0.053, 0, 0.116, 0.116, 0.035, 9)
  puff(shoe, 0x613844, 0, -0.173, 0.053, 0.138, 0.093, 0.173)
  puff(shoe, dark, 0, -0.215, 0.059, 0.139, 0.043, 0.181)
  shin.add(shoe.build())
  joint.add(b.build())
  if (seated) {
    joint.rotation.x = -1.38
    shin.rotation.x = 1.38
  }
  return { joint, shin }
}
export function passengerModel(parent, id, action) {
  const look = looks[id],
    { coat, accent } = look
  const root = group(parent),
    body = group(root)
  const b = new Batch(),
    skin = look.flags.includes('deep') ? 0xbc7355 : 0xffdbbd
  const sit = ['eat', 'read'].includes(action)
  const { scene, eyes, joy, mouth } = head(body, look, skin)
  const arms = [],
    legs = []
  const jacket = mix(coat, dark, 0.24)
  b.cyl(coat, 0, 0.684, 0, 0.268, 0.322, 0.552, 12)
  b.cyl(jacket, 0, 0.446, 0, 0.324, 0.331, 0.074, 12)
  b.cyl(accent, 0, 0.505, 0, 0.317, 0.32, 0.052, 12)
  b.box(gold, 0, 0.501, 0.328, 0.085, 0.092, 0.032)
  b.cyl(accent, 0, 0.956, 0, 0.317, 0.3, 0.135, 14)
  b.box(accent, 0.132, 0.838, 0.29, 0.135, 0.303, 0.072, 0.247)
  b.box(jacket, 0, 0.705, 0.294, 0.033, 0.315, 0.026)
  for (let i = 0; i < 3; i++) puff(b, gold, 0, 0.623 + i * 0.093, 0.324 - 0.009 * i, 0.025, 0.024, 0.021)
  if (action === 'read') {
    for (const s of [-1, 1]) {
      b.box(0x5782b2, 0.128 * s, 0.653, 0.363, 0.27, 0.249, 0.048, 0, -s * 0.302, -0.45)
      b.box(0xffedb9, 0.123 * s, 0.681, 0.348, 0.24, 0.254, 0.026, 0, -s * 0.302, -0.45)
    }
  }
  if (action === 'serve') {
    b.box(0x753038, 0, 0.758, 0.522, 0.856, 0.081, 0.373)
    b.box(gold, 0, 0.764, 0.711, 0.825, 0.023, 0.013)
    for (let i = -1; i <= 1; i++) {
      puff(b, i === 0 ? 0xffab5c : white, i * 0.226, 0.889, 0.528, 0.116, 0.103, 0.119)
      b.box(0x253644, i * 0.226, 0.852, 0.637, 0.093, 0.106, 0.039)
    }
  }
  for (const s of [-1, 1]) {
    arms.push(
      arm(
        body,
        look,
        skin,
        s,
        s === 1 ? (action === 'eat' ? 'spoon' : action === 'fix' ? 'hammer' : '') : '',
      ),
    )
    legs.push(leg(body, look, s, sit))
  }
  body.add(b.build())
  const actor = { id, root, body, scene, action, eyes, joy, mouth, arms, legs, baseY: 0, turn: 0, hello: 0 }
  return actor
}
export function animatePerson(a, t, dt, still, azimuth) {
  const { root, body, scene, arms, legs, eyes, id, action } = a
  a.hello = Math.max(0, a.hello - dt)
  const greeting = a.hello > 0
  const work = action === 'fix',
    napping = !greeting && action === 'nap'
  const beat = still ? 0 : t + id * 1.345
  const breath = still ? 0 : Math.sin(beat * 2.7),
    look = still ? 0 : Math.sin(beat * 1.81)
  const walking = !still && action === 'walk'
  if (walking && !greeting) a.walkPhase = (a.walkPhase || 0) + dt * 1.215
  const phase = a.walkPhase || 0
  const travel = walking ? Math.cos(phase) : 0
  const step = walking && !greeting ? Math.sin(phase * 4) * Math.abs(travel) : 0
  if (walking) root.position.x = a.home + 0.53 * Math.sin(phase)
  const dip = still ? 0 : Math.max(0, Math.sin(beat * 2.6))
  const motion = still ? 0 : Math.sin(beat * 5.2)
  const hello = greeting ? Math.min(1, a.hello * 5, (1.6 - a.hello) * 6) : 0
  const pose = work
    ? 0.21 + motion * 0.073
    : action === 'read'
      ? 0.23
      : action === 'eat'
        ? 0.09 + dip * 0.085
        : napping
          ? 0.245
          : 0
  root.position.y = a.baseY + (walking ? 0.046 * Math.abs(step) : 0)
  if (action === 'nap') {
    // Recline along the bunk with the head on the outer pillow. When
    // greeted, sit up to wave before settling back under the lamp.
    const rest = 1 - hello
    root.rotation.order = 'XYZ'
    root.rotation.x = -0.44 * rest
    root.rotation.z = 1.48 * rest
    root.position.x = a.home + 0.764 * rest
    root.position.y += 1.02 * rest
  }
  body.position.y = breath * 0.017
  body.rotation.y = (a.turn + 0.99 * travel) * (1 - hello)
  scene.rotation.z = (napping ? 0.26 : look * 0.046) + 0.075 * hello
  scene.rotation.y = hello * azimuth + 0.139 * look - 0.39 * travel * (1 - hello)
  scene.rotation.x = -0.24 + breath * 0.026 + pose * (1 - hello)
  eyes.scale.y = napping ? 0.066 : still ? 1 : Math.max(0.05, Math.min(1, Math.abs((beat % 3.59) - 1.9) * 14))
  const smile = greeting && a.hello > 0.26 && a.hello < 1.38 && a.emotion !== 'surprise'
  a.joy.visible = smile || napping
  a.joy.scale.y = napping ? -0.5 : 1
  eyes.visible = !a.joy.visible
  const surprise = greeting && a.emotion === 'surprise'
  if (surprise) eyes.scale.y *= 1 + 0.19 * hello
  a.mouth.scale.set(
    surprise ? 0.62 : smile ? 1.26 : 1,
    napping ? 0.38 : surprise ? 1.62 : smile ? 1.49 : action === 'eat' ? 1 + 0.48 * dip : 1,
    1,
  )
  if (greeting && a.emotion === 'joy') {
    body.position.y += still ? 0 : 0.092 * hello * Math.abs(Math.sin(a.hello * 7.7))
    scene.rotation.z -= 0.16 * hello
  }
  for (let j = 0; j < 2; j++) {
    const s = j === 0 ? -1 : 1,
      arm = arms[j]
    arm.rotation.z = s * 0.07
    arm.rotation.x = -0.19 + 0.078 * breath + step * 0.51 * s
    if (!['eat', 'read'].includes(action)) legs[j].joint.rotation.x = -step * 0.58 * s
    else legs[j].shin.rotation.x = 1.38 + look * 0.217 * s
    if (action === 'eat' && j === 1) {
      arm.rotation.x = -1.35 - dip * 0.88
      arm.rotation.z = dip * 0.22
    }
    if (action === 'read') {
      arm.rotation.x = -1.05
      arm.rotation.z = -s * 0.18
    }
    if (work) {
      arm.rotation.x = j === 1 ? -1.26 + motion * 0.583 : -0.75
    }
    if (action === 'serve') {
      arm.rotation.x = -1.11
      arm.rotation.z = s * 0.067
    }
    if (action === 'nap') {
      arm.rotation.x = -1.15
      arm.rotation.z = -s * 0.38
    }
    if (greeting && j === 1 && a.emotion === 'joy') {
      arm.rotation.z += hello * (2.03 + (still ? 0 : 0.18 * motion))
      arm.rotation.x = -0.41
    }
    if (greeting && j === 0) {
      arm.rotation.z -= hello * (2.14 + 0.345 * (still ? 0 : Math.sin(beat * 15)))
      arm.rotation.x = arm.rotation.x * (1 - hello) - 0.27 * hello
    }
  }
}
