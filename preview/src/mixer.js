import index from '../sound/cues.json'
import {bytes} from './engine.js'

// Seconds, not output frames. Chromium may decode a 44.1 kHz bank at 48 kHz.
const cues=index.timing
const db={horn:-1.66,boost:-3,brake:-3.7,wind:-2.6,launch:1.39,impact:-1.97,destroy:-1,
  hurt:-1.4,warning:-6.4,lock:-8.7,tick:-13.6,reload:-5.25,rail:-9,air:-19}
const gainOf=name=>10**(db[name]/20)
const number=(low,n,high)=>Math.min(high,Math.max(low,n))
const clip=(bank,key,n=0)=>bank+'/'+(key==='impact'?'impact'+(bank==='old'?0:n):key)
export const audition=[
  ['horn','汽笛','出发'],['rail','轮轨','巡航'],['boost','增压','提速'],['brake','制动','停车'],
  ['salvo','贯星电磁炮','蓄能 · 发射 · 命中'],['reload','装填','闭锁'],['warning','预警','接近'],
  ['hurt','受击','装甲'],['destroy','击破','爆炸'],
]
export class Mixer {
  constructor(onError){
    this.onError=onError
    this.bank='new'
    this.level=.89
    this.bed=.79
    this.muted=false
    this.voices=new Set()
    this.loops=new Map()
    this.take=0
    this.gen=0
    this.speed=0
    this.panel=false
    this.paused=false
    this.unavailable=false
    this.ready=null
    this.peaks={}
    this.local=null
  }
  // A single optional clip can substitute for a one-shot in the new bank.
  // Keep the immutable index and all loops, including their guard bands, intact.
  region(bank,name,take=0){
    if(bank==='new'&&this.local?.name===name){
      const {buffer}=this.local
      return {buffer,start:0,length:buffer.duration}
    }
    const entry=cues[clip(bank,name,take)]
    return entry&&{buffer:this.data,start:entry[0]/index.rate,length:entry[1]/index.rate}
  }
  replace(local){
    this.stop(true)
    this.local=local
    this.peaks={}
  }
  open(){
    if(this.unavailable)return Promise.resolve(false)
    try {
      if(!this.ctx){
        const Audio=window.AudioContext||window.webkitAudioContext
        const c=this.ctx=new Audio({latencyHint:'interactive'})
        this.master=c.createGain()
        this.fx=c.createGain()
        this.fx.connect(this.master)
        this.terrain=c.createGain()
        this.duck=c.createGain()
        this.terrain.connect(this.duck).connect(this.master)
        this.monitor=c.createGain()
        this.monitor.connect(this.master)
        const safe=c.createDynamicsCompressor()
        safe.threshold.value=-5.2
        safe.ratio.value=13
        safe.knee.value=4
        safe.attack.value=.002
        safe.release.value=.176
        this.master.connect(safe)
        this.out=c.createGain()
        this.out.gain.value=.91
        safe.connect(this.out).connect(c.destination)
        this.volume(true)
        this.ready=c.decodeAudioData(bytes('soundData').buffer).then(buffer=>{
          this.data=buffer
          this.beds()
          return true
        }).catch(e=>this.fail(e))
      }
      if(!this.paused && this.ctx.state==='suspended')this.ctx.resume().catch(e=>this.fail(e))
      return this.ready
    }catch(e){this.fail(e);return Promise.resolve(false)}
  }
  fail(e){
    if(!this.unavailable)this.onError()
    this.unavailable=true
    return false
  }
  set(node,value,duration,now=this.ctx.currentTime){
    node.cancelScheduledValues(now)
    if(duration)node.setTargetAtTime(value,now,duration)
    else node.value=value
  }
  volume(initial=false){
    if(!this.ctx)return
    const silent=this.panel||this.muted
    this.set(this.master.gain,this.level**2,initial?0:.012)
    this.set(this.terrain.gain,silent?0:this.bed**2,initial?0:.025)
    this.set(this.fx.gain,silent?0:1,initial?0:.015)
  }
  switchBank(which){
    if(this.bank===which)return
    this.bank=which
    this.stop()
    this.beds()
  }
  stop(onlyAudition=false){
    this.gen++
    if(!this.ctx)return
    for(const voice of this.voices){
      if(onlyAudition && !voice.audition)continue
      this.end(voice)
    }
    if(!onlyAudition)this.loops.clear()
  }
  end(voice){
    if(!voice || voice.ending)return
    voice.ending=true
    const t=this.ctx.currentTime
    this.set(voice.amp.gain,0,.006,t)
    voice.src.stop(t+.035)
  }
  trigger(key,opts={}){
    if(!this.data || this.paused || (this.muted&&!opts.loop&&!opts.preview))return
    const region=this.region(opts.bank||this.bank,key,opts.take)
    if(!region)return
    const active=Array.from(this.voices).filter(v=>!v.ending&&!v.loop)
    if(!opts.loop && active.length>=14){
      const spare=active.find(v=>['tick','lock','reload','impact'].includes(v.key))||active[0]
      this.end(spare)
    }
    const c=this.ctx,src=c.createBufferSource(),amp=c.createGain(),pan=c.createStereoPanner()
    const {start:begin,length,buffer}=region
    const when=c.currentTime+(opts.delay||0)
    src.buffer=buffer
    src.playbackRate.value=opts.pitch||1
    src.loop=!!opts.loop
    if(src.loop){src.loopStart=begin;src.loopEnd=begin+length}
    pan.pan.value=number(-.9,opts.pan||0,.9)
    amp.gain.value=opts.loop?0:gainOf(key)*(opts.mult??1)
    const bus=opts.preview?this.monitor:opts.loop?this.terrain:this.fx
    src.connect(pan).connect(amp).connect(bus)
    const unit={key,src,amp,loop:src.loop,audition:!!opts.preview}
    this.voices.add(unit)
    src.onended=()=>{
      src.disconnect();amp.disconnect();pan.disconnect()
      this.voices.delete(unit)
    }
    if(src.loop)src.start(when,begin)
    else src.start(when,begin,length)
    return unit
  }
  beds(){
    if(!this.data||this.paused)return
    for(const key of ['rail','air']){
      if(this.loops.has(key) || !(clip(this.bank,key) in cues))continue
      const v=this.trigger(key,{loop:true})
      if(v)this.loops.set(key,v)
    }
    this.velocity(this.speed,true)
  }
  velocity(v,force=false){
    if(!force&&Math.abs(v-this.speed)<.09 && (v>0)===(this.speed>0))return
    this.speed=v
    if(!this.ctx)return
    const n=number(0,v/12,2.2)
    for(const [key,unit] of this.loops){
      const rail=key==='rail'
      this.set(unit.amp.gain,gainOf(key)*(rail?Math.min(1.18,n**.56):.29+.63*n),.055)
      this.set(unit.src.playbackRate,rail?number(.35,n,1.81):.77+.281*n,.055)
    }
  }
  fire(key,pan=0){
    if(this.panel||this.muted||this.paused||this.unavailable)return
    if(!this.ctx)return // a real gesture is required before playing
    if(!this.data){
      const gen=this.gen
      this.ready?.then(ok=>{if(ok&&gen===this.gen)this.fire(key,pan)})
      return
    }
    const varying=['impact','destroy','hurt','reload'].includes(key)
    if(key==='impact')this.take=(this.take+1+Math.floor(Math.random()*2))%3
    this.trigger(key,{pan,take:this.take,pitch:varying?.969+Math.random()*.062:1})
    if(['horn','launch','destroy'].includes(key)){
      const g=this.duck.gain,t=this.ctx.currentTime
      this.set(g,.542,.014,t)
      g.setTargetAtTime(1,t+(key==='horn'?.71:.161),.277)
    }
  }
  setPanel(active){
    this.panel=active
    this.stop(true)
    this.volume()
    if(active && this.ctx){
      // Discard tails so they cannot reappear after closing the desk.
      for(const voice of this.voices)if(!voice.loop)this.end(voice)
    }
  }
  async preview(key,bank){
    this.stop(true)
    const gen=this.gen
    if(!await this.open() || !this.panel || gen!==this.gen || this.paused)return 0
    const events=key==='salvo'?[['wind',0],['launch',.34],['impact',.63]]:[[key,0]]
    let seconds=0
    for(const [name,t] of events){
      const region=this.region(bank,name)
      seconds=Math.max(seconds,region.length+t)
      this.trigger(name,{preview:true,delay:t,bank,mult:name==='rail'?2.115:1})
    }
    return seconds
  }
  waveform(key,bank){
    if(!this.data)return []
    const id=bank+key
    if(!this.peaks[id]){
      const events=key==='salvo'?[['wind',0],['launch',.34],['impact',.63]]:[[key,0]]
      const out=Array(52).fill(0)
      const span=Math.max(...events.map(([k,t])=>t+this.region(bank,k).length))
      for(const [k,t] of events){
        const {buffer,start,length}=this.region(bank,k)
        const rate=buffer.sampleRate
        const from=Math.floor(start*rate),len=Math.min(Math.floor(length*rate),buffer.length-from)
        for(let ch=0;ch<buffer.numberOfChannels;ch++){
          const channel=buffer.getChannelData(ch)
          for(let i=0;i<len;i+=7){
            const x=Math.min(51,Math.floor((i/rate+t)*52/span))
            out[x]=Math.max(out[x],Math.abs(channel[from+i]))
          }
        }
      }
      const peak=Math.max(...out,.0001)
      this.peaks[id]=out.map(n=>Math.max(.065,(n/peak)**.69))
    }
    return this.peaks[id]
  }
  pause(active){
    this.paused=active
    if(!this.ctx)return
    if(active)this.ctx.suspend().catch(()=>{})
    else {
      this.ctx.resume().catch(()=>{})
      this.beds()
    }
  }
}
