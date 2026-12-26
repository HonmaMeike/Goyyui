import {clamp,count,duration,loadTime,hornTime,boostTime} from './trial.js'
const $=s=>document.querySelector(s)
function text(el,s){s=String(s);if(el.textContent!==s)el.textContent=s}
function cooldown(el,t,full){
  if(!t&&el.getAttribute('aria-disabled')==='false')return
  el.classList.toggle('cooling',t>0)
  el.setAttribute('aria-disabled',String(t>0))
  el.style.setProperty('--reload',t>0?clamp(1-t/full):0)
}

export function createHud(shoot){
  const speed=$('#km'),meter=$('#speed-bar'),throttle=$('#ride'),fire=$('#fire'),
    countdown=$('#time'),wave=$('#wave'),kills=$('#count'),points=$('#score'),
    hint=$('#tutorial'),combo=$('#combo'),alarm=$('.attack-alert'),hit=$('.hit-fx')
  const root=$('#targets'),marks=new Map()
  const add=t=>{
    const b=document.createElement('button')
    b.className='drone'+(t.armor?' armored':'')
    b.setAttribute('aria-label',(t.armor?'装甲':'')+'无人机 '+(t.id+1))
    b.dataset.id=t.id
    b.innerHTML=`<svg viewBox="0 0 72 64" preserveAspectRatio="none" aria-hidden="true"><path d="M2 18V9Q2 4 7 4h9M56 4h9Q70 4 70 9v9M70 46v9q0 5-5 5h-9M16 60H7q-5 0-5-5v-9"/></svg><span><i></i>${t.armor?'<i></i>':''}</span>`
    b.onpointerdown=e=>{
      if(e.button!==0)return
      // A fast moving target may be outside the finger by the time "click" arrives.
      e.preventDefault()
      shoot(t.id)
    }
    b.onclick=e=>{if(e.detail===0)shoot(t.id)}
    root.append(b)
    marks.set(t.id,b)
    return b
  }
  function updateMarks(trial,projected){
    for(const [id,b] of marks){
      if(!projected.some(p=>p.id===id)){b.remove();marks.delete(id)}
    }
    for(const {id,t,x,y} of projected){
      const b=marks.get(id)||add(t)
      b.style.left=x*100+'%'
      b.style.top=y*100+'%'
      b.classList.toggle('urgent',!!t.warned)
      b.classList.toggle('locked',trial.bolt?.enemy===t||trial.pending?.id===id)
      if(t.armor)b.querySelector('i:last-child').classList.toggle('broken',t.hp===1)
    }
  }
  const horn=$('#horn'),test=$('#test'),dodge=$('#dodge')
  const throttleText=throttle.querySelector('span')
  const fireText=fire.querySelector('span')
  const gearNames=['启动','加速','制动']
  const body=document.body
  return {
    draw(game,projected,reduced){
      if(body.dataset.phase!==game.phase)body.dataset.phase=game.phase
      text(speed,String(Math.round(game.velocity*3.6)).padStart(2,'0'))
      meter.style.transform='scaleX('+clamp(game.velocity/24)+')'
      hit.style.opacity=game.hitTime*(reduced?.63:1.83)
      updateMarks(game,projected)
      if(game.phase==='yard'){
        text(throttleText,gearNames[game.gear])
        throttle.classList.toggle('braking',game.gear===2)
        cooldown(horn,game.hornDelay,hornTime)
        cooldown(test,game.rearm,loadTime)
        return
      }
      if(game.phase==='finish'){
        text(countdown,0)
        text(kills,game.hits+' / '+count)
        text(points,String(game.score).padStart(4,'0'))
        alarm.hidden=hint.hidden=true
      }
      if(game.phase!=='run')return
      const remaining=Math.ceil(duration-game.time)
      text(countdown,remaining)
      countdown.parentNode.classList.toggle('low',remaining<=8)
      text(wave,'第 '+game.wave+' 波')
      text(kills,game.hits+' / '+count)
      text(points,String(game.score).padStart(4,'0'))
      text(combo,game.chain>1?game.chain+' 连击':'')
      const threat=game.targets.some(t=>t.warned && t!==game.bolt?.enemy)
      alarm.hidden=!threat||game.boost>0
      text(alarm.lastChild,game.boostDelay>0?' 敌机逼近 · 尽快击破':' 敌机逼近 · 冲刺闪避')
      const armor=game.targets.some(t=>t.armor)
      hint.hidden=threat||!(game.time<5.8&&!game.shots||armor&&game.time<22||game.next===count&&game.targets.length===0)
      text(hint,game.time<5.8?'点无人机集火，或点开火自动锁定':armor?'金色装甲需要命中两次':'拦截结束，正在驶回试车线')
      cooldown(dodge,game.boostDelay,boostTime)
      cooldown(fire,game.rearm,loadTime)
      text(fireText,game.pending?'已锁定':game.rearm>0?(game.bolt?'发射中':'装填中'):game.targets.length?'开火':'待命')
    },
    report(game,modern,bank){
      text($('#points'),game.score)
      text($('#kills'),game.hits+' / '+count)
      text($('#combo-max'),game.high)
      text($('#dodges'),game.avoided)
      text($('#wounds'),game.damage)
      text($('#loadout'),(modern?'改装':'原版')+'车头 · '+(bank==='new'?'新版':'原版')+'音效')
    }
  }
}
