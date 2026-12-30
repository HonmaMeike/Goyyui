// Temporary scenery never enters the player's formation or the save file.
import { Batch, T, group, place, glow, clamp } from './scene.js'
import { fitStock, detachStock } from './foundry.js'
import { stations, signalTime } from './railNetwork.js'

const iron = 0x263645,
  wood = 0x94523a,
  rim = 0xffce73,
  cream = 0xeed3a0
const sides = [-1, 1]

function rescue(parent) {
  const root = group(parent),
    b = new Batch(),
    lit = new Batch()
  fitStock(root, 'car-medic', 4.28)
  // Distinguish the temporary rescue train with twin end lamps.
  for (const side of sides) {
    b.cyl(iron, -2.17, 1.54, side * 0.81, 0.167, 0.174, 0.17, 10, Math.PI / 2)
    lit.cyl(0xff4128, -2.266, 1.54, side * 0.81, 0.115, 0.123, 0.06, 10, Math.PI / 2)
    glow(root, 0xff352a, -2.33, 1.54, side * 0.81, 1.13, 0.71)
  }
  root.add(b.build(), lit.build('light'))
  return root
}
function nameBoard(root) {
  // Typeset the live station name on a physical sign. Only the single
  // texture changes at a stop and the material is reused for every visit.
  const label = document.createElement('canvas')
  label.width = 512
  label.height = 132
  const ctx = label.getContext('2d')
  const map = new T.CanvasTexture(label)
  map.colorSpace = T.SRGBColorSpace
  const plate = place(
    root,
    new T.Mesh(new T.PlaneGeometry(3.96, 1.06), new T.MeshBasicMaterial({ map })),
    0,
    2.87,
    0.15,
  )
  plate.rotation.x = -0.19
  let last
  return {
    print(id) {
      if (last === id) return
      const station = stations[id]
      last = id
      ctx.fillStyle = '#153338'
      ctx.fillRect(0, 0, 512, 132)
      ctx.strokeStyle = station.ink
      ctx.lineWidth = 7
      ctx.strokeRect(4, 4, 504, 124)
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = "900 83px system-ui, sans-serif, 'Rail Han'"
      ctx.fillStyle = '#ffedcd'
      ctx.fillText(station.name, 256, 69)
      for (const x of [44, 468]) {
        ctx.fillStyle = station.ink
        ctx.beginPath()
        ctx.arc(x, 64, 10, 0, Math.PI * 2)
        ctx.fill()
      }
      map.needsUpdate = true
    },
    dispose() {
      map.dispose()
    },
  }
}
function platform(parent) {
  const root = group(parent),
    b = new Batch(),
    lit = new Batch()
  for (let i = -6; i <= 6; i++) {
    const x = i * 1.7
    b.box(i % 2 ? 0x516374 : 0x5c6e7c, x, 0.32, 0, 1.684, 0.68, 3.46)
    b.box(0xe9a343, x, 0.674, 1.36, 1.625, 0.05, 0.17)
    b.box(0x1d303b, x, 0.216, 1.731, 1.474, 0.237, 0.064)
    lit.box(0xffcf6e, x, 0.45, 1.781, 0.51, 0.084, 0.04)
    b.box(iron, x, 1.042, -1.47, 0.112, 0.88, 0.095)
  }
  b.box(cream, 0, 1.452, -1.47, 22, 0.079, 0.108)
  b.box(iron, 0, 1.157, -1.47, 22, 0.05, 0.067)
  for (const z of sides) {
    b.cyl(iron, z * 6.86, 2.58, -0.35, 0.079, 0.14, 3.96, 8)
    b.cyl(iron, z * 6.86, 4.66, -0.35, 0.18, 0.441, 0.31, 8)
    lit.cyl(0xffdb7d, z * 6.86, 4.278, -0.35, 0.298, 0.17, 0.48, 8)
    glow(root, 0xffbe55, z * 6.86, 4.26, -0.35, 3.9, 0.86)
    b.box(iron, z * 1.77, 1.851, 0, 0.159, 2.44, 0.15)
    for (let i = 0; i < 4; i++) {
      const x = z * (3.28 + (i % 3) * 0.86),
        y = i === 3 ? 1.95 : 1.101
      b.box(wood, x, y, -0.487, 0.81, 0.82, 0.896)
      for (const k of sides) b.box(cream, x + k * 0.281, y, -0.487, 0.077, 0.839, 0.92)
    }
    for (let i = 0; i < 4; i++) {
      const x = z * (8.1 + i * 0.7)
      b.box(wood, x, 1.082, 0.04, 0.647, 0.15, 0.61)
      b.box(iron, x, 0.832, 0.04, 0.079, 0.39, 0.441)
      b.box(wood, x, 1.418, -0.191, 0.647, 0.414, 0.15, -0.03)
    }
    lit.box(0x9bffbe, z * 1.77, 1.79, 0, 0.184, 0.146, 0.2)
  }
  b.box(iron, 0, 2.845, -0.076, 4.22, 1.26, 0.224, 0, 0, -0.19)
  b.box(wood, 0, 3.55, -0.12, 4.65, 0.21, 0.576)
  lit.box(rim, 0, 3.42, 0.09, 4.31, 0.062, 0.157)
  root.add(b.build(), lit.build('light'))
  return { root, board: nameBoard(root) }
}
export class WayStation {
  constructor(parent) {
    this.parent = parent
  }
  // Braking integral for a train arriving at a platform. The remainder
  // of the normal reward interval is used for boarding.
  approach(b, dt, velocity, still) {
    const show = b.result?.arrival
    const to = show?.row.to
    let speed = velocity
    if (show) {
      this.stop ??= platform(this.parent)
      const elapsed = (show.terminus ? 4.8 : 3.5) - b.breakTime
      const t = clamp(1 - elapsed / 1.94, 0, 1)
      speed = velocity * t * t
      this.stop.root.visible = true
      this.stop.root.position.set(-5.4 + (still ? 0 : (velocity * 1.94 * t * t * t) / 3), 0, -5.22)
      this.stop.board.print(to)
    } else if (this.stop) this.stop.root.visible = false
    const picked = b.leg?.event === 0 && b.leg.pick === 1 && b.answered
    const ease = picked ? (still ? 1 : clamp((b.time - signalTime) * 0.66, 0, 1)) : 0
    this.coupled = ease * ease * (3 - 2 * ease)
    if (picked) {
      this.coach ??= rescue(this.parent)
      this.coach.visible = true
      const tail = -((b.s.cars.length - 1) / 2) * 4.65 - 0.16
      this.coach.position.set(tail - 4.52 - 9 * (1 - this.coupled), 0, 0)
    } else if (this.coach) this.coach.visible = false
    return speed * dt
  }
  dispose() {
    this.stop?.board.dispose()
    if (this.coach) detachStock(this.coach)
  }
}
