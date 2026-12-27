import { Batch, T, PI, TAU, clamp, group, place, random, vec } from './scene.js'
import { impactTimes, warning, arrivalAt, clearAt } from './freightRun.js'

export const freightRail = 4.85
const center = 1.6
const iron = 0x253341,
  gold = 0xffba16,
  cream = 0xffedb7,
  glass = 0x156479,
  vermilion = 0xc63c17
const sides = [-1, 1]

function trolley(parent) {
  const body = new Batch(),
    lamps = new Batch(),
    load = new Batch()
  body.box(iron, 0, 0.51, 0, 5.62, 0.21, 0.53)
  for (const s of sides) {
    const x = s * 1.46
    body.shade(x, 0, 2.18, 1.25, 0.138, 0.76)
    body.box(iron, x, 0.57, 0, 2.73, 0.26, 1.48)
    body.box(gold, x, 0.71, 0, 2.68, 0.15, 1.5)
    for (const q of sides) {
      const z = q * 0.74
      body.box(vermilion, x, 0.54, z, 2.6, 0.1, 0.04)
      body.box(cream, x, 0.63, z, 2.6, 0.056, 0.04)
      body.box(iron, x + s * 1.31, 0.45, z * 0.71, 0.25, 0.21, 0.3)
    }
  }
  // Short, round-nosed inspection engine with wrap-around windshield.
  for (const [y, r, h, c] of [
    [0.99, 0.71, 0.51, gold],
    [1.24, 0.73, 0.1, cream],
    [1.48, 0.67, 0.41, glass],
    [1.73, 0.72, 0.16, gold],
  ]) {
    body.cyl(c, 1.77, y, 0, r, r, h, 14)
    body.box(c, 1.07, y, 0, 1.41, h, 2 * r)
  }
  body.cyl(gold, 1.77, 1.86, 0, 0.51, 0.72, 0.13, 14)
  body.box(gold, 1.12, 1.86, 0, 1.34, 0.14, 1.02)
  body.box(iron, 2.43, 1.47, 0, 0.09, 0.4, 0.08)
  body.box(iron, 0.74, 1.96, 0, 0.61, 0.09, 0.76)
  for (let k = 0; k < 4; k++) body.box(0x708384, 0.53 + k * 0.14, 2.01, 0, 0.045, 0.055, 0.63)
  body.cyl(iron, 1.55, 1.97, 0, 0.19, 0.24, 0.09, 8)
  lamps.cyl(0xff6d18, 1.55, 2.12, 0, 0.12, 0.16, 0.23, 8)
  for (const s of sides) {
    for (const x of [0.41, 1.11, 1.8]) body.box(gold, x, 1.48, s * 0.66, 0.093, 0.48, 0.087)
    body.box(0x71c9d0, 1.48, 1.55, s * 0.677, 0.39, 0.066, 0.016)
    for (let k = 0; k < 4; k++) body.box(iron, 0.6 + k * 0.16, 1, s * 0.71, 0.075, 0.24, 0.028, -0.31)
    body.box(cream, 1.51, 1, s * 0.72, 0.47, 0.28, 0.037)
    for (const q of sides)
      body.box(vermilion, 1.51 + q * 0.108, 1.054, s * 0.75, 0.26, 0.045, 0.037, q * 0.53)
    body.cyl(iron, 2.39, 1.01, s * 0.34, 0.176, 0.176, 0.2, 10, PI / 2)
    lamps.cyl(0xffffbb, 2.5, 1.01, s * 0.34, 0.132, 0.132, 0.07, 10, PI / 2)
    lamps.box(0xff3719, -2.84, 0.68, s * 0.49, 0.079, 0.12, 0.21)
    body.box(iron, -1.46, 0.81, s * 0.71, 2.69, 0.071, 0.089)
  }
  // One draw, removing a whole crate at a time as the manifest changes.
  for (let j = 0; j < 3; j++) {
    const x = -0.61 - j * 0.85
    load.box(0xba5224, x, 1.11, 0, 0.81, 0.66, 1.22)
    load.box(0xeb8730, x, 1.43, 0, 0.82, 0.078, 1.24)
    load.box(0x7f3222, x, 1.12, 0, 0.83, 0.11, 1.25)
    for (const s of sides) load.box(cream, x + s * 0.249, 1.13, 0, 0.069, 0.73, 1.28)
    load.box(cream, x, 1.481, 0, 0.29, 0.026, 0.47)
    load.box(vermilion, x, 1.503, 0, 0.14, 0.027, 0.12)
  }
  const wheel = new Batch()
  for (const s of sides) {
    const z = s * 0.54
    wheel.cyl(iron, 0, 0, z, 0.27, 0.27, 0.21, 12, 0, 0, PI / 2)
    wheel.cyl(0x8e8b79, 0, 0, s * 0.66, 0.19, 0.19, 0.064, 12, 0, 0, PI / 2)
    wheel.box(iron, 0, 0, s * 0.7, 0.34, 0.088, 0.042)
    wheel.cyl(gold, 0, 0, s * 0.74, 0.086, 0.086, 0.07, 6, 0, 0, PI / 2)
  }
  const axles = [-2.31, -0.62, 0.59, 2.13].map((x) => {
    const axle = place(parent, wheel.build(), x, 0.396, 0)
    axle.castShadow = false
    return axle
  })
  parent.add(body.build(), lamps.build('light'))
  return { axles, crates: place(parent, load.build()) }
}

function shield(parent) {
  const g = new T.SphereGeometry(1, 28, 12, 0, TAU, 0, PI / 2)
  const m = new T.ShaderMaterial({
    uniforms: { power: { value: 1 }, sweep: { value: 0 }, precise: { value: 0 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      varying float edge;
      varying vec2 v;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        edge=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
        v=uv;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      varying float edge;
      varying vec2 v;
      uniform float power;
      uniform float sweep;
      uniform float precise;
      // Interlocking field cells and a single wave travelling up the dome.
      // Analytic edges stay crisp without post-processing on mobile WebGL.
      void main(){
        vec2 cell=v*vec2(19.,6.);
        vec2 spacing=vec2(1.,1.73205);
        vec2 a=mod(cell,spacing)-.5*spacing;
        vec2 b=mod(cell+.5*spacing,spacing)-.5*spacing;
        vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
        float d=max(q.x,dot(q,vec2(.5,.866025)));
        float grid=smoothstep(.425,.49,d)*(1.-smoothstep(.59,.96,v.y));
        float beam=1.-smoothstep(.025,.13,abs(v.y-sweep));
        float band=1.-smoothstep(.009,.04,abs(v.y-.09));
        float alpha=.065+.78*pow(edge,2.)+.5*band+.17*grid+.23*beam;
        vec3 field=mix(vec3(.035,.49,1.),vec3(.012,.91,.92),precise);
        gl_FragColor=vec4(mix(field,vec3(1.,.92,.37),max(band,.45*beam)),alpha*power);
      }`,
  })
  const mesh = place(parent, new T.Mesh(g, m), 0, 0.14, 0)
  mesh.scale.set(3.42, 2.8, 1.75)
  return mesh
}

// Evaluate the entire shot from simulation time, including after pausing,
// changing quality or restoring a fight. No particles enter the combat pool.
function trajectory(out, i, t) {
  const side = i === 1 ? -1 : 1
  const dx = side * (i === 2 ? 10 : 8.4)
  // Slow lift-off, then a steep dive. The last 150 ms lie inside
  // the shield and are replaced by sparks when it is active.
  const u = t * (0.4 + 0.6 * t)
  return out.set(center + dx * (1 - u), 1.04 + (1 - u) * (2.56 + 10.3 * u), freightRail + 7.2 * (1 - u))
}

function shell(parent) {
  const b = new Batch()
  b.cyl(0xffecd9, 0, 0.29, 0, 0, 0.19, 0.38, 8)
  b.cyl(0xff4824, 0, -0.052, 0, 0.19, 0.18, 0.32, 8)
  b.cyl(0xffcb31, 0, -0.35, 0, 0.12, 0.025, 0.35, 6)
  for (const s of sides) b.box(0xff4d1e, 0, -0.26, s * 0.19, 0.11, 0.24, 0.11)
  const head = place(parent, b.build('light'))
  const g = new T.BufferGeometry(),
    p = new T.BufferAttribute(new Float32Array(17 * 2 * 3), 3)
  const colors = [],
    indices = []
  for (let j = 0; j <= 16; j++) {
    for (let k = 0; k < 2; k++) colors.push(1, 0.08 + j * 0.039, 0.013)
    const a = j * 2
    if (j) indices.push(a - 2, a - 1, a, a, a - 1, a + 1)
  }
  g.setIndex(indices)
  g.setAttribute('position', p)
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const trail = place(
    parent,
    new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })),
  )
  trail.frustumCulled = false
  const point = vec(),
    direction = vec(),
    up = vec(0, 1, 0)
  return {
    head,
    trail,
    fly(i, t, still) {
      trajectory(head.position, i, t)
      trajectory(direction, i, t + 0.001)
        .sub(head.position)
        .normalize()
      head.quaternion.setFromUnitVectors(up, direction)
      trail.visible = !still
      if (still) return
      for (let j = 0; j <= 16; j++) {
        trajectory(point, i, Math.max(0, t - 0.017 * (16 - j)))
        const w = (0.092 * j) / 16
        p.setXYZ(2 * j, point.x - w, point.y + w, point.z)
        p.setXYZ(2 * j + 1, point.x + w, point.y - w, point.z)
      }
      p.needsUpdate = true
    },
  }
}

function sparks(parent, lite) {
  const b = new Batch(),
    r = random(18043)
  for (let i = 0; i < (lite ? 9 : 22); i++) {
    const a = r(0, TAU),
      x = Math.sin(a),
      z = Math.cos(a),
      y = r(-0.45, 1.62)
    b.bar(i % 2 ? 0xff611d : cream, x * 0.67, y * 0.67, z * 0.67, x, y, z, 0.061)
  }
  const m = new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  return place(parent, b.build(m))
}

export class BridgeFreight {
  constructor(parent, lite) {
    this.root = group(parent)
    this.cart = group(this.root)
    Object.assign(this, trolley(this.cart))
    this.shell = shell(this.root)
    this.shield = shield(this.cart)
    this.burst = sparks(this.root, lite)
  }
  update({ battle, scroll, still, view }) {
    const { time: t, freighter: f } = battle
    this.root.visible = !!f && !battle.result && t >= arrivalAt && t < clearAt
    if (!this.root.visible) return
    const approach = clamp(1 - (t - arrivalAt) / (impactTimes[0] - arrivalAt - 0.85), 0, 1)
    const leave = clamp(1 - (clearAt - t) / 2, 0, 1)
    const x = center - (60 + center) * approach ** 3 + (60 - center) * leave ** 3
    this.cart.position.set(x, 0, freightRail)
    this.crates.geometry.setDrawRange(0, (this.crates.geometry.attributes.position.count / 3) * f.crates)
    for (const axle of this.axles) axle.rotation.z = still ? 0 : -(scroll + x) / 0.27

    const remaining = (impactTimes[f.index] ?? 0) - t
    const blocked = f.guarded && remaining <= 0.15
    const flying = remaining >= 0 && remaining <= warning && !blocked
    this.shell.head.visible = this.shell.trail.visible = flying
    if (flying) this.shell.fly(f.index, 1 - remaining / warning, still)
    this.shield.visible = f.guarded || t - f.guardedAt < 0.52
    const uniforms = this.shield.material.uniforms
    uniforms.sweep.value = still ? 0.32 : clamp((t - f.guardAt) * 1.5, 0, 1.18)
    uniforms.precise.value =
      f.aim || (t >= f.guardedAt && f.guardedAt - f.guardAt < 0.79 && f.perfect) ? 1 : 0
    uniforms.power.value = still
      ? 1
      : f.guarded
        ? 1 + 0.52 * clamp(1 - (t - f.guardAt) / 0.33, 0, 1)
        : clamp(1 - (t - f.guardedAt) / 0.52, 0, 1)
    const protectedHit = blocked || f.guardedAt > f.hitAt
    const age = blocked ? 0.15 - remaining : protectedHit ? t - f.guardedAt + 0.15 : t - f.hitAt
    this.burst.visible = !still && view.preferences?.sparks !== false && age >= 0 && age < 0.58
    if (this.burst.visible) {
      trajectory(this.burst.position, blocked ? f.index : f.index - 1, protectedHit ? 1 - 0.15 / warning : 1)
      this.burst.scale.setScalar(0.31 + age * 4.2)
      this.burst.material.opacity = 1 - age / 0.58
      this.burst.material.color.set(protectedHit ? 0x7fffff : 0xffbb77)
    }
  }
  dispose() {
    this.shield.material.dispose()
    this.shell.trail.material.dispose()
    this.burst.material.dispose()
  }
}
