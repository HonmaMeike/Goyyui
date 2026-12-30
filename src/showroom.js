// A self-contained display stand. Inspection never constructs a battle,
// applies rewards, changes the player's consist or writes to the save slot.
import { displayPose, exhibitFX } from './cataclysm/showcase.js'
import * as T from 'three'
import { fitStock, detachStock, updateStock, releaseStock } from './foundry.js'
import { salvos } from './arena/salvos.js'
import { trainModel } from './fleetModels.js'
import { types } from './arena/catalog.js'
import { WeaponFx } from './weaponFx.js'
import { Finish } from './optics/finish.js'
import { gradeFor, screenScale } from './optics/grades.js'
import { deviceDetail } from './graphics.js'
import { clamp, vec, Batch, softwareRendering } from './scene.js'
import { salvoAudio } from './railSound.js'
import { audio } from './audio.js'
import { flight } from './ballistics.js'

const sightTime = 0.364

function platform(scene) {
  const base = new T.Group()
  scene.add(base)
  const solid = new Batch(),
    lit = new Batch()
  // A brass measuring rim, enamel drafting surface and scale marks, to
  // match the physical turntable visible through the roundhouse windows.
  const grid = 0xb9a082,
    brass = 0xddab70
  solid.cyl(0x844329, 0, -0.237, 0, 3.71, 3.58, 0.48, 72)
  solid.cyl(brass, 0, -0.108, 0, 3.648, 3.64, 0.242, 72)
  lit.cyl(0xff9143, 0, -0.327, 0, 3.716, 3.707, 0.035, 72)
  solid.cyl(0xe6dac7, 0, 0.012, 0, 3.365, 3.365, 0.033, 72)
  for (let j = 0; j < 72; j++) {
    const q = (j * Math.PI) / 36
    const x = 3.48 * Math.cos(q),
      z = 3.48 * Math.sin(q)
    const groove = j % 6 === 0
    const b = groove ? lit : solid
    b.box(groove ? 0xfff1c5 : 0x995537, x, 0.021, z, groove ? 0.246 : 0.108, 0.039, 0.032, 0, -q)
    if (j % 6 === 0) {
      lit.box(
        j % 12 ? 0xffedbc : 0xff8a45,
        3.701 * Math.cos(q),
        -0.12,
        3.701 * Math.sin(q),
        0.038,
        0.069,
        0.471,
        0,
        -q,
      )
      solid.box(brass, x, -0.186, z, 0.43, 0.071, 0.581, 0, -q)
      solid.cyl(0xfcdeb8, x * 0.93, 0.042, z * 0.93, 0.054, 0.064, 0.036, 6)
    }
  }
  for (let j = -4; j <= 4; j++) {
    const l = 2 * Math.sqrt(3.3 ** 2 - (j * 0.69) ** 2)
    solid.box(grid, j * 0.69, 0.03, 0, 0.018, 0.006, l)
    solid.box(grid, 0, 0.031, j * 0.69, l, 0.006, 0.017)
  }
  base.add(
    solid.build(new T.MeshPhongMaterial({ vertexColors: true, shininess: 29 })),
    lit.build(new T.MeshBasicMaterial({ vertexColors: true })),
  )
  // Short inset rails sit at the stock wheel contact height.
  const track = new Batch()
  for (const s of [-1, 1]) {
    track.box(0x63483d, 0, 0.073, s * 1.041, 6.26, 0.068, 0.195)
    track.box(0xc4854b, 0, 0.111, s * 1.041, 6.25, 0.017, 0.148)
    for (let i = -5; i <= 5; i++) track.box(brass, i * 0.551, 0.061, s * 1.154, 0.068, 0.077, 0.153)
  }
  const rails = track.build(new T.MeshPhongMaterial({ vertexColors: true, shininess: 31 }))
  base.add(rails)
  return { base, rails }
}

function shadow(scene) {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(49,27,15,.98)')
  g.addColorStop(0.54, 'rgba(49,27,15,.85)')
  g.addColorStop(1, 'rgba(49,27,15,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 128, 128)
  const mesh = new T.Mesh(
    new T.PlaneGeometry(),
    new T.MeshBasicMaterial({
      transparent: true,
      map: new T.CanvasTexture(c),
      depthWrite: false,
    }),
  )
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = 0.044
  scene.add(mesh)
  return mesh
}

export class Showroom {
  constructor(canvas) {
    this.soft = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.scene = new T.Scene()
    this.camera = new T.PerspectiveCamera(26, 1, 0.098, 100)
    this.renderer = new T.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
    })
    this.finish=new Finish(this.renderer,'stand')
    this.grade=gradeFor(deviceDetail())
    this.software=softwareRendering()
    const sun = new T.DirectionalLight(0xffdeb8, 2.535)
    sun.position.set(5, 9, 5)
    const rim = new T.DirectionalLight(0xfff3e0, 2.795)
    rim.position.set(-3, 6, -5)
    const side = new T.DirectionalLight(0xff9b58, 1.58)
    side.position.set(-6, 4, 6)
    this.flash = new T.PointLight(0xffcf92, 0, 5.4, 1.67)
    this.scene.add(new T.HemisphereLight(0xfff9f1, 0xcf9674, 1.572), sun, rim, side, this.flash)
    this.support = platform(this.scene)
    this.shadow = shadow(this.scene)
    this.ordnance = new WeaponFx(this.scene, this.soft||this.grade.level===0)
    this.ordnance.lite=this.grade.level===0
    this.ordnance.extraFx = (g) => exhibitFX(this, g)
    this.quality = 1
    this.effects = salvos(this)
    this.time = 0
    this.distance = 0
    this.pointers = new Map()
    this.input(canvas)
    canvas.addEventListener('webglcontextrestored', () => {
      this.dirty = true
    })
    this.reset()
  }
  input(canvas) {
    const gap = () => {
      const [a, b] = Array.from(this.pointers.values())
      return Math.hypot(a.x - b.x, a.y - b.y)
    }
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (this.pointers.size === 2) this.pinch = gap()
    }
    canvas.onlostpointercapture =
      canvas.onpointerup =
      canvas.onpointercancel =
        (e) => this.pointers.delete(e.pointerId)
    canvas.onpointermove = (e) => {
      const p = this.pointers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX - p.x,
        dy = e.clientY - p.y
      p.x = e.clientX
      p.y = e.clientY
      if (this.pointers.size === 2) {
        const next = gap()
        this.magnify(next / Math.max(1, this.pinch))
        this.pinch = next
      } else this.orbit(-dx * 0.011, dy * 0.008)
    }
    canvas.onwheel = (e) => {
      e.preventDefault()
      this.magnify(Math.exp(-e.deltaY * 0.0012))
    }
  }
  magnify(scale) {
    this.dirty = true
    this.zoom = clamp(this.zoom * scale, 0.69, 2.57)
  }
  orbit(turn, tilt) {
    this.dirty = true
    this.turn += turn
    this.tilt = clamp(this.tilt + tilt, -0.041, 1.46)
  }
  reset() {
    this.dirty = true
    this.turn = this.item?.kind === 'giant' ? 0.35 : 0.69
    this.tilt = 0.264
    this.zoom = 1
  }
  removeModel() {
    if (!this.model) return
    this.model.removeFromParent()
    detachStock(this.model)
    this.model = this.rig = this.weapon = null
  }
  select(item) {
    this.stop()
    this.removeModel()
    this.item = item
    this.reset()
    if (item.mount) {
      const car = trainModel(
        this.scene,
        { id: item.mount.body, model: item.id, lv: 1, mounts: [{ gun: item.gun, op: null }] },
        0,
      )
      this.model = car.root
      this.rig = car.stock
      this.weapon = car.towers.get(item.mount.body + '-0').stock
    } else {
      this.rig = this.weapon = fitStock(this.scene, item.key, 6.47)
      this.model = this.rig.frame
    }
    const rig = this.rig
    const { Traverse: yaw, Elevation: pivot, Slide: slide, Muzzle: muzzle } = this.weapon.joints
    if (yaw) yaw.rotation.y = -0.13
    if (pivot) pivot.rotation.z = 0.055
    const isGun = item.kind === 'gun'
    const isHead = item.kind === 'head'
    const giant = item.kind === 'giant'
    const fly = item.id === 'drone' || item.id === 'bug'
    this.support.rails.visible = !isGun && !fly && !giant
    const r = isGun ? 0.48 : fly ? 0.53 : isHead ? 1.09 : 0.982
    this.support.base.scale.set(r, 1, r)
    this.support.rails.scale.set(1 / r, 1, 1 / r)
    this.shadow.scale.set(isGun || fly ? 3 : isHead ? 7.63 : 6.61, isGun || fly ? 2.71 : 3.917, 1)
    rig.frame.position.y = fly ? 0.96 : isGun ? 0.038 : 0
    this.muzzle = item.k === 3 && isHead ? rig.joints['Muzzle.001'] : muzzle
    this.slide = slide
    this.distance = 0
    updateStock(this.scene, this.camera, 16384, 0, 0, 'sharp')
    // Estimate the envelope of the displayed mesh. The same fit works for
    // a field gun, an unfolding crane, the Ark's large ring and a tall coil.
    if (giant) {
      displayPose(this)
      const initial = new T.Box3().setFromObject(this.model, true)
      rig.frame.position.y = (item.k === 1 || item.k === 5 ? 0.58 : 0.06) - initial.min.y
    }
    this.model.updateMatrixWorld(true)
    const size = new T.Box3().setFromObject(this.model, true)
    this.aim = vec(isHead ? 0.31 : isGun ? (size.min.x + size.max.x) * 0.48 : 0, size.max.y * 0.469, 0)
    this.span = Math.max(size.max.x - size.min.x, (size.max.z - size.min.z) * 1.08)
    this.height = size.max.y
    if (giant) {
      this.span *= 1.05
      this.height *= 1.07
    }
    this.draw(0)
  }
  stop() {
    this.dirty = true
    this.idle = 0
    this.time = 0
    this.event = null
    this.flash.intensity = 0
    if (this.rig) {
      this.weapon.pressure = 0
      if (this.slide) this.slide.position.x = 0
    }
    this.ordnance.clear()
    this.effects.single(null)
  }
  animate(action) {
    this.stop()
    this.event = action
    if (action === 'awaken') this.target = vec(8.6, 3.35, 1.32)
    else if (action === 'salvo') {
      this.round = { k: this.item.k, age: 0 }
      this.target = vec(9.86, 3.64, 1.24)
    } else if (action === 'shot' && this.muzzle) {
      this.target = vec(8.6, this.muzzle.getWorldPosition(vec()).y + 0.27, 1.12)
      this.fired = false
    }
  }

  // Pull out for a whole trajectory, then return to the precise inspection angle.
  // A holographic test target catches the hit without adding another scene or render pass.
  testRange(focus, dist, aspect, fov) {
    if (this.item.kind === 'giant' && this.event?.startsWith('warning') && !this.soft) {
      const t =
        T.MathUtils.smoothstep(this.time, 0, 0.65) * (1 - T.MathUtils.smoothstep(this.time, 2.1, 2.94))
      focus.z += t * 1.32
      return dist * (1 + 0.23 * t)
    }
    const awaken = this.event === 'awaken'
    const main = this.event === 'salvo' || awaken
    if (this.soft || !(main || this.event === 'shot') || !this.muzzle) return dist
    const impact = awaken
      ? 1.36
      : main
        ? types[this.item.k].wind + types[this.item.k].travel
        : sightTime + flight[this.item.gun]
    const smooth = T.MathUtils.smoothstep
    const t = this.time
    const track =
      smooth(t, main ? 0.085 : 0, main ? 0.51 : 0.373) * (1 - smooth(t, impact + 1.02, impact + 1.92))
    if (track <= 0) return dist
    const q = this.target
    const k = main ? types[this.item.k].beam : this.item.color
    const field = this.ordnance.field
    const seek = 1 - smooth(t, impact, impact + 0.12)
    if (seek > 0) {
      const r = (main ? 1.82 : 1.56) * (1 + 0.17 * (1 - track))
      field.plate(1, q, 0xffb35e, r, r, smooth(track, 0.62, 1) * seek * 0.86, t, -0.143 * t)
      field.glint(q, 0xff8353, 0.62, smooth(track, 0.62, 1) * seek)
    }
    const hit = t - impact
    if (hit > 0 && hit < 0.95) {
      const front = 1 - (1 - hit / 0.95) ** 3
      const r = (main ? 4.53 : 2.76) * front
      field.plate(2, q, k, r, r, (1 - front) * 1.35, front, hit * 0.4)
      if (!main) field.glint(q, k, r * 2.4, (1 - front) * 1.26)
    }
    focus.lerp(vec(q.x * 0.404, q.y * (main ? 0.685 : 0.62), 0.31), track)
    const fit = Math.max(main ? 10.8 : 7.94, (main ? 18.63 : 16.1) / aspect) / fov
    return dist + track * (Math.max(dist, fit) - dist)
  }
  renderAction() {
    const t = this.time,
      rig = this.weapon
    if (this.item.kind === 'giant') displayPose(this)
    if (this.event === 'awaken') {
      rig.pressure = clamp(Math.min(t * 3, (2.3 - t) * 2.1), 0, 1)
      if (this.slide) this.slide.position.x = t < 0.62 ? 0 : -0.58 * clamp(1 - (t - 0.62) / 0.36, 0, 1)
    }
    if (this.event === 'salvo') {
      const shot = this.round,
        type = types[shot.k]
      shot.age = t
      salvoAudio(shot, type)
      const age = t - type.wind
      rig.pressure = clamp(Math.min(t * 5, (1.2 - age) * 2.2), 0, 1)
      this.slide.position.x = age < 0 ? 0 : -0.44 * clamp(1 - age / 0.276, 0, 1)
      const tip = this.muzzle.getWorldPosition(vec())
      this.flash.position.copy(tip)
      this.flash.color.set(type.beam)
      this.flash.intensity = this.soft ? 0 : age < 0 ? rig.pressure * 3 : 15 * clamp(1 - age / 0.249, 0, 1)
      this.effects.single(shot, tip, vec(0, 2, 0), this.target, [])
    }
    if (this.event === 'shot' && this.muzzle) {
      const elapsed = t - (this.soft ? 0 : sightTime)
      if (elapsed < 0) return
      if (!this.fired) {
        this.fired = true
        const port = this.muzzle.getWorldPosition(vec())
        const sockets = Object.entries(this.weapon.joints)
          .filter(([n]) => n.startsWith('Port'))
          .map(([, p]) => p.getWorldPosition(vec()))
        this.ordnance.fire(this.item.gun, port, [this.target], undefined, 0, 0, 0, 0, sockets)
        audio.fx('gun-' + this.item.gun, { audition: true })
      }
      this.slide.position.x = -0.259 * clamp(1 - elapsed / 0.214, 0, 1)
      rig.pressure = clamp(1 - elapsed / 0.317, 0, 1)
      this.muzzle.getWorldPosition(this.flash.position)
      this.flash.color.set(this.item.color)
      this.flash.intensity = this.soft ? 0 : 5.4 * clamp(1 - elapsed / 0.153, 0, 1)
    }
  }
  draw(dt) {
    const w = this.renderer.domElement.clientWidth
    const h = this.renderer.domElement.clientHeight
    if (!w || !h || !this.rig) return
    const resized = this.w !== w || this.h !== h
    // Give still models no GPU cost between gestures. Run idle rotors at
    // 24 Hz, while keeping touch, motion and live fire at display cadence.
    this.idle = Math.min(0.125, (this.idle || 0) + dt)
    if (!this.dirty && !resized && !this.event) {
      const animated =
        !this.soft &&
        (this.item.kind === 'giant' ||
          [this.rig, this.weapon].some((rig) =>
            rig.motion.some(({ act }) => act[0] === 'turn' || act[0] === 'rock'),
          ))
      if (!animated || this.idle < 1 / 24) return
    }
    this.dirty = false
    dt = this.idle
    this.idle = 0
    if (resized) {
      this.w = w
      this.h = h
      this.renderer.setPixelRatio(screenScale(this.grade,'stand',w,h,this.software,devicePixelRatio))
      this.renderer.setSize(w, h, false)
      this.camera.aspect = w / h
      this.camera.updateProjectionMatrix()
    }
    this.time += dt
    if (this.event === 'motion') this.distance += dt * 12
    const camera = this.camera
    const fovH = 2 * Math.tan((camera.fov * Math.PI) / 360)
    const dist = Math.max(this.height * 1.411, (this.span * 1.24) / (w / h)) / fovH / this.zoom
    const focus = this.aim.clone()
    const range = this.testRange(focus, dist, w / h, fovH)
    const a = this.tilt - (Math.min(0.123, Math.max(this.tilt, 0)) * (focus.x - this.aim.x)) / 3.7,
      b = this.turn
    camera.position
      .set(Math.sin(b) * Math.cos(a), Math.sin(a), Math.cos(b) * Math.cos(a))
      .multiplyScalar(range)
      .add(focus)
    camera.lookAt(focus)
    camera.updateMatrixWorld()
    this.ordnance.advance(dt)
    this.renderAction()
    const coat=this.finish.begin(this.grade)
    updateStock(this.scene, camera, Math.max(h, 720), this.soft ? 0 : this.clock || 0, this.distance, this.grade.id, false,coat)
    this.clock = (this.clock || 0) + dt
    this.ordnance.draw(camera)
    this.finish.draw(this.scene,camera)
  }
  destroy() {
    if (this.disposed) return
    this.disposed = true
    // Detach the rig once, just like switching cars. Its paint is shared
    // by all of its meshes. Trim can share materials with the live yard.
    this.removeModel()
    this.pointers.clear()
    this.finish.destroy()
    this.ordnance.destroy()
    this.shadow.material.map.dispose()
    this.scene.traverse((o) => {
      if (!o.isMesh && !o.isSprite) return
      if (o.isInstancedMesh) o.dispose()
      o.geometry?.dispose()
      o.material?.dispose()
    })
    releaseStock(this.scene)
    this.renderer.dispose()
    if(!this.renderer.getContext().isContextLost())this.renderer.forceContextLoss()
  }
}
