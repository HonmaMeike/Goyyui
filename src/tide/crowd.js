import * as T from 'three'
import { rigs, crowdModel } from './crowdModels.js'
import { CrowdFx } from './crowdFx.js'
import { swarms } from './catalog.js'

// Paired limbs swing in opposite directions. Share one sine and cosine
// across every vertex of an instance, and rotate its normals with it.
const vertexShader = `
  attribute vec4 paint;
  attribute vec4 hinge;
  attribute vec4 action;
  uniform vec3 sun, mist;
  uniform float fog, floorY;
  varying vec3 pigment;
  void main(){
    vec3 p = position - hinge.xyz;
    vec3 n = normal;
    float joint = abs(hinge.w);
    float s = action.x * sign(hinge.w), c = action.y;
    mat2 turn = mat2(c,s,-s,c);
    if (joint == 1.) {
      p.xy = turn * p.xy;
      n.xy = turn * n.xy;
    } else if (joint == 2.) {
      p.yz = turn * p.yz;
      n.yz = turn * n.yz;
    } else if (joint == 3.) {
      p.xz = turn * p.xz;
      n.xz = turn * n.xz;
    }
    vec4 world = instanceMatrix * vec4(p + hinge.xyz, 1.);
    world.y = max(floorY,world.y);
    vec4 eye = modelViewMatrix * world;
    gl_Position = projectionMatrix * eye;
    n = normalize(mat3(instanceMatrix) * n);
    vec3 look = normalize(cameraPosition - world.xyz);
    float edge = 1.-clamp(dot(n, look), 0., 1.);
    float shine = max(0.,dot(n,normalize(sun + look)));
    shine *= shine;
    shine *= shine;
    shine *= shine;
    vec3 fill = vec3(.69,.69,.78) + .156*n.y;
    vec3 light = vec3(.44,.41,.34) * max(0.,dot(n,sun));
    vec3 enamel = paint.rgb * (fill + light);
    enamel += edge*edge * vec3(.146,.164,.221) + shine*shine * vec3(.39,.36,.31);
    vec3 lit = mix(enamel,paint.rgb,paint.a);
    lit = mix(lit, vec3(.39,.81,1.), .45 * max(0.,-action.w));
    lit += vec3(.37,.087,.016) * max(0.,action.w);
    lit = mix(lit, vec3(1.,.92,.73), action.z);
    float d = eye.z*fog;
    pigment = mix(lit,mist, min(.54,d*d) * (1.-paint.a*.54));
  }`
const fragmentShader = `
  varying vec3 pigment;
  void main(){gl_FragColor=sRGBTransferEOTF(vec4(pigment,1.));
    #include <colorspace_fragment>
  }
`
const { sin, cos, min, max } = Math
const projection = new T.Matrix4(),
  clip = new T.Vector4(),
  matrix = new T.Matrix4()
const pose = new T.Euler()

function upload(attribute, count) {
  attribute.clearUpdateRanges()
  attribute.addUpdateRange(0, count * attribute.itemSize)
  attribute.needsUpdate = true
}

// Subtract the vertical travel of the planted foot about the hip. Foot
// positions come from walkers(), stilts() and paws() in crowdModels.
function plantedHeight(kind, s, c, gait) {
  if (kind === 'wingbeast') return 0.064 * gait
  if (kind === 'burrow') return 0
  if (kind === 'climber' || kind === 'bomber') return 0.303 * Math.abs(s) - 0.397 * (1 - c)
  if (kind === 'infected' || kind === 'caller') return 0.03 * Math.abs(s) - 0.59 * (1 - c)
  return 0.102 * Math.abs(s) - 0.548 * (1 - c)
}

export class TideCrowd {
  root = new T.Group()
  points = new WeakMap()
  near = new Map()
  far = new Map()
  material = new T.ShaderMaterial({
    uniforms: {
      sun: { value: new T.Vector3(-0.46, 0.81, 0.36) },
      mist: { value: new T.Color() },
      fog: { value: 0 },
      floorY: { value: 0.012 },
    },
    vertexShader,
    fragmentShader,
  })

  constructor(view, parent = view.scene, still = false) {
    this.view = view
    this.still = still
    this.fx = new CrowdFx(this.root, still)
    parent.add(this.root)
  }

  // Allocate on first appearance. An exceptionally large single-species
  // pack can spill into another page without dropping a live target.
  batch(kind, near, mechanical) {
    const rows = near ? this.near : this.far
    let key = mechanical ? kind + '-storm' : kind
    let mesh = rows.get(key)
    while (mesh && mesh.count === mesh.instanceMatrix.count) {
      key += '+'
      mesh = rows.get(key)
    }
    if (!mesh) {
      const g = crowdModel(kind, near, mechanical)
      const capacity = 256
      const action = new T.InstancedBufferAttribute(new Float32Array(capacity * 4), 4)
      g.setAttribute('action', action.setUsage(T.DynamicDrawUsage))
      mesh = new T.InstancedMesh(g, this.material, capacity)
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
      mesh.frustumCulled = false
      mesh.count = 0
      rows.set(key, mesh)
      this.root.add(mesh)
    }
    return mesh
  }

  sync(b, dt, targetScreen) {
    const v = this.view,
      camera = v.camera
    const uniforms = this.material.uniforms
    const lite = v.eco || v.quality < 0.77
    const storm = b.infinity && b.plan?.route === 'storm'
    if (v.key) uniforms.sun.value.copy(v.key.position).normalize()
    if (v.scene.fog) uniforms.mist.value.copy(v.scene.fog.color).convertLinearToSRGB()
    uniforms.floorY.value = b.bell ? -1.45 : 0.012
    uniforms.fog.value = (v.scene.fog?.density || 0) * 0.7
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const scale = camera.projectionMatrix.elements[5] * v.h * 0.5
    for (const mesh of this.root.children) mesh.count = 0
    for (const e of b.enemies) {
      if (!e.tide || e.hp <= 0) continue
      const { x, y, z, kind, size, age } = e
      let p = this.points.get(e)
      if (!p) {
        p = { x: 0, y: 0, visible: true, emerge: -1 }
        this.points.set(e, p)
      }
      if (e.underground) p.emerge = age
      clip.set(x, y, z, 1).applyMatrix4(projection)
      if (clip.z <= -clip.w || clip.z >= clip.w) continue
      const pixel = clip.w / scale,
        projected = size / pixel
      p.x = (1 + clip.x / clip.w) * v.w * 0.5
      p.y = (1 - clip.y / clip.w) * v.h * 0.5
      const margin = 1.79 * projected
      if (p.x < -margin || p.x > v.w + margin || p.y < -margin || p.y > v.h + margin) continue
      if (p.x >= 0 && p.x <= v.w && p.y >= 0 && p.y <= v.h) targetScreen?.set(e.id, p)

      const chosen = e.id === b.focus
      const detailed = projected > (lite ? 54 : v.software ? 36 : 24) || (chosen && !lite)
      const mesh = this.batch(kind, detailed, storm && (kind === 'wingbeast' || kind === 'ironhide'))
      const i = mesh.count++
      const [, rate, stride] = rigs[kind]
      const time = this.still ? 0 : age
      const phase = time * rate + e.id * 2.399
      const gait = this.still ? 0 : sin(phase)
      const engaged = Math.abs(z) <= (e.attackLine ?? swarms[kind].reach) + 0.03
      const braced = engaged && kind !== 'wingbeast'
      const theta = stride * gait * (braced ? 0.35 : 1)
      const s = sin(theta),
        c = cos(theta)
      const flash = min(1, (e.flash || 0) * 10.5)
      const heat = e.slow > 0 ? -1 : e.burn > 0 || e.embers?.length ? 1 : 0
      mesh.geometry.attributes.action.setXYZW(i, s, c, flash * (this.still ? 0.23 : 0.63), heat)

      // Keep the simulation's contact point under the cursor. Only the
      // pose moves around it; no visual lane offset or extra combatants.
      const emergence = e.underground ? 0 : this.still ? 1 : min(1, (age - p.emerge) * 4.6)
      const yaw = Math.atan2(z, e.goal - x)
      const loading = engaged && e.wait < 0.36 ? 1 - e.wait / 0.36 : 0
      const aim = kind === 'wingbeast' ? -0.54 : 0.146
      const pitch = (e.clung ? 1.04 : 0) + (this.still ? 0 : flash * 0.162 + loading * aim)
      const lift = plantedHeight(kind, s, c, gait)
      const base = y - size * (0.76 - lift + (1 - emergence) * (e.underground ? 0.36 : 1.08))
      matrix.makeRotationFromEuler(pose.set(0, yaw, pitch, 'YXZ'))
      matrix.multiplyScalar(size)
      matrix.elements[15] = 1
      // Rotate climbers about the abdomen so their claws anchor to the
      // carriage wall. A rotation about the feet would push them away.
      const pivot = e.clung ? 0.58 : 0
      matrix.setPosition(
        x - matrix.elements[4] * pivot,
        base + (size - matrix.elements[5]) * pivot,
        z - matrix.elements[6] * pivot,
      )
      mesh.setMatrixAt(i, matrix)
      this.fx.mark(e, chosen, pixel, time, emergence, v.tideQuiet)
      if (engaged && e.wait < 0.57) this.fx.prepare(e)
    }
    // A junction freezes combat. Drain the previous wave's debris before
    // swinging down for the track shot, even if that frame has zero delta.
    this.fx.advance(b.infinity && b.infinitePhase === 'junction' ? 1 : dt, lite)
    for (const mesh of this.root.children) {
      mesh.visible = mesh.count > 0
      if (!mesh.visible) continue
      upload(mesh.instanceMatrix, mesh.count)
      if (mesh !== this.fx.mesh) upload(mesh.geometry.attributes.action, mesh.count)
    }
  }

  event(key, data) {
    this.fx.event(key, data)
  }

  destroy() {
    this.root.removeFromParent()
    for (const mesh of this.root.children) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    this.root.clear()
    this.fx.mesh.material.dispose()
    this.material.dispose()
    this.near.clear()
    this.far.clear()
  }
}
