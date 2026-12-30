import * as T from 'three'

// A quarter-resolution bright pass, separable two-scale bloom and one finish
// pass. No intermediate sRGB conversions. The large radius and depth sampler
// are compiled out below the film tier.
const vertexShader = `
varying vec2 st;
void main(){st=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`
const down = `
uniform sampler2D plate;
uniform vec2 stepXY;
varying vec2 st;
vec3 cut(vec2 uv) {
 vec3 c=texture2D(plate,uv).rgb;
 float key=max(c.r,max(c.g,c.b));
 return min(c,vec3(6.))*smoothstep(.78,1.82,key)*.25;
}
void main(){
 vec2 halfT=vec2(stepXY.x,-stepXY.y);
 gl_FragColor=vec4(cut(st+stepXY)+cut(st-stepXY)+cut(st+halfT)+cut(st-halfT),1.);
}`
const blur = `
uniform sampler2D plate;
uniform vec2 stepXY;
varying vec2 st;
void main(){
 vec3 c=texture2D(plate,st).rgb*.227027;
 c+=.316216*(texture2D(plate,st+1.384615*stepXY).rgb+texture2D(plate,st-1.384615*stepXY).rgb);
 c+=.070270*(texture2D(plate,st+3.230769*stepXY).rgb+texture2D(plate,st-3.230769*stepXY).rgb);
 gl_FragColor=vec4(c,1.);
}`

const final = `
uniform sampler2D plate,bloom;
uniform vec2 stepXY;
varying vec2 st;
#ifdef FILM
uniform sampler2D halo;
uniform highp sampler2D depthPlate;
uniform vec2 range;
uniform float px,portrait;
#ifdef HEADLIGHTS
uniform vec3 eye,bulb,second,direction,centerBulb,beamHue;
uniform mat4 inv;
uniform float lamps;
#endif
float viewZ(vec2 s){
 float d=texture2D(depthPlate,s).r;
 return range.x*range.y/(range.y+(range.x-range.y)*d);
}
float span(float v,float r) {
 return clamp(v/r-.06,-.74,.74)*(1.-smoothstep(1.2*r,6.2*r,abs(v)));
}
float pairAO(vec2 d,float z,float r) {
 float a=z-viewZ(st+d);
 float b=z-viewZ(st-d);
 return max(span(a,r)+span(b,r),0.);
}
#ifdef HEADLIGHTS
float dust(vec3 origin, vec3 axis,vec3 rd,float dist,float k) {
 vec3 v=eye-origin;
 float ab=dot(axis,rd);
 float travel=(ab*dot(axis,v)-dot(rd,v))/max(.018,1.-ab*ab);
 vec3 pos=v+rd*travel;
 float along=dot(pos,axis);
 vec3 delta=pos-along*axis;
 float width=(.105+.143*max(along,0.))*k;
 float m=dot(delta,delta)/(width*width);
 return (.1+.9*exp(-m*1.54))*exp(-m*.26)*smoothstep(-.05,.21,along)
       *(1.-smoothstep(.35,5.85,along))*smoothstep(0.,width,dist-travel)
       *smoothstep(.05,1.4,travel)/(1.+1.84*max(along,0.));
}
#endif
#endif
vec3 finish(vec3 x){
 x=max(x,vec3(0));
 float top=max(x.r,max(x.g,x.b));
 float shoulder=.62;
 float t=max(0.,top-shoulder);
 float mapped=shoulder+t/(1.+t/(1.-shoulder));
 vec3 c=x*min(1.,mapped/max(top,.0001));
 float screen=1.-1./(1.+t*.125);
 c=mix(c,vec3(mapped),screen);
 return c;
}
void main(){
 vec4 sampleColor=texture2D(plate,st);
 vec3 base=sampleColor.rgb;
 vec3 light=texture2D(bloom,st).rgb;
 vec2 ndc=st*2.-1.;
 #ifdef STAND
    // The inspect canvas is transparent over the selected UI theme.
    sampleColor.a=clamp(sampleColor.a,0.,1.);
    base/=max(sampleColor.a,.00001);
 #endif
 #ifdef FILM
    light=light*.164+texture2D(halo,st).rgb*.127;
    float z=viewZ(st);
    float r=clamp(.12*px/z,1.5,23.);
    vec2 d=stepXY*r;
    float v=r*z/px;
    float occl=pairAO(vec2(d.x,0),z,v)+pairAO(vec2(0,d.y),z,v)
        +pairAO(d*.52,z,v*.7)+pairAO(vec2(-d.x,d.y)*.52,z,v*.7);
    occl+=.61*(pairAO(vec2(d.x*.27,0),z,v*.36)+pairAO(vec2(0,d.y*.27),z,v*.36));
    // Additive cannon fire has no depth of its own. Do not stamp the
    // silhouette of the hull behind it onto a bright flame or marker.
    float opaque=1.-smoothstep(.72,1.28,max(base.r,max(base.g,base.b)));
    base*=1.-min(occl*.208,.66)*(1.-smoothstep(18.,28.,z))*opaque;
    #ifdef HEADLIGHTS
      vec4 farPoint=inv*vec4(ndc,1.,1.);
      vec3 travel=farPoint.xyz/farPoint.w-eye;
      vec3 ray=normalize(travel);
      if(lamps>0.){
        float dist=length(travel)*(z/range.y);
        float torch=dust(bulb,direction,ray,dist,1.)+dust(second,direction,ray,dist,1.);
        float center=lamps>1.5?dust(centerBulb,direction,ray,dist,1.82):0.;
        light+=(torch*.32+center*.093)*beamHue;
      }
      #ifdef YARD
        // A distant station roof can soften. Threats and track signals
        // during play always remain in focus.
        float blur=smoothstep(1.17*length(eye),1.99*length(eye)+3.,z);
        // Only the dedicated portrait camera uses shallow depth of field.
        // Reject neighbouring foreground samples at the outline, otherwise a
        // bright hat or a dark plait smears into the locomotive behind it.
        if(portrait>.5) {
          float defocus=smoothstep(4.95,6.88,z);
          if(defocus>.001){
            vec2 radius=stepXY*defocus*clamp(.0053*px,3.1,10.);
            vec3 gather=base;
            float total=1.;
            for(int j=0;j<16;j++){
              float a=float(j)*2.3999632;
              vec2 tap=st+radius*sqrt((float(j)+.5)/16.)*vec2(sin(a),cos(a));
              vec3 s=texture2D(plate,tap).rgb;
              float weight=smoothstep(4.82,5.36,viewZ(tap))*(1.+min(1.9,dot(s,vec3(.45,.47,.08))));
              gather+=s*weight;
              total+=weight;
            }
            base=mix(base,gather/total,.965*defocus);
            base*=1.-.24*defocus;
          }
        }else if(blur>.001){
          vec2 radius=stepXY*blur*2.25;
          vec3 farBlur=vec3(0.);
          for(int i=0;i<6;i++){
            float a=float(i)*1.04719755;
            farBlur+=texture2D(plate,st+radius*vec2(sin(a),cos(a))).rgb;
          }
          base=mix(base,farBlur*(1./6.),blur*.75);
        }
        float fog=smoothstep(10.,31.,z)*.24;
        vec3 mist=mix(vec3(.117,.098,.192),vec3(.84,.287,.083),pow(max(0.,dot(ray,normalize(vec3(-1.,.07,-.32)))),18.));
        base=mix(base,mist,fog);
      #endif
    #endif
 #else
    light*=.182;
 #endif
 float vig=dot(ndc,ndc);
 #ifdef YARD
   base=(base+light)*vec3(1.04,1.014,1.01)*(1.06-.215*vig);
 #else
   base=(base+light*.79)*(1.028-.058*vig);
 #endif
 float l=dot(base,vec3(.21,.72,.07));
 base=mix(vec3(l),base,1.065);
 base=finish(base);
 base+=vec3(.0016,.0025,.006)*(1.-smoothstep(.0,.225,l));
 gl_FragColor=vec4(base,1.);
 #include <colorspace_fragment>
 #ifdef STAND
    vec3 edgeGlow=min(vec3(.78),light*1.92)*(1.-sampleColor.a);
    gl_FragColor=vec4(gl_FragColor.rgb*sampleColor.a+edgeGlow,sampleColor.a+max(edgeGlow.r,max(edgeGlow.g,edgeGlow.b)));
 #endif
}
`

function sampleCount(gl, film, pixels) {
  if (pixels > 1650000) return 0
  const supports = (type) =>
    Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, type, gl.SAMPLES) || [])
  const depth = supports(gl.DEPTH_COMPONENT24)
  const counts = supports(gl.RGBA16F).filter((n) => n <= 4 && depth.includes(n))
  // Some WebGL2 drivers expose only 4x MSAA. Keep the small ultra
  // viewports antialiased there as well.
  if (!film && pixels < 920000 && counts.includes(4) && !counts.includes(2)) return 4
  return Math.max(0, ...counts.filter((n) => n <= (film ? 4 : 2)))
}

export function lens(renderer, style, film) {
  const post = new T.Scene(),
    ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const sz = renderer.getDrawingBufferSize(new T.Vector2())
  const gl = renderer.getContext()
  const V = () => ({ value: new T.Vector3() })
  const fx = {
    portrait: { value: 0 },
    beamHue: V(),
    bulb: V(),
    second: V(),
    centerBulb: V(),
    direction: V(),
    eye: V(),
    lamps: { value: 0 },
    stepXY: { value: new T.Vector2() },
    range: { value: new T.Vector2() },
    px: { value: 0 },
    inv: { value: new T.Matrix4() },
    plate: { value: null },
    halo: { value: null },
    bloom: { value: null },
    depthPlate: { value: null },
  }
  const shader = (f, defines = {}) =>
    new T.ShaderMaterial({
      defines,
      uniforms: fx,
      vertexShader,
      fragmentShader: f,
      depthWrite: false,
      depthTest: false,
      toneMapped: false,
    })
  const cut = shader(down),
    soft = shader(blur)
  const defs = {}
  if (film) defs.FILM = 1
  if (style === 'yard') defs.YARD = 1
  if (style === 'stand') defs.STAND = 1
  else if (film) defs.HEADLIGHTS = 1
  const comp = shader(final, defs)
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), cut)
  quad.frustumCulled = false
  post.add(quad)
  const size = (n, m) => Math.max(1, Math.floor(n / m))
  const target = (n, d = false) =>
    new T.WebGLRenderTarget(size(sz.x, n), size(sz.y, n), {
      type: T.HalfFloatType,
      format: T.RGBAFormat,
      depthBuffer: d,
      samples: d ? sampleCount(gl, film, sz.x * sz.y) : 0,
    })
  const plate = target(1, true),
    a = target(4),
    b = target(4),
    c = film ? target(8) : null,
    e = film ? target(8) : null
  if (film) {
    plate.depthTexture = new T.DepthTexture(plate.width, plate.height, T.UnsignedIntType)
    fx.depthPlate.value = plate.depthTexture
    fx.halo.value = e.texture
  }
  fx.bloom.value = a.texture
  function pass(shader, from, to, dx, dy) {
    quad.material = shader
    fx.plate.value = from.texture
    fx.stepXY.value.set(dx / from.width, dy / from.height)
    renderer.setRenderTarget(to)
    renderer.render(post, ortho)
  }
  function resize() {
    renderer.getDrawingBufferSize(sz)
    if (plate.width === sz.x && plate.height === sz.y) return
    plate.samples = sampleCount(gl, film, sz.x * sz.y)
    plate.setSize(sz.x, sz.y)
    for (const sub of [a, b]) sub.setSize(size(sz.x, 4), size(sz.y, 4))
    for (const sub of [c, e]) sub?.setSize(size(sz.x, 8), size(sz.y, 8))
  }
  function lamps(head) {
    fx.lamps.value = 0
    if (!head?.accents[0]?.visible) return
    head.accents[0].getWorldPosition(fx.bulb.value)
    head.accents[1].getWorldPosition(fx.second.value)
    fx.direction.value.set(1, -0.153, 0).transformDirection(head.frame.matrixWorld)
    fx.lamps.value = 1
    const hue = fx.beamHue.value
    if (head.key === 'head-0') {
      fx.centerBulb.value.set(3.2, 2.238, 0).applyMatrix4(head.frame.matrixWorld)
      fx.lamps.value = 2
    }
    if (head.key === 'head-2') hue.set(0.48, 0.27, 1)
    else if (head.key === 'head-3') hue.set(0.17, 0.81, 1)
    else if (head.key === 'head-6') hue.set(0.38, 1, 0.85)
    else hue.set(1, 0.6, 0.18)
  }
  return {
    paint(scene, camera, head, portrait = false) {
      resize()
      const restore = renderer.info.autoReset
      renderer.info.autoReset = false
      renderer.info.reset()
      try {
        renderer.setRenderTarget(plate)
        renderer.render(scene, camera)
        pass(cut, plate, a, 1, 1)
        pass(soft, a, b, 1.16, 0)
        pass(soft, b, a, 0, 1.16)
        if (film) {
          pass(soft, a, c, 3.35, 0)
          pass(soft, c, e, 0, 1.58)
          fx.portrait.value = portrait ? 1 : 0
          fx.range.value.set(camera.near, camera.far)
          fx.eye.value.copy(camera.position)
          fx.inv.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
          fx.px.value = plate.height * 0.5 * camera.projectionMatrix.elements[5]
          lamps(head)
        }
        pass(comp, plate, null, 1, 1)
      } finally {
        renderer.setRenderTarget(null)
        renderer.info.autoReset = restore
      }
    },
    dispose() {
      for (const item of [plate, a, b, c, e, cut, soft, comp, quad.geometry]) item?.dispose()
    },
  }
}
