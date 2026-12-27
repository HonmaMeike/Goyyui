import { armament } from './fleetModels.js'
import { finishes } from './dormPlan.js'
import { MeshBasicMaterial, PlaneGeometry, Mesh, CanvasTexture, SRGBColorSpace, RepeatWrapping } from 'three'
import { Batch, group, glow, PI, place, random } from './scene.js'
import { souvenir } from './fleetCharms.js'
import { looks } from './fleetLooks.js'

const wood = 0xb46a3e,
  oak = 0x613732,
  dark = 0x282639,
  brass = 0xe6a953,
  milk = 0xffedd6,
  apricot = 0xe59663,
  red = 0xcd5543
export const interiorLights = [
  {
    wall: 0xe69651,
    shell: 0xa43d2d,
    trim: 0xf5d9af,
    drape: 0xb63a33,
    planks: [0xd69764, 0xd18c52, 0xc17e51],
    sky: 0xfff1de,
    ground: 0xffd4bd,
    light: 0xffedd2,
    mist: 0x222134,
    sun: 2.26,
    ambient: 1.9,
  },
  {
    wall: 0x6570a9,
    shell: 0x36457c,
    trim: 0xc2a3e6,
    drape: 0x4c468a,
    planks: [0xb28981, 0xa8807e, 0x927277],
    sky: 0xb5deff,
    ground: 0xf9cbf8,
    light: 0xffe6d5,
    mist: 0x151d3b,
    sun: 2.03,
    ambient: 1.85,
  },
  {
    wall: 0xf5e1c4,
    shell: 0xa3492f,
    trim: 0xe79e45,
    drape: 0x86503a,
    planks: [0xbc8357, 0xb67c54, 0xad6d45],
    sky: 0xfff4e9,
    ground: 0xffdabb,
    light: 0xfff4e3,
    mist: 0x352b39,
    sun: 2.24,
    ambient: 1.81,
  },
]
const points = [-3.33, 0, 3.33]
function skyline(room) {
  // Hand-drawn repeating panorama, generated once per room. Only its UV
  // offset moves. A single strip is visible through three real window frames.
  const canvas = document.createElement('canvas'),
    w = 2048,
    h = 256
  canvas.width = w
  canvas.height = h
  const p = canvas.getContext('2d'),
    rnd = random(1601 + room),
    night = room === 1
  const sky = p.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, ['#6cb5e9', '#191954', '#4696cd'][room])
  sky.addColorStop(0.55, ['#ffd899', '#876dda', '#a0e9f9'][room])
  sky.addColorStop(1, ['#ea6b4c', '#ee9c94', '#fcf8c7'][room])
  p.fillStyle = sky
  p.fillRect(0, 0, w, h)
  function circle(x, y, rx, ry, c) {
    p.fillStyle = c
    p.beginPath()
    p.ellipse(x, y, rx, ry, 0, 0, PI * 2)
    p.fill()
  }
  if (night) for (let i = 0; i < 210; i++) circle(rnd() * w, rnd() * 129, rnd() * 2, 1.3, '#fcecec')
  for (let i = 0; i < 36; i++) {
    const x = 64 + rnd() * (w - 128),
      y = 20 + rnd() * 99
    for (let j = 0; j < 3; j++)
      circle(x + j * 18, y - j * 4, 24 + rnd() * 20, 4 + rnd() * 9, night ? '#ffd9fc28' : '#fffcdd69')
  }
  circle(358, 92, 42, 42, night ? '#fff5dc' : '#fffbd3')
  for (let j = 0; j < 3; j++) {
    const palettes = [
      ['#b58891', '#9f6b6d', '#594d59'],
      ['#535791', '#383765', '#272843'],
      ['#6399ab', '#548480', '#2c5366'],
    ]
    p.fillStyle = palettes[room][j]
    p.beginPath()
    p.moveTo(0, h)
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * 2 * PI
      p.lineTo(
        i * 16,
        144 + j * 32 + Math.sin(a * 7 + j) * 31 + Math.cos(a * 21) * 13 + (i % 128 ? rnd() * 19 : 0),
      )
    }
    p.lineTo(w, h)
    p.fill()
    for (let i = 0; i < 120; i++) {
      const x = rnd() * (w - 16),
        y = 131 + j * 39 + rnd() * 69
      if (room === 2 || night) {
        p.fillStyle = palettes[room][j]
        p.fillRect(x, y, 16, 130)
        if (night)
          for (let k = 1; k < 7; k++)
            if (rnd() > 0.52) {
              p.fillStyle = '#ffdc8a'
              p.fillRect(x + 4, y + k * 7, 4, 4)
            }
      } else circle(x, y + 21, 13, 22, palettes[room][j])
    }
  }
  for (const k of [225, 248]) {
    p.fillStyle = night ? '#161838' : '#393549'
    p.fillRect(0, k, w, 7)
    for (let i = 0; i < 20; i++) p.fillRect((i * w) / 20, k - 11, 6, 40)
  }
  const map = new CanvasTexture(canvas)
  map.wrapS = RepeatWrapping
  map.repeat.x = 0.72
  map.colorSpace = SRGBColorSpace
  return map
}
function plant(b, x, y, z, k = 1) {
  b.cyl(0xdb6047, x, y + 0.188 * k, z, 0.234 * k, 0.142 * k, 0.367 * k)
  b.cyl(milk, x, y + 0.33 * k, z, 0.245 * k, 0.241 * k, 0.067 * k)
  for (let i = -1; i <= 1; i++)
    b.ball(
      i === 0 ? 0x94c15a : 0x429267,
      x + 0.153 * k * i,
      y + (0.62 - 0.092 * Math.abs(i)) * k,
      z,
      0.114 * k,
      0.318 * k,
      0.112 * k,
      -i * 0.7,
    )
}
function box(b, x, y, z, width, paint = 0x8c543c) {
  b.box(paint, x, y + 0.229, z, width, 0.458, 0.64)
  for (const s of [-1, 1]) {
    b.box(dark, x + width * 0.36 * s, y + 0.232, z, 0.056, 0.489, 0.659)
    b.box(brass, x + width * 0.36 * s, y + 0.283, z + 0.333, 0.061, 0.092, 0.032)
  }
  b.box(0xffdb9e, x, y + 0.239, z + 0.326, 0.218, 0.153, 0.019)
}
function pendant(root, b, l, x, z, paint) {
  b.tube(dark, x, 4.23, z, x, 3.762, z, 0.034)
  b.cyl(brass, x, 3.681, z, 0.104, 0.14, 0.181, 10)
  b.cyl(paint, x, 3.547, z, 0.162, 0.369, 0.27, 12)
  b.cyl(brass, x, 3.426, z, 0.375, 0.385, 0.059, 12)
  l.ball(0xffefb5, x, 3.39, z, 0.276, 0.153, 0.283)
  glow(root, 0xffbb60, x, 3.332, z + 0.13, 2.4, 0.78)
}
function shell(room, parent, b, l, theme, profile) {
  const planks = theme.planks
  b.box(dark, 0, -0.268, 0, 10.96, 0.395, 4.74)
  for (let j = 0; j < 11; j++) {
    const z = (j - 5) * 0.416
    b.box(planks[j % 3], 0, -0.04, z, 10.787, 0.08, 0.407)
    for (let i = -1; i <= 1; i++) {
      const x = i * 3.23 + (j % 3) * 1.018
      b.box(oak, x, -0.011, z, 0.022, 0.029, 0.407)
      b.cyl(oak, x + 0.089, 0.003, z, 0.018, 0.018, 0.01, 6)
    }
  }
  for (const s of [-1, 1]) {
    b.box(theme.shell, 0, -0.225, s * 2.319, 10.847, 0.515, 0.178)
    b.box(brass, 0, -0.213, s * 2.425, 10.836, 0.094, 0.035)
    b.box(oak, 0, 0.043, s * 2.313, 10.912, 0.105, 0.268)
    b.box(theme.wall, 5.301 * s, 0.711, -0.854, 0.21, 1.418, 2.77)
    b.box(oak, 5.301 * s, 1.439, -0.854, 0.271, 0.112, 2.82)
    b.box(theme.shell, 5.301 * s, 0.253, 1.392, 0.214, 0.5, 1.863)
    b.box(brass, 5.301 * s, 0.526, 1.392, 0.21, 0.057, 1.869)
    for (let i = 0; i < 3; i++) {
      b.cyl(dark, (3.51 + i * 0.821) * s, -0.628, 0.013, 0.539, 0.539, 4.03, 14, 0, 0, PI / 2)
      b.cyl(0x546276, (3.51 + i * 0.821) * s, -0.628, 2.04, 0.42, 0.42, 0.105, 14, 0, 0, PI / 2)
      b.cyl(dark, (3.51 + i * 0.821) * s, -0.628, 2.113, 0.282, 0.28, 0.1, 12, 0, 0, PI / 2)
      b.cyl(brass, (3.51 + i * 0.821) * s, -0.628, 2.174, 0.133, 0.137, 0.072, 8, 0, 0, PI / 2)
    }
    b.box(0x4e3c3b, s * 4.29, -0.643, 2.249, 1.768, 0.101, 0.085)
  }
  b.box(oak, 0, 0.76, -2.262, 10.79, 1.537, 0.201)
  b.box(theme.wall, 0, 3.88, -2.272, 10.79, 0.856, 0.185)
  b.box(theme.trim, 0, 1.51, -2.145, 10.761, 0.198, 0.204)
  b.box(brass, 0, 1.615, -2.101, 10.76, 0.04, 0.22)
  b.box(theme.shell, 0, 4.287, -2.08, 11.031, 0.252, 0.875)
  b.box(brass, 0, 4.221, -1.621, 10.997, 0.035, 0.054)
  for (let i = -1.5; i <= 1.5; i++) {
    const x = i * 3.33
    b.box(theme.wall, x, 2.45, -2.178, 0.79, 3.493, 0.235)
    b.box(oak, x, 2.416, -1.992, 0.241, 3.992, 0.19)
    b.box(brass, x, 2.416, -1.879, 0.075, 3.997, 0.073)
    b.box(theme.shell, x, 0.747, -1.965, 0.767, 1.46, 0.394)
  }
  const map = skyline(room)
  const pane = new Mesh(new PlaneGeometry(10.27, 1.983), new MeshBasicMaterial({ map }))
  place(parent, pane, 0, 2.54, -2.309)
  for (const x of points) {
    b.box(oak, x, 3.485, -2.067, 2.769, 0.149, 0.213)
    b.box(dark, x, 3.067, -2.16, 2.631, 0.058, 0.086)
    b.box(dark, x - 0.605, 2.49, -2.158, 0.048, 1.907, 0.093)
    b.box(brass, x, 3.599, -1.935, 2.882, 0.03, 0.14)
    b.box(wood, x, 1.494, -1.907, 2.906, 0.153, 0.529)
    for (const j of [-1, 1]) {
      const q = x + 1.222 * j
      b.box(oak, q, 2.531, -2.121, 0.099, 1.989, 0.184)
      if (room !== 2) {
        b.box(theme.drape, q, 2.497, -1.916, 0.266, 1.842, 0.184)
        for (let i = 0; i < 3; i++)
          b.tube(theme.drape, q + j * 0.067, 2.26, -1.916, q - 0.144 * i * j, 3.497, -1.924, 0.094, 0.12)
        b.box(brass, q, 2.26, -1.806, 0.331, 0.089, 0.118)
      }
    }
    for (let j = -2; j <= 2; j++) {
      b.box(wood, x + j * 0.47, 0.748, -2.139, 0.451, 1.168, 0.097)
      b.box(oak, x + j * 0.47, 0.682, -2.082, 0.34, 0.823, 0.029)
    }
  }
  for (const s of [-1, 1]) {
    b.box(theme.shell, 5.297 * s, 2.851, -1.936, 0.344, 3.145, 0.842)
    b.box(brass, 5.297 * s, 3.89, -1.5, 0.384, 0.062, 0.141)
    pendant(parent, b, l, 1.706 * s, -1.201, theme.trim)
  }
  // Postcards appear in order of receipt, newest first on the cord.
  b.tube(dark, -4.924, 4.096, -1.709, -1.95, 3.761, -1.709, 0.021)
  for (const [j, id] of profile.mail.slice(0, 7).entries()) {
    const x = -4.674 + j * 0.42,
      y = 3.951 - j * 0.048
    b.box(milk, x, y, -1.668, 0.34, 0.269, 0.048, ((j % 3) - 1) * 0.172)
    b.box(looks[id].coat, x + 0.015, y, -1.637, 0.235, 0.141, 0.029, ((j % 3) - 1) * 0.172)
    b.box(brass, x, y + 0.137, -1.606, 0.055, 0.121, 0.07)
  }
  let charm
  if (profile.charm !== null) {
    b.tube(dark, 0, 4.257, -1.591, 0, 3.674, -1.591, 0.033)
    charm = souvenir(parent, profile.charm, 0, 3.39, -1.59, 0.396)
  } else {
    b.cyl(oak, 0, 3.782, -1.741, 0.345, 0.345, 0.161, 20, 0, 0, PI / 2)
    l.cyl(milk, 0, 3.782, -1.63, 0.285, 0.285, 0.09, 18, 0, 0, PI / 2)
    b.bar(dark, 0, 3.78, -1.562, 0.115, 3.893, -1.562, 0.048)
    b.bar(dark, 0, 3.78, -1.562, -0.084, 3.599, -1.562, 0.029)
  }
  for (let i = 0; i < 7; i++) {
    const x = 2.1 + i * 0.429,
      y = 3.9 + 0.105 * Math.cos(i)
    b.bar(oak, x, y + 0.136, -1.668, x, y, -1.668, 0.03)
    l.ball([0xffdf92, 0xffb5cc, 0xa4fcff][i % 3], x, y - 0.068, -1.647, 0.093, 0.122, 0.098)
  }
  return { map, material: pane.material, charm }
}
function seat(b, x, z, color, w = 1.54) {
  b.box(oak, x, 0.32, z, w, 0.644, 0.834)
  b.box(color, x, 0.687, z, w + 0.023, 0.178, 0.918)
  b.box(color, x, 1.04, z - 0.409, w, 0.85, 0.138)
  b.box(brass, x, 0.601, z + 0.437, w, 0.07, 0.041)
  b.shade(x, z, w * 0.82, 0.898)
}
function cup(b, x, y, z, c = milk) {
  b.cyl(c, x, y + 0.128, z, 0.135, 0.11, 0.25, 11)
  b.cyl(0x964621, x, y + 0.255, z, 0.117, 0.117, 0.014, 11)
  b.box(c, x + 0.135, y + 0.14, z, 0.122, 0.121, 0.043)
}
function bowl(b, x, y, z, fruit = false) {
  b.cyl(milk, x, y + 0.127, z, 0.364, 0.194, 0.247, 12)
  b.cyl(0xf4af4a, x, y + 0.245, z, 0.337, 0.33, 0.041, 12)
  for (let i = 0; i < 5; i++) {
    const t = i * PI * 0.4,
      r = fruit ? 0.129 : 0.053
    b.ball(i % 2 ? 0xa4c94a : red, x + Math.sin(t) * 0.172, y + 0.269, z + Math.cos(t) * 0.172, r, r, r)
  }
}
function hamper(b, x, y, z) {
  b.box(oak, x, y + 0.126, z, 0.827, 0.254, 0.49)
  b.box(red, x, y + 0.271, z, 0.859, 0.094, 0.515)
  b.box(milk, x, y + 0.295, z, 0.178, 0.102, 0.54)
  b.box(milk, x, y + 0.316, z, 0.883, 0.063, 0.071)
  b.ball(gold, x, y + 0.363, z, 0.081, 0.055, 0.091)
}
const gold = 0xffcb51
function table(b, x, z, w, d, y) {
  for (const s of [-1, 1])
    for (const j of [-1, 1])
      b.box(oak, x + s * w * 0.427, y * 0.465, z + j * d * 0.337, 0.103, y * 0.951, 0.114)
  b.box(wood, x, y - 0.077, z, w, 0.174, d)
  b.box(0xf1ba77, x, y - 0.031, z, w + 0.051, 0.083, d + 0.045)
  b.shade(x, z, w * 0.72, d * 0.91, 0.06, 0.33)
}
function diner(parent, b, l, s) {
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? 0 : -3.19
    seat(b, x, -0.49, apricot, 2.117)
    table(b, x, 0.611, 2.063, 1.023, 1.08)
    b.box(i === 0 ? 0xca4e39 : 0xf1bc74, x, 1.101, 0.611, 0.756, 0.025, 1.127)
    b.box(i === 0 ? 0xaf392a : 0xbc6d3a, x, 0.929, 1.166, 0.756, 0.373, 0.036)
    b.box(milk, x, 0.802, 1.19, 0.751, 0.036, 0.027)
    bowl(b, x, 1.116, 0.514)
    cup(b, x - 0.662, 1.097, 0.761)
    b.cyl(0xe4dec4, x + 0.633, 1.109, 0.521, 0.248, 0.251, 0.04, 12)
    b.ball(0xe19535, x + 0.633, 1.211, 0.5, 0.195, 0.109, 0.137)
    for (const j of [-1, 0, 1])
      b.box(0xffdf9a, x + 0.647 + j * 0.065, 1.303, 0.5, 0.029, 0.012, 0.123, -0.107, 0.306)
  }
  for (const [x, z] of [
    [-4.4, -1.827],
    [0.811, -1.812],
    [4.32, -1.852],
  ])
    plant(b, x, 1.56, z, 0.69)
  const boxes = s.cars.filter((c) => c.work !== null).length
  for (let j = 0; j < Math.min(3, boxes); j++) hamper(b, -3.45 + j * 1.07, 1.58, -1.83)
  b.box(0x603134, 3.407, 0.509, 0.615, 2.94, 1.019, 0.892)
  b.shade(3.399, 0.624, 2.2, 1.22)
  for (let i = 0; i < 5; i++)
    b.box(i % 2 ? 0x9f4d36 : 0xad5941, 2.247 + i * 0.568, 0.49, 1.09, 0.539, 0.89, 0.053)
  b.box(brass, 3.382, 0.263, 1.13, 2.946, 0.069, 0.056)
  b.box(milk, 3.407, 1.065, 0.615, 3.152, 0.174, 1.133)
  // Give the cook a step behind the counter and leave the centre clear.
  b.box(wood, 3.29, 0.214, -0.465, 1.333, 0.428, 0.895)
  b.cyl(dark, 2.447, 1.157, 0.585, 0.498, 0.525, 0.096, 14)
  l.cyl(0xff753d, 2.447, 1.236, 0.585, 0.416, 0.412, 0.101, 14)
  b.cyl(0xc94335, 2.447, 1.391, 0.585, 0.44, 0.397, 0.335, 18)
  b.cyl(brass, 2.447, 1.558, 0.585, 0.46, 0.452, 0.044, 16)
  l.cyl(0xffd974, 2.447, 1.589, 0.585, 0.414, 0.404, 0.048, 16)
  b.box(dark, 2.447, 1.424, 0.585, 1.124, 0.081, 0.158)
  bowl(b, 4.341, 1.17, 0.825, true)
  b.box(0x483035, 4.7, 1.065, -1.124, 0.596, 2.131, 1.078)
  for (let j = 0; j < 3; j++) {
    const h = 0.582 + j * 0.6
    b.box(wood, 4.536, h, -0.51, 1.065, 0.092, 0.424)
    for (let i = 0; i < 3; i++)
      b.cyl([apricot, milk, red][(i + j) % 3], 4.217 + i * 0.309, h + 0.243, -0.458, 0.113, 0.121, 0.379, 8)
  }
  b.box(0xac3932, 0, 0.03, 1.616, 8.85, 0.039, 0.614)
  for (const k of [-1, 1]) b.box(brass, 0, 0.056, 1.616 + k * 0.237, 8.73, 0.019, 0.04)
  return [
    [0, 0.341, -0.414, 'eat', 0],
    [-3.179, 0.341, -0.414, 'eat', 0.116],
    [3.29, 0.416, -0.352, 'serve', -0.1],
  ]
}
function bookStack(b, x, y, z, n) {
  for (let i = 0; i < n; i++) {
    b.box(
      [0xcc5846, apricot, 0x537bbe, gold][i % 4],
      x,
      y + i * 0.115 + 0.047,
      z,
      0.543,
      0.108,
      0.361,
      0,
      i * 0.21,
    )
    b.box(milk, x, y + i * 0.115 + 0.047, z, 0.518, 0.059, 0.373, 0, i * 0.21)
  }
}
function bed(b, x, s, palette) {
  const z = -0.27
  b.box(0x6a444a, x, 0.356, z, 2.93, 0.711, 1.567)
  b.box(milk, x, 0.766, z, 2.826, 0.225, 1.459)
  b.box(palette[2], x, 0.918, z + 0.049, 2.73, 0.117, 1.427)
  for (const end of [-1, 1]) {
    b.box(0x674552, x + end * 1.416, 0.741, z, 0.108, 1.483, 1.636)
    b.cyl(brass, x + end * 1.418, 1.503, z + 0.767, 0.101, 0.101, 0.128, 8)
  }
  b.ball(0xffede5, x + s * 0.84, 1.13, z - 0.156, 0.473, 0.226, 0.534)
  b.box(palette[3], x - s * 0.787, 1.101, z + 0.025, 0.85, 0.254, 1.53)
  for (let j = -1; j < 2; j++)
    b.box(palette[5], x - s * 0.801 + j * 0.082, 1.239, z + 0.044, 0.04, 0.027, 1.425)
  for (const j of [-1, 1]) {
    b.box(wood, x + j * 0.622, 0.414, 0.529, 1.207, 0.333, 0.077)
    b.ball(brass, x + j * 0.622, 0.394, 0.578, 0.068, 0.061, 0.061)
  }
  b.shade(x, z, 2.043, 1.29)
}
function berths(parent, b, l, s) {
  const palette = finishes[s.home.room.finish]
  bed(b, -3.252, -1, palette)
  bed(b, 3.252, 1, palette)
  b.box(palette[6], 0, 0.033, 1.27, 8.988, 0.05, 1.31)
  b.box(palette[5], 0, 0.064, 1.27, 8.754, 0.021, 1.143)
  b.box(palette[4], 0, 0.082, 1.27, 8.625, 0.02, 1.042)
  for (let j = -7; j <= 7; j++) {
    b.box(j % 2 ? palette[5] : palette[2], j * 0.546, 0.101, 1.277, 0.212, 0.014, 0.212, 0, PI / 4)
  }
  seat(b, 0, -0.583, palette[3], 1.764)
  for (const s of [-1, 1]) {
    const x = 1.32 * s
    b.box(oak, x, 0.458, -0.726, 0.608, 0.904, 0.793)
    b.box(wood, x, 0.912, -0.713, 0.732, 0.13, 0.893)
    b.cyl(brass, x, 1.194, -0.507, 0.04, 0.083, 0.46)
    l.cyl(0xffcf88, x, 1.58, -0.507, 0.179, 0.3, 0.377, 14)
    b.cyl(brass, x, 1.411, -0.507, 0.31, 0.32, 0.052, 14)
    glow(parent, 0xffbd66, x, 1.5, -0.478, 2, 0.61)
    bookStack(b, x, 0.977, -0.86, 2)
  }
  // One continuous rail keeps every small object anchored between windows.
  b.box(oak, 0, 1.606, -1.62, 9.3, 0.108, 0.83)
  b.box(brass, 0, 1.651, -1.214, 9.3, 0.059, 0.06)
  b.box(wood, 0, 1.671, -1.612, 9.25, 0.022, 0.795)
  // A pair of tiny night lights, one behind each pillow.
  for (const x of [-4.18, 4.18]) {
    l.rock(0xffe6ba, x, 1.504, -1.541, 0.123, 0.149, 0.124)
    glow(parent, 0xffd87f, x, 1.603, -1.053, 1.539, 0.42)
  }
  return [
    [0, 0.335, -0.512, 'read', 0.11],
    [-3.252, 0.528, -0.274, 'nap', 0.092],
    [3.252, 0.528, -0.274, 'read', -0.2],
  ]
}
function cog(b, x, y, z, s, c) {
  b.cyl(c, x, y, z, s * 0.775, s * 0.774, s * 0.293, 12, 0, 0, PI / 2)
  for (let i = 0; i < 5; i++) b.box(c, x, y, z, s * 0.221, s * 2, s * 0.262, (i * PI) / 5)
  b.cyl(dark, x, y, z + 0.16 * s, s * 0.393, s * 0.393, 0.064, 8, 0, 0, PI / 2)
  b.cyl(brass, x, y, z + 0.22 * s, s * 0.211, s * 0.211, 0.067, 8, 0, 0, PI / 2)
}
function workshop(parent, b, l) {
  b.box(0x503938, 0, 0.027, 1.533, 8.243, 0.062, 0.987)
  for (let i = -9; i <= 9; i++) b.box(0xd68d35, i * 0.442, 0.065, 1.817, 0.206, 0.029, 0.308, 0, 0.357)
  for (const x of [-3.1, 0]) {
    table(b, x, 0.611, 2.351, 1.108, 0.905)
    b.box(dark, x, 0.763, 0.623, 2.194, 0.206, 1.147)
    b.box(0xc78555, x, 0.936, 0.604, 1.932, 0.054, 0.78)
    for (const s of [-1, 1]) {
      b.box(0x646976, x + s * 0.865, 0.354, 0.572, 0.119, 0.639, 0.488)
      l.box(0x79f5dc, x + s * 0.953, 0.777, 1.205, 0.108, 0.073, 0.021)
    }
    for (let i = 0; i < 3; i++) b.cyl(0xa2c8ce, x - 0.266 - i * 0.175, 1.014, 0.843, 0.063, 0.071, 0.104, 6)
    b.box(0x9999a8, x - 0.427, 0.987, 0.509, 0.615, 0.042, 0.076, 0, 0.317)
    b.box(red, x - 0.699, 0.99, 0.596, 0.245, 0.066, 0.094, 0, 0.317)
  }
  for (const x of [-4.396, 4.369]) {
    b.box(dark, x, 1.257, -1.354, 0.92, 2.523, 0.911)
    for (let i = 0; i < 6; i++) {
      const y = 0.43 + i * 0.332
      b.box(i === 2 ? 0xd1763e : 0x747c84, x, y, -0.87, 0.829, 0.275, 0.093)
      b.box(brass, x, y, -0.792, 0.349, 0.052, 0.082)
    }
    cog(b, x, 2.975, -1.366, 0.378, 0xd19341)
    box(b, x, 0.02, 1.014, 0.791)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 2; j++)
      b.tube(
        j ? apricot : brass,
        1.692 * s + j * 0.201,
        0.061,
        -1.785,
        1.692 * s + j * 0.201,
        3.8,
        -1.785,
        0.073,
      )
    b.box(dark, 1.671 * s, 2.585, -1.684, 0.395, 0.634, 0.16)
    for (let j = 0; j < 3; j++) l.box(0x75fff4, 1.676 * s, 2.743 - 0.151 * j, -1.596, 0.216, 0.062, 0.038)
    cog(b, 1.684 * s, 1.888, -1.429, 0.374, 0x8c969b)
  }
  for (let i = 0; i < 3; i++) {
    const x = 2.131 + i * 0.675
    b.cyl(0x574142, x, 0.74, -1.39, 0.293, 0.293, 1.365, 12)
    l.cyl(i === 1 ? 0x64fff2 : 0xff9a5c, x, 0.717, -1.39, 0.306, 0.306, 0.865, 12)
    for (const j of [0, 1]) b.cyl(0x71879f, x, 1.151 + j * 0.119, -1.388, 0.317, 0.32, 0.073, 12)
  }
  return [
    [0, 0, -0.309, 'fix', -0.068],
    [-3.074, 0, -0.307, 'fix', 0.122],
    [2.99, 0, 0.348, 'walk', -0.127],
  ]
}
export function decorate(room, parent, profile) {
  const b = new Batch(),
    l = new Batch(),
    palette = finishes[profile.home.room.finish],
    theme =
      room === 1 && profile.home.room.finish
        ? { ...interiorLights[1], wall: palette[3], shell: palette[4], drape: palette[6], trim: palette[5] }
        : interiorLights[room]
  const props = shell(room, parent, b, l, theme, profile)
  const places = [diner, berths, workshop][room](parent, b, l, profile)
  parent.add(b.build(), l.build('light'))
  const fan = group(parent, 3.485, 3.876, -1.56)
  if (room === 2) {
    const c = new Batch()
    for (let j = 0; j < 4; j++) c.box(0xf0ac54, 0, 0, 0, 0.096, 0.748, 0.064, (j * PI) / 4)
    c.cyl(dark, 0, 0, 0.05, 0.106, 0.106, 0.162, 12, 0, 0, PI / 2)
    fan.add(c.build())
  }
  const benches = []
  if (room === 2) {
    // Use this train's real gun, star appearance and installed components.
    const mounted = profile.cars
      .flatMap((c) => c.mounts.map((m, i) => ({ ...m, key: c.id + '-' + i })))
      .filter((m) => m.gun)
    for (const [i, x] of [0.282, -2.814].entries()) {
      const mount = mounted[i]
      if (mount)
        benches.push(
          armament(
            parent,
            mount.gun,
            x,
            0.969,
            0.492,
            0.372,
            mount.op,
            -0.41,
            profile.lab[mount.gun],
            profile.hunt.rigs[mount.key],
          ),
        )
    }
  }
  return { ...props, places, fan, benches }
}
