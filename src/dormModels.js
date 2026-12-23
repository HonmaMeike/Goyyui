import { Batch, group, PI } from './scene.js'

// Coordinates within each small model are in the same units as the coach.
// The ledge holds scale miniatures of exactly the same pieces as the rug.
export const spot = (i) => [
  ((i % 9) - 4) * 1.02,
  i < 9 ? 1.683 : 0.116,
  i < 9 ? -1.49 : 1.393,
  i < 9 ? 0.77 : 1,
]
const gold = 0xffc460,
  wood = 0xb36a40,
  oak = 0x6a3641,
  dark = 0x222337,
  white = 0xffefcf,
  red = 0xe45144,
  teal = 0x58ccc7
const sides = [-1, 1]
function decor(id, root) {
  const b = new Batch(),
    l = new Batch()
  let motion
  switch (id) {
    case 1: {
      b.cyl(0x2479ac, 0, 0.187, 0, 0.244, 0.16, 0.34, 12)
      b.cyl(gold, 0, 0.361, 0, 0.267, 0.267, 0.075, 12)
      b.cyl(oak, 0, 0.401, 0, 0.224, 0.224, 0.027, 12)
      for (let j = 0; j < 5; j++) {
        const a = j * PI * 0.5,
          x = j === 4 ? 0 : 0.233 * Math.cos(a + 0.48),
          z = j === 4 ? 0 : 0.2 * Math.sin(a + 0.48),
          y = j === 4 ? 0.94 : 0.649 + 0.076 * (j % 3)
        b.tube(0x399a70, 0, 0.395, 0, x, y, z, 0.022)
        b.ball(0x69be74, x * 1.14, y - 0.121, z, 0.151, 0.049, 0.1, a + 0.61)
        for (let k = 0; k < 5; k++)
          b.ball(
            j % 2 ? 0xe54381 : 0xfa7295,
            x + 0.079 * Math.cos(k * 1.257),
            y + 0.079 * Math.sin(k * 1.257),
            z,
            0.09,
            0.09,
            0.09,
          )
        b.ball(0xffc492, x, y, z + 0.077, 0.059, 0.059, 0.069)
      }
      break
    }
    case 2: {
      b.box(oak, 0, 0.475, -0.119, 0.852, 0.891, 0.123)
      for (const s of sides) b.box(wood, s * 0.42, 0.465, 0, 0.085, 0.916, 0.437)
      for (let i = 0; i < 3; i++) b.box(wood, 0, 0.073 + 0.421 * i, 0.051, 0.906, 0.098, 0.423)
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 6; i++) {
          const x = -0.311 + i * 0.124,
            y = 0.12 + j * 0.421,
            h = 0.218 + ((i * 5 + j * 3) % 8) * 0.013
          b.box(
            [0x4ea2a4, red, 0x5960ad, 0xe49241, 0xa56685, teal][(i + j * 2) % 6],
            x,
            y + h / 2,
            0.081,
            0.107,
            h,
            0.266,
          )
          b.box(gold, x, y + 0.066, 0.217, 0.092, 0.03, 0.01)
        }
      b.ball(gold, 0, 0.976, 0.14, 0.116, 0.1, 0.066)
      break
    }
    case 3: {
      b.cyl(oak, 0, 0.055, 0, 0.23, 0.267, 0.105, 16)
      b.cyl(gold, 0, 0.123, 0, 0.135, 0.223, 0.074, 16)
      b.cyl(wood, 0, 0.361, 0, 0.046, 0.065, 0.486)
      b.ball(gold, 0, 0.471, 0, 0.118, 0.128, 0.116)
      l.cyl(0xffba57, 0, 0.741, 0, 0.187, 0.383, 0.409, 16)
      l.cyl(0xffedb5, 0, 0.542, 0, 0.395, 0.395, 0.06, 16)
      b.cyl(gold, 0, 0.937, 0, 0.206, 0.206, 0.051, 16)
      b.ball(gold, 0, 1.016, 0, 0.06, 0.062, 0.06)
      b.tube(gold, 0.181, 0.559, 0.086, 0.181, 0.302, 0.086, 0.011)
      b.ball(gold, 0.181, 0.279, 0.086, 0.031, 0.04, 0.031)
      break
    }
    case 4: {
      for (const s of sides)
        for (const d of sides) b.bar(oak, s * 0.301, 0.025, d * 0.245, s * 0.225, 0.283, d * 0.185, 0.084)
      b.cyl(wood, 0, 0.3, 0, 0.468, 0.449, 0.13, 12)
      b.cyl(gold, 0, 0.313, 0, 0.478, 0.478, 0.027, 12)
      b.ball(teal, 0, 0.528, -0.077, 0.205, 0.157, 0.157)
      b.cyl(0x27747d, 0, 0.676, -0.077, 0.12, 0.167, 0.046, 10)
      b.ball(gold, 0, 0.719, -0.077, 0.046, 0.05, 0.046)
      b.tube(teal, -0.165, 0.497, -0.077, -0.317, 0.637, -0.077, 0.086, 0.035)
      b.tube(teal, 0.135, 0.62, -0.076, 0.276, 0.609, -0.076, 0.034)
      b.tube(teal, 0.276, 0.61, -0.076, 0.145, 0.465, -0.076, 0.037)
      for (const s of sides) {
        b.cyl(teal, s * 0.224, 0.439, 0.163, 0.099, 0.063, 0.151)
        b.cyl(gold, s * 0.224, 0.512, 0.163, 0.101, 0.101, 0.021)
        b.cyl(oak, s * 0.224, 0.526, 0.163, 0.079, 0.079, 0.012)
      }
      break
    }
    case 5: {
      const fur = 0xd88951
      b.ball(fur, 0, 0.34, 0, 0.256, 0.311, 0.219)
      b.ball(white, 0, 0.329, 0.122, 0.18, 0.246, 0.136)
      b.ball(fur, 0, 0.753, 0, 0.345, 0.318, 0.286)
      for (const s of sides) {
        b.ball(fur, 0.258 * s, 0.972, 0, 0.142, 0.149, 0.112)
        b.ball(0xfbb59b, 0.258 * s, 0.969, 0.069, 0.096, 0.095, 0.073)
        b.ball(fur, 0.268 * s, 0.341, 0, 0.11, 0.195, 0.119, s * 0.29)
        b.ball(fur, 0.18 * s, 0.15, 0.166, 0.146, 0.151, 0.155)
        b.ball(white, 0.18 * s, 0.139, 0.283, 0.103, 0.109, 0.063)
        b.ball(dark, 0.134 * s, 0.8, 0.257, 0.038, 0.046, 0.031)
        b.ball(red, 0.093 * s, 0.529, 0.24, 0.091, 0.065, 0.055, s * 0.38)
      }
      b.ball(white, 0, 0.679, 0.231, 0.146, 0.103, 0.088)
      b.ball(dark, 0, 0.708, 0.317, 0.055, 0.039, 0.028)
      b.ball(gold, 0, 0.538, 0.27, 0.055, 0.055, 0.051)
      break
    }
    case 6: {
      for (const s of sides) {
        b.bar(wood, s * 0.335, 0.023, 0.386, s * 0.335, 0.607, -0.269, 0.06)
        b.bar(wood, s * 0.335, 0.023, -0.318, s * 0.335, 0.424, 0.315, 0.065)
        b.bar(wood, s * 0.335, 0.269, 0.06, s * 0.335, 1.02, -0.46, 0.06)
        b.box(wood, s * 0.335, 0.57, -0.013, 0.071, 0.061, 0.512)
        b.ball(gold, s * 0.369, 0.328, 0.04, 0.046, 0.045, 0.045)
      }
      for (let i = -3; i <= 3; i++) {
        const c = i % 2 ? 0x4c79ca : 0xffe6bc
        b.bar(c, i * 0.087, 0.343, -0.025, i * 0.087, 0.993, -0.416, 0.09, 0.047)
        b.box(c, i * 0.087, 0.353, 0.142, 0.09, 0.046, 0.399, 0, 0, -0.17)
      }
      break
    }
    case 7: {
      b.box(dark, 0, 0.224, 0, 0.946, 0.12, 0.513)
      b.box(red, -0.241, 0.497, 0, 0.371, 0.449, 0.453)
      b.box(0x60b1cc, -0.248, 0.565, 0.231, 0.197, 0.159, 0.024)
      b.box(dark, -0.251, 0.759, 0, 0.466, 0.097, 0.593)
      b.cyl(red, 0.171, 0.437, 0, 0.184, 0.184, 0.524, 14, PI / 2)
      b.cyl(gold, 0.437, 0.437, 0, 0.173, 0.173, 0.055, 14, PI / 2)
      b.cyl(dark, 0.287, 0.73, 0, 0.102, 0.069, 0.278)
      b.cyl(gold, 0.287, 0.864, 0, 0.117, 0.117, 0.066)
      l.ball(0xffd989, 0.445, 0.452, 0, 0.062, 0.108, 0.103)
      for (const s of sides)
        for (let k = -1; k <= 1; k++) {
          b.cyl(dark, k * 0.305, 0.143, s * 0.255, 0.138, 0.138, 0.081, 10, 0, 0, PI / 2)
          b.cyl(red, k * 0.305, 0.143, s * 0.295, 0.105, 0.105, 0.044, 10, 0, 0, PI / 2)
          b.cyl(gold, k * 0.305, 0.143, s * 0.328, 0.05, 0.05, 0.045, 10, 0, 0, PI / 2)
        }
      break
    }
    case 8: {
      b.box(oak, 0, 0.139, 0.01, 0.675, 0.25, 0.532)
      for (const y of [0.05, 0.262]) b.box(wood, 0, y, 0, 0.745, 0.059, 0.598)
      b.box(gold, 0, 0.15, 0.283, 0.195, 0.104, 0.017)
      b.cyl(dark, -0.038, 0.311, 0.044, 0.219, 0.219, 0.03, 16)
      b.cyl(red, -0.038, 0.334, 0.044, 0.067, 0.067, 0.026, 10)
      b.tube(gold, 0.247, 0.25, -0.153, 0.22, 0.586, -0.155, 0.044)
      b.tube(gold, 0.22, 0.586, -0.155, -0.15, 0.793, 0.096, 0.063, 0.301, 12)
      b.tube(0xffdb72, -0.15, 0.793, 0.096, -0.194, 0.82, 0.133, 0.295, 0.326, 12)
      b.tube(0x874325, -0.194, 0.82, 0.133, -0.202, 0.825, 0.142, 0.28, 0.284, 12)
      b.tube(oak, -0.202, 0.825, 0.142, -0.21, 0.833, 0.15, 0.159, 0.162, 12)
      break
    }
    case 9: {
      b.box(0x167d9d, 0, 0.413, -0.144, 0.883, 0.68, 0.196)
      for (const s of sides)
        for (const d of sides) b.box(gold, 0.43 * s, 0.425, d * 0.213, 0.044, 0.747, 0.057)
      for (const y of [0.078, 0.779]) {
        b.box(wood, 0, y, 0, 0.935, 0.094, 0.556)
        b.box(gold, 0, y + 0.016, 0.27, 0.936, 0.034, 0.023)
      }
      l.box(0x92eef1, 0, 0.722, 0.026, 0.833, 0.035, 0.43)
      for (let i = 0; i < 6; i++)
        b.ball(i % 2 ? teal : 0x378363, 0.35 - i * 0.121, 0.159, 0.117, 0.083, 0.086, 0.06)
      const fish = group(root, 0, 0.416, 0.113),
        f = new Batch()
      f.ball(0xff863b, 0, 0, 0, 0.125, 0.095, 0.067)
      f.tube(0xffbc41, -0.09, 0, 0, -0.181, 0.021, 0, 0.036, 0.097)
      for (const s of sides) f.ball(dark, 0.069, 0.023, 0.057 * s, 0.017, 0.021, 0.015)
      fish.add(f.build())
      motion = (t) => {
        fish.position.x = 0.196 * Math.sin(t * 1.76)
        fish.position.y = 0.43 + 0.081 * Math.sin(t * 3.1)
        fish.rotation.y = 1.57 - 1.39 * Math.tanh(Math.cos(t * 1.76) * 6)
      }
      break
    }
    case 10: {
      b.cyl(wood, 0, 0.46, 0, 0.483, 0.483, 0.484, 6, 0, 0, PI / 2)
      b.cyl(gold, 0, 0.46, 0.217, 0.426, 0.426, 0.102, 6, 0, 0, PI / 2)
      b.cyl(oak, 0, 0.46, 0.255, 0.373, 0.373, 0.071, 6, 0, 0, PI / 2)
      b.box(wood, 0, 0.063, 0.039, 0.645, 0.128, 0.538)
      const cat = group(root, 0, 0.327, 0.302),
        c = new Batch(),
        ginger = 0xf49c42
      c.ball(ginger, -0.044, 0.02, 0, 0.284, 0.165, 0.141)
      c.ball(white, 0.035, -0.015, 0.057, 0.198, 0.107, 0.116)
      c.ball(ginger, 0.123, 0.123, 0.028, 0.156, 0.14, 0.153)
      for (const s of sides) {
        c.cyl(ginger, 0.117 + s * 0.097, 0.251, 0.04, 0.011, 0.078, 0.152, 5)
        c.box(oak, 0.122 + s * 0.068, 0.135, 0.17, 0.061, 0.018, 0.024, s * 0.19)
      }
      c.ball(white, 0.119, 0.092, 0.154, 0.059, 0.04, 0.036)
      c.ball(ginger, -0.105, 0, 0.115, 0.151, 0.06, 0.064, -0.22)
      cat.add(c.build())
      motion = (t) => {
        cat.scale.y = 1 + 0.057 * Math.sin(t * 2.9)
      }
      break
    }
    case 11: {
      b.cyl(wood, 0, 0.062, 0, 0.286, 0.329, 0.125, 12)
      b.cyl(gold, 0, 0.146, 0, 0.129, 0.232, 0.113, 12)
      b.cyl(gold, 0, 0.426, 0, 0.035, 0.036, 0.62)
      l.ball(0xffbc59, 0, 0.631, 0, 0.121, 0.121, 0.121)
      const orbit = group(root, 0, 0.631, 0),
        stars = new Batch()
      for (let j = 0; j < 2; j++) {
        const r = 0.291 + j * 0.147
        const xyz = (k) => [
          Math.cos((k * PI) / 12) * r,
          (j ? 1 : -1) * 0.39 * Math.cos((k * PI) / 12) * r,
          Math.sin((k * PI) / 12) * r,
        ]
        for (let k = 0; k < 24; k++) {
          const [x, y, z] = xyz(k)
          stars.tube(gold, x, y, z, ...xyz(k + 1), 0.012)
        }
        stars.ball(j ? 0xa78aeb : teal, ...xyz(j ? 13 : 1), 0.089, 0.091, 0.088)
      }
      orbit.add(stars.build())
      motion = (t) => {
        orbit.rotation.y = t * 1.27
      }
      break
    }
    case 12: {
      b.cyl(gold, 0, 0.086, 0, 0.16, 0.24, 0.132, 12)
      b.cyl(white, 0, 0.226, 0, 0.446, 0.113, 0.192, 16)
      b.cyl(0xf996ac, 0, 0.516, 0, 0.388, 0.387, 0.463, 18)
      for (const y of [0.443, 0.711]) b.cyl(white, 0, y, 0, 0.39, 0.395, 0.091, 18)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4,
          x = Math.cos(a) * 0.292,
          z = Math.sin(a) * 0.292
        b.ball(white, x, 0.777, z, 0.113, 0.102, 0.115)
        if (i % 2) b.ball(red, x, 0.891, z, 0.086, 0.096, 0.08)
      }
      b.cyl(teal, 0, 0.914, 0, 0.032, 0.032, 0.333)
      l.rock(0xffb836, 0, 1.126, 0, 0.053, 0.095, 0.052)
      break
    }
  }
  b.shade(0, 0, 0.46, 0.309, 0.007)
  root.add(b.build())
  if (l.p.length) root.add(l.build('light'))
  return motion
}

export function arrangeModels(cabin, room) {
  cabin.furniture = room.slots.map((id, i) => {
    const prior = cabin.furniture?.[i]
    if (prior?.id === id) return prior
    if (prior) {
      prior.root.removeFromParent()
      prior.root.traverse((m) => m.geometry?.dispose())
    }
    if (!id) return null
    const root = group(cabin.root, ...spot(i))
    root.rotation.y = (4 - (i % 9)) * 0.057
    return { root, id, animate: decor(id, root) }
  })
}
