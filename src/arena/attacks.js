import { PI, TAU, vec } from '../scene.js'
import { nose, radius } from './track.js'

const red = 0xff381a,
  orange = 0xff8a1d,
  light = 0xffefaa,
  purple = 0xb743ff
const point = (a, r, y) => vec(r * Math.sin(a), y, r * Math.cos(a))
const at = (n, y) => point((n - nose) / radius, radius, y)
const ends = [-1, 1]
const launch = -nose / radius
const fizzle = (n, len) => Math.max(0, 1 - n / len)
export function bossArsenal({
  field,
  ink,
  vapor,
  ray,
  arcTrail,
  spun,
  curve,
  along,
  add,
  plus,
  smooth,
  sat,
  flare,
  framePlane,
  sparksAt,
  boltArc,
  splinter,
  eyeR,
  eyeU,
  Vside,
  Vfront,
  Vup,
}) {
  let glowField
  function attackRings(hit, f, t, reduced) {
    const a = 0.52 + f.warn * 0.45,
      range = 5.78 - f.warn * 2.15
    glowField?.disk(7, hit, red, 6.82, a * 0.87, t * 0.1, f.warn)
    ink.ring(hit, range, 0.133, red, a, Vside, Vfront, 48, TAU, t * 1.42, 4)
    if (reduced) return
    ink.ring(hit, range + 0.42, 0.07, 0xff8a45, 0.93, Vside, Vfront, 56, TAU, -t * 2.7, 7)
    for (let i = 0; i < 4; i++) {
      const p = spun(hit, range, (PI * i) / 2 + t)
      ray(plus(p, Vup, 0.24), plus(p, Vup, 2.09), 0.114, red, 0.73, 0.017, light, 0.25)
    }
  }
  function barrage(arms, f, t, hull, reduced) {
    for (const arm of arms) {
      const p = arm.port.getWorldPosition(vec())
      const left = f.remaining,
        side = arm.s
      const flash = sat((2.16 - left) * 2)
      glowField?.plate(1, p, 0xff4f1c, 3.72, 3.72, flash * 0.86, f.warn, side * t * 0.23)
      flare(p, red, 1.62 + f.warn * 1.18, flash, t * 0.67)
      ink.ring(p, 2.56 - f.warn, 0.093, orange, flash, eyeR, eyeU, 20, TAU, t * 4, 4)
      if (left > 1.37) continue
      for (let j = 0; j < (reduced ? 3 : 6); j++) {
        // Paired salvos leave the actual two shoulder pods. Each missile
        // starts vertically, fans over the pit, then turns towards the rail.
        const eta = 1.37 - 0.116 * j
        const u = sat(1 - left / eta)
        if (u <= 0) continue
        const origin = arm.pod.localToWorld(vec(((j % 3) - 1) * 0.78, 1.75, j > 2 ? 0.49 : -0.49))
        const target = at(((j % 3) - 0.87) * 1.18 + side * 0.28 + (f.spin ? 5.36 : 0), 0.886 + 0.31 * (j % 2))
        const path = (v) => {
          const e = v * v * (2 - v)
          const pos = curve(origin, target, e, 1, side * (15.21 - j * 2.37), -1.1)
          pos.y += Math.sin(v * PI) * (5.83 - 0.578 * j) + 0.29 * j * Math.sin(v * TAU)
          return pos
        }
        const tip = path(u)
        const dir = tip
          .clone()
          .sub(path(Math.max(0, u - 0.036)))
          .normalize()
        const tail = plus(tip, dir, -1.54)
        const color = j % 2 ? red : orange
        glowField?.glint(tip, 0xffb332, 1.76, 0.71)
        arcTrail(path, Math.max(0, u - 0.44), u, 0.168, color, light, reduced ? 7 : 16)
        if (!reduced)
          for (let i = 0; i < 6; i++) {
            const trail = u - 0.057 * i - 0.073
            if (trail <= 0) continue
            const a = path(trail)
            vapor.orb(
              a,
              0.462 + 0.125 * i,
              i < 2 ? 0xff923d : 0x5e5671,
              0.395 - i * 0.062,
              0.366 + 0.177 * i,
              3,
              t + i,
            )
          }
        splinter(plus(tip, dir, -0.13), plus(tip, dir, 0.957), 0.235, 0xff6b22, 0xc32016, 0xffc563, 1)
        vapor.stroke(tail, tip, 0.192, 0x322535, 1, 0.178, 1, 0)
        ray(tail, plus(tail, dir, -1.034), 0.195, color, 0.99, 0.052, light, 0.68)
        flare(tail, orange, 1.372, 0.985, t + j)
        if (u < 0.17) sparksAt(p, u, 12, 7.2, orange, 1, 0.2, 0, side * 32 + j)
      }
    }
  }
  function slam(arms, f, t, reduced) {
    const lift = smooth((2.23 - f.remaining) / 0.88)
    const age = 0.847 - f.remaining
    for (const { s, hand } of arms) {
      const p = hand.localToWorld(vec(0, 0, 0.844))
      const r = 1.9 + lift
      const force = sat(1 - age * 1.841)
      glowField?.plate(6, p, 0xff7218, r * 1.62, r * 1.62, force * lift, 0.5, t * 0.32)
      for (let j = 0; j < 2; j++) {
        ink.ring(
          p,
          r + 0.39 * j,
          0.135,
          orange,
          force * lift,
          eyeR,
          eyeU,
          32,
          TAU,
          s * t * 3.7 * (j === 1 ? 1 : -1),
          5,
        )
      }
      if (age < 0) {
        flare(p, orange, 3.37, lift * 0.93, s * t * 0.785)
        if (!reduced)
          for (let j = 0; j < 6; j++) {
            const z = t * 3 + (j * TAU) / 6
            const path = (v) => spun(add(p, 0, (1 - v) * 4.97, 0), r * (1 - v) + 0.557, z + v * 1.77)
            arcTrail(path, 0, 1, 0.094, orange, light, 7, lift)
          }
      } else {
        const hit = vec(s * 11.7, 0.87, 6.13)
        glowField?.disk(6, hit, orange, 3.24 + age * 10, force, age * 0.16)
        glowField?.glint(hit, orange, 8.2, force)
        flare(hit, orange, 6.97, force, s * 0.08)
        ink.ring(hit, 1 + age * 12, 0.21, orange, force, Vside, Vfront, 32)
        sparksAt(hit, age, 45, 14.58, orange, 1.62, 0.73, 13, 24 + s)
        if (!reduced && age < 0.45) boltArc(p, hit, 0.146, orange, force, s + 4, 0)
      }
    }
    if (age < 0) return
    const u = age / 0.847,
      reach = radius * u
    const surface = vec(0, 0.419, 0)
    for (let j = 0; j < 3; j++) {
      const r = reach - j * 1.247
      if (r <= 0.56) continue
      ink.ring(surface, r, j ? 0.36 : 0.77, j ? red : orange, 0.916, Vside, Vfront, 84)
      ink.ring(surface, r - 0.136, 0.16, light, 0.98, Vside, Vfront, 84)
    }
    const n = reduced ? 18 : 54
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n + launch
      const r = reach * Math.min(1, 0.946 + 0.048 * Math.sin(i * 2.6))
      const h = 1.11 + 1.93 * Math.sin(i * 1.613 + t * 8) ** 2
      const p = point(a, r, 0.376),
        top = point(a + 0.011, r - 0.297, h)
      ray(p, top, 0.292, red, 0.968, 0.024, 0xffd843, 0.07)
      if (i % 2) ink.orb(p, 2.26, orange, 0.91, 1.636)
      if (!reduced && i % 3 === 0) {
        const tail = point(a - 0.04, Math.max(0, r - 4.491), 0.36)
        boltArc(tail, p, 0.044, orange, 0.925, i + u, 0, 0.91)
        sparksAt(p, (t + i * 0.079) % 0.311, 6, 7.42, orange, 0.99, 0.315, 8.7, i)
      }
    }
  }
  function deathRay(core, f, t, reduced) {
    const hard = t >= 30,
      charge = f.warn
    const firing = f.remaining <= 0.73
    const sweep = smooth(f.remaining / 0.73)
    const final = at((f.spin ? 6.431 : 0) - 12.16 * sweep, 1.341)
    const d = final.clone().sub(core).normalize()
    const [r, v] = framePlane(d)
    const tint = hard ? 0xff275e : purple
    const shine = 0.748 + charge * 0.252
    const muzzle = plus(core, d, 0.946)
    glowField?.plate(1, muzzle, tint, 3.77 + charge, 3.77 + charge, shine, charge, t * 0.31, r, v)
    if (firing) {
      glowField?.glint(muzzle, tint, 8.9, 0.9)
      glowField?.glint(final, tint, 8.1, 0.87)
      glowField?.disk(6, final, tint, 4.78, 0.93, t * 0.19)
    }
    flare(muzzle, tint, 2.82 + charge * 2.5, shine, 0.11 * t)
    ray(muzzle, final, 0.106, 0xff1749, 0.779, 0.042, 0xff6687, 0.688)
    for (let i = 0; i < 4; i++) {
      const ring = plus(muzzle, d, 1 + i * 0.937)
      const a = charge * 1.37 + 0.66 * i
      ink.ring(
        ring,
        1.14 + a,
        0.117,
        i % 2 ? tint : red,
        shine,
        r,
        v,
        36,
        TAU,
        (i % 2 ? -1 : 1) * t * 2.73,
        6,
      )
    }
    if (!firing) {
      if (!reduced)
        for (let i = 0; i < 10; i++) {
          const origin = spun(muzzle, 6.6, (TAU * i) / 10 + t * 0.847, r, v)
          const u = (t * 1.44 + i * 0.371) % 1
          arcTrail(
            (j) => along(origin, muzzle, j),
            Math.max(0, u - 0.233),
            u,
            0.12,
            tint,
            0xffddff,
            6,
            charge,
          )
        }
      return
    }
    const fwd = smooth((0.73 - f.remaining) / 0.108),
      beam = along(muzzle, final, fwd)
    const w = (hard ? 1.04 : 0.879) + 0.101 * Math.cos(t * 12)
    ray(muzzle, beam, w, tint, 0.975, 0.613, 0xfff0ea, 1)
    ink.stroke(muzzle, beam, w * 0.343, 0xfff7d3, 1, 0.273, 1)
    const freq = 2.48
    for (const s of ends) {
      let prev = muzzle
      for (let i = 1; i <= 26; i++) {
        const u = i / 26,
          base = along(muzzle, beam, u)
        const pp = spun(
          base,
          Math.sin(u * PI) ** 0.53 * (hard ? 2.12 : 1.493),
          u * TAU * freq - t * 11 + (s * PI) / 2,
          r,
          v,
        )
        ray(prev, pp, 0.137, s === 1 ? 0xff4d1a : 0xff43f4, 0.883, 0.091, 0xffedff)
        prev = pp
      }
      if (!reduced)
        boltArc(spun(muzzle, 1.923, t + s * 34, r, v), beam, 0.079, tint, 0.998, s + t * 1.61, 0, 2.22)
    }
    if (fwd < 1) return
    flare(beam, red, 5.531, 1)
    sparksAt(beam, t % 0.46, 42, 11.44, 0xffb32f, 1.492, 0.63, 8, 571)
    if (!reduced) {
      const start = 0.73 - f.remaining
      for (let j = 0; j < 7; j++) {
        if (start < j * 0.077) break
        const p = at(-12.16 * smooth((f.remaining + j * 0.077) / 0.73), 0.69)
        ink.orb(p, 2.44, tint, 1 - j * 0.125, 2.168)
        vapor.orb(p, 1.44, 0x42274d, 0.153, 1.724, 3)
      }
    }
  }
  function aftermath(f, age, reduced) {
    const kind = (f.attack + 2) % 3
    const col = [red, orange, purple][kind]
    const p = at(f.avoided ? 5.338 : 0, 0.826)
    const alpha = fizzle(age, 0.775)
    glowField?.disk(2, p, col, 3.3 + age * 14, alpha, age * 0.55, age)
    glowField?.glint(p, col, 7.53, alpha * 0.87)
    if (age <= 0.318) flare(p, col, (reduced ? 2 : 4.61) * alpha, alpha)
    if (kind === 1) {
      for (let s of ends)
        for (let j = 0; j < (reduced ? 4 : 14); j++) {
          const delay = age - 0.021 * j
          if (delay < 0 || delay > 0.47) continue
          const hit = at(s * 0.848 * j, 0.34),
            k = delay / 0.47
          const h = Math.sin(k * PI) * 3.17
          ray(hit, add(hit, 0.07, h, 0), 0.415, orange, 1 - k, 0.049, light, 0)
          if (j % 2 === 0) ink.orb(hit, 1.852, red, (1 - k) * 0.75, h + 1)
        }
    }
    if (kind === 0) {
      for (let j = 0; j < (reduced ? 2 : 6); j++) {
        const delay = age - j * 0.043
        if (delay < 0 || delay > 0.49) continue
        const hit = spun(p, 1 + j * 0.372, j * 2.4)
        ink.ring(hit, delay * 6.74, 0.144, orange, alpha, Vside, Vfront, 24)
        flare(hit, orange, 2.14 * (1 - delay), alpha)
        sparksAt(hit, delay, 18, 9.534, orange, 1.23, 0.46, 9, 512 + j)
      }
    }
    ink.ring(p, 0.948 + age * 11, 0.263, col, alpha, Vside, Vfront, 44)
    sparksAt(p, age, 44, 11.34, col, 1.672, 0.736, 11, 141)
  }
  return (f, t, world, core, hull, reduced, quiet) => {
    glowField = quiet ? null : field
    if (f.remaining) {
      attackRings(at(0, 0.347), f, t, reduced)
      const kind = f.attack % 3
      if (!kind) barrage(world.found.arms, f, t, hull, reduced)
      if (kind === 1) slam(world.found.arms, f, t, reduced)
      if (kind === 2) deathRay(core, f, t, reduced)
    } else if (f.open > 1.89) aftermath(f, 2.69 - f.open, reduced)
  }
}
