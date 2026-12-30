import { arrangeModels, spot } from './dormModels.js'
import { Batch, group, clamp, PI } from './scene.js'
import { passengerModel, animatePerson } from './fleetDolls.js'
import { decorate, interiorLights } from './fleetInteriors.js'
import { company } from './fleetActivities.js'

// Unlike battle construction, a room only exists while visiting the car.
// The sky strip and lamp sprites own their materials. The mesh materials
// made by Batch, and the radial sprite texture, are shared across scenes.
export class Cabin {
  constructor(view, s, room, still) {
    this.view = view
    this.room = room
    this.still = still
    this.root = group(view.scene)
    this.light = interiorLights[room]
    this.props = decorate(room, this.root, s)
    this.yaw = 0.109
    this.near = false
    this.time = 0
    this.focus = 0
    this.timer = 0
    this.points = []
    this.people = []
    this.shadows = group(this.root)
    this.props.places.forEach(([x, y, z], j) => {
      const shade = new Batch()
      shade.shade(x, z, 0.778, 0.403, y + (room === 1 ? 0.482 : room === 0 && j !== 2 ? 0.442 : 0.079), 0.42)
      this.shadows.add(shade.build())
    })
  }
  // An invitation usually changes just one seat. Keep the lamp sprites,
  // scrolling panorama and other passengers' animations and camera in place.
  bind(s, design) {
    if (this.room === 1) arrangeModels(this, s.home.room)
    if (Boolean(this.design) !== Boolean(design)) this.resize()
    this.design = design
    this.shadows.visible = !design || design.people
    this.people = company(s, this.room).map((id, j) => {
      const prior = this.people[j]
      if (prior?.id === id) return prior
      prior?.dispose()
      const [x, y, z, task, turn] = this.props.places[j]
      const a = passengerModel(this.root, id, task)
      a.root.position.set(x, y, z)
      a.baseY = y
      a.turn = turn
      a.home = x
      return a
    })
    this.points = []
    for (const a of this.people) a.root.visible = this.shadows.visible
    this.floor = document.querySelector(design ? '.dmStage' : '.vFloor')
    this.tags = document.querySelector('.vSeatTags')
    this.bounds = null
    this.zoomLabel()
  }
  resize() {
    this.bounds = null
    this.dist = undefined
  }
  zoomLabel() {
    const button = document.querySelector('[data-f=zoomCab]')
    button?.setAttribute('aria-pressed', String(this.near))
    if (button) button.querySelector('span').textContent = this.near ? '看全景' : '看近些'
  }
  rotate(n) {
    this.yaw = clamp(this.yaw + n * 0.22, -0.5, 0.5)
  }
  zoom() {
    this.near = !this.near
    this.zoomLabel()
  }
  attend(id) {
    const a = this.people.find((p) => p.id === id)
    if (a) this.focus = a.home
  }
  greet(id, prize = false) {
    const who = this.people.find((p) => p.id === id)
    if (!who) return
    this.focus = who.home
    who.hello = 1.6
    who.emotion = prize ? 'joy' : 'wave'
    if (prize && !this.still) {
      const p = who.root.position
      this.view.burst(p.x, p.y + 2.55, p.z, 0xffcf5a, 20, 0.892)
      this.view.wave(p.x, p.y + 0.557, p.z, 0xffea8a, 0.883, 0.58)
    }
  }
  pick(x, y) {
    let best = 75,
      chosen
    for (const p of this.points) {
      const d = Math.hypot(p.x - x, p.y - y)
      if (d < best) {
        best = d
        chosen = p.id
      }
    }
    return chosen
  }
  aim(dt) {
    const v = this.view
    if (!this.bounds) {
      const r = (this.bounds = this.floor.getBoundingClientRect())
      this.origin = this.tags.getBoundingClientRect()
      v.camera.setViewOffset(v.w, v.h, (v.w - r.width) / 2 - r.left, (v.h - r.height) / 2 - r.top, v.w, v.h)
    }
    const r = this.bounds,
      w = Math.max(60, r.width),
      h = Math.max(60, r.height)
    const f = v.h / (2 * Math.tan(PI / 9)),
      a = this.design ? 0.018 : this.yaw
    const base = this.design ? Math.max(11.97 / w, 6.53 / h) : Math.max(11.97 / w, 6.84 / h)
    const zoom = this.near && !this.design ? Math.max(5.55 / w, 4.23 / h) : base
    const dist = Math.max(8, zoom * f)
    const target = this.near && !this.design ? this.focus * 0.84 : 0
    const smooth = this.still ? 1 : 1 - Math.exp(-dt * 9.12)
    this.x = this.x === undefined ? target : this.x + (target - this.x) * smooth
    this.dist = this.dist === undefined ? dist : this.dist + (dist - this.dist) * smooth
    this.pan = this.pan === undefined ? a : this.pan + (a - this.pan) * smooth
    const pitch = this.design ? 0.41 : this.near ? 0.214 : 0.277
    const len = Math.cos(pitch) * this.dist
    v.aim(
      this.x,
      this.design ? 1.68 : this.near ? 1.435 : 1.58,
      0,
      Math.sin(this.pan) * len,
      this.dist * Math.sin(pitch),
      Math.cos(this.pan) * len,
    )
  }
  draw(dt) {
    const v = this.view,
      still = this.still
    this.time += dt
    const t = still ? 0 : this.time
    this.aim(dt)
    this.props.map.offset.x = (t * (this.room === 1 ? 0.021 : 0.033)) % 1
    this.props.fan.rotation.z = t * 1.25
    this.props.benches.forEach((mount, i) => {
      mount.yaw.rotation.y = -0.35 + 0.37 * Math.sin(t * 1.95 + i * 2.7)
      mount.pitch.rotation.z = 0.127 + 0.144 * Math.cos(t * 2.23 + i)
    })
    if (this.furniture) for (const m of this.furniture) m?.animate?.(t)
    if (this.design) this.drawPlacement()

    if (this.props.charm) this.props.charm.rotation.z = Math.sin(t * 2.39) * 0.072
    this.timer -= dt
    if (!still && this.timer <= 0) {
      this.timer = 0.186
      if (this.room === 0) {
        v.particle(2.447, 1.63, 0.546, 0.12, 0.756, 0, 0xffecc9, 0.094, 1.11, 0, true)
        v.particle(0.093, 1.385, 0.546, -0.09, 0.49, 0.01, 0xffeed9, 0.063, 0.76, 0, true)
      }
      if (this.room === 2) {
        for (const a of this.people.slice(0, 2)) {
          if (Math.sin((t + a.id * 1.345) * 5.2) > 0.4 && !a.hello)
            v.burst(a.home + 0.375, 1.09, 0.524, 0xffaf39, 4, 0.563)
        }
      }
    }
    this.points = []
    this.people.forEach((a, i) => {
      a.detail(v.grade.level>0 && !this.design && (this.near || v.grade.level===3))
      animatePerson(a, t, dt, still, this.pan)
      const { x, y, z } = a.root.position,
        tag = this.tags.children[i]
      const p =
        a.action === 'nap' && !a.hello ? v.project(a.home - 0.64, 1.77, z) : v.project(x, y + 1.317, z)
      this.points.push({ ...p, id: a.id })
      if (this.design) return
      // Anchor labels to the seats, never to the moving feet. Keep all three
      // names accessible when zooming far enough to crop the other seats.
      const q = v.project(a.home, 0.3, z + 1.075)
      const center = this.origin.width / 2
      const bottom = this.bounds.bottom - this.origin.top
      const row = this.near || this.bounds.height < 172
      const left = row ? center + Math.sign(a.home) * Math.min(center * 0.59, 112) : q.x - this.origin.left
      const top = this.near ? bottom - 25 : q.y - this.origin.top
      tag.style.left = Math.round(clamp(left, 31, this.origin.width - 31)) + 'px'
      tag.style.top = Math.round(clamp(top, this.bounds.top - this.origin.top + 22, bottom - 18)) + 'px'
    })
    v.update(dt)
    v.draw(dt)
  }
  drawPlacement() {
    const nodes = this.floor.querySelectorAll('[data-f="dmSpot"]')
    nodes.forEach((node, i) => {
      const [x, y, z, scale] = spot(i)
      const p = this.view.project(x, y + 0.46 * scale, z)
      const point = this.view.project(x + 0.46, y + 0.46 * scale, z)
      const d = Math.min(65, Math.max(22, Math.round((point.x - p.x) * 2)))
      node.style.left = Math.round(p.x - this.bounds.left) + 'px'
      node.style.top = Math.round(p.y - this.bounds.top) + 'px'
      node.style.width = node.style.height = d + 'px'
    })
  }
  destroy() {
    this.root.removeFromParent()
    for(const actor of this.people)actor.dispose()
    this.root.traverse((m) => {
      if (m.isSprite) m.material.dispose()
      else m.geometry?.dispose()
    })
    this.props.map.dispose()
    this.props.material.dispose()
  }
}
