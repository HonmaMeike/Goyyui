import { Vector3 } from 'three'
import { EclipseFx } from './eclipseFx.js'

const { sin, cos, max, min, PI, abs } = Math
const sat = (x) => max(0, min(1, x))
const white = 0xfff8d1,
  ice = 0x70faff,
  ember = 0xff6721
const colors = {
  furnace: [0xff4418, 0xffcb37],
  leviathan: [0x1291ff, ice],
  thunder: [0xa370ff, 0xffe853],
  decay: [0x75ed38, 0xe5fc46],
  whale: [0xcd53ff, 0x45fefa],
  night: [0xff1151, 0xffd664],
}
const p = new Vector3(),
  q = new Vector3(),
  target = new Vector3()
const origin = new Vector3(),
  anchor = new Vector3(),
  tip = new Vector3()
const detonation = new Vector3()
const offsets = [-4.64, 0, 4.64]

// World-space warning fields, attack trails and the entire chain reaction
// share the 640 / 1280 quad budget of the original eclipse encounter.
export class BossFx extends EclipseFx {
  draw(art, g, t, u) {
    const { world, core, nozzles, release } = art
    const v = world.view
    this.begin(v.camera)
    this.reduced = world.still || v.powerSave || v.preferences?.sparks === false
    const cinema = !world.still && v.preferences?.cinema !== false
    const [main, bright] = colors[g.boss]
    this.main = main
    this.bright = bright
    anchor.copy(art.model.root.position).setY(0.09)
    this.halo(anchor, 8.5, 4.6, 0x100618, 0.81 * (1 - sat(g.fall)), true)
    if (g.dead) {
      this.burst(art, g.fall, cinema)
      this.end()
      return
    }
    const pulse = 0.44 + 0.11 * sin(t * 3.8) + u * 0.31
    this.halo(core, 1.83 + u, 1.83 + u, main, -pulse * 0.73)
    this.halo(core, 2.41 + 1.63 * u, 0.136, bright, -pulse)
    for (const from of nozzles) {
      this.halo(from, 1.52 + u, 1.52 + u, main, -pulse)
      this.halo(from, 2.34 + u, 0.091, bright, -pulse * 0.64)
    }
    if (g.stun > 0) {
      this.ring(core, 1.41, 0.11, ice, sat(g.stun * 4), 1, false, t, 4)
      for (const from of nozzles) this.arc(from, core, t, ice, sat(g.stun * 3))
    }
    if (cinema && g.age < 1.45) {
      const h = sat((g.age - 0.32) / 1.12)
      if (g.boss === 'leviathan') this.splinters(anchor, h)
      this.ring(anchor, 0.86 + h * 10, 0.44 * (1 - h), bright, -sin(h * PI), 1, true)
      this.halo(core, 8, 0.46, bright, -sin(h * PI))
    }
    if (cinema && g.age - g.changed < 0.94) {
      const h = sat((g.age - g.changed) / 0.94)
      this.ring(core, 1.52 + h * 6.42, 0.18, bright, h - 1)
      this.halo(core, 6.41, 0.51, bright, -sin(h * PI))
    }
    this.aura(art, g, t, u)
    if (g.attack) this.aim(art, g, t, u)
    if (release) this.fire(art, g, release.type, release.age, t)
    this.end()
  }

  aura(art, g, t, u) {
    const { core, nozzles } = art
    const { main, bright } = this
    switch (g.boss) {
      case 'furnace':
        for (let j = 0; j < 4; j++) {
          const x = (2.2 + (j % 2) * 1.35) * (j < 2 ? -1 : 1)
          p.set(x, 4.36 - (j % 2) * 0.93, -1.64).applyMatrix4(art.model.body.matrixWorld)
          this.halo(p, 0.94, 1.63, main, -0.67)
          if (this.reduced) continue
          for (let i = 0; i < (this.lite ? 4 : 9); i++) {
            const r = (0.18 * j + 0.618 * i + t * 0.89) % 1
            q.copy(p)
            q.y += 2.9 * r
            q.x += sin(j + i * 2.94) * 0.48 - r * r * 1.41
            this.halo(q, r + 0.58, 1.61, r < 0.36 ? main : 0x371d29, (1 - r) * 0.66)
            tip.copy(q).setY(q.y + 0.47)
            this.line(q, tip, 0.051, bright, r - 1, 0)
          }
        }
        if (g.heat > 0) this.rails(t, 1)
        break
      case 'leviathan':
        if (g.frozen > 0) {
          target.set(g.iceX ?? 0, 2.45, 0)
          this.halo(target, 3.45, 2.51, ice, -0.47)
          this.crystals(target, t, sat(g.frozen * 3))
        }
        if (g.wall > 0) {
          for (let i = -3; i <= 3; i++) {
            p.set(i * 1.71, 1.85, -3.51)
            this.halo(p, 1.38, 2.41, ice, -0.51)
          }
        }
        break
      case 'thunder':
        for (const from of nozzles) {
          if (!this.reduced) {
            tip.copy(from)
            tip.x += Math.sign(from.x) * 2.91
            tip.y += 1.74 * sin(t * 4 + from.x)
            this.arc(from, tip, t, bright, 0.93)
          }
          this.ring(from, 1.61, 0.052, bright, -0.74, 1, false, -t, 4)
        }
        if (g.jam > 0)
          for (const x of offsets) {
            origin.set(x - 1.06, 2.11, 0)
            tip.set(x + 1.04, 3.02, 0.57)
            this.arc(origin, tip, t, main, 1)
          }
        break
      case 'decay':
        if (g.attack?.type === 'devour') {
          for (const e of art.enemies || []) {
            if (!e.brood || e.hp <= 0) continue
            origin.set(e.x, e.y, e.z)
            this.ring(origin, 0.91, 0.095, bright, 0.94, 1, false, t, 4)
            this.line(origin, core, 0.039, main, 0.86)
            p.lerpVectors(origin, core, (e.id * 0.17 + t * 1.67) % 1)
            this.halo(p, 0.78, 0.78, main, -1)
          }
        }
        break
      case 'whale':
        if (g.gravity > 0 || g.attack?.type === 'gravity') {
          target.set(0, 2.14, 0)
          this.vortex(target, g.gravity > 0 ? 1 : 0.51 + 0.49 * u, t)
        }
        break
      case 'night':
        if (g.phase > 1) {
          p.copy(art.model.root.position).setZ(-10.78)
          this.ring(p, 4.88, 0.061, main, -0.89, 1, false, t, 4)
        }
        break
    }
    if (this.reduced) return
    for (let i = 0; i < (this.lite ? 16 : 33); i++) {
      const a = 2.4 * i + t * 0.28
      const r = (t * (0.31 + 0.13 * u) + i * 0.618) % 1
      p.set(6.64 * cos(a), 2.13 * sin(a) + 5.47 * (r - 0.5), sin(a) + 1.64).applyMatrix4(
        art.model.body.matrixWorld,
      )
      q.copy(p).addScaledVector(this.up, g.boss === 'leviathan' ? 0.39 : 0.24)
      q.x -= r * 0.11
      this.line(p, q, 0.047, i % 3 ? main : bright, -sin(r * PI), 0)
      if (i % 3 === 0) this.halo(p, 0.46, 0.41, main, -0.62 * sin(r * PI))
    }
  }

  // A contracting ring always closes on the true point of impact.
  // The segmented rim stays legible even on a bright frozen landscape.
  aim(art, g, t, u) {
    const { core, nozzles } = art
    const type = g.attack.type
    const blink = 0.76 + 0.2 * sin(t * (u > 0.75 ? 13 : 7))
    const r = 1.14 + 0.81 * (1 - u)
    this.ring(core, r, 0.13, 0x301125, 0.92, 1, false, t, 4)
    this.ring(core, r + 0.02, 0.082, this.bright, -0.97, 1, false, t, 4)
    this.ring(core, r + 0.14, 0.084, white, -1, u, false, PI / 2)
    if (u > 0.33 && !this.reduced) for (const from of nozzles) this.arc(from, core, t, this.main, blink * u)
    if (type === 'devour') return
    const zones = type === 'freeze' || type === 'gravity' || type === 'midnight' ? 1 : 3
    for (let i = 0; i < zones; i++) {
      const x = zones === 1 ? (type === 'freeze' ? g.iceX || 0 : 0) : offsets[i]
      const ground = type === 'rupture' || type === 'wall'
      target.set(x, ground ? 0.24 : 2.47, ground ? 1.45 : 0)
      const radius = zones === 1 ? 2.23 : 1.41
      this.halo(target, radius * 1.61, radius * 1.61, 0xec372b, 0.53 * blink, true)
      this.ring(target, radius, 0.18, 0xff3326, 0.91, 1, true, t, 4)
      this.ring(target, radius * (2 - u), 0.12, white, -blink, 1, true)
      if (type === 'storm') {
        tip.copy(target).setY(12)
        this.line(tip, target, 0.039, this.main, blink)
      } else if (type === 'rift') {
        this.rift(target, t, 0.34 * u)
      } else if (type !== 'gravity' && type !== 'midnight') {
        const from = i === 1 || type === 'freeze' ? core : nozzles[i / 2]
        this.line(from, target, 0.025, this.bright, blink * 0.81)
      }
    }
  }

  rails(t, strength) {
    for (const x of offsets) {
      p.set(x, 0.37, 1.42)
      this.halo(p, 3.27, 1.02, ember, -strength, true)
      for (let j = 0; j < 7; j++) {
        const a = (j * 0.61 + t * 1.26) % 1
        p.x = x - 1.89 + 0.63 * j
        q.copy(p)
        q.y += (1 - a) * 1.81 * strength
        q.x -= 0.46 * a
        this.line(p, q, 0.31 * (1 - a), ember, 0.79 * strength, 0)
        this.halo(q, 0.94, 1.45, ember, -strength * (1 - a))
      }
    }
  }
  splinters(center, u) {
    const n = this.reduced ? 6 : this.lite ? 18 : 43
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = u * (5.3 + (i % 4))
      p.copy(center)
      p.x += cos(a) * r
      p.z += sin(a) * r * 0.68
      p.y += u * (14 + (i % 5) - 17 * u)
      q.copy(p).addScaledVector(this.up, 0.69 * sin(a + 9 * u))
      q.x += 0.72 * cos(a + 9 * u)
      this.line(p, q, 0.24 * (1 - u), i % 2 ? 0x2f82ff : ice, 1 - u, 0)
    }
  }
  crystals(center, t, u) {
    for (let i = 0; i < 13; i++) {
      p.copy(center)
      p.x += (i - 6) * 0.34
      p.z += 1.18 - 0.36 * (i % 2)
      p.y -= 1.49
      q.copy(p)
      q.y += u * (1.81 + 0.52 * sin(7 * i) + 0.12 * cos(t * 5))
      q.x += (i - 6) * 0.12
      this.line(p, q, 0.41, 0x2e95ff, 0.88 * u, 0)
      p.x += 0.16
      this.line(p, q, 0.11, ice, -u, 0)
    }
  }
  vortex(center, strength, t) {
    const n = this.lite ? 9 : 18
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j <= n; j++) {
        const f = j / n,
          a = 2.09 * i + 3.14 * f + t * 2.84
        const r = (1 - f) * 6.71 * strength + 0.23
        q.copy(center)
        q.x += cos(a) * r
        q.z += sin(a) * r
        q.y += 0.41 * sin(a) + f
        if (j) this.line(p, q, (0.036 + f * 0.09) * strength, i === 1 ? ice : this.main, -strength)
        p.copy(q)
      }
    }
    this.halo(center, 2.52, 1.23, 0x090425, 0.96 * strength)
    this.ring(center, 0.94, 0.13, this.bright, -strength, 1, true)
  }
  rift(center, t, u) {
    for (let i = 0; i <= 8; i++) {
      const a = i / 8,
        w = sin(a * PI) * u
      q.copy(center)
      q.x += u * (3 * a - 1.5) + 0.31 * sin(5 * i + t * 5)
      q.y += (a - 0.42) * 7.5
      if (i) {
        this.line(p, q, w * 0.83 + 0.08, this.main, -1)
        this.line(p, q, w * 0.71 + 0.05, 0x0f042c, 1)
        p.x += w * 0.56
        q.x += w * 0.56
        this.line(p, q, 0.041, this.bright, -1)
        q.x -= w * 0.56
      }
      p.copy(q)
    }
  }
  bolt(from, to, t, power) {
    const count = this.lite ? 11 : 17
    const frame = Math.floor(t * 16)
    p.copy(from)
    for (let i = 1; i <= count; i++) {
      const u = i / count,
        a = i * 7.86 + frame * 2.83 + to.x
      const spread = sin(PI * u)
      q.lerpVectors(from, to, u)
      q.x += 1.16 * spread * sin(a * 2.26)
      q.z += 0.57 * spread * sin(a * 1.41)
      this.line(p, q, 0.18, this.main, -0.48 * power)
      this.line(p, q, 0.061, white, -power)
      if (i % 4 === 1 && !this.reduced) {
        tip.copy(p)
        tip.x += 0.91 * cos(a)
        tip.y -= 0.61
        this.line(p, tip, 0.036, this.bright, -power)
        p.copy(tip)
        tip.x += 1.24 * sin(a)
        tip.y -= 1.09
        this.line(p, tip, 0.036, white, -power, 0)
      }
      p.copy(q)
    }
  }
  jet(from, to, height, intensity, t) {
    const count = this.lite ? 9 : 16
    for (let j = 0; j <= count; j++) {
      const f = j / count
      q.lerpVectors(from, to, f)
      q.y += sin(f * PI) * height
      q.x += 0.13 * sin(t * 11 + f * 7)
      if (j) {
        this.line(p, q, 0.27 * intensity, this.main, 0.93 * intensity)
        this.line(p, q, 0.103 * intensity, this.bright, -intensity)
      }
      this.halo(q, 1.19, 1.21, this.main, -0.44 * intensity)
      p.copy(q)
    }
  }
  fire(art, g, type, age, t) {
    const { core, nozzles } = art
    const u = sat(age / 1.08)
    const power = min(1, (1 - u) * 2)
    if (type === 'stop') {
      // The interrupted charge discharges back into the ports. No red
      // warning marker or projectile is left pointing at a safe carriage.
      this.ring(core, 1 + u * 6, 0.22 * (1 - u), ice, 1 - u)
      this.explode(core, u * 1.42, 2.12)
      if (!this.reduced)
        for (const from of nozzles) {
          const f = sat(u * 1.73)
          target.lerpVectors(from, core, f)
          this.halo(target, 1.83, 1.61, this.main, f - 1)
          this.ring(from, 0.43 + f * 1.94, 0.11, this.bright, f - 1, 1, false, t, 5)
          if (art.release.cast === 'freeze' || art.release.cast === 'wall') this.splinters(from, f)
          if (art.release.cast === 'storm' || art.release.cast === 'emp') this.bolt(from, core, t, power)
        }
    } else if (type === 'lava') {
      for (let j = 0; j < 2; j++) {
        target.set((j ? -1 : 1) * (0.1 + u * 5.91), 1.21, 1.38)
        this.jet(nozzles[j], target, 2.42, power, t)
        this.halo(target, 2.32, 1.93, ember, -power)
      }
    } else if (type === 'rupture') {
      for (let j = 0; j < 3; j++) {
        const f = (age - j * 0.083) / 0.31
        target.set(offsets[j], 0.28, 1.53)
        if (f >= 1) this.explode(target, (f - 1) * 0.46, 2.29)
        else if (f >= 0) {
          p.lerpVectors(j === 1 ? core : nozzles[1 - j / 2], target, f)
          p.y += sin(f * PI) * 3.81
          this.halo(p, 1.38, 1.38, ember, -1)
          this.halo(p, 0.64, 0.64, white, -1)
        }
      }
      this.rails(t, sin(u * PI))
      if (!this.reduced)
        for (let i = 0; i < (this.lite ? 9 : 21); i++) {
          const f = sat((age - 0.29 - 0.083 * (i % 3)) / 0.76)
          if (!f) continue
          p.set(offsets[i % 3] + sin(5.71 * i) * 3.4 * f, 0.31 + f * (9 + (i % 3) - 10 * f), 1.67 + 0.52 * f)
          q.copy(p)
          q.x += 1.16 * cos(8 * f + i)
          q.y += 1.16 * sin(8 * f + i)
          this.line(p, q, 0.14, 0x391b2e, 1 - f)
          this.line(p, q, 0.039, ember, f - 1)
        }
    } else if (type === 'freeze') {
      target.set(g.iceX || 0, 2.47, 0)
      this.jet(core, target, 0.41, power, t)
      this.ring(target, u * 3.18, 0.21, ice, -power, 1, true)
    } else if (type === 'wall' || type === 'break') {
      target.set(0, 0.14, -4.13)
      this.splinters(target, u)
      this.ring(target, 7.24 * u, 0.17, ice, -power, 1, true)
    } else if (type === 'storm' || type === 'emp') {
      for (let j = 0; j < 3; j++) {
        target.set(offsets[j], 2.41, 0)
        origin.copy(type === 'storm' ? target : nozzles[j % 2])
        if (type === 'storm') origin.y = 18
        this.bolt(origin, target, t + j, power)
        this.halo(target, 3.41, 2.38, this.bright, -power)
        this.ring(target, 3.47 * u, 0.14, this.main, -power, 1, true)
      }
    } else if (type === 'devour') {
      for (const from of g.feast || []) {
        target.lerpVectors(from, core, sat(u * 2.17))
        this.line(target, core, power * 0.16, this.bright, -power, 0.04)
        this.halo(target, 1.61, 1.41, this.main, -power)
      }
      this.ring(core, 3.82 * (1 - u), 0.17, this.bright, -power)
    } else if (type === 'blight') {
      for (let i = 0; i < (this.lite ? 9 : 18); i++) {
        const f = sat((u - i * 0.014) * 1.83)
        target.set(5.43 * sin(i * 2.31), 1.97, 1.14)
        p.lerpVectors(core, target, f)
        p.y += sin(f * PI) * (1.57 + (i % 3))
        this.halo(p, 0.81 + f, 0.81 + f, this.main, -power)
        this.halo(p, 0.49, 0.49, this.bright, power)
      }
    } else if (type === 'gravity') {
      target.set(0, 2.14, 0)
      this.jet(nozzles[0], target, 0.63, power, t)
    } else if (type === 'rift') {
      for (const x of offsets) {
        target.set(x, 2.48, 0.98)
        this.rift(target, t, power)
        this.halo(target, 2.19, 4.12, this.main, -0.41 * power)
      }
    } else if (type === 'sabre' || type === 'eclipseWing') {
      const count = type === 'sabre' ? 2 : 8
      for (let j = 0; j < count; j++) {
        const s = j % 2 ? -1 : 1
        const f = sat((u - j * 0.063) * 1.92)
        origin.copy(nozzles[j % 2])
        origin.y += 2.51
        tip.set(s * (count === 2 ? 5.3 : 0.81 * (j + 1)), 1.63, 1.51)
        p.lerpVectors(origin, tip, f)
        q.lerpVectors(origin, tip, max(0, f - 0.47))
        this.line(p, q, 0.39, this.main, power, 0)
        this.line(p, q, 0.18, white, -power, 0)
        this.halo(p, 1.94, 1.21, this.main, -power)
      }
    } else if (type === 'midnight') {
      for (const x of offsets) {
        target.set(x, 2.21, 0)
        tip.set(x, 14, 0)
        this.line(tip, target, 0.23 * power, white, -power, power)
        this.halo(target, 2.51, 9.47, this.main, -power)
        this.explode(target, (age - 0.052 * abs(x)) / 0.78, 2.61)
      }
    }
  }

  // Cascading engine failures, an implosion and the final shock front.
  // Hold the core burst at the impact site while the actual rig falls.
  burst(art, fall, cinema) {
    const u = sat((fall - 0.62) / 1.19)
    const { main, bright } = this
    detonation.copy(art.model.root.position)
    detonation.z += 0.94
    if (cinema) {
      for (let j = 0; j < 2; j++) {
        this.explode(art.nozzles[j], (fall - j * 0.19) / 0.73, 2.64)
      }
      const dim = 1 - sat(fall / 0.78)
      if (dim > 0) {
        this.ring(art.core, dim * 4.62, 0.18, bright, -0.91)
        this.halo(art.core, 7.56, 0.59, bright, dim - 1)
      }
      this.explode(art.core, (fall - 0.38) / 0.67, 3.29)
    }
    if (!u) return
    this.explode(detonation, u, cinema ? 6 : 3.11)
    if (!cinema) return
    this.ring(detonation, u * 15, 0.52 * (1 - u), main, u - 1, 1, true)
    this.ring(detonation, u * 10, 0.19 * (1 - u), bright, u - 1)
    this.halo(detonation, 1.29, 14.5, bright, -sin(PI * u))
    this.halo(detonation, 14.3, 0.71, white, -sin(PI * u))
  }
}
