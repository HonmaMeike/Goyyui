import * as T from 'three'
import { updateStock, releaseStock } from './foundry.js'
import { Finish } from './optics/finish.js'
import { gradeFor, screenScale, setupShadows, softwareDriver } from './optics/grades.js'
import { deviceDetail } from './graphics.js'
import { WeaponFx } from './weaponFx.js'
import { $, floatText, setField } from './ui.js'

export const PI = Math.PI,
  TAU = PI * 2
export const clamp = (t, min, max) => Math.max(min, Math.min(t, max))
export const mix = (a, b, t) => a + (b - a) * t
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const rand = (a, b) => mix(a, b, Math.random())
export function random(seed) {
  let n = seed | 0
  return (a = 0, b = 1) => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    return mix(a, b, n / 4294967296)
  }
}
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const up = vec(0, 1, 0),
  tmp = vec(),
  norm = vec(),
  euler = new T.Euler(),
  q = new T.Quaternion(),
  color = new T.Color()
const box = new T.BoxGeometry(),
  orb = new T.DodecahedronGeometry(1),
  stone = new T.IcosahedronGeometry(1),
  cylinders = {}
function cylinder(n, r) {
  const key = n + '_' + r
  if (!cylinders[key]) cylinders[key] = new T.CylinderGeometry(r, 1, 1, n)
  return cylinders[key]
}
const mats = {
  solid: new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
  light: new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
  shadow: new T.MeshBasicMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  }),
}

// On CPU-backed WebGL, calculate the two broad lights and atmospheric perspective
// once per vertex. Keep the fragment program and overdraw inexpensive.
const fastMaterial = new T.ShaderMaterial({
  side: T.DoubleSide,
  vertexColors: true,
  uniforms: {
    keyDir: { value: vec() },
    sun: { value: new T.Color() },
    upper: { value: new T.Color() },
    lower: { value: new T.Color() },
    haze: { value: new T.Color() },
    density: { value: 0.02 },
  },
  vertexShader: `
  uniform vec3 keyDir,sun,upper,lower,haze;
  uniform float density;
  varying vec3 vShade;
  void main(){
    vec4 pos = modelViewMatrix*vec4(position,1.);
    vec3 n = normalize(mat3(modelMatrix)*normal);
    vec3 l = mix(lower,upper,n.y*.5+.5) + sun*max(dot(n,keyDir),0.);
    float x = max(0.,-pos.z*density);
    vShade = mix(haze,pow(max(color*l,vec3(0.)),vec3(.45455)),exp(-x*x));
    gl_Position = projectionMatrix*pos;
  }`,
  fragmentShader: `
    varying vec3 vShade;
    void main(){gl_FragColor=sRGBTransferEOTF(vec4(vShade,1.));
    #include <colorspace_fragment>
  }
  `,
})
const standardMaterial = mats.solid
function fastLights(v) {
  const u = fastMaterial.uniforms
  u.keyDir.value.subVectors(v.key.position, v.key.target.position).normalize()
  u.sun.value.copy(v.key.color).multiplyScalar(v.key.intensity / PI)
  u.upper.value.copy(v.ambient.color).multiplyScalar(v.ambient.intensity / PI)
  u.lower.value.copy(v.ambient.groundColor).multiplyScalar(v.ambient.intensity / PI)
  u.haze.value.copy(v.scene.fog.color).convertLinearToSRGB()
  u.density.value = v.scene.fog.density
}

// Static geometry is packed into position, normal and tint buffers so detail costs
// triangles instead of a draw call per stone, rivet or blade of grass.
export class Batch {
  p = []
  n = []
  c = []
  sh = []
  sc = []
  part(g, tint, x, y, z, sx, sy, sz, rz = 0, ry = 0, rx = 0, quaternion = null) {
    let rot = quaternion || q.setFromEuler(euler.set(rx, ry, rz, 'YXZ'))
    const verts = g.attributes.position,
      normals = g.attributes.normal
    color.set(tint)
    const arr = g.index?.array
    for (let j = 0, len = arr?.length || verts.count; j < len; j++) {
      const i = arr ? arr[j] : j
      tmp.fromBufferAttribute(verts, i)
      tmp.set(tmp.x * sx, tmp.y * sy, tmp.z * sz).applyQuaternion(rot)
      norm.fromBufferAttribute(normals, i)
      norm
        .set(norm.x / sx, norm.y / sy, norm.z / sz)
        .normalize()
        .applyQuaternion(rot)
      this.p.push(tmp.x + x, tmp.y + y, tmp.z + z)
      this.n.push(norm.x, norm.y, norm.z)
      this.c.push(color.r, color.g, color.b)
    }
    return this
  }
  box(c, x, y, z, w, h, d, rz, ry, rx) {
    return this.part(box, c, x, y, z, w, h, d, rz, ry, rx)
  }
  cyl(c, x, y, z, rt, rb, h, n = 8, rz, ry, rx) {
    return this.part(cylinder(n, rt / rb), c, x, y, z, rb, h, rb, rz, ry, rx)
  }
  rock(c, x, y, z, w, h, d, rz, ry, rx) {
    return this.part(stone, c, x, y, z, w, h, d, rz, ry, rx)
  }
  ball(c, x, y, z, w, h, d, rz, ry, rx) {
    return this.part(orb, c, x, y, z, w, h, d, rz, ry, rx)
  }
  bar(c, x, y, z, ex, ey, ez, w, d = w) {
    const v = vec(ex - x, ey - y, ez - z),
      l = v.length()
    if (l < 0.0001) return this
    return this.part(
      box,
      c,
      (x + ex) / 2,
      (y + ey) / 2,
      (z + ez) / 2,
      w,
      l,
      d,
      0,
      0,
      0,
      q.setFromUnitVectors(up, v.normalize()),
    )
  }
  tube(c, x, y, z, ex, ey, ez, r, r2 = r, n = 6) {
    const v = vec(ex - x, ey - y, ez - z),
      l = v.length()
    if (l < 0.0001) return this
    return this.part(
      cylinder(n, r2 / r),
      c,
      (x + ex) / 2,
      (y + ey) / 2,
      (z + ez) / 2,
      r,
      l,
      r,
      0,
      0,
      0,
      q.setFromUnitVectors(up, v.normalize()),
    )
  }
  tri(c, a, b, d) {
    color.set(c)
    norm
      .subVectors(vec(...b), vec(...a))
      .cross(tmp.subVectors(vec(...d), vec(...a)))
      .normalize()
    this.p.push(...a, ...b, ...d)
    for (let k = 0; k < 3; k++) {
      this.n.push(norm.x, norm.y, norm.z)
      this.c.push(color.r, color.g, color.b)
    }
    return this
  }
  quad(c, a, b, d, e) {
    return this.tri(c, a, b, d).tri(c, a, d, e)
  }
  cast(x, z, w, d, h, y = 0.033, a = 0.27) {
    // Contact shadow for props on a plane. The long crested silhouette is
    // drawn only when the software renderer omits real-time shadow maps.
    if (mats.solid !== fastMaterial) return this
    const dx = 0.68 * h,
      dz = 0.45 * h
    const nodes = [
      [x - w, z - d],
      [x + w, z - d],
      [x + w + dx, z - d + dz],
      [x + w + dx, z + d + dz],
      [x - w + dx, z + d + dz],
      [x - w, z + d],
    ]
    for (let j = 1; j < 5; j++)
      for (const k of [0, j, j + 1]) {
        const [u, v] = nodes[k]
        this.sh.push(u, y, v)
        this.sc.push(0.011, 0.017, 0.053, a)
      }
    return this
  }
  shade(x, z, w, d, y = 0.027, a = 0.54) {
    for (let j = 0; j < 12; j++) {
      const u = (j * PI) / 6,
        v = ((j + 1) * PI) / 6
      this.sh.push(
        x,
        y,
        z,
        x + w * Math.sin(u),
        y,
        z + d * Math.cos(u),
        x + w * Math.sin(v),
        y,
        z + d * Math.cos(v),
      )
      this.sc.push(0.005, 0.009, 0.022, a, 0.016, 0.019, 0.035, 0, 0.016, 0.019, 0.035, 0)
    }
    return this
  }
  build(material = 'solid') {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3))
    const m = new T.Mesh(g, typeof material === 'string' ? mats[material] : material)
    m.castShadow = m.receiveShadow = material === 'solid'
    if (this.sh.length) {
      const s = new T.BufferGeometry()
      s.setAttribute('position', new T.Float32BufferAttribute(this.sh, 3))
      s.setAttribute('color', new T.Float32BufferAttribute(this.sc, 4))
      m.add(new T.Mesh(s, mats.shadow))
    }
    return m
  }
}
export function place(parent, mesh, x = 0, y = 0, z = 0, scale = 1) {
  mesh.position.set(x, y, z)
  mesh.scale.setScalar(scale)
  parent.add(mesh)
  return mesh
}
export const group = (parent, ...pos) => place(parent, new T.Group(), ...pos)
const radial = (() => {
  const c = document.createElement('canvas')
  c.width = c.height = 96
  const ctx = c.getContext('2d'),
    gr = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
  for (const [t, a] of [
    [0, 1],
    [0.12, 0.67],
    [0.32, 0.28],
    [0.66, 0.08],
    [1, 0],
  ])
    gr.addColorStop(t, 'rgba(255,255,255,' + a + ')')
  ctx.fillStyle = gr
  ctx.fillRect(0, 0, 96, 96)
  return new T.CanvasTexture(c)
})()
export function glow(parent, c, x, y, z, w, alpha = 0.85) {
  const m = new T.SpriteMaterial({
    map: radial,
    color: c,
    transparent: true,
    opacity: alpha,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  return place(parent, new T.Sprite(m), x, y, z, w)
}
export function ring(parent, c, r, t = 0.06, opacity = 0.9) {
  const geo = new T.RingGeometry(Math.max(0, r - t), r, 56)
  const mat = new T.MeshBasicMaterial({
    color: c,
    transparent: true,
    opacity,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const mesh = new T.Mesh(geo, mat)
  mesh.rotation.x = -PI / 2
  parent.add(mesh)
  return mesh
}
const lineGeo = new T.BoxGeometry(1, 1, 1)
export function beam(mesh, a, b, width) {
  mesh.position.copy(a).lerp(b, 0.5)
  mesh.scale.set(width, a.distanceTo(b), width)
  mesh.quaternion.setFromUnitVectors(up, tmp.subVectors(b, a).normalize())
}
const proj = new T.Vector3()
let rendererClass
export function softwareRendering() {
  if (rendererClass !== undefined) return rendererClass
  const test = document.createElement('canvas').getContext('webgl2')
  if (!test) throw Error('WebGL2 unavailable')
  rendererClass = softwareDriver(test)
  test.getExtension('WEBGL_lose_context')?.loseContext()
  return rendererClass
}
const screenRay = new T.Raycaster(),
  mouse = new T.Vector2(),
  plane = new T.Plane(up, 0)
export class View {
  scene = new T.Scene()
  ordnance = new WeaponFx(this.scene, matchMedia('(prefers-reduced-motion: reduce)').matches)
  camera = new T.PerspectiveCamera(40, 1, 0.25, 900)
  key = new T.DirectionalLight(0xffebba, 2.05)
  ambient = new T.HemisphereLight(0xfff7ec, 0xf7b4a4, 1.7)
  fx = []
  particles = []
  flash = 0
  shake = 0
  sparkBatch = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 640)
  smokeBatch = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshLambertMaterial({ flatShading: true }),
    280,
  )
  clock = 0
  fps = 60
  quality = 1
  sample = 0
  constructor() {
    this.software = softwareRendering()
    mats.solid = this.software ? fastMaterial : standardMaterial
    this.renderer = new T.WebGLRenderer({
      antialias: !this.software,
      alpha: false,
      powerPreference: 'high-performance',
    })
    $('#stage').append(this.renderer.domElement)
    this.renderer.shadowMap.enabled = !this.software
    this.renderer.shadowMap.type = T.PCFShadowMap
    this.key.castShadow = true
    this.key.shadow.mapSize.set(1024, 1024)
    this.key.shadow.normalBias = 0.032
    this.key.shadow.bias = -0.0004
    Object.assign(this.key.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 0.5, far: 96 })
    this.key.shadow.camera.updateProjectionMatrix()
    this.key.position.set(-14, 24, 8)
    this.scene.add(this.key, this.key.target, this.ambient, this.sparkBatch, this.smokeBatch)
    this.scene.background = new T.Color(0xffce96)
    this.scene.fog = new T.FogExp2(0xffce96, 0.019)
    this.sparkBatch.frustumCulled = this.smokeBatch.frustumCulled = false
    this.sparkBatch.count = this.smokeBatch.count = 0
    this.finish=new Finish(this.renderer,'world')
    this.setDetail(deviceDetail(), false)
  }
  setDetail(detail, powerSave = this.powerSave) {
    this.detail = gradeFor(detail).id
    this.powerSave = powerSave
    this.grade=gradeFor(detail,powerSave)
    this.eco = this.grade.level===0
    this.ordnance.lite=this.eco
    this.ordnance.reduced = this.eco || matchMedia('(prefers-reduced-motion: reduce)').matches
    if (this.ordnance.reduced) this.shake = 0
    setupShadows(this.renderer,this.key,this.grade,this.software)
    this.sample = 0
    this.fps = this.eco ? 30 : 60
    this.quality = 1
    this.resize()
  }
  resize() {
    this.w = innerWidth
    this.h = innerHeight
    const px=screenScale(this.grade,'world',this.w,this.h,this.software,window.devicePixelRatio)*this.quality
    this.renderer.setPixelRatio(px)
    this.renderer.setSize(this.w, this.h, false)
    this.camera.aspect = this.w / this.h
    this.camera.updateProjectionMatrix()
  }
  aim(x, y, z, dx, dy, dz) {
    const s = this.shake,
      ax = s ? rand(-s, s) : 0,
      ay = s ? rand(-s, s) : 0
    // Raise the near plane for distant full-train orbits to keep small
    // details from flickering against the hull on mobile depth buffers.
    const near = Math.hypot(dx, dy, dz) > 120 ? 5 : 0.25
    if (this.camera.near !== near) {
      this.camera.near = near
      this.camera.updateProjectionMatrix()
    }
    this.camera.position.set(x + dx + ax, y + dy + ay, z + dz)
    this.camera.lookAt(x + ax, y + ay, z)
    this.camera.updateMatrixWorld()
  }
  project(x, y, z, out) {
    proj.set(x, y, z).project(this.camera)
    const p = out || {}
    p.x = ((proj.x + 1) * this.w) / 2
    p.y = ((1 - proj.y) * this.h) / 2
    p.visible = proj.z < 1 && proj.z > -1
    return p
  }
  stamp(el, x, y, z, visible = true) {
    if (!el) return
    let p = this.project(x, y, z)
    setField(
      el,
      'hidden',
      !(visible && p.visible && p.x > -90 && p.x < this.w + 90 && p.y > -50 && p.y < this.h + 50),
    )
    if (!el.hidden) ((el.style.left = p.x.toFixed(1) + 'px'), (el.style.top = p.y.toFixed(1) + 'px'))
  }
  ground(x, y, h = 0) {
    mouse.set((x * 2) / this.w - 1, 1 - (y * 2) / this.h)
    screenRay.setFromCamera(mouse, this.camera)
    plane.constant = -h
    return screenRay.ray.intersectPlane(plane, vec())
  }
  number(x, y, z, label, c, big = false) {
    if (this.preferences?.numbers === false) return
    const p = this.project(x, y, z)
    if (p.visible) floatText(p.x + rand(-12, 12), p.y, label, c, big)
  }
  kick(power) {
    if (this.preferences?.shake !== false && !this.ordnance.reduced) this.shake = Math.max(this.shake, power)
  }
  streak(a, b, c, width = 0.09, duration = 0.115) {
    const mesh = new T.Mesh(
      lineGeo,
      new T.MeshBasicMaterial({ color: c, transparent: true, depthWrite: false }),
    )
    beam(mesh, a, b, width)
    this.scene.add(mesh)
    this.fx.push({ mesh, duration, life: duration, alpha: 1 })
  }
  wave(x, y, z, c, r, d = 0.35, t = 0.08, alpha = 0.85) {
    const mesh = ring(this.scene, c, 1, t, alpha)
    mesh.position.set(x, y, z)
    mesh.scale.setScalar(0.01)
    this.fx.push({ mesh, duration: d, life: d, r, alpha })
  }
  particle(x, y, z, vx, vy, vz, c, size, life, gravity = 0, smoke = false) {
    if (this.preferences?.sparks === false || this.particles.length > 820) return
    this.particles.push({ x, y, z, vx, vy, vz, c, size, life, d: life, gravity, smoke })
  }
  burst(x, y, z, c, count = 14, power = 1) {
    for (let i = 0; i < count; i++) {
      const t = rand(0, TAU),
        speed = rand(0.5, 6) * power
      this.particle(
        x,
        y,
        z,
        speed * Math.cos(t),
        rand(1, 6) * power,
        speed * Math.sin(t),
        c,
        rand(0.04, 0.18) * power,
        rand(0.18, 0.64),
        11,
      )
    }
  }
  update(dt, flightTime = dt) {
    this.clock += dt
    if (flightTime) this.ordnance.advance(flightTime)
    this.shake = Math.max(0, this.shake - dt * 1.18)
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i]
      f.life -= dt
      if (f.life <= 0) {
        f.mesh.removeFromParent()
        f.mesh.material.dispose()
        if (f.r) f.mesh.geometry.dispose()
        this.fx.splice(i, 1)
        continue
      }
      const t = f.life / f.duration
      if (f.r) f.mesh.scale.setScalar(f.r * (1 - t * t))
      f.mesh.material.opacity = (f.r ? Math.sqrt(t) : t) * f.alpha
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i]
      p.life -= dt
      p.vy -= p.gravity * dt
      p.x += p.vx * dt
      p.z += p.vz * dt
      p.y += p.vy * dt
      if (p.life <= 0 || p.y < -0.2) this.particles.splice(i, 1)
    }
  }
  draw(dt) {
    this.ordnance.sparksEnabled=this.preferences?.sparks!==false
    this.ordnance.draw(this.camera)
    const a = this.sparkBatch,
      b = this.smokeBatch
    a.count = b.count = 0
    for (const p of this.particles) {
      const batch = p.smoke ? b : a
      if (batch.count >= batch.instanceMatrix.count) continue
      const k = p.life / p.d,
        s = p.size * (p.smoke ? Math.sin(k * PI) ** 0.75 : Math.min(1, k * 2))
      matrix.makeScale(s, s * (p.smoke ? 0.9 : 1.65), s).setPosition(p.x, p.y, p.z)
      batch.setMatrixAt(batch.count, matrix)
      batch.setColorAt(batch.count++, color.set(p.c))
    }
    for (const batch of [a, b]) {
      batch.instanceMatrix.needsUpdate = true
      if (batch.instanceColor) batch.instanceColor.needsUpdate = true
    }
    // Changing the backing resolution clears the canvas. Do it before
    // drawing the frame so a quality adjustment never flashes black.
    if (dt > 0) {
      this.fps = mix(this.fps, 1 / dt, 0.08)
      if (
        ++this.sample > 50 &&
        this.fps < (this.software || this.eco ? 19 : 32) &&
        this.quality > 0.76
      ) {
        this.quality *= 0.86
        this.sample = 0
        this.resize()
      }
    }
    if (this.software) fastLights(this)
    const coat=this.finish.begin(this.grade,this.ordnance)
    updateStock(this.scene, this.camera, this.h, this.clock, this.odometer, this.detail, this.powerSave, coat)
    this.finish.draw(this.scene,this.camera)
  }
  info() {
    return {
      fps: Math.round(this.fps),
      draws: this.renderer.info.render.calls,
      tris: this.renderer.info.render.triangles,
      scale: this.renderer.getPixelRatio(),
      soft: this.software,
      detail: this.detail,
      ...this.finish.info(),
      reduced: this.ordnance.reduced,
      weapons: this.ordnance.info(),
    }
  }
  destroy() {
    this.finish.destroy()
    this.ordnance.destroy()
    this.scene.traverse((m) => {
      if (!m.geometry?.userData.rollingStock) m.geometry?.dispose()
      if (m.isInstancedMesh) m.dispose()
      if (m.material && !Object.values(mats).includes(m.material)) m.material.dispose()
    })
    releaseStock(this.scene)
    this.key.shadow.dispose()
    this.renderer.dispose()
    if(!this.renderer.getContext().isContextLost())this.renderer.forceContextLoss()
    this.renderer.domElement.remove()
  }
}
const matrix = new T.Matrix4()
export { T }
