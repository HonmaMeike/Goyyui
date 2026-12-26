import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import {locomotive,flexMain} from '../../src/arena/models.js'
import {group,glow,vec} from '../../src/scene.js'

export function bytes(id) {
  const raw=atob(document.getElementById(id).textContent)
  const arr=new Uint8Array(raw.length)
  for(let j=0;j<raw.length;j++)arr[j]=raw.charCodeAt(j)
  return arr
}
function tally(root) {
  let triangles=0,calls=0
  root.traverse(n=>{
    if(n.isMesh){
      triangles+=(n.geometry.index?.count ?? n.geometry.attributes.position.count)/3
      calls+=n.geometry.groups.length||1
    }else if(n.isSprite)calls++
  })
  return {triangles,calls}
}

async function fromBlender(node,isFar=false){
  const glb=gunzipSync(bytes(isFar?'far':'model'))
  const {scene}=await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength),'')
  node.add(scene)
  const part=name=>scene.getObjectByName(name)
  const shell=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x526078})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const ion=lit.clone()
  const originalMaterials=new Set()
  scene.traverse(obj=>{
    if(!obj.isMesh)return
    originalMaterials.add(obj.material)
    const coil=/^(Flux|Inductors)/.test(obj.name)
    obj.material=coil?ion:obj.name==='Lanterns'?lit:shell
    obj.castShadow=obj.receiveShadow=obj.material===shell
  })
  for(const m of originalMaterials)m.dispose()
  const yaw=part('Traverse'),pivot=part('Elevation'),tip=part('Muzzle'),slide=part('Slide')
  const drivers=[0,1,2].map(i=>part('Driver'+i))
  const trucks=[0,1].map(i=>part('Truck'+i))
  const links=['L','R'].map(k=>[part('Link'+k),part('Rod'+k)])
  const rotor=part('Rotor'),upper=part('RailTop'),lower=part('RailBase')
  const head=glow(node,0xff9023,3.246,2.238,0,2.75,.91)
  glow(node,0xffd374,3.286,2.238,0,1.64,.84)
  if(isFar)return {yaw,pivot,tip,pose(distance,clock,pressure,recoil){
    slide.position.x=-recoil
    ion.color.setScalar(1+pressure*2.8)
  }}
  for(const s of [-1,1]) glow(node,0xffb439,3.405,1.548,s*1.025,1.15,.85)
  return {
    yaw,pivot,tip,
    pose(distance,clock,pressure,recoil){
      const theta=-distance/.528
      for(const w of drivers)w.rotation.z=theta
      for(const w of trucks)w.rotation.z=-distance/.381
      for(let i=0;i<links.length;i++){
        const [link,rod]=links[i]
        const pin=(i?1:-1)*.237
        const y=pin*Math.cos(theta),x=-.14-pin*Math.sin(theta)
        link.position.x=rod.position.x=x
        link.position.y=rod.position.y=.642+y
        rod.rotation.z=-Math.asin(y/1.82)
      }
      slide.position.x=-recoil
      rotor.rotation.x=clock*.21+pressure*3.442
      upper.rotation.z=.078*pressure
      lower.rotation.z=-upper.rotation.z
      ion.color.setScalar(1+pressure*2.8)
      head.material.opacity=.66+.12*Math.sin(clock*3)+.11*Math.sin(clock*7.1)
    }
  }
}

export async function mountEngine(scene){
  const rig=group(scene)
  const retrofit=group(rig),base=group(rig),distant=group(rig)
  const old=locomotive(base,0)
  const [fresh,far]=await Promise.all([fromBlender(retrofit),fromBlender(distant,true)])
  const lamp=glow(rig,0x27cfff,0,0,0,1.7,0)
  const flash=glow(rig,0xd0faff,0,0,0,1.3,0)
  const bulbs=new T.PointLight(0x55e6ff,0,4)
  rig.add(bulbs)
  const origin=vec(),front=vec(),aim=vec(),gunAxis=vec()
  const stats={classic:tally(base),new:tally(retrofit),far:tally(distant)}
  return {
    rig,stats,base,retrofit,fresh,
    pose({modern,distance,clock,load,impulse,direction,velocity,shake,useFar=false}){
      const arm=modern?(useFar?far:fresh):old
      distant.visible=modern && useFar
      retrofit.visible=modern && !useFar
      this.far=distant.visible
      base.visible=!modern
      rig.position.y=velocity*(.00106*Math.sin(distance*2.16)+.0018*Math.sin(distance*1.12))-.027*impulse
      rig.rotation.x=.00055*velocity*Math.cos(distance*.59)+shake*.012
      rig.rotation.z=.014*impulse
      arm.pivot.getWorldPosition(origin)
      aim.copy(direction).sub(origin)
      arm.yaw.rotation.y=-Math.atan2(aim.z,aim.x)
      arm.pivot.rotation.z=Math.atan2(aim.y,Math.hypot(aim.x,aim.z))
      if(modern)arm.pose(distance,clock,load,.41*impulse)
      else flexMain(old,clock,load,.41*impulse)
      arm.tip.getWorldPosition(front)
      if(modern) {
        for(const v of [lamp,flash,bulbs])v.position.copy(front)
        gunAxis.subVectors(front,origin).normalize()
        lamp.position.addScaledVector(gunAxis,-.63)
        lamp.material.opacity=.32+load*.65
        lamp.scale.setScalar(1.3+load*1.36)
        bulbs.intensity=load*2.8+impulse*3
      }else{
        lamp.material.opacity=0
        flash.position.copy(front)
        bulbs.intensity=0
      }
      flash.scale.setScalar(1.4+impulse*2.7)
      flash.material.opacity=Math.min(1,load*.74+impulse*2)
      this.tip=front
      this.axis=gunAxis.subVectors(front,origin).normalize()
    },
  }
}
