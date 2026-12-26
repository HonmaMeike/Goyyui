import * as T from 'three'
import {mountEngine} from './engine.js'
import {makeEffects} from './effects.js'
import {valley} from './valley.js'
import {clamp,ease,launchTime} from './trial.js'

const forward=new T.Vector3(21,5.42,1.3)
const mix=T.MathUtils.lerp
const circle=2*Math.PI
const shortest=(a,b)=>a+T.MathUtils.euclideanModulo(b-a+Math.PI,circle)-Math.PI
const frames=[
  ['全景',.66,.137,.29,2.31,0,9.43,9.2],
  ['侧面',.048,.104,.1,2.24,0,8.41,9.43],
  ['主炮',.75,.128,.926,4.18,0,4.64,5.384],
  ['动轮',.257,.101,-.26,.955,.827,3.73,5.57]
]
export async function createStage(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:SANDBOX_PROBES})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.11,218)
  await document.getElementById('horizon').decode()
  const train=await mountEngine(scene)
  const track=valley(scene),fx=makeEffects(scene)
  const target=new T.Vector3(),focus=new T.Vector3(),desired=new T.Vector3()
  let width,height,portrait,ratio,maxRatio,frame=0,custom=false
  let yaw,tilt,zoom,yr,tr,zr,span,sr,px,py,pz,nudge,turn,limit
  const gl=renderer.getContext()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  const cpu=info&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  function shot(n,cut=false){
    frame=n
    custom=false
    const [name,turnTo,angle,x,y,z,wide,narrow]=frames[n]
    yr=turnTo+(portrait&&frame===0?.263:0)
    tr=angle+(portrait&&frame===0?.072:0)
    zr=1
    nudge=portrait?(height<700?.044:.057):0
    // A portrait zoom still has to contain the cowcatcher and cab.
    const d=mix(narrow,frame===0?7.57:narrow,clamp((1-camera.aspect)*2))
    sr=Math.max(wide,d/camera.aspect)
    px=x;py=y-nudge*sr;pz=z
    if(cut){
      yaw=yr;tilt=tr;zoom=zr;span=sr
      focus.set(px,py,pz)
    }else yr=shortest(yaw,yr)
    return name
  }
  function resolution(){
    renderer.setSize(Math.max(1,Math.round(width*ratio)),Math.max(1,Math.round(height*ratio)),false)
  }
  function size(){
    width=canvas.clientWidth||innerWidth
    height=canvas.clientHeight||innerHeight
    camera.aspect=width/height
    portrait=camera.aspect<=1
    maxRatio=Math.min(Math.max(1,devicePixelRatio),portrait?2:1.7,Math.sqrt(2200000/(width*height)))
    ratio=maxRatio
    limit=cpu?.53:.74
    resolution()
    const remember=[yaw,tilt,zoom,custom]
    shot(frame,true)
    if(remember[3]){
      [yr,tr,zr,custom]=remember
      yaw=yr;tilt=tr;zoom=zr
    }
  }
  size()
  let samples=0,seconds=0,cost=0,lastShot=0
  // Scale only the 3D surface. The HUD remains at native resolution.
  function budget(dt){
    if(!dt||dt>1)return
    seconds+=dt
    cost+=Math.min(dt,.12)
    samples++
    if(seconds<1.7||samples<9)return
    const ms=cost*1000/samples
    const r=ms>36?Math.max(maxRatio*limit,ratio*.843):ms<19?Math.min(maxRatio,ratio*1.077):ratio
    if(Math.abs(r-ratio)>.015){ratio=r;resolution()}
    cost=samples=seconds=0
  }
  const aim=forward.clone()
  const stage={
    camera,scene,renderer,train,fx,resize:size,budget,
    get view(){return {frame,yaw,tilt,zoom,ratio}},
    preset(){return shot(custom?0:(frame+1)%frames.length)},
    orbit(dx,dy){
      yr+=dx/Math.min(690,width)*3.8
      tr=clamp(tr+dy/Math.min(830,height)*1.89,-.045,1.22)
      custom=true
    },
    dolly(by){zr=clamp(zr*by,.68,frame<2?2.416:1.544);custom=true},
    trigger(name,t,trial){
      if(name==='start'||name==='station'){
        fx.clear()
        if(name==='start')turn=shortest(yaw,portrait?-1.467:-1.351)
        else shot(0,true)
        return
      }
      if(name==='wind')lastShot=trial.clock
      fx.trigger(name,t,train,trial)
    },
    draw(trial,dt,modern,reduced){
      const {distance,clock,pressure,velocity,hitTime,recoil,phase}=trial
      const a=phase==='launch'?ease(trial.time/launchTime):phase==='yard'?0:1
      const follow=reduced?1:1-Math.exp(-dt*10.9)
      yaw=mix(yaw,yr,follow)
      tilt=mix(tilt,tr,follow)
      zoom=mix(zoom,zr,follow)
      span=mix(span,sr,follow)
      focus.lerp(desired.set(px,py,pz),follow)
      const shake=reduced?0:recoil*.094+hitTime*.537
      const hit=shake*Math.sin(clock*133)
      const boost=ease(trial.boost/.314)
      const heading=mix(yaw,turn??yaw,a)
      const angle=mix(tilt,portrait?.166:.162,a)
      const fov=mix(33,portrait?46.5:42.8,a)+boost*(reduced?0:3.9)
      camera.fov=fov
      camera.updateProjectionMatrix()
      const length=mix(span/zoom/(2*Math.tan(33*Math.PI/360)),portrait?24.35:21.13,a)
      target.copy(focus).lerp(desired.set(8.86,4.731,portrait?-.924:-.9),a)
      target.y+=hit*.41
      camera.position.set(Math.sin(heading)*Math.cos(angle),Math.sin(angle),Math.cos(heading)*Math.cos(angle))
        .multiplyScalar(length).add(target)
      camera.position.y+=hit
      camera.position.z+=shake*Math.cos(clock*161)
      camera.lookAt(target)
      camera.updateMatrixWorld()
      fx.locate(trial,camera,height)
      const goal=fx.locations.get(trial.bolt?.enemy?.id) || fx.locations.get(trial.targets[0]?.id) || forward
      if(trial.bolt||clock-lastShot>.71||phase==='yard')aim.copy(goal)
      const useFar=(a===1&&width<=920)||(a===0&&frame<2&&5*height*zoom/span<152)
      train.pose({modern,distance,clock,load:pressure,impulse:recoil,direction:aim,velocity,shake:hit,useFar})
      track.tick(distance,clock,camera)
      fx.update(trial,camera,train,dt,modern,reduced)
      renderer.render(scene,camera)
    }
  }
  if(SANDBOX_PROBES){
    stage.cut=(frame,pan=0,up=0,z=1)=>{
      shot(frame,true)
      yaw=yr+=pan;tilt=tr+=up;zoom=zr=z
    }
    stage.hd=()=>{ratio=maxRatio;resolution()}
  }
  return stage
}
