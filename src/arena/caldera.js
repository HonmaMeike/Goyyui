import { T, PI, TAU, vec, Batch, group, random, glow } from '../scene.js'
import { slagPit } from './pit.js'
import { foundry } from './furnace.js'
import { radius, cruise, nose } from './track.js'
const seeded = random
const sides = [-1, 1]
const arc = (target, c, r, h, w, y, u) => target.box(c, r * Math.sin(u), y, r * Math.cos(u), w, h, 0.12, 0, u)
function deck(root) {
  const b = new Batch(),
    l = new Batch()
  const rail = (target, c, r, w, h, y, u, n, skip = 1) =>
    target.box(c, Math.sin(u) * r, y, Math.cos(u) * r, 2 * r * Math.tan(PI / n) * skip, h, w, 0, u)
  for (let j = 0; j < 144; j++) {
    const a = (j * TAU) / 144
    rail(b, 0x87452f, radius, 4.27, 0.76, -0.558, a, 144)
    rail(b, 0xb6815c, radius, 3.773, 0.14, -0.211, a, 144, 0.977)
    for (const s of sides) {
      rail(b, 0xb45331, radius + 1.888 * s, 0.31, 0.22, -0.163, a, 144)
      rail(b, 0xffdb9e, radius + 1.866 * s, 0.234, 0.073, -0.026, a, 144, 0.98)
      rail(b, 0x503837, radius + 1.022 * s, 0.265, 0.145, -0.044, a, 144)
      rail(b, 0xfff2d6, radius + 1.022 * s, 0.14, 0.068, 0.058, a, 144)
      if (j % 3 === 0) {
        rail(l, j % 6 ? 0xff8933 : 0xffcf64, radius + 2.166 * s, 0.061, 0.122, -0.398, a, 144, 0.683)
        rail(b, 0x1c2337, radius + 2.154 * s, 0.097, 0.242, -0.402, a, 144, 0.766)
      }
    }
    for (const e of [-0.249, 0.249])
      rail(b, 0x71493d, radius, 3.061, 0.124, -0.084, a + (e * TAU) / 144, 144, 0.231)
    if (j % 6 === 0) {
      const tower = (r, col, w, h, d, y) => b.box(col, r * Math.sin(a), y, r * Math.cos(a), w, h, d, 0, a)
      tower(radius, 0x252538, 2.163, 1.898, 4.1, -1.224)
      tower(radius, 0x4f4860, 2.346, 0.672, 4.703, -1.363)
      tower(radius, 0x2f3248, 1.479, 18, 2.343, -10.53)
      for (const s of sides) {
        const h = radius + 1.204 * s
        tower(h, 0x524f5e, 0.886, 16.529, 0.781, -10.1)
        tower(h, 0xb87537, 0.994, 1.663, 0.79, -3.085)
        for (let g = 0; g < 3; g++) {
          const k = h + 0.407 * s
          b.box(0x1a2038, k * Math.sin(a), -2.696 - g * 0.484, k * Math.cos(a), 1.18, 0.244, 0.084, 0.381, a)
        }
      }
      const k = radius + 2.034
      tower(k, 0x1f2035, 0.697, 0.754, 0.696, 0.128)
      const x = Math.sin(a) * k,
        z = Math.cos(a) * k
      l.cyl(0xff492f, x, 0.719, z, 0.164, 0.227, 0.46, 8)
      l.cyl(0xffde85, x, 0.853, z, 0.145, 0.179, 0.124, 8)
      glow(root, 0xff3e17, x, 0.908, z, 1.875, 0.939)
    }
  }
  root.add(b.build(), l.build('light'))
}
function factory(root) {
  const b = new Batch(),
    l = new Batch(),
    rnd = seeded(56)
  // Layers of receding foundries and basalt peaks surround the whole ring.
  for (let i = 0; i < 43; i++) {
    const a = (TAU * i) / 43,
      r = rnd(radius + 34, radius + 65),
      x = r * Math.sin(a),
      z = r * Math.cos(a),
      h = rnd(15, 38)
    b.rock(0x9d5643, x, -11, z, rnd(9, 18), h, rnd(8, 18), rnd(-0.27, 0.27), a)
  }
  const smoke = []
  const colors = [0x6f4244, 0x984731, 0xddab81, 0x434951]
  for (let i = 0; i < 73; i++) {
    const a = (TAU * i) / 73,
      r = rnd(radius + 12, radius + 33),
      x = Math.sin(a) * r,
      z = Math.cos(a) * r,
      y = rnd(-3, 8.3)
    const width = rnd(2.68, 6.248),
      hue = colors[i % 4]
    if (i % 7 === 2) {
      const h = y + 5.324,
        w = rnd(1.315, 2)
      b.cyl(0x313145, x, h - 13, z, w, 2.282, 26, 10)
      for (const t of [h - 6.512, h - 1.037, h]) b.cyl(0x835044, x, t, z, w + 0.337, w + 0.337, 0.416, 10)
      l.cyl(0xff6931, x, h - 0.484, z, w + 0.106, w + 0.103, 0.322, 10)
      l.cyl(0xffb152, x, h + 0.294, z, w - 0.048, w - 0.048, 0.061, 10)
      const pos = vec(x, h + 0.691, z)
      smoke.push(pos)
      glow(root, 0xff5722, x, h + 0.326, z, 6.69, 0.849)
      for (let k = 0; k < 3; k++)
        b.tube(0xaf6946, x + w * 0.938, h - 3.476, z + k * 0.53, x + w * 1.131, h - 19, z + k * 0.53, 0.133)
    } else {
      b.box(hue, x, y - 10, z, width, 20, width * 0.86, 0, a)
      b.box(0x5e453d, x, y, z, width + 0.278, 0.507, width * 0.931, 0, a)
      b.box(0x30334a, x + 0.3, y + 0.528, z, width * 0.62, 1.152, width * 0.46, 0, a)
      if (i % 6 === 0) {
        b.tube(0x15203b, x, y + 0.47, z, x, y + 4.17, z, 0.157, 0.047)
        l.box(0xff5132, x, y + 4.334, z, 0.23, 0.321, 0.229)
      }
      for (let k = 0; k < 5; k++)
        if (rnd() > 0.3)
          arc(l, k % 3 ? 0xff963b : 0x89c7ff, r - width * 0.438, 0.206, rnd(0.716, 2.32), y - 1 - k * 0.98, a)
    }
    if (i % 12 === 3) {
      const p = group(root, x, y, z),
        q = new Batch(),
        e = new Batch()
      p.rotation.y = a - 0.385
      for (const s of sides) {
        q.box(0xc17b3d, 0.679 * s, 2, 0, 0.227, 7, 0.281)
        q.bar(0x884328, s * 0.685, 4.474, 0, s * 1.773, 6.111, 0, 0.207)
        q.bar(0x253147, s * 5.191, 6.122, 0, 0, 8.073, 0, 0.077)
      }
      for (let j = 0; j < 5; j++)
        q.bar(0x65524c, j % 2 ? 0.65 : -0.65, j + 0.4, 0, j % 2 ? -0.65 : 0.65, j + 1.4, 0, 0.148)
      q.box(0xb77438, 0, 6.274, 0, 11.63, 0.427, 0.794)
      q.box(0x925c3a, 0, 6.971, 0, 0.298, 2.246, 0.412)
      q.box(0x252435, -4.389, 5.426, 0, 2.39, 1.558, 1.347)
      q.box(0x282d43, 0, 5.526, 0, 2.528, 1.188, 1.531)
      e.box(0xffb239, 0.024, 5.579, -0.807, 1.632, 0.467, 0.152)
      q.bar(0x181e29, 5.51, 6.134, 0, 5.519, 2.48, 0, 0.065)
      q.box(0xc77639, 5.519, 2.56, 0, 0.424, 0.817, 0.555)
      p.add(q.build(), e.build('light'))
    }
  }
  for (let i = 0; i < 87; i++) {
    const a = (TAU * i) / 87,
      r = rnd(radius + 5.08, radius + 14.2),
      h = rnd(-7, -1.786)
    const x = r * Math.sin(a),
      z = r * Math.cos(a)
    b.box(i % 2 ? 0x4b343b : 0xc59063, x, h - 10, z, 3.467, 20, rnd(2.6, 4), 0, a)
    b.box(0x82503a, x, h, z, 3.623, 0.92, 3.285, 0, a)
    if (i % 4 === 0) l.box(0xff8830, x, h + 0.672, z, 1.494, 0.371, 0.34, 0, a)
  }
  root.add(b.build(), l.build('light'))
  const cloud = new T.InstancedMesh(
    new T.IcosahedronGeometry(1),
    new T.MeshLambertMaterial({ color: 0xffcba0, transparent: true, opacity: 0.396, depthWrite: false }),
    smoke.length * 5,
  )
  cloud.frustumCulled = false
  root.add(cloud)
  const matrix = new T.Matrix4()
  return (t) => {
    let j = 0
    for (const p of smoke) {
      for (let i = 0; i < 5; i++) {
        const u = (t * 0.092 + i * 0.2 + p.x * 0.221 + 17) % 1,
          s = 0.435 + 2.174 * Math.sin(u * PI)
        matrix
          .makeScale(s * 1.5, s, s * 0.854)
          .setPosition(p.x + u * u * 9, p.y + u * 8.447, p.z + Math.sin(p.x + i) * 0.687)
        cloud.setMatrixAt(j++, matrix)
      }
    }
    cloud.instanceMatrix.needsUpdate = true
  }
}
function danger(root) {
  const band = group(root)
  const area = new T.Mesh(
    new T.RingGeometry(radius - 2.228, radius + 2.228, 32, 1, -PI / 2 - 0.232, 0.464),
    new T.MeshBasicMaterial({ color: 0xff2911, transparent: true, depthWrite: false, side: T.DoubleSide }),
  )
  area.rotation.x = -PI / 2
  band.position.y = 0.133
  band.add(area)
  const line = new Batch()
  for (const s of sides) {
    for (let j = 0; j < 8; j++) {
      const a = s * 0.232,
        r = radius - 2 + j * 0.557
      line.box(
        j % 2 ? 0xff3b19 : 0xffce68,
        r * Math.sin(a),
        0.088,
        r * Math.cos(a),
        0.356,
        0.052,
        0.445,
        0,
        a,
      )
    }
  }
  for (let j = -2; j <= 2; j++) {
    const a = 0.088 * j
    for (const s of sides) {
      const r = radius + s * 0.796
      line.box(0xff662b, Math.sin(a) * r, 0.052, Math.cos(a) * r, 0.174, 0.058, 1.818, 0, a + 0.422 * s)
    }
  }
  band.add(line.build('light'))
  return (phase, remaining, t) => {
    band.visible = remaining > 0
    if (!band.visible) return
    area.material.opacity = 0.436 + 0.234 * phase + 0.078 * Math.cos(t * 8)
    band.rotation.y = -remaining * cruise - nose / radius
  }
}

export function caldera(view) {
  const { scene, key, ambient } = view
  scene.background = new T.Color(0xffb670)
  scene.fog = new T.FogExp2(0xffac73, 0.0053)
  key.position.set(-22, 29, 17)
  key.intensity = 3.3
  key.color.setHex(0xffedc6)
  ambient.color.setHex(0xffe9cf)
  ambient.groundColor.setHex(0xff9074)
  ambient.intensity = 2.16
  const rim = new T.DirectionalLight(0xffddae, 2.65)
  rim.position.set(9, 13, -19)
  scene.add(rim)
  const sky = new T.Mesh(
    new T.SphereGeometry(145, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 star; void main(){star=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 star;void main(){
    vec3 p=normalize(star);float y=smoothstep(-.22,.26,p.y);
    vec3 tint=mix(vec3(1.,.71,.42),vec3(.68,.235,.225),y);
    float d=length(p-normalize(vec3(.098,.104,-1.)));
    tint+=vec3(.55,.29,.18)*exp(-d*21.)+vec3(.574,.841,.947)*(1.-smoothstep(.025,.026,d));
    gl_FragColor=sRGBTransferEOTF(vec4(tint,1.));
    #include <colorspace_fragment>

   }`,
    }),
  )
  scene.add(sky)
  const land = group(scene)
  deck(land)
  const pool = slagPit(land)
  const plume = factory(land)
  const pad = group(scene)
  pad.scale.setScalar(1.134)
  const found = foundry(pad)
  const warn = danger(scene)
  return {
    found,
    land,
    update({ t, travel, open, warning, remaining, impact, soft, attack }) {
      // Co-rotating reference frame keeps shot trails and hit markers attached
      // to their car when switching between follow and stationary cameras.
      land.rotation.y = travel
      pool(t, impact, soft)
      plume(t)
      found.update(Math.sin(t * 0.673) * 0.106 - 0.049, t, open, warning, impact, soft, attack, remaining)
      warn(warning, remaining, t)
    },
  }
}
