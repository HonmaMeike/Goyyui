// Only a local File chosen by the player ever enters this path. No upload,
// persistence, filesystem handles, analytics or rendering of user-controlled HTML.
const error=msg=>{throw new Error(msg)}
const sampleKey=key=>key==='launch'?'salvo':key
const limit=6
async function checkDuration(file){
  const tag=new Audio()
  const url=URL.createObjectURL(file)
  let timer
  try{
    await new Promise((resolve,reject)=>{
      timer=setTimeout(reject,4500)
      tag.preload='metadata'
      tag.onloadedmetadata=resolve
      tag.onerror=reject
      tag.src=url
    })
    if(!Number.isFinite(tag.duration)||tag.duration>limit+.14)error('请选 6 秒以内的短音效。')
  }finally{
    clearTimeout(timer)
    tag.onloadedmetadata=tag.onerror=null
    tag.removeAttribute('src')
    tag.load()
    URL.revokeObjectURL(url)
  }
}
function matchLevel(buffer){
  if(buffer.duration<.038||buffer.duration>limit+.001)error('请选 0.04 至 6 秒的音效。')
  if(buffer.numberOfChannels>2)error('支持单声道或立体声音效。')
  const channels=Array.from({length:buffer.numberOfChannels},(_,c)=>buffer.getChannelData(c))
  let peak=0,energy=0,rolling=0
  const n=Math.min(buffer.length,Math.round(buffer.sampleRate*.2))
  for(const data of channels){
    rolling=0
    for(let i=0;i<data.length;i++){
      peak=Math.max(peak,Math.abs(data[i]))
      rolling+=data[i]*data[i]
      if(i>=n)rolling-=data[i-n]*data[i-n]
      energy=Math.max(energy,rolling)
    }
  }
  if(!Number.isFinite(peak)||peak<.0001)error('没有检测到可用声音。')
  const gain=Math.min(2,.825/peak,.108/Math.sqrt(energy/n))
  for(const data of channels){
    for(let i=0;i<data.length;i++){
      const fade=Math.min(1,i/(.002*buffer.sampleRate),(data.length-1-i)/(.012*buffer.sampleRate))
      data[i]*=gain*fade
    }
  }
}
export function localFiles(mixer,desk,{cancel,listen,redraw}){
  const $=id=>desk.querySelector(id)
  const toggle=$('#local-audio'),box=$('#local-area'),part=$('#part'),hint=$('#file-hint')
  const file=$('#local-file'),load=$('#load-clip'),restore=$('#clear-clip')
  const intro=hint.textContent
  const supported=new Set(Array.from(part.options).map(o=>o.value))
  let token=0
  function say(msg,invalid=false){
    hint.textContent=msg
    hint.classList.toggle('invalid',invalid)
  }
  function open(active){
    box.hidden=!active
    toggle.setAttribute('aria-expanded',String(active))
  }
  function abort(){
    token++
    part.disabled=load.disabled=false
    restore.disabled=!mixer.local
  }
  function apply(local=null){
    cancel()
    mixer.replace(local)
    restore.disabled=!local
    toggle.classList.toggle('imported',!!local)
    for(const b of desk.querySelectorAll('.take [data-bank=new]')){
      const custom=!!local&&b.dataset.cue===sampleKey(local.name)
      const label=custom?'本机':'新版'
      b.lastChild.textContent=label
      const name=b.parentNode.querySelector('label').firstChild.textContent
      b.setAttribute('aria-label','试听'+label+name)
    }
    redraw()
    if(!local){say(intro);return}
    const b=desk.querySelector('.take [data-bank=new][data-cue="'+sampleKey(local.name)+'"]')
    say(local.label+'已载入。使用新版音效即可在试车场听到，刷新后还原。')
    b.scrollIntoView({block:'nearest'})
    listen(b,b.parentNode.querySelector('label').firstChild.textContent, '本机')
  }
  toggle.onclick=()=>open(box.hidden)
  restore.onclick=()=>{abort();apply()}
  load.onclick=()=>{file.value='';file.click()}
  file.onchange=async()=>{
    const chosen=file.files?.[0]
    file.value=''
    if(!chosen)return
    const name=part.value,label=part.selectedOptions[0]?.textContent
    if(!supported.has(name))return
    if(!chosen.size||chosen.size>2*1024*1024){say('请选小于 2 MB 的短音效。',true);return}
    const current=++token
    part.disabled=load.disabled=restore.disabled=true
    say('正在本机读取音效…')
    try{
      if(!await mixer.open())error('无法启用音频。')
      await checkDuration(chosen)
      if(current!==token)return
      const buffer=await mixer.ctx.decodeAudioData(await chosen.arrayBuffer())
      if(current!==token)return
      matchLevel(buffer)
      apply({name,label,buffer})
    }catch(e){
      if(current===token)say(e?.constructor===Error?e.message:'无法读取。请试试 WAV 或 MP3 音效。',true)
    }finally{
      if(current===token)abort()
    }
  }
  return ()=>{if(load.disabled)say(intro);abort();open(false)}
}
