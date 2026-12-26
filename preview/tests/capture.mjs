// A repeatable in-browser performance of the prototype. Render audio with the
// actual Web Audio graph and freeze it on each frame, even on a slow CPU.
import {chromium} from 'playwright'
import {mkdir,writeFile} from 'node:fs/promises'
import {existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
const draft=process.argv.includes('--draft')
const out=fileURLToPath(new URL('../out/',import.meta.url)),start=Date.now()
const frames=out+(draft?'draft/':'take/')
await mkdir(frames,{recursive:true})
const width=draft?768:1280,height=width*9/16
const fps=draft?4:24,seconds=24.5,total=Math.round(fps*seconds),rate=48000
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--enable-unsafe-swiftshader','--use-angle=swiftshader'],
})
const errors=[]
try{
  const page=await browser.newPage({offline:true,viewport:{width,height}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,190)))
  page.on('console',c=>{if(c.type()==='error')errors.push(c.text().slice(0,190))})
  const url='https://offline.invalid/trial/'
  await page.addInitScript(()=>{
    window.SINGLE_STEP=true
    let state=19991
    Math.random=()=>((state=state*48271%2147483647)-1)/2147483646
  })
  await page.route('**/*',r=>r.request().url()===url?r.fulfill({
    path:out+'inspect.html',contentType:'text/html; charset=utf-8'
  }):r.abort())
  await page.goto(url)
  await page.waitForSelector('[data-ready=true]')
  await page.addStyleTag({content:'*{transition:none!important;animation:none!important} #hint,#flash,.peek{display:none!important}'})
  await page.evaluate(async ({fps,total,rate})=>{
    const {trial,stage,audio}=lab
    const ac=new OfflineAudioContext(2,Math.round(total/fps*rate),rate)
    const resume=ac.resume.bind(ac)
    // The game may call resume() on gestures. Only the capture clock advances offline audio.
    ac.resume=()=>Promise.resolve()
    window.AudioContext=function(){return ac}
    audio.open()
    if(!await audio.ready)throw Error('Sound bank unavailable')
    const wait=ac.suspend(0)
    window.track=ac.startRendering()
    await wait
    const select=sel=>document.querySelector(sel).click()
    select('.selectors [data-model=old]')
    select('.selectors [data-sound=old]')
    const event=(i,t)=>i===Math.round(t*fps)
    window.renderFrame=async i=>{
      if(i>0){
        const next=ac.suspend(i/fps)
        await resume()
        await next
        const n=Math.ceil(60/fps)
        for(let j=0;j<n;j++)trial.step(1/(n*fps))
      }
      const t=i/fps
      if(event(i,.32))trial.horn()
      if(event(i,2.04))trial.shoot()
      if(event(i,3.71)){
        select('.selectors [data-model=new]')
        select('.selectors [data-sound=new]')
      }
      if(event(i,4.079))trial.throttle()
      if(event(i,7.44))trial.throttle()
      if(event(i,10.17))trial.shoot()
      if(event(i,12.19))trial.throttle()
      if(event(i,14))lab.start()
      if([16.87,19.38,22.20].some(at=>event(i,at)))trial.shoot()
      const clean=t>=6.5&&t<14
      document.body.classList.toggle('cinematic',clean)
      if(t<14){
        // Blender rigs in the same real-time scene, with controlled orbit/pinch moves.
        if(t<6.5)stage.cut(0,-.069+.024*t,.03-.007*t,1+.014*Math.sin(t*.74))
        else if(t<8.75)stage.cut(3,-.177+.134*(t-6.5),.023,1.014)
        else if(t<11.5)stage.cut(2,-.141+.116*(t-8.75),.034,.916)
        else stage.cut(0,.014-.096*(t-11.5),.097-.04*(t-11.5),1.24-.093*(t-11.5))
      }
      lab.draw(i?1/fps:0)
      return clean?stage.renderer.domElement.toDataURL('image/jpeg',.976).split(',')[1]:null
    }
    window.finishTake=async()=>{
      await resume()
      const wav=await track
      const left=wav.getChannelData(0),right=wav.getChannelData(1)
      const bytes=new Uint8Array(wav.length*2*2),u=new DataView(bytes.buffer)
      let peak=0
      for(let i=0;i<wav.length;i++){
        const clamp=v=>Math.round(Math.max(-1,Math.min(v,1))*32767)
        u.setInt16(i*4,clamp(left[i]),true)
        u.setInt16(i*4+2,clamp(right[i]),true)
        peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]))
      }
      let str=''
      for(let i=0;i<bytes.length;i+=8192)str+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return [btoa(str),peak,trial.hits]
    }
  },{fps,total,rate})
  for(let i=0;i<total;i++){
    const base64=await page.evaluate(i=>renderFrame(i),i)
    const data=base64?Buffer.from(base64,'base64'):await page.screenshot({type:'jpeg',quality:97})
    await writeFile(frames+String(i).padStart(4,'0')+'.jpg',data)
    assert.deepEqual(errors,[])
    if(i%fps===0)console.log('frame',i,'of',total,'elapsed',Math.round((Date.now()-start)/1000)+'s')
  }
  const [pcm,peak,hits]=await page.evaluate(()=>finishTake())
  console.log('Recording peak',peak,'kills',hits)
  await writeFile(frames+'output.pcm',Buffer.from(pcm,'base64'))
  assert.ok(peak>.15&&peak<=1)
  assert.equal(hits,3)
}finally{await browser.close()}
execFileSync('ffmpeg',[
  '-y','-nostdin','-loglevel','error','-framerate',String(fps),'-i',frames+'%04d.jpg',
  '-f','s16le','-ar',String(rate),'-ac','2','-i',frames+'output.pcm','-c:v','libx264','-threads','4',
  '-preset',draft?'ultrafast':'medium','-crf',draft?'20':'17','-pix_fmt','yuv420p',
  '-c:a','aac','-b:a','224k','-af','afade=t=out:st=23.7:d=0.8','-movflags','+faststart',
  '-metadata','title=末日列车 · 星火号试车场','-metadata','artist=HonmaMeike Studio',
  out+(draft?'draft':'Spark-preview')+'.mp4'
],{stdio:'inherit'})
