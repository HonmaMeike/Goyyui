import { T, PI, group, Batch, vec, random } from '../scene.js'
export const seaZ = -15
export function bridge(view, sunset = false) {
  const arena = view.scene,
    lane = group(arena),
    horizon = group(arena),
    sides = [-1, 1]
  // The harbour catches the morning sun in ranked play and the last
  // copper light in peak play. Keep the fill on the water side of the train.
  const { ambient, key } = view
  const fill = new T.DirectionalLight(sunset ? 0xff9d71 : 0x91efee, 1.72)
  ambient.color.set(sunset ? 0xffe2cc : 0xfff6de)
  ambient.groundColor.set(sunset ? 0xbf9ab0 : 0x86cfce)
  ambient.intensity = 2.38
  key.color.set(sunset ? 0xffc78b : 0xffe8bb)
  key.intensity = 3.72
  const rSeed = random(517119),
    beat = { value: 0 },
    flow = { value: 0 }
  const pure = new T.MeshBasicMaterial({ vertexColors: true })
  function put(p, b, l, mat) {
    p.add(b.build(mat), l.build(pure))
  }
  key.position.set(11, 14, 10)
  fill.position.set(-9, 4, -7)
  arena.fog = new T.FogExp2(sunset ? 0xff9b69 : 0xffd9a0, 0.0075)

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
        uniforms: {
          time: beat,
          travel: flow,
          deep: { value: sunset ? vec(0.17, 0.19, 0.29) : vec(0.026, 0.285, 0.335) },
          crest: { value: sunset ? vec(0.87, 0.44, 0.32) : vec(0.47, 0.85, 0.76) },
        },
        vertexShader: `varying vec3 w;
 void main(){vec4 world=modelMatrix*vec4(position,1.);w=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
        fragmentShader: `
 varying vec3 w;
 uniform float time;uniform float travel;uniform vec3 deep,crest;
 float seed(vec2 p){vec3 r=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));r+=dot(r,r.yxz+33.33);return fract((r.x+r.y)*r.z);}
 float val(vec2 p){vec2 i=floor(p);vec2 uv=fract(p);uv=uv*uv*(3.-2.*uv);return mix(mix(seed(i),seed(i+vec2(1.,0)),uv.x),mix(seed(i+vec2(0.,1)),seed(i+vec2(1.)),uv.x),uv.y);}
 void main(){
  vec3 v=normalize(cameraPosition-w);
  vec2 uv=w.xz;uv.x+=mod(travel,4096.)*.28;
  float f=val(uv*vec2(.592,4.21)+vec2(-time*.31,time*.56))*.64+val(uv*vec2(.233,1.79)+time*.41)*.36;
  float x=uv.x+v.x*3.+(f-.5)*1.4;
  vec3 c=mix(deep,crest,f*f);
  float glow=val(vec2(x*.3,0.))*seed(vec2(floor(x*1.45),.4));
  float sheen=1.-smoothstep(.0,.39,abs(v.x-.23+(f-.5)*.22));
  float gleam=smoothstep(.55,.78,f)*(.38+.62*sheen);
  c=mix(c,vec3(1.,.79,.44),glow*f*.55+sheen*.22);
  c+=vec3(.78,.65,.47)*gleam;
  float d=min(abs(w.z),abs(w.z+15.));
  c*=.43+.57*smoothstep(.8,4.4,d);
  c=mix(c,crest,smoothstep(29.,72.,-w.z));gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
    #include <colorspace_fragment>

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
    vec3 c=mix(vec3(1.,.755,.49),vec3(.36,.765,.795),smoothstep(.0,.331,d.y));
    c+=vec3(.25,.26,.22)*exp(-f*3.36)+vec3(.873,.62,.42)*(1.-smoothstep(.04,.042,f));
    gl_FragColor=sRGBTransferEOTF(vec4(c,1.));
    #include <colorspace_fragment>
  }`,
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
      b.box(0x7f655b, 0, -4.434, -59, 141, 2.77, 68.2)
      b.box(0x75696b, 0, 0.623, -67, 142, 12.375, 9.631)
      for (let i = 0; i < 86; i++) {
        const x = -70 + 1.634 * i,
          y = rSeed(1.99, 9.986),
          z = -56 + rSeed(-3.3, 3.4)
        b.box(i % 4 ? 0x825c54 : 0xb9977e, x, y * 0.5 - 1.31, z, 1.812, y + 3.439, 4)
        for (let k = 0; k < 6; k++)
          l.box(
            i % 3 ? 0xffb74f : 0x84ded3,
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
        b.box(0x593f37, x, -2.417, z + 1.184, 7.978, 2.712, 4.64)
        b.box(i % 2 ? 0x9d5040 : 0xcd996b, x, y / 2 - 0.867, z, 7.267, y + 1.267, 3.374)
        b.box(0xc67442, x, y - 0.257, z, 7.36, 0.188, 3.545)
        for (let k = 0; k < 5; k++) {
          const ax = x - 2.82 + k * 1.37
          l.box(i % 3 ? 0xee984c : 0xffcd6c, ax, y - 0.835, z + 1.71, 0.948, 0.17, 0.093)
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
          c = i % 3 === 0 ? 0x956d58 : 0x805d57
        b.box(c, x, tall / 2 - 4.2, z, 3.68, tall, 3.93)
        if (i % 3) {
          b.box(0x74504c, x, tall - 3.79, z, 1.992, 1.042, 1.97)
        }
        for (let d = 0; d < 14; d++) {
          let off = Math.floor(rSeed(0, 6)) * 0.491 - 1.34,
            yy = -3.87 + Math.floor(rSeed(0, tall / 0.71)) * 0.627
          l.box(d % 4 === 2 ? 0xff8847 : 0xc88960, x + off, yy, z + 1.978, 0.26, 0.106, 0.055)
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
        b.box(0x695654, x, -3.41, z, 11.84, 1.688, 5.81)
        b.box(0xaa724e, x, -2.536, z + 2.88, 11.796, 0.42, 0.61)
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
            const k = x + 2.391 * j
            b.box(i % 3 ? 0xecdbba : 0xb44e2d, k, -1.413, z, 3.876, 2.068, 2.38)
            b.box(0xe4a664, k, -0.347, z + 1.14, 3.876, 0.064, 0.131)
            for (let n = 0; n < 5; n++)
              b.box(0x684835, k - 1.576 + n * 0.767, -1.402, z + 1.201, 0.117, 1.95, 0.087)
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
      b.box(0x79584b, 0, -0.39, z, 137, 0.47, 4.67)
      b.box(0x523d39, 0, -0.87, z, 138, 0.719, 3.65)
      for (const side of sides) {
        b.box(z ? 0xb94322 : 0xd9904f, 0, -0.368, z + 2.152 * side, 137, 0.471, 0.231)
        b.box(0x664941, 0, 0.053, z + 0.962 * side, 137, 0.19, 0.19)
        b.box(0xf0cd94, 0, 0.158, z + 0.962 * side, 137, 0.067, 0.15)
        b.box(z ? 0x9c3920 : 0xf6e4c6, 0, -0.126, z + 1.748 * side, 137, 0.185, 0.618)
        b.box(0xef9e33, 0, -0.016, z + 1.663 * side, 137, 0.023, 0.074)
        l.box(z === 0 ? 0xfff1c5 : 0xff5342, 0, -0.465, z + 2.297 * side, 137, 0.077, 0.053)
        for (let ix of [0, 1]) b.box(0xb97749, 0, 0.081 + ix * 0.24, z + side * 2.28, 137, 0.064, 0.097)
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
          b.box(i % 2 ? 0x714233 : 0x694432, x, -0.081, z, 0.385, 0.126, 2.739)
          for (const s of sides) {
            b.box(0x59433d, x, -0.006, z + s * 0.966, 0.267, 0.084, 0.389)
            b.box(0xb35b39, x, -0.023, z + s * 1.906, 0.468, 0.018, 0.152, 0, 0.21)
            if (!(i % 3)) {
              b.box(0x714a35, x, 0.058, z + s * 2.253, 0.081, 0.709, 0.136)
              const c = z ? 0xfe5d38 : 0xffefbc
              if (i % 6 === 0) {
                l.box(c, x, 0.421, z + s * 2.251, 0.212, 0.099, 0.169)
                l.box(i % 12 === 0 ? 0xffcd77 : c, x, 0.004, z + s * 2.011, 2.888, 0.034, 0.069)
              }
            }
          }
        }
        for (let i = 0; i < 5; i++) {
          const x = i * 6 - 15
          b.box(0x57423d, x, -2.624, z, 1.524, 4.703, 3.53)
          b.box(0x4d4740, x, -1.495, z, 2.405, 0.557, 4.575)
          b.box(0x854936, x, -1.846, z, 1.019, 0.194, 4.713)
          for (const s of sides) {
            b.bar(0x565044, x, -3.789, z + s * 1.86, x + 3, -0.981, z + s * 1.86, 0.233)
            b.bar(0x865b46, x, -0.981, z + s * 1.86, x + 3, -3.789, z + s * 1.86, 0.233)
            l.box(z ? 0x87232b : 0xffd384, x, -1.412, z + s * 2.328, 0.965, 0.159, 0.051)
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
