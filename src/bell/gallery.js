import { T, Batch, group } from '../scene.js'
import { releaseStock, updateStock } from '../foundry.js'
import { fleetModel, showMain } from '../arena/convoy.js'
import { disposeCar } from '../fleetModels.js'
import { MorphRig } from './morph.js'
import { chime } from './chimes.js'
import { deviceDetail } from '../graphics.js'
import { sceneryLite } from './harborLight.js'

function turntable(scene) {
  const steel = new Batch(),
    light = new Batch()
  steel.cyl(0x4f3141, 0, -0.8, 0, 5, 4.83, 0.84, 72)
  light.cyl(0xffad51, 0, -0.49, 0, 5.01, 5.02, 0.078, 72)
  steel.cyl(0x9a554f, 0, -0.31, 0, 4.83, 5, 0.22, 72)
  steel.cyl(0xf2c697, 0, -0.175, 0, 4.81, 4.89, 0.07, 72)
  steel.cyl(0x83414a, 0, -0.12, 0, 4.61, 4.63, 0.055, 72)
  steel.cyl(0xc3846a, 0, -0.07, 0, 3.88, 3.94, 0.04, 72)
  for (let i = 0; i < 72; i++) {
    const t = (i * Math.PI) / 36
    const lit = i % 9 < 2
    ;(lit ? light : steel).box(
      lit ? 0xffd674 : 0xb97c62,
      4.28 * Math.sin(t),
      -0.076,
      4.28 * Math.cos(t),
      0.25,
      0.054,
      lit ? 0.46 : 0.22,
      0,
      t,
    )
  }
  for (let i = -8; i <= 8; i++) steel.box(0x774146, i * 0.457, -0.025, 0, 0.344, 0.109, 2.58)
  for (const side of [-1, 1]) {
    steel.box(0x573745, 0, 0.055, 0.94 * side, 8.18, 0.135, 0.156)
    steel.box(0xcd967d, 0, 0.137, 0.94 * side, 8.18, 0.052, 0.184)
    light.box(0xffbc6b, 0, 0.021, 1.38 * side, 7.4, 0.033, 0.053)
    for (let j = -1; j <= 1; j++) {
      const a = side * 5.93,
        b = j * 3.22
      steel.cyl(0x382132, a, -0.49, b, 0.265, 0.32, 1.8)
      light.cyl(0xffe6aa, a, 0.49, b, 0.228, 0.227, 0.13)
    }
  }
  steel.shade(0, 0, 6.1, 3.58, 0.16, 0.88)
  scene.add(steel.build(), light.build('light'))
  const shadow = new Batch()
  shadow.shade(0, 0, 6.15, 6.15, -1.29, 0.76)
  shadow.shade(0, 0, 5.33, 5.33, -1.27, 0.7)
  scene.add(shadow.build())
}
// The station owns a single WebGL context. Render a detached display model
// with its own light rig, camera and bindings. Browsing an unowned engine
// never equips it, writes a new train or changes the depot's selected car.
class Gallery {
  constructor(d) {
    this.d = d
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(32, 1, 0.1, 270)
    this.scene.background = new T.Color(0xe8a689)
    this.hall = new T.TextureLoader().load(document.querySelector('#bellHangar').dataset.src, (tex) => {
      if (this.hall !== tex) return
      tex.colorSpace = T.SRGBColorSpace
      this.scene.background = tex
      this.d.invalidate()
    })
    this.rail = group(this.scene)
    turntable(this.scene)
    const key = new T.DirectionalLight(0xffe9d1, 2.58)
    key.position.set(9, 12, 6)
    const rim = new T.DirectionalLight(0xffac65, 3.08)
    rim.position.set(-5, 4, -8)
    this.scene.add(new T.HemisphereLight(0xfff8fe, 0xea9e80, 1.57), key, rim)
    this.time = 0
    this.yaw = 0.93
    this.pitch = 0.43
    this.zoom = 1
  }
  bind(index, el) {
    const detail = deviceDetail()
    const view = {
      eco: sceneryLite({
        eco: this.d.world?.low,
        detail,
        w: innerWidth,
        h: innerHeight,
      }),
      detail,
      w: innerWidth,
      h: innerHeight,
    }
    if (this.index !== index) {
      this.detach()
      this.index = index
      const s = this.d.s
      this.state = { ...s, arena: { ...s.arena, owned: { ...s.arena.owned, head: index } } }
      this.cars = [fleetModel(this.rail, this.state, s.cars[0], 0)]
      this.view = view
      this.rig = new MorphRig(this)
      this.replay()
    } else if (this.view) {
      this.view.eco = view.eco
      this.view.detail = detail
      this.view.w = view.w
      this.view.h = view.h
    }
    this.el = el
    const fingers = new Map()
    const span = () => {
      const [a, b] = fingers.values()
      return Math.max(12, Math.hypot(a.x - b.x, a.y - b.y))
    }
    el.onpointerdown = (e) => {
      if (e.button !== 0 || fingers.size >= 2) return
      el.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    }
    el.onpointermove = (e) => {
      const p = fingers.get(e.pointerId)
      if (!p || !el.hasPointerCapture(e.pointerId)) return
      const previous = fingers.size === 2 ? span() : 0
      if (!previous) {
        this.yaw += ((e.clientX - p.x) * 6) / Math.max(240, el.clientWidth)
        this.pitch = Math.min(
          1.32,
          Math.max(0.055, this.pitch + ((e.clientY - p.y) * 2.8) / Math.max(220, el.clientHeight)),
        )
      }
      p.x = e.clientX
      p.y = e.clientY
      if (previous) this.zoom = Math.max(0.64, Math.min(1.43, (this.zoom * previous) / span()))
      this.d.invalidate()
    }
    el.onlostpointercapture = el.onpointerup = el.onpointercancel = (e) => fingers.delete(e.pointerId)
    el.onwheel = (e) => {
      e.preventDefault()
      this.zoom = Math.max(0.64, Math.min(1.43, this.zoom * Math.exp(0.001 * e.deltaY)))
      this.d.invalidate()
    }
  }
  replay() {
    this.started = this.time
    chime('transform')
    this.d.invalidate()
  }
  draw(renderer, w, h, detail, still, dt) {
    const el = this.el
    if (!el?.isConnected) return
    const r = el.getBoundingClientRect()
    if (!r.width || !r.height) return
    const cam = this.camera
    if (this.hall.image) {
      const ratio = this.hall.image.naturalWidth / this.hall.image.naturalHeight
      const span = Math.max(w, h * ratio)
      this.hall.repeat.set(w / span, (h * ratio) / span)
      this.hall.offset.set((1 - w / span) / 2, (1 - (h * ratio) / span) / 2)
      const clock = el.parentNode.querySelector('.brClock')
      const y = (h - span / ratio) / 2 + span * 0.0626
      clock.style.top = y + 'px'
      clock.style.width = span * 0.062 + 'px'
      clock.hidden = y < span * 0.031
    }
    cam.setViewOffset(w, h, (w - r.width) / 2 - r.left, (h - r.height) / 2 - r.top, w, h)
    const f = h / (2 * Math.tan((16 * Math.PI) / 180))
    const distance = f * Math.max(14 / r.width, 10.3 / r.height) * this.zoom
    this.time += dt
    const quiet = still || !this.state.tempest.fx.cinema
    const t = quiet ? 0 : this.time
    const age = this.d.bellOrder.rest ? -1 : quiet ? 3 : Math.min(6, this.time - this.started)
    const yaw = this.yaw + (quiet ? 0 : 0.09 * Math.sin(t * 0.61))
    const horizontal = distance * Math.cos(this.pitch)
    cam.position.set(
      horizontal * Math.sin(yaw),
      2.65 + distance * Math.sin(this.pitch),
      horizontal * Math.cos(yaw),
    )
    cam.lookAt(0, 2.65, 0)
    cam.updateMatrixWorld()
    this.cars[0].main.yaw.rotation.y = -0.2 + 0.16 * Math.sin(t * 0.91)
    showMain(this.cars[0].main, t, age > 1.75 ? age - 1.75 : 9)
    this.rig.sync({ time: t, age, quiet, head: this.index })
    updateStock(this.scene, cam, h, t, 0, detail, false)
    renderer.render(this.scene, cam)
  }
  detach() {
    this.rig?.destroy()
    if (this.cars) disposeCar(this.cars[0])
    this.rig = this.cars = null
  }
  destroy() {
    this.detach()
    releaseStock(this.scene)
    this.hall.dispose()
    this.hall = null
    this.scene.traverse((o) => {
      o.geometry?.dispose()
      const mats = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []
      for (const m of mats) m.dispose()
    })
    this.el = null
  }
}
export function syncGallery(d) {
  const el = d.drawer.querySelector('.brViz')
  d.el.classList.toggle('brInspect', !!el && !d.failed)
  if (!el || d.failed) {
    d.gallery?.destroy()
    d.gallery = null
    return
  }
  d.gallery ??= new Gallery(d)
  d.gallery.bind(d.bellOrder.head, el)
}
