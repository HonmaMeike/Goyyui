// The harbor, its signal lights and the sea share the same linear-light
// atmosphere. No reflection pass or shadow atlas is allocated for scenery.
import * as T from 'three'
import { Forge } from '../tide/breakerRig.js'

export const { smoothstep, clamp, lerp } = T.MathUtils
export const pair = [-1, 1]
export const tau = Math.PI * 2

// Match the leviathan and morph rigs: lite scenery on power-save, the
// fluent grade, or a phone-sized canvas. Tests that omit view size keep
// the explicit eco flag as the only switch.
export function sceneryLite(view) {
  if (!view) return false
  if (view.eco || view.powerSave || view.detail === 'lite' || view.grade?.level === 0) return true
  const w = view.w,
    h = view.h
  return Number.isFinite(w) && Number.isFinite(h) && Math.min(w, h) <= 540
}

export function random(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}

// Red holds six octaves of tileable noise. Green and blue are the slopes of
// shorter ripples, which filter to a flat normal in the distance.
function weatherMap() {
  const n = 256,
    count = n * n,
    rnd = random(10517)
  const samples = Float32Array.from({ length: count }, () => rnd() - 0.5)
  const swell = new Float32Array(count),
    ripple = new Float32Array(count)
  for (let step = 32; step >= 1; step /= 2) {
    const f = step ** 0.65 * 0.05,
      size = n / step,
      mask = size - 1
    for (let y = 0; y < n; y++) {
      const row = Math.floor(y / step),
        v = smoothstep(y % step, 0, step)
      const a = row * n,
        b = ((row + 1) & mask) * n
      for (let x = 0; x < n; x++) {
        const l = Math.floor(x / step),
          r = (l + 1) & mask,
          u = smoothstep(x % step, 0, step)
        const h = lerp(lerp(samples[a + l], samples[a + r], u), lerp(samples[b + l], samples[b + r], u), v)
        swell[y * n + x] += f * h
        ripple[y * n + x] += Math.sqrt(step) * h
      }
    }
  }
  const data = new Uint8ClampedArray(count * 4)
  for (let i = 0; i < count; i++) {
    data[4 * i] = 128 + swell[i] * 255
    data[4 * i + 1] = 128 + (ripple[i] - ripple[(i & ~255) | ((i + 1) & 255)]) * 74
    data[4 * i + 2] = 128 + (ripple[i] - ripple[(i + n) % count]) * 74
    data[4 * i + 3] = 128 + samples[i] * 255
  }
  const tex = new T.DataTexture(new Uint8Array(data.buffer), n, n)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = tex.needsUpdate = true
  return tex
}

export function atmosphere() {
  return {
    weather: { value: weatherMap() },
    time: { value: 0 },
    travel: { value: 0 },
    vapour: { value: 0 },
    squall: { value: 0 },
    dawn: { value: 0 },
    flash: { value: 0 },
    sun: { value: new T.Vector3() },
    mist: { value: new T.Color() },
    coastline: { value: new T.Vector4() },
    beacon: { value: new T.Vector4() },
    quay: { value: new T.Vector3() },
  }
}

const vertex = `
attribute vec4 paint;
uniform vec3 sun, mist;
uniform float flash, dawn, squall, time, vapour;
varying vec3 lit;
varying vec3 wear;
#ifdef PASSENGER
attribute float part;
attribute vec4 walk;
#endif
void main(){
  vec3 p=position, n=normal;
  vec3 tint=paint.rgb;
  // Opaque paint and illuminated glass use the endpoints. Values in
  // between are the distance from a pennant's halyard.
  float lampMask=step(.99,paint.a);
  if(paint.a>0.&&lampMask==0.){
    float wave=time*5.43+position.x*3.26;
    p.z+=paint.a*.48*sin(wave);
    p.y+=paint.a*.126*cos(wave-.71);
  }
  #ifdef PASSENGER
    // The figures share one mesh. Each instance carries a stride, a scarf
    // colour, a vertical bob and a separate lantern swing.
    float angle=part<2. ? part*walk.x : part<3. ? -walk.x*.67 : walk.w;
    float pivot=part<2. ? .37 : .76;
    mat2 joint=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    p.yz=joint*(p.yz-vec2(pivot,0.))+vec2(pivot,0.);
    n.yz=joint*n.yz;
    if(part>1.5&&part<2.5){
      mat2 salute=mat2(cos(walk.z),sin(walk.z),-sin(walk.z),cos(walk.z));
      p.xy=salute*(p.xy-vec2(-.18,.76))+vec2(-.18,.76);
      n.xy=salute*n.xy;
    }
    p.y+=walk.y;
    if(paint.b>.96&&paint.r<.02)tint=instanceColor;
  #endif
  #ifdef USE_INSTANCING
    p=(instanceMatrix*vec4(p,1.)).xyz;
    n=mat3(instanceMatrix)*n;
  #endif
  vec4 world=modelMatrix*vec4(p,1.);
  vec3 eye=normalize(cameraPosition-world.xyz);
  n=normalize(mat3(modelMatrix)*n);
  vec3 light=normalize(vec3(-.48, .82, .37));
  float edge=1.-min(1.,abs(dot(n,eye)));
  float spec=pow(max(0.,dot(n,normalize(light+eye))),22.);
  vec3 base=tint*tint;
  vec3 shade=base*(vec3(.42,.41,.57)+.21*n.y+
    vec3(.82,.62,.39)*max(0.,dot(n,light)));
  shade+=(spec*.16+edge*edge*edge*.11)*vec3(1.,.70,.44);
  shade+=max(0.,dot(n,sun))*(.14+.11*dawn)*vec3(1.,.35,.092);
  shade*=.98-.19*squall+flash;
  shade*=.49+.51*smoothstep(-1.45,.24,world.y);
  vec3 lamp=base*vec3(1.8,1.32,1.15);
  float farBank=length(world.xz)*.0121+.0013*abs(world.z);
  farBank*=mix(.55,1.,smoothstep(0.,18.,abs(world.z)));
  float fog=1.-exp(-farBank*farBank*(1.04+.21*squall));
  float shine=max(0.,dot(sun,-eye));
  vec3 air=mist+vec3(.33,.081,.041)*pow(shine,23.);
  lit=mix(mix(shade,lamp,lampMask),air,fog*(1.-lampMask*.76)*(1.-.41*smoothstep(0.,15.,world.y)));
  float bank=smoothstep(28.,58.,length(world.xz));
  lit+=vec3(.046,.036,.079)*bank*exp(-.28*max(0.,world.y));
  float lowMist=vapour*bank*(1.-smoothstep(.0,13.,world.y));
  lit=mix(lit,mist*1.26+vec3(.164,.066,.106),lowMist*(1.-lampMask*.52));
  // At either end, dissolve the last spans into the same mist as the sea.
  float fade=smoothstep(72.,132.,abs(world.x))*(1.-smoothstep(3.,11.,abs(world.z)));
  vec3 horizon=mist+vec3(.37,.14,.045)*pow(shine,6.);
  lit=mix(lit,horizon,fade);
  wear=vec3(position.xy*.37+position.z*vec2(.17,.52),(1.-lampMask)*(1.-fog)*(1.-fade));
  gl_Position=projectionMatrix*viewMatrix*world;
}`

const fragment = `
uniform sampler2D weather;
varying vec3 lit,wear;
void main(){
  vec4 patina=texture2D(weather,wear.xy);
  float marks=(patina.r-.5)*.36+(patina.a-.5)*.11;
  gl_FragColor=vec4(lit*(1.+marks*wear.z),1.);
  #include <colorspace_fragment>
}`

export function enamel(uniforms, people = false) {
  return new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms,
    defines: people ? { PASSENGER: 1 } : {},
  })
}

// Forge supplies the same bevels and display-RGB lamp markings as the large
// mechanical enemies. Static pieces don't need joint matrices or a bone atlas.
export class Yard extends Forge {
  id = 0
  bar(c, x, y, z, xx, yy, zz, width, depth = width) {
    const dx = xx - x,
      dy = yy - y,
      dz = zz - z
    this.box(
      c,
      (x + xx) / 2,
      (y + yy) / 2,
      (z + zz) / 2,
      Math.hypot(dx, dy, dz),
      width,
      depth,
      Math.atan2(dy, Math.hypot(dx, dz)),
      Math.atan2(-dz, dx),
    )
  }
  face(c, a, b, d, e) {
    for (const p of [a, b, d, a, d, e]) this.point(c, ...p)
  }
  post(c, x, y, z, r, h, top = r, count = 10) {
    this.tube(c, x, y - h / 2, z, x, y + h / 2, z, r, top, count)
  }
  geometry() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    g.setAttribute('paint', new T.Uint8BufferAttribute(this.paint, 4, true))
    g.computeVertexNormals()
    return g
  }
  fit(parent, material) {
    const m = new T.Mesh(this.geometry(), material)
    parent.add(m)
    return m
  }
}

// One dynamic buffer for all halos, including individual moving lanterns.
// The second layer lies on the receiving plane for pools and contact shade.
export class Pools {
  count = 0
  constructor(root, ground = false, capacity = 256) {
    this.capacity = capacity
    const plane = new T.PlaneGeometry()
    const g = new T.InstancedBufferGeometry().copy(plane)
    plane.dispose()
    this.data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * 8), 8)
    this.data.setUsage(T.DynamicDrawUsage)
    g.setAttribute('bulb', new T.InterleavedBufferAttribute(this.data, 4, 0))
    g.setAttribute('hue', new T.InterleavedBufferAttribute(this.data, 4, 4))
    this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: ground ? T.NormalBlending : T.AdditiveBlending,
        defines: ground ? { GROUND: 1 } : {},
        vertexShader: `
      attribute vec4 bulb, hue;
      varying vec2 coord;
      varying vec4 tint;
      void main(){
        tint=hue;
        coord=position.xy*2.;
        vec4 p=modelViewMatrix*vec4(bulb.xyz,1.);
        #ifdef GROUND
          p+=modelViewMatrix*vec4(position.x*bulb.w,0.,-position.y*hue.w,0.);
          tint.a=.73;
        #else
          p.xy+=position.xy*bulb.w;
        #endif
        gl_Position=projectionMatrix*p;
      }`,
        fragmentShader: `
      varying vec2 coord;
      varying vec4 tint;
      void main(){
        float r2=dot(coord,coord);
        float fade=max(0.,1.-r2);
        #ifdef GROUND
          float alpha=fade*fade;
        #else
          float alpha=fade*fade/(1.+23.*r2);
        #endif
        gl_FragColor=vec4(tint.rgb,alpha*tint.a);
        #include <colorspace_fragment>
      }`,
      }),
    )
    this.mesh.frustumCulled = false
    this.mesh.renderOrder = ground ? 0 : 2
    root.add(this.mesh)
  }
  add(x, y, z, size, opacity, r = 1, g = 0.32, b = 0.045) {
    if (this.count >= this.capacity) return
    const a = this.data.array
    let j = this.count++ * 8
    a[j++] = x
    a[j++] = y
    a[j++] = z
    a[j++] = size
    a[j++] = r
    a[j++] = g
    a[j++] = b
    a[j] = opacity
  }
  draw() {
    this.mesh.visible = !!this.count
    this.mesh.geometry.instanceCount = this.count
    this.data.needsUpdate = true
    this.count = 0
  }
}
