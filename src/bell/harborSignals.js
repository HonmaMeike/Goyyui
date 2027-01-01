import * as T from 'three'
import { pivot } from '../tide/breakerRig.js'
import { Yard, pair, random, smoothstep, tau } from './harborLight.js'
import { brass, cream, steel, wood, wine, soot, sun, ember, pennant } from './harborWorks.js'

const { sin, cos, PI, max } = Math
const slate = 0x49425b,
  ivory = 0xfbe1ba

function headland(b, radius) {
  const rnd = random(4718)
  b.post(slate, 0, -0.45, 0, radius * 1.21, 3.38, radius * 0.76)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const x = sin(a) * radius,
      z = cos(a) * radius
    b.shard(
      i % 2 ? slate : 0x3e3448,
      x,
      -0.81,
      z,
      0.93 + rnd(),
      1.34 + rnd() * 1.27,
      0.91 + rnd(),
      rnd() * 0.6,
      a,
    )
    if (!b.lite) b.shard(steel, x * 1.21, -1.05, z * 1.21, 0.9, 0.84 + rnd() * 0.5, 0.85, 0.17, a)
  }
  b.post(soot, 0, 1.12, 0, radius * 0.93, 0.47, radius * 0.88, 12)
  b.post(wood, 0, 1.39, 0, radius * 0.87, 0.21, radius * 0.85, 12)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      r = radius * 0.77
    b.box(soot, sin(a) * r, 1.93, cos(a) * r, 0.12, 0.91, 0.12, 0, a)
    b.box(
      brass,
      sin(a + PI / 12) * r * 0.964,
      2.26,
      cos(a + PI / 12) * r * 0.964,
      r * 0.53,
      0.07,
      0.07,
      0,
      a + PI / 12,
    )
    if (i % 2) b.box(ember, sin(a) * r, 2.41, cos(a) * r, 0.2, 0.16, 0.2)
  }
}

function lighthouse(parent, material, lite) {
  const root = pivot(parent)
  const b = new Yard(lite)
  headland(b, 4.12)
  b.post(soot, 0, 1.79, 0, 2.24, 0.63, 1.86, 14)
  for (let i = 0; i < 5; i++) {
    const base = 1.818 - 0.134 * i
    b.post(i % 2 ? wine : ivory, 0, 2.678 + i * 1.206, 0, base, 1.21, base - 0.134, 16)
    b.post(wood, 0, 2.09 + i * 1.206, 0, base + 0.047, 0.067, base + 0.047, 16)
    if (i % 2) continue
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5,
        u = sin(a),
        v = cos(a)
      const h = 2.68 + i * 1.206
      b.plate(soot, u * (base - 0.055), h, v * (base - 0.055), 0.49, 0.87, 0.248, 0, a)
      b.box(ember, u * (base + 0.077), h, v * (base + 0.077), 0.26, 0.56, 0.04, 0, a)
    }
  }
  b.post(soot, 0, 8.21, 0, 1.22, 0.53, 1.91, 16)
  b.post(brass, 0, 8.47, 0, 1.94, 0.106, 1.94, 16)
  b.post(wine, 0, 8.68, 0, 1.07, 0.41, 1.07, 12)
  b.post(0x595364, 0, 9.44, 0, 0.86, 1.25, 0.86, 12)
  b.post(soot, 0, 10.12, 0, 1.43, 0.22, 1.43, 12)
  b.post(wine, 0, 10.65, 0, 1.49, 0.96, 0.24, 12)
  b.post(brass, 0, 11.46, 0, 0.16, 0.95, 0.041)
  b.shard(brass, 0, 11.14, 0, 0.41, 0.35, 0.41)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6,
      u = sin(a),
      v = cos(a)
    b.box(brass, u * 1.76, 8.86, v * 1.76, 0.072, 0.81, 0.072, 0, a)
    b.box(steel, sin(a + PI / 12) * 1.704, 9.25, cos(a + PI / 12) * 1.704, 0.94, 0.096, 0.098, 0, a + PI / 12)
    b.box(soot, u * 0.974, 9.44, v * 0.974, 0.093, 1.64, 0.104, 0, a)
    if (!lite) b.bar(brass, u * 1.48, 10.21, v * 1.48, 0, 11.21, 0, 0.047)
  }
  b.fit(root, material)
  const lens = new Yard(lite)
  lens.post(sun, 0, 9.44, 0, 0.94, 1.28, 0.94, 12)
  lens.post(ember, 0, 8.35, 0, 1.89, 0.12, 1.89, 12)
  return { root, lens: lens.fit(root, material) }
}

function battery(parent, material, lite) {
  const root = pivot(parent)
  const b = new Yard(lite)
  headland(b, 5.1)
  b.post(slate, 0, 2.06, 0, 3.42, 1.16, 3.21, 12)
  b.post(brass, 0, 2.62, 0, 3.29, 0.12, 3.29, 12)
  b.post(soot, 0, 2.96, 0, 2.76, 0.7, 2.76, 12)
  b.post(steel, 0, 3.47, 0, 3.12, 0.33, 2.63, 12)
  pennant(b, 2.37, 6.42, -2.23, 1.2)
  b.post(wood, 2.37, 3.21, -2.23, 0.116, 2.65)
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6
    b.box(wine, 3.26 * sin(a), 2.05, 3.26 * cos(a), 1.38, 0.95, 0.31, 0, a)
    b.box(brass, 3.42 * sin(a), 2.05, 3.42 * cos(a), 0.74, 0.21, 0.061, 0, a)
  }
  b.fit(root, material)
  const yaw = pivot(root, 0, 5.09)
  const cradle = new Yard(lite)
  for (const s of pair) {
    cradle.plate(wine, s * 1.48, -0.34, 0, 3.81, 2.79, 0.77, -0.21 * s, (s * PI) / 2)
    cradle.tube(soot, s * 1.75, 0, 0, s * 2.07, 0, 0, 1.06, 0.88, 12)
    cradle.tube(brass, s * 2.07, 0, 0, s * 2.22, 0, 0, 0.68, 0.68, 10)
    cradle.tube(soot, s * 2.22, 0, 0, s * 2.31, 0, 0, 0.51, 0.45, 10)
    for (let j = 0; j < 3; j++) {
      cradle.box(cream, s * 1.56, -0.79 + j * 0.32, 1.65, 0.41, 0.146, 0.15)
      cradle.box(slate, s * 1.71, -0.79 + j * 0.34, -1.61, 0.64, 0.18, 1.54)
    }
  }
  cradle.fit(yaw, material)
  const pitch = pivot(yaw)
  const barrels = new Yard(lite)
  barrels.plate(steel, 0, 0, -0.95, 2.39, 2.22, 2.73)
  barrels.plate(soot, 0, 0, -2.34, 2.03, 1.97, 0.54)
  barrels.plate(brass, 0, 0.86, 0.05, 0.73, 0.86, 2.25)
  for (const s of pair) {
    const x = s * 0.634
    for (const [z, r, h, tone] of [
      [1.14, 0.62, 2.94, slate],
      [0.81, 0.67, 0.39, brass],
      [2.36, 0.67, 0.5, wine],
      [3.62, 0.42, 2.46, soot],
      [3.21, 0.469, 0.22, brass],
      [4.61, 0.48, 0.22, brass],
      [5.34, 0.59, 1.24, steel],
      [5.92, 0.62, 0.22, brass],
      [6.04, 0.481, 0.08, 0x160f25],
    ])
      barrels.disk(tone, x, 0, z, r, h, 12)
    if (!lite) barrels.bar(brass, x, 0.55, 0.5, x, 0.55, 2.47, 0.14)
  }
  const recoil = barrels.fit(pitch, material)
  const power = new Yard(lite)
  for (const s of pair) {
    power.disk(ember, s * 0.634, 0, 3.54, 0.461, 0.16, 12)
    power.disk(sun, s * 0.634, 0, 6.08, 0.281, 0.02, 12)
  }
  const signal = power.fit(recoil, material)
  return { root, yaw, pitch, recoil, signal }
}

const axis = new T.Vector3(0, 0, 1),
  dir = new T.Vector3(),
  dest = new T.Vector3(),
  muzzle = new T.Vector3()

// A soft-edged frustum. Expand from a finite lens aperture and lose density
// gradually in the mist, including on a camera looking into the lamp.
function shaft(parent, laser) {
  const geo = new T.PlaneGeometry(1, 1, 1, 7)
  if (laser) {
    // Both barrels converge on the same impact. Duplicate only the strip
    // vertices and encode the barrel side in their unused local Z.
    const p = geo.attributes.position,
      uv = geo.attributes.uv
    const points = [],
      tex = [],
      indices = []
    for (const side of pair) {
      const base = points.length / 3
      for (let j = 0; j < p.count; j++) {
        points.push(p.getX(j), p.getY(j), side)
        tex.push(uv.getX(j), uv.getY(j))
      }
      for (const i of geo.index.array) indices.push(i + base)
    }
    geo.setIndex(indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
    geo.deleteAttribute('normal')
  }
  const mesh = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      uniforms: {
        radius: { value: new T.Vector2(laser ? 0.103 : 0.61, laser ? 0.048 : 3.96) },
        spacing: { value: new T.Vector3() },
        tint: { value: laser ? new T.Vector3(1.8, 0.537, 0.134) : new T.Vector3(1, 0.626, 0.245) },
        power: { value: 1 },
      },
      vertexShader: `
      varying vec2 density;
      uniform vec2 radius;
      uniform vec3 spacing;
      void main(){
        vec4 start=modelViewMatrix[3], axis=modelViewMatrix[2];
        vec4 shift=viewMatrix*vec4(spacing*position.z,0.);
        start+=shift;
        axis-=shift;
        vec4 v=start+axis*uv.y;
        vec2 along=start.xy*axis.z-axis.xy*start.z;
        vec2 side=vec2(-along.y,along.x)/max(.001,length(along));
        v.xy+=side*position.x*2.*mix(radius.x,radius.y,uv.y);
        density=vec2(uv.y,position.x*2.);
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader: `
      varying vec2 density;
      uniform float power;
      uniform vec3 tint;
      void main(){
        float center=abs(density.y);
        float a=(1.-smoothstep(.44,1.,center))*(1.-smoothstep(.0,1.,density.x));
        a*=.72+.21*pow(max(0.,1.-center),2.)+.07*cos(23.*center);
        gl_FragColor=vec4(tint,a*power);
        #include <colorspace_fragment>
      }`,
    }),
  )
  mesh.frustumCulled = false
  parent.add(mesh)
  return mesh
}
function point(mesh, from, to, power, length) {
  dir.subVectors(to, from)
  mesh.position.copy(from)
  mesh.scale.z = length || dir.length()
  mesh.quaternion.setFromUnitVectors(axis, dir.normalize())
  mesh.material.uniforms.power.value = power
}

export class Signals {
  constructor(root, material, lite) {
    this.light = lighthouse(root, material, lite)
    this.beam = shaft(root, false)
    this.gun = battery(root, material, lite)
    this.fire = shaft(root, true)
  }
  sync(g, t, tall, still, bulbs, u, enemies, eye) {
    const { leg, route, age, gunFlash = 0, gunX = 0, gunZ = 0 } = g
    const { light, gun, beam, fire } = this
    const choice = leg === 2,
      boss = leg === 5
    const offset = choice ? (tall ? 1.58 : 5.2) * Math.tanh((9 - age) * 0.158) : 2.41 * cos(t * 0.09)
    const yaw = tall ? 1.06 : 0.4
    const depth = tall ? 29 : 23
    const gap = tall ? 6.24 : 13.3
    const mark = (m, sign) => {
      const side = gap * sign + offset
      m.position.set(-depth * sin(yaw) + side * cos(yaw), 0, -depth * cos(yaw) - side * sin(yaw))
      if (boss) m.position.set(sign * 22.1, 0, -32)
      if (leg === 1) m.position.set(tall ? -47 : -42 - g.meters * 0.17, 0, tall ? -13 : -24)
      m.scale.setScalar(leg === 1 ? 0.86 : 1)
    }
    mark(light.root, -1)
    mark(gun.root, 1)
    // Don't put the lens inside the masonry during a manual orbit.
    const clear = (p, h) => {
      const q = (p.x * eye.x + p.z * eye.z) / max(0.01, eye.x ** 2 + eye.z ** 2)
      return q <= 0 || q > 1.09 || eye.y * q > h || Math.hypot(p.x - q * eye.x, p.z - q * eye.z) > 4.71
    }
    light.root.visible =
      (leg === 1 || choice || (leg >= 4 && route === 'light')) && clear(light.root.position, 12.1)
    gun.root.visible = (choice || (leg >= 4 && route === 'gun')) && clear(gun.root.position, 7.44)
    beam.visible = light.lens.visible = light.root.visible && route === 'light'
    gun.signal.visible = gun.root.visible && route === 'gun'
    fire.visible = gun.signal.visible && gunFlash > 0
    const active = gun.signal.visible ? gun.root : light.root
    u.beacon.value.set(
      active.position.x,
      active.position.z,
      active.visible ? 4.87 : -99,
      beam.visible ? 1 : 0,
    )
    if (light.root.visible) {
      const p = light.root.position
      muzzle.set(p.x, 9.44 * light.root.scale.y, p.z)
      if (beam.visible) {
        const h = boss ? 6.1 : 2.39
        dest.set(
          (boss ? 3.1 : 7.91) * sin(t * 0.86) + (boss ? 0 : 6.13),
          h + 0.68 * sin(t * 1.7),
          boss ? -10 : 0,
        )
        if (gunFlash > 0) dest.lerp(dir.set(gunX, g.gunY ?? h, gunZ), smoothstep(gunFlash, 0, 0.74))
        point(beam, muzzle, dest, 0.82 + 0.37 * gunFlash, muzzle.distanceTo(dest) + 5)
        bulbs.add(p.x, muzzle.y, p.z + 0.57, 10, 1.29)
        bulbs.add(dest.x, dest.y, dest.z, 6.6, 0.39)
      }
    }
    if (!gun.root.visible) return
    const p = gun.root.position
    const wait = (g.shoreAt ?? Infinity) - age
    let track = gunFlash > 0 ? 1 : g.calls && wait > 4 ? smoothstep(wait, 4.91, 5.84) : 0
    dest.set(gunX, g.gunY ?? (boss ? 6.2 : 1.34), gunZ)
    if (gun.signal.visible && !still && !track && wait < 1.08) {
      let lead
      for (const enemy of enemies || [])
        if (enemy.hp > 0 && enemy.age > 0.25 && (!lead || enemy.hp > lead.hp)) lead = enemy
      if (lead) {
        dest.set(lead.x, lead.y, lead.z)
        track = 1 - smoothstep(wait, 0.05, 1.08)
      }
    }
    const rest = -7 + sin(t * 0.61) * 4
    const idle = Math.atan2(rest - p.x, 2 - p.z)
    const target = Math.atan2(dest.x - p.x, dest.z - p.z)
    gun.yaw.rotation.y = idle + Math.atan2(sin(target - idle), cos(target - idle)) * track
    const dist = Math.hypot(dest.x - p.x, dest.z - p.z)
    gun.pitch.rotation.x = T.MathUtils.lerp(-0.21 - 0.08 * sin(t), Math.atan2(5.09 - dest.y, dist), track)
    gun.recoil.position.z = still ? 0 : -0.72 * gunFlash
    if (fire.visible) {
      muzzle.set(0, 0, 6.04)
      gun.recoil.localToWorld(muzzle)
      point(fire, muzzle, dest, 1.89 * gunFlash)
      const spacing = fire.material.uniforms.spacing.value
        .set(0.634, 0, 0)
        .applyQuaternion(gun.yaw.quaternion)
      for (const s of pair)
        bulbs.add(muzzle.x + s * spacing.x, muzzle.y, muzzle.z + s * spacing.z, 6.91 * gunFlash, 1.65)
      bulbs.add(dest.x, dest.y, dest.z, 7.1 * gunFlash, 1.69)
    }
  }
}
