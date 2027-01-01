import * as T from 'three'
import { Forge, pivot } from '../tide/breakerRig.js'

export { pivot }
export const both = [-1, 1]
export const iron = 0x272c3d,
  coal = 0x111723,
  steel = 0x686f80,
  chrome = 0xbac7cc
export const gold = 0xf3a84e,
  copper = 0xa14e25,
  ivory = 0xfff3d6
export const lamp = (color) => color | 0x1000000
export const cyan = lamp(0x63f9ff),
  amber = lamp(0xffba39),
  white = lamp(0xfff8d0)
export function ease(lo, hi, value) {
  const a = Math.max(0, Math.min(1, (value - lo) / (hi - lo)))
  return a * a * (3 - 2 * a)
}

// The palette is deliberately bounded, even for a long train. A fixed
// uniform layout also lets every car and preview share the same two programs.
const capacity = 48
const identity = new T.Matrix4()
const vertexShader = `
uniform mat4 bones[48];
uniform float clock;
attribute float joint;
attribute vec4 paint;
#ifdef ENAMEL
  attribute vec2 seam;
  varying vec3 panel;
  varying float gloss;
#endif
varying vec4 ink;
#ifdef LIGHT
  attribute vec3 corona;
  varying vec3 field;
  varying vec3 local;
#endif
void main(){
  mat4 bone = bones[int(joint)];
  vec4 p = bone * vec4(position, 1.);
  vec4 v = viewMatrix * p;
  float wave = max(0., cos(p.x * 1.28 + clock * 5. - p.y));
  float flash = wave * wave * wave;
  #ifdef LIGHT
    local = position;
    field = corona;
    float intensity = paint.a * (.8 + .2 * flash);
    if (corona.z > 0.) {
      v.xy += corona.xy * corona.z * length(bone[0].xyz);
    } else if (corona.z < 0.) {
      vec3 eye = normalize(cameraPosition - p.xyz);
      vec3 sphere = position - vec3(0., .6, 0.);
      float fresnel = 1. - abs(dot(normalize(mat3(bone)*sphere), eye));
      intensity *= (.085 + fresnel * fresnel);
    }
    ink = vec4(paint.rgb, intensity);
  #else
    vec3 eye = normalize(cameraPosition - p.xyz);
    vec3 sun = normalize(vec3(-.42, 1., .64));
    vec3 n = normalize(mat3(bone) * normal);
    float d = max(0., dot(n, sun));
    float rim = 1. - abs(clamp(dot(n, eye), -1., 1.));
    float gleam = pow(max(0., dot(n, normalize(eye + sun))), 32.);
    float up = n.y * .17;
    vec3 enamel = paint.rgb * (vec3(.659, .658, .693) + up + d * vec3(.413,.38,.32));
    enamel += vec3(.15,.09,.06) * max(0., -n.y - n.z*.5);
    enamel += rim*rim*rim * vec3(.178,.19,.21) + gleam * vec3(.31,.29,.23);
    #ifdef ENAMEL
      // A cool strip reflected at grazing incidence, warm sky on top.
      float sky = reflect(-eye, n).y;
      float tint = smoothstep(.18, .66, sky) - smoothstep(.67, .9, sky);
      enamel += vec3(.088,.114,.139) * tint;
      panel = vec3(seam, (1. - paint.a) * (.81 + .19 * n.y));
      gloss = .39 + .4 * d + .21 * gleam;
    #endif
    vec3 cell = paint.rgb * (1. + .26 * flash) + .14 * flash;
    ink = vec4(mix(enamel, cell, paint.a), 1.);
  #endif
  gl_Position = projectionMatrix * v;
}
`
const fragmentShader = `
varying vec4 ink;
#ifdef ENAMEL
  varying vec3 panel;
  varying float gloss;
#endif
#ifdef LIGHT
  uniform float clock;
  varying vec3 field;
  varying vec3 local;
#endif
void main(){
  vec4 shade = ink;
  #ifdef ENAMEL
    // One narrow polished line along the actual edges of a stamped
    // panel. Fade it before it becomes subpixel on the battle camera.
    vec2 pixel = max(fwidth(panel.xy), vec2(.001));
    vec2 edge = min(panel.xy, 1. - panel.xy) / pixel;
    float bevel = 1. - smoothstep(.12, 1.25, min(edge.x, edge.y));
    float face = 1. - smoothstep(.12, .33, max(pixel.x, pixel.y));
    shade.rgb += vec3(.35,.32,.28) * bevel * face * gloss * panel.z;
    shade.rgb *= 1. - .091 * panel.z * smoothstep(.17, .5, abs(panel.y - .5));
  #endif
  #ifdef LIGHT
    if (field.z > 0.) {
      float d = max(0., 1. - dot(field.xy, field.xy));
      shade.a *= d*d*d*d;
    } else if (field.z < 0.) {
      // Two interleaved grids of hexagon centres, wrapped around the
      // dome with a whole number of repeats across the final seam.
      vec2 spacing = vec2(1., 1.73205);
      vec2 a = mod(field.xy + .5 * spacing, spacing) - .5 * spacing;
      vec2 b = mod(field.xy, spacing) - .5 * spacing;
      vec2 p = abs(dot(a,a) < dot(b,b) ? a : b);
      float border = max(p.x, dot(p, vec2(.5,.866025)));
      float aa = min(.17, .5 * fwidth(border));
      float grid = smoothstep(.465 - aa, .49 + aa, border);
      float scan = max(0., cos(local.y * 1.7 - clock * 2.));
      shade.a *= .43 + .34 * scan * scan + .83 * grid;
      shade.a += .037 * grid * (1. - smoothstep(6., 8., field.y));
      shade.a += .25 * (1. - smoothstep(0., .056, field.y));
    }
  #endif
  gl_FragColor = sRGBTransferEOTF(shade);
  #include <colorspace_fragment>
}
`

const turn = new T.Quaternion(),
  angles = new T.Euler()
const corner = new T.Vector3()

// Forge supplies the stock tube and stamped-plate profiles. Index the
// flat faces locally; only the four perimeter edges get the bevel shader.
// Hand-authored triangles (glass, flares and ice) still use point().
class Bank extends Forge {
  constructor(lite, parent, meshes, light) {
    super(lite)
    this.light = light
    this.parent = parent
    this.meshes = meshes
    this.field = []
    this.indices = []
    this.seams = []
    this.alpha = 0.46
    this.mode = 0
  }
  on(node) {
    if (this.nodes.length === capacity && !this.nodes.includes(node)) this.flush()
    return super.on(node)
  }
  point(c, x, y, z, u = 0.5, v = 0.5) {
    this.indices.push(this.joints.length)
    this.vertex(c, x, y, z, u, v)
  }
  vertex(c, x, y, z, u = 0.5, v = 0.5) {
    super.point(c, x, y, z)
    if (!this.light && !this.lite) this.seams.push(u * 255, v * 255)
    if (this.light) {
      this.paint[this.paint.length - 1] = Math.round(255 * this.alpha)
      this.field.push(u, v, this.mode)
    }
  }
  shape(g, c, x, y, z, w, h, d, rz, ry, rx) {
    if (!g.index) return super.shape(g, c, x, y, z, w, h, d, rz, ry, rx)
    turn.setFromEuler(angles.set(rx, ry, rz, 'YXZ'))
    const start = this.joints.length,
      { position: pos, uv } = g.attributes
    for (let i = 0; i < pos.count; i++) {
      corner.fromBufferAttribute(pos, i)
      corner.set(corner.x * w, corner.y * h, corner.z * d).applyQuaternion(turn)
      this.vertex(c, x + corner.x, y + corner.y, z + corner.z, uv.getX(i), uv.getY(i))
    }
    for (const i of g.index.array) this.indices.push(start + i)
  }
  loft(c, sections, x, y, z) {
    const count = sections[0].length
    // Keep caps planar to avoid artificial diagonal highlights.
    for (const j of [0, sections.length - 1]) {
      const start = this.joints.length
      for (const v of sections[j]) this.vertex(c, v.x + x, v.y + y, v.z + z)
      for (let k = 2; k < count; k++) {
        if (j) this.indices.push(start, start + k - 1, start + k)
        else this.indices.push(start, start + k, start + k - 1)
      }
    }
    for (let i = 1; i < sections.length; i++) {
      const a = sections[i - 1],
        b = sections[i]
      for (let j = 0; j < count; j++) {
        const k = (j + 1) % count,
          start = this.joints.length
        this.vertex(c, a[j].x + x, a[j].y + y, a[j].z + z, 0, 0)
        this.vertex(c, a[k].x + x, a[k].y + y, a[k].z + z, 1, 0)
        this.vertex(c, b[k].x + x, b[k].y + y, b[k].z + z, 1, 1)
        this.vertex(c, b[j].x + x, b[j].y + y, b[j].z + z, 0, 1)
        this.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
      }
    }
  }
  flush() {
    if (!this.points.length) return this.clear()
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(this.points, 3))
    geometry.setAttribute('paint', new T.Uint8BufferAttribute(this.paint, 4, true))
    geometry.setAttribute('joint', new T.Uint8BufferAttribute(this.joints, 1))
    if (this.light) geometry.setAttribute('corona', new T.Float32BufferAttribute(this.field, 3))
    if (!this.light && !this.lite)
      geometry.setAttribute('seam', new T.Uint8BufferAttribute(this.seams, 2, true))
    geometry.setIndex(this.indices)
    geometry.computeVertexNormals()
    const bones = Array(capacity).fill(identity)
    this.nodes.forEach((node, i) => (bones[i] = node.matrixWorld))
    const material = new T.ShaderMaterial({
      defines: this.light ? { LIGHT: 1 } : this.lite ? {} : { ENAMEL: 1 },
      vertexShader,
      fragmentShader,
      uniforms: { bones: { value: bones }, clock: { value: 0 } },
      transparent: this.light,
      blending: this.light ? T.AdditiveBlending : T.NormalBlending,
      depthWrite: !this.light,
      side: this.light ? T.DoubleSide : T.FrontSide,
      forceSinglePass: true,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.visible = false
    mesh.name = this.light ? 'Bell • corona' : 'Bell • linkage'
    this.parent.add(mesh)
    this.meshes.push(mesh)
    this.clear()
  }
  clear() {
    this.nodes = []
    this.levels = []
    this.joints = []
    this.points = []
    this.field = []
    this.indices = []
    this.seams = []
    this.paint = []
  }
}

const { PI, sin, cos } = Math
export class Mechanism extends Bank {
  constructor(parent, lite) {
    super(lite, parent, [], false)
    this.corona = lite ? null : new Bank(false, parent, this.meshes, true)
    this.mounts = []
    this.steps = []
  }
  mount(parent, x, y, z) {
    const root = pivot(parent, x, y, z)
    this.mounts.push(root)
    return root
  }
  get fx() {
    // Only register nodes that really have an additive surface. On a
    // long convoy the entire platform lighting usually fits in one draw.
    const bank = this.corona,
      node = this.nodes[this.id]
    if (bank && node !== bank.nodes[bank.id]) bank.on(node)
    return bank
  }
  seal() {
    this.flush()
    this.corona?.flush()
  }
  pose(amount, time, quiet, anchor = 0) {
    for (const mesh of this.meshes) {
      mesh.visible = amount > 0 && !(quiet && mesh.material.transparent)
      mesh.material.uniforms.clock.value = time
    }
    if (amount > 0) for (const step of this.steps) step(amount, time, quiet, anchor)
  }
  destroy() {
    for (const node of this.mounts) node.removeFromParent()
    for (const mesh of this.meshes) {
      mesh.removeFromParent()
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    this.steps.length = this.meshes.length = this.mounts.length = 0
    this.clear()
    this.parent = this.corona = null
  }
  glow(c, x, y, z, radius, alpha = 0.6) {
    const f = this.fx
    if (!f) return
    f.mode = radius
    f.alpha = alpha
    f.point(c, x, y, z, -1, -1)
    f.point(c, x, y, z, 1, -1)
    f.point(c, x, y, z, 1, 1)
    f.point(c, x, y, z, -1, -1)
    f.point(c, x, y, z, 1, 1)
    f.point(c, x, y, z, -1, 1)
    f.mode = 0
    f.alpha = 0.46
  }
  dome(c, x, y, z, w, h, d) {
    const f = this.fx
    if (!f) return
    f.mode = -1
    const vertex = (i, j) => {
      const a = (i * PI) / 12,
        b = (j * PI) / 16
      f.point(c, x + cos(a) * cos(b) * w, y + sin(b) * h, z + sin(a) * cos(b) * d, i * 1.5, j)
    }
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 24; i++) {
        vertex(i, j)
        vertex(i, j + 1)
        vertex(i + 1, j)
        if (j < 7) {
          vertex(i, j + 1)
          vertex(i + 1, j + 1)
          vertex(i + 1, j)
        }
      }
    f.mode = 0
  }
  // Segmented iris around a barrel (+X), rotor (+Y) or hub (+Z).
  hoop(c, axis, x, y, z, r, width, depth, n = 16, gap = 0, phase = 0) {
    const m = this.lite ? Math.min(n, 12) : n
    for (let i = 0; i < m; i++) {
      const angle = ((i + phase) * PI * 2) / m
      const a = cos(angle) * r,
        b = sin(angle) * r
      const len = Math.tan(PI / m) * 2 * r * (1 - gap)
      if (axis === 'x') this.box(c, x, y + a, z + b, depth, width, len, 0, 0, angle)
      if (axis === 'y') this.box(c, x + a, y, z - b, width, depth, len, 0, angle)
      if (axis === 'z') this.box(c, x + a, y + b, z, width, len, depth, angle)
    }
  }
  // Side-facing swept, forged panels. Front goes along the local +X axis.
  blade(c, x, y, z, length, height, thickness, slope = 0) {
    const w = length,
      h = height * 0.5
    const section = (d, k) =>
      [
        [0, -h],
        [0.76 * w, slope * 0.76 - h * 0.68],
        [w, slope + h * 0.18],
        [0.87 * w, slope * 0.87 + h * 0.66],
        [0.14 * w, slope * 0.14 + h],
        [0, h * 0.52],
      ].map(([a, b]) => new T.Vector3(x + a * k, y + b * k, z + d))
    const t = thickness * 0.5
    this.loft(c, [section(-t, 1), section(t, 0.99)], 0, 0, 0)
  }
}
