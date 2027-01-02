import * as T from 'three'
import { blast } from './ballistics.js'
import { contact } from './supportFx.js'

// Use the renderer's actual target, including after a quality change or
// a fallback to the canvas. Both field and salvo palettes are display RGB.
export function updateFxTarget(renderer) {
  this.uniforms.hdr.value = renderer.getRenderTarget()?.texture.type === T.HalfFloatType
}

// One draw for all luminous surfaces. World plates tilt with the muzzle or
// lie on the track. Glints and the elevated skill crests face the viewer.
// We keep the energy and the opacity separate. A thin pigmented edge
// remains visible on snow without blowing out the night scenes.
export const fieldVertex = `
attribute vec4 centerType;
attribute vec3 axisU;
attribute vec3 axisV;
attribute vec4 pigment;
attribute vec3 motion;
varying vec2 local;
varying vec4 colorPower;
varying vec3 params;
void main(){
  vec4 anchor = viewMatrix * vec4(centerType.xyz,1.);
  if(motion.z<.5) {
    anchor.xy += position.xy*vec2(axisU.x,axisV.y);
  } else {
    anchor.xyz += mat3(viewMatrix)*(position.x*axisU+position.y*axisV);
  }
  local=position.xy;
  colorPower=pigment;
  // Keep the blast local even when a close camera passes through it.
  if(centerType.w>8.5 && centerType.w<10.5)
    colorPower.a*=smoothstep(.12,.95,-anchor.z/max(axisU.x,.01));
  params=vec3(centerType.w,motion.xy);
  gl_Position=projectionMatrix*anchor;
}`

export const fieldFragment = `
uniform bool hdr;
varying vec2 local;
varying vec4 colorPower;
varying vec3 params;
const float tau=6.283185307;
float band(float x,float thick,float aa){
  return 1.-smoothstep(thick,thick+aa,abs(x));
}
float windowed(float v,float left,float right){
  return smoothstep(left,left+.045,v)*(1.-smoothstep(right-.045,right,v));
}
float flutes(float a,float teeth,float duty){
  float d=abs(fract(a*teeth+.5)-.5);
  return 1.-smoothstep(duty,duty+.04,d);
}
void main(){
  vec2 p=local;
  float kind=params.x, t=params.y, spin=params.z;
  float r=length(p), aa=clamp(fwidth(r),.002,.12);
  float mask=1.-smoothstep(.85,1.,r);
  float energy=0.,hot=0.,veil=0.;
  if(kind<.5){
    // Off-axis diffraction spike with a soft, unsaturated lens envelope.
    vec2 a=abs(p);
    float axis=max(0.,1.-a.x);
    float wide=axis*axis/(1.+350.*a.y*a.y);
    float needle=(1.-a.x)*band(a.y,.004+.016*axis,aa);
    float diamond=1.-smoothstep(.04,.32,a.x*2.1+a.y);
    float cross=(1.-a.y)/(1.+1100.*a.x*a.x);
    float tail=1./(1.+36.*dot(p,p));
    float beams=band(abs(a.y-a.x*2.9),.01,aa)*windowed(r,.08,.61);
    hot=.83*diamond+.57*needle+.19*cross;
    energy=.76*wide+.48*cross+.58*tail+.13*beams;
    veil=.18*tail+.18*wide;
  }else if(kind>8.5){
    if(kind<10.5){
      // Expanding lobes of burning gas. Advect the smaller curls up
      // through the cloud as its core cools from white to amber to soot.
      vec2 st=p*3.7+vec2(spin,spin*.37-2.8*t);
      vec2 drift=sin(st.yx*1.6+cos(st)+1.8*t);
      vec2 folds=cos(st*3.1+drift*2.6);
      float curl=dot(drift,vec2(.13,.09))+dot(folds,vec2(.053,.042));
      float edge=r+curl;
      float density=1.-smoothstep(.53,.9,edge);
      float light=clamp(.59+.32*p.y-.18*p.x+curl,0.,1.);
      vec3 ink;
      if(kind<9.5){
        float heat=clamp(1.035-1.08*edge-1.16*t-.12*p.y,0.,1.);
        vec3 smoke=mix(vec3(.086,.066,.093),vec3(.53,.43,.39),light);
        vec3 fire;
        // The film shoulder compresses the hottest reds. Feed it a
        // linear amber core with headroom for the incandescent centre.
        if(hdr){
          smoke*=smoke;
          fire=mix(vec3(.75,.022,.001),vec3(2.67,1.15,.026),smoothstep(.13,.62,heat));
          fire+=vec3(.99,2.,1.86)*smoothstep(.54,.86,heat);
        }else{
          fire=mix(colorPower.rgb*vec3(.91,.31,.11),vec3(1.31,.58,.062),smoothstep(.04,.43,heat));
          fire+=vec3(.5,.52,.88)*smoothstep(.4,.79,heat);
          fire+=colorPower.rgb*(.46*heat+.19*light)*(1.-t);
        }
        ink=mix(smoke,fire,smoothstep(.006,.19,heat));
      }else{
        ink=colorPower.rgb*(.55+.6*light)+vec3(.9,.26,.01)*pow(1.-t,6.);
        if(hdr) ink*=ink;
      }
      float alpha=min(1.,mask*colorPower.a*density);
      gl_FragColor=vec4(ink*alpha,alpha);
      return;
    }
    // Longitudinal coordinates come from the actual barrel / trajectory.
    // The hot filament narrows into the coloured transparent sheath.
    float x=p.x*.5+.5;
    float y=abs(p.y);
    float v=4.*x*(1.-x);
    float span=.23+.66*v;
    if(spin>0.){
      float tongue=sin(23.*x+spin-8.*t)+.54*sin(49.*x+spin+4.*t);
      y=abs(p.y+.074*v*tongue);
      span=(1.-x)*(.7+.74*v+.19*tongue);
    }
    float jets=spin>0. ? band(y-.03-.42*x,.045,aa)*windowed(x,.015,.52) : 0.;
    float d=y/max(.07,span);
    float core=1.-smoothstep(.045,.14+aa,d);
    float fringe=exp2(-4.4*d);
    mask=windowed(x,.001,.999)*(1.-smoothstep(.77,1.,y));
    energy=(.42*core+fringe)*v+.77*jets;
    hot=.8*core*v+.25*jets;
    veil=.58*energy;
  }else{
    float a=atan(p.y,p.x+.00001)/tau;
    float w=a+spin;
    if(kind<1.5){
      // A segmented counter-rotating breech. Thin sight lines flash inwards
      // through two interrupted rails as the charge converges.
      float arc=band(r-.72,.012,aa)*flutes(w,3.,.355);
      float gate=band(r-.59,.048,aa)*flutes(a-spin*.64,6.,.255);
      float teeth=flutes(w,36.,.103)*windowed(r,.755,.87);
      float needle=flutes(a-spin,6.,.018)*windowed(r,.28,.85);
      float inner=band(r-.396,.008,aa);
      float collar=band(r-.854,.005,aa)*flutes(a-spin,6.,.31);
      float lamp=exp2(-16.*abs(r-.585));
      energy=.82*arc+.87*gate+.71*teeth+.81*needle+.25*inner+.51*collar+.48*lamp;
      hot=.43*arc+.29*teeth+.48*needle+.2*inner;
      veil=.42*windowed(r,.517,.755)+.32*(arc+needle);
    } else if(kind<2.5){
      // Pressure front with a short overexposed lip and a descending
      // raindrop-shaped fringe. Its wavefront expands in world space.
      float front=.815+.012*sin(19.*a*tau+spin*4.)+.007*cos(43.*a*tau+spin*9.);
      float d=front-r;
      float edge=band(d,.014,aa);
      float wash=exp2(-10.*abs(d))*smoothstep(-.06,.02,d);
      float skip=sin(12.*a*tau+spin*6.+r*6.)*.5+.5;
      float ripples=band(d-.115*skip,.005,aa)*(.2+.8*skip);
      float rays=windowed(r,.42,.839)*flutes(a+.018*sin(6.*r+spin),42.,.042);
      float echo=band(r-.466-.19*t,.014,aa)*flutes(a-spin,9.,.29);
      energy=.87*edge+.86*wash+.61*ripples+.23*rays+.53*echo;
      hot=.46*edge+.18*ripples;
      veil=.39*edge+.25*wash+.13*echo;
    } else if(kind<3.5){
      // Repeated fractional folds make the six tips and barbs of a
      // frost seal. They remain sharp from side or overhead cameras.
      float phi=(fract(w*6.+.5)-.5)*tau/6.;
      vec2 q=vec2(cos(phi),abs(sin(phi)))*r;
      float line=band(q.y,.01,aa)*windowed(q.x,.08,.89);
      float thorn=band(q.x-q.y-.47,.011,aa)*windowed(q.x,.465,.69);
      float thorn2=band(q.x-q.y-.61,.009,aa)*windowed(q.x,.59,.756);
      float crystal=band(q.x+q.y*.53-.41,.016,aa);
      float tip=band(q.x+q.y*1.22-.845,.016,aa)*windowed(q.x,.636,.889);
      float ice=band(q.x-.545,.007,aa)*flutes(w,6.,.245);
      float glass=windowed(q.x,.164,.86)*exp2(-13.*q.y);
      energy=line+.86*(thorn+thorn2)+crystal+tip+.54*ice+.54*glass;
      hot=.52*line+.41*crystal+.26*tip;
      veil=.5*glass+.21*crystal;
    } else if(kind<4.5){
      // Rotating accretion bands and a light-absorbing center.
      float phi=a*tau+spin*tau+2.3*r;
      float rings=.5+.5*cos(48.*r+sin(phi*5.)*1.8+6.*spin);
      float twirl=pow(max(0.,sin(4.*phi+7.*r)),6.);
      float rim=band(r-.36,.015,aa);
      float disk=windowed(r,.293,.944);
      energy=disk*(.13+.39*rings+.54*twirl)+rim;
      hot=.53*rim+.2*disk*rings*twirl;
      veil=.81*(1.-smoothstep(.27,.393,r))+.24*disk;
    } else if(kind<5.5){
      // Triangular lattice on the protective field.
      vec2 uv=p*(3.25+1.32*t);
      vec2 hex=vec2(1.,1.73205);
      vec2 h1=mod(uv,hex)-hex*.5;
      vec2 h2=mod(uv+hex*.5,hex)-hex*.5;
      vec2 d=abs(dot(h1,h1)<dot(h2,h2)?h1:h2);
      float grid=band(max(d.x,dot(d,vec2(.5,.866025)))-.5,.01,aa*1.65);
      float arc=band(r-.81,.014,aa);
      float fres=smoothstep(.29,.8,r)*(1.-smoothstep(.75,.935,r));
      energy=.15*fres+.47*grid*(.16+fres)+.8*arc;
      hot=arc*.36;
      veil=fres*.14+.09*grid;
    } else if(kind<6.5) {
      // Jagged impact cracks, used for fire and electrical overloads.
      float m=a+.54*sin(12.*r+sin(a*tau*7.)*4.+spin)*.012;
      float slash=flutes(m,13.,.019)*windowed(r,.125,.91);
      float shell=.62+.04*cos(13.*a*tau)+.035*sin(29.*a*tau+spin*2.);
      float glow=exp2(-15.*abs(r-shell));
      float stripe=band(r-shell,.008,aa)*flutes(w,5.,.31);
      float lava=windowed(r,.26,.93)*pow(max(0.,cos(11.*m*tau+spin)),8.);
      energy=.84*stripe+.48*glow+.76*slash+.24*lava;
      hot=.26*stripe+.24*slash;
      veil=.23*glow+.28*slash+.15*lava;
    } else if(kind<7.5) {
      // Four fixed chevrons and a closing clock. Keep the center clear
      // so the targeted car and its repair marker stay visible.
      vec2 q=abs(p);
      float h=max(q.x,q.y);
      float m=min(q.x,q.y);
      float edge=band(r-.78,.019,aa);
      float clock=band(r-(.77-.31*t),.018,aa);
      float slats=flutes(a,32.,.19)*windowed(r,.68,.754);
      float arrow=band(h-.51-m*.84,.026,aa)*(1.-smoothstep(.1,.19,m));
      float mark=band(m,.012,aa)*windowed(h,.767,.92);
      float shade=windowed(r,.513,.83);
      energy=.91*edge+slats*.8+arrow+mark+.76*clock+.21*shade;
      hot=.32*arrow+.23*clock+.22*mark;
      veil=.49*shade+.25*arrow;
    } else {
      // A curved, tapered vane. A luminous cutting edge, a darker body
      // and an etched central spine read against both snow and night.
      float u=p.x*.5+.5;
      float taper=max(0.,1.-p.x*p.x);
      float span=(.37+.36*u)*taper;
      float y=p.y-spin*taper;
      float tip=abs(y)-span;
      float inside=1.-smoothstep(-aa,aa,tip);
      float cutting=band(y-span,.047,aa*1.4);
      float spine=band(y+.22*span,.024,aa)*taper;
      float rib=flutes(u-.161*y,7.,.08)*inside;
      float light=exp2(-6.*abs(y-span));
      float pulse=exp2(-8.*abs(u-t));
      mask=windowed(u,.012,.99);
      energy=.65*cutting+.6*light+.54*inside+.28*pulse*inside+.28*spine;
      hot=.51*cutting+.29*spine+.12*rib+.25*inside*pulse;
      veil=.8*inside+.28*light;
    }
  }
  float weight=mask*colorPower.a;
  vec3 dye=colorPower.rgb;
  if(hdr) {
    dye*=dye;
    if(kind>10.5) hot*=2.2;
  }
  vec3 radiance=dye*energy+vec3(hot);
  gl_FragColor=vec4(radiance*weight,min(.88,veil*weight));
}`

const capacity = 128,
  stride = 17,
  forward = new T.Vector3(0, 0, 1)
const right = new T.Vector3(1, 0, 0)
const clamp = (x) => Math.max(0, Math.min(1, x))
export class Radiance {
  // These objects are also the material uniforms. A single strongest
  // pulse wins each draw, including main guns submitted before the draw.
  firePosition = new T.Vector4(0, 0, 0, 0)
  fireColor = new T.Color(0)
  power = 0
  illuminate(p, tint, power, radius) {
    if (power <= this.power) return
    this.power = power
    this.firePosition.set(p.x, p.y, p.z, radius)
    this.fireColor.setHex(tint).multiplyScalar(power)
  }
  count = 0
  peak = 0
  lost = 0
  events = []
  constructor(scene) {
    const geometry = new T.InstancedBufferGeometry()
    geometry.setAttribute(
      'position',
      new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3),
    )
    geometry.setIndex([0, 1, 2, 2, 3, 0])
    const data = (this.data = new T.InstancedInterleavedBuffer(new Float32Array(capacity * stride), stride))
    data.setUsage(T.DynamicDrawUsage)
    for (const [name, n, offset] of [
      ['centerType', 4, 0],
      ['axisU', 3, 4],
      ['axisV', 3, 7],
      ['pigment', 4, 10],
      ['motion', 3, 14],
    ])
      geometry.setAttribute(name, new T.InterleavedBufferAttribute(data, n, offset))
    const material = new T.ShaderMaterial({
      name: 'Rail light field',
      uniforms: { hdr: { value: false } },
      vertexShader: fieldVertex,
      fragmentShader: fieldFragment,
      depthTest: true,
      depthWrite: false,
      transparent: true,
      side: T.DoubleSide,
      forceSinglePass: true,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneMinusSrcAlphaFactor,
      toneMapped: false,
    })
    material.onBeforeRender = updateFxTarget
    const mesh = (this.mesh = new T.Mesh(geometry, material))
    mesh.frustumCulled = false
    mesh.renderOrder = 10
    mesh.visible = false
    geometry.instanceCount = 0
    scene.add(mesh)
  }
  plate(kind, p, color, w, h, alpha, t = 0, spin = 0, u = null, v = null) {
    if (alpha <= 0.009 || !(w > 0 && h > 0)) return
    if (this.count >= capacity) {
      this.lost++
      return
    }
    const a = this.data.array,
      j = this.count++ * stride
    a[j] = p.x
    a[j + 1] = p.y
    a[j + 2] = p.z
    a[j + 3] = kind
    a[j + 4] = u ? u.x * w : w
    a[j + 5] = u ? u.y * w : 0
    a[j + 6] = u ? u.z * w : 0
    a[j + 7] = v ? v.x * h : 0
    a[j + 8] = v ? v.y * h : h
    a[j + 9] = v ? v.z * h : 0
    a[j + 10] = ((color >>> 16) & 255) / 255
    a[j + 11] = ((color >>> 8) & 255) / 255
    a[j + 12] = (color & 255) / 255
    a[j + 13] = Math.min(1.4, alpha)
    a[j + 14] = t
    a[j + 15] = spin
    a[j + 16] = u ? 1 : 0
  }
  glint(p, c, r, alpha) {
    this.plate(0, p, c, r, r * 0.29, alpha)
  }
  disk(kind, p, c, r, a, spin, t = 0) {
    this.plate(kind, p, c, r, r, a, t, spin, right, forward)
  }
  finish() {
    if (!this.power) {
      this.firePosition.set(0, 0, 0, 0)
      this.fireColor.setRGB(0, 0, 0)
    }
    this.power = 0
    this.mesh.geometry.instanceCount = this.count
    this.mesh.visible = this.count > 0
    if (this.count) {
      this.data.clearUpdateRanges()
      this.data.addUpdateRange(0, this.count * stride)
      this.data.needsUpdate = true
      this.peak = Math.max(this.count, this.peak)
    }
    this.count = 0
  }
  clear() {
    this.power = 0
    this.events.length = 0
    this.count = 0
    this.salvo = null
    this.finish()
  }
  destroy() {
    this.mesh.removeFromParent()
    this.mesh.geometry.dispose()
    this.mesh.material.dispose()
  }

  // The wind-up, actual muzzle socket, flight and recoil all follow the
  // local battle clock. Suspending a game leaves the whole field still.
  cannon(shot, g, p, q, u, v, origin, allies) {
    const { k, age } = shot,
      c = g.beam
    this.salvo = { k, age, wind: g.wind, travel: g.travel }
    ;(this.salvoFrom ??= new T.Vector3()).copy(p)
    ;(this.salvoTo ??= new T.Vector3()).copy(q)
    const charge = clamp(age / g.wind),
      launch = age - g.wind,
      impact = launch - g.travel
    const heat = clamp(charge * 4) * clamp(1 - launch / 0.42)
    const phase = charge * 0.36 + age * 0.07
    if (heat > 0) {
      this.illuminate(p, c, heat * (launch < 0 ? 0.65 * charge : 2.4), 6.8)
      const r = (1 - charge) * 1.1 + 1.23 + Math.max(0, launch) * 2.3
      this.plate(k === 3 ? 3 : 1, p, c, r, r, heat * 0.93, charge, phase, u, v)
      this.glint(p, c, 1.55 + 3.47 * charge, heat * (0.26 + 0.6 * charge))
      if (launch > 0) {
        const redshift = clamp(launch / 0.42)
        const radius = 1.52 + redshift * 2.68
        this.plate(2, p, c, radius, radius, (1 - redshift) * 0.82, redshift, phase, u, v)
      }
    }
    if (k === 7 || k === 5 || k === 2) {
      const lock = clamp(age * 3) * clamp(1 - impact / 0.29)
      this.disk(1, q, c, 2.55 + clamp(-impact) * 1.82, lock * 0.87, -age * 0.236)
    }
    if (impact < 0 || impact > 1.45) return
    this.illuminate(q, c, 2.35 * clamp(1 - impact / 0.56) ** 2, 7.5)
    const t = impact / 1.45
    const rise = 1 - Math.pow(1 - t, 3)
    const strength = clamp((1 - t) * 2)
    const extent = [5.45, 6.6, 5.6, 5.2, 6.4, 4.57, 5.27, 6.93][k]
    const floor = landing.copy(q)
    floor.y = Math.min(q.y, 0.39)
    // Shockfront is anchored to the rail bed; the core remains at the
    // struck armor even if the player pans or zooms.
    const radius = 1.24 + extent * rise
    this.disk(2, floor, c, radius, strength * 0.84, t * 0.42, t)
    const kind = [1, 5, 6, 3, 6, 1, 5, 4][k]
    const hot = [0x92faff, 0xffcb42, 0xdb74ff, 0x73deff, 0xff4614, 0x9affa5, 0x71ffdb, 0xb15bff][k]
    const tail = clamp(1 - t * 1.48)
    this.disk(
      kind,
      floor,
      hot,
      0.88 + extent * 0.76 * rise,
      tail,
      (k === 4 || k === 2 ? 0.018 : 0.126) * t,
      t,
    )
    this.glint(q, c, extent * (1.24 + 0.35 * t), clamp(1 - impact / 0.42) * 0.83)
    if (k === 1 || k === 6) {
      // The shield blooms on our carriage rather than on the target.
      this.plate(5, origin, c, 4.04, 3.25, strength * 0.61, t, t)
      for (let i = 0; i < Math.min(allies.length, 6); i++) {
        const a = clamp((impact - 0.1 * i) * 7) * strength
        if (i && a > 0) this.plate(5, allies[i], c, 3.84, 2.84, a * 0.47, t, t)
      }
    }
    if (k === 3) {
      this.plate(3, q, c, 3.45, 3.45, strength * 0.76, t, -0.067 * t)
    }
  }
  // Most of the 60+ barrels on a long train share a frame. Only a
  // bounded number of accents is needed; the live 3D shells always draw.
  turret(s, t, f, busy) {
    if (this.count >= (busy ? 33 : 59)) return
    const { gun, age, hue, a, b, seed } = s
    const light = gun === 'burst' || gun === 'cannon' || gun === 'flak'
    const heavy = gun === 'gauss' || gun === 'plasma' || gun === 'orbit' || gun === 'void'
    if (busy && !heavy && seed % 4 !== 0) return
    if (age < 0.146) this.glint(a, hue, light ? 1.38 : 2.05, clamp(1 - age / 0.146) * 0.72)
    if (light && (!s.tier || seed % 2)) return
    const color = tones[gun] ?? hue
    if (t < 1) {
      if (gun === 'orbit') this.disk(1, b, color, 3.17 - 1.39 * t, t * 0.87, t * 0.32)
      if (gun === 'void') {
        arc.lerpVectors(a, b, t)
        arc.y += 4 * t * (1 - t) * 1.85
        this.plate(4, arc, color, 0.59 + t, 0.5 + 0.87 * t, 0.82, t, -age * 0.71)
      }
      return
    }
    const scale = (heavy ? 3.72 : light ? 0.97 : 2.06) * (1 + 0.047 * s.tier)
    const alpha = (1 - f * f) * (busy ? 0.51 : 0.81)
    if (f < 0.58) this.glint(b, color, scale * 0.9, alpha * 0.74)
    if (light) return
    if (gun === 'arc' || gun === 'laser') {
      if (!busy) for (const other of s.targets.slice(1, 4)) this.glint(other.to, color, 1.29, alpha * 0.43)
    }
    const kind = styles[gun] ?? 2
    const r = scale * (0.32 + 0.84 * Math.sqrt(f))
    const ground = landing.copy(b)
    ground.y = Math.min(ground.y, 0.23)
    if (!busy && (gun === 'rocket' || gun === 'barrage')) {
      const reach = blast(s).radius * (1 - (1 - f) ** 3)
      // The bright lip sits at 81.5% of a pressure plate's radius.
      this.disk(2, ground, color, reach / 0.815, alpha * (1 - f), f * 0.19, f)
      return true
    } else if (gun === 'void' || gun === 'acid')
      this.plate(kind, b, color, r, r * 0.63, alpha, f, -0.68 * f + (seed % 8))
    else this.disk(kind, ground, color, r, alpha, f * (kind === 6 ? 0.07 : 0.19) + (seed % 7), f)
  }

  // Companion techniques have their own short-lived surface animations.
  // The existing cast logic owns targets, hit tests and status durations.
  cast(style, id, color, targets, centers, origin = 0) {
    if (!centers.length) return
    if (!centers[origin]) origin = 0
    const source = centers[origin].clone()
    source.y += 0.91
    if (this.events.length >= 3) this.events.shift()
    this.events.push({
      style,
      age: 0,
      id,
      color,
      source,
      origin,
      targets: targets.slice(0, 10).map((e) => new T.Vector3(e.x, e.y, e.z)),
      centers,
    })
  }
  advance(dt) {
    for (let i = this.events.length - 1; i >= 0; i--) {
      if ((this.events[i].age += dt) > 1.68) this.events.splice(i, 1)
    }
  }
  support() {
    for (const event of this.events) {
      const { age, style, color, id, targets, centers } = event
      const defense = style === 1 || style === 2 || style === 5
      const points = defense ? centers : targets
      for (const [i, p] of points.entries()) {
        const ageAt = age - contact(event, i)
        const t = clamp(ageAt / 1.04)
        const alpha = clamp(ageAt * 10) * clamp((1 - t) * 2.58)
        if (alpha === 0) continue
        const spin = (id % 10) * 0.137 + t * 0.143
        const k = [1, 5, 1, 3, 6, 2, 1, 2][style]
        const r = (defense ? 3.61 : style === 6 ? 4.43 : 3.35) * (0.44 + 0.56 * (1 - (1 - t) ** 4))
        if (defense) {
          if (style === 1) this.plate(5, p, color, r, r * 0.85, alpha * 0.73, t, spin)
          else {
            rising.copy(p)
            rising.y += 3.34 * t - 1.6
            this.disk(k, rising, color, r, alpha * 0.93, spin, t)
          }
        } else {
          const deck = landing.copy(p)
          deck.y = Math.min(0.38, p.y)
          this.disk(k, deck, color, r, alpha * 0.94, spin, t)
          if (style === 3 || style === 6) this.plate(k, p, color, r * 0.76, r * 0.76, alpha * 0.73, t, -spin)
          if (style === 7) this.disk(k, p, color, r * 1.35, alpha * 0.66, spin, t)
        }
        this.glint(p, color, r * 1.13, alpha * clamp(1 - 1.85 * t))
      }
    }
  }
}
const landing = new T.Vector3(),
  arc = new T.Vector3(),
  rising = new T.Vector3()
const styles = { frost: 3, void: 4, acid: 4, gauss: 1, orbit: 1, arc: 6, plasma: 6, ember: 6, saw: 1 }
const tones = {
  ember: 0xff561c,
  void: 0x9850ff,
  acid: 0x98ff4d,
  plasma: 0xff55bb,
  arc: 0xbf77ff,
  frost: 0x55ddff,
  gauss: 0x47fcff,
}
