import * as T from 'three'
import { animatePerson, passengerModel } from './fleetDolls.js'

// A small transparent stage is reused while browsing the roster. The main
// scene stays frozen behind the journal. No readPixels or per-frame CSS art.
export class LiveCompanion {
  stage = new T.Scene()
  camera = new T.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 18)
  fabric = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  shine = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  time = 0
  bank = 0
  yaw = 0
  constructor(still) {
    this.still = still
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    const canvas = this.renderer.domElement
    this.renderer.setClearColor(0, 0)
    canvas.setAttribute('aria-hidden', 'true')
    this.camera.position.set(0, 2.52, 8)
    this.camera.lookAt(0, 1.22, 0)
    this.stage.add(new T.HemisphereLight(0xfff9f3, 0xffc7ba, 1.84))
    for (const [color, strength, x, y, z] of [
      [0xffebce, 1.86, -4, 5, 6],
      [0x9fe5ff, 2.11, 4, 3, -4],
      [0xffb15a, 1.52, -2, 1, -2],
    ]) {
      const lamp = new T.DirectionalLight(color, strength)
      lamp.position.set(x, y, z)
      this.stage.add(lamp)
    }
    canvas.addEventListener('pointermove', (e) => {
      if (this.still || e.pointerType === 'touch') return
      this.aim = (e.offsetX / (canvas.clientWidth || 1) - 0.5) * 0.8
    })
    canvas.addEventListener('pointerleave', () => {
      this.aim = 0
    })
    canvas.addEventListener('webglcontextlost', () => canvas.parentElement?.classList.remove('painted'))
    canvas.addEventListener('webglcontextrestored', () => {
      canvas.parentElement?.classList.add('painted')
      this.draw(0)
    })
  }
  attach(el, id, eco) {
    this.eco = eco
    if (!this.actor || this.actor.id !== id) {
      this.clear()
      this.actor = passengerModel(this.stage, id, 'hello')
      this.actor.root.traverse((m) => {
        if (m.isMesh) m.material = m.material.isMeshBasicMaterial ? this.shine : this.fabric
      })
      this.yaw = 0
    }
    this.aim = 0
    el.appendChild(this.renderer.domElement)
    this.resize()
    this.draw(0)
    el.classList.toggle('painted', !this.renderer.getContext().isContextLost())
  }
  resize() {
    const node = this.renderer.domElement.parentElement
    if (!node || !node.clientWidth || !node.clientHeight) return
    const { clientWidth: w, clientHeight: h } = node
    const aspect = w / h,
      half = Math.max(1.63, 1.04 / aspect)
    const cam = this.camera
    // Keep feet on the floor, leaving enough room for bunny ears and crowns.
    const bottom = -1.24 - half * 0.18
    Object.assign(cam, { top: bottom + half * 2, bottom, left: -aspect * half, right: aspect * half })
    cam.updateProjectionMatrix()
    this.renderer.setPixelRatio(
      Math.min(this.eco ? 1 : Math.max(1.25, devicePixelRatio), 780 / Math.max(w, h)),
    )
    this.renderer.setSize(w, h, false)
    this.draw(0)
  }
  greet(emotion = 'wave') {
    if (!this.actor) return
    this.actor.hello = 1.59
    this.actor.emotion = emotion
    this.draw(0)
  }
  draw(dt) {
    if (!this.actor || !this.renderer.domElement.isConnected) return
    if (dt && this.still && !this.actor.hello) return
    this.bank += dt
    if (dt && this.bank < 1 / (this.eco ? 15 : 30) - 0.0001) return
    dt = this.bank
    this.time += dt
    this.bank = 0
    this.yaw += (this.aim - this.yaw) * Math.min(1, dt * 7)
    this.actor.turn = this.yaw
    animatePerson(this.actor, this.time, dt, this.still, 0)
    this.actor.scene.rotation.x += 0.115
    this.renderer.render(this.stage, this.camera)
  }
  clear() {
    if (!this.actor) return
    this.actor.root.removeFromParent()
    this.actor.root.traverse((m) => m.geometry?.dispose())
    this.actor = null
  }
  destroy() {
    this.clear()
    this.fabric.dispose()
    this.shine.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}
