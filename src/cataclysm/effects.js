import { vec } from '../scene.js'
import { audio } from '../audio.js'
import { types } from '../arena/catalog.js'
import { activeLinks } from './links.js'
import { warning } from './siege.js'
import { impactPoint } from './puppet.js'
import { giants } from './catalog.js'
import { ribbon, flares, at, celestial } from './fireworks.js'
import { bossArt } from './strikes.js'
import { stageWeapon, debris, wind } from './artillery.js'

const { sin } = Math
const warm = 0xffbf49,
  blue = 0x60ecff,
  red = 0xff4b27,
  white = 0xfff7cc

// Use the existing instanced ordnance and shader batches. There is no
// new render pass per drone, spark, javelin or hanging piece of armour.
export class StormFx {
  constructor(w) {
    this.w = w
    this.rows = []
    this.paint = (g) => this.overlay(g)
  }
  clear() {
    this.w.view.ordnance.extraFx = null
    this.rows.length = 0
    this.cast = null
    this.until = 0
    this.current = null
    this.b = null
    this.links = []
    this.train = null
    for (const p of this.arm?.rails || []) p.visible = false
    this.arm = null
  }
  add(kind, from, ink, duration, extra = {}) {
    this.rows.push({ kind, from: vec().copy(from), ink, age: 0, duration, ...extra })
    if (this.rows.length > 22) this.rows.shift()
  }
  event(key, data, b) {
    if (!b) return
    const w = this.w,
      v = w.view
    const home = w.cars[0]?.root.localToWorld(vec(0, 2, 0)) || vec(0, 2, 0)
    const hit = (e) => impactPoint(w, e) || home
    const g = w.giant
    if (key === 'giant') {
      audio.fx('roar' + data.id)
      audio.fx('storm', { pitch: 0.76, level: 0.56 })
      v.kick(0.21)
      v.wave(0, 0.29, -6, data.def.color, 9.4, 1.4)
    } else if (key === 'siren') {
      audio.fx('warning' + data.attack, { pitch: 0.86 + data.id * 0.047 })
    } else if (key === 'cataclysm') {
      const { id, i, n, e } = data
      const c = giants[id].color
      const p = g?.points[i] || e
      const to = vec((e.goal || 0) + n * 1.27, 1.9, b.dashAt >= b.time - 1.1 ? 2.9 : 0)
      this.add('strike', p, c, 0.88, { id, i, n, to })
      if (g) g.hit = 1
      // Multi-hit attacks have a single timed recording. Retriggering at
      // each hit would accidentally play up to four copies on top of it.
      if (!n) audio.fx('siege' + id + i, { pitch: b.s.speed === 2 ? 1.21 : 1 })
      v.kick(0.16)
      v.burst(to.x, to.y, to.z, c, 12)
    } else if (key === 'gate') {
      audio.fx('guard', { pitch: 0.74 })
      v.wave(data.e.x, 1.94, data.e.z, 0xe38bff, 7.7, 0.88)
    } else if (key === 'shatter') {
      const p = g?.points[2] ?? data.g.e
      this.add('flare', p, data.counter ? blue : 0xf2aafd, 0.84)
      v.wave(p.x, p.y, p.z, blue, 6.42, 0.68)
      audio.fx('destroy', { pitch: 1.33, level: 0.73 })
    } else if (key === 'enrage') {
      this.add('rift', data.e, red, 1.57)
      v.kick(0.29)
      audio.fx('warning2', { pitch: 0.76 })
    } else if (key === 'sever' || (key === 'kill' && data.giant !== undefined)) {
      const loss = key === 'kill'
      if (loss && b.siege.fleeing) return
      const p = loss ? data : g?.points[data.i] || data.g.e
      const c = b.siege.def.color
      this.add('debris', p, c, 1.44)
      v.burst(p.x, p.y, p.z, 0xffb943, loss ? 72 : 36, 1.83)
      v.wave(p.x, p.y, p.z, c, loss ? 11 : 6, 0.79, 0.047)
      audio.fx('scrap', { pitch: 0.77 })
      audio.fx(loss ? 'boom' : 'impact2', { pitch: loss ? 0.69 : 0.86 })
      v.kick(loss ? 0.42 : 0.23)
    } else if (key === 'awaken') {
      audio.cannon('wind', data.k, { pitch: 0.74 })
      audio.fx('surge' + data.k)
    } else if (key === 'awakenReady') {
      audio.fx('latched', { pitch: 1.27 })
    } else if (key === 'overload') {
      const p = hit(data.target),
        c = types[data.k].beam
      if (!data.index || data.k !== 5) {
        this.add('flare', p, c, 0.85)
        v.wave(p.x, p.y, p.z, c, 5.65, 0.72)
        v.kick(data.index ? 0.13 : 0.31)
        v.burst(p.x, p.y, p.z, c, 22, 1.28)
        audio.cannon('impact', data.k, { pitch: 0.84, level: data.index ? 0.47 : 1 })
      } else if (data.index % 3 === 0) audio.fx('gun-swarm', { pitch: 1.44, level: 0.43 })
    } else if (key === 'couple') {
      if (data.target) this.add('spark', hit(data.target), data.key === 'scan' ? blue : warm, 0.52)
      else this.add('mend', home, 0x6affcc, 0.84)
    } else if (key === 'returnFire') this.add('bolt', home, 0xffde9b, 0.36, { to: vec().copy(hit(data)) })
    else if (key === 'relic') {
      this.add(data === 'phoenix' ? 'debris' : 'mend', home, data === 'phoenix' ? warm : blue, 0.87)
      audio.fx(data === 'phoenix' ? 'revive' : 'guard')
    } else if (key === 'vortex') this.add('rift', hit(data), 0xc590ff, 1.32)
    else if (key === 'drift') {
      this.add('rush', home, data.perfect ? blue : warm, 0.87)
      audio.fx('boost', { pitch: 1.21 })
      if (data.perfect) audio.fx('dodge', { level: 0.88 })
    }
  }
  draw(b, dt) {
    const w = this.w
    if (this.current !== b.drive) {
      this.rows = this.current ? [] : this.rows
      this.current = b.drive
      this.cast = null
    }
    if (this.train !== w.cars || this.lastKit !== b.kit) {
      this.train = w.cars
      this.lastKit = b.kit
      this.links = activeLinks(b.s.cars, b.disabled)
    }
    this.b = b
    this.rows = this.rows.filter((r) => (r.age += dt) < r.duration)
    const c = b.drive.cast
    if (c && c !== this.cast) {
      this.cast = c
      this.sounded = false
    }
    const arm = (this.arm = w.cars[0]?.main)
    w.view.ordnance.extraFx = this.paint
    this.home = w.cars[0]?.root.localToWorld(vec(0, 2, 0)) || vec(0, 2, 0)
    if (this.cast) {
      const k = this.cast.k
      this.age = c ? c.age : this.age + dt
      if (this.age >= 3.18 || (this.age >= 2.58 && k !== 3)) {
        this.cast = null
      } else {
        if (!this.sounded && this.age > 0.44) {
          this.sounded = true
          audio.cannon('launch', k, { pitch: 0.82 })
        }
        this.target = vec().copy(impactPoint(w, this.cast.target))
        this.tip = arm ? stageWeapon(arm, this.age, this.target) : this.home
      }
    }
    if (!this.cast && arm?.rails) for (const p of arm.rails) p.visible = false
  }
  overlay(g) {
    const { w, b, home } = this
    if (!b) return
    const lean = g.reduced || !b.s.tempest.fx.sparks
    const light = lean || !b.s.tempest.fx.cinema
    const warn = warning(b)
    if (warn) wind(g, b, warn, w.giant?.points[warn.attack] ?? warn.e, lean)
    const sg = b.siege
    if (w.giant && sg?.e.hp > 0 && sg.intro <= 0) {
      const p = w.giant.points[sg.aim]
      g.field.plate(7, p, sg.stun ? warm : blue, 0.94, 0.94, 0.9, 1, 0)
      for (let i = 0; i < 2; i++) {
        if (sg.parts[i].hp > 0 && i !== sg.aim) {
          const q = w.giant.points[i]
          g.field.plate(1, q, 0xffbb5c, 0.53, 0.53, 0.99, 0, b.time * 0.07)
        }
      }
      if (sg.locked) {
        const q = w.giant.points[2]
        g.field.plate(5, q, 0xf89aff, 6, 6, 0.93, 0.47, 0)
        if (!lean) {
          const axis = vec(0.13, 0.1, 1).normalize()
          for (const sign of [-1, 1]) {
            const spin = sign * b.time * 1.37
            const rim = at(q, 3.51 * Math.cos(spin), 2.47 * Math.sin(spin), 0.59)
            g.glow(rim, blue, 2.7)
            g.ring(rim, axis, 0xfecbff, 0.63)
          }
        }
      } else if (sg.guard || (sg.reflect > 0 && !lean)) {
        const full = sg.guard > 0
        g.field.plate(
          5,
          w.giant.points[2],
          full ? blue : warm,
          full ? 5.4 : 2.28,
          full ? 5.4 : 2.28,
          full ? 0.9 : sg.reflect * 1.37,
          0.54,
          b.time * 0.036,
        )
      }
    }
    if (this.cast) {
      celestial(g, this.cast.k, this.age, this.tip, this.target, home, light)
      if (!g.reduced) g.pixel.ultimate(this.cast.k, this.age, home, this.target)
    }
    if (!lean) {
      if (b.drive.mirror > 0) g.field.plate(5, home, warm, 3.77, 3.77, 0.63, 0.59, b.time * 0.05)
      for (const { from: i, color } of this.links) {
        if (!w.cars[i + 1]) continue
        for (const z of [-1.24, 1.24]) {
          const start = w.cars[i].root.localToWorld(vec(-1.85, 0.94, z)),
            end = w.cars[i + 1].root.localToWorld(vec(1.85, 0.94, z))
          g.dash(start, end, color, 0.096)
          g.glow(start.lerp(end, (b.time * 1.66) % 1), color, 0.91)
        }
      }
    }
    for (const row of this.rows) {
      const { from: p, ink: c, age: t, kind } = row
      const f = 1 - t / row.duration
      if (kind === 'strike') bossArt(g, row, t, lean)
      else if (lean) g.field.glint(p, c, 1.72 * f, 0.87 * f)
      else if (kind === 'debris') debris(g, row, t, f)
      else if (kind === 'flare') flares(g, p, c, 6.62, 1 - f)
      else if (kind === 'rift') g.field.plate(4, p, c, 3.65, 3.65, f, 1 - f, t)
      else if (kind === 'mend') g.field.disk(5, p, c, 3.27, f, t)
      else if (kind === 'bolt') ribbon(g, p, row.to, c, f * 0.19)
      else if (kind === 'rush')
        for (const s of [-1, 1])
          for (let j = 0; j < 8; j++) {
            const q = at(p, -j * 0.95, 0.69 * sin(j * 1.61), s * (1.85 + t * 3.67))
            g.dash(q, at(q, -7 * f, 0, 0), j % 2 ? white : c, 0.063 * f)
          }
      else if (kind === 'spark') g.field.glint(p, c, 1.83, f)
    }
  }
}
