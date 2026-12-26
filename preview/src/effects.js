import * as T from 'three'
import {Batch,group,random,vec,glow,TAU} from '../../src/scene.js'
import {clamp,charge,travel} from './trial.js'
const axis=vec(0,1,0),at=vec(),delta=vec(),norm=vec(),anchor=vec(),scale=vec()
const q=new T.Quaternion(),mat=new T.Matrix4(),tint=new T.Color()
const two=[-1,1],blue=0x4ddeff,orange=0xff8c35
const rand=random(421)
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
function moor(parent,geometry,color,options={}){
  const beam=new T.Mesh(geometry,new T.MeshBasicMaterial({color,...additive,...options}))
  parent.add(beam)
  return beam
}
function between(obj,a,b,r) {
  delta.subVectors(b,a)
  obj.position.copy(a).lerp(b,.5)
  obj.scale.set(r,Math.max(.0001,delta.length()),r)
  obj.quaternion.setFromUnitVectors(axis,delta.normalize())
}
function seeker(){
  const b=new Batch(),l=new Batch()
  b.ball(0x222436,0,0,0,1.04,.695,.994)
  b.box(0x713435,0,.317,0,1.176,.484,1.46)
  b.cyl(0x121729,-.76,0,0,.56,.58,.46,12,Math.PI/2)
  b.cyl(0xf4622e,-.991,0,0,.43,.44,.074,12,Math.PI/2)
  l.cyl(0xff4720,-1.062,0,0,.302,.314,.111,12,Math.PI/2)
  l.cyl(0xffedaf,-1.137,0,0,.183,.195,.064,9,Math.PI/2)
  for(const s of two){
    b.bar(0x342836,-.221,.057,.563*s,.139,.192,1.621*s,.344,.41)
    b.cyl(0x191f31,.147,.212,s*1.391,.573,.424,.413,10)
    b.cyl(0xc86547,.141,.417,s*1.391,.523,.541,.161,10)
    b.cyl(0x17172c,.141,.501,s*1.391,.432,.433,.04,10)
    l.cyl(0xff4d22,.151,-.044,s*1.391,.374,.317,.124,10)
    l.cyl(0xffac3d,.151,-.192,s*1.391,.241,.055,.256,10)
    b.box(0xb33320,-.321,.321,.656*s,1.1,.37,.268,.285,.365*s)
    b.bar(0x392332,.047,.492,1.587*s,.573,1.056,1.731*s,.153,.245)
    l.box(0xff7144,.587,1.043,1.738*s,.225,.111,.167)
    b.box(0x231c29,-.691,-.277,.821*s,.751,.274,.256)
    l.box(0xff6035,-1.074,-.277,.821*s,.063,.155,.148)
  }
  const mesh=b.build()
  mesh.castShadow=false
  mesh.add(l.build('light'))
  glow(mesh,0xff3019,-1.26,0,0,2.46,.81)
  return mesh
}

// Reuse a small number of independent target rigs and one instanced spark field.
function pool(scene,max,geo,material){
  const mesh=new T.InstancedMesh(geo,material,max)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  scene.add(mesh)
  return {
    reset(){mesh.count=0},
    push(v,rot,s,c){
      if(mesh.count===max)return
      mat.compose(v,rot,s)
      mesh.setMatrixAt(mesh.count,mat)
      mesh.setColorAt(mesh.count++,c)
    },
    flush(){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=true
      if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
    }
  }
}
function smokeStamp(){
  const c=document.createElement('canvas')
  c.width=c.height=96
  const ctx=c.getContext('2d')
  for(let i=0;i<19;i++){
    const a=rand(0,TAU),r=rand(1,22),p=48+Math.cos(a)*r,y=48+Math.sin(a)*r
    const m=ctx.createRadialGradient(p,y,0,p,y,rand(18,32))
    m.addColorStop(0,'rgba(255,255,255,.51)')
    m.addColorStop(.53,'rgba(255,255,255,.21)')
    m.addColorStop(1,'rgba(255,255,255,0)')
    ctx.fillStyle=m
    ctx.fillRect(0,0,96,96)
  }
  return new T.CanvasTexture(c)
}
function flyingShot(scene){
  const bullet=group(scene),tube=new T.CylinderGeometry(1,1,1,7)
  const core=moor(bullet,tube,0xdcffff)
  const outer=moor(bullet,tube,blue,{opacity:.271})
  const tail=moor(bullet,tube,blue,{opacity:.17})
  const tip=glow(bullet,0xc9ffff,0,0,0,3.1)
  const trail=glow(bullet,blue,0,0,0,5.6)
  const ring=new T.RingGeometry(.93,1,40)
  const rings=Array.from({length:5},()=>moor(bullet,ring,0x61d7ff,{side:T.DoubleSide}))
  const from=vec(),toward=vec(),head=vec(),end=vec()
  let age=1,launched=-1
  bullet.visible=false
  return {
    fire(a,b,born){
      from.copy(a)
      toward.copy(b)
      launched=born
      age=0
      bullet.visible=true
    },
    hide(){bullet.visible=false},
    update(clock,target){
      if(!bullet.visible)return
      age=Math.max(0,clock-launched)
      if(age>.557){bullet.visible=false;return}
      if(target && age<=travel)toward.copy(target)
      const s=clamp(age/travel)
      head.lerpVectors(from,toward,s)
      end.lerpVectors(from,toward,Math.max(0,s-.512))
      const energy=clamp(1-(age-travel)/.224)
      between(core,end,head,.078*energy)
      between(outer,from,head,.164*energy)
      between(tail,end,head,.397*energy)
      tip.position.copy(head);trail.position.copy(head)
      trail.material.opacity=.642*energy
      tip.material.opacity=.945*energy
      for(let i=0;i<rings.length;i++){
        const ring=rings[i],f=(i+1)*.149
        const u=clamp((age-f*travel)/.302)
        ring.position.lerpVectors(from,toward,f)
        ring.lookAt(toward)
        ring.scale.setScalar(.14+u*1.611)
        ring.material.opacity=u>0?(1-u)*.85:0
      }
    }
  }
}

export function makeEffects(scene){
  const prototype=seeker(),droneGroup=group(scene)
  const shells=new Batch()
  for(const s of two){
    shells.box(0xe48c31,-.717,.541,s*.858,.641,.683,.478,.277,0,.34*s)
    shells.box(0xffc648,-.336,.679,s*1.316,.396,.161,.916,0,.16*s)
  }
  const plates=shells.build()
  const line=new T.CylinderGeometry(1,1,1,5)
  const drones=Array.from({length:6},()=>{
    const root=group(droneGroup)
    const body=prototype.clone()
    const guard=plates.clone()
    root.add(body,guard)
    const alert=moor(root,line,0xff3624,{opacity:.84})
    const shadow=glow(root,0xff3012,-.435,.11,0,4,.39)
    root.visible=false
    return {root,guard,alert,shadow}
  })
  const bolt=flyingShot(scene)
  const muzzle=group(scene)
  const lines=Array.from({length:4},()=>moor(muzzle,new T.RingGeometry(.939,1,38),0x42dcff,{side:T.DoubleSide}))
  const flash=glow(scene,0xff9141,0,0,0,7.1,.94)
  const shock=moor(scene,new T.RingGeometry(.928,1,32),0xffddb4,{side:T.DoubleSide})
  const scatter=pool(scene,186,new T.BoxGeometry(),new T.MeshBasicMaterial(additive))
  const smoke=pool(scene,65,new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,map:smokeStamp(),depthWrite:false,opacity:.352,side:T.DoubleSide
  }))
  const sprite=[],puffs=[],locations=new Map(),projected=[]
  let age=5,step=.05,drift=.05,quiet=false
  const emit=(p,v,life,c,sz)=>{
    if(sprite.length>=175)sprite.shift()
    sprite.push({p:p.clone(),v,ttl:life,t:0,c,sz})
  }
  function blast(p,c,power) {
    for(let i=0;i<(quiet?9:32)*power;i++){
      const v=vec(rand(-1,1),rand(-.4,1),rand(-1,1)).normalize().multiplyScalar(rand(2,18)*power)
      emit(p,v,rand(.193,.874),i%2?c:0xffedbe,rand(.04,.117))
    }
    flash.position.copy(p)
    shock.position.copy(p)
    flash.material.color.setHex(c)
    age=0
  }
  function gas(p,speed,hot=false){
    if(puffs.length>=64)puffs.shift()
    puffs.push({pos:p,v:vec(rand(-.83,.55)-speed*.59,rand(.97,1.79),rand(-.23,.23)),t:0,
      size:rand(.691,1.26),life:rand(.65,1.49),hot})
  }
  function locate(trial,camera,height){
    projected.length=0
    locations.clear()
    for(const it of drones)it.root.visible=false
    let idx=0
    const narrow=camera.aspect<=1
    // Reserve space above the targets for the timer, wave tag and the notch.
    const floor=narrow?Math.min(.374,Math.max(.277,201/height)):Math.min(.321,Math.max(.235,100/height))
    for(const t of trial.targets){
      if(idx>=drones.length)break
      const {root,guard,alert,shadow}=drones[idx++]
      const approach=clamp(t.age/t.life)
      const ndx=.553*t.lane+.077*Math.sin(1.79*t.age+2.514*t.id)
      const ndy=1-2*(floor+(.49-floor)*approach+.024*Math.sin(1.269*t.age+1.38*t.id))
      const forward=30-21*approach
      delta.set(ndx,ndy,.36).unproject(camera).sub(camera.position)
      root.position.copy(camera.position).addScaledVector(delta,(forward-camera.position.x)/delta.x)
      root.visible=true
      root.rotation.y=.253*Math.sin(1.06*t.age+t.id)
      root.rotation.z=.08*Math.sin(t.age*2.614)
      root.rotation.x=.22*Math.cos(t.age*1.65)
      const factor=clamp(camera.aspect*.63,.532,1)*clamp(height/421,.834,1)*(t.armor?1.106:1)
      root.scale.setScalar((1+.113*t.burn/.26)*factor)
      guard.visible=t.armor && t.hp>1
      shadow.material.opacity=t.warned?.651+.338*Math.cos(t.age*19):.17+t.burn*1.7
      alert.visible=t.warned
      if(t.warned){
        root.updateMatrixWorld()
        between(alert,anchor.set(-1,0,0),root.worldToLocal(at.set(0,4,0)),.02/factor)
        alert.material.opacity=.51+.31*Math.sin(26*t.age)
      }
      locations.set(t.id,root.position)
      projected.push({id:t.id,x:.5+ndx*.5,y:.5-ndy*.5,t})
    }
  }


  return {
    locations,projected,locate,
    trigger(name,target,train,trial){
      const point=target&&locations.get(target.id)
      if(name==='launch'&&train.tip){
        const tip=train.tip.clone()
        const end=point || tip.clone().addScaledVector(train.axis,45)
        bolt.fire(tip,end,trial.clock-(trial.bolt.age-charge))
        for(let i=0;i<(quiet?9:34);i++){
          const v=vec(rand(-1,1),rand(-1,1),rand(-1,1)).multiplyScalar(5.18)
          v.addScaledVector(train.axis,rand(3,14))
          emit(tip,v,rand(.098,.46),i%3?blue:0xffffff,rand(.024,.051))
        }
        for(const s of two)gas(tip.clone().add(vec(0,0,.26*s)),trial.velocity,true)
      }else if(name==='destroy'&&point){
        blast(point,orange,1.684)
        for(let i=0;i<6;i++)gas(point.clone(),5,true)
      }else if(name==='impact'&&point)blast(point,blue,.61)
      else if(name==='hurt')blast(vec(1,3.41,0),0xff6031,.9)
      else if(['horn','boost','brake'].includes(name)){
        for(const s of two)for(let i=0;i<6;i++)
          gas(vec(rand(-.7,1.8),rand(.442,1.56),s*1.392),2.62,true)
      }
    },
    clear(){
      puffs.length=sprite.length=0
      age=5
      bolt.hide()
    },
    update(trial,camera,train,dt,modern,reduced){
      quiet=reduced
      const {clock,velocity,pressure}=trial
      bolt.update(clock,locations.get(trial.bolt?.enemy?.id))
      age+=dt
      flash.visible=shock.visible=age<.41
      if(flash.visible){
        flash.material.opacity=1-clamp(age/.35)
        flash.scale.setScalar(7+age*6.329)
        shock.quaternion.copy(camera.quaternion)
        shock.scale.setScalar(1+Math.sqrt(age)*6.623)
        shock.material.opacity=(1-clamp(age/.39))**2
      }
      muzzle.visible=pressure>.001
      if(muzzle.visible){
        const tip=train.tip
        for(let i=0;i<4;i++){
          const ring=lines[i]
          ring.position.copy(tip).addScaledVector(train.axis,-2.842+i*.58+pressure*.88)
          ring.lookAt(at.copy(tip).add(train.axis))
          ring.scale.setScalar(.717+.52*(1-pressure))
          ring.material.opacity=clamp(pressure*1.72-i*.261)
        }
      }
      step-=dt
      if(step<0){
        step=quiet?.28:velocity?.062:.187
        for(const s of two){
          gas(modern?vec(1.885,3.61,.846*s):vec(-1.81,3.071,s*.925),velocity)
          if(velocity>6&&rand(0,1)<.44)
            emit(vec(-1.35,.172,s*.983),vec(-velocity*.749,rand(.588,2.639),s*rand(0,.857)),.292,orange,.021)
        }
      }
      drift-=dt
      if(drift<0&&!reduced){
        drift=.084
        const fast=trial.boost>.01
        for(let j=0;j<(fast?12:2);j++){
          const v=vec(fast?-68:-2-velocity,rand(.275,2.09),.063)
          emit(vec(rand(-6,21),rand(-1,7),two[j%2]*rand(1.911,6.831)),v,fast?.41:1.677,fast?0xc2faff:0xff8c21,fast?.023:.015)
        }
      }
      scatter.reset()
      for(let i=sprite.length-1;i>=0;i--){
        const a=sprite[i]
        a.t+=dt
        if(a.t>=a.ttl){sprite.splice(i,1);continue}
        const vis=1-a.t/a.ttl
        a.p.addScaledVector(a.v,dt)
        if(a.sz>.023)a.v.y-=dt*12
        q.setFromUnitVectors(axis,norm.copy(a.v).normalize())
        scale.set(a.sz,Math.max(a.sz*1.365,a.v.length()*.039),a.sz).multiplyScalar(.42+.58*vis)
        scatter.push(a.p,q,scale,tint.setHex(a.c).multiplyScalar(vis*1.769))
      }
      scatter.flush()
      smoke.reset()
      for(let i=puffs.length-1;i>=0;i--){
        const a=puffs[i]
        a.t+=dt
        if(a.t>=a.life){puffs.splice(i,1);continue}
        const frac=a.t/a.life
        a.pos.addScaledVector(a.v,dt)
        const size=a.size*(.232+1.646*Math.sqrt(frac))*(1-easeOut(frac))
        smoke.push(a.pos,camera.quaternion,scale.setScalar(size),tint.setHex(a.hot?0xffe4b9:0x857d91))
      }
      smoke.flush()
    }
  }
}
const easeOut=n=>clamp((n-.56)/.44)**2
