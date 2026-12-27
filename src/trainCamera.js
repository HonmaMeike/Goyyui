import { icon } from './icons.js'
import { audio } from './audio.js'
import { notice } from './ui.js'

const clamp = (x, min, max) => Math.min(max, Math.max(min, x))
const neutral = () => ({ yaw: 0, tilt: 0, zoom: 1 })
const tau = Math.PI * 2

// Offsets are relative to the game's normal framing. Rotation of the phone,
// boss tracking and the train growing longer can all change that framing.
export function orbitVector(dx, dy, dz, pose, aspect, cars, heightFraction = 1) {
  const horizontal = Math.hypot(dx, dz)
  const initialAngle = Math.atan2(dx, dz)
  const angle = initialAngle + pose.yaw
  const pitch = clamp(Math.atan2(dy, horizontal) + pose.tilt, 0.34, pose.overhead ? 1.49 : 1.28)
  // Solve the four edges of the camera frustum against the train's bounding
  // box. The nearest end needs more room than the far end, even at rest.
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  const up = Math.sin(pitch),
    flat = Math.cos(pitch)
  const half = (cars - 1) * 2.43 + 3.1
  const limitX = 0.92 * aspect * Math.tan(Math.PI / 9)
  const limitY = Math.min(heightFraction, aspect < 1 ? 0.59 : 0.7) * Math.tan(Math.PI / 9)
  const depth = (x, y, z) => half * Math.abs(x) + (y > 0 ? 3.5 : -1.1) * y + 1.65 * Math.abs(z)
  let distance = Math.hypot(horizontal, dy)
  for (const sign of [-1, 1]) {
    const side = sign / limitX
    const vertical = sign / limitY
    distance = Math.max(
      distance,
      depth(sin * flat + cos * side, up, cos * flat - sin * side),
      depth(sin * (flat - up * vertical), up + flat * vertical, cos * (flat - up * vertical)),
    )
  }
  // A full 15-car train can need over 200 units between control rows
  // on a short screen. Keep the entire computed frame at neutral zoom.
  const radius = clamp(distance * pose.zoom, 12, 800)
  return [radius * flat * sin, radius * up, radius * flat * cos]
}

function gesture([first, second]) {
  if (!second) return { x: first.x, y: first.y, distance: 1 }
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    distance: Math.max(22, Math.hypot(first.x - second.x, first.y - second.y)),
  }
}

const angles = ['侧追', '车头', '俯瞰', '电影']
export function cameraTools(presets = true) {
  return `<div class="cameraTools">
    <button data-ui="camera" aria-pressed="false" aria-label="自由视角" title="自由视角 · X">${icon('orbit', 21)}<span>视角</span></button>
    <button data-ui="recenter" aria-label="视角回正" title="视角回正 · Z" hidden>${icon('reset', 18)}<span>回正</span></button>
    ${presets ? `<button data-ui="lens" aria-label="切换镜头" title="切换镜头 · H" hidden>${icon('photo', 18)}<span>侧追</span></button>` : ''}
  </div>`
}

// Chromium can suppress the first synthetic click after a two-finger orbit.
// Accept an actual tap on one camera control. A slide, cancelled gesture,
// second finger or release over another button must not operate the camera.
function cameraTaps(game) {
  let tap = null
  game.addEventListener(
    'touchstart',
    (e) => {
      const button = e.target.closest('.cameraTools button[data-ui]')
      tap = button && e.touches.length === 1 ? { button, start: e.touches[0] } : null
    },
    { passive: true },
  )
  const cancel = () => (tap = null)
  const moved = (point) =>
    !point ||
    point.identifier !== tap.start.identifier ||
    Math.hypot(point.clientX - tap.start.clientX, point.clientY - tap.start.clientY) > 10
  game.addEventListener('touchcancel', cancel, { passive: true })
  game.addEventListener(
    'touchmove',
    (e) => {
      if (tap && (e.touches.length !== 1 || moved(e.touches[0]))) cancel()
    },
    { passive: true },
  )
  game.addEventListener(
    'touchend',
    (e) => {
      if (!tap) return
      const { button } = tap
      const end = e.changedTouches[0]
      const valid = e.cancelable && !e.touches.length && !moved(end)
      cancel()
      if (!valid || button.disabled || !button.contains(document.elementFromPoint(end.clientX, end.clientY))) return
      // Prevent a later compatibility click from toggling the lens twice.
      e.preventDefault()
      button.click()
    },
    { passive: false },
  )
}

export class TrainCamera {
  lens = 0
  pose = neutral()
  free = false
  points = new Map()
  constructor(game, getCurrent) {
    this.game = game
    this.getCurrent = getCurrent
    cameraTaps(game)
    // Capture only direct gestures on the scene. The HUD, rescue timing,
    // lists, dialogs and the garage turntable all keep their own inputs.
    game.addEventListener('pointerdown', (e) => this.start(e), true)
    game.addEventListener('pointermove', (e) => this.move(e), true)
    for (const kind of ['pointerup', 'pointercancel', 'lostpointercapture'])
      game.addEventListener(kind, (e) => this.end(e), true)
    game.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey || !this.scene(e)) return
        e.preventDefault()
        const delta = e.deltaY * (e.deltaMode ? 22 : 1)
        this.set({ ...this.pose, zoom: this.pose.zoom * Math.exp(clamp(delta * 0.0014, -0.4, 0.4)) })
      },
      { passive: false },
    )
  }
  get active() {
    const current = this.getCurrent()
    if (!current || current.suspended || current.modal || current.slotsOpen || current.victory !== undefined)
      return null
    if (current.fleet ? !['fight', 'hunt'].includes(current.page) : !['stop', 'run'].includes(current.phase))
      return null
    return current
  }
  scene(e) {
    const current = this.active
    if (!current || e.target.closest('button,input,select,dialog,[data-act],[data-ui]')) return null
    if (current.fleet && !e.target.closest('.fSceneInput')) return null
    return current
  }
  get changed() {
    const { yaw, tilt, zoom } = this.pose
    return !!yaw || !!tilt || zoom !== 1 || !!this.lens
  }
  refresh() {
    const active = this.game.querySelector('[data-ui="camera"]')
    if (!active) return
    active.setAttribute('aria-pressed', String(this.free))
    active.querySelector('span').textContent = this.free ? '退出' : '视角'
    active.setAttribute('aria-label', this.free ? '退出自由视角' : '自由视角')
    this.game.querySelector('[data-ui="recenter"]').hidden = !this.changed && !this.free
    const btn = this.game.querySelector('[data-ui="lens"]')
    if (btn) {
      btn.hidden = !this.free
      btn.querySelector('span').textContent = angles[this.lens]
      btn.setAttribute('aria-label', '切换镜头，当前' + angles[this.lens])
    }
    this.game.classList.toggle('freeCamera', this.free)
  }
  set({ yaw, tilt, zoom, lens = this.lens }) {
    this.lens = lens
    const wasChanged = this.changed
    this.pose = { yaw: yaw % tau, tilt: clamp(tilt, -0.47, 0.72), zoom: clamp(zoom, 0.58, 1.58) }
    if (this.changed !== wasChanged) this.refresh()
  }
  reset() {
    this.release()
    this.pose = neutral()
    this.lens = 0
    this.free = false
    this.refresh()
  }
  cycle() {
    const current = this.active
    if (!current || current.hunt) return
    if (current.phase === 'stop') return notice('发车后可切换跟车镜头，在车站拖动旋转视角', 1500)
    this.release()
    this.pose = neutral()
    this.lens = (this.lens + 1) % angles.length
    this.refresh()
    const label = angles[this.lens] + '镜头 · Z 回正'
    if (current.fleet) current.toast(label)
    else notice(label, 1400)
  }
  toggle() {
    const current = this.active
    if (!current) return
    this.release()
    current.release()
    this.free = !this.free
    this.refresh()
    const help = matchMedia('(pointer:coarse)').matches
      ? '拖动旋转 · 双指缩放 · 点退出恢复瞄准'
      : '拖动旋转 · 滚轮缩放 · Z 回正'
    const msg = this.free ? help : '已恢复瞄准'
    if (current.fleet) current.toast(msg)
    else notice(msg, 1600)
  }
  key(e, code) {
    if (!this.active || e.target.matches('input,select,textarea') || e.altKey || e.ctrlKey || e.metaKey)
      return false
    if (code === 'KeyH' && !this.active.hunt) {
      if (!e.repeat) this.cycle()
    } else if (code === 'KeyZ') this.reset()
    else if (code === 'KeyX' || (code === 'Escape' && this.free)) {
      if (!e.repeat) this.toggle()
    } else {
      const pose = { ...this.pose }
      if (code === 'ArrowLeft') pose.yaw -= 0.15
      else if (code === 'ArrowRight') pose.yaw += 0.15
      else if (code === 'ArrowUp') pose.tilt += 0.09
      else if (code === 'ArrowDown') pose.tilt -= 0.09
      else if (code === 'Equal' || code === 'NumpadAdd') pose.zoom /= 1.12
      else if (code === 'Minus' || code === 'NumpadSubtract') pose.zoom *= 1.12
      else return false
      this.set(pose)
    }
    e.preventDefault()
    return true
  }
  aim(view, cars, x, y, z, dx, dy, dz, heightFraction) {
    let pose = this.pose
    // Close tracking is optional. Restore the wide frame automatically at
    // stations, where the three platform pickups need to remain reachable.
    if (this.lens && this.getCurrent()?.phase !== 'stop') {
      const narrow = view.camera.aspect < 1
      if (this.lens === 1) {
        const yaw = 1.19 + pose.yaw,
          pitch = clamp(0.36 + pose.tilt, 0.22, 1.37)
        const length = Math.max(14.5, 10 / Math.min(1, view.camera.aspect)) * pose.zoom
        view.scene.fog.density = 0.013
        view.aim(
          (cars - 1) * 2.34,
          2,
          0,
          length * Math.sin(yaw) * Math.cos(pitch),
          length * Math.sin(pitch),
          length * Math.cos(yaw) * Math.cos(pitch),
        )
        return
      }
      const top = this.lens === 2
      const clock = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : view.clock
      const angle = (narrow ? Math.PI / 2 : 0) + (top ? 0 : 0.46 * Math.sin(clock * 0.49))
      const pitch = top ? 1.48 : 0.56 + 0.19 * Math.sin(clock * 0.68)
      pose = {
        ...pose,
        overhead: top,
        yaw: angle - Math.atan2(dx, dz) + pose.yaw,
        tilt: pitch - Math.atan2(dy, Math.hypot(dx, dz)) + pose.tilt,
        zoom: pose.zoom * (top ? 1 : 0.86),
      }
    }
    const offsets = orbitVector(dx, dy, dz, pose, view.camera.aspect, cars, heightFraction)
    // Keep atmospheric haze behind the train as the framing backs up.
    view.scene.fog.density = Math.min(0.015, 0.5 / Math.hypot(...offsets))
    view.aim(x, y, z, ...offsets)
  }
  start(e) {
    const current = this.scene(e)
    if (!current || (!this.free && e.pointerType !== 'touch' && e.button === 0)) return
    e.preventDefault()
    e.stopImmediatePropagation()
    audio.unlock()
    this.game.setPointerCapture(e.pointerId)
    this.points.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (this.points.size === 1) {
      this.pointer = {
        first: e,
        current,
        phase: current.phase,
        moved: false,
        aiming: false,
        orbit: this.free || e.button !== 0,
      }
      // A quick tap is delivered on release. Defer a long press briefly so
      // the first finger of a pinch cannot shoot, loot or change targets.
      if (!current.fleet && !this.pointer.orbit && current.phase === 'run')
        this.delay = setTimeout(() => this.beginAim(), 100)
    } else {
      clearTimeout(this.delay)
      current.release()
      this.pointer.orbit = this.pointer.multi = true
    }
    this.origin = { ...this.pose, ...gesture(this.points.values()) }
  }
  beginAim() {
    const p = this.pointer
    if (!p || p.orbit || p.aiming || p.current !== this.active || p.current.phase !== p.phase) return
    p.aiming = true
    p.current.pointer('start', p.first)
  }
  move(e) {
    const point = this.points.get(e.pointerId)
    if (!point) return
    e.stopImmediatePropagation()
    point.x = e.clientX
    point.y = e.clientY
    const p = this.pointer
    if (this.active !== p.current) return this.release()
    const a = this.origin
    const b = gesture(this.points.values())
    if (Math.hypot(b.x - a.x, b.y - a.y) > 5) p.moved = true
    if (!p.orbit) {
      if (!p.current.fleet && p.aiming && p.phase === p.current.phase) p.current.pointer('move', e)
      return
    }
    if ((p.multi && this.points.size < 2) || (!p.multi && !p.moved)) return
    this.set({
      yaw: a.yaw - ((b.x - a.x) * Math.PI) / Math.min(650, this.game.clientWidth * 0.8),
      tilt: a.tilt + ((b.y - a.y) * 2) / this.game.clientHeight,
      zoom: (a.zoom * a.distance) / b.distance,
    })
  }
  end(e) {
    if (!this.points.has(e.pointerId)) return
    e.stopImmediatePropagation()
    clearTimeout(this.delay)
    this.points.delete(e.pointerId)
    if (this.points.size) return
    const p = this.pointer
    const current = p.current
    if (current === this.active && current.phase === p.phase && e.type === 'pointerup' && !p.multi) {
      if (!p.orbit && current.fleet) {
        if (!p.moved) current.focusEnemy(e.clientX, e.clientY)
      } else if (!p.orbit && (!p.moved || current.phase === 'run')) {
        this.beginAim()
      } else if (!this.free && p.first.button === 2 && !p.moved && !current.fleet) {
        current.action('shock', true)
      }
    }
    if (p.aiming) current.pointer('end', e)
    this.pointer = null
  }
  release() {
    clearTimeout(this.delay)
    if (this.pointer?.aiming) this.pointer.current.release()
    this.points.clear()
    this.pointer = null
  }
  snapshot() {
    return { ...this.pose, free: this.free, fingers: this.points.size }
  }
}
