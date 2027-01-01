import { MathUtils, Vector3 } from 'three'
import { BreakerFx } from '../tide/breakerFx.js'

const { sin, cos, PI, min, max } = Math
const { smoothstep, clamp } = MathUtils
const turn = PI * 2
const gold = 0xffb51b,
  pearl = 0xfff5ab,
  ember = 0xff531f,
  red = 0xff3220
const cyan = 0x31f4ff,
  foam = 0xc2eeff,
  swell = 0x3a79b1,
  white = 0xf8ffff,
  dark = 0x180c2d
const vec = () => new Vector3()
const p = vec(),
  q = vec(),
  start = vec(),
  end = vec(),
  origin = vec(),
  target = vec(),
  here = vec(),
  there = vec()
const foot = vec(),
  curl = vec(),
  crest = vec(),
  lip = vec(),
  edge = vec()
const sea = vec(),
  head = vec(),
  light = vec(),
  heart = vec(),
  hit = vec(),
  dir = vec()
const sat = (u) => clamp(u, 0, 1)
const fract = (u) => u - Math.floor(u)

// Reuse the game's premultiplied dynamic light batch. The order within
// this one draw is water, architecture, attack, then playable clues.
export class LeviathanFx extends BreakerFx {
  radial(out, o, a, r) {
    return out
      .copy(o)
      .addScaledVector(this.right, cos(a) * r)
      .addScaledVector(this.up, sin(a) * r)
  }
  spray(o, u, rise, radius, count) {
    if (this.reduced || u < 0 || u >= 1) return
    for (let i = 0; i < count; i++) {
      const t = fract(u + i * 0.273)
      const a = 2.4 * i + sin(i * 7.89)
      const h = rise * (0.54 + 0.53 * fract(i * 0.39))
      const r = radius * (0.32 + 0.42 * fract(i * 0.47) + t * 0.56)
      p.set(o.x + cos(a) * r, o.y + h * 4 * t * (1 - t), o.z + sin(a) * r)
      q.set(p.x - 0.141 * h * cos(a), p.y - 0.46 * h, p.z - 0.14 * h * sin(a))
      const w = h * (0.022 + 0.044 * fract(i * 0.29))
      const alpha = sin(PI * t)
      this.line(q, p, w, i % 3 ? foam : swell, alpha * 0.56, w * 0.17)
      this.halo(q, w * 4.3, w * 4.9, foam, 0.37 * alpha)
      if (i % 3 === 0) this.halo(p, w * 1.56, w * 1.61, white, 0.79 * alpha)
    }
  }
  wake(art, pose) {
    const { t, entry, fall, cinema } = pose
    const { model: m, boss: g } = art
    const dim = 1 - smoothstep(fall, 1.63, 2.47)
    sea.set(0, -1.21, -9.84)
    const surge = cinema ? sin(PI * smoothstep(g.age, 0.17, 2.57)) : 0
    const crash = sin(PI * smoothstep(fall, 0.54, 2.5))
    const force = max(surge, crash)
    this.halo(sea, 12.6, 9.44, 0x16112a, 0.64 * dim, true)
    this.halo(sea, 5.96, 5.59, dark, 0.82 * dim, true)
    if (!this.reduced) {
      for (let j = 0; j < 2; j++) {
        const u = fract(t * 0.54 + j * 0.5)
        this.ring(
          sea,
          2.83 + u * (6.1 + force * 5.88),
          (0.21 + 0.19 * force) * (1 - u),
          foam,
          0.66 * dim * (1 - u),
          1,
          true,
          t * 0.18,
          6,
        )
      }
      for (const a of m.arms) {
        const o = a.foam
        if (o.y < -2 || !m.mesh.visible || (a.i > 1 && a.i !== 4)) continue
        this.halo(o, 1.83, 1.22, foam, 0.54 * dim, true)
        this.spray(o, fract(t * 1.31), 0.86 + 0.66 * force, 1.04, this.lite ? 3 : 7)
      }
    }
    if (force > 0.002) {
      this.spray(sea, fract(0.85 * t), force * 6.42, 4.12 + force * 1.82, this.lite ? 28 : 71)
      const u = fall ? smoothstep(fall, 0.75, 2.46) : 1 - entry
      this.ring(sea, 1.3 + u * 11.8, 0.37 * force, foam, 0.87 * force, 1, true)
      this.halo(sea, 9.1, 9.1, cyan, -0.21 * force, true)
      if (!this.reduced && surge > 0) {
        for (let j = 0; j < (this.lite ? 13 : 32); j++) {
          const u = fract(t * 0.84 + j * 0.391)
          p.set(
            (j % 2 ? 1 : -1) * (2.41 + sin(4.12 * j) * 1.49),
            max(-1.31, 11 - 18 * entry - 11 * u),
            -9.12 + 2.09 * cos(1.39 * j),
          )
          q.copy(p)
          q.y -= 1.83 * surge * u
          this.line(p, q, 0.039, foam, 0.39 * surge, 0.024)
        }
      }
    }
  }
  // A low-frequency double pulse. Both rings stay legible against lit
  // harbour windows, even on the still preset or without particle effects.
  readEcho(art, pose) {
    const g = art.boss
    const t = pose.t
    for (let i = 0; i < 3; i++) {
      const truth = i === g.truth
      const guide = truth && g.revealed
      const wrong = i === g.wrong
      const col = wrong ? red : guide ? gold : cyan
      const o = origin.copy(art.point(i)).addScaledVector(this.eye, 0.73)
      this.halo(o, 1.94, 1.94, col, -0.29)
      this.ring(o, 1.27, 0.145, dark, 0.79)
      this.ring(o, 1.31, 0.069, col, 0.99, 1, false, t, 4)
      if (wrong) {
        for (let s = -1; s <= 1; s += 2) {
          p.copy(o)
            .addScaledVector(this.right, -0.79)
            .addScaledVector(this.up, s * 0.85)
          q.copy(o)
            .addScaledVector(this.right, 0.79)
            .addScaledVector(this.up, -s * 0.85)
          this.line(p, q, 0.21, dark, 0.96)
          this.line(p, q, 0.119, red, 1)
        }
      }
      if (!truth) continue
      for (let j = 0; j < 2; j++) {
        const u = fract(t * 0.89 + j * 0.71)
        this.ring(o, 1.36 + u * 0.93, (1 - u) * 0.17 + 0.041, gold, 1 - 0.73 * u)
      }
      if (guide) {
        for (let j = 0; j < 4; j++) {
          const a = PI * 0.5 * j
          this.radial(p, o, a, 1.32)
          this.radial(q, o, a, 2.19)
          this.line(p, q, 0.256, dark, 0.87, 0.031)
          this.line(p, q, 0.171, pearl, 1, 0)
          this.halo(p, 0.44, 0.44, gold, -0.67)
        }
      }
    }
  }
  lightTower(art, pose) {
    const { model: m, boss: g } = art
    const { t, unseal, charge, burst, fall } = pose
    const strength = 0.71 + 0.09 * sin(3.42 * t) + 0.17 * charge
    const core = art.point(-1)
    head.set(0, 0, 0.72).applyMatrix4(m.dial.matrixWorld)
    this.halo(head, 4.23, 4.23, ember, -0.23 * strength)
    this.halo(head, 0.64, 0.64, gold, -0.41 * strength)
    for (const { wing, s, bearing } of m.wings) {
      light.set(s * 1.11, 4.17, 0.41).applyMatrix4(wing.matrixWorld)
      this.halo(light, 1.07, 1.59, ember, -0.49 * strength)
      light.set(0, 0, 0.29).applyMatrix4(bearing.matrixWorld)
      this.halo(light, 0.84, 0.84, gold, -0.32 * strength)
    }
    if (unseal < 1) {
      light.setFromMatrixPosition(m.knell.matrixWorld).addScaledVector(this.eye, 0.44)
      this.halo(light, 2.76, 1.31, ember, -0.55 * strength * (1 - unseal))
      this.halo(light, 0.94, 0.91, gold, -0.65 * strength * (1 - unseal))
      this.halo(light, 1.74, 0.072, pearl, -0.69 * strength * (1 - unseal))
    }
    if (unseal && fall < 1.2) {
      if (!this.reduced)
        for (let i = 0; i < 6; i++) {
          const shell = m.shell[i]
          const a = PI / 2 + (i * turn) / 6
          light.set(1.24 * cos(a), -2, 1.24 * sin(a)).applyMatrix4(shell.matrixWorld)
          const u = fract(t * 0.56 + 0.18 * i)
          p.lerpVectors(core, light, u)
          q.lerpVectors(core, light, min(1, u + 0.13))
          this.line(core, light, 0.017, ember, -0.56 * unseal)
          this.line(p, q, 0.064, gold, -0.67 * unseal, 0.036)
          this.halo(light, 0.91, 0.81, ember, -0.41 * unseal)
        }
      this.halo(core, 5.06, 4.78, ember, -0.52 * strength * unseal)
      this.halo(core, 4.85, 0.22, red, -0.29 * unseal)
    }
    const hurt = g.hurt || 0
    if (hurt && !g.dead) {
      this.halo(core, 2, 1.97, gold, -0.45 * hurt)
      if (!this.reduced) this.ring(core, 0.64 + 1.43 * (1 - hurt), hurt * 0.083, pearl, -hurt * 0.71)
    }
    if (burst > 0.001) {
      const u = sat(g.phaseAge / 1.21)
      this.ring(core, 1.43 + u * 7.8, 0.141 * burst, gold, -0.73 * burst, 1, false, t)
      if (!this.reduced)
        for (let i = 0; i < 13; i++) {
          const a = (turn * i) / 13 + 0.29 * u
          this.radial(p, core, a, 1.4 + u * 5.8)
          this.radial(q, core, a, 2.2 + u * 7.69)
          this.line(p, q, 0.069 * burst, pearl, -0.68 * burst, 0)
        }
    }
    if (!this.reduced && !fall) {
      for (let i = 0; i < (this.lite ? 9 : 21); i++) {
        const u = fract(t * (0.28 + 0.16 * fract(i * 0.381)) + i * 0.63)
        const a = 2.4 * i + t * 0.27
        light.set(4.88 * cos(a), 1.94 + u * 9.43, 3.72 * sin(a) + 1.79).applyMatrix4(m.frame.matrixWorld)
        this.halo(light, 0.132, 0.21, gold, -sin(PI * u) * 0.91)
      }
    }
  }
  warning(o, charge, t, dodge) {
    const col = dodge === 2 ? cyan : red
    const r = 1.41
    this.halo(o, 2.31, 2.31, col, -0.29, true)
    this.ring(o, r, 0.239, dark, 0.91, 1, true)
    this.ring(o, r + 0.05, 0.137, col, 1, 1, true, t, 5)
    this.ring(o, r + 1.96 * (1 - charge), 0.131, dodge === 2 ? foam : gold, -0.89, 1, true)
    for (let i = 0; i < 4; i++) {
      const a = i * PI * 0.5 + 0.43 * t
      p.set(o.x + r * cos(a), o.y, o.z + r * sin(a))
      q.set(o.x + (r + 0.81) * cos(a), o.y, o.z + (r + 0.81) * sin(a))
      this.line(p, q, 0.025, col, 1, 0.158)
    }
  }
  // Three advancing pressure fronts. Their spacing encodes time to impact
  // while the small rings remain locked to the moving clapper.
  toll(source, goal, charge, t) {
    this.halo(source, 3.35, 2.46, ember, -0.37 * charge)
    this.halo(source, 1.77, 1.36, gold, -0.51 * charge)
    const reach = smoothstep(charge, 0.18, 1)
    for (let j = 0; j < 3; j++) {
      const u = reach - j * 0.17
      if (u <= 0) break
      here.lerpVectors(source, goal, u)
      const r = 1.07 + 2.4 * u
      this.ring(here, r, 0.12 - 0.034 * u, j === 0 ? pearl : gold, -0.79, 1, false, t + j, j === 0 ? 0 : 7)
      if (j === 0 && !this.reduced)
        for (let i = 0; i < 13; i++) {
          const a = (i * turn) / 13 + t * 0.81
          this.radial(p, here, a, r - 0.42)
          this.radial(q, here, a, r - 0.036)
          this.line(p, q, 0.015, pearl, -0.91, 0.063)
        }
    }
  }
  // Adjacent columns share endpoints. Interpolate colours and opacity
  // up the wave, from the dark trough to the pale lip of its breaker.
  curtain(a, b, c, d, top, bottom) {
    this.point(a, 0.16, 0.21, 0.49, bottom, 0, 0)
    this.point(b, 0.16, 0.21, 0.49, bottom, 0, 0)
    this.point(c, 0.25, 0.8, 1, top, 0, 0)
    this.point(d, 0.25, 0.8, 1, top, 0, 0)
  }
  tide(goal, u, strength, t) {
    if (strength < 0.01) return
    const n = this.lite ? 18 : 36
    const front = here.set(goal.x * u, -1.19, -8.31 + 8.25 * u)
    dir.set(8.25, 0, -goal.x).normalize()
    for (let i = 0; i <= n; i++) {
      const k = (i / n) * 2 - 1
      const h =
        (6.43 + 1.08 * cos(k * 12 + t * 4.49) + 0.6 * sin(k * 18 - t * 2)) * strength * (1 - 0.74 * k * k)
      const fold = 0.52 + 0.36 * cos(k * 7 + t * 4)
      start.copy(front).addScaledVector(dir, k * 11.42)
      curl.set(start.x, start.y + h * 0.56, start.z - 0.97)
      end.set(start.x, start.y + h, start.z + 0.24)
      edge.set(start.x, end.y - 0.28 * h * fold, start.z + 1.63 * fold)
      if (i) {
        this.curtain(foot, start, curl, q, 0.67, 0.37)
        this.curtain(q, curl, end, p, 0.86, 0.67)
        this.curtain(lip, edge, end, p, 0.82, 0.03)
        this.line(p, end, 0.108, foam, 0.93, 0.077)
        this.line(lip, edge, 0.037, cyan, -0.61, 0.017)
        if (!this.reduced) {
          this.halo(end, 1.1 + 0.49 * sin(i), 0.68 + 0.21 * sin(i), foam, 0.76)
          crest.copy(edge)
          crest.z += 0.23 + 0.15 * cos(i)
          crest.x += 0.46 * sin(i + t)
          crest.y += h * (0.19 + 0.22 * sin(i * 7.13 + t * 3.1))
          this.line(end, crest, 0.047, foam, 0.67, 0.012)
        }
      }
      p.copy(end)
      q.copy(curl)
      foot.copy(start)
      lip.copy(edge)
    }
  }
  chargeUp(art, pose) {
    const { attack: a, t, charge } = pose
    const { model: m } = art
    const core = art.point(-1)
    target.set(a.x, 3.97, 0)

    switch (a.type) {
      case 'lance': {
        const tip = m.arms[a.x < 0 ? 0 : 1].tip
        this.halo(tip, 1.95, 1.81, red, -0.32 - 0.29 * charge)
        this.halo(tip, 1.01, 1.03, gold, -0.65 * charge)
        this.line(tip, target, 0.046, red, 0.83)
        this.line(tip, target, 0.017, pearl, -0.67)
        for (let i = 0; i < 5; i++) {
          const u = fract(i * 0.2 + t * 0.62)
          p.lerpVectors(tip, target, u)
          q.lerpVectors(tip, target, min(u + 0.079, 1))
          this.line(p, q, 0.091, red, -0.83, 0.027)
        }
        break
      }
      case 'toll':
        heart.setFromMatrixPosition(m.knell.matrixWorld)
        this.toll(heart, target, charge, t)
        break
      case 'echo':
        for (let i = 0; i < 3; i++) {
          here.copy(art.point(i))
          this.line(here, core, 0.043, cyan, -0.44, 0.014)
          there.lerpVectors(here, target, charge ** 4)
          this.line(here, there, 0.043, cyan, -0.61, 0.011)
        }
        break
      case 'storm':
        this.halo(core, 3.21, 3.16, ember, -0.59 * charge)
        this.ring(core, 1.75 + 3.84 * (1 - charge), 0.126, red, 0.87, 1, false, t, 4)
        if (!this.reduced)
          for (let i = 0; i < 13; i++) {
            const a = t * 1.03 + (i * turn) / 13
            const u = fract(i * 0.51 + t * 0.79)
            this.radial(p, core, a, 2 + u * 3)
            this.radial(q, core, a, 1.48 + u * 2.63)
            this.line(p, q, 0.081, ember, -0.74, 0.018)
          }
        this.tide(target, smoothstep(charge, 0.36, 1), smoothstep(charge, 0, 0.86), t)
    }
    if (a.type !== 'echo') this.warning(target, charge, t, a.dodge)
  }
  // Keep chips and sparks ballistic and deterministic under seek, pause
  // and slow motion. A ricochet uses the cool palette and no fire bloom.
  scatter(o, u, r, cold) {
    if (u < 0 || u > 1) return
    const k = 1 - u
    const c = cold ? cyan : ember
    const f = 1 - k * k * k
    this.halo(o, r * 1.69, r * 1.51, c, -k * 0.57)
    this.halo(o, r * 0.91, r * 0.87, cold ? foam : gold, -k * 0.78)
    this.ring(o, r * f, 0.16 * k, cold ? cyan : gold, -0.86 * k)
    if (this.reduced) return
    for (let i = 0; i < (this.lite ? 11 : 26); i++) {
      const a = i * 2.4
      const s = r * (0.45 + 0.86 * fract(0.39 * i))
      this.radial(p, o, a, s * f)
      p.y += r * (1.33 * u - 1.61 * u * u)
      p.addScaledVector(this.eye, 0.42 * r * fract(i * 0.51))
      q.copy(p)
        .addScaledVector(this.right, cos(a) * k * r * 0.37)
        .addScaledVector(this.up, sin(a) * k * r * 0.37)
      if (i % 3 === 0) this.halo(p, 0.49, 0.39, c, -0.72 * k)
      this.line(p, q, 0.048 * r * k, i % 4 ? (cold ? foam : pearl) : dark, 0.94 * k, 0.009)
    }
  }
  impact(art, pose) {
    const { strike: s, t, relax } = pose
    const u = sat(s.age / 1.01)
    const core = art.point(-1)
    const cold = s.dodged
    hit.set(s.x, 2.53, cold && s.type === 'lance' ? 2.11 : 0)
    if (s.type === 'echo') {
      for (let i = 0; i < 3; i++) {
        const o = art.point(i)
        this.line(o, cold ? core : hit, 0.21 * relax, cyan, -0.89 * relax, 0.046 * relax)
      }
      if (cold) hit.copy(core)
    } else if (s.type === 'toll') {
      if (cold) hit.copy(core)
      this.ring(hit, 1.37 + u * 5.29, 0.13 * (1 - u), cold ? cyan : pearl, -0.79 * (1 - u), 1, false, t, 4)
    } else if (s.type === 'lance' && !cold && !this.reduced) {
      // Broken lengths of rail flip up on both sides of the impacted bogie.
      for (let j = 0; j < 8; j++) {
        const side = j % 2 ? 1 : -1
        const a = u * (3 + j * 0.73)
        here.set(
          s.x + side * (0.85 + u * (2 + j * 0.61)),
          0.19 + u * (10 + (j % 3) * 2.4) - 16 * u * u,
          side * 1.31 + u * sin(j) * 3.11,
        )
        there.copy(here)
        there.x += cos(a) * 1.17
        there.y += sin(a) * 1.17
        this.line(here, there, 0.159, dark, 1 - u)
        this.line(here, there, 0.071, gold, 0.95 * (1 - u))
      }
    } else if (s.type === 'storm') this.tide(hit, 1 + u * 0.36, relax, t)
    if (cold) {
      this.ring(hit, 2.23 + 0.53 * u, 0.13 * relax, cyan, -0.77 * relax, 1, false, t, 4)
    }
    this.scatter(hit, u, s.type === 'storm' ? 3.71 : 2.32, cold)
  }
  sink(art, pose) {
    const { fall } = pose
    if (!pose.cinema) return
    for (let j = 0; j < 2; j++) {
      light.set(j ? 4.89 : -4.89, 7.31, -7.91)
      this.scatter(light, (fall - 0.28 * j) / 0.81, 2.5, false)
    }
    light.set(0, 6.34, -6)
    this.scatter(light, (fall - 0.46) / 1.16, 4.31, false)
    const u = smoothstep(fall, 0.74, 2.46)
    const k = sin(PI * u)
    if (k > 0) {
      sea.set(-1.39, -1.13, -9.11)
      light.copy(sea)
      light.y += 11 * k
      this.line(sea, light, 0.42 * k, pearl, -0.51 * k, 0.02)
      this.halo(sea, 5.71, 9.57, gold, -0.42 * k)
      this.ring(sea, 2.14 + u * 13.73, 0.26 * k, gold, -0.71 * k, 1, true)
    }
  }
  draw(art, pose) {
    const v = art.world.view
    this.reduced = pose.still || v.preferences?.sparks === false || v.powerSave
    this.begin(v.camera)
    this.wake(art, pose)
    if (art.model.mesh.visible) this.lightTower(art, pose)
    if (pose.attack) this.chargeUp(art, pose)
    if (pose.strike) this.impact(art, pose)
    if (art.boss.dead) this.sink(art, pose)
    else if (art.boss.mask) this.readEcho(art, pose)
    this.end()
  }
}
