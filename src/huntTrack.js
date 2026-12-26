import { Batch, group, random, glow } from './scene.js'

// Fixed locations on the six contracts. The spans scroll under stationary
// trains so even a long fight never accumulates world-coordinate drift.
const themes = [
  [0x91717b, 0xffd294, 0xa8c7ee, 0x4f4255, 0xa25c36, 0xffc054],
  [0x7d777a, 0xffd490, 0xb4dcff, 0x404552, 0x695948, 0xff9434],
  [0x5e9195, 0xfadec2, 0xa9dce6, 0x293f4c, 0x527075, 0x6aefd4],
  [0x527694, 0xedfcff, 0x9de7ff, 0x5a79a1, 0x7daac4, 0x99ecff],
  [0x63445c, 0xffaf86, 0xd4c0ff, 0x473b5e, 0x734553, 0xff5d52],
  [0x284463, 0xffc897, 0xa3d5ff, 0x344472, 0x2e4669, 0x58cfef],
]
const pitch = 22.4,
  steel = 0x465269,
  ink = 0x172231
const sides = [-1, 1]
function deck(index) {
  const b = new Batch(),
    l = new Batch(),
    lamp = themes[index][5]
  for (const z of [-8.6, 0]) {
    b.box(ink, 0, -0.8, z, pitch, 1.08, 4.76)
    b.box(0x454954, 0, -0.25, z, pitch, 0.24, 4.35)
    for (let i = 0; i < 16; i++) {
      const x = -pitch / 2 + 0.7 + i * 1.4
      b.box(0x54494b, x, -0.095, z, 0.38, 0.16, 3.54)
      for (const s of sides) b.box(steel, x, -0.035, z + s * 1.005, 0.42, 0.12, 0.43)
    }
    for (const s of sides) {
      b.box(0x92a6ac, 0, 0.043, z + s * 1.005, pitch, 0.14, 0.15)
      b.box(0x687382, 0, 0.065, z + s * 2.08, pitch, 0.34, 0.36)
      b.box(ink, 0, 0.27, z + s * 2.06, pitch, 0.16, 0.17)
      b.box(steel, 0, -0.49, z + s * 2.37, pitch, 0.49, 0.18)
      for (let i = 0; i < 4; i++) {
        const x = -pitch / 2 + 2.8 + i * 5.6
        b.box(ink, x, 0.3, z + s * 2.064, 1.17, 0.23, 0.27)
        l.box(lamp, x, 0.42, z + s * 2.06, 0.87, 0.07, 0.17)
      }
    }
  }
  for (const s of sides) {
    const z = -4.3 + s * 7.28
    b.box(ink, 0, -0.75, z, pitch, 1.1, 0.51)
    for (let i = -1; i <= 1; i++) {
      const x = (i * pitch) / 3
      b.box(steel, x, -0.26, -4.3, 0.67, 0.67, 15.46)
      b.box(0x323d52, x, -0.48, z, 0.63, 1.34, 0.57)
      l.box(lamp, x, 0.21, z, 0.39, 0.066, 0.36)
    }
    b.box(steel, 0, 0.08, z, pitch, 0.14, 0.13)
    b.bar(steel, -pitch / 2, -0.89, z, 0, -5.7, z, 0.48)
    b.bar(steel, 0, -5.7, z, pitch / 2, -0.89, z, 0.48)
    b.box(ink, 0, -7, z, 1.42, 14, 1.29)
  }
  b.box(ink, 0, -0.82, -4.3, pitch, 0.56, 0.22)
  for (const i of [-1, 1]) {
    b.bar(steel, (i * pitch) / 2, -0.76, -1.7, 0, -0.76, -7, 0.42)
    b.bar(steel, (i * pitch) / 2, -0.78, -7, 0, -0.78, -1.7, 0.42)
  }
  return [b.build(), l.build('light')]
}
function scenery(index, n) {
  const rand = random(91486 + index * 211 + n),
    b = new Batch(),
    l = new Batch()
  const skyline = []
  const color = themes[index][4],
    warmth = themes[index][5]
  const city = index === 1 || index === 2 || index === 5,
    snow = index === 3
  for (const s of sides) {
    const z = -4.3 + s * 11.7
    if (!city) {
      for (let i = 0; i < 10; i++) {
        const x = rand(-10, 10),
          y = rand(-13, -6)
        b.rock(color, x, y, z + rand(-2, 3) * s, rand(1, 6), rand(2, 7), rand(2, 4), rand(-1, 1))
        if (snow) b.rock(0xbde5ff, x, y + 1, z + s * 1.8, rand(1, 4), rand(2, 6), 3)
        if (index === 4) l.box(0xff5634, x, -9.6, z, 0.43, 0.13, rand(2, 8), 0, rand(-0.44, 0.44))
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 5.6,
          y = rand(-9, -2.3)
        b.box(0x2b4051, x, y - 6, z, 4.76, 12, 4.73)
        b.box(steel, x, y + 0.31, z, 4.98, 0.66, 4.86)
        b.box(ink, x + 0.74, y + 0.68, z, 1.63, 0.65, 1.45)
        for (let j = 0; j < 3; j++)
          l.box(warmth, x - 1.71 + rand(0, 2), y - j * 1.26 - 0.84, z - s * 2.4, 1.68, 0.54, 0.11)
      }
    }
    if (index === 4 || n === 1) {
      // Cutaway tunnel: the far wall and service arches remain visible,
      // never a roof polygon between the camera and a selectable carriage.
      b.box(0x252535, 0, -2.9, z + s * 1.4, pitch, 7.5, 2.1)
      for (let j = -1; j < 2; j++) {
        const x = 7.4 * j
        b.box(steel, x, -1.8, z, 1.12, 6.6, 0.68)
        b.box(ink, x, 1.56, z, 1.16, 0.83, 0.76)
        l.box(warmth, x, 1.62, z - s * 0.42, 0.65, 0.47, 0.13)
      }
      if (index === 4) l.box(warmth, 0, 0.44, z - s * 0.37, pitch, 0.118, 0.074)
    }
    // Tall background silhouettes are culled on the camera side. The
    // low roofs, bridge and deck remain visible through a 360° turn.
    {
      const b = new Batch(),
        l = new Batch()
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 7.5,
          zFar = z + s * (15 + rand(1, 7))
        if (city) {
          const h = rand(7, 28)
          b.box(color, x, 0.5 * h - 12, zFar, 5.9, h, 7.1)
          b.box(steel, x, h - 11.7, zFar, 6.1, 0.87, 7.3)
          b.box(ink, x + 1, h - 10.4, zFar, 2.4, 2.56, 3)
          for (let j = 0; j < 7; j++) {
            const y = h - 13 - j * 2.23
            if (y < -11) break
            const lit = rand(0, 1) > 0.38
            ;(lit ? l : b).box(lit ? warmth : ink, x, y, zFar - 3.59 * s, 4.75, 0.39, 0.13)
            b.box(color, x + 0.55, y, zFar - 3.65 * s, 0.52, 0.86, 0.27)
          }
          if (i === 1) {
            b.bar(steel, x + 1, h - 11, zFar, x + 1, h - 5.8, zFar, 0.13)
            l.ball(0xff5f57, x + 1, h - 5.8, zFar, 0.16, 0.16, 0.16)
          }
        } else {
          const height = rand(8, 19)
          b.rock(color, x, -4, zFar, rand(6, 10), height, rand(7, 10), rand(-0.33, 0.33))
          b.rock(
            snow ? 0xc0e4fa : index === 4 ? 0x9d5151 : 0xdd8b54,
            x,
            -4 + height * 0.68,
            zFar,
            4,
            0.36 * height,
            4,
          )
          if (snow) {
            const h = rand(2, 4)
            b.cyl(0x31526a, x, -0.2, z + s * 5, 0.03, 1.68, 2 * h, 7)
            b.cyl(0xb7e6fb, x, h * 0.45, z + s * 5, 0.02, 1.4, 1.42 * h, 7)
          }
        }
      }
      for (const obj of city ? [b.build(), l.build('light')] : [b.build()]) {
        obj.userData.horizon = s
        skyline.push(obj)
      }
    }
  }
  b.box(index === 4 ? 0x70342e : color, 0, -12.5, -4.3, pitch, 1.2, 165)
  return [b.build(), l.build('light'), ...skyline]
}
export class HuntTrack {
  constructor(parent, index, view) {
    this.index = index
    this.root = group(parent)
    const [fog, light, sky, ground] = themes[index]
    view.scene.background.set(fog)
    view.scene.fog.color.set(fog)
    view.key.position.set(-16, 25, 11)
    view.key.color.set(light)
    view.key.intensity = index === 3 ? 1.95 : 2.31
    view.ambient.color.set(sky)
    view.ambient.groundColor.set(ground)
    view.ambient.intensity = 2.15
    this.travel = 0
    const base = deck(index)
    const objects = [0, 1, 2].map((n) => scenery(index, n))
    this.skyline = []
    this.spans = []
    for (let i = 0; i < 9; i++) {
      const g = group(this.root)
      for (const m of [...base, ...objects[i % 3]]) {
        const copy = m.clone()
        copy.castShadow = false
        if (copy.userData.horizon) this.skyline.push(copy)
        g.add(copy)
      }
      this.spans.push(g)
    }
    for (const [x, z] of [
      [-8, -43],
      [32, 47],
    ])
      glow(this.root, light, x, 7, z, 28, 0.56)
    this.update(0)
  }
  reveal(camera) {
    const dz = camera.position.z + 4.3
    for (const mesh of this.skyline) mesh.visible = dz * mesh.userData.horizon < 19
  }
  update(dt) {
    const length = pitch * this.spans.length
    this.travel = (this.travel + dt * (this.index === 0 ? 21 : 17)) % length
    this.spans.forEach(
      (g, i) => (g.position.x = (((i - 4) * pitch - this.travel + 1.5 * length) % length) - length / 2),
    )
  }
}
// A bounded shared weather field for each location. No gameplay timers here.
export function atmosphere(view, index, dt) {
  if (!(dt > 0) || view.eco) return
  const wet = index === 5,
    snow = index === 3,
    sparks = index === 4
  const count = wet ? 155 : snow ? 72 : 22
  for (let i = 0; i < Math.floor(dt * count + Math.random()); i++) {
    const x = (Math.random() - 0.5) * 68,
      z = -4.3 + (Math.random() - 0.5) * 35
    const color = snow ? 0xe3fbff : wet ? 0x91ceff : sparks ? 0xffba57 : 0xffe6be
    view.particle(
      x,
      wet ? 11 : Math.random() * 9,
      z,
      -13,
      wet ? -19 : snow ? -2 : sparks ? 2 : -0.3,
      1,
      color,
      snow ? 0.057 : 0.043,
      1.5,
    )
  }
}
// Terrain uses the global train material. Enemy paint belongs to each hull.
export function releaseTrack(root) {
  const used = new Set()
  root.traverse((m) => {
    if (m.stockRig) m.stockRig.mat.dispose()
    if (m.isSprite) m.material.dispose()
    else if (m.geometry && !m.geometry.userData.rollingStock && !used.has(m.geometry)) {
      used.add(m.geometry)
      m.geometry.dispose()
    }
  })
  root.removeFromParent()
}
