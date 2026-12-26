import { types } from '../../src/arena/catalog.js'

// The firing range borrows the actual spear wind-up and flight timing. It has
// its own accelerated reload and no rewards, campaign records or save slots.
export const charge=types[0].wind, travel=types[0].travel, loadTime=1.55, duration=45
const schedules=[
  [.52,3.11,5.74,8.54,11.04],
  [14,15.61,17.4,19.72,22.3,24.79],
  [28.07,29.49,31.27,33.13,34.76,36.53,38.16,39.46],
]
const spawns=schedules.flatMap((wave,w)=>wave.map((time,i)=>({
  time,wave:w+1,lane:[-1,1,0][(i+w*2)%3],
  armor:(w===1&&i===2)||(w===2&&[1,4,7].includes(i)),
})))
export const count=spawns.length
export const hornTime=2.64,boostTime=5.06,launchTime=1.59
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
export const ease=v=>clamp(v)**2*(3-2*clamp(v))
export class Trial {
  constructor(notify){
    this.notify=notify
    this.clock=0
    this.distance=0
    this.velocity=0
    this.phase='yard'
    this.gear=0
    this.reset()
  }
  reset(){
    this.time=this.hits=this.chain=this.high=this.damage=this.avoided=this.score=this.shots=this.hornDelay=0
    this.boost=this.rearm=this.boostDelay=this.hitTime=0
    this.wave=1
    this.targets=[]
    this.next=0
    this.bolt=null
    this.pending=null
  }
  start(){
    this.reset()
    this.phase='launch'
    this.gear=1
    this.notify('start')
    this.horn()
  }
  exit(){
    this.reset()
    this.phase='yard'
    this.gear=0
    this.velocity=0
    this.notify('station')
  }
  horn(){
    if(this.hornDelay>0)return
    this.hornDelay=hornTime
    this.notify('horn')
  }
  throttle(){
    if(this.phase==='yard'){
      this.gear=(this.gear+1)%3
      if(this.gear===1)this.horn()
      this.notify(this.gear?'boost':'brake')
    }else if(this.phase==='run' && this.boostDelay<=0){
      this.boost=1.51
      this.boostDelay=boostTime
      this.notify('boost')
    }
  }
  shoot(id){
    if(!['yard','run'].includes(this.phase))return false
    const enemy=id===undefined?this.targets[0]:this.targets.find(t=>t.id===id)
    if(this.phase==='run' && !enemy)return false
    // A tap just before reload completes reserves one shot. Never fire from
    // a stale selection if that target has disappeared.
    if(this.rearm>0){
      if(this.phase==='run'&&this.rearm<=.33&&!this.pending){
        this.pending={id:enemy.id}
        this.notify('lock',enemy)
        return true
      }
      return false
    }
    this.shots++
    this.rearm=loadTime
    this.bolt={age:0,enemy,launched:false}
    this.notify('wind',enemy)
    return true
  }
  impact(t){
    if(t?.dead||!t)return
    this.notify('impact',t)
    t.hp--
    t.burn=.26
    if(t.hp===0){
      t.dead=true
      this.chain++
      this.high=Math.max(this.high,this.chain)
      this.hits++
      this.score+=(t.armor?200:100)+Math.min(10,this.chain-1)*15
      this.notify('destroy',t)
    }
  }
  onRail(dt){
    const was=this.rearm
    for(const field of ['rearm','boost','boostDelay','hornDelay','hitTime'])this[field]=Math.max(0,this[field]-dt)
    if(this.bolt){
      const b=this.bolt
      b.age+=dt
      if(!b.launched && b.age>=charge){
        b.launched=true
        this.notify('launch',b.enemy)
      }
      if(b.age>=charge+travel){
        this.impact(b.enemy)
        this.bolt=null
      }
    }
    if(was>.37 && this.rearm<=.37)this.notify('reload')
    const target=this.boost>0?24:[0,11.8,21.4][this.gear]
    this.velocity+=(target-this.velocity)*(1-Math.exp(-dt*(this.boost?6:this.gear?1.35:2.8)))
    if(target===0 && this.velocity<.02)this.velocity=0
    this.distance+=this.velocity*dt
  }
  step(dt){
    if(this.phase==='finish')return
    this.clock+=dt
    this.onRail(dt)
    if(this.phase==='yard')return
    this.time+=dt
    if(this.phase==='launch'){
      if(this.time>=launchTime){this.time-=launchTime;this.phase='run';this.notify('begin')}
      return
    }
    while(this.next<count && spawns[this.next].time <= this.time){
      const info=spawns[this.next]
      this.wave=info.wave
      const life=[7.34,6.35,5.45][info.wave-1]
      this.targets.push({...info,id:this.next,age:0,hp:info.armor?2:1,burn:0,life,remaining:life,dead:false})
      this.next++
    }
    for(const t of this.targets){
      if(t.dead)continue
      t.age+=dt
      t.burn=Math.max(0,t.burn-dt)
      t.remaining=t.life-t.age
      if(t.remaining<1.19&&!t.warned){
        t.warned=true
        this.notify('warning',t)
      }
      if(t.remaining<=0 && this.bolt?.enemy!==t){
        t.dead=true
        if(this.boost>0){
          this.avoided++
          this.notify('dodge',t)
        }else{
          this.damage++
          this.chain=0
          this.hitTime=.39
          this.notify('hurt',t)
        }
      }
    }
    this.targets=this.targets.filter(t=>!t.dead)
    if(this.pending&&!this.rearm&&this.time<duration){
      const id=this.pending.id
      this.pending=null
      this.shoot(id)
    }
    if(this.time>=duration){
      this.pending=null
      this.phase='finish'
      this.time=duration
      this.velocity=0
      this.targets=[]
      this.bolt=null
      this.notify('finish')
    }
  }
  get pressure(){
    if(!this.bolt)return 0
    return Math.min(1,this.bolt.age/charge)*clamp(1-(this.bolt.age-charge)/.211)
  }
  get recoil(){
    const age=loadTime-this.rearm-charge
    if(age<0||age>.42)return 0
    return age<.053?ease(age/.053):1-ease((age-.053)/.367)
  }
}
