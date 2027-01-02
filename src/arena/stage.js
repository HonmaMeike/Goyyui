import { celestial } from '../cataclysm/fireworks.js'
import { T, View, PI, vec, clamp, mix } from '../scene.js'
import { engineTrain } from './formation.js'
import { framing, radius, parallelFrame } from './track.js'
import { caldera } from './caldera.js'
import { bridge, seaZ } from './bridge.js'
import { salvos } from './salvos.js'
import { types } from './catalog.js'

const project = (v, p) => v.project(p.x, p.y, p.z)
export class ArenaStage {
  constructor(match, honor = 0, view = new View()) {
    this.match = match
    this.view = view
    this.honor = honor
    this.ring = match.ring
    this.high = false
    this.yaw = 0
    this.pitch = 0
    this.zoom = 1
    this.lens = 0
    this.t = match.t
    this.view.renderer.shadowMap.enabled = false
    this.world = this.ring ? caldera(view) : bridge(view, match.ticket.mode === 'peak')
    if (!this.ring && view.scene.fog) view.scene.fog.density *= Math.min(1, 5 / this.match.us.hp.length)
    this.deck = match.sides.map((u) => engineTrain(view.scene, u.p, this.ring, u.slot, u.slot ? 0 : honor))
    this.effects = salvos(view)
    this.core = vec()
    this.target = (side, id) => (this.ring ? this.core : this.deck[1 - side].cars[id].spot)
    this.flash = new T.PointLight(0xffcc78, 0, 12, 1.59)
    view.scene.add(this.flash)
    this.origin = vec()
    this.bounds = { top: 0, bottom: 0 }
    if (match.drive)
      view.ordnance.extraFx = (g) => {
        const cast = match.drive.cast,
          origin = this.deck[0].cars[0]
        if (cast) {
          celestial(
            g,
            cast.k,
            cast.age,
            origin.tip,
            this.core,
            origin.spot,
            g.reduced || view.preferences?.sparks === false,
          )
          if (!g.reduced) g.pixel.ultimate(cast.k, cast.age, origin.spot, this.core)
        }
      }
    this.ships(0)
  }
  reset() {
    this.yaw = 0
    this.pitch = 0
    this.zoom = 1
    this.high = false
  }
  ships(dt) {
    const { view, world, ring, deck, match: m, t } = this
    const soft = view.ordnance.reduced
    if (ring) {
      const f = m.forge
      world.update({
        t,
        travel: f.travel * (soft ? 0.311 : 1),
        open: clamp(Math.min(2.7 - f.open, f.open) * 4, 0, 1),
        attack: f.attack % 3,
        warning: f.warn,
        remaining: f.remaining,
        impact: soft ? 0 : f.flash * 2,
        soft,
      })
      world.found.eye.getWorldPosition(this.core)
    } else {
      world(t, t * (soft ? 4.7 : 16.9))
      deck[0].convoy.position.set(0, 0.192, 0)
      deck[1].convoy.position.set(soft ? 0 : Math.sin(t * 0.541) * 0.845, 0.192, seaZ)
    }
    this.view.odometer = ring ? m.forge.travel * radius * (soft ? 0.311 : 1) : t * (soft ? 4.7 : 16.9)
    for (const train of deck) train.align()
    for (const u of m.sides) {
      deck[u.slot].face(
        dt,
        t,
        (i) => this.target(u.slot, !i && u.shot && u.shot.age < 2 ? u.shot.id : u.focus),
        u.hp,
        u.shot,
        soft,
      )
    }
  }
  handle(name, x) {
    const { view, match: m, effects, deck } = this
    const unit = m.sides[x.side],
      cars = deck[x.side]?.cars
    const tone = unit && types[unit.p.head].beam
    if (name === 'overload') {
      if (!x.index) {
        const c = types[x.k].beam
        this.flash.color.setHex(c)
        this.flash.position.copy(this.core)
        this.flash.intensity = 73
        effects.addEvent('blast', this.core, c, 1.47, m.t, x.k)
        view.kick(0.249)
      }
    } else if (name === 'launch') {
      const muzzle = cars[0].tip
      this.flash.color.setHex(tone)
      this.flash.position.copy(muzzle)
      this.flash.intensity = 37
      if (!x.side) view.kick(0.136)
    } else if (name === 'aux') {
      const c = cars[x.index]
      const turret = c.towers?.get(x.key)
      if (turret) {
        turret.last = m.t
        const ports = turret.ports?.map((port) => port.getWorldPosition(vec()))
        const tip = ports?.length
          ? ports[(turret.fired || 0) % ports.length]
          : turret.muzzle.getWorldPosition(vec())
        turret.fired = (turret.fired || 0) + 1
        view.ordnance.fire(
          x.gun,
          tip,
          [this.target(x.side, x.id)],
          undefined,
          x.mod,
          0,
          x.route,
          x.tier,
          ports,
        )
      } else {
        c.recoil = 1
        view.ordnance.fire(x.gun, c.tip, [this.target(x.side, x.id)])
      }
    } else if (name === 'hit') {
      if (!this.ring) deck[1 - x.side].cars[x.id].hit = 0.73
      if (x.type === 'aux' || x.chain)
        effects.addEvent('spark', this.target(x.side, x.id), x.chain ? 0xffda61 : 0x9becff, 0.98, m.t)
    } else if (name === 'impact') {
      this.flash.color.setHex(tone)
      this.flash.position.copy(this.target(x.side, x.id))
      this.flash.intensity = 58
      effects.addEvent('blast', this.target(x.side, x.id), tone, 1.08, m.t, x.k)
      view.kick(0.153)
    } else if (name === 'wreck') {
      effects.addEvent('wreck', cars[x.id].spot, 0xff8128, 1.39, m.t)
      view.kick(0.291)
    } else if (name === 'dodge') {
      effects.addEvent('blast', vec(-3.26, 0.86, radius - 0.2), 0xff6422, 1.37, m.t, 4)
    } else if (name === 'hurt') {
      cars[x.id].hit = 1
      effects.addEvent('blast', cars[x.id].spot, 0xff481a, 1.32, m.t, 4)
      view.kick(0.316)
    } else if (name === 'heal') {
      effects.addEvent('spark', cars[x.id].spot, 0x44ffac, 1.62, m.t)
    }
  }
  project(id, side = 1) {
    if (this.ring && side === 1) return project(this.view, this.core)
    return project(this.view, this.deck[side].cars[id].spot)
  }
  adjust(dt) {
    const { view, ring, bounds } = this
    const soft = view.ordnance.reduced,
      { w, h, camera } = view
    this.lens = mix(this.lens, Number(this.high), soft || !dt ? 1 : 1 - Math.exp(-dt * 7))
    const { top, bottom } = bounds,
      portrait = clamp((h / w - 0.78) / 0.81, 0, 1)
    const tilt = this.pitch + this.lens * (ring ? 0.545 : 0.542)
    const pitch = clamp((ring ? 0.427 + 0.22 * portrait : 0.531 + 0.185 * portrait) + tilt, 0.223, 1.437)
    const length = this.deck[0].cars.length
    const along = clamp((h / w - 0.94) / 0.33, 0, 1) * clamp((length - 3) / 2, 0, 1)
    const angle = this.yaw + (ring ? -0.046 : 0.109 * (1 - portrait) + along * 1.48)
    const f = this.match.forge
    const wind =
      ring && !soft && f.attack % 3 !== 2
        ? clamp(Math.min((2.23 - f.remaining) * 1.72, f.remaining * 2.33), 0, 1)
        : 0
    const frame = ring
      ? framing(w, h, top, bottom, pitch, this.zoom, wind, this.lens)
      : parallelFrame(length, w, h, top, bottom, angle, pitch)
    const distance = frame.distance
    const height = ring ? 0 : 1.956
    const center = ring ? 0 : seaZ / 2
    const span = ring ? frame.span : frame.span * this.zoom
    const q = Math.cos(pitch) * distance
    const shake = soft ? 0 : view.shake * 0.733
    camera.fov = (2 * Math.atan(span) * 180) / PI
    camera.near = ring ? Math.max(1, distance - radius - 4.12) : 1
    camera.position.set(
      q * Math.sin(angle),
      distance * Math.sin(pitch) + height,
      center + q * Math.cos(angle),
    )
    camera.lookAt(shake * Math.cos(63 * this.t), height + shake * Math.sin(39 * this.t), center)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = frame.offset
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
  }
  tick(dt) {
    this.t = this.match.t
    this.flash.intensity *= Math.exp(-dt * 7)
    this.view.update(dt)
  }
  draw(dt) {
    this.adjust(dt)
    this.ships(dt)
    this.effects.draw(this.match, this.deck, this.target, this.world, this.t, this.honor)
    this.view.draw(dt)
  }
  resize() {
    this.view.resize()
  }
  destroy() {
    this.view.destroy()
  }
}
