import { Vector3 } from 'three'

// Articulated luminous vanes share the projectile instance buffer. Project
// only the first target's crest above the volley, keeping the actual hit
// point visible beneath it. The ground effects still mark every target.
const right = new Vector3(),
  up = new Vector3(),
  front = new Vector3()
const pos = new Vector3(),
  u = new Vector3(),
  v = new Vector3(),
  center = new Vector3(),
  tip = new Vector3()
const sat = (x) => Math.max(0, Math.min(x, 1))
const pi = Math.PI,
  tau = pi * 2
const solar = 0xffba29,
  feather = 0xff4026,
  frost = 0x52d3ff

function vane(field, root, x, y, dx, dy, w, curve, c, t, alpha, scale) {
  const length = Math.hypot(dx, dy)
  if (length < 0.002 || alpha <= 0.01) return
  u.copy(right)
    .multiplyScalar(dx / length)
    .addScaledVector(up, dy / length)
  v.copy(up)
    .multiplyScalar(dx / length)
    .addScaledVector(right, -dy / length)
  pos
    .copy(root)
    .addScaledVector(right, (x + dx * 0.5) * scale)
    .addScaledVector(up, (y + dy * 0.5) * scale)
  field.plate(8, pos, c, length * 0.55 * scale, w * scale, alpha, t, curve, u, v)
}

function wings(fx, target, event, scale, open, alpha) {
  const { age, id } = event,
    fire = id === 79
  const field = fx.field
  const beat = Math.sin(age * 6.8 - 0.65)
  const rise = 2.09 + 1.95 * open + 0.45 * age
  center.copy(target).addScaledVector(up, scale * rise)
  const c = fire ? solar : 0x9976ff,
    hot = fire ? 0xffed84 : 0xffd9ff
  const spin = age * 0.189
  field.plate(1, center, c, 2.22 * scale, 2.22 * scale, alpha * 0.8, open, spin)
  field.plate(2, center, hot, 1.34 * scale, 1.34 * scale, alpha * 0.72, age, spin)
  // The electrical wings are angular. Zhaoge's secondary burn adds a
  // golden sun, long red primary feathers and a sweeping twin tail.
  for (let side = -1; side < 2; side += 2) {
    for (let j = 0; j < 5; j++) {
      const span = 4.83 - j * 0.57
      const a = 0.51 - j * 0.204 + (0.29 - 0.027 * j) * beat + (1 - open) * 0.9
      const x = side * (0.19 + 0.056 * j)
      vane(
        field,
        center,
        x,
        0.04 - j * 0.1,
        side * Math.cos(a) * span * open,
        Math.sin(a) * span,
        0.48 - 0.034 * j,
        (fire ? -0.32 : 0.31) * side,
        j < 2 ? c : fire ? feather : 0x6235ff,
        age * 1.55 - j * 0.09,
        alpha,
        scale,
      )
    }
    if (fire) {
      vane(
        field,
        center,
        0,
        -0.18,
        side * (0.74 + 0.42 * beat),
        -2.92 * open,
        0.45,
        -0.41 * side,
        feather,
        age,
        alpha,
        scale,
      )
      vane(field, center, 0, 0.1, side * 0.37, 1.47, 0.27, -0.26 * side, hot, age, alpha, scale)
    }
  }
  field.glint(center, hot, 3.45 * scale, alpha)
  fx.glow(center, c, 3.83 * scale * alpha)
  fx.orb(center, hot, 0.29 * scale * alpha)
  if (fire) {
    for (let j = 0; j < 7; j++) {
      const x = (j - 3) * 1.06
      const f = (age * 1.43 + j * 0.313) % 1
      tip
        .copy(center)
        .addScaledVector(right, x * (0.68 + 0.37 * f) * scale)
        .addScaledVector(up, (1.4 + f * 2.38) * scale)
      fx.glow(tip, solar, scale * (1 - f) * alpha * 0.96)
    }
  }
  // A single bolt connects the emblem and the struck section.
  if (age < 0.09 || age > 1.04) return
  pos.copy(center)
  const frame = Math.floor(age * 14)
  const strong = alpha * scale * sat((1.04 - age) * 4)
  for (let j = 1; j <= 9; j++) {
    const f = j / 9
    tip
      .lerpVectors(center, target, f)
      .addScaledVector(right, Math.sin(pi * f) * 0.53 * Math.sin(31.76 * j + frame) * scale)
    fx.dash(pos, tip, fire ? feather : c, 0.192 * strong)
    fx.dash(pos, tip, hot, 0.082 * strong)
    pos.copy(tip)
  }
}
function flight(fx, p, age, scale, open, alpha) {
  // Three arrowheads separate, bank and dive toward the points of contact.
  const f = sat((age - 0.28) * 1.84)
  for (let j = -1; j <= 1; j++) {
    center
      .copy(p)
      .addScaledVector(up, (3.65 + Math.abs(j) * 1.46 - 2.37 * f * f) * scale)
      .addScaledVector(right, 3.12 * j * open * (1 - 0.84 * f * f) * scale)
    for (let side = -1; side < 2; side += 2) {
      vane(
        fx.field,
        center,
        0,
        0,
        side * 1.28 + j * 0.61 * f,
        1.25,
        0.32,
        -0.24 * side,
        solar,
        f,
        alpha,
        scale,
      )
    }
    fx.field.glint(center, 0xffd07b, 1.89 * scale, alpha)
    tip
      .copy(center)
      .addScaledVector(up, scale * 1.88)
      .addScaledVector(right, j * f * 1.2 * scale)
    fx.dash(center, tip, 0xffe994, 0.124 * alpha * scale)
  }
}
function cut(fx, p, t, scale, alpha) {
  center.copy(p).addScaledVector(up, scale * 1.2)
  for (let side = -1; side < 2; side += 2) {
    const time = t - (side === 1 ? 0.32 : 0.21)
    const f = sat(time * 5.1)
    if (!f) continue
    const x = side * 4.27 * (1 + 0.21 * f)
    vane(
      fx.field,
      center,
      -x,
      4.67,
      2 * x * f,
      -8.4 * f,
      0.73 * sat(1.5 - f),
      side * 0.33,
      0xff1754,
      f,
      alpha,
      scale,
    )
    vane(fx.field, center, -x, 4.79, 2 * x * f, -8.4 * f, 0.2, side * 0.35, 0xffdbab, f, alpha, scale)
    tip
      .copy(center)
      .addScaledVector(right, x * (2 * f - 1) * scale)
      .addScaledVector(up, (4.67 - 8.4 * f) * scale)
    fx.field.glint(tip, 0xff2951, 3.6 * scale, alpha)
  }
}
export function drawCrest(fx, event, camera) {
  const { age, style, targets } = event
  const p = targets[0]
  if (!p || age >= 1.22) return
  const open = 1 - (1 - sat(age / 0.395)) ** 3
  const alpha = sat(age * 7) * sat((1.22 - age) * 2.85)
  right.set(1, 0, 0).applyQuaternion(fx.eye)
  up.set(0, 1, 0).applyQuaternion(fx.eye)
  front.set(0, 0, 1).applyQuaternion(fx.eye)
  const depth = pos.subVectors(camera.position, p).dot(front)
  // Limit angular size in first person and on a narrow screen.
  const m = camera.projectionMatrix.elements
  const scale = Math.min(1.18, Math.max(0.17, depth * Math.min(0.073 / m[0], 0.064 / m[5])))
  if (style === 4) wings(fx, p, event, scale, open, alpha)
  if (style === 0) flight(fx, p, age, scale, open, alpha)
  if (style === 6) cut(fx, p, age, scale, alpha)
  if (style !== 3 && style !== 7) return
  const cold = style === 3
  center.copy(p).addScaledVector(up, (cold ? 3.29 : 1.28) * scale)
  if (cold) fx.field.plate(3, center, 0x75faff, 3.84 * scale, 3.84 * scale, alpha * 0.9, age, age * 0.092)
  const points = cold ? 6 : 10
  for (let j = 0; j < points; j++) {
    const a = (j * tau) / points + (cold ? -age * 0.092 * tau : age * 0.21)
    const x = Math.cos(a),
      y = Math.sin(a)
    const ring = cold ? 0.95 : 1.24 + 3.12 * open
    const len = cold ? 3.8 * open : 2.38 * open
    vane(
      fx.field,
      center,
      x * ring,
      y * ring,
      x * len,
      y * len,
      cold ? 0.44 : 0.41,
      cold ? 0.02 : 0.38,
      cold ? frost : solar,
      age,
      alpha,
      scale,
    )
  }
}
