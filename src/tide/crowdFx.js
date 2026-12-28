import { DynamicDrawUsage, InstancedMesh, PlaneGeometry, ShaderMaterial, Sphere } from 'three'
import { rigs } from './crowdModels.js'
import { swarms } from './catalog.js'

// One streamed quad batch for contact shadows, electric glints, shock fronts,
// sparks, attack trails and ranks. Data are packed as four columns rather
// than uploading both a full transform and additional instance attributes.
const shadow = 0,
  ring = 1,
  spark = 2,
  trail = 3,
  badge = 4,
  focus = 5
const vertexShader = `
varying vec2 p;
varying vec4 tint;
varying vec2 style;
void main(){
  vec4 origin = instanceMatrix[0];
  vec4 size = instanceMatrix[1];
  tint = instanceMatrix[2];
  style = vec2(origin.w, instanceMatrix[3].x);
  p = position.xy;
  vec4 point = modelViewMatrix * vec4(origin.xyz, 1.);
  if (origin.w < 1.5) {
    point.xyz += mat3(modelViewMatrix) * vec3(p.x * size.x, 0., -p.y * size.y);
  } else if (origin.w == 3.) {
    vec3 dir = mat3(modelViewMatrix) * size.xyz;
    vec2 side = normalize(vec2(-dir.y, dir.x) + vec2(.0001, 0.));
    point.xyz += dir * p.x + vec3(side * p.y * size.w, 0.);
  } else {
    point.xy += p * size.xy;
  }
  gl_Position = projectionMatrix * point;
}`
const fragmentShader = `
varying vec2 p;
varying vec4 tint;
varying vec2 style;
void main(){
  float id = style.x;
  float power = style.y;
  vec3 rgb = tint.rgb;
  float a = 1.;
  if (id < 0.5) {
    float shade = max(0., 1.-dot(p,p));
    a = shade*shade;
  } else if (id < 1.5) {
    float r = length(p);
    float aa = min(.16, fwidth(r));
    float d = abs(r-.82);
    a = 1.-smoothstep(.024,.035+aa,d);
    a += max(0.,1.-5.*d)*.33;
    rgb = mix(rgb, vec3(1.,.96,.8), max(0.,1.-d*28.)*.56);
    if (power > .5) {
      vec2 v = abs(p);
      a *= step(.18, abs(v.x-v.y));
      a = max(a, (1.-smoothstep(.03,.06,min(v.x,v.y))) * step(.62,r));
    }
  } else if (id < 2.5) {
    float r = dot(p,p);
    float pulse = max(0., 1.-r);
    float crossLight = max(0.,1.-min(abs(p.x),abs(p.y))*19.);
    a = pulse*pulse*(.67 + crossLight*.62);
    rgb += vec3(.8,.8,.65) * max(0.,1.-r*10.) * power;
  } else if (id < 3.5) {
    float d = abs(p.y) + abs(p.x);
    a = 1.-smoothstep(.42,1.,d);
    rgb += vec3(1.,.95,.68) * max(0.,1.-d*2.) * power;
  } else {
    vec3 border = vec3(.12,.065,.15);
    vec2 v = abs(p);
    if (id < 4.5) {
      float d = v.x+v.y;
      a = 1.-smoothstep(.85,1.,d);
      rgb = mix(border, rgb, step(.245,d)*step(d,.69));
    } else if (p.y > .45) {
      // The chosen target alone gets a health bar and an arrow.
      float inside = step(v.x,.94)*step(.56,p.y)*step(p.y,.89);
      rgb = mix(border, rgb, inside * step(p.x, 1.88*power-.94));
    } else {
      float d = p.y - v.x*2.26;
      a = step(-.98,d)*step(d,-.021);
      rgb = mix(border, rgb, step(-.73,d)*step(d,-.23));
    }
  }
  gl_FragColor = vec4(rgb, min(1.,a)*tint.a);
}`

const traits = {
  rage: 0xff603e,
  plate: 0xffcc66,
  regen: 0x94ff6d,
  split: 0xf69aff,
  guard: 0x72e7ff,
  jam: 0xae96ff,
  leader: 0xfff28a,
}
const gold = 0xffd454,
  hot = 0xffea96
const { sin, cos, max } = Math

export class CrowdFx {
  // A single salvo can kill the full pack. Recycle short impact records
  // instead of keeping references to expired enemies or spawning emitters.
  events = []
  spare = []

  constructor(root, still) {
    this.still = still
    this.mesh = new InstancedMesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({ vertexShader, fragmentShader, transparent: true, depthWrite: false }),
      2048,
    )
    this.mesh.count = 0
    this.mesh.renderOrder = 2
    this.mesh.frustumCulled = false
    // Sorting mustn't infer a sphere from packed non-affine transforms.
    this.mesh.boundingSphere = new Sphere()
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    root.add(this.mesh)
  }

  put(kind, x, y, z, w, h, ink, alpha, power = 0, dz = 0, width = 0) {
    const mesh = this.mesh
    if (mesh.count >= mesh.instanceMatrix.count) return
    const a = mesh.instanceMatrix.array,
      i = 16 * mesh.count++
    a[i] = x
    a[i + 1] = y
    a[i + 2] = z
    a[i + 3] = kind
    a[i + 4] = w
    a[i + 5] = h
    a[i + 6] = dz
    a[i + 7] = width
    a[i + 8] = (ink >> 16) / 255
    a[i + 9] = ((ink >> 8) & 255) / 255
    a[i + 10] = (ink & 255) / 255
    a[i + 11] = alpha
    a[i + 12] = power
  }

  mark(e, chosen, pixel, time, emergence, quiet) {
    const { x, y, z, kind, size } = e
    const [height] = rigs[kind]
    const { color } = swarms[kind]
    const elite = e.traits?.length
    const fly = kind === 'wingbeast'
    const r = size * (kind === 'ironhide' ? 1.286 : 0.997)
    const top = y + size * (height - 0.73)
    if (!e.clung) this.put(shadow, x, 0.052, z, r * 0.94, r * 0.785, 0x100d24, fly ? 0.216 : 0.545)
    if (emergence < 1) {
      const a = r * (0.53 + emergence + 0.12 * sin(time * 19))
      this.put(ring, x, 0.091, z, a, a, color, 0.92 * (1 - emergence))
    }
    if (chosen && !quiet) {
      const s = 19 * pixel
      this.put(ring, x, 0.126, z, r, r, gold, 1, 1)
      this.put(focus, x, top + 0.49 * s, z, s, 0.47 * s, gold, 1, max(0, e.hp / e.max))
    } else if (elite && !quiet) {
      const s = (elite > 1 ? 7 : 6) * pixel
      this.put(badge, x, top + s, z, s, s, traits[e.traits[0]] || gold, 1)
    }
    if (elite || kind === 'caller' || kind === 'bomber' || e.burn > 0 || e.slow > 0) {
      const c = e.slow > 0 ? 0x72dfff : e.burn > 0 ? 0xff8236 : color
      const s = size * (elite ? 0.726 : 0.471) * (1 + 0.12 * sin(time * 7))
      this.put(spark, x, top - 0.18 * size, z, s, s, c, 0.57, 0.45)
    }
  }

  prepare(e) {
    const { kind, x, y, z, goal, side, size } = e
    if (kind === 'bomber') {
      const radius = this.still ? 1.4 : 1 + e.wait * 1.56
      this.put(ring, x, 0.114, z, radius, radius, 0xff3418, 0.95, 1)
    }
    if (kind !== 'spitter' || this.still) return
    // The simulation's countdown also drives the spit arc. The final bead
    // touches the carriage at impact, even when chilled or enraged.
    const color = swarms.spitter.color
    for (let j = 0; j < 4; j++) {
      const t = 1 - e.wait / 0.57 - j * 0.061
      if (t < 0) break
      const r = size * (0.371 - j * 0.067)
      const h = y + 0.31 * size
      this.put(
        spark,
        x + (goal - x) * t,
        h + (1.45 - h) * t + 4.3 * t * (1 - t),
        z + (1.12 * side - z) * t,
        r,
        r,
        color,
        1,
        j === 0 ? 1 : 0,
      )
    }
  }

  add(type, e, duration, at = e) {
    if (this.events.length >= 384) return
    const p = this.spare.pop() || {}
    p.type = type
    p.x = at.x
    p.y = at.y
    p.z = at.z
    p.seed = e.id * 1.941
    p.age = 0
    p.duration = duration
    p.size = e.size
    p.goal = e.goal
    p.side = e.side
    p.kind = e.kind
    p.ink = swarms[e.kind].color
    this.events.push(p)
  }

  event(key, data) {
    if (this.still) return
    if (key === 'salvoHit') {
      // Sample the frozen contact positions, before the salvo's knockback.
      const stride = max(1, Math.ceil(data.struck.length / 18))
      for (let i = 0; i < data.struck.length; i += stride) {
        const p = data.struck[i]
        if (p.e.tide) this.add('wave', p.e, 0.46, p)
      }
      return
    }
    const e = key === 'impact' ? data.e : data
    if (!e?.tide) return
    if (key === 'kill') this.add('break', e, 0.375)
    if (key === 'impact') this.add('hit', e, 0.238)
    if (key === 'tideCall') this.add('call', e, 0.718)
  }

  advance(dt, lite) {
    const rows = this.events
    const dense = rows.length > (lite ? 27 : 57)
    let keep = 0
    for (const p of rows) {
      const { type, x, y, z, ink, size, seed } = p
      const t = (p.age += dt) / p.duration
      if (t >= 1) {
        this.spare.push(p)
        continue
      }
      rows[keep++] = p
      const fade = 1 - t
      if (type === 'wave' || type === 'call') {
        const call = type === 'call'
        const r = (0.41 + (1 - fade * fade) * (call ? 2.39 : 1.64)) * size
        this.put(ring, x, 0.107, z, r, r, call ? ink : gold, fade)
        if (call) this.put(ring, x, 0.15 + 1.7 * t, z, r * 0.64, r * 0.64, ink, fade)
        continue
      }
      if (type === 'hit') {
        const dx = (p.goal - x) / 2,
          dy = (1.33 - y) / 2,
          dz = (p.side * 0.968 - z) / 2
        if (p.kind !== 'spitter')
          this.put(trail, x + dx, y + dy, z + dz, dx, dy, ink, fade, 1, dz, 0.18 * size)
        this.put(spark, p.goal, 1.33, p.side * 1.084, 0.86, 0.65, ink, fade, 1)
        if (p.kind !== 'bomber') continue
      }
      const big = p.kind === 'bomber'
      const span = size * (big ? 1.95 : 0.94)
      const r = span * (0.61 + t)
      this.put(spark, x, y + 0.41 * t, z, r, r, ink, fade * fade, 1)
      if (big) this.put(ring, x, 0.143, z, r, r, ink, fade)
      const count = dense ? (lite ? 1 : 2) : lite ? 3 : big ? 11 : 6
      for (let i = 0; i < count; i++) {
        const a = seed + i * 2.4
        const dx = cos(a) * span,
          dz = sin(a) * span,
          dy = span * (0.39 + (i % 3) * 0.42)
        // Ballistic arc, stretch along instantaneous velocity, drift astern.
        const s = fade * 0.263
        this.put(
          trail,
          x + t * (dx - 0.91),
          y + t * (dy - t),
          z + t * dz,
          s * (dx - 0.91),
          s * (dy - 2 * t),
          i % 2 ? ink : hot,
          fade,
          1,
          s * dz,
          0.091 * span,
        )
      }
    }
    rows.length = keep
  }
}
