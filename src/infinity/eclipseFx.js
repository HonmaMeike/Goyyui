import { Vector3 } from 'three'
import { BreakerFx } from '../tide/breakerFx.js'
const { sin, cos, PI, max, min } = Math
const red = 0xff3513,
  gold = 0xff9218,
  sun = 0xfff6bd,
  blue = 0x57eaff
const p = new Vector3(),
  q = new Vector3(),
  target = new Vector3(),
  anchor = new Vector3()
const sat = (x) => max(0, min(1, x))
export class EclipseFx extends BreakerFx {
  draw(art, g, t, charge) {
    const { view: v, still } = art.world
    this.reduced = still || v.powerSave || v.preferences?.sparks === false
    this.begin(v.camera)
    const { core, release } = art
    anchor.set(core.x, 0.11, core.z - 1.85)
    this.halo(anchor, 7.6, 4.6, 0x100617, 0.79 * (1 - sat(g.fall || 0)), true)
    if (g.dead) {
      this.collapse(art, g.fall)
      this.end()
      return
    }
    const size = 1.83 + charge
    this.halo(core, size, size, red, -0.26 - 0.42 * charge)
    this.halo(core, 2.9 + charge * 2, 0.155, sun, -0.43 - 0.36 * charge)
    for (const from of art.nozzles) this.halo(from, 1.5, 1.5, red, -0.52)
    if (!this.reduced) this.exhaust(art, t)
    if (!still && v.preferences?.cinema !== false && g.age < 1.56) {
      const u = sat((g.age - 0.45) / 1.11)
      this.ring(core, 1 + 9 * u, 0.28 * (1 - u), gold, u - 1)
      this.halo(core, 8, 0.47, sun, -sin(u * PI))
    }
    if (art.drive > 0 && art.drive < 1 && !still) {
      this.ring(core, 2 + art.drive * 6, 0.24, gold, art.drive - 1)
      this.halo(core, 7.8, 0.45, sun, -sin(PI * art.drive))
    }
    if (g.stun > 0) {
      this.ring(core, 1.51, 0.07, blue, sat(g.stun * 4), 1, false, t, 4)
      for (let i = 0; i < 2; i++) this.arc(core, art.nozzles[i], t, blue, sat(g.stun * 3))
    }
    if (g.attack) this.warning(art, g.attack.type, t, charge)
    this.mines(art, g.attack?.type === 'mines', t, charge)
    if (release) {
      const { type, age } = release
      if (type === 'beam') this.sweep(core, age)
      if (type === 'nova') this.nova(core, age)
      if (type === 'stop') {
        this.ring(core, 1 + age * 6, 0.21 * (1 - sat(age)), blue, sat(1 - age))
        this.explode(core, age / 0.8, 2.18)
      }
    }
    this.end()
  }
  // The hot wake trails behind the floating engine as the train moves.
  exhaust(art, t) {
    const n = this.lite ? 8 : 18
    for (let j = 0; j < 2; j++) {
      anchor.set(j ? 0.91 : -0.91, -2.49, -1.5).applyMatrix4(art.model.body.matrixWorld)
      p.copy(anchor)
      p.y -= 1.06
      this.halo(p, 1.12, 2.7, red, -0.5 - 0.23 * art.drive)
      for (let i = 0; i < n; i++) {
        const u = (t * (1.12 + (i % 3) * 0.16) + i * 0.618 + j * 0.49) % 1
        p.copy(anchor)
        p.x += sin(i * 4.2) * (0.35 + u) - u * u * 1.29
        p.y -= u * (2.44 + (i % 3))
        p.z += 0.66 * cos(i * 2)
        q.copy(p)
        q.y -= 0.31 + 0.11 * (i % 4)
        q.x -= 0.36 * u
        this.line(p, q, 0.034, gold, -sin(u * PI), 0)
      }
    }
  }
  arc(from, to, t, tint, strength) {
    p.copy(from)
    for (let i = 1; i <= 9; i++) {
      q.lerpVectors(from, to, i / 9)
      const r = sin((PI * i) / 9) * 0.34
      q.x += r * cos(i * 3.7 + t * 24)
      q.y += r * sin(i * 1.9 + t * 19)
      this.line(p, q, 0.045, tint, -strength)
      p.copy(q)
    }
  }
  warning(art, type, t, u) {
    const { core, nozzles } = art
    const pulse = 0.69 + 0.24 * sin(t * (u > 0.75 ? 19 : 9))
    const r = 1.66 + 1.48 * (1 - u)
    this.ring(core, r, 0.09, red, 0.91, 1, false, PI / 2, 4)
    this.ring(core, r + 0.09, 0.12, sun, -1, u, false, PI / 2)
    for (const from of nozzles) {
      if (u > 0.33) this.arc(from, core, t, gold, pulse)
      this.halo(from, 1 + u, 1 + u, gold, -pulse)
    }
    if (type === 'beam') {
      p.set(-5.4, 2.56, 0)
      q.set(5.4, 2.56, 0)
      this.line(p, q, 0.055, red, pulse)
      this.line(core, p, 0.028, red, pulse)
      this.line(core, q, 0.028, red, pulse)
    }
    if (type === 'nova') {
      target.set(0, 2.4, 0)
      this.ring(target, 5.4, 0.14, red, pulse, 1, true, t, 4)
      this.ring(target, 5.4 * (1 - u), 0.17, gold, -pulse, 1, true)
      this.halo(core, 5 * u, 5 * u, gold, -u)
    }
    if (this.reduced) return
    for (let i = 0; i < (this.lite ? 12 : 31); i++) {
      const a = i * 2.4 + t,
        f = 1 - ((i * 0.34 + t * 1.57) % 1)
      p.copy(core)
        .addScaledVector(this.right, cos(a) * 5 * f)
        .addScaledVector(this.up, sin(a) * 5 * f)
      q.lerpVectors(p, core, 0.22)
      this.line(p, q, 0.041, gold, -sin(PI * f), 0)
    }
  }
  mines(art, charging, t, u) {
    const { model: m, release } = art
    const launched = !charging && release?.type === 'mines'
    if (!charging && !launched) return
    for (let i = 0; i < 6; i++) {
      const node = m.mines[i],
        level = m.levels[m.nodes.indexOf(node)]
      const f = launched ? max(0, release.age - i * 0.052) / 0.49 : 0
      const s = i % 2 ? 1 : -1,
        index = Math.floor(i / 2)
      target.set(s * (0.92 + index * 1.76), 2.27, 0)
      if (f >= 1) {
        this.explode(target, (f - 1) * 0.97, 1.51)
        continue
      }
      level.z = art.drive
      const from = art.nozzles[i % 2]
      const pos = art.bombs[i]
      // The last wind-up may be skipped by a long frame, or a quality change.
      if (charging || !pos.lengthSq()) {
        const armed = launched ? 1 : sat(u * 3 - index * 0.59)
        node.scale.setScalar(max(0.001, armed))
        pos.copy(from)
        pos.x += s * armed * (0.42 + index * 1.06)
        pos.y += armed * (1.35 + 0.25 * sin(t * 4 + index) - 0.61 * index)
        pos.z += armed * 0.95
      }
      if (charging) {
        this.ring(target, 0.71, 0.091, red, 0.91, 1, true, t, 4)
        this.ring(target, 1.21 - u * 0.58, 0.05, gold, -1, 1, true)
      }
      if (launched) node.scale.setScalar(1)
      p.lerpVectors(pos, target, f)
      p.x += s * sin(PI * f) * (2.34 - index)
      p.y += sin(PI * f) * 2.22
      node.position.copy(p).sub(m.root.position)
      node.rotation.set(2 * t, 0.3, t * 3)
      node.updateMatrixWorld()
      this.halo(p, 1.26, 1.26, red, -0.7)
      if (f > 0) {
        const tail = max(0, f - 0.19)
        q.lerpVectors(pos, target, tail)
        q.x += s * sin(PI * tail) * (2.34 - index)
        q.y += sin(PI * tail) * 2.22
        this.line(p, q, 0.19, gold, -1, 0)
      }
    }
  }
  sweep(core, age) {
    const u = sat(age / 0.77)
    const power = 1 - sat((age - 0.59) / 0.18)
    target.set(10.8 * u - 5.4, 2.47, 0)
    if (power) {
      this.line(core, target, 0.59 * power, red, 0.84, 0.43 * power)
      this.line(core, target, 0.33 * power, gold, -1, 0.19 * power)
      this.line(core, target, 0.13 * power, sun, 1)
      for (let i = 0; i < 8; i++) {
        p.lerpVectors(core, target, i / 8)
        this.halo(p, 1.69, 1.69, red, -0.62 * power)
      }
      this.halo(target, 4.61, 0.42, sun, -power)
    }
    for (let i = 0; i < 5; i++) {
      target.x = -5.4 + 2.7 * i
      this.explode(target, (age - 0.19 * i) / 0.47, 1.66)
    }
  }
  nova(core, age) {
    const u = sat(age / 0.98)
    anchor.copy(core).setY(1.8)
    this.ring(anchor, u * 18, 0.71 * (1 - u), red, 1 - u, 1, true)
    this.ring(anchor, u * 18 + 0.4, 0.23, gold, u - 1, 1, true)
    this.explode(core, u, 5.4)
    for (let i = -1; i <= 1; i++) {
      target.set(i * 3.4, 2.41, 0)
      this.explode(target, (age - 0.32 - 0.08 * Math.abs(i)) / 0.8, 2.03)
    }
  }
  collapse(art, fall) {
    const { core, nozzles } = art
    for (let i = 0; i < 2; i++) this.explode(nozzles[i], (fall - 0.17 * i) / 0.7, 2.5)
    anchor.copy(art.model.root.position)
    const dim = 1 - sat(fall / 0.73)
    if (dim) {
      this.ring(core, dim * 5, 0.14, sun, -1)
      this.halo(core, 8, 0.73, gold, -(1 - dim))
    }
    const u = sat((fall - 0.58) / 1.21)
    if (!u) return
    this.explode(anchor, u, 6.1)
    this.ring(anchor, u * 15, 0.52 * (1 - u), gold, u - 1, 1, true)
    this.ring(anchor, u * 11, 0.17 * (1 - u), sun, u - 1)
    this.halo(anchor, 2.7, 17, sun, -sin(PI * u))
    this.halo(anchor, 15, 0.71, sun, -sin(PI * u))
  }
}
