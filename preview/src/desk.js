import {audition} from './mixer.js'
import {localFiles} from './local.js'

const icon=name=>`<svg aria-hidden="true" class="ic"><use href="#i-${name}"/></svg>`
export function createDesk(mixer,afterVolume){
  const desk=document.querySelector('#console'),rack=desk.querySelector('#takes')
  const stop=desk.querySelector('#stop'),now=desk.querySelector('#now')
  const labels={old:'原版',new:'新版'}
  let active=null,monitor=0
  for(const [key,name,kind] of audition){
    const row=document.createElement('div')
    row.className='take'
    row.innerHTML=`<label>${name}<small>${kind}</small></label><div class="trace" aria-hidden="true"></div>`
    for(const bank of ['old','new']){
      const b=document.createElement('button')
      b.setAttribute('aria-label','试听'+labels[bank]+name)
      b.setAttribute('aria-pressed','false')
      b.dataset.bank=bank
      b.dataset.cue=key
      b.innerHTML=icon('play')+labels[bank]
      b.onclick=()=>listen(b,name)
      row.append(b)
    }
    rack.append(row)
  }
  function show(row,bank){
    const trace=row.querySelector('.trace')
    const key=row.querySelector('button').dataset.cue
    const levels=mixer.waveform(key,bank)
    trace.classList.toggle('stock',bank==='old')
    trace.replaceChildren(...levels.map(v=>{
      const bar=document.createElement('i')
      bar.style.height=(v*100)+'%'
      return bar
    }))
  }
  function cancel(){
    cancelAnimationFrame(monitor)
    mixer.stop(true)
    if(active){
      active.setAttribute('aria-pressed','false')
      active.querySelector('use').setAttribute('href','#i-play')
      show(active.parentNode,'new')
      active=null
    }
    stop.disabled=true
    now.textContent='选一行，对比原版和新版音效'
  }
  async function listen(b,name,origin){
    if(active===b){cancel();return}
    if(mixer.level===0){cancel();now.textContent='请先调高主音量';return}
    cancel()
    active=b
    b.setAttribute('aria-pressed','true')
    b.querySelector('use').setAttribute('href','#i-stop')
    const {bank,cue}=b.dataset
    stop.disabled=false
    now.textContent=(origin||b.lastChild.textContent)+' · '+name
    const length=await mixer.preview(cue,bank)
    if(active!==b)return
    if(!length){cancel();now.textContent='音频暂不可用，请在系统浏览器中打开';return}
    afterVolume()
    const started=mixer.ctx.currentTime
    show(b.parentNode,bank)
    const bars=b.parentNode.querySelectorAll('.trace i')
    let last=0
    function progress(){
      const t=(mixer.ctx.currentTime-started)/length
      if(t>=1){cancel();return}
      while(last<t*bars.length&&last<bars.length)bars[last++].classList.add('heard')
      monitor=requestAnimationFrame(progress)
    }
    progress()
  }
  stop.onclick=cancel
  for(const [id,field] of [['volume','level'],['bed','bed']]){
    const range=desk.querySelector('#'+id)
    range.oninput=()=>{
      mixer[field]=range.valueAsNumber/100
      range.nextElementSibling.value=range.value+'%'
      mixer.volume()
      afterVolume()
    }
  }
  const redraw=()=>{
    for(const row of rack.children)if(row!==active?.parentNode)show(row,'new')
  }
  const closeLocal=localFiles(mixer,desk,{cancel,listen,redraw})
  return {
    open(){
      mixer.setPanel(true)
      mixer.open().then(ok=>{
        if(!desk.open)return
        if(!ok){now.textContent='音频暂不可用，请在系统浏览器中打开';return}
        redraw()
      })
    },
    close(){closeLocal();cancel();mixer.setPanel(false)}
  }
}
