import * as T from 'three'
import { random } from './harborLight.js'

const common = `
  uniform sampler2D weather;
  uniform vec3 sun, mist;
  uniform float dawn, squall, time, travel, flash, vapour;
  float sq(float v) { return v*v; }
`

// Draw the sky last among opaque surfaces. The clouds have two wind speeds,
// a silver lining on the lower edge and openings for shafts of sunlight.
const heavens =
  common +
  `
varying vec3 sight;
// One broad, branching discharge. The stepped silhouette persists for the
// whole pulse, unlike the rain and the two independently advected decks.
float branch(float x,float y,float jitter,float slope) {
  float u=texture2D(weather,vec2(y*2.8,jitter)).r-.5;
  float v=texture2D(weather,vec2(y*11.3,jitter+.31)).r-.5;
  return abs(x-slope*y+u*.074+v*.037);
}
void main() {
  vec3 ray=normalize(sight);
  float y=max(-.02,ray.y);
  float angle=atan(ray.x,-ray.z);
  float dist=length(ray-sun);
  float glow=exp(-dist*4.);
  vec3 top=mix(vec3(.069,.041,.162),vec3(.188,.343,.58),dawn);
  vec3 sky=mix(mist,top,smoothstep(-.026,.40,y));
  sky+=vec3(.70,.136,.043)*glow;
  sky+=vec3(.35,.125,.068)*exp(-sq(y*10.))*(.36+.64*dawn);
  vec2 uv=vec2(angle*.795775+time*.007,y*2.6);
  vec2 land=vec2(angle*1.27324,.3);
  float ridge=.1*texture2D(weather,land).r+.018*texture2D(weather,land*2.5).r;
  float high=texture2D(weather,uv*vec2(1.2,1.72)+vec2(-time*.003,.2)).r;
  uv.y+=high*.053+.035*cos(5.*angle);
  float billow=texture2D(weather,uv).r;
  float n=billow*.74+high*.26;
  float cloud=n+.17*squall+.13*smoothstep(.09,.3,y)-.29*exp(-9.*dist);
  float cover=smoothstep(.46,.58,cloud)*smoothstep(-.01,.082,y);
  vec3 vapor=mix(vec3(.29,.129,.252),vec3(.872,.461,.33),dawn);
  vapor=mix(vapor,top*.54,smoothstep(.55,.8,cloud)*.86+.12*squall);
  vapor+=vec3(1.,.34,.177)*(.096+glow)*smoothstep(.35,.65,high);
  sky=mix(sky,vapor,cover);
  sky+=vec3(.91,.324,.184)*(.28+glow)*exp(-sq((cloud-.498)*22.))*smoothstep(.0,.065,y);
  float sunAngle=atan(sun.x,-sun.z);
  float spoke=atan(y-sun.y,angle-sunAngle);
  float shafts=texture2D(weather,vec2(spoke*1.27324,.1+time*.012)).r;
  sky+=vec3(1.2,.46,.107)*exp(-dist*15.);
  sky+=vec3(.71,.37,.15)*glow*(1.-cover*.86)*max(.0,shafts-.36);
  float disk=1.-smoothstep(.036,.039,dist);
  sky+=vec3(2.1,1.77,1.14)*disk*(1.-.69*cover);
  sky=mix(sky,mist*.83+glow*vec3(.50,.22,.07),.74*(1.-smoothstep(ridge-.003,ridge,y)));
  if(flash>.001){
    float id=floor((time+6.25)/6.9);
    float x=angle-sunAngle+(sun.x<-.58?.14:.57)+.096*cos(id*7.1);
    float bolt=branch(x,y,id*.36,-.61);
    float fork=branch(x+.104,y,id*.35,.39);
    float shape=min(bolt,fork+max(.0,y-.112));
    float halo=exp(-shape*76.)*.53+1.48*exp(-shape*780.);
    sky+=flash*(vec3(.59,.46,1.)*halo+vec3(.15,.11,.27)*(.3+cover));
  }
  sky=mix(mist+vec3(.37,.14,.045)*pow(max(0.,dot(ray,sun)),6.),sky,smoothstep(.0,.037,y));
  gl_FragColor=vec4(sky,1.);
  #include <colorspace_fragment>
}
`

const swells =
  common +
  `
varying vec4 sea;
varying vec3 slope;
void wave(vec2 p, vec2 k, float phase, float amplitude) {
  float t=dot(p,k)+phase;
  slope+=amplitude*vec3(sin(t),k*cos(t));
}
void main(){
  vec2 p=position.xz+vec2(travel,0.);
  slope=vec3(0.);
  wave(p,vec2(.47,1.05),time*1.89,.165);
  wave(p,vec2(-.87,.52),time*1.46,.123);
  wave(p,vec2(.96,1.89),-time*2.7,.068);
  wave(p,vec2(.21,-2.32),time*2.98,.042);
  slope*=mix(.74,1.6,squall)*(1.-smoothstep(28.,64.,length(position.xz)));
  sea=vec4(position.x,-1.45+slope.x,position.z,slope.x);
  gl_Position=projectionMatrix*viewMatrix*vec4(sea.xyz,1.);
}`

const surface =
  common +
  `
uniform vec4 beacon, coastline;
uniform vec3 quay;
varying vec4 sea;
varying vec3 slope;
void main() {
  vec3 eye=cameraPosition-sea.xyz;
  vec2 shore=sea.xz;
  vec2 p=shore+vec2(travel,0.);
  float d=length(shore);
  vec3 view=normalize(eye);
  vec2 uv=p*vec2(.041,.092);
  vec4 cloud=texture2D(weather,uv*.54+vec2(.017,-.023)*time);
  vec4 rip=texture2D(weather,uv+vec2(.11*cloud.r,.036*time));
  vec2 wind=(rip.gb-.5)*.4+(cloud.gb-.5)*.37;
  vec3 n=normalize(vec3(-slope.y+wind.x,1.,-slope.z+wind.y));
  vec3 ray=reflect(-view,n);
  float sky=smoothstep(.07,1.12,ray.y);
  float sunlit=max(0.,dot(sun,ray));
  float gold=pow(sunlit,6.);
  float path=abs(dot(normalize(eye.xz+vec2(.0001)),vec2(-sun.z,sun.x))+.71*wind.x);
  float line=exp(-11.*path)*smoothstep(-.1,.4,-dot(eye.xz,sun.xz));
  vec3 deep=mix(vec3(.021,.029,.113),vec3(.038,.091,.21),dawn);
  vec3 shallow=mix(vec3(.086,.081,.239),vec3(.218,.177,.259),dawn);
  vec3 color=mix(deep,shallow,smoothstep(-.49,.49,sea.w+cloud.r*.46-.19));
  color*=.58+.47*rip.r;
  vec3 light=mist*(.63-.28*squall)+vec3(.33,.13,.058)*gold;
  color=mix(color,light,.54*(1.-sky));
  color+=vec3(1.,.47,.143)*(.091*line+.084*gold);
  float depth=smoothstep(5.,67.,d);
  float glitter=smoothstep(.70,.994,sunlit+wind.y*.55+depth*.085);
  float streak=smoothstep(.34,.84,rip.r+wind.y+wind.x*.7);
  color+=vec3(1.,.59,.19)*line*(.26+1.84*streak)*glitter;
  color+=vec3(1.35,.814,.382)*smoothstep(.984,.995,sunlit);
  // Local reflection of the trestle, with regularly spaced pier piles.
  float z=abs(shore.y);
  float pier=length(vec2(mod(p.x+3.6,7.2)-3.6,z-2.18));
  float edge=min(z-2.54,pier-.84);
  float shadow=1.-smoothstep(-.22,2.54,edge+wind.y*1.83);
  color=mix(color,vec3(.048,.043,.071),shadow*.82);
  float rim=length(vec2(mod(p.x+wind.x*4.+3.6,7.2)-3.6,(z-2.51)*.29));
  color+=vec3(1.,.37,.067)*(.091+streak*.58)*exp(-1.47*rim*rim);
  float dock=length(max(abs(shore-vec2(quay.x,-8.7))-vec2(quay.y,6.3),vec2(0.)));
  float rock=length(shore-beacon.xy)-beacon.z;
  float nearby=min(min(pier-.64,rock),mix(50.,dock,quay.z));
  color*=.56+.44*smoothstep(.0,3.4,nearby);
  color+=vec3(1.,.49,.16)*beacon.w*exp(-.081*max(.0,rock))*
      exp(-.28*sq(shore.x-beacon.x+wind.x*11.))*(.4+streak*2.);
  #ifndef SIMPLE
  // Project the breakwater silhouette into the chop. Its posts repeat
  // at the same interval and follow the same parallax as the geometry.
  vec2 forward=vec2(-coastline.y,-coastline.x);
  vec2 q=shore-coastline.zw;
  float towards=dot(-view.xz,forward);
  float range=max(.0,(54.-dot(q,forward))/max(.2,towards));
  vec2 hit=q-view.xz*range;
  float quayX=dot(hit,vec2(coastline.x,-coastline.y))+wind.x*11.;
  float gap=abs(mod(quayX+19.5,39.)-19.5);
  float column=abs(mod(gap+2.145,4.29)-2.145);
  float reflection=smoothstep(.0,7.,range)*(1.-smoothstep(78.,95.,abs(quayX)))*smoothstep(.0,.45,towards)*smoothstep(13.,38.,d)*
     (1.-smoothstep(13.,18.,gap))*(1.-smoothstep(3.,18.,range*view.y+wind.y*5.));
  color=mix(color,vec3(.127,.075,.117),reflection*.36);
  color+=vec3(1.,.42,.109)*reflection*exp(-sq(column)*2.3)*(.18+streak*1.61);
  #endif
  float surf=smoothstep(.45,.89,sea.w+wind.y*.6+cloud.r*.5+streak*.19);
  float foam=smoothstep(.45,.71,rip.r+wind.y*.34+.19*cloud.r)*
    (1.-smoothstep(.0,1.32,abs(nearby-.89+wind.x*2.54)));
  color=mix(color,vec3(.8,.784,.92),min(1.,surf*.7+foam*.79));
  float fade=smoothstep(37.,122.,d);
  color=mix(color,mist+vec3(.37,.14,.045)*gold,fade*.89);
  color=mix(color,mist*1.27+vec3(.164,.066,.106),vapour*smoothstep(17.,64.,d)*(.63+.34*cloud.r));
  color+=vec3(.13,.14,.25)*flash*(1.-sky);
  vec3 horizon=mist+vec3(.37,.14,.045)*pow(max(0.,dot(-view,sun)),6.);
  gl_FragColor=vec4(mix(color,horizon,smoothstep(87.,136.,d)),1.);
  #include <colorspace_fragment>
}
`

// Denser in the foreground. The outer flat apron extends to the horizon
// even from the most distant overhead inspection camera.
function grid(n) {
  const g = new T.PlaneGeometry(1, 1, n, n)
  const pos = g.attributes.position
  const expand = (a) => 42 * a + 80 * a ** 5 + 698 * a ** 21
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, expand(pos.getX(i) * 2), 0, -expand(pos.getY(i) * 2))
  return g
}

export function tidalBay(root, uniforms, lite) {
  const sky = new T.Mesh(
    new T.SphereGeometry(780, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      fragmentShader: heavens,
      vertexShader: `varying vec3 sight;
      void main(){sight=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    }),
  )
  const water = new T.Mesh(
    grid(lite ? 76 : 132),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: swells,
      fragmentShader: surface,
      defines: lite ? { SIMPLE: 1 } : {},
    }),
  )
  sky.renderOrder = 10
  water.renderOrder = 8
  root.add(water, sky)
  return sky
}

export function rain(root, uniforms) {
  const rnd = random(4518)
  const positions = [],
    uv = []
  for (let i = 0; i < 1650; i++) {
    const x = rnd(),
      y = rnd(),
      z = rnd()
    for (const index of [0, 1, 2, 2, 1, 3]) {
      positions.push(x, y, z)
      uv.push(index % 2, index >> 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const m = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      forceSinglePass: true,
      vertexShader:
        common +
        `
    varying float alpha;
    void main(){
      vec3 p=position;
      float u=fract(p.y-time*(.85+.33*p.x));
      p.x=mod(p.x*64.-travel+u*6.2,64.)-32.;
      p.z=p.z*38.-19.;
      p.y=u*19.-1.45;
      vec4 v=modelViewMatrix*vec4(p,1.);
      v.xy+=vec2((uv.x-.5)*min(.036,max(.009,-v.z*.00172))+uv.y*.23,uv.y*.68);
      alpha=squall*uv.y*(.19+position.z*.26)*smoothstep(3.,9.,-v.z)*smoothstep(.0,.09,u)*(1.-smoothstep(.83,1.,u));
      gl_Position=projectionMatrix*v;
    }`,
      fragmentShader: `varying float alpha;
    void main(){
      gl_FragColor=vec4(.83,.91,1.,alpha);
      #include <colorspace_fragment>
    }`,
    }),
  )
  root.add(m)
  m.frustumCulled = false
  return m
}

// The wake follows the simulation's actual swimmers. A fan and a handful
// of ballistic droplets for each contact share one instanced draw, including
// the heavier spindrift thrown up by the trestle piers.
export class Wash {
  constructor(root, uniforms, lite) {
    const rnd = random(1908),
      positions = []
    for (let i = -3; i <= 2; i++) {
      positions.push(
        i / 3,
        0,
        0,
        i / 3,
        1,
        0,
        (i + 1) / 3,
        0,
        0,
        (i + 1) / 3,
        0,
        0,
        (i + 1) / 3,
        1,
        0,
        i / 3,
        1,
        0,
      )
    }
    this.fan = positions.length / 3
    for (let i = 0; i < (lite ? 6 : 17); i++) {
      const seed = rnd() + 1
      positions.push(-1, 0, seed, 1, 0, seed, 0, 1, seed)
    }
    const g = new T.InstancedBufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    const data = new T.InstancedInterleavedBuffer(new Float32Array(192 * 8), 8).setUsage(T.DynamicDrawUsage)
    g.setAttribute('source', new T.InterleavedBufferAttribute(data, 4, 0))
    g.setAttribute('trail', new T.InterleavedBufferAttribute(data, 4, 4))
    this.data = data
    const m = (this.mesh = new T.Mesh(
      g,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
        forceSinglePass: true,
        vertexShader:
          common +
          `
        attribute vec4 source,trail;
        varying vec3 foam;
        void main(){
          vec2 flow=trail.xy;
          vec2 side=vec2(flow.y,-flow.x);
          float k=source.z;
          float seed=position.z;
          vec2 p=source.xy;
          float y=source.w;
          if(seed<.1){
            float width=.85+.82*position.y;
            p+=k*(flow*(2.84*position.y-.78+abs(position.x)*.6)+side*position.x*width);
            y+=.1+.19*abs(position.x)+.096*sin(8.*time+trail.w*12.+position.x*6.);
            foam=vec3(position.xy,trail.z);
          } else {
            float u=fract(time*1.63+seed+trail.w);
            float s=sin(seed*92.3);
            p+=k*(flow*(.26+u*.94)+side*s*(.79+u));
            y+=u*(1.-u)*k*(2.11+3.71*fract(seed*30.7));
            foam=vec3(2.,0.,trail.z*(1.-u*u));
          }
          vec4 v=viewMatrix*vec4(p.x,y,p.y,1.);
          if(seed>.1) v.xy+=position.xy*vec2(.029,.081)*k;
          gl_Position=projectionMatrix*v;
        }`,
        fragmentShader: `
        varying vec3 foam;
        void main(){
          float alpha=foam.z;
          if(foam.x<=1.01){
            float y=foam.y;
            float line=abs(abs(foam.x)-.63-.14*y);
            alpha*=.87*(1.-smoothstep(.025,.34,line))*smoothstep(.0,.18,y)*(1.-smoothstep(.24,1.,y));
          }
          gl_FragColor=vec4(.84,.85,1.,alpha);
          #include <colorspace_fragment>
        }`,
      }),
    ))
    m.frustumCulled = false
    root.add(m)
  }
  push(x, z, size, y, u, v, strength, seed) {
    if (this.count >= 192) return
    const a = this.data.array
    let j = this.count++ * 8
    a[j++] = x
    a[j++] = z
    a[j++] = size
    a[j++] = y
    a[j++] = u
    a[j++] = v
    a[j++] = strength
    a[j] = seed
  }
  sync(b, t, motion, lite) {
    const { meters, leg } = b.bell
    this.count = 0
    for (const e of b.enemies || []) {
      if (!e.tide || e.hp <= 0 || e.kind === 'wingbeast' || e.clung || e.underground || Math.abs(e.z) < 3.06)
        continue
      const dx = e.x - e.goal,
        z = e.z,
        d = Math.hypot(dx, z)
      this.push(e.x, z, e.size, Math.max(-1.24, e.y - e.size * 0.8), dx / d, z / d, 0.82, e.id * 0.61)
      if (this.count >= 160) break
    }
    if (motion && leg !== 3) {
      for (let i = -7; i <= 7; i++) {
        const x = i * 7.2 - (meters % 7.2)
        const seed = i + Math.floor(meters / 7.2)
        const s = seed % 2 ? 1 : -1
        const life = Math.max(0, Math.sin(t * 3.7 - seed * 2.71))
        if (!life) continue
        this.push(x, 2.83 * s, leg === 1 ? 1.62 : 1.19, -1.22, -0.8, s * 0.6, life * 0.89, seed)
      }
    }
    const geo = this.mesh.geometry
    geo.instanceCount = this.count
    geo.setDrawRange(0, motion ? this.fan + (lite ? 6 : 17) * 3 : this.fan)
    this.mesh.visible = this.count > 0
    this.data.needsUpdate = true
  }
}

// Wind-blown fog lies across the distant quay, behind both combat lanes.
// It is attached to the shoreline so circling the train sees the end of
// the bank instead of a screen-space veil.
export function fogBank(city, uniforms) {
  const g = new T.PlaneGeometry(236, 12)
  const fog = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      forceSinglePass: true,
      side: T.DoubleSide,
      vertexShader: `
      varying vec2 uvFog;
      void main(){
        uvFog=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
      fragmentShader:
        common +
        `
      varying vec2 uvFog;
      void main(){
        vec2 p=uvFog*vec2(3.2,.43)+vec2(time*.008,.18);
        float a=texture2D(weather,p).r;
        float b=texture2D(weather,p*2.+vec2(time*.022,0.)).r;
        float h=uvFog.y*1.86-a*.57-b*.22;
        float density=exp(-5.7*h*h)*smoothstep(.0,.12,uvFog.y);
        density*=smoothstep(.0,.16,min(uvFog.x,1.-uvFog.x));
        vec3 color=mist*.94+vec3(.154,.124,.126);
        gl_FragColor=vec4(color,density*vapour*(a+b)*.79);
        #include <colorspace_fragment>
      }`,
    }),
  )
  fog.position.set(0, 4.49, -38.51)
  city.add(fog)
}
