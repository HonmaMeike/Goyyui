import { handles } from './bank.js'
import { Quaternion, Vector3 } from 'three'
import { poseLimbs } from './pose.js'
import { stances, plant } from './stance.js'
import { poseHands } from './hands.js'

// A greeting can arrive while the passenger is already doing something.
// Cross-fade only the releasing hand from its task to the same wave arc.
// These temporary transforms never keep a reference to anyone's geometry.
const arc = ['armL', 'sleeveL', 'elbowL', 'foreL', 'cuffL', 'handL', 'gripL'].map((name) => ({
  name,
  mirror: name.slice(0, -1) + 'R',
  p: new Vector3(),
  q: new Quaternion(),
  s: new Vector3(),
}))

function fingers(j, save, t, right) {
  for (const { name, mirror, p, q, s } of arc) {
    const part = j[right && !save ? mirror : name]
    if (save) {
      p.copy(part.position)
      q.copy(part.quaternion)
      s.copy(part.scale)
      if (right) {
        p.x *= -1
        q.y *= -1
        q.z *= -1
      }
    } else {
      part.position.lerp(p, t)
      part.quaternion.slerp(q, t)
      part.scale.lerp(s, t)
    }
  }
}

// Three-ball cascade. Each throw takes half a cycle, and neighbouring
// flights have opposite directions. Offset depth keeps the balls apart
// when their parabolic arcs cross in the frontal silhouette.
function juggle(j, time, wave) {
  const balls = [j.ball1, j.ball2, j.ball3]
  for (let i = 0; i < 3; i++) {
    const t = (time / 1.242 + i / 3 + 1 / 12) % 1
    const left = t < 0.5,
      u = (t * 2) % 1
    const x = (left ? 1 : -1) * (u * 2 - 1)
    const rise = 4 * u * (1 - u)
    const ball = balls[i]
    ball.position.set(
      0.189 * x,
      0.027 + rise * (0.298 - 0.047 * wave),
      0.012 + (left ? 1 : -1) * 0.082 * rise,
    )
    ball.rotation.y = 2 * Math.PI * t
  }
}

function expression(a, greeting, still, phase, dip) {
  const { emotion, id, action } = a
  const nap = action === 'nap' && !greeting
  const blink = !still && !greeting && Math.abs((phase % (3.41 + (id % 5) * 0.171)) - 1.9) < 0.056
  const startle = greeting && emotion === 'surprise'
  const smile = greeting && !startle && (still || (a.hello > 0.21 && a.hello < 1.352))
  const wink = smile && emotion === 'wave'
  const eye = nap || blink ? 1 : smile ? 2 : 0
  if (!greeting && action === 'hello' && [19, 25, 43, 51, 53, 54, 57, 58, 62, 67, 69, 75, 76].includes(id)) {
    a.expression.set(
      id === 58 ? 2 : [19, 51, 54, 57, 76].includes(id) ? eye : 2,
      id === 58 ? eye : 2,
      id === 62 ? 1 : 0,
      1,
    )
    return
  }
  const mouth = nap
    ? 3
    : startle
      ? 2
      : smile
        ? emotion === 'joy'
          ? 1
          : 4
        : action === 'eat' && dip > 0.45
          ? 2
          : 0
  a.expression.set(
    wink && id % 2 ? 0 : eye,
    wink && !(id % 2) ? 0 : eye,
    mouth,
    startle ? 1.135 : nap ? 0.78 : 1,
  )
}

// The posed jacket, hands and braids have their own pivots. Do not include
// the planted boot in the breathing motion.
export function act(a, t, dt, still, azimuth = 0, portraitPitch = 0) {
  const { root, body, action, joints: j, id } = a
  a.hello = Math.max(0, a.hello - dt)
  const phase = still ? 0 : t + 1.345 * id
  const breath = Math.sin(phase * 2.4),
    work = Math.sin(phase * 5.2),
    look = Math.sin(phase * 1.307)
  const dip = Math.max(0, Math.sin(phase * 2.6))
  const greeting = a.hello > 0
  const amount = greeting ? (still ? 1 : Math.max(0, Math.min(1, (1.6 - a.hello) * 5, a.hello * 5))) : 0
  const wave = amount * amount * (3 - 2 * amount)
  const salute = action === 'hello' && id === 12 ? 1 : wave
  const pose = action === 'hello' ? stances[id] : null
  const seated = action === 'read' || action === 'eat'
  const resting = action === 'nap' ? 1 - wave : 0
  const walking = !still && action === 'walk'
  if (walking && !greeting) a.walkPhase = (a.walkPhase || 0) + dt * 1.215
  const swing = a.walkPhase || 0
  const travel = walking ? Math.cos(swing) : 0
  const step = walking && !greeting ? Math.sin(swing * 4) * Math.abs(travel) : 0
  const lift =
    !still && greeting && a.emotion === 'joy' ? 0.092 * wave * Math.abs(Math.sin(a.hello * 7.7)) : 0
  const rise = 0.007 * breath
  // Reset the trailing leg too. This matters after looking at a seated
  // passenger, waking them and returning to a reduced-motion still.
  j.thighR.rotation.set(0, 0, 0)
  j.kneeR.rotation.set(0, 0, 0)
  j.bootR.rotation.set(0, 0, 0)
  poseLimbs(body, salute, j)
  if (pose) plant(j, pose, 1 - wave * 0.2)
  const right = action === 'hello' && handles[id]?.[3] === null
  // Keep both hands around a tray, pet or machine. A one-handed
  // souvenir leaves the other hand free for a wave.
  const grip = action === 'hello' && handles[id]
  const flags = grip && id !== 1 && grip[0] !== null && grip[3] !== null
  expression(a, greeting, still, phase, dip)
  root.position.y = a.baseY + (walking ? 0.042 * Math.abs(step) : 0)
  body.position.set(action === 'fix' && !a.baseY ? -0.17 : 0, rise + lift, 0)
  const yaw = pose ? pose.yaw * (1 - 0.56 * wave) : 0
  body.rotation.y = (a.turn + 1.07 * travel) * (1 - wave) + yaw
  if (action === 'walk') root.position.x = a.home + (walking ? 0.53 * Math.sin(swing) : 0)
  if (action === 'nap') {
    root.rotation.set(-0.31 * resting, 0, 1.369 * resting)
    root.position.x = a.home + 1.061 * resting
    root.position.y += 0.37 * resting
  }
  if (seated) {
    body.position.y -= action === 'read' ? 0.405 : 0.456
    if (action === 'read') body.position.z = a.baseY > 0.45 ? 0.671 : 0.283
  }
  for (const s of [-1, 1]) {
    const side = s > 0 ? 'R' : 'L',
      leg = j['thigh' + side],
      knee = j['knee' + side]
    if (seated) {
      leg.rotation.set(-1.48, 0, s * 0.08)
      knee.rotation.set(1.504 + look * 0.141 * s, 0, 0)
      j['boot' + side].rotation.set(0.085, s * 0.103, 0)
      leg.position.y = 0.944
    } else {
      leg.rotation.x -= s * step * 0.49
      knee.rotation.x += Math.max(0, s * step) * 0.334
    }
    leg.position.y -= rise
  }
  if (a.fit) body.position.y -= a.fit.drop * (seated ? 0.61 : 1)
  const focus =
    action === 'fix'
      ? 0.206 + 0.085 * work
      : action === 'read'
        ? 0.24
        : action === 'eat'
          ? 0.175 - 0.122 * dip
          : 0
  const tilt = pose
    ? (id === 79 ? 0.148 : pose.tilt) * (1 - 0.75 * wave)
    : id === 12
      ? 0
      : (((id * 17) % 9) - 4) * 0.016
  j.neck.rotation.set(
    -0.035 + 0.019 * breath + focus * (1 - wave) + 0.128 * resting,
    -0.858 * yaw + 0.12 * salute + 0.047 * look + azimuth * wave - 0.37 * travel * (1 - wave),
    0.139 * salute + 0.021 * breath + tilt + 0.098 * resting,
    'YXZ',
  )
  j.neck.position.y = 1.555 + 0.006 * breath + (a.fit?.neck ?? (j.hem ? -0.018 : 0))
  if (greeting) j.neck.rotation.z += (a.emotion === 'joy' ? -0.112 : 0.065) * wave
  j.neck.rotation.x += portraitPitch
  if (id === 62) a.batonPhase = still ? -0.45 : (phase * 2 * Math.PI * 92) / 60
  // A wind instrument follows the lips before either wrist is solved.
  if (wave > 0 && !flags) fingers(j, true, wave, right)
  poseHands(a, breath, work, dip, step, flags ? wave : 0)
  if (wave > 0 && !flags) fingers(j, false, wave, right)
  if (greeting) {
    const s = right ? 'R' : 'L'
    if (!flags) {
      j['arm' + s].rotation.z += 0.105 * wave * work
      j['hand' + s].rotation.z += 0.19 * wave * Math.sin(phase * 12)
    }
  }
  for (const side of ['L', 'R']) {
    const drop = j['drop' + side]
    if (drop) {
      drop.rotation.z = -j.neck.rotation.z * 0.86 + 0.076 * Math.sin(phase * 3.6) + 0.041 * work * wave
      drop.rotation.x = 0.046 * Math.sin(phase * 3.5) * (side === 'L' ? 1 : -1)
    }
  }
  if (j.hem) {
    j.hem.scale.y = seated ? 0.326 : 1
    j.hem.rotation.set(seated ? -0.54 : 0.03 * step, 0.033 * breath, step * 0.058)
  }
  if (j.braidL) j.braidL.rotation.z = 0.027 * breath
  if (j.braidR) j.braidR.rotation.z = 0.034 * Math.sin(phase * 2)
  if (j.signalL) {
    j.signalL.rotation.z = 1.78 - 0.089 * breath - 1.27 * wave
    j.signalR.rotation.z = -0.25 + 0.044 * work - 0.338 * wave
  }
  if (j.anemometer) j.anemometer.rotation.set(0, -0.29 - 4.65 * phase - wave * 2, -0.204, 'ZYX')
  if (j.flyer) {
    j.flyer.position.y = 0.33 + 0.031 * work + 0.047 * wave
    j.flyer.rotation.z = 0.103 + 0.11 * breath
    j.rotor1.rotation.y = j.rotor4.rotation.y = phase * 21.98
    j.rotor2.rotation.y = j.rotor3.rotation.y = -phase * 21.98
  }
  // Resolve each miniature in its own space. The base stays anchored to
  // the two palm targets while its moving parts react to a greeting.
  if (j.trainTail) j.trainTail.rotation.y = -0.14 + 0.186 * breath + 0.23 * wave
  if (j.petHead) {
    j.petHead.rotation.set(0.049 * work, -0.21 * breath, -0.111 + 0.086 * look + 0.273 * wave)
  }
  if (j.projection) {
    j.projection.position.y = 0.114 + 0.019 * work + 0.089 * wave
    const flap = 0.35 + 0.23 * Math.sin(phase * 8.63) + 0.196 * wave
    j.wingL.rotation.y = -flap
    j.wingR.rotation.y = flap
  }
  if (j.planet) j.planet.rotation.y = 0.036 + 0.619 * phase
  if (j.prism) {
    j.prism.position.y = 0.096 + 0.028 * breath + 0.056 * wave
    j.prism.rotation.y = 0.69 + 0.76 * phase
  }
  if (j.lift) {
    j.lift.rotation.z = -0.138 + 0.052 * breath - 0.235 * wave
    const pinch = 0.086 - 0.114 * work + 0.318 * wave
    j.talonL.rotation.z = -pinch
    j.talonR.rotation.z = pinch
  }
  if (j.bladeL) {
    j.bladeL.rotation.z = -0.047 - 0.037 * breath - 0.32 * wave
    j.bladeR.rotation.z = -j.bladeL.rotation.z
  }
  if (j.wheel) j.wheel.rotation.z = -0.196 - 2.36 * phase - wave
  if (j.rabbit) {
    // Let the rim hide the ears before the next reveal.
    const tuck = still ? 0 : Math.max(0, Math.cos(phase * 1.28)) ** 5
    j.rabbit.position.y = 0.011 * work - 0.126 * tuck + 0.022 * wave
    j.rabbit.rotation.z = 0.095 * breath
    j.rabbit.scale.setScalar(1 - 0.558 * tuck)
  }
  if (j.malletL) {
    const beat = Math.sin(phase * 9.55)
    j.malletL.rotation.z = 0.16 + 0.48 * beat
    j.malletR.rotation.z = -0.16 + 0.48 * beat
  }
  if (j.ball1) juggle(j, phase, wave)
  if (j.satchel) j.satchel.rotation.x = 0.03 * breath
  if (j.bell) {
    j.bell.rotation.z += 0.065 * breath
    j.bell.visible = action === 'hello'
  }
}
