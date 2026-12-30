import { T, PI, TAU, vec, mix, clamp } from '../scene.js'
import { updateFxTarget } from '../radiance.js'
import { bossArsenal } from './attacks.js'
import { types } from './catalog.js'
const Vup = vec(0, 1, 0),
  Vside = vec(1, 0, 0),
  Vfront = vec(0, 0, 1),
  sides = [-1, 1]
const sat = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => sat(x) ** 2 * (3 - 2 * sat(x))

// Two reusable dynamic buffers for all eight cannon families, debris,
// guard arcs and warnings. No mesh or material is spawned per tracer.
export function salvos(view) {
  const arena = view.scene,
    camera = view.camera
  let soft = false,
    heroCenter = vec(),
    otherCars = [],
    redirect = null
  const events = []

  const eyeR = vec(),
    eyeU = vec(),
    eyeN = vec()
  const fxCols = new Map()
  const hex = (c) => {
    if (fxCols.has(c)) return fxCols.get(c)
    const v = [((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]
    fxCols.set(c, v)
    return v
  }
  const plus = (p, v, n = 1) => p.clone().addScaledVector(v, n)
  const add = (p, x, y, z) => vec(p.x + x, p.y + y, p.z + z)
  const along = (p, q, f) => vec().lerpVectors(p, q, f)
  const spun = (p, r, t, u = Vside, v = Vfront) => plus(plus(p, u, r * Math.cos(t)), v, r * Math.sin(t))
  const curve = (p, q, f, h, x = 0, z = 0) => {
    const w = 4 * f * (1 - f)
    return add(along(p, q, f), w * x, h * w, w * z)
  }
  const fseed = (i) => {
    const a = Math.sin(i * 476.732 + 5.34) * 79157.35621
    return a - Math.floor(a)
  }
  const fadeOut = (n, a, b) => 1 - smooth((n - a) / (b - a))
  const life = (n, len, rise = 0.065, fall = 0.225) => sat(n / rise) * sat((len - n) / fall)
  let reducedFX = false
  class Stream {
    constructor(count, blend, order) {
      this.capacity = count
      this.i = 0
      this.array = new Float32Array(count * 10)
      this.data = new T.InterleavedBuffer(this.array, 10).setUsage(T.DynamicDrawUsage)
      const geo = (this.geometry = new T.BufferGeometry())
      for (const [id, n, i] of [
        ['position', 3, 0],
        ['xy', 2, 3],
        ['ink', 4, 5],
        ['tipType', 1, 9],
      ])
        geo.setAttribute(id, new T.InterleavedBufferAttribute(this.data, n, i))
      const mat = new T.ShaderMaterial({
        uniforms: { hdr: { value: false } },
        transparent: true,
        blending: blend,
        side: T.DoubleSide,
        depthWrite: false,
        depthTest: true,
        forceSinglePass: true,
        vertexShader: `uniform bool hdr;attribute vec2 xy;attribute vec4 ink;attribute float tipType;varying vec2 uvw;varying vec4 tint;varying float mode;
   void main(){
     uvw=xy;
     tint=ink;
     // Preserve the hot white spine when the softer halo blooms.
     if(hdr){
       float core=smoothstep(.68,.93,min(ink.r,min(ink.g,ink.b)));
       tint.rgb*=tint.rgb*(1.+1.54*core);
     }
     mode=tipType;
     gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
   }`,
        fragmentShader: `uniform bool hdr;varying vec2 uvw;varying vec4 tint;varying float mode;
   void main(){
    float a=tint.a;
    if(mode>.5){
     if(mode<1.5){
      float r=dot(uvw,uvw);
      float g=max(0.,1.-r);a*=g*g*(.21+.79/(1.+10.*r));
      if(hdr) a*=.15+.85*min(1.,a);
     } else if(mode<2.5) {
      float v=abs(uvw.y);a*=max(0.,1.-v)*max(0.,1.-v);
      if(hdr) a*=.44+.56*min(1.,a);
     } else {
      float r2=dot(uvw,uvw);
      float cloud=sin(uvw.x*9.+sin(uvw.y*6.))*sin(uvw.y*10.-uvw.x*5.);
      a*=1.-smoothstep(.12,.97,r2+.107*cloud); \n     }
    }
    gl_FragColor=vec4(tint.rgb,a);
   }`,
      })
      mat.onBeforeRender = updateFxTarget
      this.obj = new T.Mesh(geo, mat)
      this.obj.frustumCulled = false
      this.obj.renderOrder = order
      this.obj.visible = false
      arena.add(this.obj)
      this.max = 0
      this.drops = 0
    }
    vertex(p, u, v, c, alpha, style) {
      const s = this.array,
        j = this.i++ * 10,
        col = hex(c)
      s[j] = p.x
      s[j + 1] = p.y
      s[j + 2] = p.z
      s[j + 3] = u
      s[j + 4] = v
      s[j + 5] = col[0]
      s[j + 6] = col[1]
      s[j + 7] = col[2]
      s[j + 8] = alpha
      s[j + 9] = style
    }
    tri(a, b, c, col, alpha = 1) {
      if (this.i + 3 > this.capacity) {
        this.drops++
        return
      }
      this.vertex(a, 0, 0, col, alpha, 0)
      this.vertex(b, 0, 0, col, alpha, 0)
      this.vertex(c, 0, 0, col, alpha, 0)
    }
    quad(a, b, c, d, col, alpha, style = 0, f = alpha, g = col) {
      if (this.i + 6 > this.capacity) {
        this.drops++
        return
      }
      this.vertex(a, -1, -1, col, alpha, style)
      this.vertex(b, -1, 1, col, alpha, style)
      this.vertex(c, 1, 1, g, f, style)
      this.vertex(c, 1, 1, g, f, style)
      this.vertex(d, 1, -1, g, f, style)
      this.vertex(a, -1, -1, col, alpha, style)
    }
    orb(p, w, col, a = 1, h = w, style = 1, angle = 0) {
      if (w <= 0 || a <= 0.002) return
      const x = eyeR
        .clone()
        .multiplyScalar(w * Math.cos(angle))
        .addScaledVector(eyeU, w * Math.sin(angle))
      const y = eyeU
        .clone()
        .multiplyScalar(h * Math.cos(angle))
        .addScaledVector(eyeR, -h * Math.sin(angle))
      const l = p.clone().sub(x),
        r = p.clone().add(x)
      this.quad(plus(l, y, -1), plus(l, y), plus(r, y), plus(r, y, -1), col, a, style)
    }
    stroke(a, b, r, c, alpha = 1, end = r, f = alpha, style = 2, g = c) {
      if (alpha <= 0 && f <= 0) return
      const n = vec().subVectors(b, a).cross(eyeN).normalize()
      this.quad(plus(a, n, -r), plus(a, n, r), plus(b, n, end), plus(b, n, -end), c, alpha, style, f, g)
    }
    ring(p, r, w, col, a = 1, u = Vside, v = Vfront, n = 40, arc = TAU, off = 0, gap = 0) {
      if (a <= 0 || r < 0.003 || w < 0.0001) return
      const rr = Math.max(0.002, r - w)
      let A = spun(p, rr, off, u, v),
        B = spun(p, r + w, off, u, v)
      for (let j = 0; j < n; j++) {
        const t = off + (arc * (j + 1)) / n
        const C = spun(p, r + w, t, u, v),
          D = spun(p, rr, t, u, v)
        if (!gap || j % gap) this.quad(A, B, C, D, col, a, 2)
        A = D
        B = C
      }
    }
    flush() {
      this.max = Math.max(this.max, this.i)
      this.obj.visible = this.i > 0
      this.geometry.setDrawRange(0, this.i)
      this.data.clearUpdateRanges()
      if (this.i) {
        this.data.addUpdateRange(0, this.i * 10)
        this.data.needsUpdate = true
      }
      this.i = 0
    }
  }
  const ink = new Stream(56000, T.AdditiveBlending, 9),
    vapor = new Stream(19500, T.NormalBlending, 7)
  function viewBasis() {
    eyeR.setFromMatrixColumn(camera.matrixWorld, 0)
    eyeU.setFromMatrixColumn(camera.matrixWorld, 1)
    eyeN.setFromMatrixColumn(camera.matrixWorld, 2)
    reducedFX = soft || view.quality < 0.8
  }
  function framePlane(dir) {
    const x = vec()
      .crossVectors(dir, Math.abs(dir.y) > 0.96 ? Vside : Vup)
      .normalize()
    return [x, vec().crossVectors(dir, x).normalize()]
  }
  function flare(p, col, r = 1, a = 1, angle = 0) {
    if (a <= 0 || r <= 0) return
    ink.orb(p, r * 1.61, col, 0.81 * a)
    ink.orb(p, r * 0.39, 0xfff9ec, 0.92 * a)
    ink.orb(p, r * 1.627, col, 0.91 * a, 0.113 * r, 1, angle)
    ink.orb(p, r * 0.728, 0xfff6ef, 0.769 * a, 0.051 * r, 1, angle)
    if (!reducedFX) ink.orb(p, r * 0.68, col, a * 0.59, 0.12 * r, 1, angle + 1.4)
  }
  function ray(a, b, r, c, alpha = 1, end = r, core = 0xfffffa, f = alpha) {
    ink.stroke(a, b, r * 4.33, c, alpha * 0.245, end * 4.33, f * 0.245)
    ink.stroke(a, b, r * 1.89, c, alpha * 0.872, end * 1.89, f * 0.872)
    ink.stroke(a, b, r * 0.635, core, alpha, end * 0.635, f)
  }
  function sparksAt(p, age, n, speed, col, scale = 1, len = 0.65, grav = 11, seed = 12) {
    if (age < 0 || age > len) return
    const factor = age / len
    const end = reducedFX ? Math.ceil(n * 0.45) : n
    for (let i = 0; i < end; i++) {
      const k = i + seed * 43.82,
        u = k * 2.399963,
        v = speed * (0.27 + 0.88 * fseed(k + 22))
      const dir = vec(Math.cos(u) * v, (fseed(k) * 1.73 - 0.35) * speed, Math.sin(u) * v)
      const f = factor / (0.4 + 0.6 * fseed(k + 7))
      if (f > 1) continue
      function at(t) {
        const a = plus(p, dir, t * (1 - 0.34 * t))
        a.y -= grav * t * t
        return a
      }
      const a = at(age),
        b = at(Math.max(0, age - 0.032 - 0.037 * fseed(k + 11)))
      const r = (0.036 + 0.058 * fseed(k + 1)) * scale * (1 - 0.58 * f)
      ink.stroke(b, a, r * 0.22, col, 0.23, r, (1 - f) * 1.57, 2, i % 3 ? col : 0xfff8d5)
      if (i % 3 === 0) ink.orb(a, r * 3.1, col, 1 - f)
    }
  }
  function splinter(a, b, r, c, d, e, alpha = 1) {
    const u = b.clone().sub(a).normalize(),
      [x, y] = framePlane(u),
      o = along(a, b, 0.252)
    const pts = [plus(o, x, -r), plus(o, y, r * 0.76), plus(o, x, r), plus(o, y, -r * 0.76)]
    for (let j = 0; j < 4; j++) {
      vapor.tri(pts[j], pts[(j + 1) % 4], b, [d, c, e, c][j], alpha)
      vapor.tri(pts[j], pts[(j + 1) % 4], a, [e, e, c, e][j], alpha)
    }
  }
  function arcTrail(fn, t0, t1, w, c, h, n = 16, opacity = 1) {
    if (t0 >= t1 - 0.0001 || opacity <= 0) return
    let v = fn(t0)
    for (let i = 1; i <= n; i++) {
      const j = i / n,
        q = fn(mix(t0, t1, j)),
        width = w * (0.04 + 0.96 * j)
      ray(v, q, width, c, opacity * j, width + w * 0.04, h, opacity * j)
      if (!reducedFX && i % 4 === 0) ink.orb(q, width * 3.19, c, 0.62 * opacity)
      v = q
    }
  }

  const airBlue = 0x40eaff,
    plasma = 0xc893ff
  function boltArc(p, q, width, color, a, seed = 0, split = 1, chaos = 1) {
    if (a <= 0) return
    const dir = q.clone().sub(p).normalize(),
      [vx, vy] = framePlane(dir),
      size = p.distanceTo(q)
    const n = Math.ceil(Math.min(reducedFX ? 13 : 24, 4 + size * 1.24)),
      curve = Math.min(0.169 * size, 1.24) * chaos
    let prev = p
    for (let i = 1; i <= n; i++) {
      const j = seed + 31.71 * i,
        k = i / n,
        amp = Math.sin(k * PI) * curve
      let now = along(p, q, k)
      now.addScaledVector(vx, (fseed(j) - 0.5) * amp).addScaledVector(vy, (fseed(j + 2) - 0.5) * amp)
      ray(prev, now, width, color, a)
      if (split && i > 1 && i < n && i % 5 === 2 && !reducedFX) {
        const end = plus(plus(now, vx, (0.8 + fseed(j + 11)) * Math.sign(0.5 - fseed(j))), dir, size * 0.177)
        boltArc(now, end, width * 0.393, color, a * 0.85, j, 0, 1.41)
      }
      if (i % 4 === 0) ink.orb(now, 0.67 * chaos, color, a * 0.51)
      prev = now
    }
  }
  function corona(p, r, col, a, phase, u, v, count = 12) {
    ink.ring(p, r, 0.073 * r, col, a, u, v, 48)
    ink.ring(p, r * 0.94, 0.016 * r, 0xfffbe8, a, u, v, 48)
    ink.ring(p, r * 1.073, 0.032 * r, col, a, u, v, 48, TAU, phase, 3)
    for (let i = 0; i < count; i++) {
      const alpha = phase + (i * TAU) / count
      const x = spun(p, r * 1.14, alpha, u, v),
        y = spun(p, r * (i % 3 === 0 ? 1.35 : 1.21), alpha, u, v)
      ink.stroke(x, y, r * 0.054, col, a, r * 0.03, a, 0)
      if (i % 3 === 0) ink.orb(x, r * 0.24, col, a)
    }
  }
  function muzzleEffects(p, q, g, k, age, dir, right, up) {
    const a = age - g.wind,
      r = sat(age / g.wind),
      c = g.beam,
      h = g.light
    const charge = r * (1 - smooth(a / 0.231))
    if (charge > 0) {
      const n = reducedFX ? 10 : 24
      for (let j = 0; j < n; j++) {
        const step = (r + j * 0.328) % 1,
          ang = j * 2.4 + r * 1.4
        const t = spun(plus(p, dir, (1 - step) * 0.715), 0.11 + (1 - step) * 1.795, ang, right, up)
        ink.stroke(t, along(t, p, 0.25), 0.019, c, step * 0.8, 0.047, charge * 1.29)
        ink.orb(t, 0.107, c, step)
      }
      ink.orb(p, 0.482 + charge * 1.48, c, 1.12 * charge)
      ink.ring(plus(p, dir, 0.34), 1.12 - 0.436 * r, 0.074, c, 0.688 * charge, right, up, 40)
      if (k === 2) {
        for (const s of sides) {
          const end = spun(plus(p, dir, -1.622), 0.612, s * 1.7, right, up)
          boltArc(end, p, 0.063, c, charge, Math.floor(age * 17) + s, 0)
        }
      }
      flare(p, c, 0.4 + charge * 0.58, charge, age)
    }
    if (a < 0 || a > 0.56) return
    const heat = fadeOut(a, 0.023, 0.46),
      x = Math.sqrt(sat(a / 0.46))
    const t1 = plus(p, dir, x * 1.5)
    ink.ring(t1, 0.224 + 1.04 * x, 0.201 - 0.164 * x, c, heat, right, up, 32)
    ink.ring(t1, 0.194 + 0.913 * x, 0.041, h, heat * 0.83, right, up, 32)
    flare(p, c, (k === 1 || k === 4 ? 2.38 : 1.333) * heat, soft ? 0.37 : 0.87)
    sparksAt(p, a, 22, 3.95, c, 0.91, 0.48, 7, 16 + k)
    if (!soft && k !== 3 && k !== 6 && k !== 7) {
      for (let j = 0; j < (k === 5 ? 4 : 2); j++) {
        const side = j % 2 ? 1 : -1,
          z = a - j * 0.048
        if (z <= 0) continue
        const rear = plus(p, dir, -1.84)
        const c = add(rear, z * side * 3.838, z * (4.522 - 13.42 * z), z * 2)
        const b = add(c, 0.275 * Math.sin(z * 19), 0.131, 0.212 * Math.cos(12 * z))
        vapor.stroke(b, c, 0.091, 0xe29a33, 0.94, 0.095, 0.96, 0)
        ink.stroke(plus(b, Vup, 0.034), plus(c, Vup, 0.034), 0.041, 0xffeeb8, 0.87, 0.036, 0.88)
      }
    }
  }
  function starLance(p, q, t, g, dir, right, up) {
    if (t < 0 || t > 1.36) return
    const f = t / g.travel,
      u = sat(f),
      amp = fadeOut(t, g.travel + 0.103, 1.034)
    const c = g.beam,
      h = g.light
    const end = along(p, q, Math.min(1.22, f))
    if (amp > 0) {
      ray(p, end, 0.306 * amp + 0.082, c, amp * 1.18, 0.288 * amp + 0.046)
      ink.stroke(p, end, 1.267 * amp, 0x3d6eff, 0.314 * amp)
      for (let j = 0; j < 2; j++) {
        let spiral = (x) =>
          spun(
            along(p, q, x),
            (0.294 + 0.222 * x) * (0.89 + 0.16 * amp),
            x * 16.85 + j * PI - 8.784 * t,
            right,
            up,
          )
        let prev = spiral(0)
        for (let i = 1; i <= 34; i++) {
          let x = (i / 34) * Math.min(1.125, f),
            s = spiral(x)
          ink.stroke(prev, s, 0.067, j ? h : 0x39c9ff, amp, 0.083, amp)
          prev = s
        }
      }
    }
    for (let j = 1; j <= 4; j++) {
      const at = 0.204 * j,
        d = t - at * g.travel
      if (d < -0.1) continue
      const r = 0.385 + smooth((d + 0.114) / 0.295) * 0.849 + Math.max(0, d) * 0.31
      const a = life(d + 0.087, 0.668, 0.061, 0.51)
      if (a > 0) {
        const loc = along(p, q, at + 0.113 * d)
        ink.ring(loc, r, 0.121, c, a, right, up, 40)
        ink.ring(loc, r * 0.936, 0.051, h, a, right, up, 40)
        ink.ring(loc, r * 1.16, 0.044, 0x268dff, a, right, up, 36, TAU, t * 5, 4)
        for (const sign of sides) ink.orb(spun(loc, r, t * 3.8 + sign * 1.571, right, up), 0.46, c, a)
      }
    }
    if (f < 1.14) flare(end, c, 1.536, 1)
    if (f >= 1 && t < 0.828) ray(q, plus(q, dir, 6 * sat((t - g.travel) / 0.134)), 0.16, c, amp, 0.021, h, 0)
  }
  function quakeShell(p, q, t, g, dir, R, U) {
    if (t < 0) return
    const n = t / g.travel,
      c = g.beam,
      h = g.light
    const path = (f) => curve(p, q, f, 4.14)
    if (n < 1.217) {
      const f = sat(n),
        center = path(f)
      arcTrail(path, Math.max(0, f - 0.441), f, 0.418, 0xff8422, h, 12, fadeOut(n, 0.9, 1.217))
      const course = path(f + 0.005)
          .sub(center)
          .normalize(),
        [a, b] = framePlane(course)
      if (n < 1) {
        splinter(
          plus(center, course, -0.844),
          plus(center, course, 0.689),
          0.596,
          0xd87920,
          0xffebb0,
          0xb33b19,
        )
        for (let k = 0; k < 3; k++)
          ink.ring(plus(center, course, -0.32 * k), 0.583 - 0.045 * k, 0.101, c, 1, a, b, 6)
        ink.orb(center, 1.64, c, 0.72)
        flare(plus(center, course, 0.479), h, 0.86, 0.84)
        for (let j = 0; j < 3; j++) {
          let s = n - 0.093 * (j + 1)
          if (s > 0) ink.ring(path(s), 0.695 + 0.121 * j, 0.096, c, 0.73 - 0.18 * j, a, b, 6)
        }
      }
    }
    const d = t - g.travel
    if (d >= 0 && d < 1.26) {
      for (let i = 0; i < 3; i++) {
        const f = (d - 0.131 * i) / 0.876
        if (f < 0 || f > 1) continue
        const r = 0.28 + Math.sqrt(f) * 6.42,
          loc = plus(q, Vup, -1.197 + 0.36 * i)
        ink.ring(loc, r, 0.412 - i * 0.092, c, 1 - f, Vside, Vfront, 6, TAU, 0.54)
        ink.ring(loc, r * 0.958, 0.093, h, 1 - f, Vside, Vfront, 6, TAU, 0.54)
        ink.ring(loc, r * 0.802, 0.054, 0xff701d, 1 - f, Vside, Vfront, 42)
      }
    }
  }
  function lightningArc(p, q, t, g, dir, R, U) {
    if (t < 0 || t > 1.425) return
    const a = t / g.travel,
      c = g.beam,
      h = g.light
    const beam = fadeOut(t, 0.42, 0.93),
      place = along(p, q, sat(a))
    const j = Math.floor(t * 13)
    if (beam > 0) {
      boltArc(p, place, 0.194, c, beam * 1.077, j * 0.731, 1, 1.42)
      for (const s of sides) {
        const point = spun(along(p, q, 0.491 * sat(a)), 0.974, t * 14 + s * PI * 0.5, R, U)
        boltArc(p, point, 0.078, 0x754dff, beam, j + s * 0.314, 0)
        boltArc(point, place, 0.083, 0x844dff, beam, j + s * 0.715, 1)
      }
      const fp = along(p, q, 0.742 * sat(a))
      ink.orb(fp, 1.951, c, beam * 0.61)
      flare(place, h, 1.354, beam)
    }
    const age = t - g.travel,
      follow = [q, ...otherCars]
    for (let i = 1; i < follow.length && i <= 2; i++) {
      const f = (age - (i - 1) * 0.17) / 0.17
      if (f <= 0) continue
      const a = fadeOut(f, 1.3, 3.98),
        A = follow[i - 1],
        B = follow[i]
      if (a <= 0) continue
      const e = along(A, B, sat(f))
      e.y += Math.sin(sat(f) * PI) * 1.595
      const mid = plus(along(A, e, 0.5), Vup, 1.84 * sat(f))
      boltArc(A, mid, 0.113, c, a, j * 2.378 + i, 1, 1.18)
      boltArc(mid, e, 0.126, c, a, j * 3.45 + i, 1, 1.32)
      flare(e, h, 1.3, a)
      if (f > 1) ink.ring(B, 1.246 + 0.434 * f, 0.106, c, a, Vside, Vfront, 18)
    }
    if (age > 0 && age < 0.82) {
      for (let i = 0; i < 6; i++) {
        let o = spun(plus(q, Vup, 1.46 + fseed(i) * 1.66), 2.36, i * 1.047)
        boltArc(q, o, 0.071, c, 1 - age / 0.82, i + j * 1.73, 0, 1.68)
      }
    }
  }

  function freezeCrown(p, t, col, alpha = 1, n = 16) {
    if (t < 0 || t > 1.91) return
    const fade = fadeOut(t, 1.22, 1.886)
    for (let j = 0; j < n; j++) {
      let f = smooth((t - fseed(j + 7) * 0.191) / 0.275)
      if (f === 0) continue
      const a = j * 2.399876,
        r = (0.472 + fseed(95 + j) * 1.143) * f,
        h = 0.9 + 2.746 * fseed(19 + j)
      const start = spun(add(p, 0, -1.307, 0), r, a)
      const end = spun(plus(start, Vup, h * f), f * (0.265 + 0.56 * fseed(j + 1)), a)
      const opacity = alpha * fade * (0.727 + 0.272 * fseed(j * 13))
      splinter(start, end, (0.257 + 0.361 * fseed(j + 0.5)) * f, 0x55cdf7, 0xdeffff, 0x2750a4, opacity)
      ink.stroke(along(start, end, 0.218), end, 0.132, col, opacity, 0.021, opacity)
      if (j % 2 === 0 && !reducedFX) ink.orb(end, 0.543, col, 0.69 * opacity)
    }
    ink.orb(p, 3.642, col, 0.36 * fade * alpha)
    for (let j = 0; j < (reducedFX ? 9 : 29); j++) {
      const u = fseed(j + 77),
        k = spun(plus(p, Vup, -0.621 + t * (1.56 + fseed(j) * 1.6)), 1 + u * 2.56, j * 2.4 + t * (0.68 + u))
      const s = alpha * fade * sat(t * 5)
      ink.orb(k, 0.119 + u * 0.113, col, s)
      if (!(j % 4)) flare(k, col, 0.357, s, t)
    }
  }
  function frozenBlades(p, q, t, g, dir, R, U) {
    if (t < 0) return
    const c = g.beam,
      h = g.light
    for (let j = -1; j <= 1; j++) {
      const f = (t - (j + 1) * 0.105) / g.travel
      if (f <= 0 || f > 1.28) continue
      const path = (u) =>
        plus(curve(p, q, u, 1.471 + 0.68 * j), R, j * (3.17 * Math.sin(PI * u) + 0.41 * (1 - u)))
      const a = sat(f),
        pos = path(a),
        axis = pos
          .clone()
          .sub(path(a - 0.01))
          .normalize()
      const op = fadeOut(f, 0.864, 1.27)
      arcTrail(path, sat(a - 0.414), a, 0.321, c, h, 14, op)
      if (f < 1) {
        const tip = plus(pos, axis, 0.927)
        splinter(plus(pos, axis, -1.456), tip, 0.381, 0x79dbff, 0xe1ffff, 0x2188ee, 0.97)
        ink.orb(pos, 1.169, c, 0.87)
        ink.stroke(pos, tip, 0.139, h, 0.85, 0.039, 0.72)
        if (j === 0) flare(tip, h, 0.883, 0.91)
      }
    }
    const a = t - g.travel
    if (a > 0 && a < 1.12) {
      const f = Math.sqrt(sat(a / 0.686)),
        loc = plus(q, Vup, -0.66)
      const op = life(a, 1.12, 0.066, 0.562)
      ink.ring(loc, 4.515 * f, 0.164, c, op, Vside, Vfront, 6)
      ink.ring(loc, 4.245 * f, 0.092, h, op, Vside, Vfront, 6)
      for (let j = 0; j < 6; j++) {
        const r = (j * PI) / 3
        ray(plus(spun(loc, 0.65, r), Vup, 0.108), spun(loc, 4.354 * f, r), 0.051, c, op)
        for (const s of sides)
          ink.stroke(spun(loc, 2.367 * f, r), spun(loc, 3.38 * f, r + s * 0.206), 0.088, c, op)
      }
    }
    freezeCrown(q, a, c)
  }
  function scoria(p, t, scale = 1, alpha = 1, n = 15) {
    if (alpha <= 0) return
    for (let j = 0; j < (reducedFX ? Math.floor(n * 0.57) : n); j++) {
      const f = (t * (0.76 + fseed(j + 69) * 0.44) + fseed(j)) % 1
      const r = (0.12 + fseed(j + 11) * 0.91) * scale
      const a = spun(
        plus(p, Vup, (f * (1.725 + fseed(j * 11) * 1.52) - 0.52) * scale),
        r * (0.71 + f * 0.53),
        j * 2.4 + t * 0.35,
      )
      const fade = (1 - f) * alpha
      ink.orb(a, (0.62 + 0.41 * fseed(j + 41)) * scale, 0xff2b08, fade * 1.09, scale * 1.263)
      ink.orb(a, (0.369 + 0.077 * fseed(j)) * scale, 0xffc32b, fade, scale * 0.815)
      if (j % 3 === 0)
        ink.stroke(a, add(a, -0.286, f * scale * 0.917, 0), 0.246 * scale, 0xff5814, fade, 0.015, 0)
      if (!reducedFX && j % 3 === 0)
        vapor.orb(
          add(a, -0.27 * f, scale * (0.85 + f), 0),
          scale * (0.661 + 0.539 * f),
          0x282332,
          fade * 0.571,
          scale * (0.667 + f),
          3,
        )
    }
  }
  function kilnShell(p, q, t, g, dir, R, U) {
    if (t < 0) return
    const c = g.beam,
      h = g.light,
      f = t / g.travel
    if (f < 1.274) {
      const path = (u) => curve(p, q, u, 3.567, 1.263),
        u = sat(f)
      const pos = path(u),
        op = fadeOut(f, 0.91, 1.241)
      for (let j = 0; j < (reducedFX ? 8 : 18); j++) {
        const a = u - j * 0.024
        if (a < 0) continue
        const v = spun(path(a), 0.166 + 0.27 * fseed(j), j * 2.42 + t)
        vapor.orb(v, 0.925 - j * 0.022, 0x3f2424, 0.68 * op, 0.948, 3, t + j)
        ink.orb(v, 1.355 - j * 0.018, 0xff3910, 0.745 * (1 - j / 19) * op)
      }
      arcTrail(path, Math.max(0, u - 0.531), u, 0.627, 0xfe4e0c, h, 12, op)
      for (const s of sides) {
        const wrap = (v) => spun(path(v), 0.829, 17 * v - 11 * t + s * PI * 0.5, R, U)
        arcTrail(wrap, sat(u - 0.376), u, 0.134, 0xff540c, h, 17, op)
      }
      ink.orb(pos, 2.941, 0xff5417, 0.949 * op)
      vapor.orb(pos, 0.813, 0xffbf21, 0.972 * op, 0.813, 3)
      ink.orb(pos, 1.116, 0xffed91, 1.26 * op)
      ink.ring(pos, 0.893, 0.076, 0xffb124, op, eyeR, eyeU, 24)
      ink.ring(pos, 1.152, 0.087, 0xff6b2d, op, R, U, 20, TAU, t * 4, 4)
      sparksAt(pos, t * 0.65, 19, 3.516, c, 0.977, 0.62, 6)
    }
    const a = t - g.travel
    if (a < 0 || a > 2.217) return
    const op = fadeOut(a, 1.647, 2.142)
    scoria(q, a, 1.631, op, 29)
    for (const s of sides) {
      const f = smooth(a / 0.436),
        pos = plus(q, Vside, s * 3.376 * f)
      scoria(plus(pos, Vup, -0.26), a, 1.083, op * f)
      if (a < 0.647) ray(plus(q, Vup, -0.433), plus(pos, Vup, -0.372), 0.263, c, op)
    }
    if (a < 0.96) {
      const f = sat(a / 0.96),
        pos = add(q, 0, -0.825 + f * 2.41, 0)
      ink.ring(pos, 5.1 * Math.sqrt(f), 0.391, c, 1 - f)
      for (let j = 0; j < 9; j++) {
        const b = spun(q, 3.561 * Math.sqrt(f), j * 0.697)
        const e = plus(b, Vup, Math.sin(f * PI) * 3.652 * fseed(j + 1))
        ray(b, e, 0.195, c, 1 - f, 0.007, h, 0)
      }
    }
  }
  function flyNest(p, q, t, g, dir, R, U) {
    if (t < 0) return
    const c = g.beam,
      h = g.light
    for (let i = 0; i < 7; i++) {
      const u = (t - i * 0.076) / g.travel
      if (u < 0 || u > 1.392) continue
      const d = [0, 1, -1, -2, 2, 3, -3][i]
      const a = sat(u),
        v = fadeOut(u, 0.99, 1.38)
      const target = redirect || q
      const path = (f) => {
        const side = (1 - f) * (0.188 * d) + Math.sin(f * PI) * (1.255 * d) * (0.833 + 0.32 * (1 - f))
        const high = 1.142 + fseed(i + 6) * 3.28
        return plus(curve(p, target, f, high), R, side)
      }
      const pt = path(a)
      arcTrail(path, sat(u - 0.657), a, 0.152, i % 2 === 0 ? 0xffac18 : 0xff6427, h, 18, v)
      if (u <= 1) {
        const axis = path(a + 0.011)
          .sub(pt)
          .normalize()
        const [x, y] = framePlane(axis)
        const back = plus(pt, axis, -0.416)
        vapor.stroke(plus(pt, axis, 0.273), back, 0.157, 0xffeb9b, 1, 0.188, 1, 0)
        for (const s of sides) {
          let fin = plus(plus(back, x, 0.38 * s), axis, -0.233)
          vapor.tri(pt, fin, back, 0xe99512, 0.96)
          ink.stroke(plus(pt, x, 0.047 * s), fin, 0.083, h, 0.879, 0.063, 0.742)
        }
        ink.orb(pt, 0.57, c, 0.823)
        ink.orb(back, 0.87, 0xff6126, 0.97)
        ink.orb(back, 0.384, h, 1)
      } else {
        let pos = spun(q, 1.148, d * 1.739, eyeR, eyeU)
        flare(pos, c, 1.54, v, d)
        ink.ring(pos, (u - 1) * 3.932, 0.131, c, v, eyeR, eyeU, 6)
        sparksAt(pos, u - 1, 7, 4.34, c, 0.912, 0.381, 3, 19 + i)
      }
    }
  }
  function lifePulse(p, q, t, g, dir, R, U) {
    if (t < 0) return
    const c = g.beam,
      h = g.light
    for (let d = 0; d < 2; d++) {
      const f = d ? (t - g.travel) / 0.641 : t / g.travel
      if (f < 0 || f > 1.35) continue
      for (const s of sides) {
        const A = d ? q : p,
          B = d ? heroCenter : q
        const path = (u) =>
          plus(curve(A, B, u, d ? 1.43 : 1.84), R, Math.sin(PI * u) * (d ? 3.063 : 1.677) * s)
        const a = sat(f),
          pos = path(a),
          alpha = fadeOut(f, 0.9, 1.316)
        arcTrail(path, sat(f - 0.696), a, 0.255, c, h, 19, alpha)
        for (let i = 0; i < 3; i++) {
          const r = 1.086 - i * 0.156
          ink.ring(pos, r, 0.094, c, alpha, R, U, 32, TAU * 0.815, s * t * 6 + i * 0.2)
          ink.ring(pos, r * 0.945, 0.053, h, alpha, R, U, 32, TAU * 0.754, s * t * 6 + i * 0.2)
        }
        ink.orb(pos, 1.287, c, 0.856 * alpha)
        if (d && f > 0.371) {
          const center = plus(pos, Vup, 1.121)
          for (const z of [eyeU, eyeR])
            ink.stroke(plus(center, z, -0.241), plus(center, z, 0.241), 0.089, h, alpha, 0.089, alpha, 0)
        }
      }
    }
    const d = t - g.travel - 0.489
    if (d > 0 && d < 1.489) {
      const op = life(d, 1.489, 0.14, 0.722)
      for (let i = 0; i < 3; i++) {
        const p = add(allies[i] || heroCenter, 0, -1.742 + 3.21 * ((d * 0.8 + i * 0.2) % 1), 0)
        ink.ring(p, 2.341, 0.142, c, op, Vside, Vfront, 36, TAU, t * 2, 6)
        ink.orb(p, 3.35, c, 0.26 * op)
        for (let j = 0; j < 3; j++) {
          const center = spun(p, 2.412, t + j * 2.095)
          for (const axis of [eyeR, eyeU])
            ink.stroke(plus(center, axis, -0.26), plus(center, axis, 0.26), 0.087, h, op, 0.087, op, 0)
          ink.orb(center, 0.721, c, op)
        }
      }
    }
  }
  function orbitalBeam(p, q, t, g, dir, R, U) {
    if (t < 0 || t > 2.459) return
    const h = g.light,
      c = g.beam,
      f = t / g.travel
    if (t < 0.584) {
      const path = (a) => curve(p, q, a, 2.81)
      const u = sat(t / 0.409),
        pt = path(u),
        op = fadeOut(t, 0.362, 0.579)
      arcTrail(path, sat(u - 0.61), u, 0.143, c, h, 14, op)
      flare(pt, h, 0.953, op)
    }
    const age = t - g.travel
    const gate = life(t - 0.16, 1.87, 0.384, 0.605)
    const size = 3.435 * (0.63 + 0.37 * smooth((t - 0.15) / 0.493))
    if (gate > 0) {
      const loc = add(q, 0, 0.294, 0)
      corona(loc, size, h, gate * 0.85, t * 0.749, Vside, Vfront, 16)
      ink.ring(loc, size * 0.684, 0.103, c, gate, Vside, Vfront, 32, TAU, -t * 2, 8)
      ink.ring(loc, size * 0.37, 0.092, c, gate, Vside, Vfront, 24)
      for (let i = 0; i < 4; i++) {
        const a = i * PI * 0.5 + t * 0.751
        const x = spun(loc, size * 0.823, a),
          y = spun(loc, size * 0.441, a)
        ray(x, y, 0.061, c, gate, 0.04)
        ink.orb(x, 0.236, h, gate)
      }
      ink.orb(loc, size * 0.761, c, gate * 0.411)
      const upper = plus(loc, Vup, 4.121)
      corona(upper, size * 0.632, h, gate * 0.767, -t, Vside, Vfront, 12)
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + t * 0.786
        ink.stroke(spun(upper, size * 0.576, a), spun(loc, size * 0.903, a), 0.043, 0x66bfff, gate)
      }
    }
    const top = add(q, 0, 23.4, -0.297)
    const u = smooth((age + 0.146) / 0.146)
    if (age > -0.146 && age < 0.948) {
      const end = along(top, plus(q, Vup, -1.324), u),
        scale = fadeOut(age, 0.246, 0.814)
      ray(top, end, 0.596 * scale, c, scale, 0.981 * scale, 0xfffeed)
      ink.stroke(top, end, 2.876, c, 0.265 * scale, 3.765, 0.267 * scale)
      for (let i = 0; i < 7; i++) {
        const a = (i * TAU) / 7 + age * 1.763,
          s = spun(top, 2.229, a),
          b = spun(end, 1.043, a)
        ray(s, b, 0.066, h, scale * 0.903, 0.036)
      }
      if (age > 0) flare(plus(q, Vup, 1.04), h, 2.87, scale)
    } else if (age < 0) ink.stroke(top, q, 0.071, c, gate * 0.686)
  }
  const visualShots = [
    starLance,
    quakeShell,
    lightningArc,
    frozenBlades,
    kilnShell,
    flyNest,
    lifePulse,
    orbitalBeam,
  ]
  function breakApart(p, t, scale, col, seed) {
    if (t < 0 || t > 1.384) return
    for (let j = 0; j < (reducedFX ? 7 : 20); j++) {
      const a = j * 2.4,
        d = 1.4 + 5.317 * fseed(seed + j),
        h = 0.5 + 9.467 * fseed(j + 31)
      const A = add(p, Math.cos(a) * d * t, (h - 10.461 * t) * t, Math.sin(a) * d * t)
      const r = (0.044 + fseed(j + 11) * 0.211) * scale
      if (A.y < 0.14) continue
      const B = add(A, r * Math.cos(t * 24 + j), r * Math.sin(t * 32), r * Math.sin(t * 19 + j))
      splinter(A, B, r * 0.649, 0x333948, 0x9c6854, 0xffbd47, fadeOut(t, 0.506, 1.262))
      if (j % 2 === 0) ink.orb(A, r * 1.46, col, fadeOut(t, 0.228, 0.664))
    }
  }
  function impactBurst(ev, t) {
    const { pos: p, col: c, value: r, span: len, tag, seed } = ev
    const wreck = tag === 'wreck',
      hot = ev.kind === 4 || wreck || ev.kind === 1
    if (tag === 'spark') {
      flare(p, c, 0.863 * r, fadeOut(t, 0, len))
      sparksAt(p, t, 9, 3.73, c, r, len, 10, seed)
      return
    }
    const f = t / len,
      w = sat(t / 0.588),
      op = fadeOut(t, 0.111, 0.562)
    const pos = add(p, 0, 0.191, 0)
    if (w < 1) {
      const R = (0.146 + Math.sqrt(w) * 2.687) * r
      ink.ring(pos, R, 0.171 * (1.05 - w), c, 1 - w, eyeR, eyeU)
      ink.ring(pos, R * 0.853, 0.078, c, 0.656 * (1 - w), eyeR, eyeU)
      ink.ring(add(p, 0, -0.645, 0), R * 1.389, 0.307 * (1 - w), c, 0.917 * (1 - w))
      flare(pos, c, 2.114 * r, op, 0)
      if (!reducedFX) {
        for (let j = 0; j < 10; j++) {
          const a = j * 2.4,
            off = spun(pos, 0.14 * R, a, eyeR, eyeU),
            end = spun(pos, (0.68 + 0.94 * fseed(j + seed)) * R, a, eyeR, eyeU)
          ink.stroke(off, end, 0.224 * r, c, 0.668 * op, 0.013, 0)
        }
      }
    }
    if (hot || wreck) {
      scoria(pos, t, r, fadeOut(f, 0.15, 1), wreck ? 23 : 14)
      for (let j = 0; j < (reducedFX ? 4 : 12); j++) {
        const u = fseed(j + seed),
          a = j * 2.39
        const o = spun(plus(pos, Vup, (1 + u * 2.7) * t), (0.451 + u * 1.48) * Math.sqrt(f) * r, a)
        const size = (0.41 + f) * r * (0.96 + 0.47 * u)
        vapor.orb(o, size, 0x282232, (1 - f) * 0.78, size * 1.224, 3, a + t)
        ink.orb(o, size * 1.412, 0xff5114, fadeOut(f, 0.114, 0.625) * 0.81)
      }
    }
    sparksAt(p, t, reducedFX ? 23 : 51, 8.129 * r, c, r * 1.12, len * 0.825, 10.72, seed)
    breakApart(pos, t, r, c, seed)
  }
  function shieldField(center, r, t, c, base) {
    const u = life(t, 4.66, 0.22, 0.68),
      p = center
    if (!u) return
    const radius = r * (0.71 + 0.29 * smooth(t / 0.245))
    const dome = (rot) => {
      const b = spun(p, radius * Math.sin(rot), 0, eyeR, eyeU)
      return plus(b, eyeN, radius * Math.cos(rot))
    }
    const axis = (v) => v.clone().normalize().multiplyScalar(radius).add(p)
    const scale = sat(base / 265)
    const power = u * (0.583 + 0.417 * scale),
      l = 19
    ink.ring(p, radius, 0.117, c, power, eyeR, eyeU, 54)
    ink.ring(p, radius * 0.977, 0.044, 0xffecb0, power * 0.694, eyeR, eyeU, 54)
    const rd = radius * 0.133
    for (let j = -4; j <= 4; j++) {
      for (let i = -5; i <= 5; i++) {
        const dx = i * rd * 1.5,
          dy = (j + (i % 2) * 0.5) * 1.73205 * rd
        const d = dx * dx + dy * dy
        if (d > radius * radius * 0.858) continue
        const weight =
          power *
          (0.118 +
            0.3 * (d / (radius * radius)) +
            0.294 * Math.max(0, Math.sin(j * 0.703 + i * 0.46 - t * 3.7)) ** 6)
        const point = (x, y) => {
          const w = Math.sqrt(Math.max(0.04, radius * radius - x * x - y * y))
          return plus(plus(plus(p, eyeN, w), eyeR, x), eyeU, y)
        }
        const mid = point(dx, dy)
        let prev = point(dx + rd * 0.936, dy)
        for (let k = 1; k <= 6; k++) {
          const now = point(
            dx + Math.cos((k * PI) / 3) * rd * 0.936,
            dy + Math.sin((k * PI) / 3) * rd * 0.936,
          )
          ink.tri(mid, prev, now, c, weight * 0.103)
          ink.stroke(prev, now, 0.022, c, weight, 0.022, weight, 0)
          prev = now
        }
      }
    }
    for (let i = 0; i < 2; i++)
      ink.ring(
        p,
        radius + 0.097 + i * 0.135,
        0.073,
        c,
        power * 0.83,
        eyeR,
        eyeU,
        45,
        PI * 0.664,
        t * 1.534 + i * PI,
      )
  }

  let allies = []
  function present(unit, train, rivals, goal) {
    const shot = unit.shot
    if (!shot || shot.age > 2.853) return
    const { k, id, age } = shot,
      g = types[k],
      time = age - g.wind
    const p = train.cars[0].tip,
      q = goal(id)
    heroCenter = train.cars[0].spot
    allies = train.cars.map((c) => c.spot)
    otherCars = rivals
      ? rivals.hp.flatMap((hp, i) => (hp && i !== id ? [goal(i)] : []))
      : [add(q, -4, 3, -2), add(q, 4, 3, -2)]
    redirect = rivals && !rivals.hp[id] ? goal(unit.focus) : null
    const dir = q.clone().sub(p).normalize(),
      [R, U] = framePlane(dir)
    if (!soft) view.ordnance.field?.cannon(shot, g, p, q, R, U, heroCenter, allies)
    muzzleEffects(p, q, g, k, age, dir, R, U)
    if (time >= 0) visualShots[k](p, q, time, g, dir, R, U)
  }
  function furnaceFury(machine, world, t, core, hull) {
    const f = machine.forge
    const glow = 1 + Math.sin(t * 5) * 0.06
    ink.orb(core, (f.open ? 3.166 : 1.871) * glow, 0xff6924, 0.63)
    if (f.open) {
      ink.ring(
        core,
        2.173 + 0.124 * Math.sin(t * 0.74),
        0.055,
        0xffc958,
        0.88,
        eyeR,
        eyeU,
        36,
        TAU,
        t * 1.9,
        4,
      )
      ink.ring(core, 1.714, 0.079, 0xffad23, 0.81, eyeR, eyeU, 40, TAU, -t * 1.58, 5)
      if (!reducedFX) sparksAt(core, t % 0.47, 19, 4.27, 0xffaa2b, 0.9, 0.6, 1, 2)
    }
    if (f.spin) {
      for (let i = 0; i < 7; i++) {
        const rot = i * 0.867
        const p = spun(hull, 1.8, rot, Vfront, Vup)
        ink.stroke(p, add(p, 4.74 + 0.439 * i, 0.3, 1.733), 0.069, 0x72efff, 0.932, 0.171, 0)
      }
    }
    arsenal(f, t, world, core, hull, reducedFX, soft)
  }
  const arsenal = bossArsenal({
    field: view.ordnance.field,
    ink,
    vapor,
    ray,
    arcTrail,
    spun,
    curve,
    along,
    add,
    plus,
    smooth,
    sat,
    flare,
    framePlane,
    sparksAt,
    boltArc,
    splinter,
    eyeR,
    eyeU,
    Vside,
    Vfront,
    Vup,
  })
  function addEvent(tag, pos, col, value, time, kind = 0) {
    if (events.length >= 52) events.shift()
    events.push({
      pos: pos.clone(),
      tag,
      col,
      value,
      time,
      kind,
      seed: time * 24 + events.length,
      span: tag === 'wreck' ? 1.32 : tag === 'spark' ? 0.41 : 0.896,
    })
  }
  function draw(m, trains, target, world, time, honor = 0) {
    soft = view.ordnance.reduced
    viewBasis()
    for (const [s, train] of trains.entries()) {
      const u = m.sides[s],
        cars = train.cars
      present(u, train, m.sides[1 - s], (id) => target(s, id))
      for (const [i, c] of cars.entries()) {
        if (!u.hp[i]) {
          for (let j = 0; j < 5; j++) {
            const ph = (time * 0.822 + j * 0.255 + i * 0.822) % 1
            const p = add(
              c.spot,
              Math.cos(j * 1.823) * 0.61 - (s ? -1 : 1) * ph * 2.31,
              ph * 2.36 - 0.26,
              0.132,
            )
            vapor.orb(p, 0.453 + ph * 1.17, 0x16172c, (1 - ph) * 0.879, 0.741 + ph * 1.038, 3, j + time)
            ink.orb(p, 1.77, 0xff5313, (1 - ph) ** 3)
          }
          continue
        }
        const pos = c.spot
        if (u.ward[i]) {
          const col = s ? 0xff805a : 0x58dfff
          ink.ring(pos, 2.25, 0.068, col, 0.57, eyeR, eyeU, 24, TAU, 0.663 * time, 6)
          ink.orb(pos, 2.97, col, 0.093)
        }
        if (u.chill) ink.ring(pos, 1.69, 0.086, 0x82eaff, 0.823, eyeR, eyeU, 6, TAU, -time * 0.364)
        if (!reducedFX && i === 0 && u.p.head === 1 && u.shot && u.shot.age > 0.36 && u.ward[i]) {
          shieldField(pos, 3.064, u.shot.age - 0.36, 0xffc044, u.ward[i])
        }
        if (!i) {
          const a = c.root.localToWorld(vec(2.866, 1.16, 0.72))
          ink.orb(a, 1.69, s ? 0xff5932 : 0xffda91, 0.812)
          for (const sign of sides) {
            const bright = !s && honor >= 2 ? 0xffbf51 : s ? 0xff654a : 0x61ccff
            const start = c.root.localToWorld(vec(0.097, 0.357, sign * 1.497))
            const to = c.root.localToWorld(vec(-5.343, 0.327, sign * 1.596))
            ink.stroke(start, to, 0.043, bright, 0.865, 0.149, 0)
            if (!s && honor >= 2) boltArc(start, to, 0.032, 0xffd157, 0.766, Math.floor(time * 14), 0, 0.124)
          }
          if (!s && honor >= 4 && u.shot && u.shot.age <= 1.329) {
            const dir = target(s, u.shot.id).clone().sub(c.tip).normalize()
            const [r, w] = framePlane(dir)
            ink.ring(c.tip, 1.28, 0.061, 0xffdd87, 0.741, r, w, 16, TAU, time * 2.31, 4)
          }
        }
      }
    }
    if (m.ring) furnaceFury(m, world, time, target(0, 0), trains[0].cars[0].spot)
    else if (!reducedFX)
      for (let j = 0; j < 94; j++) {
        const a = fseed(j + 123),
          z = 45 * fseed(j + 27) - 28
        const p = vec(
          ((a * 74 - time * 10.76 + 3200) % 74) - 37,
          ((fseed(j + 535) * 34 + 4000 - time * 18.74) % 34) - 4,
          z,
        )
        ink.stroke(p, add(p, 0.29, 0.56, 0.075), 0.017, 0x8fc8ff, 0.286, 0.01, 0.043)
      }
    for (let i = events.length - 1; i >= 0; i--) {
      const ev = events[i],
        age = time - ev.time
      if (age > ev.span) {
        events.splice(i, 1)
        continue
      }
      impactBurst(ev, age)
    }
    ink.flush()
    vapor.flush()
  }
  // Cruise uses its existing pulse simulation and the same gun effects.
  // Empty frames clear the previous draw ranges when leaving the battle tab.
  function single(shot, tip, spot, target, convoy) {
    if (shot) {
      soft = view.ordnance.reduced
      viewBasis()
      const cars = [{ tip, spot }, ...convoy.map((spot) => ({ spot }))]
      present({ shot }, { cars }, null, () => target)
    }
    ink.flush()
    vapor.flush()
  }
  return { draw, addEvent, single, diagnostics: () => [ink.max, ink.drops, vapor.max, vapor.drops] }
}
