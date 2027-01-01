import { T, PI, TAU, Batch, vec, group, glow, random, mix, clamp, softwareRendering } from '../scene.js'
import { passengers } from '../fleetCast.js'
import { postcard } from './framing.js'
import { portraitMark } from './portrait.js'
import { fleetModel } from '../arena/convoy.js'
import { disposeCar } from '../fleetModels.js'
import { passengerModel, animatePerson } from '../fleetDolls.js'
import { flexMain } from '../arena/models.js'
import { updateStock, releaseStock } from '../foundry.js'
import { Finish } from '../optics/finish.js'
import { gradeFor, screenScale, setupShadows } from '../optics/grades.js'
import { deviceDetail } from '../graphics.js'

// The platform, skyline and rolling track live in the station's WebGL
// context. The selected cars and both platform staff come from FleetSlot.
export function createDepot(el, film, s, focus = 0) {
  const low = softwareRendering()
  let detail = deviceDetail()
  const soft = matchMedia('(prefers-reduced-motion: reduce)').matches
  let grade = gradeFor(detail)
  const renderer = new T.WebGLRenderer({
    canvas: el,
    antialias: !low,
    powerPreference: 'high-performance',
    alpha: false,
  })
  renderer.setClearColor(0x383952)
  const rand = random(99202),
    sides = [-1, 1]
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.12, 160)
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  scene.fog = new T.FogExp2(0x987f9b, 0.023)
  const ambient = new T.HemisphereLight(0xcddfff, 0xc18373, 1.24)
  const sun = new T.DirectionalLight(0xffd39c, 2.95)
  sun.position.set(-5, 10, 6.8)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.1, far: 38 })
  sun.shadow.normalBias = 0.025
  sun.shadow.bias = -0.00024
  sun.shadow.radius = 2
  const rim = new T.DirectionalLight(0x8bdfff, 1.65)
  rim.position.set(4, 5, -8)
  scene.add(ambient, sun, sun.target, rim)
  const point = (hex, p, intensity, reach, decay = 2) => {
    const l = new T.PointLight(hex, intensity, reach, decay)
    l.position.set(...p)
    scene.add(l)
    return l
  }
  const bright = point(0xffad40, [4.17, 2.45, 3.0], 18, 7)
  const gold = point(0xff9b35, [-4, 3, -4], 50, 11)
  const blue = point(0x3dbbff, [-6, 3, 1], 26, 9)
  const back = point(0xff8138, [-17, 4, -3], 155, 18)
  const steel = new T.MeshPhongMaterial({
    color: 0xffffff,
    vertexColors: true,
    specular: 0x252335,
    shininess: 34,
  })
  const paint = new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x4c4b50 })
  const pure = new T.MeshBasicMaterial({ vertexColors: true })
  function lacquer(root, mat) {
    root.traverse((mesh) => {
      if (!mesh.isMesh || mesh.material.transparent) return
      if (mesh.material.isMeshLambertMaterial) mesh.material = mat
      if (mesh.material === mat) mesh.receiveShadow = mesh.castShadow = true
    })
  }
  function put(root, b, l, mat = steel, shadow = true) {
    if (b?.p.length) {
      const solid = b.build(mat)
      solid.receiveShadow = true
      solid.castShadow = shadow
      root.add(solid)
    }
    if (l?.p.length) root.add(l.build(pure))
  }
  const stations = group(scene),
    platform = group(stations),
    slab = group(stations)
  const drones = [],
    lamps = [],
    arches = [],
    motes = [],
    steam = []

  const floors = []
  const finish = new Finish(renderer, 'yard', floors)
  const train = group(scene)
  let cannon
  const trackX = (i) => (i ? -5.1 - 4.56 * (i - 1) : 0)
  const modelKey = (fleet, c) =>
    JSON.stringify([
      c.lv,
      c.mounts,
      fleet.engineering.refits[c.id],
      c.id === 'engine'
        ? [fleet.arena.owned.head, fleet.arena.engines[fleet.arena.owned.head], fleet.charm]
        : null,
      c.mounts.map(({ gun }, i) => [fleet.lab[gun], fleet.hunt.rigs[c.id + '-' + i]]),
    ])
  function addCar(fleet, c, i) {
    const x = trackX(i)
    const model = fleetModel(train, fleet, c, x)
    if (!i) cannon = model.main
    else {
      for (const [j, t] of Array.from(model.towers.values()).entries()) {
        t.yaw.rotation.y = [-0.27, -0.42, 0.3, 0.4][j % 4]
        t.pitch.rotation.z = 0.112
      }
      lacquer(model.root, paint)
    }
    return { x, key: modelKey(fleet, c), id: c.id, root: model.root }
  }
  let models = s.cars.map((c, i) => addCar(s, c, i))
  // Rearranging the train is common on a phone. Keep the station, all
  // unmodified meshes, the GPU programs and the current camera in place.
  function refit(fleet, index) {
    const previous = new Map(models.map((m) => [m.id, m]))
    const next = fleet.cars.map((c, i) => {
      const old = previous.get(c.id)
      if (!old || old.key !== modelKey(fleet, c)) return addCar(fleet, c, i)
      previous.delete(c.id)
      old.x = trackX(i)
      old.root.position.x = old.x
      return old
    })
    for (const model of previous.values()) disposeCar(model)
    finish.mirror?.invalidate()
    models = next
    focus = index
    renderer.shadowMap.needsUpdate = true
  }
  const guides = []
  function mini(id, action, x, z, size, rot) {
    const obj = passengerModel(stations, id, action)
    obj.root.position.set(x, portraitMark.floor, z)
    obj.root.scale.setScalar(size)
    obj.home = x
    obj.baseY = portraitMark.floor
    obj.root.rotation.y = rot
    return obj
  }

  const captain = s.cars[0].work ?? 0
  const attendant =
    s.cars
      .slice(1)
      .map((c) => c.work)
      .find((id) => id !== null && id !== captain) ?? (captain === 1 ? 0 : 1)
  const visiting = (id) =>
    mini(id, 'hello', portraitMark.target[0], portraitMark.target[2], portraitMark.scale, 1.105)
  let jo = visiting(captain)
  guides.push(jo, mini(attendant, 'fix', -0.59, 3.62, 0.746, 1.235))
  jo.hello = 1.5
  function building() {
    const b = new Batch(),
      l = new Batch()
    b.box(0x484459, 0, -0.25, 0, 156, 0.31, 33)
    for (const s of sides) {
      b.box(0x898797, 0, 0.119, s * 0.984, 156, 0.076, 0.116)
      b.box(0x423344, 0, 0.074, s * 0.984, 156, 0.097, 0.147)
      b.box(0x54536a, 0, 0.06, s * 5.65, 156, 0.66, 8.05)
      b.box(0xfdb83d, 0, 0.391, s * 1.877, 142, 0.017, 0.096)
      b.box(0x2b2637, 0, 0.114, s * 1.56, 148, 0.48, 0.13)
      b.box(0xffb643, 0, 0.362, s * 1.559, 148, 0.082, 0.14)
      for (let k = -35; k < 35; k++) {
        b.box(0x211a28, k * 0.63, 0.367, 1.55 * s, 0.275, 0.09, 0.153, 0, 0.49)
        b.box(k % 2 ? 0x49313c : 0x3a2a39, k * 0.72, -0.01, 0, 0.31, 0.153, 2.79)
        b.box(0x262330, k * 0.72, 0.069, s * 0.98, 0.189, 0.125, 0.328)
      }
    }
    put(slab, b, l, steel, false)
  }
  function skyDeck() {
    const sky = new T.Mesh(
      new T.SphereGeometry(115, 36, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { sunray: { value: vec(-1, 0.079, -0.342).normalize() } },
        vertexShader: `varying vec3 world;void main(){world=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec3 world;uniform vec3 sunray;
  void main(){
    vec3 ray=normalize(world);float h=max(.0,ray.y);
    float a=length(ray-sunray);
    vec3 c=mix(vec3(1.,.485,.242),vec3(.87,.225,.143),smoothstep(0.,.115,h));
    c=mix(c,vec3(.365,.22,.41),smoothstep(.03,.223,h));
    c=mix(c,vec3(.075,.146,.358),smoothstep(.117,.32,h));
    c=mix(c,vec3(.01,.025,.114),smoothstep(.32,.543,h));
    c+=vec3(1.0,.49,.136)*(.38*exp(-a*3.7)+1.16*exp(-a*19.)+1.91*(1.-smoothstep(.027,.029,a)));
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }`,
      }),
    )
    sky.frustumCulled = false
    scene.add(sky)
    const city = new Batch(),
      lights = new Batch(),
      haze = new T.MeshBasicMaterial({ vertexColors: true, fog: false })
    for (let i = 0; i < 2; i++)
      for (let j = -18; j < 39; j++) {
        const z = -j * 1.64 + rand(-0.5, 0.5),
          x = -54 + i * 19 + rand(-4, 4)
        const gap = Math.abs(z / x - 0.45)
        const h = rand(1.4, 6) + Math.min(4, gap * 7) - i * 1.8
        const c = i ? 0x45334b : 0x6d4759
        city.box(c, x, h / 2, z, rand(1.5, 3.8), h, rand(1.15, 3.6))
        if (j % 2 === 1) city.box(c, x, h + 0.34, z, 1.34, 0.91, 1.19)
        if (!(j % 4)) {
          city.cyl(c, x, h + 0.78, z, 0.168, 0.35, 3.3, 6)
          lights.cyl(0xff753d, x, h + 2.38, z, 0.11, 0.12, 0.14)
        }
        for (let q = 0; q < 5; q++)
          lights.box(
            0xffc068,
            x + 1.83,
            h - rand(0.48, 2.8),
            z + rand(-0.68, 0.62),
            0.042,
            0.144,
            rand(0.14, 0.455),
          )
      }
    for (let j = -6; j <= 3; j++) {
      const x = -29 + rand(-2, 2),
        z = j * 3.3
      if (j === -3 || j === -4) continue
      city.box(0x1b293e, x, 0.31, z, 3.67, 2.95, 3.59)
      const h = rand(3.7, 8.5)
      city.cyl(0x302940, x, h * 0.5, z, 0.33, 0.78, h, 8)
      city.cyl(0x46283a, x, h - 0.235, z, 0.465, 0.466, 0.31, 8)
      city.cyl(0x9c5250, x, h - 0.8, z, 0.424, 0.47, 0.34, 8)
      for (const s of sides) lights.box(0xffc379, x + 1.85, 0.75, z + 0.45 * s, 0.02, 0.31, 0.58)
    }
    for (const [px, pz, py] of [
      [-29, -0.6, 9.9],
      [-32, -18, 7.7],
      [-42, -20, 7.75],
    ]) {
      const c = 0x232838
      for (const s of sides) {
        city.bar(c, px, 0, pz + 1.43 * s, px, py, pz + 0.17 * s, 0.103)
        for (let j = 0; j < 5; j++)
          city.bar(
            c,
            px,
            (py * j) / 5,
            pz + (1.43 - 0.24 * j) * s,
            px,
            (py * (j + 1)) / 5,
            pz - (1.17 - 0.24 * j) * s,
            0.065,
          )
        city.bar(c, px, py - 1.75, pz + 2.23 * s, px, py - 2.55, pz + 0.39 * s, 0.084)
        for (let j = 0; j < 17; j++) {
          const a = j / 17,
            b = (j + 1) / 17
          city.bar(
            c,
            px,
            py - 1.73 - 4 * Math.sin(PI * a),
            pz + 2.19 * s - 23 * a,
            px,
            py - 1.73 - 4 * Math.sin(PI * b),
            pz + 2.19 * s - 23 * b,
            0.042,
          )
        }
      }
      city.box(c, px, py - 1.73, pz, 0.38, 0.182, 4.75)
      city.box(c, px, py - 0.5, pz, 0.28, 0.13, 3.67)
      lights.box(0xff7153, px, py + 0.25, pz, 0.21, 0.22, 0.21)
      glow(stations, 0xff6041, px, py + 0.25, pz, 0.98, 0.85)
    }
    put(stations, city, lights, haze, false)
    const sunSprite = glow(stations, 0xff9742, -24, 3.86, -8.85, 12, 0.65)
    sunSprite.material.fog = false
  }
  function archHall() {
    const c = 0x25354b,
      rail = 0x435368,
      red = 0x8c4035,
      rust = 0x562c28,
      light = 0xab6946,
      ink = 0x171e2d
    const b = new Batch(),
      l = new Batch()
    const fx = [-22.4, -16.5, -10.6, -4.7, 1.2]
    for (let k = 0; k < fx.length; k++) {
      let x = fx[k]
      for (const s of sides) {
        const side = group(stations)
        side.userData.x = x
        if (s > 0) arches.push(side)
        const b = new Batch(),
          l = new Batch()
        const z = s * 5.8
        b.box(rust, x, 2.95, z, 0.58, 5.75, 0.447)
        for (const j of sides) b.box(red, x + j * 0.256, 2.96, z, 0.1, 5.8, 0.64)
        b.box(ink, x, 0.862, z, 0.87, 1.2, 0.92)
        b.box(rail, x, 1.387, z, 0.786, 0.131, 0.855)
        b.box(light, x, 1.48, z, 0.812, 0.105, 0.768)
        b.box(c, x, 5.412, z, 0.937, 0.28, 0.892)
        for (let u = 0; u < 4; u++) {
          const y = 1.73 + u * 0.97
          b.box(light, x, y, z - 0.24 * s, 0.54, 0.078, 0.16)
          for (const j of sides)
            b.cyl(0xf3ad5f, x + 0.144 * j, y, z - 0.329 * s, 0.037, 0.035, 0.04, 6, 0, 0, PI / 2)
        }
        b.bar(red, x, 4.6, z, x, 6.62, 3.12 * s, 0.262, 0.36)
        b.bar(ink, x + 0.09, 4.35, z, x + 0.09, 6.5, 3.047 * s, 0.19, 0.15)
        b.box(c, x, 5.72, z, 1.36, 0.58, 0.88)
        b.box(0xba6141, x, 5.82, z - 0.41 * s, 1.27, 0.19, 0.18)
        if (k < fx.length - 1) {
          const xm = x + 2.95,
            w = 5.91
          b.box(c, xm, 5.37, z, w, 0.24, 0.39)
          b.box(red, xm, 6.5, z, w, 0.25, 0.48)
          b.box(rust, xm, 6.7, z, w, 0.084, 0.63)
          b.bar(rust, x, 4.05, z, x + 1.53, 5.43, z, 0.17)
          b.bar(rust, x + 4.45, 5.43, z, x + 5.91, 4.05, z, 0.17)
          for (let u = 0; u <= 6; u++)
            b.bar(
              rail,
              x + u * 0.843,
              5.41 + (u % 2) * 1.04,
              z,
              x + (u + 1) * 0.843,
              6.45 - (u % 2) * 1.04,
              z,
              0.137,
            )
          for (let j of [-1, 1])
            b.tube(
              rail,
              x + 0.06,
              4.6,
              z + (j * 0.64 + s * 0.61),
              x + 5.92,
              4.6,
              z + (j * 0.64 + s * 0.61),
              0.087,
            )
          b.box(ink, xm, 1.39, z + s * 1.94, w, 2.65, 0.38)
          for (let v = 0; v < 4; v++) {
            b.box(0x344555, xm, 2.82 + 0.86 * v, z + s * 1.94, w, 0.124, 0.395)
            for (let j = 0; j < 5; j++) {
              b.box(c, x + 0.55 + j * 1.18, 4.12, z + s * 1.94, 0.097, 3.85, 0.418)
              if (rand() < 0.63)
                l.box(
                  rand() > 0.27 ? 0xea9259 : 0x8fbdde,
                  x + 0.56 + j * 1.18,
                  3.24 + 0.855 * v,
                  z + s * 1.94,
                  1.128,
                  0.75,
                  0.04,
                )
            }
          }
        }
        let zo = 5.8 * s,
          yo = 5.79
        const bb = b,
          ll = l
        {
          const topB = new Batch(),
            topL = new Batch()
          for (let i = 1; i <= 10; i++) {
            const a = (i * PI) / 20
            const b = s > 0 && i >= 7 ? topB : bb,
              l = s > 0 && i >= 7 ? topL : ll
            const zn = 5.8 * s * Math.cos(a),
              yn = 5.79 + Math.sin(a) * 3.23
            b.bar(rust, x, yo, zo, x, yn, zn, 0.255, 0.44)
            b.bar(red, x + 0.12, yo - 0.235, zo * 0.965, x + 0.12, yn - 0.235, zn * 0.965, 0.09, 0.135)
            b.bar(rail, x, yo + 0.726, zo * 1.024, x, yn + 0.726, zn * 1.024, 0.24, 0.185)
            b.bar(red, x, yo + (i % 2) * 0.72, zo, x, yn + (1 - (i % 2)) * 0.72, zn, 0.125)
            if (k < fx.length - 1 && (i % 2 === 1 || i === 10))
              b.box(c, x + 2.95, yn + 0.5, zn, 5.98, 0.225, 0.225)
            if (i === 5 || i === 8) l.box(0xfad58e, x + 0.18, yn - 0.286, zn * 0.971, 0.193, 0.08, 0.099)
            zo = zn
            yo = yn
          }
          put(stations, topB, topL, steel, false)
        }
        put(side, b, l, steel, false)
        if (k !== 2 || s < 0) lamp(x, z - s * 0.54, 3.29 + ((k + 1) % 3) * 0.48, 0.93, side)
      }
      if (k === 2 || k === 0) lamp(x, k === 2 ? -2.05 : 0.5, k === 2 ? 7.92 : 6.8, k === 2 ? 1.43 : 0.84)
    }
    for (const s of [-1]) {
      const z = 5.76 * s
      b.box(0x181e32, -7.6, 2.1, z, -1 + 31, 0.12, 0.183)
      for (let i = 0; i < 24; i++) {
        const x = -22 + i * 1.21
        b.box(0x574250, x, 1.37, z, 0.099, 1.56, 0.141)
        if (i % 3 === 0) l.box(0xffb155, x, 1.91, z, 0.13, 0.22, 0.23)
      }
    }
    put(stations, b, l, steel, false)
  }
  function lamp(x, z, y, k, parent = stations) {
    const b = new Batch(),
      l = new Batch()
    b.tube(0x293047, x, y, z, x, 8.91, z, 0.041 * k)
    b.cyl(0x28202a, x, y + 0.15 * k, z, 0.134 * k, 0.196 * k, 0.36 * k)
    b.cyl(0x95412a, x, y - 0.02 * k, z, 0.19 * k, 0.484 * k, 0.203 * k, 14)
    b.cyl(0xffbb57, x, y - 0.12 * k, z, 0.473 * k, 0.498 * k, 0.08 * k, 14)
    l.cyl(0xffe19a, x, y - 0.158 * k, z, 0.394 * k, 0.408 * k, 0.079 * k, 14)
    l.ball(0xfff6b6, x, y - 0.212 * k, z, 0.196 * k, 0.154 * k, 0.196 * k)
    put(parent, b, l, steel, false)
    lamps.push(glow(parent, 0xff9448, x, y - 0.32 * k, z, k * 3.14, 0.57))
    const cone = new T.Mesh(
      new T.CylinderGeometry(0.454 * k, 1.94 * k, 3.25 * k, 20, 1, true),
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
        fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.98,.56,.207,v.y*v.y*.143);}`,
      }),
    )
    cone.position.set(x, y - 1.78 * k, z)
    parent.add(cone)
  }

  function canvasMat(w, h, paint) {
    const c = document.createElement('canvas')
    c.width = w
    c.height = h
    paint(c.getContext('2d'), w, h)
    const map = new T.CanvasTexture(c)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return map
  }
  function deckPlane(p, mat, x, y, z, w, d) {
    const plank = new T.Mesh(new T.PlaneGeometry(w, d), mat)
    plank.position.set(x, y, z)
    plank.rotation.x = -PI / 2
    plank.receiveShadow = true
    p.add(plank)
    return plank
  }
  function platformKit() {
    const pad = canvasMat(1024, 1024, (c, w, h) => {
      c.fillStyle = '#484253'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) {
          const x = i * 256,
            y = j * 256,
            k = rand(0, 14) | 0
          c.fillStyle = '#898090'
          c.fillRect(x + 1, y + 2, 253, 253)
          c.fillStyle = 'rgb(' + (101 + k) + ',' + (90 + k) + ',' + (102 + k) + ')'
          c.fillRect(x + 1, y + 2, 251, 251)
          for (const a of [9, 245])
            for (const b of [9, 245]) {
              c.fillStyle = '#50455a'
              c.fillRect(x + a, y + b, 5, 4)
              c.fillStyle = '#8d8391'
              c.fillRect(x + a + 1, y + b + 1, 3, 2)
            }
        }
      for (let i = 0; i < 45000; i++) {
        c.fillStyle = rand() > 0.5 ? '#140d2519' : '#ffddd513'
        c.fillRect(rand(0, w), rand(0, h), rand(0.5, 4.5), rand(0.5, 3.2))
      }
      for (let i = 0; i < 164; i++) {
        let x = rand(0, w),
          y = rand(0, h)
        c.strokeStyle = '#322c3e24'
        c.beginPath()
        c.moveTo(x, y)
        c.lineTo(x + rand(-40, 40), y + rand(-33, 33))
        c.stroke()
      }
    })
    pad.wrapS = pad.wrapT = T.RepeatWrapping
    pad.repeat.set(7, 1)
    const rug = new T.MeshPhongMaterial({ color: 0xfbf3ff, map: pad, specular: 0x271928, shininess: 12 })
    const gradient = canvasMat(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [at, a] of [
        [0, 1],
        [0.13, 0.97],
        [0.38, 0.64],
        [0.68, 0.21],
        [0.96, 0.005],
        [1, 0],
      ])
        g.addColorStop(at, 'rgba(255,255,255,' + a + ')')
      c.fillStyle = g
      c.fillRect(0, 0, 128, 128)
    })
    const halo = (x, z, w, d, c, o, y = 0.402, parent = stations) => {
      const mat = new T.MeshBasicMaterial({
        map: gradient,
        color: c,
        transparent: true,
        depthWrite: false,
        opacity: o,
        blending: c === 0x130e1e ? T.NormalBlending : T.AdditiveBlending,
      })
      const a = deckPlane(parent, mat, x, y, z, w, d)
      a.receiveShadow = false
      return a
    }
    for (const s of sides) {
      floors.push(deckPlane(platform, rug, -4, 0.394, s * 5.66, 56, 8))
      halo(-6, s * 1.49, 30, 1.36, 0x130e1e, 0.66)
      halo(3.9, s * 1.07, 5.8, 2.48, 0xffab47, 0.53, 0.169, train)
      halo(-2.5, s * 1.46, 7.6, 1.61, 0x38cfff, 0.16, 0.405, train)
    }
    for (const m of guides) m.contact = halo(m.home, m.root.position.z, 1.35, 0.914, 0x130e1e, 0.67)
    const b = new Batch(),
      l = new Batch(),
      ink = 0x152032,
      slate = 0x36465a,
      brass = 0xd78a3a
    for (const s of sides) {
      for (let i = -32; i <= 22; i++) {
        b.box(0xe89637, i * 0.75, 0.401, s * 2.04, 0.437, 0.012, 0.128)
        b.box(0x413342, i * 0.75, 0.399, s * 4.38, 0.667, 0.016, 0.203)
        for (let t = 0; t < 3; t++)
          b.box(0x776066, i * 0.75 - 0.261 + t * 0.244, 0.415, s * 4.38, 0.066, 0.023, 0.257)
      }
    }
    for (let i = -32; i < 32; i++)
      for (const s of sides) {
        const x = i * 0.72
        b.box(0xc7b89e, x, 0.064, s * 1.26, 0.123, 0.098, 0.124)
        b.box(0x6a5d60, x, 0.052, s * 0.46, 0.23, 0.032, 0.45)
      }
    for (const s of sides)
      for (const x of [-16.5, -10.6, -4.7, 1.2]) halo(x, s * 4.93, 4.4, 4.99, 0xff7734, 0.44)
    const post = (x, z, h, k) => {
      b.box(ink, x, 0.48, z, 0.336, 0.15, 0.336)
      b.cyl(slate, x, 0.5 + h * 0.5, z, 0.067, 0.105, h)
      b.cyl(ink, x, 0.48 + h, z, 0.154, 0.16, 0.061)
      if (!k) return
      const y = 0.89 + h
      b.tube(ink, x, y - 0.57, z, x, y + 0.27, z, 0.051)
      b.cyl(brass, x, y + 0.34, z, 0.068, 0.192, 0.141)
      b.cyl(slate, x, y + 0.229, z, 0.223, 0.24, 0.08)
      l.cyl(0xffca41, x, y, z, 0.176, 0.19, 0.426, 12)
      l.cyl(0xfff3a0, x, y + 0.03, z, 0.182, 0.195, 0.241, 12)
      b.cyl(brass, x, y - 0.239, z, 0.222, 0.214, 0.099)
      b.cyl(ink, x, y - 0.301, z, 0.22, 0.154, 0.091)
      for (const s of sides)
        for (const j of sides) b.cyl(0x84412e, x + 0.143 * s, y, z + 0.139 * j, 0.016, 0.015, 0.41)
      lamps.push(glow(stations, 0xff8b27, x, y, z, 1.88, 0.87))
      halo(x, z, 4.72, 3.15, 0xff912f, 0.5)
    }
    for (const [x, z, len, h] of [
      [4.44, 3.3, 2.36, 0.822],
      [-3.94, 4.57, 1.32, 0.75],
      [3.88, -3.89, 1.81, 0.77],
      [-13.9, 4.55, 1.38, 0.84],
    ]) {
      post(x, z, h, true)
      post(x, z + len, h, false)
      post(x, z + len * 0.52, h, false)
      for (const y of [0.47 + h, 0.598 + h * 0.36]) b.tube(0xc88035, x, y, z, x, y, z + len, 0.052, 0.051, 10)
    }
    function caseBox(x, y, z, k, col) {
      const w = 1.12 * k,
        h = 0.85 * k,
        d = 0.96 * k
      b.box(col, x, y + h / 2, z, w, h, d)
      b.box(slate, x, y + h * 0.44, z, w * 1.01, h * 0.14, d * 1.026)
      b.box(ink, x, y + h * 0.82, z, w * 1.02, h * 0.07, d * 1.06)
      for (const s of sides) {
        b.box(brass, x, y + h * 0.86, z + s * 0.335 * k, w * 1.067, h * 0.37, 0.132 * k)
        b.box(ink, x + s * 0.483 * k, y + h * 0.5, z, 0.119 * k, h * 1.042, d * 1.05)
        b.box(slate, x + s * 0.464 * k, y + h * 0.85, z, 0.216 * k, h * 0.25, d * 1.087)
        l.box(0xffd682, x + w * 0.525, y + 0.48 * h, z + s * 0.115 * k, 0.015 * k, 0.176 * k, 0.096 * k)
      }
      halo(x, z, w * 1.98, d * 1.92, 0x130e1e, 0.73)
    }
    for (const [x, z, k] of [
      [-2.84, 4.8, 1.2],
      [-4.15, 4.12, 0.92],
      [6.25, 4.9, 1.17],
      [-9.1, 3.98, 0.97],
      [-18.65, 3.41, 1.3],
      [0.1, -3.79, 0.92],
      [-1.16, -3.56, 0.8],
      [-8.1, -4.3, 1.2],
      [4.2, -4.7, 1],
    ]) {
      caseBox(x, 0.4, z, k, 0x6c5862)
      if (k > 1) caseBox(x, 0.4 + 0.9 * k, z + 0.065, k * 0.73, 0x415067)
    }
    for (const [x, z] of [
      // Leave the lower-left edge of the portrait clear of swinging hems.
      [0.91, 3.965],
      [-10, 3.9],
    ]) {
      b.box(0x992537, x, 0.54, z, 0.59, 0.29, 0.93)
      b.box(0x301d37, x, 0.699, z, 0.48, 0.042, 0.85)
      b.box(0xb33930, x - 0.357, 0.89, z, 0.077, 0.487, 0.942, 0.229)
      b.box(0x34283f, x - 0.324, 0.91, z, 0.084, 0.325, 0.78, 0.229)
      for (const s of sides) {
        b.box(brass, x + 0.307, 0.603, z + 0.274 * s, 0.042, 0.14, 0.108)
        b.tube(0xb0cbda, x, 0.736, z + 0.167 * s, x + 0.48, 0.879, z + 0.249 * s, 0.048)
        b.cyl(0xd1deea, x + 0.493, 0.88, z + 0.257 * s, 0.086, 0.086, 0.044, 8)
        b.cyl(ink, x + 0.493, 0.898, z + 0.257 * s, 0.049, 0.049, 0.023, 6)
      }
      halo(x, z, 1.28, 1.47, 0x130e1e, 0.81)
    }
    for (const [x, z] of [
      [-3.1, -3.96],
      [-13.4, -4.1],
    ]) {
      for (const s of sides) b.tube(ink, x, 7.45, z + 0.185 * s, x, 4.71, z + 0.185 * s, 0.027)
      b.box(0xf3a72e, x, 4.66, z, 0.465, 0.683, 0.782)
      for (let i = 0; i < 3; i++)
        b.box(0x4d2c2b, x + 0.24, 4.67, z - 0.232 + i * 0.23, 0.038, 0.595, 0.114, 0, 0, 0.36)
      b.tube(ink, x, 4.4, z, x, 4.15, z, 0.06)
      for (let i = 0; i < 10; i++) {
        let a = i * 0.501
        b.bar(
          brass,
          x,
          3.953 + Math.cos(a) * 0.21,
          z + Math.sin(a) * 0.185,
          x,
          3.953 + Math.cos(a + 0.51) * 0.21,
          z + Math.sin(a + 0.51) * 0.185,
          0.085,
        )
      }
    }
    put(platform, b, l, steel, false)
    for (let k = 0; k < 11; k++) {
      const f = glow(
        stations,
        0xffe494,
        rand(-14, 4),
        rand(0.6, 5.7),
        rand(-3.3, 4.57),
        rand(0.035, 0.124),
        0.83,
      )
      motes.push([f, f.position.clone(), rand(0.22, 0.68)])
    }
    const foam = canvasMat(96, 96, (c) => {
      const g = c.createRadialGradient(48, 48, 0, 48, 48, 47)
      g.addColorStop(0, '#ffe6d9eb')
      g.addColorStop(0.41, '#fffefa8d')
      g.addColorStop(1, '#ffffff00')
      c.fillStyle = g
      c.fillRect(0, 0, 96, 96)
    })
    for (let n = 0; n < 9; n++) {
      const f = new T.Sprite(
        new T.SpriteMaterial({ transparent: true, opacity: 0.18, map: foam, depthWrite: false }),
      )
      train.add(f)
      steam.push([f, n % 3, rand(), rand(-0.27, 0.17)])
    }
    function scout() {
      const p = group(stations),
        b = new Batch(),
        l = new Batch()
      b.ball(0xf18225, 0, 0, 0, 0.32, 0.275, 0.344)
      b.cyl(ink, 0.239, 0, 0, 0.23, 0.265, 0.123, 12, PI / 2)
      b.cyl(0x333446, 0.299, 0, 0, 0.217, 0.174, 0.069, 12, PI / 2)
      for (const s of sides) {
        b.tube(slate, -0.07, 0.08, 0.085 * s, -0.08, 0.165, 0.453 * s, 0.047)
        b.cyl(0xe7952b, -0.08, 0.173, 0.475 * s, 0.245, 0.24, 0.115, 12)
        l.cyl(0x70ecff, -0.08, 0.107, 0.475 * s, 0.22, 0.202, 0.025, 12)
        l.ball(0x5ef8ff, 0.351, 0.027, 0.084 * s, 0.02, 0.06, 0.028)
        b.tube(slate, 0.028, -0.19, s * 0.095, 0.086, -0.341, s * 0.157, 0.038)
      }
      b.tube(ink, -0.11, 0.19, 0.04, -0.148, 0.409, 0.04, 0.026)
      l.ball(0xffdf67, -0.15, 0.426, 0.04, 0.055, 0.052, 0.055)
      put(p, b, l, paint)
      p.position.set(2.31, 4.955, -1.52)
      p.rotation.y = -0.718
      drones.push(p)
    }
    scout()
  }

  function eastWing() {
    const b = new Batch(),
      l = new Batch(),
      c = 0x19263b,
      blue = 0x34475f,
      orange = 0xed8e3e,
      rust = 0x733c38
    b.box(0x5e485d, 8, -0.609, -32, 128, 0.625, 53.65)
    for (let j = -10; j < 26; j++) {
      const x = j * 2.83,
        z = -14 - (j % 4) * 0.678
      b.box(0x373248, x, 0.656, z, 3.153, 2.13, 2.43)
      b.box(0x6e4b53, x, 1.632, z, 3.05, 0.31, 2.55)
      for (let t = 0; t < 3; t++)
        l.box(0xffbf74, x - 0.856 + t * 0.853, 0.864, z + 1.216, 0.412, 0.366, 0.074)
    }
    for (let i = 0; i < 13; i++) {
      const x = 4.18 + i * 3.45
      b.box(i % 3 === 0 ? 0x453447 : 0x494053, x, 1.063, -9.12, 3.488, 2.71, 1.9)
      b.box(blue, x, 2.48, -8.31, 3.52, 0.154, 0.227)
      for (let j = 0; j < 4; j++) {
        b.box(c, x - 1.2 + j * 0.78, 1.756, -8.14, 0.684, 0.65, 0.069)
        l.box(i % 3 ? 0xffb56b : 0x77deff, x - 1.2 + j * 0.78, 1.754, -8.092, 0.542, 0.473, 0.073)
      }
      b.box(c, x, 0.864, -4.29, 0.084, 1.13, 0.069)
      for (let j = 0; j < 2; j++)
        b.tube(
          j ? orange : 0x5d4151,
          x - 1.84,
          0.75 + j * 0.59,
          -4.25,
          x + 1.84,
          0.75 + j * 0.59,
          -4.25,
          j ? 0.048 : 0.066,
        )
      if (i % 3 === 2) {
        b.cyl(c, x, 1.88, -5.33, 0.061, 0.156, 3.76)
        b.cyl(blue, x, 3.53, -5.33, 0.213, 0.222, 0.15)
        l.cyl(0xffbd60, x, 3.744, -5.33, 0.189, 0.188, 0.35)
        b.cyl(c, x, 3.927, -5.33, 0.123, 0.303, 0.169)
        glow(stations, 0xff8c28, x, 3.66, -5.33, 2.6, 0.58)
      }
    }
    for (let i = 0; i < 36; i++) {
      const x = rand(-7, 54),
        z = rand(-44, -20),
        h = rand(4, 12)
      b.box(i % 2 ? 0x5b3c50 : 0x352f46, x, h * 0.45, z, rand(3, 6), h, rand(1.27, 4.66))
      b.box(0x3a3953, x, h * 0.955, z, 1.87, 1.55, 1.89)
      for (let k = 0; k < 9; k++) {
        l.box(
          i % 5 ? 0xfd9762 : 0xabe8ff,
          x + rand(-1.67, 0.49),
          rand(0.52, h),
          z + 1.941,
          0.343,
          0.166,
          0.096,
        )
      }
      if (i % 4 === 0) {
        b.cyl(rust, x, h + 0.7, z, 0.124, 0.336, 5.81, 7)
        l.ball(0xff6432, x, h + 3.67, z, 0.123, 0.127, 0.12)
      }
    }
    for (let j = 0; j < 13; j++) {
      const z = -j * 3.56 + 8.79,
        x = rand(41, 50),
        h = rand(2.8, 9.61)
      b.rock(0xab6156, x, 1.37, z, 8, h, 7, 0, rand(-0.275, 0.257))
      if (j % 3 === 2) {
        b.box(0x4d3d54, x - 4, 2.4, z, 3.9, 6, 4.61)
        b.cyl(0x682f39, x - 4, 6, z, 0.41, 0.75, 9.22, 7)
      }
    }
    // Keep the signal gantry ahead of the travelling camera until the
    // desert cut. Its crossbar otherwise sweeps over the cab in portrait.
    for (const x of [27.4, 39.8]) {
      for (const s of sides) {
        const z = 4.513 * s
        b.box(0x512d30, x, 3.45, z, 0.378, 7.09, 0.534)
        b.box(c, x, 1.07, z, 0.72, 1.933, 0.843)
        b.bar(rust, x, 4.52, z, x, 6.522, z * 0.45, 0.207)
        for (let i = 0; i < 3; i++) {
          b.box(0xe89c48, x, 4.129 + i * 0.661, z, 0.43, 0.114, 0.574)
        }
      }
      b.box(c, x, 6.446, 0, 0.57, 0.3, 9.75)
      b.box(rust, x, 7.39, 0, 0.411, 0.166, 9.75)
      for (let i = 0; i < 10; i++)
        b.bar(
          blue,
          x,
          6.545 + (i % 2) * 0.79,
          -4.543 + i * 0.909,
          x,
          6.545 + (1 - (i % 2)) * 0.79,
          -4.543 + (i + 1) * 0.909,
          0.14,
        )
      for (const s of sides) {
        b.box(c, x, 6.09, s * 2.201, 0.49, 0.61, 0.83)
        l.cyl(0x79ffe0, x - 0.237, 6.07, s * 2.201, 0.133, 0.14, 0.194, 12, PI / 2)
        glow(stations, 0x33ffbc, x - 0.41, 6.06, s * 2.187, 1.96, 0.72)
      }
    }
    put(stations, b, l, steel, false)
  }

  skyDeck()
  building()
  archHall()
  platformKit()
  eastWing()
  let W = 0,
    H = 0,
    heading = 0,
    pitch = 0,
    zoom = 1,
    clock = 0
  let shot = 0
  const subject = () => (!shot ? focus : shot === 4 ? focus || Math.min(models.length - 1, 1) : 0)
  const baseFocus = () => Math.max(-12, models[subject()].x)
  let followX = baseFocus(),
    aimYaw = 0,
    aimPitch = 0,
    sideView = focus ? 1 : 0
  let elapsed = 0,
    depart = 0,
    runDist = 0,
    fly = false
  const eased = (x) => {
    const a = clamp(x, 0, 1)
    return a * a * (3 - 2 * a)
  }
  function setCars() {
    // Long convoys slide through the same lit portion of the shed.
    train.position.x = baseFocus() - models[subject()].x
    renderer.shadowMap.needsUpdate = true
  }
  setCars()
  function resize() {
    W = Math.max(1, el.clientWidth)
    H = Math.max(1, el.clientHeight)
    camera.aspect = W / H
    renderer.setPixelRatio(screenScale(grade, 'yard', W, H, low, devicePixelRatio))
    renderer.setSize(W, H, false)
  }
  // Shift the projection, not the canvas: pointer picking continues to use
  // the same camera and screen coordinates while the dispatcher is open.
  let clearance = 1
  function frameDispatch(drawer) {
    clearance = 1
    if (!drawer) {
      camera.clearViewOffset()
      return
    }
    const right = drawer.offsetLeft + drawer.offsetWidth
    if (right < W * 0.58) {
      camera.setViewOffset(W, H, -right * 0.42, 0, W, H)
      clearance = 1.13
    } else {
      const overlap = H - drawer.offsetTop
      camera.setViewOffset(W, H, 0, overlap * 0.48, W, H)
      clearance = 1 + (overlap / H) * 0.58
    }
  }
  function cameraPose() {
    const a = W / H,
      narrow = a < 0.86
    let angle = (narrow ? 0.427 : 0.76) + heading
    let elev = (narrow ? 0.362 : 0.365) + pitch
    let d = (narrow ? 13.6 : 14.6) / zoom
    let goal = vec(followX + 0.31, narrow ? 2.91 : 2.26, narrow ? 0.59 : 0.25)
    camera.zoom = zoom
    let half = Math.max((narrow ? 4.12 : 6.8) / a, narrow ? 6.2 : 4.83)
    function shift(x, y, z, Y, E, D, F, t) {
      angle = mix(angle, Y, t)
      elev = mix(elev, E, t)
      d = mix(d, D, t)
      goal.lerp(vec(x, y, z), t)
      half = mix(half, F, t)
    }
    if (sideView > 0.0001)
      shift(
        followX + 0.092,
        2.247,
        0.311,
        (narrow ? 1.041 : 1.257) + heading * 0.41,
        0.306 + pitch,
        13.31,
        Math.max(4.18 / a, 4.536),
        sideView,
      )
    if (depart > 0) {
      shift(
        -0.87,
        2.295,
        0.17,
        (narrow ? 0.673 : 1.069) + aimYaw,
        0.31 + aimPitch,
        14.581,
        Math.max(5.467 / a, 4.83),
        depart,
      )
      if (fly && !soft) angle -= Math.sin(PI * depart) * 0.392
    }

    camera.fov = T.MathUtils.radToDeg(2 * Math.atan((half * clearance) / (d * zoom)))
    camera.position
      .set(Math.cos(elev) * Math.cos(angle), Math.sin(elev), Math.cos(elev) * Math.sin(angle))
      .multiplyScalar(d)
      .add(goal)
    camera.lookAt(goal)
    camera.updateProjectionMatrix()
    for (const a of arches) a.visible = a.userData.x < followX - 10.88
    if (shot) {
      const shift = shot === 4 ? baseFocus() - trackX(1) : 0
      postcard(camera, shot, heading, pitch, zoom, shift, jo.id)
      if (shot === 5) {
        const p = jo.root.position
        const yaw = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + heading
        if (Math.abs(jo.root.rotation.y - yaw) > 0.0001) {
          finish.mirror?.invalidate()
          renderer.shadowMap.needsUpdate = true
        }
        jo.root.rotation.y = yaw
      }
      if (shot === 3)
        for (const person of guides) {
          const pos = person.root.position
          person.root.rotation.y = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z)
        }
    }
    for (const person of guides) {
      const distance = camera.position.distanceTo(person.root.position)
      const prominent = shot === 3 || (shot === 5 && person === jo)
      person.detail(grade.level > 0 && (prominent || (grade.level >= 2 && distance < 8.2)))
    }
  }
  const waste = group(scene)
  const stretches = []
  function buildWaste() {
    const base = new Batch()
    base.box(0x8e544d, 0, -0.533, 0, 140, 0.621, 142)
    base.box(0x645060, 0, -0.26, 0, 125, 0.25, 3.53)
    for (const j of sides) {
      base.box(0xbeb1a2, 0, 0.113, j * 0.984, 124, 0.091, 0.116)
      base.box(0x443245, 0, 0.044, j * 0.984, 124, 0.124, 0.164)
    }
    put(waste, base, null, steel, false)
    for (let i = 0; i < 3; i++) {
      const chunk = group(waste),
        b = new Batch(),
        l = new Batch()
      for (let k = 0; k < 36; k++) {
        b.box(k % 2 ? 0x503643 : 0x38283b, -12.96 + 0.72 * k, -0.027, 0, 0.31, 0.178, 2.8)
        for (const s of sides) {
          const x = -12.94 + k * 0.72
          b.box(0x463446, x, 0.077, s * 0.995, 0.118, 0.09, 0.366)
          if (k % 6 === 0) b.box(0xa45832, x, -0.171, s * 1.856, 0.83, 0.12, 0.32)
          const h = rand(0.17, 0.81)
          b.rock(
            k % 3 ? 0xc78255 : 0x5e4555,
            x,
            -0.145,
            s * rand(2.36, 11.29),
            h * 1.43,
            h,
            rand(0.29, 0.96),
            rand(-1, 1),
            rand(-1, 1),
          )
          if (k % 4 === 1) {
            let z = s * rand(2.86, 12.1)
            for (let q = -1; q <= 1; q++)
              b.box(0xf0bb59, x, -0.053, z, 0.042, rand(0.32, 0.89), 0.154, q * 0.39, rand(-1, 1))
          }
          if (k % 5 === 0) {
            const z = rand(17, 44) * s,
              h = rand(2, 14)
            b.rock(k % 2 ? 0xa85543 : 0xae6b5b, x, h * 0.24, z, 9.22, h, 7.5, rand(-0.26, 0.31))
            b.cyl(0xaf6151, x, 0.29, z, rand(1.53, 4.4), rand(4.51, 7.55), h, 6)
          }
        }
      }
      for (const x of [-9.7, 3.26]) {
        b.tube(0x482f39, x, -0.22, -5.92, x + 0.23, 6.7, -5.92, 0.182, 0.104)
        b.box(0x6c4041, x + 0.19, 5.771, -5.92, 0.195, 0.18, 2.45)
        b.box(0xdb863a, x, 1.57, -5.92, 0.36, 0.36, 0.34)
        for (const s of sides) {
          const z = -5.92 + 0.99 * s
          b.box(0xb4cad1, x + 0.19, 5.99, z, 0.169, 0.44, 0.182)
          for (let i = 0; i < 10; i++)
            b.tube(
              0x3b2a33,
              x + 0.19 + i * 1.296,
              6.055 - Math.sin(i * 0.314) * 1.45,
              z,
              x + 0.19 + (i + 1) * 1.296,
              6.055 - Math.sin((i + 1) * 0.314) * 1.45,
              z,
              0.026,
            )
        }
        b.box(0x17253a, x, 1.64, 3.66, 0.29, 0.465, 0.45)
        b.box(0x19293a, x, 0.76, 3.66, 0.146, 1.71, 0.19)
        l.box(0xff8552, x + 0.15, 1.65, 3.66, 0.027, 0.124, 0.3)
      }
      put(chunk, b, l, steel, false)
      stretches.push(chunk)
    }
    waste.visible = false
  }
  buildWaste()

  function step(dt, staticPose) {
    clock += dt
    for (const a of guides) {
      let elapsed = dt
      if (staticPose && a.hello > 0) {
        const now = performance.now()
        if (!a.greetUntil) a.greetUntil = now + a.hello * 1000
        elapsed = now >= a.greetUntil ? a.hello : 0
      }
      const ending = a.hello > 0 && a.hello <= elapsed
      animatePerson(a, clock, elapsed, soft || staticPose, 0)
      if (ending && a.root.visible) {
        finish.mirror?.invalidate()
        renderer.shadowMap.needsUpdate = true
      }
    }
    flexMain(cannon, clock)
    const k = soft || staticPose ? 1 : 1 - Math.exp(-dt * 7.4)
    followX = mix(followX, baseFocus(), k)
    heading = mix(heading, aimYaw, k)
    pitch = mix(pitch, aimPitch, k)
    sideView = mix(sideView, focus !== 0 && !fly ? 1 : 0, k)
    train.position.x = mix(train.position.x, baseFocus() - models[subject()].x, k)
    if (fly) {
      elapsed += dt
      depart = eased((elapsed - 0.11) / 1.97)
      runDist = Math.max(0, elapsed - 0.16) ** 2 * 5.92
    }
    const outside = fly && elapsed >= 1.49
    stations.visible = !outside
    waste.visible = outside
    if (outside)
      for (let i = 0; i < stretches.length; i++)
        stretches[i].position.x = 25.92 * (i - 1) - (((runDist + 12.96) % 25.92) - 12.96)
    stations.position.x = outside ? 0 : -runDist
    if (fly) film.style.setProperty('--st-flash', Math.max(0, 1 - Math.abs(elapsed - 1.49) / 0.361) ** 0.79)
    scene.fog.color.set(outside ? 0xe19574 : grade.level >= 2 ? 0x474058 : 0x91809c)
    scene.fog.density = outside ? 0.032 : grade.level >= 2 ? 0.017 : 0.022
    train.position.y = fly && !soft ? 0.014 * Math.sin(runDist * 3.842) : 0
    for (const p of drones) {
      if (!soft) {
        p.position.y = 4.824 + 0.116 * Math.sin(clock * 2.81)
        p.position.z = -1.54 + 0.135 * Math.sin(clock * 1.714)
        p.rotation.x = 0.093 * Math.cos(clock * 1.78)
        p.rotation.y = -0.658 + 0.183 * Math.sin(clock * 1.47)
      }
    }
    for (const [p, base, k] of motes)
      if (!soft) {
        p.position.y = base.y + 0.327 * Math.sin(clock * k + base.x)
        p.position.x = base.x + 0.34 * Math.cos(clock * k * 2.12)
        p.material.opacity = 0.487 + 0.384 * Math.sin(k * clock * 4.13)
      }
    for (const [p, id, f, off] of steam) {
      const u = ((soft ? 0 : clock) * (0.437 + depart * 0.5) + f) % 1
      p.position.set(
        [1.41, -2.324, -4.81][id] - u * (0.61 + 2.91 * depart),
        [0.436, 3.28, 0.531][id] + u * (1.28 + depart * 0.497),
        [1.325, 0.716, 1.6][id] + off + u * 0.341,
      )
      p.scale.setScalar(0.35 + u * (1.456 + depart * 0.63))
      p.material.opacity = Math.sin(u * PI) * (0.178 + (fly ? 0.297 : 0))
    }
  }

  const ray = new T.Raycaster()
  function pick(x, y) {
    ray.setFromCamera(new T.Vector2((x / W) * 2 - 1, 1 - (y / H) * 2), camera)
    for (const person of guides) {
      if (person.root.visible && ray.intersectObject(person.root, true).some((q) => q.object.isMesh)) {
        person.emotion = person.hello > 0 ? 'joy' : 'wave'
        person.hello = 1.6
        person.greetUntil = 0
        finish.mirror?.invalidate()
        renderer.shadowMap.needsUpdate = true
        return { person: person.id }
      }
    }
    const found = ray
      .intersectObjects(
        models.map((m) => m.root),
        true,
      )
      .find((q) => q.object.isMesh && !q.object.material.transparent)
    if (!found) return null
    let root = found.object
    while (root && root.parent !== train) root = root.parent
    const i = models.findIndex((m) => m.root === root)
    return i >= 0 ? { index: i } : null
  }
  function destroy() {
    finish.destroy()
    for (const actor of guides) actor.dispose()
    const textures = new Set()
    scene.traverse((o) => {
      if (!o.geometry?.userData.rollingStock) o.geometry?.dispose()
      if (!o.material) return
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        if (m.map?.isCanvasTexture) textures.add(m.map)
        m.dispose()
      }
    })
    for (const t of textures) t.dispose()
    releaseStock(scene)
    sun.shadow.dispose()
    renderer.dispose()
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss()
  }
  function reset() {
    aimYaw = aimPitch = 0
    zoom = 1
  }
  // A photo guest borrows the driver's mark on the platform. The roster,
  // shift assignment and save are never changed. Keep the camera where it is.
  function guest(id) {
    if (shot !== 5 || id === jo.id || !Number.isInteger(id) || !passengers[id]) return
    const previous = jo
    jo = visiting(id)
    jo.contact = previous.contact
    guides[0] = jo
    previous.dispose()
    renderer.shadowMap.needsUpdate = true
    finish.mirror?.invalidate()
  }
  function preset(which) {
    if (which !== 5) guest(captain)
    if (!which && !shot) return
    shot = which
    reset()
    heading = pitch = 0
    followX = baseFocus()
    sideView = focus ? 1 : 0
    jo.root.rotation.y = 1.105
    guides[1].root.rotation.y = 1.235
    // Keep the group portrait separate from the uncropped captain shot.
    guides[1].root.visible = guides[1].contact.visible = which !== 5
    if (which === 5) jo.hello = 0
    renderer.shadowMap.needsUpdate = true
    setCars()
    finish.mirror?.invalidate()
  }
  const lights = [ambient, sun, rim, bright, gold, blue, back]
  const original = lights.map((l) => [l.color.getHex(), l.intensity, l.position.toArray()])
  // Warm key from the glazing, cool rim on the dark boiler and a soft
  // fill on the two attendants. All three tiers share the lamp positions.
  const sunset = [
    [0xa2bbfe, 0.78],
    [0xffcd95, 2.15, [-7.2, 9.35, 4.2]],
    [0x8bd2ff, 2.54, [1, 4.61, -8]],
    [0xffbf86, 20, [3.96, 2.41, 4.35]],
    [0xff9128, 67],
    [0x39b2ff, 9],
    [0xff7b40, 175],
  ]
  function setDetail(value) {
    grade = gradeFor(value)
    detail = grade.id
    const strength = grade.level === 0 ? 0 : grade.level === 1 ? 0.54 : 1
    lights.forEach((l, i) => {
      const [hex, intensity, pos] = original[i]
      const [tint, target, place = pos] = sunset[i]
      l.color.set(hex).lerp(new T.Color(tint), strength)
      l.intensity = mix(intensity, target, strength)
      l.position.fromArray(pos).lerp(vec(...place), strength)
    })
    steel.shininess = mix(34, 65, strength)
    steel.specular.set(grade.level ? 0x293347 : 0x252335)
    setupShadows(renderer, sun, grade, low, true)
    resize()
  }
  setDetail(detail)
  return {
    low,
    soft,
    exhibit(rig, dt) {
      rig.draw(renderer, W, H, detail, soft, dt)
    },
    nextPose() {
      return Math.min(...guides.map((a) => (a.hello > 0 ? a.greetUntil : Infinity)))
    },
    resize,
    setDetail,
    frameDispatch,
    preset,
    guest,
    reset,
    destroy,
    pick,
    refit,
    look(dx, dy) {
      if (shot === 5) aimYaw += (dx * TAU) / Math.min(W, H * 1.6)
      else aimYaw = clamp(aimYaw + (dx * 2.7) / W, shot ? -0.54 : -0.39, shot ? 0.87 : 1.41)
      aimPitch = clamp(aimPitch + (dy * 1.733) / H, -0.237, 0.463)
    },
    scale(ratio) {
      zoom = clamp(zoom * ratio, 0.73, shot === 5 ? 2.35 : shot ? 1.83 : 1.38)
    },
    select(i) {
      focus = i
      reset()
    },
    leave() {
      focus = 0
      reset()
      fly = true
      elapsed = 0
      jo.hello = 1.36
    },
    snapshot() {
      return {
        focus,
        shot,
        heading,
        pitch,
        zoom,
        elapsed,
        detail,
        ...finish.info(),
        draws: renderer.info.render.calls + finish.reflected,
        captain,
        subject: jo.id,
        attendant,
        low,
      }
    },
    // A frame-by-frame capture has a fixed clock even on a software GPU.
    // Interactive software rendering keeps the cheaper on-demand pose.
    draw(dt, continuous = !low || fly) {
      step(dt, !continuous)
      cameraPose()
      const coat = finish.begin(grade)
      updateStock(scene, camera, H, soft ? 0 : clock, runDist, detail, false, coat)
      finish.draw(scene, camera, {
        visible: stations.visible,
        clock,
        moving: fly,
        still: soft,
        portrait: shot === 5,
      })
    },
  }
}
