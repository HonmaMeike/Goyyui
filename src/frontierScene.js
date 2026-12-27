import { T, PI, TAU, random, group, place, glow, Batch, mix, clamp } from './scene.js'
import { audio } from './audio.js'
import { clockAt } from './railNetwork.js'
import { routes } from './railJourney.js'
import { LineLandmarks } from './lineLandmarks.js'

const white = new T.Color(0xffffff),
  tmp = new T.Color()
const smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b)
const dyes = {
  clear: [0xcce2ff, 0xbce7ff, 0],
  rain: [0x86b7ab, 0xc2e7db, 0.12],
  storm: [0x70566a, 0x98bcb9, 0.24],
  snow: [0xb4d9df, 0xc7f2fa, 0.32],
  mist: [0x98bdb5, 0xb9cbd2, 0.57],
  sand: [0xd59557, 0xffbb75, 0.28],
}
// One recyclable GPU buffer. Every drop lives in world space so turning
// the camera changes its projected trajectory and nearer cars occlude it.
function squall(root) {
  const r = random(18342),
    g = new T.BufferGeometry(),
    p = [],
    corner = [],
    salt = []
  for (let i = 0; i < 960; i++) {
    const seed = [r(-26, 26), r(0, 14), r(-14, 14)]
    const weight = r(0.5, 1.3)
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      p.push(...seed)
      corner.push(a, b)
      salt.push(weight)
    }
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('corner', new T.Float32BufferAttribute(corner, 2))
  g.setAttribute('size', new T.Float32BufferAttribute(salt, 1))
  const m = new T.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPower: { value: 0 },
      uMode: { value: 0 },
      uTint: { value: new T.Color() },
    },
    depthWrite: false,
    transparent: true,
    side: T.DoubleSide,
    vertexShader: `
      uniform float uTime,uPower,uMode;
      attribute vec2 corner;
      attribute float size;
      varying vec2 vUV;
      varying float vAlpha;
      void main(){
        float t = uTime;
        bool rain=uMode<.5;
        bool snow=!rain&&uMode<1.5;
        bool dust=uMode>1.5&&uMode<2.5;
        bool mist=uMode>2.5;
        vec3 p=position;
        float speed = rain?16.:snow?3.7:dust?1.1:.25;
        float wind = dust?21.:snow?12.:mist?7.:10.;
        p.x=mod(p.x+26.-wind*t,52.)-26.;
        p.y=mod(p.y-size*speed*t,14.);
        if(snow||dust){
          p.z+=.52*sin(t*4.+position.x*5.);
          p.x+=.45*cos(t*4.+p.z);
          if(dust)p.y*=.4;
        }
        if(mist){p.y*=.29;p.z+=sign(p.z)*4.;}
        vec4 mv=modelViewMatrix*vec4(p,1.);
        float distanceFade=smoothstep(3.,11.,-mv.z);
        vUV=corner;
        vAlpha=uPower*size*distanceFade*smoothstep(.04,.8,p.y)*(rain?.54:snow?.88:dust?.55:.09);
        vec2 drift=(modelViewMatrix*vec4(-wind,-speed*size,0.,0.)).xy;
        float len=max(.01,length(drift));
        vec2 u=drift/len;
        float radius=(rain?.012:snow?.056:dust?.024:1.55)*size;
        float reach=rain?len*.023:snow?radius*1.35:dust?len*.023:radius*3.1;
        mv.xy+=vec2(u.y,-u.x)*corner.x*radius+u*corner.y*reach;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 uTint;
      varying vec2 vUV;
      varying float vAlpha;
      void main(){
        float alpha=vAlpha*max(0.,1.-dot(vUV,vUV));
        gl_FragColor=vec4(uTint,alpha);
      }`,
  })
  m.forceSinglePass = true
  const mesh = place(root, new T.Mesh(g, m))
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return mesh
}
// A pair of warm searchlights moves with the engine. A soft projection on
// the rails also works in the CPU fallback, which uses two broad lights.
function lamps(root, hardware) {
  const rig = group(root)
  const cones = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.BackSide,
    uniforms: { uGain: { value: 1 } },
    vertexShader: `varying float vT;void main(){vT=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uGain;varying float vT;void main(){gl_FragColor=vec4(1.,.79,.42,.18*uGain*pow(1.-vT,1.45));}`,
  })
  const coneGeo = new T.CylinderGeometry(1.38, 0.128, 9, 16, 1, true)
  for (const z of [-0.838, 0.838]) {
    const lamp = place(rig, new T.Mesh(coneGeo, cones), 4.42, 0.96, z)
    lamp.rotation.z = -PI * 0.5 - 0.18
  }
  const pool = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: cones.uniforms,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform float uGain;varying vec2 v;void main(){
      float dist=length(vec2((v.x-.5)*2.,(v.y-.5)*2.));
      float a=1.-smoothstep(.0,1.,dist);
      gl_FragColor=vec4(1.,.77,.35,uGain*.48*a);
    }`,
  })
  const light = place(rig, new T.Mesh(new T.PlaneGeometry(13, 5.9), pool), 6.95, 0.292, 0)
  light.rotation.x = -PI * 0.5
  let spot
  if (hardware) {
    spot = place(rig, new T.SpotLight(0xffda8b, 0, 15, 0.39, 0.82, 1.7), 0.12, 1.75, 0)
    spot.target = group(rig, 6, 0.05, 0)
  }
  return (x, power) => {
    rig.position.x = x + 3.12
    cones.uniforms.uGain.value = power
    if (spot) spot.intensity = power * 72
    light.visible = power > 0.01
  }
}

function thunderbolt(root) {
  const b = new Batch(),
    r = random(847),
    rig = group(root)
  let x = 0,
    z = 0
  for (let h = 15; h > 0; h--) {
    const next = x + r(-1.06, 1.03),
      k = z + r(-0.55, 0.55)
    b.tube(0xd0fbff, x, h, z, next, h - 1, k, 0.073, 0.042, 4)
    if (h % 3 === 0) {
      const sign = r() > 0.5 ? 1 : -1
      b.bar(0x929dff, x, h, z, x + sign, h - 0.7, k, 0.056)
      b.bar(0xbcdaff, x + sign, h - 0.7, k, x + sign * 1.67, h - 2, k + 0.5, 0.039)
    }
    x = next
    z = k
  }
  rig.add(b.build('light'))
  glow(rig, 0x8abcff, x, 0.41, z, 6, 0.92)
  return rig
}
function vault(root) {
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: {
      uLow: { value: new T.Color() },
      uHigh: { value: new T.Color() },
      uLight: { value: new T.Vector3() },
      uNight: { value: 0 },
      uCloud: { value: 0 },
    },
    vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
    varying vec3 v;
    uniform vec3 uLow,uHigh,uLight;
    uniform float uNight,uCloud;
    void main(){
      vec3 dir=normalize(v);
      float y=smoothstep(-.05,.48,dir.y);
      vec3 c=mix(uLow,uHigh,y);
      float gap=length(dir-uLight);
      vec3 sun=mix(vec3(1.,.78,.44),vec3(.69,.86,1.),uNight);
      c+=sun*(1.-uCloud*.89)*(.27*exp(-gap*6.5)+.6*exp(-gap*30.)+1.-smoothstep(.025,.027,gap));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  const dome = place(root, new T.Mesh(new T.SphereGeometry(640, 24, 16), mat))
  dome.renderOrder = -5
  const r = random(72398),
    p = []
  for (let i = 0; i < 480; i++) {
    const a = r(0, TAU),
      elev = r(0.1, 1.33),
      d = 480 * Math.cos(elev)
    p.push(Math.cos(a) * d, 480 * Math.sin(elev), Math.sin(a) * d)
  }
  const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const stars = place(
    root,
    new T.Points(
      g,
      new T.PointsMaterial({
        color: 0xc2dcff,
        transparent: true,
        size: 1.64,
        sizeAttenuation: false,
        depthWrite: false,
        fog: false,
      }),
    ),
  )
  return { dome, stars }
}

export class FrontierScene {
  constructor(world) {
    this.world = world
    const root = group(world.rail)
    this.landmarks = new LineLandmarks(root)
    this.sky = vault(root)
    this.squall = squall(root)
    this.beams = lamps(root, !world.view.software)
    this.bolt = thunderbolt(root)
    this.shot = -1
  }
  update() {
    const { view: v, battle: b, cars, still, biome } = this.world
    this.landmarks.update(this.world)
    const time = b.time
    const squall = b.ride?.storm?.id === 0 && [2, 4].includes(b.ride.chapter)
    const hour = squall ? 22.8 : clockAt(b.departWins, time)
    const daylight = smooth(4.5, 7.5, hour) * (1 - smooth(16.5, 19.5, hour))
    const dusk = 1 - Math.abs(2 * daylight - 1)
    const night = 1 - daylight
    const sky = squall ? 'storm' : b.leg?.sky || 'clear'
    const strength = sky === 'clear' ? 0 : smooth(1.1, 3.8, time) * (1 - smooth(17, 21, time))
    const [fog, skyColor, extraHaze] = dyes[sky]
    const base = routes[biome === 'storm' ? 'wind' : biome]
    const strike =
      sky !== 'storm' || still || v.powerSave
        ? -1
        : time >= 16.65
          ? 2
          : time >= 12
            ? 1
            : time >= 3.55
              ? 0
              : -1
    const dt = time - [3.55, 12, 16.65][strike]
    if (strike >= 0 && this.shot !== strike && dt < 0.5) audio.fx('thunder')
    this.shot = strike
    const flash = strike >= 0 ? Math.max(0, 1 - dt * 2.7) : 0
    this.bolt.visible = flash > 0.2
    if (this.bolt.visible) this.bolt.position.set([8.3, -4.5, 2.1][strike], 0, -8)
    // The orbit controller already scales density down for a long train.
    v.scene.fog.density *= 1 + strength * extraHaze
    const haze = v.scene.fog.color
    haze
      .set(0x433052)
      .lerp(tmp.set(base.mist), daylight)
      .lerp(tmp.set(fog).multiplyScalar(0.32 + 0.68 * daylight), strength * 0.74)
      .lerp(tmp.set(0xffad67), dusk * 0.62)
      .lerp(white, flash * 0.23)
    v.scene.background.copy(haze)
    v.key.color
      .set(0x8ebcff)
      .lerp(tmp.set(base.light), daylight)
      .lerp(tmp.set(0xffac73), dusk * 0.55)
      .lerp(tmp.set(sky === 'sand' ? 0xffd69d : 0xc2e8ff), strength * 0.46)
      .lerp(white, flash * 0.78)
    v.key.intensity = mix(1.24, base.sun, daylight) * (1 - strength * 0.23) + flash * 1.65
    v.ambient.color
      .set(0x91ace4)
      .lerp(tmp.set(base.sky), daylight)
      .lerp(tmp.set(skyColor), strength * 0.36)
    v.ambient.groundColor
      .set(0x586899)
      .lerp(tmp.set(base.ground), daylight)
      .lerp(tmp.set(0x9f7158), dusk * 0.33)
    v.ambient.intensity = mix(1.2, base.ambient, daylight) + flash * 0.43
    const theta = (hour / 24) * TAU
    v.key.position.set(-19 * Math.sin(theta), 13 + 12 * Math.abs(Math.cos(theta)), -15)
    if (b.leg && !squall) {
      // The first leg leaves at 05:00. Light the player-facing brass and
      // the front of the engine even in rain. Keep the weather and actual
      // hour in the dome, fog, windows, lamps and storm flash.
      const sunrise = smooth(4.25, 5.15, hour) * (1 - smooth(6.1, 8.45, hour))
      const warm = Math.max(dusk, sunrise)
      v.key.position.z = 16
      v.key.position.x += 9 + 15 * sunrise
      v.key.color.lerp(tmp.set(0xffe3a5), 0.25 + 0.58 * warm)
      v.key.intensity += 0.32 + 0.37 * night + 0.87 * warm
      v.ambient.color.lerp(tmp.set(0xffefdd), 0.18 + 0.54 * warm)
      v.ambient.groundColor.lerp(tmp.set(0xff9b62), 0.17 + 0.42 * warm)
      v.ambient.intensity += 0.18 + 0.45 * night + 0.3 * warm
      haze.lerp(tmp.set(0xffbf76), 0.47 * sunrise)
      v.scene.background.copy(haze)
    }
    if (b.ride?.storm && [2, 4].includes(b.ride.chapter)) {
      // Keep the warm armor readable against the cold sky, even on
      // low-power phones without dynamic lights or real-time shadows.
      v.key.position.z = 14
      v.key.intensity += 0.82 * night
      v.key.color.lerp(tmp.set(0xffe6c8), 0.36 * night)
      v.ambient.intensity += night * 0.66
      v.ambient.groundColor.lerp(tmp.set(0x9583a4), night * 0.46)
    }
    const { dome, stars } = this.sky
    const sk = dome.material.uniforms
    sk.uLow.value.copy(haze)
    sk.uHigh.value
      .set(0x060f31)
      .lerp(tmp.set(0x4c99cf), daylight)
      .lerp(tmp.set(skyColor).multiplyScalar(0.16 + 0.48 * daylight), strength * 0.87)
    sk.uLight.value.set(-Math.sin(theta), 0.08 + 0.68 * Math.abs(Math.cos(theta)), -0.6).normalize()
    sk.uNight.value = night
    sk.uCloud.value = strength
    dome.position.copy(v.camera.position)
    stars.position.copy(v.camera.position)
    stars.material.opacity = 0.86 * night * (1 - strength)
    stars.visible = stars.material.opacity > 0.05 && !v.eco
    this.beams(cars[0].root.position.x, clamp(night * 1.18 + strength * 0.67, 0, 1.15))
    const particle = this.squall
    particle.visible = !!(strength > 0.01 && !v.powerSave && !still)
    if (particle.visible) {
      const u = particle.material.uniforms
      const mist = sky === 'mist',
        snow = sky === 'snow',
        sand = sky === 'sand'
      u.uPower.value = strength
      u.uMode.value = mist ? 3 : sand ? 2 : snow ? 1 : 0
      u.uTint.value.set(mist ? 0xc2f4dc : snow ? 0xf9fcff : sand ? 0xffd781 : 0xc8eeff).convertLinearToSRGB()
      u.uTime.value = time
      const count = mist ? 85 : sand ? 660 : snow ? 780 : 960
      particle.geometry.setDrawRange(0, 6 * Math.floor(count * (v.eco ? 0.35 : 1)))
    }
  }
}
