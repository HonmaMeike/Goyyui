import * as T from 'three'

// A rigid palette keeps one draw even with independently recoiling weapons,
// leg pistons, and fragments. The very same nodes carry the game hit points.
export function pivot(parent, x = 0, y = 0, z = 0) {
  const p = new T.Object3D()
  p.position.set(x, y, z)
  parent.add(p)
  return p
}

const axis = new T.Vector3(0, 0, 1)
const pos = new T.Vector3()
const dir = new T.Vector3()
const q = new T.Quaternion()
const e = new T.Euler()
const cube = new T.BoxGeometry()
const gem = new T.IcosahedronGeometry()
const { cos, sin, PI } = Math

// A tiny, deterministic tile of dust and chipped paint. Local projection
// keeps weathering fixed to the metal throughout articulation and recoil.
function patina() {
  const bytes = new Uint8Array(128 * 128)
  let seed = 73
  const rnd = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (let i = 0; i < bytes.length; i++) bytes[i] = 217 + rnd() * 38
  for (let i = 0; i < 180; i++) {
    const u = rnd() * 128,
      v = rnd() * 128
    const size = 1 + 5 * rnd() ** 4,
      angle = rnd() * PI
    const depth = rnd() * 121
    for (let j = -size; j < size; j += 0.5) {
      const x = Math.floor(u + j * cos(angle) + rnd() * 1.4) & 127
      const y = Math.floor(v + j * sin(angle) + rnd() * 1.4) & 127
      bytes[x + y * 128] = 48 + depth + rnd() * 47
    }
  }
  const map = new T.DataTexture(bytes, 128, 128, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.minFilter = T.LinearMipmapLinearFilter
  map.needsUpdate = true
  return map
}

// Authored colours are display RGB. Bake in a cool fill, warm upper key,
// narrow enamel glints and rim highlights, independent of route weather.
const vertexShader = `
  uniform mat4 bones[JOINTS];
  uniform vec3 power[JOINTS];
  attribute float joint;
  attribute vec4 paint;
  varying vec3 ink;
  varying vec3 wear;
  void main(){
    int i = int(joint);
    mat4 m = bones[i];
    vec3 signal = power[i];
    vec4 world = m * vec4(position, 1.);
    gl_Position = projectionMatrix * viewMatrix * world;
    if (signal.z < 0.) {
      gl_Position = vec4(2., 2., 2., 1.);
      return;
    }
    vec3 f = abs(normal);
    vec2 planar = f.x > max(f.y,f.z) ? position.zy : f.y>f.z ? position.xz : position.xy;
    wear = vec3(planar*.37 + joint*.131, 1. - paint.a);
    vec3 n = normalize(mat3(m)*normal);
    vec3 eye = normalize(cameraPosition - world.xyz);
    vec3 sun = normalize(vec3(-.65, 1., .61));
    float diffuse = max(0., dot(n, sun));
    float rim = pow(1. - abs(clamp(dot(n, eye), -1., 1.)), 3.);
    float shine = pow(max(0., dot(n, normalize(eye + sun))), 24.);
    vec3 ambient = vec3(.67, .68, .75) + n.y * .123;
    vec3 lit = paint.rgb * (ambient + diffuse * vec3(.365,.35,.30));
    lit += rim * vec3(.33,.26,.17) + shine * vec3(.29,.23,.16);
    lit += vec3(.21,.083,.029) * max(0., -n.z + n.y*.3);
    lit += vec3(.24,.064,.016) * max(0., -n.y) * signal.x;
    vec3 lamp = paint.rgb * (1. + signal.x * .6);
    lamp.gb *= 1. - vec2(.30, .36) * signal.z;
    ink = mix(lit, lamp, paint.a) + signal.y * vec3(.92,.5,.23);
  }
`
const fragmentShader = `
  varying vec3 ink;
  varying vec3 wear;
  uniform sampler2D dust;
  void main(){
    float dirt = (1. - texture2D(dust,wear.xy).r) * wear.z;
    vec3 shade = ink * (1. - vec3(.42,.65,.87) * dirt);
    gl_FragColor=sRGBTransferEOTF(vec4(shade,1.));
    #include <colorspace_fragment>

  }
`

export class Forge {
  points = []
  paint = []
  joints = []
  nodes = []
  levels = []
  constructor(lite) {
    this.lite = lite
  }
  on(node) {
    this.id = this.nodes.indexOf(node)
    if (this.id < 0) {
      this.id = this.nodes.push(node) - 1
      this.levels.push(new T.Vector3())
    }
    return this
  }
  point(c, x, y, z) {
    this.points.push(x, y, z)
    this.paint.push((c >> 16) & 255, (c >> 8) & 255, c & 255, c > 0xffffff ? 255 : 0)
    this.joints.push(this.id)
  }
  shape(g, c, x, y, z, w, h, d, rz, ry, rx) {
    q.setFromEuler(e.set(rx, ry, rz, 'YXZ'))
    const a = g.attributes.position
    const idx = g.index?.array
    for (let j = 0; j < (idx?.length || a.count); j++) {
      pos.fromBufferAttribute(a, idx ? idx[j] : j)
      pos.set(pos.x * w, pos.y * h, pos.z * d).applyQuaternion(q)
      this.point(c, pos.x + x, pos.y + y, pos.z + z)
    }
  }
  box(c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    this.shape(cube, c, x, y, z, w, h, d, rz, ry, rx)
  }
  shard(c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0) {
    this.shape(gem, c, x, y, z, w, h, d, rz, ry, rx)
  }
  // Extrude a convex panel with a bevel at the front. Cross sections run
  // counter-clockwise, so both caps and all chamfers have outward normals.
  loft(c, sections, x, y, z) {
    const emit = (v) => this.point(c, v.x + x, v.y + y, v.z + z)
    const last = sections.at(-1)
    const first = sections[0]
    for (let j = 2; j < first.length; j++) {
      emit(first[0])
      emit(first[j])
      emit(first[j - 1])
      emit(last[0])
      emit(last[j - 1])
      emit(last[j])
    }
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length
        emit(a[j])
        emit(a[k])
        emit(b[k])
        emit(a[j])
        emit(b[k])
        emit(b[j])
      }
    }
  }
  plate(c, x, y, z, w, h, d, rz = 0, ry = 0, rx = 0, cut = 0.2) {
    const a = w / 2,
      b = h / 2,
      t = Math.min(w, h) * cut
    const xy = [
      [a, b - t],
      [a - t, b],
      [t - a, b],
      [-a, b - t],
      [-a, t - b],
      [t - a, -b],
      [a - t, -b],
      [a, t - b],
    ]
    q.setFromEuler(e.set(rx, ry, rz, 'YXZ'))
    const section = (depth, f) => xy.map(([u, v]) => new T.Vector3(u * f, v * f, depth).applyQuaternion(q))
    const edge = Math.min(t * 0.48, d * 0.34)
    const rings = [section(-d / 2, 1)]
    if (!this.lite) rings.push(section(d / 2 - edge, 1))
    rings.push(section(d / 2, 1 - edge / Math.max(a, b)))
    this.loft(c, rings, x, y, z)
  }
  tube(c, x, y, z, endX, endY, endZ, r, tip = r, count = 8) {
    dir.set(endX - x, endY - y, endZ - z)
    const length = dir.length()
    q.setFromUnitVectors(axis, dir.normalize())
    const a = [],
      b = []
    const n = this.lite ? Math.max(5, Math.floor(count * 0.66)) : count
    for (let i = 0; i < n; i++) {
      const angle = ((i + 0.5) * 2 * PI) / n
      const u = cos(angle),
        v = sin(angle)
      a.push(new T.Vector3(r * u, r * v, 0).applyQuaternion(q))
      b.push(new T.Vector3(tip * u, tip * v, length).applyQuaternion(q))
    }
    this.loft(c, [a, b], x, y, z)
  }
  disk(c, x, y, z, r, d, count = 12) {
    this.tube(c, x, y, z - d / 2, x, y, z + d / 2, r, r, count)
  }
  build(parent) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geo.setAttribute('paint', new T.Uint8BufferAttribute(this.paint, 4, true))
    geo.setAttribute('joint', new T.Uint8BufferAttribute(this.joints, 1))
    geo.computeVertexNormals()
    const mat = new T.ShaderMaterial({
      defines: { JOINTS: this.nodes.length },
      uniforms: {
        bones: { value: this.nodes.map((n) => n.matrixWorld) },
        power: { value: this.levels },
        dust: { value: patina() },
      },
      vertexShader,
      fragmentShader,
    })
    const mesh = new T.Mesh(geo, mat)
    mesh.frustumCulled = false
    parent.add(mesh)
    return mesh
  }
}
