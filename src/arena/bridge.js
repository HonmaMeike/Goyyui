import { T, PI, TAU, group, Batch, vec, random, glow, mix } from '../scene.js'
export const seaZ = -15
export function bridge(view) {
  const arena = view.scene,
    lane = group(arena),
    horizon = group(arena),
    sides = [-1, 1]
  const northLights = view.ambient,
    moon = view.key,
    fill = new T.DirectionalLight(0x3d9dff, 2.51)
  northLights.color.set(0x99caff)
  northLights.groundColor.set(0x835975)
  northLights.intensity = 1.33
  moon.color.set(0xffcb9c)
  moon.intensity = 2.98
  const rSeed = random(517119),
    beat = { value: 0 },
    flow = { value: 0 }
  const pure = new T.MeshBasicMaterial({ vertexColors: true })
  function put(p, b, l, mat) {
    p.add(b.build(mat), l.build(pure))
  }
  moon.position.set(13, 9, 6)
  fill.position.set(-9, 4, -7)
  arena.fog = new T.FogExp2(0x3c5575, 0.0106)

  arena.add(fill)
  const steelSea = new T.MeshLambertMaterial({ vertexColors: true })
  const dimSea = new T.MeshBasicMaterial({ vertexColors: true })
  function plate(b, l, parent = lane, mat = steelSea) {
    put(parent, b, l, mat, false)
  }
  function water() {
    const lake = new T.Mesh(
      new T.PlaneGeometry(242, 155, 1, 1),
      new T.ShaderMaterial({
        uniforms: { time: beat, travel: flow },
        vertexShader: `varying vec3 w;
 void main(){vec4 world=modelMatrix*vec4(position,1.);w=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: `
 varying vec3 w;
 uniform float time;uniform float travel;
 float seed(vec2 p){vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yxz+33.33);return fract((r.x+r.y)*r.z);}
 float val(vec2 p){vec2 i=floor(p);vec2 uv=fract(p);uv=uv*uv*(3.-2.*uv);return mix(mix(seed(i),seed(i+vec2(1.,0)),uv.x),mix(seed(i+vec2(0.,1)),seed(i+vec2(1.)),uv.x),uv.y);}
 void main(){
  vec3 v=normalize(cameraPosition-w);
  vec2 uv=w.xz;uv.x+=mod(travel,4096.)*.28;
  float f=val(uv*vec2(.592,4.21)+vec2(-time*.31,time*.56))*.64+val(uv*vec2(.233,1.79)+time*.41)*.36;
  float rip=(f-.5);float wave=smoothstep(.27,.50,f);
  float x=uv.x+v.x*3.+rip*1.4;
  vec3 c=mix(vec3(.013,.045,.11),vec3(.088,.198,.279),f*f);
  float f1=val(vec2(x*.3,0.)),f2=seed(vec2(floor(x*1.45),.4));
  c+=mix(vec3(.058,.32,.455),vec3(.839,.323,.126),smoothstep(.23,.8,f1))*pow(f2,3.)*pow(f,2.26)*.727;
  c+=mix(vec3(.05,.13,.32),vec3(.47,.122,.13),smoothstep(4.,25.,-w.x))*pow(1.-abs(v.y),2.);
  float d=min(abs(w.z),abs(w.z+16.4));
  c*=.28+.72*smoothstep(1.,4.2,d);
  c+=vec3(.018,.134,.191)*exp(-abs(d-3.23)*1.27)*(.34+f);
  c=mix(c,vec3(.13,.17,.296),smoothstep(29.,72.,-w.z));gl_FragColor=vec4(c,1.);
 }`,
      }),
    )
    lake.position.set(0, -4.2, -12)
    lake.rotation.x = -PI * 0.5
    arena.add(lake)
    const dome = new T.Mesh(
      new T.SphereGeometry(118, 24, 14),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 v;void main(){vec3 d=normalize(v);
    float f=length(d-normalize(vec3(-.44,.06,-1.)));
    vec3 c=mix(vec3(.254,.311,.471),vec3(.012,.035,.124),smoothstep(.0,.331,d.y));
    c+=vec3(.782,.243,.144)*exp(-f*3.36)+vec3(.873,.62,.42)*(1.-smoothstep(.04,.042,f));
    gl_FragColor=vec4(c,1.);}`,
      }),
    )
    arena.add(dome)
  }
  const townTiles = [],
    spanTiles = []
  function harbor() {
    for (let j = 0; j < 2; j++) {
      const set = group(horizon),
        b = new Batch(),
        l = new Batch()
      b.box(0x0c1727, 0, -4.434, -59, 141, 2.77, 68.2)
      b.box(0x1c273c, 0, 0.623, -67, 142, 12.375, 9.631)
      for (let i = 0; i < 86; i++) {
        const x = -70 + 1.634 * i,
          y = rSeed(1.99, 9.986),
          z = -56 + rSeed(-3.3, 3.4)
        b.box(i % 4 ? 0x131d39 : 0x172440, x, y * 0.5 - 1.31, z, 1.812, y + 3.439, 4)
        for (let k = 0; k < 6; k++)
          l.box(
            i % 3 ? 0xb57843 : 0x4c87ab,
            x + 0.421 * (k % 3) - 0.421,
            y - 1.15 + Math.floor(k / 3) * 0.66,
            z + 2.05,
            0.26,
            0.143,
            0.071,
          )
      }
      for (let i = 0; i < 19; i++) {
        const x = -66 + 7.421 * i,
          y = rSeed(0.2, 2.796),
          z = -31.03
        b.box(0x0b1423, x, -2.417, z + 1.184, 7.978, 2.712, 4.64)
        b.box(i % 2 ? 0x0f1e32 : 0x182638, x, y / 2 - 0.867, z, 7.267, y + 1.267, 3.374)
        b.box(0x293f53, x, y - 0.257, z, 7.36, 0.188, 3.545)
        for (let k = 0; k < 5; k++) {
          const ax = x - 2.82 + k * 1.37
          l.box(i % 3 ? 0xee984c : 0x367ead, ax, y - 0.835, z + 1.71, 0.948, 0.17, 0.093)
          b.box(0x233449, ax + 0.539, y / 2 - 1.113, z + 1.758, 0.115, y + 0.815, 0.125)
        }
        if (i % 3 === 0) {
          b.cyl(0x142039, x, y + 0.78, z, 1.029, 1.056, 2.409, 12)
          l.cyl(0xd55935, x, y + 1.81, z, 1.066, 1.085, 0.104, 12)
        }
        l.box(i % 4 === 2 ? 0xe34258 : 0x166788, x, y - 0.048, z + 1.61, 4.802, 0.083, 0.091)
      }
      for (let i = 0; i < 34; i++) {
        const x = -69 + i * 4.14,
          z = -42 + rSeed(-5, 4),
          tall = rSeed(3, 15) * (0.77 + 0.32 * Math.cos(0.48 * x)),
          c = i % 3 === 0 ? 0x10192d : 0x1c3048
        b.box(c, x, tall / 2 - 4.2, z, 3.68, tall, 3.93)
        if (i % 3) {
          b.box(0x192237, x, tall - 3.79, z, 1.992, 1.042, 1.97)
        }
        for (let d = 0; d < 14; d++) {
          let off = Math.floor(rSeed(0, 6)) * 0.491 - 1.34,
            yy = -3.87 + Math.floor(rSeed(0, tall / 0.71)) * 0.627
          l.box(d % 4 === 2 ? 0xff8847 : 0x457191, x + off, yy, z + 1.978, 0.26, 0.106, 0.055)
        }
        if (!(i % 4)) {
          b.cyl(0x203045, x, tall - 3.031, z, 0.088, 0.183, 4.178, 6)
          l.box(0xff5c33, x, tall - 0.93, z, 0.154, 0.203, 0.153)
          l.box(0xed6441, x, tall - 4.691, z + 2, 3.3, 0.078, 0.044)
        }
      }
      for (let i = 0; i < 12; i++) {
        const x = i * 11.7 - 69,
          z = -26 + rSeed(-1, 1)
        b.box(0x202e41, x, -3.41, z, 11.84, 1.688, 5.81)
        b.box(0x2c465b, x, -2.536, z + 2.88, 11.796, 0.42, 0.61)
        l.box(i % 3 ? 0x315672 : 0xde5929, x, -2.28, z + 2.99, 10.51, 0.063, 0.095)
        for (const j of sides) {
          if (i % 3 === 0 && j === 1) {
            b.bar(0x16253a, x, -2.6, z, x, 4.7, z, 0.395)
            b.bar(0x314158, x - 2.38, 1.6, z, x + 3.59, 4.162, z, 0.269)
            b.bar(0x15253a, x - 1.77, 1.651, z, x, 5.34, z, 0.084)
            b.bar(0x15253a, x + 3.12, 4.01, z, x, 5.34, z, 0.084)
            b.bar(0x162437, x + 3.01, 3.9, z, x + 3, 0.91, z, 0.052)
            l.box(0xff553b, x, 5.421, z, 0.165, 0.184, 0.174)
          } else {
            let k = x + 2.391 * j
            b.box(i % 3 ? 0x24425c : 0x7f3b34, k, -1.413, z, 3.876, 2.068, 2.38)
            for (let n = 0; n < 5; n++)
              b.box(0x243249, k - 1.576 + n * 0.767, -1.402, z + 1.201, 0.117, 1.95, 0.087)
          }
        }
      }
      plate(b, l, set, dimSea)
      townTiles.push(set)
    }
  }
  function viaduct() {
    for (const z of [0, seaZ]) {
      const b = new Batch(),
        l = new Batch()
      b.box(0x172331, 0, -0.39, z, 137, 0.47, 4.67)
      b.box(0x182130, 0, -0.87, z, 138, 0.719, 3.65)
      for (const side of sides) {
        b.box(0x3f5164, 0, -0.368, z + 2.152 * side, 137, 0.471, 0.231)
        b.box(0x414a59, 0, 0.053, z + 0.962 * side, 137, 0.19, 0.19)
        b.box(0x8894a6, 0, 0.158, z + 0.962 * side, 137, 0.067, 0.15)
        b.box(0x495369, 0, -0.126, z + 1.748 * side, 137, 0.185, 0.618)
        b.box(0xef9e33, 0, -0.016, z + 1.663 * side, 137, 0.023, 0.074)
        l.box(z === 0 ? 0x38c7ea : 0xff5342, 0, -0.465, z + 2.297 * side, 137, 0.077, 0.053)
        for (let ix of [0, 1]) b.box(0x0d1323, 0, 0.081 + ix * 0.24, z + side * 2.28, 137, 0.064, 0.097)
      }
      plate(b, l)
    }
    for (let j = 0; j < 4; j++) {
      const root = group(lane),
        b = new Batch(),
        l = new Batch()
      for (const z of [0, seaZ]) {
        for (let i = 0; i < 36; i++) {
          const x = i * 0.833333 - 15
          b.box(i % 2 ? 0x262c38 : 0x303443, x, -0.081, z, 0.385, 0.126, 2.739)
          for (const s of sides) {
            b.box(0x212f45, x, -0.006, z + s * 0.966, 0.267, 0.084, 0.389)
            b.box(0x152239, x, -0.023, z + s * 1.906, 0.468, 0.018, 0.152, 0, 0.21)
            if (!(i % 3)) {
              b.box(0x142336, x, 0.058, z + s * 2.253, 0.081, 0.709, 0.136)
              const c = z ? 0xfe5d38 : 0x43d8ff
              if (i % 6 === 0) {
                l.box(c, x, 0.421, z + s * 2.251, 0.212, 0.099, 0.169)
                l.box(i % 12 === 0 ? 0xffcd77 : c, x, 0.004, z + s * 2.011, 2.888, 0.034, 0.069)
              }
            }
          }
        }
        for (let i = 0; i < 5; i++) {
          const x = i * 6 - 15
          b.box(0x0a1726, x, -2.624, z, 1.524, 4.703, 3.53)
          b.box(0x233246, x, -1.495, z, 2.405, 0.557, 4.575)
          b.box(0x263750, x, -1.846, z, 1.019, 0.194, 4.713)
          for (const s of sides) {
            b.bar(0x263948, x, -3.789, z + s * 1.86, x + 3, -0.981, z + s * 1.86, 0.233)
            b.bar(0x1b293b, x, -0.981, z + s * 1.86, x + 3, -3.789, z + s * 1.86, 0.233)
            l.box(z ? 0x87232b : 0x156c8b, x, -1.412, z + s * 2.328, 0.965, 0.159, 0.051)
            for (let j = 0; j < 3; j++)
              b.box(0xdda548, x - 0.406 + j * 0.271, -0.312, z + s * 2.317, 0.163, 0.286, 0.046, -0.43)
          }
        }
      }
      plate(b, l, root)
      spanTiles.push(root)
    }
  }
  function travelScene(t, elapsed) {
    beat.value = t
    flow.value = elapsed
    for (let i = 0; i < spanTiles.length; i++) spanTiles[i].position.x = (i + 2) * 30 - (elapsed % 30) - 90
    for (let i = 0; i < townTiles.length; i++) townTiles[i].position.x = 140 * i - ((elapsed * 0.153) % 140)
  }
  water()
  harbor()
  viaduct()

  return travelScene
}
