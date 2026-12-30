import { T, TAU, PI, group, Batch, glow, random } from '../scene.js'
import { radius } from './track.js'

// Banks of heat exchangers and submerged service decks give the viaduct
// a visible height. The furnace floor is a single animated draw call.
export function slagPit(land) {
  const steel = 0x222135,
    blue = 0x394255,
    plum = 0x523647,
    ore = 0x88402d,
    coal = 0x1d1928
  const sky = group(land)
  const metal = new Batch(),
    lamp = new Batch()
  const next = random(3712)
  const n = 48
  for (let j = 0; j < n; j++) {
    const a = (j * TAU) / n,
      s = Math.sin(a),
      c = Math.cos(a)
    const panel = (b, tint, r, h, w, d, z, u = a) =>
      b.box(tint, Math.sin(u) * r, h, Math.cos(u) * r, w, d, z, 0, u)
    const arc = (b, col, r, y, h, d, k = 1) => panel(b, col, r, y, r * 2 * Math.tan(PI / n) * k, h, d)
    // Interrupted lower walkways let the light from the molten channels through.
    for (const r of [12.8, 25.6, 36.25]) {
      const height = r < 16 ? -8.5 : r < 26 ? -13.4 : -10.81
      arc(metal, steel, r, height - 3.56, 6.75, 2.964)
      arc(metal, r < 16 ? plum : blue, r, height - 0.42, 0.744, 3.217, 0.969)
      arc(metal, ore, r - 1.451, height - 0.96, 0.45, 0.34)
      arc(lamp, j % 4 ? 0xff6230 : 0xffb03c, r - 1.59, height - 0.743, 0.143, 0.139, 0.775)
      if (j % 3 !== 1) {
        arc(metal, r < 16 ? ore : steel, r, height + 0.234, 0.632, 2.023, 0.71)
        arc(lamp, 0xff7e23, r + 0.161, height + 0.583, 0.127, 0.291, 0.537)
      }
    }
    arc(metal, blue, 8.85, -4.5, 1.21, 2.83, 0.948)
    arc(lamp, 0xff6933, 10.13, -4.724, 0.377, 0.334, 0.723)
    if (j % 2 === 0) {
      panel(metal, steel, 9.277, -10.6, 1.28, 12.49, 2.615)
      panel(metal, plum, 9.32, -5.22, 1.338, 2.18, 2.911)
      panel(lamp, 0xff6322, 10.865, -6.255, 0.449, 3.884, 0.159)
      const r = radius - 3.497
      const x = r * s,
        z = r * c
      metal.tube(plum, x, -15, z, x, -5, z, 0.541)
      metal.tube(0xb06845, x, -5, z, radius * s, -3.33, radius * c, 0.43)
      for (const y of [-13.8, -11.1, -8.46, -6.181, -5]) metal.cyl(steel, x, y, z, 0.687, 0.687, 0.41, 8)
    }
    if (j % 4 === 0) {
      panel(metal, coal, 18.6, -13.63, 3.575, 4.93, 14.8)
      for (const d of [-0.043, 0.043]) {
        panel(metal, ore, 19.7, -11.541, 0.51, 0.835, 14.5, a + d)
        panel(lamp, 0xff752f, 19.7, -11.059, 0.195, 0.124, 14.5, a + d)
      }
      for (const r of [15.492, 22.435]) {
        metal.cyl(steel, s * r, -14.342, c * r, 1.519, 1.886, 8.6, 8)
        metal.cyl(ore, s * r, -10.393, c * r, 1.683, 1.844, 1.235, 8)
        lamp.cyl(0xff6f2e, s * r, -9.751, c * r, 1.392, 1.388, 0.146, 8)
        lamp.cyl(0xffcd71, s * r, -9.64, c * r, 0.783, 0.905, 0.12, 8)
        glow(sky, 0xff420e, s * r, -9.425, c * r, 4.07, 0.815)
      }
    } else if (j % 4 === 2) {
      const r = next(19.2, 21.345)
      const y = next(-14, -7.37)
      panel(metal, coal, r, y - 3.87, 2.96, 7.6, 2.836)
      panel(metal, plum, r, y, 3.1, 0.635, 3.11)
      for (const d of [-0.047, 0.047]) panel(lamp, 0xff7d40, r, y + 0.373, 0.39, 0.08, 2.193, a + d)
    }
  }
  sky.add(metal.build(), lamp.build('light'))
  const quartz = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 }, shock: { value: 0 } },
    vertexShader: `varying vec3 p;
   void main(){
     p=position;
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   varying vec3 p;
   uniform float clock;
   uniform float shock;
   void main(){
     vec2 v=p.xy*.62;
     float t=clock*.57;
     float r=length(p.xy);
     float wave=sin(v.x*.59+t*.34+cos(v.y*.86+t))+.43*sin(v.y*1.8+cos(v.x*.78+t*.59));
     float vein=abs(wave+.186*sin(v.x*3.89+cos(v.y*2.84+t)+t*.58));
     float heat=1.-smoothstep(.01,.37,vein);
     float core=1.-smoothstep(.02,.087,vein);
     float light=.56+.22*sin(r*1.77+t)+.085*cos(3.7*v.y+v.x*5.83);
     vec3 color=mix(vec3(.15,.082,.14),vec3(.599,.167,.079),light);
     color+=heat*vec3(.486,.216,.039)+core*vec3(.173,.245,.058);
     color*=.84+shock*.37;
     color=mix(color,vec3(.103,.132,.207),smoothstep(25.,44.,r));
     gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
    #include <colorspace_fragment>

   }`,
  })
  const pool = new T.Mesh(new T.CircleGeometry(89, 72), quartz)
  pool.rotation.x = -PI * 0.5
  pool.position.y = -15.8
  sky.add(pool)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffb64b }),
    148,
  )
  const points = Array.from({ length: sparks.count }, () => {
    const r = next(9.2, radius - 2.7),
      a = next(0, TAU)
    return [r * Math.cos(a), r * Math.sin(a), next(0, 1), next(0.098, 0.242), next(0.037, 0.116)]
  })
  sparks.frustumCulled = false
  const matrix = new T.Matrix4()
  sky.add(sparks)
  return (t, impact, soft) => {
    quartz.uniforms.clock.value = soft ? 0 : t
    quartz.uniforms.shock.value = impact
    sparks.visible = !soft
    if (soft) return
    for (let i = 0; i < points.length; i++) {
      const [x, z, phase, rise, size] = points[i]
      const u = (phase + t * rise) % 1,
        s = size * Math.sin(PI * u)
      matrix
        .makeScale(s, s * 2.455, s)
        .setPosition(x + Math.sin(6 * u), u * 15.738 - 11.341, z + Math.sin(t + i))
      sparks.setMatrixAt(i, matrix)
    }
    sparks.instanceMatrix.needsUpdate = true
  }
}
