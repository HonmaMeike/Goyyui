import * as T from 'three'
import {Batch,random,group,vec,glow,TAU} from '../../src/scene.js'

const sides=[-1,1]
function skybox(scene){
  const src=document.getElementById('horizon')
  const tex=new T.Texture(src)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=T.MirroredRepeatWrapping
  tex.needsUpdate=true
  const shader=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:{art:{value:tex}},
    vertexShader:`varying vec3 ray;
    void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D art;
    varying vec3 ray;
    void main(){
      vec3 n=normalize(ray);
      float u=atan(n.x,n.z)/3.14159265+1.287;
      float v=clamp(n.y*1.99+.39,.006,.993);
      vec3 sky=texture2D(art,vec2(u,v)).rgb;
      sky=mix(sky,vec3(.053,.14,.441),smoothstep(.29,.7,n.y));
      sky=mix(vec3(.641,.407,.426),sky,smoothstep(-.19,-.014,n.y));
      float d=length(n-normalize(vec3(-.31,.091,-.951)));
      sky+=vec3(1.,.60,.2)*(.67*exp(-d*8.)+1.4*exp(-d*48.)+.84*(1.-smoothstep(.048,.05,d)));
      gl_FragColor=vec4(sky,1.);
      #include <colorspace_fragment>
    }`
  })
  const sky=new T.Mesh(new T.SphereGeometry(183,48,24),shader)
  sky.renderOrder=-5
  sky.frustumCulled=false
  scene.add(sky)
  return sky
}

function steelway(scene){
  const fixed=new Batch(), ties=new Batch(), lamps=new Batch()
  const dark=0x22232d,blue=0x39495a,oxide=0x8a4531
  fixed.box(0x171c29,0,-.462,0,330,.178,4.54)
  for(const s of sides){
    fixed.box(blue,0,-.05,s*.995,330,.22,.095)
    fixed.box(0x8794a6,0,.075,s*.995,330,.075,.172)
    fixed.box(0x5b5457,0,-.157,s*.995,330,.04,.21)
    fixed.box(oxide,0,-.82,1.91*s,330,1.08,.33)
    fixed.box(dark,0,-.41,s*2.126,330,.13,.476)
    fixed.box(blue,0,-1.355,s*1.91,330,.131,.573)
    fixed.box(0x3f322f,0,-.19,s*1.968,330,.196,.336)
    fixed.box(0xd27832,0,-.06,s*1.964,330,.063,.239)
    fixed.box(0x4e4f5e,0,-.28,s*1.656,330,.102,.209)
  }
  const road=fixed.build()
  road.castShadow=false
  scene.add(road)
  const length=24,rand=random(256)
  const boards=[0x765346,0x73503a,0x67483c,0x986443]
  for(let i=0;i<32;i++){
    const x=i*.75
    ties.box(boards[Math.floor(rand(0,4))],x,-.271,0,.369,.181,3.176)
    for(const s of sides){
      ties.box(blue,x,-.136,s*.996,.262,.064,.445)
      for(const j of sides)ties.box(0x536172,x,-.075,s*(.992+j*.188),.106,.072,.084)
      if(i%2===0)ties.box(0xffae44,x,-.019,s*1.964,.6,.055,.215)
      if(i%8===0){
        ties.box(dark,x,.042,s*2.116,.812,.317,.327)
        ties.box(blue,x,.193,s*2.116,.766,.09,.301)
        lamps.box(0xffb751,x,.063,s*2.291,.483,.115,.025)
        lamps.box(0xffc770,x,.24,s*2.116,.444,.025,.126)
      }
    }
    if(i%8===0){
      ties.box(blue,x,-1.16,0,.499,.641,4.63)
      for(const s of sides){
        ties.box(oxide,x,-5.963,s*1.79,.526,9.35,.481)
        ties.bar(oxide,x,-6.783,s*1.79,x+5.9,-1.386,s*1.79,.366)
        ties.bar(0x6a3830,x,-2.413,s*1.79,x+5.9,-7.517,s*1.79,.298)
      }
    }
  }
  const sleepers=ties.build()
  sleepers.castShadow=false
  sleepers.add(lamps.build('light'))
  const segments=[]
  for(let i=-6;i<=6;i++){
    const seg=sleepers.clone()
    scene.add(seg)
    segments.push(seg)
  }
  const shade=new Batch()
  shade.shade(0,0,5.24,2.001,.128,.89)
  shade.shade(.065,0,4.082,1.48,.134,.86)
  const shadow=shade.build()
  scene.add(shadow)
  return dist=>{
    for(let i=0;i<segments.length;i++)segments[i].position.x=(i-6)*length-(dist%length)
  }
}

function skyline(scene){
  const rand=random(418)
  const hills=new Batch(),metal=new Batch(),bulbs=new Batch()
  // Distant silhouettes in three bands, with no geometry on the track.
  for(let row=0;row<3;row++){
    const dist=115-28*row
    for(let i=0;i<68;i++){
      const angle=TAU*i/68
      const r=rand(dist-9,dist+15)
      const x=r*Math.sin(angle),z=r*Math.cos(angle)
      let y=rand(-12,1)+Math.sin(angle*6)*3.4-row*3
      if(Math.abs(z)<23)continue
      const c=[0x665970,0x454966,0x383d52][row]
      hills.rock(c,x,y-7,z,rand(11,28),rand(10,18),rand(9,22),rand(-.5,.5),rand(-.25,.25))
    }
  }
  for(const side of sides){
    for(let i=0;i<29;i++){
      const x=rand(-71,71)
      const z=rand(49,82)*side
      const h=rand(3,10)+(i%7===0?4:0)
      const w=rand(2,5)
      const paint=[0x544d55,0x61525b,0x403c53][i%3]
      hills.box(paint,x,h*.5-6,z,w,h,w)
      hills.box(0x514555,x,h-6,z,w*1.05,.491,w*1.05)
      if(i%3===0){
        hills.box(paint,x,h-5.57,z,w*.54,1.553,w*.62)
        hills.cyl(paint,x-.4,h-2.73,z,.103,.206,5.171,6)
      }
      if(i%5===0){
        hills.cyl(0x563039,x+1,h-1,z,.65,1,11,7)
        hills.cyl(0x403142,x+1,h+4.4,z,.81,.81,.295,7)
      }
    }
    // Riveted viaduct crossing a misty gorge behind the playable bridge.
    for(let i=0;i<11;i++){
      const x=i*10-49,z=(28+.218*i)*side
      const y=-2.732
      metal.box(0x4b3338,x+4.96,y,z,10.15,.85,3.429)
      metal.box(0x684035,x+4.96,y+.484,z,10.155,.172,3.59)
      for(const s of sides){
        const o=z+s*1.43
        metal.box(0x3b3239,x,y-6.76,o,.61,13.4,.71)
        metal.bar(0x4b3339,x,y-3.93,o,x+4.938,y-.46,o,.549)
        metal.bar(0x4b3339,x+5.052,y-.46,o,x+9.99,y-3.93,o,.549)
        metal.bar(0x634040,x,y-5.26,o,x+9.99,y-11.64,o,.281)
      }
      for(let j=0;j<5;j++)metal.box(0x392c38,x+2*j,y+1.034,z,.145,1.224,.146)
      if(i%3===0){
        metal.box(0x3c2836,x,y+2.058,z,.315,5.12,.277)
        metal.box(0x583544,x,y+4.371,z,.358,.238,3.646)
        bulbs.box(0xff8c28,x,y+4.886,z,.33,.268,.323)
      }
    }
    for(let i=0;i<32;i++){
      const x=rand(-76,76),z=rand(21,45)*side
      metal.rock(i%2?0x3b3442:0x4e4450,x,rand(-20,-11),z,rand(4,13),rand(8,13),rand(4,9),rand(-.4,.4))
    }
  }
  const backdrop=group(scene)
  backdrop.add(hills.build(),metal.build(),bulbs.build('light'))
  for(const obj of backdrop.children)obj.castShadow=false
  return backdrop
}


function towers(scene){
  const pylon=new Batch(),lights=new Batch()
  const olive=0x383239, red=0x954837
  const root=group(scene)
  for(const s of sides) {
    const x=s*1.01
    pylon.bar(red,x,-6.1,0,x*.37,7,0,.208)
    pylon.bar(olive,x*.37,7,0,x*.24,11,0,.118)
    for(let i=0;i<7;i++){
      const y=i*2.054-4.027, span=.889-i*.098
      pylon.bar(olive,span*s,y,0,-(span-.098)*s,y+2.06,0,.074)
      pylon.box(olive,0,y,0,span*2,.102,.232)
    }
    pylon.bar(olive,0,7.124,0,s*2.5,8.897,0,.138)
    for(let i=0;i<3;i++)pylon.box(olive,(1+i*.56)*s,9.082,0,.153,.659,.172)
    lights.box(0xff4521,s*2.447,9.096,0,.232,.192,.253)
  }
  pylon.box(olive,0,8.901,0,5.11,.212,.208)
  pylon.box(red,0,11.133,0,.74,.283,.542)
  for(let k=0;k<2;k++){
    const a=i=>[8*i,10.591-Math.sin(i/8*Math.PI)*2.672-.694*k,.516*k]
    for(let j=0;j<8;j++)pylon.bar(olive,...a(j),...a(j+1),.044)
  }
  const obj=pylon.build()
  obj.castShadow=false
  root.add(obj,lights.build('light'))
  const out=[]
  for(const s of sides)for(let i=-2;i<=2;i++){
    const next=root.clone()
    scene.add(next)
    next.position.z=s*(22+(i%2)*1.5)
    out.push([next,i,s])
  }
  scene.remove(root)
  return (d,cam)=>{
    for(const [o,i,s] of out){
      o.position.x=64*i+32-((d+13+(s===1?34:0))%64)
      o.visible=cam.z*s<15
    }
  }
}

export function valley(scene){
  const sky=skybox(scene)
  const deck=steelway(scene)
  const town=skyline(scene)
  const parade=towers(scene)
  const water=new Batch(), ripple=new Batch()
  const rand=random(562)
  water.box(0x37475e,0,-10.45,0,302,.121,302)
  for(let i=0;i<660;i++){
    const x=rand(-92,92),z=rand(-95,95)
    const c=Math.abs(x+z*.315)<16?0xf7ae7b:0x627293
    ripple.box(c,x,-10.369,z,rand(.53,5.91),.033,rand(.055,.292))
  }
  const surface=water.build()
  surface.castShadow=false
  const glitter=ripple.build('light')
  scene.add(surface,glitter)
  scene.fog=new T.FogExp2(0xbe92a0,.0127)
  const key=new T.DirectionalLight(0xffd2a2,2.091)
  key.position.set(8,9,4)
  key.castShadow=true
  Object.assign(key.shadow.camera,{left:-6,right:6,bottom:-6,top:6,near:.4,far:33})
  key.shadow.mapSize.set(1024,1024)
  key.shadow.bias=-.00041
  key.shadow.normalBias=.019
  const back=new T.DirectionalLight(0xffa052,3.76)
  back.position.set(-3,5,-7)
  const fill=new T.HemisphereLight(0xffefde,0x86a1ec,1.312)
  const blue=new T.DirectionalLight(0x9bc9ff,1.19)
  blue.position.set(-3,2,6)
  scene.add(key,back,fill,blue)
  return {tick(d,t,camera){
    sky.position.copy(camera.position)
    town.position.x=-Math.sin(d/62)*7.5
    glitter.position.set(Math.sin(t*.507),0,Math.cos(t*.417))
    parade(d,camera.position)
    deck(d)
  }}
}
