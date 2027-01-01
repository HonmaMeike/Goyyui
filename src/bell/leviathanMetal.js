import * as T from 'three'
import { pivot } from '../tide/breakerRig.js'

export const turn = Math.PI * 2
export const sides = [-1, 1]
// Authored in display RGB. High byte distinguishes light, hammered bell
// metal and glass in the same opaque pass, including the echo decoys.
export const ink = 0x0a1021,
  iron = 0x233349,
  slate = 0x465875,
  edge = 0x879ab3
export const deep = 0x29243c,
  ocean = 0x544f72,
  enamel = 0x8a82a0
export const old = 0x894324,
  brass = 0xc47b3e,
  gilt = 0xffbe57,
  pearl = 0xffe1a0
export const red = 0xa11d27,
  spark = 0x1ff4017,
  amber = 0x1ff931d,
  white = 0x1fff5b8
export const flame = 0x1ff701f,
  lemon = 0x1ffdb77,
  echo = 0x348f1ff

// No shadow atlas or environment probe required. A warm side light, the
// horizontal reflections of the sea and a cold edge band wrap around curved
// castings as the camera moves. Local coordinates keep oxide and chisel
// marks attached to the plates as they break free from the tower.
const vertexShader = `
  #ifndef USE_INSTANCING
    attribute float joint;
    uniform float beacon;
    uniform mat4 bones[JOINTS];
  #endif
  attribute vec4 paint;
  varying vec4 metal;
  varying vec3 facing;
  varying vec3 eye;
  varying vec3 local;
  void main() {
    #ifdef USE_INSTANCING
      mat4 bone = instanceMatrix;
    #else
      mat4 bone = bones[int(joint)];
    #endif
    vec3 localPos = position;
    #ifdef USE_INSTANCING
      if (instanceColor.z > .5) localPos.xy *= 1. - smoothstep(.24,1.09,position.z);
    #endif
    vec4 world = bone * vec4(localPos, 1.);
    gl_Position = projectionMatrix * viewMatrix * world;
    mat3 axes = mat3(bone);
    vec3 len = vec3(dot(axes[0],axes[0]),dot(axes[1],axes[1]),dot(axes[2],axes[2]));
    if (len.x < .00001) {
      gl_Position = vec4(2.,2.,2.,1.);
      return;
    }
    facing = normalize(axes * (normal / len));
    eye = cameraPosition - world.xyz;
    local = position;
    metal = paint;
    #ifdef USE_INSTANCING
      if (paint.a < .5/255. && instanceColor.x > .5) metal.rgb *= .73;
      metal.a = instanceColor.y;
    #else
      if (paint.a > 2.5/255. && paint.a < 3.5/255. && joint == beacon) metal.rgb=vec3(1.,.53,.054);
    #endif
  }
`
const fragmentShader = `
  varying vec4 metal;
  varying vec3 facing;
  varying vec3 eye;
  varying vec3 local;
  uniform vec3 heat;
  #ifndef LITE
    uniform sampler2D grain;
  #endif
  void main() {
    vec3 n = normalize(facing);
    vec3 v = normalize(eye);
    vec3 ray = reflect(-v,n);
    float fres = 1.-abs(clamp(dot(v,n),-1.,1.));
    float rim = fres*fres*fres;
    vec3 base = metal.rgb;
    float cls = floor(metal.a*255.+.5);
    float gold = step(base.b*1.28,base.g)*step(base.g*1.11,base.r);
    float wear = 0.;
    #ifndef LITE
      vec2 uv = local.xy + vec2(.73,.38)*local.z;
      vec3 grit = texture2D(grain,uv*.41).rgb;
      wear = grit.b;
      base *= .87 + .25*grit.r + .05*grit.g;
      if(cls == 2.) {
        float oxide = smoothstep(.61,.87,grit.r);
        base = mix(base,vec3(.07,.45,.42),oxide*.8);
      }
    #endif
    vec3 key = normalize(vec3(-.86,1.,.57));
    float diffuse = max(0.,dot(n,key));
    float highlight = max(0.,dot(n,normalize(key+v)));
    float shine = pow(highlight,38.);
    float pane = 1.-smoothstep(.0,.28,abs(ray.x+.74)+.17*abs(ray.y-.42));
    float sea = 1.-smoothstep(.01,.16,abs(ray.y+.28));
    float sky = smoothstep(.16,.9,ray.y);
    vec3 tint = mix(vec3(.66,.86,1.),vec3(1.,.71,.29),gold);
    float polished = smoothstep(.09,.48,max(base.r,base.g));
    vec3 c = base * (vec3(.43,.39,.49) + n.y*.15 + diffuse*vec3(.78,.63,.47));
    c += (tint*.78 + vec3(.22)) * (.39*shine + .38*shine*shine + .125*wear);
    c += tint*(.25*pane+.17*sky)*(.22+.78*polished);
    c += mix(vec3(.73,.35,.48),vec3(.76,.29,.065),gold)*sea*(.13+.25*polished);
    c += rim * mix(vec3(.21,.33,.67),vec3(1.,.43,.16),smoothstep(-.66,.51,n.y+n.x));
    c += vec3(.63,.12,.025)*max(0.,-n.y)*heat.x;
    // Reflected pier windows and sunrise. Curved castings pick up two
    // distinct lines while flat armour keeps a bevel highlight.
    float rail=1.-smoothstep(.0,.19,abs(ray.x-.69)+.14*abs(ray.y-.21));
    float sliver=1.-smoothstep(.0,.089,abs(ray.y-.44));
    c += tint*rail*.27 + vec3(.77,.51,.46)*sliver*(.15+.17*gold);
    c += vec3(.45,.13,.02)*pow(max(0.,n.x*.96+n.y*.28),5.)*(.38+.6*gold);
    #ifdef ARMS
      // Recessed inspection plates and brass locking dogs repeated
      // analytically, including the smallest mobile coils.
      vec2 plate = vec2(local.x,(local.z-.56)*1.38);
      float side = step(.69,abs(local.y));
      float bolt = length(plate);
      if (side>.5 && bolt<.35 && metal.a>.5){
        vec3 stud = mix(vec3(.096,.063,.08),vec3(.75,.38,.16),smoothstep(.21,.27,bolt));
        stud+=vec3(.72,.43,.12)*(1.-smoothstep(.091,.17,bolt));
        stud+=vec3(.61,.37,.21)*(1.-smoothstep(.01,.13,length(plate+.05)));
        c=mix(c,stud+vec3(.21,.18,.16)*shine,.87*(1.-smoothstep(.32,.35,bolt)));
      } else if (side>.5 && abs(local.x)<.22 && local.z>.34 && local.z<.78){
        c=mix(c,vec3(.82,.48,.254),.46*(1.-smoothstep(.087,.19,abs(local.x))));
      }
    #endif
    if(cls==1. || cls==3.) {
      c = metal.rgb;
      if(cls==3.) c = mix(c,vec3(1.),.46*(1.-smoothstep(.5,.68,length(local.xy))));
      else if(c.r > c.g*1.45) c = mix(c,vec3(1.,.137,.054),heat.z);
      c *= 1.+.38*heat.x;
    }
    if(cls==4.) {
      float r = length(local.xy);
      c=vec3(1.,.65,.16)+vec3(.07,.22,.45)*(1.-smoothstep(1.21,2.,r));
      c+=vec3(.47,.27,.14)*pow(max(0.,1.-abs(r-1.74)*4.),2.);
      c*=1.-.13*smoothstep(1.76,2.,r);
      c+=heat.x*.22;
    }
    if(cls==5.) {
      float r=length(local.xy);
      c=mix(vec3(1.,.97,.58),vec3(1.,.18,.041),smoothstep(.24,1.11,r));
      c+=vec3(1.,.42,.08)*heat.x;
    }
    c += heat.y*vec3(.19,.092,.045);
    gl_FragColor = sRGBTransferEOTF(vec4(max(c,vec3(0.)),1.));
    #include <colorspace_fragment>
  }
`

const { sin, cos, sqrt } = Math
const direction = new T.Vector3(),
  axis = new T.Vector3(0, 0, 1)
const p = new T.Vector3(),
  q = new T.Quaternion()
const u = new T.Vector3(),
  v = new T.Vector3(),
  normal = new T.Vector3()
const vertex = (a) => new T.Vector3(...a)

// Indexed turned profiles have analytic normals across each circular band.
// Adjacent bands split at a crease or inlay, preserving a sharp rolled lip.
export class Foundry {
  points = []
  normals = []
  colours = []
  joints = []
  indices = []
  nodes = []
  id = 0
  constructor(lite) {
    this.lite = lite
  }
  joint(parent, x, y, z) {
    const node = pivot(parent, x, y, z)
    this.on(node)
    return node
  }
  on(node) {
    this.id = this.nodes.indexOf(node)
    if (this.id < 0) this.id = this.nodes.push(node) - 1
  }
  point(c, x, y, z, nx, ny, nz) {
    this.points.push(x, y, z)
    this.normals.push(nx, ny, nz)
    this.colours.push((c >> 16) & 255, (c >> 8) & 255, c & 255, c >>> 24)
    this.joints.push(this.id)
  }
  face(c, a, b, d, e) {
    normal.crossVectors(u.subVectors(b, a), v.subVectors(d, a)).normalize()
    const j = this.joints.length
    const add = (r) => this.point(c, r.x, r.y, r.z, normal.x, normal.y, normal.z)
    add(a)
    add(b)
    add(d)
    this.indices.push(j, j + 1, j + 2)
    if (e) {
      add(e)
      this.indices.push(j, j + 2, j + 3)
    }
  }
  // Local +Z is the lathe axis. Each [radius, depth, colour] paints the
  // band from the preceding station, with a default alloy for plain parts.
  lathe(c, x, y, z, steps, n, start = 0, span = turn, rotation = null) {
    const circle = []
    for (let i = 0; i <= n; i++) {
      const t = start + (span * i) / n
      circle.push([cos(t), sin(t)])
    }
    for (let i = 1; i < steps.length; i++) {
      const [r0, z0] = steps[i - 1]
      const [r1, z1, tone = c] = steps[i]
      const dr = r1 - r0,
        dz = z1 - z0
      const inv = 1 / sqrt(dr * dr + dz * dz)
      for (let k = 0; k <= n; k++) {
        const [a, b] = circle[k]
        normal.set(a * dz * inv, b * dz * inv, -dr * inv)
        if (rotation) normal.applyQuaternion(rotation)
        for (let h = 0; h < 2; h++) {
          const r = h ? r1 : r0
          p.set(a * r, b * r, h ? z1 : z0)
          if (rotation) p.applyQuaternion(rotation)
          this.point(tone, p.x + x, p.y + y, p.z + z, normal.x, normal.y, normal.z)
        }
        if (k < n) {
          const j = this.joints.length - 2
          if (r0) this.indices.push(j, j + 2, j + 1)
          if (r1) this.indices.push(j + 1, j + 2, j + 3)
        }
      }
    }
  }
  ring(c, x, y, z, r, w, d, n) {
    const h = d / 2,
      inner = r - w
    this.lathe(
      c,
      x,
      y,
      z,
      [
        [inner, -h],
        [r, -h],
        [r, h],
        [inner, h],
        [inner, -h],
      ],
      n,
    )
  }
  disc(c, x, y, z, r, d, n) {
    const h = d / 2
    this.lathe(
      c,
      x,
      y,
      z,
      [
        [0, -h],
        [r, -h],
        [r, h],
        [0, h],
      ],
      n,
    )
  }
  pipe(c, x, y, z, X, Y, Z, r, R = r, n = this.lite ? 5 : 8) {
    direction.set(X - x, Y - y, Z - z)
    const d = direction.length()
    q.setFromUnitVectors(axis, direction.normalize())
    this.lathe(c, x, y, z, [[0, 0], [r, 0], [R, d], ...(R ? [[0, d]] : [])], n, 0, turn, q)
  }
  // Convex shield / facet strip. A raised centre ridge gives each plate
  // two distinct reflections without a normal-map texture.
  shield(c, s, z, depth, outline, apex, trim = c) {
    const f = outline.map(([x, y, h = 0]) => new T.Vector3(s * x, y, z + h))
    if (s < 0) f.reverse()
    const b = f.map((r) => new T.Vector3(r.x, r.y, r.z - depth))
    const top = apex && new T.Vector3(s * apex[0], apex[1], z + apex[2])
    for (let i = 0; i < f.length; i++) {
      const j = (i + 1) % f.length
      this.face(trim, b[i], b[j], f[j], f[i])
      if (top) this.face(c, f[i], f[j], top)
      if (i > 1) {
        if (!top) this.face(c, f[0], f[i - 1], f[i])
        this.face(trim, b[0], b[i], b[i - 1])
      }
    }
  }
  // Diamond cross-section. Consecutive stations can sweep outward, rake
  // back in depth or taper into a horn.
  fin(c, s, path, edgeColour = c) {
    let prev
    for (let i = 0; i < path.length; i++) {
      const [x, y, z, w, h] = path[i]
      const a = path[Math.max(0, i - 1)],
        b = path[Math.min(path.length - 1, i + 1)]
      const dx = b[0] - a[0],
        dy = b[1] - a[1],
        k = w / Math.hypot(dx, dy)
      const section = [
        [x + dy * k, y - dx * k, z],
        [x, y, z - h],
        [x - dy * k, y + dx * k, z],
        [x, y, z + h],
      ].map(([X, Y, Z]) => vertex([s * X, Y, Z]))
      if (s < 0) section.reverse()
      if (prev)
        for (let j = 0; j < 4; j++) {
          const k = (j + 1) % 4
          this.face(j % 2 ? c : edgeColour, prev[j], prev[k], section[k], section[j])
        }
      prev = section
    }
  }
  // An embossed tick with a trapezoid footprint aligned to a radius.
  tick(c, x, y, z, t, r, R, w, W = w, d = 0) {
    const ca = cos(t),
      sa = sin(t)
    const at = (r, a) => new T.Vector3(x + ca * r - sa * a, y + sa * r + ca * a, z)
    const a = at(r, -w),
      b = at(R, -W),
      e = at(R, W),
      f = at(r, w)
    this.face(c, a, b, e, f)
    if (!d) return
    const back = (v) => new T.Vector3(v.x, v.y, v.z - d)
    const A = back(a),
      B = back(b),
      E = back(e),
      F = back(f)
    this.face(c, A, B, b, a)
    this.face(c, B, E, e, b)
    this.face(c, E, F, f, e)
    this.face(c, F, A, a, f)
    this.face(c, F, E, B, A)
  }
  build(parent, uniforms, count = 0) {
    const geo = new T.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(this.normals, 3))
    geo.setAttribute('paint', new T.Uint8BufferAttribute(this.colours, 4, true))
    const defines = this.lite ? { LITE: 1 } : {}
    if (count) defines.ARMS = 1
    if (!count) {
      geo.setAttribute('joint', new T.Uint8BufferAttribute(this.joints, 1))
      defines.JOINTS = this.nodes.length
      uniforms = {
        ...uniforms,
        beacon: { value: -1 },
        bones: { value: this.nodes.map((n) => n.matrixWorld) },
      }
    }
    const material = new T.ShaderMaterial({ defines, uniforms, vertexShader, fragmentShader })
    const mesh = count ? new T.InstancedMesh(geo, material, count) : new T.Mesh(geo, material)
    if (count) mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }
}

// A small repeating casting sample. Build it only on the detailed tier,
// without waking a full-resolution studio environment on the first frame.
function saltGrain() {
  const texels = new Uint8ClampedArray(128 * 128 * 4)
  let seed = 604
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < texels.length; i += 4) {
    texels[i] = 93 + random() * 58
    texels[i + 1] = random() * 255
    texels[i + 3] = 255
  }
  for (let i = 0; i < 124; i++) {
    const u = Math.floor(random() * 128),
      v = Math.floor(random() * 128)
    const r = 2 + Math.floor(random() * 7)
    const pitting = random() * 157 - 69
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        const k = ((u + x) & 127) + ((v + y) & 127) * 128
        texels[k * 4] += pitting * Math.max(0, 1 - (x * x + y * y) / (r * r))
        if (y === 0 && x > 0) texels[k * 4 + 2] = 211 * (1 - x / r)
      }
    }
  }
  const grain = new T.DataTexture(new Uint8Array(texels.buffer), 128, 128)
  grain.wrapS = grain.wrapT = T.RepeatWrapping
  grain.magFilter = T.LinearFilter
  grain.minFilter = T.LinearMipmapLinearFilter
  grain.generateMipmaps = true
  grain.needsUpdate = true
  return grain
}

export function alloy(lite) {
  const uniforms = { heat: { value: new T.Vector3() } }
  if (!lite) uniforms.grain = { value: saltGrain() }
  return uniforms
}
