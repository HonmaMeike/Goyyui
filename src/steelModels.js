// Additional side modules leave the four roof sockets unobstructed. All
// metal and emissive details are baked into the existing pair of batches.
import { PI } from './scene.js'
const black = 0x172432,
  steel = 0x475975,
  white = 0xe6e3cb,
  bronze = 0xf3a548
const sides = [-1, 1]
function airframe(b, l, x, y, z, k, paint) {
  b.box(black, x, y, z, 1.08 * k, 0.18 * k, 0.35 * k)
  b.box(paint, x - 0.12 * k, y + 0.07 * k, z, 0.57 * k, 0.19 * k, 1.43 * k)
  l.ball(0x88ffff, x + 0.44 * k, y + 0.085 * k, z, 0.16 * k, 0.1 * k, 0.13 * k)
  for (const s of sides) {
    b.cyl(black, x - 0.08 * k, y + 0.11 * k, z + s * 0.66 * k, 0.31 * k, 0.35 * k, 0.11 * k, 10)
    l.cyl(paint, x - 0.08 * k, y + 0.176 * k, z + s * 0.66 * k, 0.24 * k, 0.24 * k, 0.035 * k, 10)
    b.box(steel, x - 0.08 * k, y + 0.22 * k, z + s * 0.66 * k, 0.57 * k, 0.04 * k, 0.075 * k, 0, s * 0.4)
  }
}
function cross(b, x, y, z, k) {
  b.box(0xc1ffdf, x, y, z, 0.58 * k, 0.16 * k, 0.08)
  b.box(0xc1ffdf, x, y, z, 0.16 * k, 0.58 * k, 0.08)
}
export function equipmentBay(b, l, id, c, s) {
  const z = s * 1.24
  if (id === 'silo') {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.76
      b.box(steel, x, 1.61, z, 0.7, 0.95, 0.58)
      b.cyl(black, x, 2.1, z, 0.35, 0.34, 0.23)
      b.cyl(white, x, 2.34, z, 0.22, 0.23, 0.46)
      b.cyl(c, x, 2.72, z, 0.02, 0.22, 0.31)
      l.box(c, x, 1.77, z + s * 0.32, 0.41, 0.13, 0.06)
    }
  } else if (id === 'carrier') {
    b.box(steel, 0, 1.8, z, 4.14, 0.28, 1.52)
    b.box(black, 0, 1.95, z, 4, 0.08, 1.44)
    for (let i = -3; i <= 3; i++) l.box(c, i * 0.57, 2, z + s * 0.66, 0.32, 0.045, 0.086)
    for (const x of [-1.22, 0, 1.22]) airframe(b, l, x, 2.09, z + s * 0.14, 0.69, c)
    b.box(c, -1.84, 2.24, z + s * 0.53, 0.22, 0.76, 0.14, -0.28)
  } else if (id === 'aegis') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.31
      b.cyl(steel, x, 1.76, z, 0.68, 0.68, 0.26, 6, 0, 0, PI / 2)
      l.cyl(c, x, 1.76, z + s * 0.16, 0.56, 0.56, 0.08, 6, 0, 0, PI / 2)
      b.cyl(black, x, 1.76, z + s * 0.24, 0.44, 0.44, 0.15, 6, 0, 0, PI / 2)
      l.cyl(0xbaffff, x, 1.76, z + s * 0.33, 0.23, 0.23, 0.063, 6, 0, 0, PI / 2)
    }
    for (const x of [-1.33, 1.33]) {
      b.box(steel, x, 2.35, z, 0.29, 1.13, 0.37, -0.3, 0, s * 0.18)
      l.box(c, x + 0.09, 2.81, z - s * 0.07, 0.3, 0.28, 0.4, -0.3, 0, s * 0.18)
    }
  } else if (id === 'medic') {
    b.box(white, 0, 1.69, z, 3.8, 0.89, 0.24)
    b.box(0x0f7457, 0, 1.63, z + s * 0.15, 0.91, 0.89, 0.07)
    cross(l, 0, 1.65, z + s * 0.2, 1.1)
    for (const x of [-1.32, 1.32]) {
      b.box(steel, x, 1.68, z + s * 0.16, 0.94, 0.81, 0.21)
      for (let j = 0; j < 3; j++) b.box(c, x, 1.42 + j * 0.23, z + s * 0.29, 0.75, 0.18, 0.12)
    }
    b.tube(bronze, -1.71, 1.97, z, -1.27, 3.08, z, 0.125, 0.129)
    b.tube(steel, -1.27, 3.08, z, -0.49, 2.55, z, 0.15, 0.08)
    l.ball(0x90ffd6, -0.46, 2.48, z, 0.12, 0.13, 0.12)
  } else if (id === 'reactor') {
    for (const x of [-1, 1]) {
      b.cyl(black, x, 1.89, z, 0.81, 0.81, 0.37, 12, 0, 0, PI / 2)
      l.cyl(c, x, 1.89, z + s * 0.22, 0.68, 0.68, 0.13, 12, 0, 0, PI / 2)
      b.cyl(steel, x, 1.89, z + s * 0.29, 0.58, 0.58, 0.07, 12, 0, 0, PI / 2)
      for (let j = 0; j < 6; j++) {
        const a = (j * PI) / 3
        b.box(
          black,
          x + 0.41 * Math.cos(a),
          1.89 + 0.41 * Math.sin(a),
          z + s * 0.35,
          0.41,
          0.18,
          0.14,
          a + 0.55,
        )
      }
      l.ball(0xe4ffff, x, 1.89, z + s * 0.4, 0.285, 0.285, 0.16)
    }
    for (const x of [-1.82, -0.15, 0.15, 1.82]) {
      b.cyl(steel, x, 2.38, z, 0.14, 0.19, 1.3)
      l.cyl(c, x, 3.06, z, 0.17, 0.17, 0.15)
    }
  } else if (id === 'biolab') {
    for (let i = -2; i <= 2; i++) {
      const x = i * 0.73,
        h = i % 2 ? 0.93 : 1.26
      b.cyl(0x357964, x, 1.83, z, 0.34, 0.34, h, 10)
      l.cyl(i % 2 ? 0xa9f95e : c, x, 1.85, z, 0.346, 0.346, h * 0.66)
      for (const j of sides) b.cyl(black, x, 1.83 + j * h * 0.47, z, 0.36, 0.36, 0.17)
      b.cyl(steel, x, 1.83 + 0.5 * h, z, 0.21, 0.23, 0.39)
      b.box(0x38764c, x, 1.8, z + s * 0.34, 0.078, h, 0.07, 0.37)
    }
  } else if (id === 'radar') {
    for (const x of [-1.39, 1.39]) {
      b.box(steel, x, 2.3, z, 0.144, 1.88, 0.16)
      l.box(c, x, 3.2, z, 0.17, 0.27, 0.19)
    }
    b.cyl(steel, 0, 1.69, z, 1.03, 0.82, 0.38, 12, 0, 0, s * PI * 0.3)
    b.cyl(white, 0, 1.82, z + s * 0.21, 0.92, 0.78, 0.26, 12, 0, 0, s * PI * 0.3)
    b.tube(black, 0, 1.89, z + s * 0.16, 0, 2.44, z + s * 0.89, 0.13, 0.045)
    l.ball(c, 0, 2.46, z + s * 0.93, 0.12, 0.12, 0.12)
  } else if (id === 'hauler') {
    for (let i = -1; i <= 1; i++) {
      const x = i * 1.26
      b.box(i ? 0x795b43 : 0xd19a4d, x, 1.87, z, 1.15, 1.46, 0.72)
      for (const j of sides) {
        b.box(black, x + j * 0.44, 1.87, z + s * 0.39, 0.105, 1.51, 0.1)
        b.box(c, x, 1.87 + j * 0.64, z + s * 0.44, 1.17, 0.085, 0.081)
        b.box(steel, x + j * 0.21, 1.85, z + s * 0.43, 0.08, 1.17, 0.077)
      }
      l.box(c, x, 1.88, z + s * 0.5, 0.37, 0.22, 0.11)
      b.box(black, x, 2.62, z, 1.14, 0.08, 0.8)
    }
  }
}

export function advancedWeapon(b, l, id, c) {
  switch (id) {
    case 'void': {
      for (let i = 0; i < 6; i++) {
        const a = (PI * i) / 3,
          y = 0.62 * Math.cos(a),
          z = 0.62 * Math.sin(a)
        b.tube(steel, 0.23, 0.52 * y, 0.52 * z, 1.15, y, z, 0.16, 0.12)
        l.tube(c, 0.57, 0.72 * y, 0.72 * z, 1.22, y, z, 0.082, 0.08)
        b.ball(white, 1.19, y, z, 0.116, 0.113, 0.113)
      }
      l.ball(c, 1.04, 0, 0, 0.49, 0.5, 0.5)
      b.ball(0x201133, 1.17, 0, 0, 0.44, 0.46, 0.46)
      return [1.53, 0]
    }
    case 'orbit': {
      b.cyl(bronze, 0, 0.52, 0, 0.27, 0.38, 0.42)
      b.cyl(white, 0.18, 0.91, 0, 0.96, 0.4, 0.38, 12, -0.49)
      l.cyl(c, 0.3, 1.07, 0, 0.83, 0.68, 0.24, 12, -0.49)
      b.cyl(black, 0.36, 1.19, 0, 0.72, 0.69, 0.08, 12, -0.49)
      b.tube(white, 0.28, 1.05, 0, 0.76, 1.87, 0, 0.09, 0.04)
      l.ball(0xffdf7a, 0.76, 1.87, 0, 0.14, 0.14, 0.14)
      for (const j of sides) {
        b.box(bronze, 0, 0.33, j * 0.81, 0.82, 0.09, 0.65)
        for (let i = -1; i <= 1; i++) b.box(0x28365f, i * 0.24, 0.42, j * 0.81, 0.21, 0.08, 0.55)
      }
      return [0.76, 1.87]
    }
    case 'swarm':
      b.box(inkBlue, 0.26, 0.4, 0, 1.58, 0.24, 1.64)
      for (const side of sides) {
        l.box(c, 0.21, 0.54, side * 0.73, 1.51, 0.07, 0.074)
        airframe(b, l, 0.58, 0.71, side * 0.4, 0.46, c)
      }
      airframe(b, l, -0.25, 1.05, 0, 0.81, c)
      return [1.05, 0.82]
    case 'barrage':
      for (const j of sides) {
        b.box(black, 0.23, 0.2, j * 0.49, 1.68, 1.06, 0.87)
        b.box(c, 0.18, 0.73, j * 0.49, 1.64, 0.15, 0.89)
        for (let h = -1; h <= 1; h++)
          for (const p of sides) {
            const y = 0.21 + h * 0.31,
              z = j * 0.49 + p * 0.19
            b.cyl(steel, 1.13, y, z, 0.158, 0.158, 0.27, 8, PI / 2)
            l.tube(c, 1.25, y, z, 1.42, y, z, 0.127, 0.013)
          }
      }
      return [1.44, 0.17]
    case 'plasma':
      b.tube(steel, 0.15, 0, 0, 0.91, 0, 0, 0.52, 0.33)
      l.ball(c, 1.15, 0, 0, 0.75, 0.36, 0.36)
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2,
          y = Math.cos(a) * 0.5,
          z = Math.sin(a) * 0.5
        b.box(white, 1.22, y, z, 1.5, 0.18, 0.37, 0, 0, a)
        l.box(c, 1.7, y, z, 0.74, 0.195, 0.1, 0, 0, a)
      }
      return [2.09, 0]
    case 'saw':
      for (const j of sides) b.box(steel, 0.81, j * 0.19, 0, 1.22, 0.19, 0.49)
      b.cyl(white, 1.29, 0, 0, 0.78, 0.78, 0.1, 16)
      for (let i = 0; i < 14; i++) {
        const a = (i * PI) / 7
        b.box(c, 1.29 + Math.sin(a) * 0.77, 0, 0.77 * Math.cos(a), 0.25, 0.13, 0.28, 0, a + 0.55)
      }
      b.cyl(black, 1.29, 0, 0, 0.39, 0.39, 0.55, 10)
      l.cyl(c, 1.29, 0.29, 0, 0.23, 0.23, 0.073, 10)
      return [2.08, 0]
    case 'acid':
      for (const j of sides) {
        b.cyl(0x427e63, -0.26, 0.28, j * 0.6, 0.29, 0.29, 1.1)
        l.cyl(c, -0.26, 0.32, j * 0.6, 0.3, 0.3, 0.7)
        b.cyl(steel, -0.26, 0.91, j * 0.6, 0.17, 0.21, 0.22)
        b.tube(0x4c9750, 0.33, 0, 0.21 * j, 1.39, 0.09, 0.26 * j, 0.23, 0.18)
        b.cyl(black, 1.41, 0.09, 0.26 * j, 0.235, 0.245, 0.31, 8, PI / 2)
        l.cyl(c, 1.58, 0.09, 0.26 * j, 0.2, 0.2, 0.05, 8, PI / 2)
      }
      return [1.62, 0.09]
    case 'gauss':
      b.box(steel, 0.69, 0, 0, 1.52, 1, 1.04)
      for (const j of sides) {
        b.box(white, 1.68, 0, 0.39 * j, 2.97, 0.36, 0.26)
        l.box(c, 1.82, 0, 0.24 * j, 2.79, 0.16, 0.11)
        for (let i = 0; i < 4; i++) b.box(inkBlue, 0.39 + i * 0.31, 0.11, j * 0.58, 0.15, 0.84, 0.13, 0.29)
        b.box(black, 2.81, 0, 0.41 * j, 0.52, 0.53, 0.34)
      }
      l.tube(c, 1.19, 0, 0, 3.17, 0, 0, 0.19, 0.07)
      return [3.24, 0]
  }
}
const inkBlue = 0x233d5b

export function fittedTrim(b, l, rig, id) {
  if (!rig) return
  const { route, parts } = rig
  const light = [white, 0xffb534, 0x68dafa, 0xff5746][route]
  for (const j of sides) {
    if (route) {
      b.box(black, -0.17, 0.01, j * 0.703, 0.95, 0.52, 0.17, -0.14)
      l.box(light, -0.14, 0.14, j * 0.8, 0.72, 0.12, 0.05, -0.14)
    }
    if (parts & 1) b.cyl(bronze, -0.63, -0.08, j * 0.65, 0.22, 0.22, 0.53, 8, 0, 0, PI / 2)
    if (parts & 2) b.box(white, 0.62, -0.13, j * 0.34, 0.53, 0.09, 0.21)
    if (parts & 4) l.box(0x9efeac, -0.11, 0.61, j * 0.34, 0.45, 0.11, 0.14)
    if (parts & 8) l.cyl(0xc391ff, -0.73, 0.19, j * 0.36, 0.13, 0.13, 0.72)
  }
  if (id === 'burst' && route === 1) {
    for (let i = 0; i < 6; i++) {
      const y = Math.sin((i * PI) / 3) * 0.51,
        z = Math.cos((i * PI) / 3) * 0.51
      b.tube(black, 1.06, y, z, 2.29, y, z, 0.105, 0.113)
      l.tube(light, 2.26, y, z, 2.33, y, z, 0.082, 0.085)
    }
  } else if (id === 'burst' && route === 2) {
    b.tube(steel, 1.6, 0, 0, 2.62, 0, 0, 0.36, 0.21)
    l.tube(light, 2.54, 0, 0, 2.64, 0, 0, 0.25, 0.25)
  } else if (id === 'burst' && route === 3) {
    for (const j of sides) b.box(light, 1.03, 0, j * 0.57, 1.03, 0.46, 0.33)
  }
}
