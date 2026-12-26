import { Vector3 } from 'three'
import { lightning } from './supportFx.js'

// Hostile shots have a red lock and a hollow center. Releasing a trigger
// never schedules damage, all timing here follows the real hit callback.
const palettes = {
  titan: [0xff451f, 0xffc04a],
  railgun: [0xcb31ff, 0xff84fd],
  warden: [0xff3d5e, 0xffcf86],
  lake: [0x438bff, 0x92f1ff],
  forge: [0xff4c19, 0xffaa42],
  marsh: [0x6dc133, 0xbaff62],
  wind: [0xff8527, 0xffde85],
  hive: [0x982aff, 0xf797ff],
  rust: [0xff6d24, 0xffd857],
  city: [0x9d63fb, 0xff65dc],
}
const tau = 2 * Math.PI
const clear = 0xfff8df
const a = new Vector3(),
  b = new Vector3(),
  x = new Vector3(),
  y = new Vector3(),
  z = new Vector3(),
  up = new Vector3(0, 1, 0),
  axis = new Vector3(1, 0, 0)
const sat = (n) => Math.min(1, Math.max(0, n))
export function enemyType(e) {
  return e.special === 'titan' ? 'titan' : e.warden ? 'warden' : e.special === 'hive' ? 'hive' : e.region
}
function facing(source, hit) {
  z.subVectors(hit, source).normalize()
  x.crossVectors(z, Math.abs(z.y) > 0.96 ? axis : up).normalize()
  y.crossVectors(x, z).normalize()
}
export function warn(fx, origin, hit, progress, kind) {
  if (fx.reduced) return
  const power = sat(progress)
  const field = fx.field
  const c = (palettes[kind] ?? palettes.rust)[0]
  const w = 1.34 + power * 1.21
  if (hit) {
    facing(origin, hit)
    field.plate(7, hit, 0xff4b2f, 3.43, 3.43, 0.74, power)
    field.plate(1, origin, c, w, w, 0.73 + power * 0.27, power, power * 0.45, x, y)
  } else field.plate(1, origin, c, w, w, 0.8, power, power * 0.45)
  field.glint(origin, c, 1.81 + power * 3.48, 0.21 + 0.74 * power)
}
function core(fx, shot, hot, c, f) {
  const { source, target, age } = shot
  const power = sat(1 - age / 0.41)
  facing(source, target)
  if (power > 0) {
    const r = 0.46 * power
    fx.dash(source, target, c, r * 1.67)
    fx.dash(source, target, clear, r * 0.78)
    for (let j = 0; j < 5; j++) {
      const u = (j + 0.45) / 5
      a.lerpVectors(source, target, u)
      fx.glow(a, hot, 3.54 * power)
      fx.ring(a, z, hot, (0.45 + Math.sin(Math.PI * u) * 0.42 + age * 1.36) * power)
      fx.field.plate(1, a, c, 1.67, 1.67, 0.52 * power, f, j * 0.17 + age * 0.43, x, y)
    }
    fx.field.glint(source, c, 5.7, power)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 14; j++) {
        const angle = j * 0.66 + age * 11.24
        b.lerpVectors(source, target, j / 13)
        b.addScaledVector(x, Math.sin(angle) * side * 0.8).addScaledVector(y, Math.cos(angle) * side * 0.8)
        if (j) fx.dash(a, b, hot, 0.084 * power)
        a.copy(b)
      }
    }
  }
}

function nova(fx, p, kind, c, hot, f) {
  const rise = 4 * f * (1 - f)
  const travel = 1 - (1 - f) ** 3
  const ice = kind === 'lake'
  const r = ice ? 3.09 : 4.37
  fx.field.disk(ice ? 3 : 6, p, c, r * (0.39 + travel), 1 - f, travel * 0.31, f)
  for (let i = 0; i < 10; i++) {
    const angle = (tau * i) / 10
    const dx = Math.cos(angle),
      dz = Math.sin(angle)
    const span = (1 + 0.19 * Math.sin(3.56 * i)) * r * travel
    a.set(p.x + span * dx, p.y - 0.68 + rise * 0.65, p.z + span * dz)
    b.copy(a)
    b.x += dx * rise
    b.z += dz * rise
    b.y += rise * (1.04 + 2.55 * (1 + Math.cos(4.31 * i)) * 0.5)
    fx.dash(a, b, c, rise * (ice ? 0.375 : 0.192))
    fx.dash(a, b, hot, rise * 0.093)
    if (!(i % 2)) fx.glow(b, hot, rise * (ice ? 1.62 : 2.53))
  }
}
export function drawStrike(fx, shot) {
  const { kind, age, target: p, source } = shot
  const [c, hot] = palettes[kind] ?? palettes.rust
  const f = sat(age / 0.81)
  if (f >= 1) return
  if (kind === 'railgun' || kind === 'titan' || kind === 'warden') core(fx, shot, hot, c, f)
  else if (kind === 'city' || kind === 'hive') {
    lightning(fx, source, p, age, hot, 47)
    for (const side of [-1, 1]) {
      a.copy(p)
      a.x += side * 4.57
      lightning(fx, p, a, age - 0.083, hot, 72 + side)
    }
  } else if (age < 0.23) {
    fx.dash(source, p, hot, 0.31 * (1 - age / 0.23))
    fx.glow(source, c, 3.8 * (1 - age / 0.23))
  }
  if (kind === 'wind' || kind === 'marsh') {
    for (let j = 0; j < 4; j++) {
      const r = 1.36 + f * 2.67
      a.copy(p)
      a.y += (j - 1) * 0.71 + f * 1.7
      fx.field.disk(4, a, c, r, (1 - f) * 0.71, f * 0.63 + j * 0.1)
    }
  } else nova(fx, p, kind, c, hot, f)
  fx.field.disk(2, p, hot, 1 + 6.48 * f, 1 - f, f * 0.23)
  fx.field.glint(p, c, 6.23, sat(1 - f * 2))
  fx.glow(p, c, 5.75 * (1 - f))
  fx.orb(p, clear, 1.05 * sat(1 - f * 2.23))
}
