import { stances } from './stance.js'
import { handles } from './bank.js'
import { Euler, Quaternion, Vector3 } from 'three'

// Work in body space, including when sitting or facing the visitor.
// Limit reach with a softly bending elbow. Scaling the sleeves by exactly
// the joint distance also keeps the embroidered cuffs on the wrists.
const shoulder = new Vector3(),
  wrist = new Vector3(),
  goal = new Vector3()
const offset = new Vector3(),
  axis = new Vector3(),
  elbow = new Vector3()
const handle = new Vector3(),
  lips = new Vector3()
const palm = new Quaternion(),
  forearm = new Quaternion(),
  angles = new Euler()
const down = (v, q) =>
  q.setFromEuler(angles.set(-Math.atan2(v.z, Math.hypot(v.x, v.y)), 0, Math.atan2(v.x, -v.y), 'ZXY'))

function hold(j, s, x, y, z, bend = -1, angle = 0.17, turn = -0.78, curl = -0.744) {
  const side = s < 0 ? 'L' : 'R'
  const arm = j['arm' + side],
    fore = j['elbow' + side],
    hand = j['hand' + side]
  arm.position.set(0.255 * s, 1.392, 0)
  palm.setFromEuler(angles.set(bend, turn * s, angle * s, 'ZXY'))
  const grip = j['grip' + side]
  if (grip) grip.rotation.x = curl
  if (grip || s < 0) offset.set(-s * 0.014, -0.088, 0.075)
  else offset.set(-0.06, -0.053, 0.062)
  shoulder.copy(arm.position)
  wrist
    .copy(offset)
    .applyQuaternion(palm)
    .negate()
    .add(goal.set(x, y, z))
  axis.subVectors(wrist, shoulder)
  const d = axis.length()
  axis.normalize()
  const scale = Math.max(1, d / 0.38)
  const top = 0.214 * scale,
    bottom = 0.184 * scale
  const mid = (top * top - bottom * bottom + d * d) / (2 * Math.max(d, 0.001))
  elbow.set(s * 0.59, -1, -0.36)
  elbow.addScaledVector(axis, -elbow.dot(axis)).normalize()
  elbow.multiplyScalar(Math.sqrt(Math.max(0, top * top - mid * mid))).addScaledVector(axis, mid)
  down(elbow, arm.quaternion)
  down(wrist.sub(shoulder).sub(elbow), forearm)
  fore.quaternion.copy(arm.quaternion).invert().multiply(forearm)
  hand.quaternion.copy(forearm).invert().multiply(palm)
  const width = 1 + Math.min(0.13, (scale - 1) * 0.4)
  j['sleeve' + side].scale.set(width, scale, width)
  fore.position.y = -top
  j['fore' + side].scale.set(width, scale, width)
  j['cuff' + side].position.y = (width - scale) * 0.184
  j['cuff' + side].scale.setScalar(width)
  hand.position.y = -bottom
  hand.scale.setScalar(1)
}
function two(j, x1, y1, z1, x2, y2, z2) {
  hold(j, -1, x1, y1, z1)
  hold(j, 1, x2, y2, z2)
}

// The hands and the miniature share a transform. A larger prop changes
// the two wrist positions along with its silhouette.
const presentationScale = {
  6: 1.21,
  7: 1.19,
  8: 1.21,
  9: 1.11,
  10: 1.24,
  11: 1.187,
  13: 1.19,
  14: 1.38,
  15: 1.15,
  16: 1.29,
  17: 1.12,
  18: 1.3,
  19: 1.41,
  20: 1.42,
  21: 1.383,
  22: 1.32,
  23: 1.23,
  24: 1.59,
  25: 1.28,
  26: 1.44,
  27: 1.24,
  28: 1.23,
  29: 1.27,
  30: 1.42,
  31: 1.25,
  32: 1.13,
  33: 1.094,
  34: 1.28,
  35: 1.104,
  36: 1.204,
  37: 1.189,
  38: 1.338,
  39: 1.26,
  40: 1.48,
  41: 1.39,
  42: 1.27,
  43: 1.25,
  44: 1.31,
  45: 1.17,
  46: 1.48,
  47: 1.49,
  48: 1.24,
  49: 1.28,
  50: 1.38,
  51: 1.29,
  52: 1.31,
  53: 1.32,
  54: 1.25,
  55: 1.29,
  56: 1.33,
  57: 1.29,
  58: 1.45,
  59: 1.34,
  60: 1.2,
  61: 1.411,
  62: 1.27,
  63: 1.438,
  64: 1.64,
  65: 1.43,
  66: 1.25,
  67: 1.33,
  68: 1.57,
  69: 1.38,
  70: 1.53,
  71: 1.26,
  72: 1.46,
  73: 1.42,
  74: 1.05,
  75: 1.12,
  76: 1.48,
  78: 1.19,
  79: 1.039,
}

export function poseHands(a, breath, work, dip, step, flags) {
  const { joints: j, action, prop, id } = a
  const obj = j.prop
  const height = 1.195 + breath * 0.009
  if (action === 'hello') {
    // The sailor's bell is attached to the right glove. The lion dancer
    // raises two paws, and the armourer's hands rest on his breastplate.
    if (id === 12) return
    const grip = handles[id]
    if (!grip) {
      for (const s of [-1, 1]) hold(j, s, s * 0.23, height + 0.205, 0.316, -1.797, 0.096, -1.234, -1.04)
      return
    }
    const [lx, ly, lz, rx, ry, rz, dx = 0, dy = 0, dz = 0] = grip
    const pose = stances[id]
    const handheld = lx === null || rx === null
    const level = [1, 5, 6, 16, 17, 18, 29, 32, 35, 37, 42, 49, 55, 57, 60, 68, 72, 74, 75].includes(id)
    const slide = handheld || id === 1 || id === 42 ? 0 : pose.slide
    let x = dx + slide,
      y = 1.2 + dy + flags * (0.081 + work * 0.032) + (id === 1 ? 0 : breath * 0.009),
      z = 0.433 + dz
    if (obj) {
      obj.scale.setScalar(presentationScale[id] || 1)
      obj.rotation.z = level ? 0 : pose.roll + 0.017 * breath
      if (id === 59 || id === 73) {
        // Saxophone reed / bamboo embouchure hole in the 300-unit sculpt
        // grid. Separate the instrument from the face when greeting.
        j.head.updateMatrix()
        j.neck.updateMatrix()
        lips
          .set(0, -44 / 300, 79.5 / 300)
          .applyMatrix4(j.head.matrix)
          .applyMatrix4(j.neck.matrix)
        if (id === 59) {
          obj.rotation.z = 0.03 + 0.053 * work
          handle.set(-20, 82.8, -25)
        } else {
          obj.rotation.z = 0.114 + 0.036 * breath
          handle.set(-12.72, -2.68, -8.3)
        }
        handle.multiplyScalar(obj.scale.x / 300).applyQuaternion(obj.quaternion)
        x = lips.x - handle.x
        y = lips.y - handle.y - 0.14 * flags
        z = lips.z - handle.z + 0.055 * flags
      }
      if (id === 62) {
        // The baton marks the beat with a quick drop and a longer rebound.
        const beat = 0.5 + 0.5 * Math.sin(a.batonPhase)
        const snap = beat * beat * beat
        x += 0.063 * Math.cos(0.5 * a.batonPhase)
        y += 0.104 - 0.126 * snap
        obj.rotation.z = 0.12 - 0.62 * snap + 0.174 * Math.sin(0.5 * a.batonPhase)
      }
      obj.position.set(x, y, z)
    }
    const supporting = id === 30 || id === 46 || id === 47 || id === 60 || id === 66 || id === 68 || id === 71
    const grasp = (s, gx, gy, gz) => {
      if (gx === null && id === 62)
        return hold(
          j,
          s,
          -0.561,
          1.289 + 0.086 * Math.sin(a.batonPhase * 0.5),
          0.316,
          -1.91,
          -0.079,
          -0.296,
          0.049,
        )
      if (gx === null && (id === 58 || id === 63))
        return hold(j, s, s * 0.531, 1.289 + breath * 0.061, 0.348, -1.548, 0.46, -0.236, -0.194)
      if (gx === null && (id === 19 || id === 65))
        return hold(j, s, 0.418, 1.506, 0.271, -2.663, 0.24, -1.08, -1.087)
      if (gx === null) return hold(j, s, s * 0.357, 1.02, 0.026, -0.159, 0.234, -1.193, -0.48)
      if (obj) {
        handle.set(gx, gy, gz).multiply(obj.scale).applyQuaternion(obj.quaternion)
        gx = handle.x
        gy = handle.y
        gz = handle.z
      }
      if (supporting) return hold(j, s, x + gx, y + gy, z + gz, -1.49, -0.19, -0.52, -0.145)
      if (lx === null || rx === null) return hold(j, s, x + gx, y + gy, z + gz, -1.134, 0.022, -1.08, -0.97)
      hold(j, s, x + gx, y + gy, z + gz)
    }
    grasp(-1, lx, ly, lz)
    grasp(1, rx, ry, rz)
  } else if (prop === 'book') {
    obj.position.set(0, height + 0.003, 0.458)
    obj.rotation.x = 0.36 + 0.036 * breath
    two(j, -0.251, height - 0.036, 0.372, 0.251, height - 0.036, 0.372)
  } else if (prop === 'tray') {
    obj.position.set(0, height - 0.03, 0.435)
    two(j, -0.266, height - 0.063, 0.416, 0.266, height - 0.063, 0.416)
  } else if (prop === 'hammer') {
    hold(j, -1, -0.232, 1.083, 0.404, -1.63, 0.11, -0.98, -0.19)
    const hit = 0.5 + 0.5 * work
    hold(j, 1, 0.352, 1.403 - hit * 0.31, 0.317 + hit * 0.142, -1.2, 0.032, -0.92, -1.01)
    obj.position.copy(offset)
    obj.quaternion
      .copy(palm)
      .invert()
      .multiply(forearm.setFromEuler(angles.set(0.11 + hit * 1.657, -0.17, -0.124, 'YXZ')))
  } else if (prop === 'spoon') {
    hold(j, -1, -0.235, 1.063, 0.372, -1.119, 0.021, -0.493, -0.4)
    hold(j, 1, 0.275 - dip * 0.11, 1.113 + dip * 0.28, 0.38 + dip * 0.073, -1.36, -0.06, -1.23, -1.09)
    obj.position.copy(offset)
    obj.quaternion
      .copy(palm)
      .invert()
      .multiply(forearm.setFromEuler(angles.set(1.81 - dip * 2.039, -0.15, 0.26 + dip * 0.24, 'XYZ')))
  } else if (action === 'nap') {
    hold(j, -1, -0.08, 1.19, 0.284, -1.33, -0.44, -1.08, -0.22)
    hold(j, 1, 0.055, 1.255, 0.328, -1.37, -0.41, -1.11, -0.32)
  } else {
    for (const s of [-1, 1])
      hold(
        j,
        s,
        s * 0.375,
        1.018 + 0.062 * Math.abs(step),
        0.053 + step * s * 0.24,
        -0.311,
        0.232,
        -1.116,
        -0.46,
      )
  }
}
