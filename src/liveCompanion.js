import * as T from 'three'
import { animatePerson, passengerModel } from './fleetDolls.js'
import { deviceDetail } from './graphics.js'
import { gradeFor, softwareDriver } from './optics/grades.js'
import { turntable } from './figure/turn.js'
import { displayBase } from './figure/plinth.js'
import { saveImage } from './device.js'
import { looks } from './fleetLooks.js'

// Reserve the swept radius of the moving tips in narrow layouts. At full
// scale a 360° turn can expose a rear accessory hidden in the journal.
export function portraitHalfWidth(id, turntable = false) {
  if (id === 70 || id === 64 || (turntable && id === 78)) return 1.33
  if (looks[id]?.style === 'tail') return 1.28
  return id === 68 || (turntable && id === 12) ? 1.22 : 1.15
}

// A small transparent stage is reused while browsing the roster. The main
// scene stays frozen behind the journal. No readPixels or per-frame CSS art.
export class LiveCompanion {
  stage = new T.Scene()
  camera = new T.OrthographicCamera(-1.5, 1.5, 1.5, -1.5, 0.1, 18)
  time = 0
  bank = 0
  yaw = 0
  paired = false
  angle = 0
  offset = 0
  zoom = 1
  constructor(still) {
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
    // Keep the full sculpt and antialiasing for CPU-only WebGL. On those
    // drivers a continuous idle animation can starve click and drag events.
    // Pose changes, turns and photographs still render at the selected grade.
    this.still = still || softwareDriver(this.renderer.getContext())
    const canvas = this.renderer.domElement
    this.renderer.setClearColor(0, 0)
    canvas.setAttribute('aria-hidden', 'true')
    this.camera.position.set(0, 2.52, 8)
    this.camera.lookAt(0, 1.22, 0)
    this.cancelTurn = turntable(this, canvas)
    canvas.addEventListener('pointermove', (e) => {
      if (this.exhibit || this.still || e.pointerType === 'touch') return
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
  attach(el, id, eco, exhibit = false) {
    this.cancelTurn()
    if (this.exhibit !== exhibit || this.actor?.id !== id) {
      this.angle = this.offset = 0
      this.zoom = 1
    }
    if (!exhibit) this.paired = false
    this.exhibit = exhibit
    if (exhibit && !this.plinth) {
      this.plinth = displayBase()
      this.stage.add(this.plinth)
    }
    if (this.plinth) this.plinth.visible = exhibit
    this.grade = gradeFor(deviceDetail(), eco)
    this.eco = !this.grade.level
    // Keep the old shader program alive just until the first draw of its
    // replacement. Recompiling on every swipe is costly on mobile drivers.
    const previous = this.actor?.id !== id ? this.actor : null
    if (!this.actor || previous) {
      this.actor = passengerModel(this.stage, id, 'hello')
      previous?.root.removeFromParent()
    }
    try {
      this.aim = this.yaw = 0
      this.actor.detail(!this.eco)
      el.appendChild(this.renderer.domElement)
      this.syncCompare()
      el.classList.toggle('painted', !this.renderer.getContext().isContextLost())
    } finally {
      previous?.dispose()
    }
  }
  syncCompare() {
    if (this.exhibit) {
      const el = this.renderer.domElement
      el.closest('.cmExhibit')?.classList.toggle('paired', this.paired)
      el.closest('#fModal')?.querySelector('.cmCompare')?.setAttribute('aria-pressed', String(this.paired))
    }
    this.resize()
  }
  resize() {
    const node = this.renderer.domElement.parentElement
    if (!node || !node.clientWidth || !node.clientHeight) return
    const { clientWidth: w, clientHeight: h } = node
    this.aspect = w / h
    const tier = this.grade.level
    this.renderer.setPixelRatio(
      Math.min(
        this.eco ? 1 : Math.max([1, 1.25, 1.5, 2][tier], devicePixelRatio || 1),
        (this.exhibit ? [821, 1536, 1860, 2180] : [500, 780, 960, 1152])[tier] / Math.max(w, h),
      ),
    )
    this.renderer.setSize(w, h, false)
    this.compose()
  }
  setScale(scale) {
    this.zoom = Math.min(2.45, Math.max(1, scale))
    if (this.zoom === 1) this.offset = 0
    this.compose()
  }
  adjust(kind) {
    if (!this.exhibit) return
    if (kind === 'compare') {
      this.paired = !this.paired
      return this.syncCompare()
    }
    if (kind === 'reset') {
      this.angle = this.offset = 0
      this.zoom = 1
    } else if (kind === 'in' || kind === 'out') {
      return this.setScale(this.zoom + (kind === 'in' ? 0.35 : -0.35))
    } else if (kind === 'left' || kind === 'right') this.angle += ((kind === 'left' ? -1 : 1) * Math.PI) / 6
    this.compose()
  }
  compose() {
    if (!this.actor || !this.aspect) return
    const aspect = this.aspect
    const width = portraitHalfWidth(this.actor.id, this.exhibit)
    const half = Math.max(this.exhibit ? 1.7 : 1.63, width / aspect) / (this.exhibit ? this.zoom : 1)
    // The full pose sits on the centreline. Zoom starts at the face and
    // vertical dragging then reveals cuffs, the held prop and boots.
    let bottom = -1.24 - half * 0.18
    if (this.exhibit) {
      const focus = Math.min(0.71, (this.zoom - 1) * 0.78)
      this.offset = Math.max(
        -focus - 0.94 * (this.zoom - 1),
        Math.min(0.88 * (this.zoom - 1) - focus, this.offset),
      )
      bottom = focus + this.offset - half
      const panel = this.renderer.domElement.closest('.cmExhibit')
      if (panel) {
        panel.querySelector('output').textContent = Math.round(this.zoom * 100) + '%'
        panel.querySelector('[data-id="out"]').disabled = this.zoom <= 1
        panel.querySelector('[data-id="in"]').disabled = this.zoom >= 2.45
      }
    }
    Object.assign(this.camera, { top: bottom + half * 2, bottom, left: -aspect * half, right: aspect * half })
    this.camera.updateProjectionMatrix()
    this.draw(0)
  }
  photograph(name) {
    if (!this.actor || !this.exhibit || this.renderer.getContext().isContextLost()) return false
    try {
      this.plinth.visible = false
      // Take a fresh, clean frame without the surrounding controls.
      this.draw(0)
      const data = this.renderer.domElement.toDataURL('image/png')
      if (!data.startsWith('data:image/png;base64,') || data.length > 8 * 1024 * 1024) return false
      saveImage('末日列车-' + name + '-' + Date.now() + '.png', data)
      return true
    } finally {
      this.plinth.visible = true
      this.draw(0)
    }
  }
  greet(emotion = 'wave') {
    if (!this.actor) return
    this.actor.hello = 1.59
    this.actor.emotion = emotion
    this.draw(0)
  }
  draw(dt) {
    if (!this.actor || !this.renderer.domElement.isConnected) return
    if (dt && this.still) {
      if (!this.actor.hello) return
      // Reduced-motion greetings have two poses. Avoid submitting identical
      // frames until the greeting ends, then paint the resting pose once.
      if (this.actor.hello > dt) {
        this.actor.hello -= dt
        return
      }
    }
    this.bank += dt
    if (dt && this.bank < 1 / (this.eco ? 15 : 30) - 0.0001) return
    dt = this.bank
    this.time += dt
    this.bank = 0
    this.yaw = this.still ? 0 : this.yaw + (this.aim - this.yaw) * Math.min(1, dt * 7)
    this.actor.turn = this.yaw
    this.actor.root.rotation.y = this.exhibit ? this.angle : 0
    if (this.plinth) this.plinth.rotation.y = this.angle
    animatePerson(this.actor, this.time, dt, this.still, 0, -0.097)
    this.renderer.render(this.stage, this.camera)
  }
  clear() {
    if (!this.actor) return
    this.actor.dispose()
    this.actor = null
  }
  destroy() {
    this.clear()
    this.cancelTurn()
    this.plinth?.geometry.dispose()
    this.plinth?.material.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}
