import * as T from 'three'

const { sin, cos, PI, min, max, pow } = Math
const gold = 0xff971e,
  red = 0xff3815,
  sun = 0xfff5b1,
  smoke = 0x301c2c
const vec = () => new T.Vector3()
const a = vec(),
  b = vec(),
  c = vec(),
  d = vec(),
  axis = vec()
const p = vec(),
  q = vec(),
  from = vec(),
  to = vec(),
  center = vec()
const xAxis = new T.Vector3(1, 0, 0),
  zAxis = new T.Vector3(0, 0, 1)
const sat = (x) => max(0, min(1, x))

// World-space quads in one premultiplied pass. Negative alpha denotes
// additive sparks. Positive alpha also covers ground contact and smoke.
class LightBatch {
  right = vec()
  up = vec()
  eye = vec()
  constructor(parent, lite) {
    const capacity = lite ? 640 : 1280
    const geo = new T.BufferGeometry()
    const idx = []
    for (let i = 0; i < capacity * 4; i += 4) idx.push(i, i + 1, i + 2, i + 2, i + 3, i)
    geo.setIndex(idx)
    const buf = new T.InterleavedBuffer(new Float32Array(capacity * 4 * 9), 9)
    buf.setUsage(T.DynamicDrawUsage)
    geo.setAttribute('position', new T.InterleavedBufferAttribute(buf, 3, 0))
    geo.setAttribute('tint', new T.InterleavedBufferAttribute(buf, 4, 3))
    geo.setAttribute('falloff', new T.InterleavedBufferAttribute(buf, 2, 7))
    const mat = new T.ShaderMaterial({
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      premultipliedAlpha: true,
      vertexShader: `
        attribute vec4 tint;
        attribute vec2 falloff;
        varying vec4 rgba;
        varying vec2 uv2d;
        void main(){
          rgba = tint;
          uv2d = falloff;
          gl_Position = projectionMatrix * viewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec4 rgba;
        varying vec2 uv2d;
        void main(){
          float f = max(0.,1. - dot(uv2d,uv2d));
          gl_FragColor = vec4(rgba.rgb * abs(rgba.a), max(0.,rgba.a)) * f * f * f;
        }`,
    })
    mat.forceSinglePass = true
    this.mesh = new T.Mesh(geo, mat)
    this.mesh.renderOrder = 4
    this.mesh.frustumCulled = false
    parent.add(this.mesh)
    this.buf = buf
    this.lite = lite
  }
  begin(camera) {
    this.n = 0
    this.right.setFromMatrixColumn(camera.matrixWorld, 0)
    this.up.setFromMatrixColumn(camera.matrixWorld, 1)
    this.eye.setFromMatrixColumn(camera.matrixWorld, 2)
  }
  end() {
    const count = min(this.n, this.buf.array.length)
    this.buf.clearUpdateRanges()
    this.buf.addUpdateRange(0, count)
    this.buf.needsUpdate = true
    this.mesh.geometry.setDrawRange(0, count / 6)
    this.mesh.visible = count > 0
  }
  destroy() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }
  point(v, r, g, b, alpha, u, w) {
    const out = this.buf.array
    out[this.n++] = v.x
    out[this.n++] = v.y
    out[this.n++] = v.z
    out[this.n++] = r
    out[this.n++] = g
    out[this.n++] = b
    out[this.n++] = alpha
    out[this.n++] = u
    out[this.n++] = w
  }
  quad(color, alpha, f = 0) {
    const r = (color >> 16) / 255,
      g = ((color >> 8) & 255) / 255,
      blue = (color & 255) / 255
    this.point(a, r, g, blue, alpha, -f, -f)
    this.point(b, r, g, blue, alpha, f, -f)
    this.point(c, r, g, blue, alpha, f, f)
    this.point(d, r, g, blue, alpha, -f, f)
  }
  halo(o, w, h, color, alpha, ground = false) {
    const u = ground ? xAxis : this.right
    const v = ground ? zAxis : this.up
    a.copy(o).addScaledVector(u, -w).addScaledVector(v, -h)
    b.copy(a).addScaledVector(u, 2 * w)
    c.copy(b).addScaledVector(v, 2 * h)
    d.copy(c).addScaledVector(u, -2 * w)
    this.quad(color, alpha, 1)
  }
  line(start, end, w, color, alpha, taper = w) {
    axis.subVectors(start, end).cross(this.eye).normalize()
    a.copy(start).addScaledVector(axis, -w)
    b.copy(start).addScaledVector(axis, w)
    c.copy(end).addScaledVector(axis, taper)
    d.copy(end).addScaledVector(axis, -taper)
    this.quad(color, alpha)
  }
  ring(o, r, w, color, alpha, progress = 1, ground = false, spin = 0, gaps = 0) {
    const u = ground ? xAxis : this.right
    const v = ground ? zAxis : this.up
    const count = this.lite ? 24 : 48
    for (let i = 0; i < count * progress; i++) {
      if (gaps && i % gaps === 0) continue
      const t = (i * 2 * PI) / count + spin
      const t2 = (min(i + 1, count * progress) * 2 * PI) / count + spin
      a.copy(o)
        .addScaledVector(u, cos(t) * r)
        .addScaledVector(v, sin(t) * r)
      b.copy(o)
        .addScaledVector(u, cos(t) * (r + w))
        .addScaledVector(v, sin(t) * (r + w))
      c.copy(o)
        .addScaledVector(u, cos(t2) * (r + w))
        .addScaledVector(v, sin(t2) * (r + w))
      d.copy(o)
        .addScaledVector(u, cos(t2) * r)
        .addScaledVector(v, sin(t2) * r)
      this.quad(color, alpha)
    }
  }
}

function arc(out, start, end, i, t) {
  const k = sin(PI * t)
  out.lerpVectors(start, end, t)
  out.x += i === 8 ? 0.51 * k : (i - 3.5) * k * 0.91
  out.y += k * (i === 8 ? 4 : 2.31 + 0.47 * (i % 2))
}

export class BreakerFx extends LightBatch {
  // Camera-facing shock fronts and ballistic chips. The trajectories use
  // immutable indices so a paused or low-frame-rate view has no jitter.
  explode(o, t, size) {
    if (t < 0 || t > 1) return
    const dim = 1 - t
    const r = size * (1 - 0.89 * pow(dim, 4))
    this.halo(o, r * 1.68, r * 1.68, red, -dim)
    if (!this.reduced) {
      for (let i = 0; i < (this.lite ? 9 : 24); i++) {
        const theta = i * 2.4
        const scale = size * t * (0.62 + 0.43 * (i % 4))
        p.copy(o)
          .addScaledVector(this.right, cos(theta) * scale)
          .addScaledVector(this.up, sin(theta) * scale + size * t * (0.63 - t))
          .addScaledVector(this.eye, size * 0.31)
        if (i % 3 === 0) this.halo(p, size * t * 0.95, size * t * 0.74, smoke, min(0.56, dim * 1.31))
        q.copy(p)
          .addScaledVector(this.right, cos(theta) * size * 0.71 * dim)
          .addScaledVector(this.up, sin(theta) * size * 0.71 * dim)
        this.line(p, q, 0.041 * size * dim, i % 4 ? gold : smoke, 0.87, 0)
        this.halo(q, 0.21 * size, 0.21 * size, gold, -dim)
      }
    }
    this.halo(o, r, r, sun, -dim * dim * 2.2)
    this.halo(o, r * 2.63, 0.14 * size, sun, -dim * dim)
    this.ring(o, r * 1.26, 0.13 * size * dim, gold, -dim, 1, false, t)
  }
  telegraph(g, m, charge) {
    const { x, type } = g.attack
    to.set(x, 2.78, 0)
    const source =
      { missiles: m.targets[0], rail: m.railTip, grab: m.targets[2], core: m.core }[type] ?? m.arms[1].tip
    source.getWorldPosition(from)
    const t = this.reduced ? 0 : g.age
    const size = 0.51 + charge
    this.ring(to, 1.51, 0.083, red, 0.91, 1, true, t, 4)
    this.ring(to, 1.71 + 1.41 * (1 - charge), 0.091, gold, -0.89, 1, true)
    this.halo(from, size * 1.71, size * 1.71, red, -0.23 - charge * 0.61)
    this.halo(from, size * 0.84, size * 0.84, sun, -charge)
    if (type === 'missiles' || type === 'rock') {
      const rock = type === 'rock'
      for (let i = rock ? 8 : 0; i < 9; i++) {
        if (i === 8 && !rock) break
        const f = sat((charge - 0.34 - (rock ? 0 : 0.036 * i)) / (rock ? 0.66 : 0.66 - 0.036 * i))
        if (rock) {
          arc(p, from, to, i, f)
          m.root.worldToLocal(m.ruin.position.copy(p))
          m.ruin.rotation.set(f * PI * 2.1, -f * PI * 0.82, 0.37 + f * PI * 0.84)
          m.ruin.scale.setScalar(max(0.001, sat(charge * 5)))
          m.ruin.updateMatrixWorld()
        }
        if (!f) continue
        const end = center.copy(to)
        if (!rock) {
          // Each salvo originates at its own launch tube.
          from
            .set(((i % 4) - 1.5) * 0.802, i < 4 ? -0.506 : 0.506, 2.49)
            .applyMatrix4(m.rackPivot.matrixWorld)
          end.x += (i - 3.5) * 0.53
        }
        arc(p, from, end, i, f)
        for (let j = 1; j <= (this.lite ? 3 : 7); j++) {
          const h = max(0, f - 0.037 * j)
          arc(q, from, end, i, h)
          this.line(p, q, (rock ? 0.21 : 0.085) * (1 - j * 0.094), j > 2 ? red : gold, -0.92 + j * 0.1)
          p.copy(q)
          if (!h) break
        }
        arc(p, from, end, i, f)
        this.halo(p, 0.81, 0.81, gold, -0.94)
        if (rock) {
          this.ring(p, 1.28, 0.086, gold, -0.82, 1, false, t, 4)
        } else {
          arc(q, from, end, i, f + 0.026)
          this.line(p, q, 0.113, sun, 1, 0.034)
        }
      }
    } else if (type === 'rail' || type === 'core') {
      this.line(from, to, 0.032 + 0.033 * charge, red, 0.73)
      this.ring(from, 1.09 + (1 - charge) * 1.63, 0.12, red, 0.96, 1, false, t * 2, 4)
      if (!this.reduced)
        for (let i = 0; i < (this.lite ? 7 : 15); i++) {
          const u = (i * 0.614 + t * 1.41) % 1
          const k = i * 2.4 + t * 0.36
          p.copy(from)
            .addScaledVector(this.right, cos(k) * u * 3.1)
            .addScaledVector(this.up, sin(k) * u * 3.1)
          q.lerpVectors(p, from, 0.29)
          this.line(p, q, 0.044, gold, -u)
        }
    }
  }
  reticle(art, g, t) {
    const v = art.view
    const id = g.target ?? -1
    p.copy(art.point(id)).addScaledVector(this.eye, id === 3 || id === 1 ? 1.62 : id === -1 ? 1.14 : 0.46)
    const pixels = (2 * p.distanceTo(v.camera.position)) / (v.h * v.camera.projectionMatrix.elements[5])
    const w = max(0.066, pixels * 1.52)
    const r = max((id === 4 ? 0.92 : 1.27) + sin(t * 5.1) * 0.043, pixels * 13)
    for (let i = 0; i < 4; i++) {
      const k = (i * PI) / 2
      this.ring(p, r - w, w * 3, 0x112339, 0.91, 0.125, false, k + PI / 8)
      this.ring(p, r, w, 0x54faff, 1, 0.125, false, k + PI / 8)
      axis.copy(this.right).multiplyScalar(cos(k)).addScaledVector(this.up, sin(k))
      from.copy(p).addScaledVector(axis, r - w * 2)
      to.copy(p).addScaledVector(axis, r + w * 3)
      this.line(from, to, w * 1.14, 0x112339, 1)
      this.line(from, to, w * 0.55, 0xc4ffff, 1)
    }
  }
  draw(art, g, charge, drive, land) {
    const { model: m, view: v, hit, still } = art
    this.begin(v.camera)
    this.reduced = still || v.preferences?.sparks === false || v.powerSave
    const t = still ? 0 : g.age
    const fall = g.fall || 0
    const f = sat(1 - fall * 0.68)
    m.root.getWorldPosition(center)
    const shadow = sat(1 - center.y * 0.13) * f
    center.y = 0.081
    this.halo(center, 8.49, 5.86, 0x0c0921, 0.71 * shadow, true)
    if (land) this.ring(center, 1 + sat((t - 1.55) / 0.73) * 8, 0.22, gold, -land, 1, true)
    for (const { lower } of m.legs) {
      p.set(0, 0, 4).applyMatrix4(lower.matrixWorld)
      const dust = sat(1 - p.y)
      p.y = 0.073
      this.halo(p, 1.92, 1.12, 0x100e24, 0.72 * dust * shadow, true)
      if (!this.reduced) {
        this.halo(p, 1.36, 0.64, gold, -0.43 * dust * shadow)
        q.copy(p)
        q.x -= 1.74
        q.y += 0.42
        this.line(p, q, 0.06, gold, -0.73 * dust * shadow, 0)
      }
    }
    if (m.mesh.visible) {
      const core = art.point(-1)
      const pulse = 0.72 + 0.08 * sin(t * 8) + 0.25 * drive
      m.eye.getWorldPosition(p)
      this.halo(p, 1.52, 0.55, red, -pulse)
      this.halo(p, 2.21, 0.042, sun, -pulse * 0.6)
      this.halo(core, 2.66, 2.66, red, -pulse * 0.82)
      this.halo(core, 1.4, 1.4, gold, -pulse)
      for (let i = 0; i < 4; i++) {
        const o = art.point(i)
        if (g.parts[i].hp > 0) this.halo(o, 1.67, 1.31, red, -pulse * 0.52)
        else if (!this.reduced && !g.dead) {
          // Emit from the remaining sockets rather than the missing weapon.
          const socket = m.sockets[i]
          socket.getWorldPosition(from)
          for (let j = 0; j < (this.lite ? 2 : 5); j++) {
            const h = (t * 0.73 + j * 0.27 + 0.19 * i) % 1
            p.copy(from)
            p.y += 2.13 * h
            p.x -= h * h * 1.98
            this.halo(p, 0.62 + h, 0.62 + h, smoke, (1 - h) * 0.64)
          }
          this.halo(from, 1.11, 1.11, gold, -pulse)
        }
      }
      if (!g.dead && g.age >= 2.5) this.reticle(art, g, t)
      if (g.attack && !g.dead) this.telegraph(g, m, charge)
      if (g.final > 0 && !g.dead) {
        this.ring(core, 2.33, 0.091, red, 0.89, 1, false, t, 4)
        this.ring(core, 2.07, 0.14, sun, -1, g.final / 12, false, PI * 0.5)
      }
      if (g.stun > 0 && !this.reduced) {
        for (let j = 0; j < 3; j++) {
          p.copy(core)
          for (let i = 1; i < 8; i++) {
            const k = j * 2.09 + t * 0.67 + sin(t * 34 + i * 4.5) * 0.29
            q.copy(core)
              .addScaledVector(this.right, cos(k) * i * 0.43)
              .addScaledVector(this.up, sin(k) * i * 0.43)
              .addScaledVector(this.eye, 1.3)
            this.line(p, q, 0.041, 0x60e5ff, -min(1, g.stun * 3))
            p.copy(q)
          }
        }
      }
      if (art.recoil && !this.reduced)
        this.ring(core, 1.3 + 7 * (1 - art.recoil), art.recoil * 0.24, gold, -art.recoil)
      if (hit && !g.dead) {
        to.set(hit.x, 2.47, 0)
        const intensity = sat(1 - hit.age / 0.59)
        if (hit.type === 'rail' || hit.type === 'core') {
          if (hit.type === 'rail') m.railTip.getWorldPosition(from)
          else from.copy(art.point(-1))
          this.line(from, to, 0.57 * intensity, red, 0.75)
          this.line(from, to, 0.31 * intensity, sun, -1)
          for (let i = 1; i < 5; i++) {
            p.lerpVectors(from, to, i * 0.2)
            this.halo(p, 1.52, 1.52, red, -intensity)
          }
        }
        this.explode(to, hit.age / 0.76, hit.type === 'grab' ? 1.31 : 2.21)
      }
    }
    for (const s of art.bursts) this.explode(s.from, s.age / 1.2, 2.63)
    if (g.dead) {
      // Snap the last shock front to world space. The wreck itself is
      // sinking backwards so using its live core here would drag the blast.
      center.set(-2.56, 4.12, -7.53)
      if (fall < 1.29) {
        this.explode(art.point(0), fall / 0.88, 3)
        this.explode(art.point(1), (fall - 0.27) / 0.91, 3.5)
        this.explode(art.point(-1), (fall - 0.51) / 0.91, 4.5)
      }
      const n = sat((fall - 0.87) / 1.51)
      if (n) {
        this.explode(center, n, 6.42)
        const u = sin(PI * pow(n, 0.54))
        p.copy(center)
        p.y = 0.2
        q.copy(p)
        q.y += 16 * u
        this.ring(p, n * 16, 0.27 * (1 - n), gold, -(1 - n), 1, true)
        this.line(p, q, u * 1.16, sun, -u, 0.01)
        this.halo(center, 3 * u, 12 * u, gold, -u)
      }
    }
    this.end()
  }
}
