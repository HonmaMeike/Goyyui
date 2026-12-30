import { Euler, Quaternion } from 'three'

// Coordinates are local to the character, with the bell and glove twists
// kept independent of the upper-arm roll. The same pose can be sampled in
// either direction without accumulating drift.
const clamp = (x) => Math.min(1, Math.max(0, x))
const angles = new Euler()
const turn = (x, y, z, out = new Quaternion()) => out.setFromEuler(angles.set(x, y, z, 'ZXY'))
const aim = (x, y, z) => turn(-Math.atan2(z, Math.hypot(x, y)), 0, Math.atan2(x, -y))
// Cache the endpoints of each arc, not the live transforms. Animations may
// add small secondary motions on top of this pose between samples.
const arcs = [
  {
    id: 'L',
    upper: [aim(-0.145, -0.156, -0.018), aim(-0.226, 0.199, 0.107)],
    lower: [aim(-0.126, -0.135, -0.017), aim(-0.043, 0.264, 0.113)],
  },
  {
    id: 'R',
    upper: [aim(0.145, -0.156, -0.018), aim(0.131, -0.155, 0.11)],
    lower: [aim(0.126, -0.135, -0.017), aim(0.106, 0.09, 0.17)],
  },
]
const palmDown = turn(0.06, 1.43, -0.69),
  salute = turn(0.27, 0, -3.48)
const lower = new Quaternion(),
  glove = new Quaternion(),
  hanger = new Quaternion()

export function poseLimbs(body, amount = 1, joints) {
  const t = clamp(amount)
  const node = (name) => (joints ? joints[name] : body.getObjectByName(name))
  const mix = (a, b) => a + (b - a) * t
  for (const arc of arcs) {
    const id = arc.id,
      left = id === 'L'
    const arm = node('arm' + id),
      elbow = node('elbow' + id),
      hand = node('hand' + id)
    const upper = arm.quaternion.slerpQuaternions(arc.upper[0], arc.upper[1], t)
    lower.slerpQuaternions(arc.lower[0], arc.lower[1], t)
    if (left) glove.slerpQuaternions(palmDown, salute, t)
    else turn(mix(-0.32, -0.63), 0, mix(0.61, 0.38), glove)
    const a = mix(1, left ? 1.494 : 1.08),
      b = mix(1, left ? 1.58 : 1.183)
    const width = mix(1, left ? 1.085 : 1.06)
    if (left) arm.position.set(mix(-0.255, -0.296), mix(1.392, 1.471), 0.117 * t)
    else arm.position.set(0.255, 1.392, 0)
    node('sleeve' + id).scale.set(width, a, width)
    elbow.position.y = -0.214 * a
    elbow.quaternion.copy(upper).invert().multiply(lower)
    node('fore' + id).scale.set(width, b, width)
    const cuff = node('cuff' + id)
    cuff.scale.setScalar(width)
    cuff.position.y = (width - b) * 0.184
    hand.position.y = -0.184 * b
    hand.quaternion.copy(lower).invert().multiply(glove)
    hand.scale.setScalar(mix(1, left ? 1.25 : 1.17))
    if (left) {
      // The sailor pinches the brim. Other crew open their fingers to wave.
      node('gripL').rotation.x = t * (node('gripR') ? 0.205 : 1.07)
      const cape = node('capeL')
      if (cape) {
        const pull = 1 - (1 - t) ** 5,
          loft = Math.sin(Math.PI * t ** 0.62),
          tuck = 16 * t * (1 - t) ** 6
        cape.rotation.set(
          0.07 * pull - 0.61 * loft,
          -0.27 * pull - 0.38 * loft,
          -0.233 * pull - 0.22 * loft,
          'YZX',
        )
        cape.position.set(
          -0.255 + 0.016 * pull + 0.057 * tuck,
          1.392 + 0.011 * pull + 0.051 * loft + 0.06 * tuck,
          -0.126 * pull - 0.085 * loft,
        )
      }
    } else {
      const bell = node('bell')
      if (bell) {
        bell.scale.setScalar(1 / hand.scale.x)
        bell.quaternion
          .copy(glove)
          .invert()
          .multiply(turn(mix(-0.09, -0.245), 0, mix(0.08, 0.155), hanger))
      }
    }
  }
  node('thighL').rotation.set(-0.37 * t, 0, 0.32 * t)
  node('thighL').position.y = 0.9551 + 0.018 * Math.sin(Math.PI * Math.min(t * 1.6, 1))
  node('kneeL').rotation.set(0.88 * t, -0.06 * t, -0.675 * t)
  node('bootL').rotation.set(-0.172 * t, 0.26 * t, 0.105 * t)
  node('thighR').rotation.z = -0.072 * t
  node('kneeR').rotation.z = 0.024 * t
  node('bootR').rotation.z = 0.048 * t
  node('thighR').position.y = 0.9555
}
