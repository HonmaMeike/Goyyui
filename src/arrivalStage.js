// One brief shot on the game's renderer. The rail bridge and train are real
// meshes. Only the far valley beyond the viaduct is a painted background.
import { T, Batch, group, glow, clamp } from './scene.js'
import { detachStock, releaseStock, updateStock } from './foundry.js'
import { fleetModel } from './arena/convoy.js'
import { carX } from './fleetBattle.js'

const artwork = new Map()
function print(key) {
  if (!artwork.has(key)) {
    const img = new Image()
    const url = getComputedStyle(document.documentElement).getPropertyValue(key).trim()
    img.src = url.replace(/^url\(["']?|["']?\)$/g, '')
    artwork.set(key, img)
  }
  return artwork.get(key)
}
export function warmArrival() {
  print('--ar-sky')
  print('--ar-stock')
}
const blend = (a, b, t) => a + (b - a) * t
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1)
const ease = (v) => v * v * (3 - 2 * v)

function viaduct(scene) {
  const metal = new Batch(),
    rim = new Batch()
  const brass = 0xedb367,
    iron = 0x4a3b37,
    pearl = 0xf7e9d4
  metal.box(0x68433a, -27, -0.57, 0, 91, 0.76, 6.26)
  for (let n = 0; n < 96; n++)
    metal.box(n % 2 ? 0x986047 : 0xb5754c, 16 - n * 0.92, -0.185, 0, 0.37, 0.2, 3.52)
  for (const sign of [-1, 1]) {
    const edge = sign * 2.96
    metal.box(iron, -27, -0.04, sign * 1.1, 91, 0.18, 0.19)
    rim.box(0xffebad, -27, 0.055, sign * 1.1, 91, 0.024, 0.11)
    metal.box(0xd95c32, -27, -0.33, edge, 91, 0.76, 0.36)
    metal.box(brass, -27, 0, edge, 91, 0.15, 0.39)
    metal.box(brass, -27, 0.71, edge, 91, 0.088, 0.11)
    rim.box(0xffe780, -27, 0.79, edge, 91, 0.04, 0.083)
    for (let i = 0; i < 38; i++) {
      const x = 16 - i * 2.34
      metal.box(pearl, x, 0.32, edge, 0.129, 0.77, 0.15)
      metal.bar(brass, x - 2.34, 0, edge, x, 0.7, edge, 0.059)
      if (i % 3) continue
      metal.box(iron, x, 0.45, edge, 0.33, 1.42, 0.34)
      metal.box(brass, x, 0.99, edge, 0.42, 0.21, 0.45)
      rim.box(0xffe87f, x, 1.28, edge, 0.21, 0.38, 0.192)
      metal.cyl(brass, x, 1.54, edge, 0.07, 0.31, 0.2, 6)
      if (i >= 6 && i < 20) glow(scene, 0xffad33, x, 1.27, edge, 1.45, 0.73)
    }
    for (let x = -68; x < 13; x += 12) {
      metal.box(0xa86c46, x, -4.27, edge * 0.78, 0.92, 7.2, 1.46)
      metal.bar(brass, x, -4.8, edge * 0.78, x + 5.5, -0.8, edge * 0.78, 0.42)
      metal.bar(brass, x, -4.8, edge * 0.78, x - 5.5, -0.8, edge * 0.78, 0.42)
    }
  }
  // The clock hall is directly behind the far portal.
  for (let i = 0; i < 4; i++) {
    const x = -50 + i * 10
    for (const dir of [-1, 1]) {
      const z = 3.93 * dir
      metal.box(pearl, x, 1.7, z, 0.33, 6.6, 0.4)
      metal.box(brass, x, 3.86, z, 0.61, 0.28, 0.67)
      metal.box(brass, x + 0.18, 1.86, z, 0.039, 3.92, 0.081)
      for (let j = 0; j < 10; j++) {
        const a = (j * Math.PI) / 20 - 0.009,
          b = ((j + 1) * Math.PI) / 20 + 0.009
        const y0 = 3.88 + 3.28 * Math.sin(a),
          z0 = z * Math.cos(a)
        const y1 = 3.88 + 3.28 * Math.sin(b),
          z1 = z * Math.cos(b)
        metal.bar(pearl, x, y0, z0, x, y1, z1, 0.34)
        rim.bar(0xffe798, x + 0.18, y0, z0, x + 0.18, y1, z1, 0.045, 0.081)
      }
    }
    metal.box(brass, x, 7.16, 0, 0.46, 0.63, 0.48, 0, 0, Math.PI / 4)
    rim.box(0xffefb0, x + 0.24, 7.16, 0, 0.04, 0.31, 0.27, 0, 0, Math.PI / 4)
  }
  scene.add(metal.build(), rim.build('light'))
}
const ranks = [0x44efff, 0xf99cff, 0xffcb42]
const dummy = new T.Object3D()
export class ArrivalStage {
  constructor(f, port, rank, ten) {
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(40, 1, 0.07, 128)
    this.port = port
    this.view = f.view
    this.rank = rank
    this.ten = ten
    this.low = f.view.eco || f.view.software
    this.particles = f.s.tempest.fx.sparks
    this.canvas = this.view.renderer.domElement
    this.origin = this.canvas.parentNode
    this.neighbour = this.canvas.nextSibling
    this.owned = []
  }
  texture(id) {
    const texture = new T.Texture(print(id))
    texture.colorSpace = T.SRGBColorSpace
    this.owned.push(texture)
    return texture
  }
  mount(s, withTrain) {
    const { scene, camera } = this
    scene.add(camera)
    scene.background = new T.Color(0xffd391)
    scene.fog = new T.FogExp2(0xffcb89, 0.018)
    this.sky = this.texture('--ar-sky')
    this.foil = this.texture('--ar-stock')
    const sun = new T.DirectionalLight(0xffe9c1, 2.58)
    sun.position.set(4, 8, 6)
    const edge = new T.DirectionalLight(0xffc453, 2.44)
    edge.position.set(-5, 3, -3)
    scene.add(sun, edge, new T.HemisphereLight(0xfff4e2, 0xe58b62, 1.69))
    if (withTrain) {
      viaduct(scene)
      this.train = group(scene, 0, 0.04, 0)
      for (const [i, c] of s.cars.slice(0, 3).entries()) {
        const body = fleetModel(this.train, s, c, carX(3, i) - carX(3, 0))
        if (!i) this.arm = body.main
      }
      this.lamp = glow(this.train, 0xffd35f, 3.78, 1.92, 0, 4.5, 0.5)
      this.spark = glow(this.train, ranks[this.rank], 3.79, 1.82, 0, 3.9, 0.73)
      this.trail = glow(scene, 0xffc033, -48, 3.66, 0, 25, 0.89)
    }
    const cardMat = new T.MeshBasicMaterial({ color: 0xd9552b, fog: false })
    this.owned.push(cardMat)
    this.cards = new T.InstancedMesh(new T.BoxGeometry(0.67, 1, 0.016), cardMat, this.ten ? 10 : 1)
    this.cards.frustumCulled = false
    camera.add(this.cards)
    if (this.particles) {
      const starMat = new T.MeshBasicMaterial({ color: ranks[this.rank], fog: false })
      this.owned.push(starMat)
      this.air = new T.InstancedMesh(new T.OctahedronGeometry(1, 0), starMat, this.low ? 48 : 92)
      this.air.frustumCulled = false
      camera.add(this.air)
      for (let i = 0; i < this.air.count; i++) {
        this.air.setColorAt(i, new T.Color(i % 4 ? 0xffeba0 : 0xffffff))
      }
    }
    this.port.append(this.canvas)
  }
  draw(t) {
    const { scene, camera, view, sky, foil, train, air, cards } = this
    const aspect = view.w / Math.max(1, view.h)
    const portrait = clamp((1.5 - aspect) / 1.07, 0, 1)
    if (sky.image.complete && sky.image.naturalWidth) {
      if (!scene.background.isTexture) {
        sky.needsUpdate = true
        scene.background = sky
      }
      const ratio = sky.image.naturalWidth / sky.image.naturalHeight
      sky.repeat.set(Math.min(1, aspect / ratio), Math.min(1, ratio / aspect))
      sky.offset.set((1 - sky.repeat.x) / 2, (1 - sky.repeat.y) * 0.6)
    }
    if (!cards.material.map && foil.image.complete && foil.image.naturalWidth) {
      foil.needsUpdate = true
      cards.material.map = foil
      cards.material.color.set(0xffffff)
      cards.material.needsUpdate = true
    }
    const u = ease(ramp(t, 0.1, 1.42))
    camera.aspect = aspect
    camera.fov = 38 + portrait * 15 + u * 4
    camera.updateProjectionMatrix()
    const h = Math.tan((camera.fov * Math.PI) / 360)
    if (train) {
      // Camera tracks the train through the gate and around the right rail.
      const offset = blend(-30, 1.8, ramp(t, 0, 1.42)) + Math.max(0, t - 1.42) * 7
      const distance = 31.8 + offset - 1.8
      train.position.x = offset
      this.arm.rig.pressure = u * 0.78
      this.lamp.material.opacity = 0.62 + 0.34 * u
      this.spark.scale.setScalar(2.3 + 7 * u * u)
      this.spark.material.opacity = 0.18 + 0.25 * u
      camera.position.set(
        8.73 + portrait * 3.7,
        blend(4.48, 1.72, u) + portrait * 0.92,
        blend(-0.7, 6.63 - portrait * 2.82, u),
      )
      camera.lookAt(blend(-23, 1.84, u), blend(1.94, 1.99, u), 0.03)
      updateStock(scene, camera, view.h, t, distance, view.detail, this.low,view.finish.begin(view.grade))
    } else {
      camera.position.set(0, 2, 5)
      camera.lookAt(0, 2, 0)
    }
    const elapsed = train ? t - 1.17 : t + 0.07
    const a = ramp(elapsed, 0, train ? 0.79 : 0.46)
    const progress = 1 - Math.pow(1 - a, 3)
    const spread = ease(ramp(a, 0.1, 0.98))
    // A pair of five-ticket fans fits a phone. Measure in half-heights
    // on the camera plane and reserve room for both rotated end cards.
    const paired = this.ten && aspect < 0.88
    const size = !this.ten
      ? Math.min(1.31, aspect * 2.38)
      : paired
        ? Math.min(0.57, aspect * 0.97)
        : 0.85 - 0.22 * portrait
    const wide = Math.min(1.03, aspect * 0.94 - size * 0.54)
    cards.visible = elapsed > 0
    const depth = 2.02
    for (let i = 0; i < cards.count; i++) {
      const k = paired ? (i % 5) * 0.5 - 1 : this.ten ? (i / (cards.count - 1) - 0.5) * 2 : 0
      const row = paired ? (i < 5 ? 1 : -1) * size * 0.41 : 0
      const z = depth + 0.029 * (cards.count - i)
      const s = h * z * size * (0.02 + 0.98 * progress)
      dummy.position.set(
        (k * spread * wide + Math.sin(Math.PI * progress) * Math.min(0.29, 0.34 * aspect)) * h * z,
        (blend(-1.24, 0.13, progress) +
          (row - k * k * (paired ? 0.105 : 0.21)) * spread +
          Math.sin(progress * Math.PI) * 0.36) *
          h *
          z,
        -z,
      )
      dummy.rotation.set(
        1.52 * (1 - progress),
        Math.PI * 2 * (1 - progress) + k * 0.23 * spread,
        -k * spread * 0.44 + (1 - progress) * 0.54,
        'YXZ',
      )
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      cards.setMatrixAt(i, dummy.matrix)
    }
    cards.instanceMatrix.needsUpdate = true
    if (air) {
      for (let i = 0; i < air.count; i++) {
        const flight = (i * 0.12354 + t * (0.28 + (i % 5) * 0.04 + u * 0.31)) % 1
        const angle = 2.399963 * i + t * 0.15
        const wave = flight * flight
        const zoom = 0.12 + wave * 1.36
        const z = 0.39 + 6 * (1 - flight)
        dummy.position.set(Math.cos(angle) * zoom * h * z * aspect, Math.sin(angle) * zoom * h * z, -z)
        const length = h * z * Math.sin(flight * Math.PI) * (0.8 + (i % 7) * 0.07)
        dummy.scale.set(length * 0.004, length * (0.011 + 0.06 * u), length * 0.005)
        dummy.rotation.set(t * 4, 0.12, angle + Math.PI / 2)
        dummy.updateMatrix()
        air.setMatrixAt(i, dummy.matrix)
      }
      air.instanceMatrix.needsUpdate = true
    }
    if(train)view.finish.draw(scene,camera)
    else view.renderer.render(scene, camera)
  }
  dispose() {
    if (this.canvas.parentNode === this.port && this.origin) {
      this.origin.insertBefore(
        this.canvas,
        this.neighbour?.parentNode === this.origin ? this.neighbour : null,
      )
    }
    detachStock(this.scene)
    releaseStock(this.scene)
    this.cards?.dispose()
    this.air?.dispose()
    for (const item of this.owned) item.dispose()
    this.scene.clear()
  }
}
