import {Trial,clamp} from './trial.js'
import {Mixer} from './mixer.js'
import {createStage} from './stage.js'
import {createDesk} from './desk.js'
import {createHud} from './hud.js'

const $=q=>document.querySelector(q)
const $$=q=>Array.from(document.querySelectorAll(q))
const body=document.body,canvas=$('#game'),hint=$('#hint'),flash=$('#flash')
const reduced=$('#quiet'),sound=$('#sound')
let stage,modal=null,modern=true,last=0,manual=false,offscreen=false,failed=false
let toastTimeout,releaseHint,finishPending=false
function toast(message){
  clearTimeout(toastTimeout)
  flash.textContent=message
  flash.classList.add('lit')
  toastTimeout=setTimeout(()=>flash.classList.remove('lit'),1480)
}
function dismiss(){hint.classList.add('faded');clearTimeout(releaseHint)}
const audio=new Mixer(()=>toast('未能启用音频，可继续体验模型'))
function soundState(){
  const silent=audio.muted||!audio.level
  sound.setAttribute('aria-pressed',String(silent))
  sound.setAttribute('aria-label',silent?'打开声音':'静音')
  sound.title=(silent?'打开声音':'静音')+' · M'
}
function toggleSound(){
  audio.open()
  audio.muted=!audio.muted&&audio.level!==0
  if(!audio.level){
    audio.level=.65
    $('#volume').value=65
    $('#volume').nextElementSibling.value='65%'
  }
  audio.volume()
  if(!audio.muted)audio.fire('tick')
  soundState()
}
const desk=createDesk(audio,soundState)
const hud=createHud(shoot)
const trial=new Trial((name,t)=>{
  stage?.trigger(name,t,trial)
  const point=t&&stage?.fx.projected.find(p=>p.id===t.id)
  const pan=point?(point.x-.5)*1.76:0
  if(name==='finish'){audio.stop();finishPending=true;return}
  if(name==='dodge'){audio.fire('lock');toast('闪避成功');return}
  if(name==='start'||name==='station'){
    audio.stop()
    audio.velocity(trial.velocity)
    audio.beds()
    return
  }
  if(name==='begin')return
  if(name==='wind'&&t)audio.fire('lock',pan*.63)
  audio.fire(name,pan)
})
function running(){return trial.phase==='run'||trial.phase==='launch'}
function interactive(){return stage&&!modal&&!offscreen}
function shoot(id){
  if(!interactive())return
  if(id!==undefined&&!trial.targets.some(t=>t.id===id))return
  dismiss()
  if(!trial.shoot(id)&&trial.phase==='run'&&!trial.rearm&&!trial.targets.length)toast('等待敌机进入射程')
}
function ride(){if(interactive()){dismiss();trial.throttle()}}
function horn(){if(interactive()&&!running()){dismiss();trial.horn()}}
function hideUi(){
  if(!interactive()||running())return
  $('.peek').hidden=!body.classList.toggle('cinematic')
  dismiss()
}
function preset(){
  if(!interactive()||running())return
  dismiss()
  toast(stage.preset())
}
function fullscreen(){
  if(!document.fullscreenEnabled||!document.documentElement.requestFullscreen)return
  ;(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('请在系统浏览器中打开全屏'))
}
function switchSet(){
  for(const b of $$('[data-model]'))b.setAttribute('aria-pressed',String((b.dataset.model==='new')===modern))
  for(const b of $$('[data-sound]'))b.setAttribute('aria-pressed',String(b.dataset.sound===audio.bank))
}
function bindSwitches(){
  for(const set of $$('.selectors .switch'))$('#changes').append(set.cloneNode(true))
  for(const b of $$('[data-model]'))b.onclick=()=>{
    if(modern===(b.dataset.model==='new'))return
    modern=!modern
    stage?.fx.clear()
    audio.fire('tick')
    switchSet()
    draw(0)
  }
  for(const b of $$('[data-sound]'))b.onclick=()=>{
    if(b.dataset.sound===audio.bank)return
    audio.switchBank(b.dataset.sound)
    audio.fire('tick')
    switchSet()
  }
}
function freeze(){
  audio.pause(offscreen||!!modal&&modal.id!=='console')
  last=0
}
function show(id){
  if(modal)return
  modal=$(id)
  modal.showModal()
  freeze()
  if(id==='#console')desk.open()
  if(id==='#guide')dismiss()
}
function close(){
  if(!modal)return
  const prev=modal
  if(prev.id==='console')desk.close()
  modal=null
  prev.close()
  freeze()
  if(stage)draw(0)
}
function start(){
  close()
  dismiss()
  audio.open()
  if(body.classList.contains('cinematic'))hideUi()
  trial.start()
  draw(0)
}
function leave(){
  close()
  trial.exit()
  draw(0)
}
function pause(){if(interactive()&&running())show('#intermission')}
function bind(){
  reduced.checked=matchMedia('(prefers-reduced-motion: reduce)').matches
  body.classList.toggle('touch',matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0)
  if(body.classList.contains('touch'))hint.querySelector('span').textContent='拖动旋转　·　双指缩放'
  for(const el of $$('dialog')){
    el.oncancel=e=>{e.preventDefault();el.id==='result'?leave():close()}
    el.onclick=e=>{
      if(e.target!==el||el.id==='result')return
      const r=el.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }
  }
  for(const b of $$('[data-home]'))b.onclick=leave
  for(const b of $$('[data-close]'))b.onclick=close
  $('#horn').onclick=horn
  $('#ride').onclick=$('#dodge').onclick=ride
  $('#test').onclick=$('#fire').onclick=()=>shoot()
  $('#mixer').onclick=()=>show('#console')
  sound.onclick=toggleSound
  $('#pause').onclick=pause
  $('#help').onclick=()=>show('#guide')
  $('#camera').onclick=preset
  $('#cinema').onclick=hideUi
  $('#fullscreen').onclick=fullscreen
  $('#fullscreen').hidden=!document.fullscreenEnabled||!document.documentElement.requestFullscreen
  document.addEventListener('fullscreenchange',()=>{
    $('#fullscreen').classList.toggle('is-full',!!document.fullscreenElement)
    $('#fullscreen').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏')
  })
  $('#begin').onclick=$('#restart').onclick=start
  bindSwitches()
  bindInput()
}

function bindInput(){
  const fingers=new Map()
  let distance=0,moved=false
  function gap(){
    const [a,b]=fingers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  const unlock=()=>{if(!audio.ctx||audio.ctx.state!=='running')audio.open()}
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true})
  document.addEventListener('click',unlock,{capture:true,passive:true})
  canvas.onpointerdown=e=>{
    if(!interactive()||running()||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    if(!fingers.size)moved=false
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===2){distance=gap();moved=true}
  }
  canvas.onpointermove=e=>{
    const p=fingers.get(e.pointerId)
    if(!p||!interactive()||running())return
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(!moved&&Math.abs(dx)+Math.abs(dy)<3)return
    moved=true
    dismiss()
    p.x=e.clientX;p.y=e.clientY
    if(fingers.size===1)stage.orbit(dx,dy)
    if(fingers.size===2){
      const d=gap()
      if(distance>20&&d>20)stage.dolly(d/distance)
      distance=d
    }
  }
  canvas.onpointerup=e=>{
    if(!moved&&fingers.has(e.pointerId)&&body.classList.contains('cinematic'))hideUi()
    fingers.delete(e.pointerId)
  }
  canvas.onlostpointercapture=canvas.onpointercancel=e=>fingers.delete(e.pointerId)
  canvas.onwheel=e=>{
    if(!interactive()||running())return
    e.preventDefault()
    dismiss()
    stage.dolly(Math.exp(clamp(-e.deltaY*(e.deltaMode?16:1)*.00135,-.376,.376)))
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  document.addEventListener('keydown',e=>{
    if(e.altKey||e.metaKey||e.ctrlKey||e.isComposing)return
    unlock()
    if(modal||!stage)return
    if(e.key==='Escape'){
      if(body.classList.contains('cinematic'))hideUi()
      else pause()
      return
    }
    if(e.code==='Space'&&e.target.matches('button:focus-visible')&&e.target.dataset.keyboard==='true')return
    const handle={Space:()=>shoot(),KeyW:ride,KeyH:horn,KeyC:preset,KeyV:hideUi,KeyF:fullscreen,KeyM:toggleSound,KeyP:pause}[e.code]
    if(handle){e.preventDefault();if(!e.repeat)handle()}
  })
  let tabbed=false
  document.addEventListener('keydown',e=>{if(e.key==='Tab')tabbed=true},true)
  document.addEventListener('pointerdown',()=>{tabbed=false},true)
  document.addEventListener('focusin',e=>{if(e.target instanceof HTMLButtonElement)e.target.dataset.keyboard=String(tabbed)})
  document.addEventListener('visibilitychange',()=>{
    offscreen=document.hidden
    if(offscreen&&running()&&!modal)show('#intermission')
    freeze()
  })
  window.addEventListener('pagehide',()=>{offscreen=true;freeze()})
  window.addEventListener('pageshow',()=>{offscreen=document.hidden;freeze()})
  window.addEventListener('resize',()=>{
    if(!stage)return
    stage.resize()
    draw(0)
  })
}


function draw(dt){
  if(!stage||failed)return
  stage.draw(trial,dt,modern,reduced.checked)
  audio.velocity(trial.velocity)
  hud.draw(trial,stage.fx.projected,reduced.checked)
  if(finishPending){
    finishPending=false
    hud.report(trial,modern,audio.bank)
    show('#result')
  }
}
function advance(dt){
  if(modal||offscreen)return
  const steps=Math.ceil(dt*60)
  for(let i=0;i<steps;i++)trial.step(dt/steps)
  draw(dt)
}
function frame(now){
  if(failed)return
  requestAnimationFrame(frame)
  if(modal||offscreen||manual){last=0;return}
  const dt=last?Math.max(0,(now-last)/1000):0
  last=now
  stage.budget(dt)
  // Keep combat on the foreground clock, subdividing slow rendered frames.
  advance(Math.min(trial.phase==='run'?.61:.22,dt))
}
function fallback(error){
  console.error(error)
  failed=true
  const loading=$('#loading')
  loading.hidden=false
  loading.classList.add('error')
  loading.innerHTML='<b>试车线暂时无法启动</b><span>建议在支持 WebGL 2 的浏览器打开。<br>仍可使用音效台试听。</span><button class="primary">打开音效台</button><button class="glass">重新加载</button>'
  loading.querySelector('.primary').onclick=()=>show('#console')
  loading.querySelector('.glass').onclick=()=>location.reload()
}
async function boot(){
  bind()
  stage=await createStage(canvas)
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();audio.stop();audio.velocity(0);modal?.close();modal=null;freeze();fallback('WebGL context lost')})
  stage.resize()
  draw(0)
  if(SANDBOX_PROBES){
    manual=Boolean(window.SINGLE_STEP)
    window.lab={stage,trial,audio,draw,advance,shoot,start,leave,
      manual:v=>{manual=v;last=0;stage.hd()},
      step:(t)=>{while(t>.125&&!modal){advance(.125);t-=.125}advance(Math.max(0,t))},
      read:()=>({t:trial.time,phase:trial.phase,model:modern?'new':'old',sound:audio.bank,
        hits:trial.hits,score:trial.score,velocity:trial.velocity,gear:trial.gear,
        muted:audio.muted,screen:modal?.id??'',calls:stage.renderer.info.render.calls,
        triangles:stage.renderer.info.render.triangles,view:stage.view,far:stage.train.far}),
    }
  }
  $('#loading').hidden=true
  body.dataset.ready='true'
  releaseHint=setTimeout(dismiss,6300)
  requestAnimationFrame(frame)
}
boot().catch(fallback)
