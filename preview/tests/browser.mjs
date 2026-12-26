// node preview/build.mjs --inspect && node preview/build.mjs && node preview/tests/browser.mjs
// Test the same embedded page without Internet, filesystem or server privileges.
import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'

const root=new URL('../out/',import.meta.url)
const browser=await chromium.launch({
  executablePath:process.env.CHROME_PATH||(existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined),
  args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']
})
const errors=[],foreign=[]
async function open({w=812,h=498,touch=false,prod=false,noGL=false,noAudio=false}={}){
  const file=prod?'Spark.html':'inspect.html'
  const page=await browser.newPage({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch,offline:true})
  page.setDefaultTimeout(45000)
  page.on('pageerror',e=>errors.push(e.message.slice(0,180)))
  page.on('console',e=>{if(!noGL&&e.type()==='error')errors.push(e.text().slice(0,180))})
  const base='https://offline.invalid/spark/'
  const filePath=prod&&process.env.SPARK_HTML||fileURLToPath(new URL(file,root))
  await page.route('**/*',r=>{
    if(r.request().url()===base)return r.fulfill({path:filePath,contentType:'text/html; charset=utf-8'})
    foreign.push(r.request().url().slice(0,64))
    return r.abort()
  })
  await page.addInitScript(({noAudio,noGL,prod})=>{
    if(!prod)window.SINGLE_STEP=true
    if(noAudio){window.AudioContext=undefined;window.webkitAudioContext=undefined}
    if(noGL){
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type.startsWith('webgl')?null:original.call(this,type,...args)
      }
    }
    localStorage.setItem('existing-commander','saved')
  },{noAudio,noGL,prod})
  await page.goto(base)
  await page.waitForSelector(noGL?'#loading.error':'body[data-ready=true]')
  if(!prod&&!noGL){
    assert.equal(await page.evaluate(()=>window.lab.read().phase),'yard')
    assert.deepEqual(await page.evaluate(()=>lab.stage.train.stats),{
      classic:{triangles:6604,calls:21},new:{triangles:22564,calls:24},far:{triangles:5848,calls:8}
    })
  }
  return page
}
const read=p=>p.evaluate(()=>window.lab.read())
const advance=(p,n)=>p.evaluate(n=>window.lab.advance(n),n)
async function done(p){
  assert.deepEqual(await p.evaluate(()=>Object.entries(localStorage)),[['existing-commander','saved']])
  assert.equal(await p.evaluate(()=>sessionStorage.length),0)
  assert.deepEqual(foreign,[])
  assert.deepEqual(errors,[])
  await p.close()
}
async function desktop(){
  const p=await open()
  const key=k=>p.keyboard.press(k)
  await key('w')
  await advance(p,1.65)
  assert.ok((await read(p)).velocity>9)
  await key('w')
  await advance(p,2.12)
  assert.ok((await read(p)).velocity>20)
  await key('w')
  await advance(p,3)
  assert.equal((await read(p)).velocity,0)
  await key('h')
  assert.ok(await p.evaluate(()=>lab.trial.hornDelay>0))
  await key('Space')
  await advance(p,.301)
  assert.ok(await p.evaluate(()=>lab.trial.pressure>.76))
  await advance(p,.11)
  assert.ok(await p.evaluate(()=>lab.trial.recoil>.7))
  await advance(p,1.63)
  await p.click('.selectors [data-model=old]')
  assert.equal((await read(p)).model,'old')
  assert.equal((await read(p)).sound,'new')
  await p.click('.selectors [data-sound=old]')
  await p.click('.selectors [data-model=new]')
  assert.equal((await read(p)).sound,'old')
  assert.equal((await read(p)).model,'new')
  for(const frame of [1,2,3,0]){
    await key('c')
    await advance(p,1.01)
    assert.equal((await read(p)).view.frame,frame)
  }
  await key('v')
  assert.ok(await p.locator('header').isHidden())
  await p.mouse.click(321,255)
  assert.ok(await p.locator('header').isVisible())
  await p.mouse.move(356,265)
  await p.mouse.down()
  await p.mouse.move(224,309,{steps:3})
  await p.mouse.up()
  await p.mouse.wheel(0,-193)
  await p.waitForTimeout(180)
  await advance(p,.63)
  assert.ok((await read(p)).view.yaw<.2)
  assert.ok((await read(p)).view.zoom>1.05)
  await p.click('#help')
  await p.check('#quiet')
  await key('Escape')
  assert.ok(await p.isChecked('#quiet'))
  await done(p)
  console.log('PASS  desktop throttle, camera, cannon, A/B, cinematic and keyboard')
}
async function desk(){
  const p=await open({w:728,h:427})
  await p.click('#mixer')
  await p.waitForFunction(()=>window.lab.audio.data)
  assert.ok(await p.evaluate(()=>Math.abs(lab.audio.data.duration-48.14)<.08))
  assert.equal(await p.locator('.take button').count(),18)
  assert.equal(await p.locator('.trace i').count(),52*9)
  // Inspect the signal AFTER the game compressor/master. The analyser
  // is a passive tap and never replaces the real destination.
  await p.evaluate(()=>{
    const mix=lab.audio
    const tap=window.monitorNode=mix.ctx.createAnalyser()
    tap.fftSize=4096
    mix.out.connect(tap)
    window.sample=()=>{
      const arr=new Float32Array(tap.fftSize)
      tap.getFloatTimeDomainData(arr)
      return Math.max(...arr.map(Math.abs))
    }
  })
  const peak=async()=>p.evaluate(()=>window.sample())
  const audible=async()=>{await p.waitForFunction(()=>window.sample()>.01);return peak()}
  const quiet=async()=>{await p.waitForFunction(()=>window.sample()<.0005);return peak()}
  for(const bank of ['old','new']){
    await p.click('[data-cue=rail][data-bank='+bank+']')
    assert.ok(await audible()>.001)
    assert.equal(await p.locator('.take [aria-pressed=true]').count(),1)
    const points=await p.evaluate(bank=>lab.audio.waveform('rail',bank),bank)
    assert.ok(points.some(v=>v>.61))
    await p.click('#stop')
    await quiet()
  }
  const info=await p.evaluate(async()=>{
    const a=lab.audio,out=[]
    for(const btn of document.querySelectorAll('.take button')){
      const {bank,cue}=btn.dataset
      const secs=await a.preview(cue,bank)
      const wave=a.waveform(cue,bank)
      out.push([cue,bank,secs,wave.length,Math.max(...wave)])
    }
    a.stop(true)
    return [out,a.waveform('horn','old'),a.waveform('horn','new')]
  })
  assert.ok(info[0].every(([,,n,len,peak])=>n>.23&&len===52&&peak>.9))
  assert.notDeepEqual(info[1],info[2])
  await p.click('[data-cue=salvo][data-bank=new]')
  await audible()
  await p.click('#console [data-close]')
  await p.click('#ride')
  await advance(p,2)
  await audible()
  await p.click('#sound')
  assert.ok((await read(p)).muted)
  await quiet()
  await p.click('#mixer')
  await p.click('[data-cue=horn][data-bank=new]')
  await audible()
  await p.click('#console [data-close]')
  await quiet()
  assert.ok((await read(p)).muted,'preview must not change the global mute button')
  await p.click('#sound')
  await audible()
  await p.click('.selectors [data-sound=old]')
  await p.waitForTimeout(200)
  assert.deepEqual(await p.evaluate(()=>Array.from(lab.audio.loops.keys())),['rail'])
  await p.click('.selectors [data-sound=new]')
  await p.waitForTimeout(200)
  assert.deepEqual(await p.evaluate(()=>Array.from(lab.audio.loops.keys())),['rail','air'])
  await p.evaluate(()=>{
    for(let i=0;i<50;i++)lab.audio.fire('impact')
  })
  await p.waitForTimeout(160)
  assert.ok(await p.evaluate(()=>lab.audio.voices.size<=16))
  await done(p)
  console.log('PASS  18 A/B previews, live Web Audio signal, silence, muted audition, channels and voice budget')
}

async function local(){
  const p=await open({w:390,h:844,touch:true})
  await p.tap('#mixer')
  await p.tap('#local-audio')
  await p.selectOption('#part','launch')
  await p.waitForFunction(()=>lab.audio.data)
  const attach=async buffer=>{
    await p.setInputFiles('#local-file',{name:'<test>.wav',mimeType:'audio/wav',buffer})
    await p.waitForFunction(()=>!document.querySelector('#load-clip').disabled)
  }
  // One-second PCM test click, generated in memory. No user files.
  const sample=Buffer.alloc(44+44100*2)
  sample.write('RIFF');sample.writeUInt32LE(sample.length-8,4);sample.write('WAVEfmt ',8)
  sample.writeUInt32LE(16,16);sample.writeUInt16LE(1,20);sample.writeUInt16LE(1,22)
  sample.writeUInt32LE(44100,24);sample.writeUInt32LE(88200,28)
  sample.writeUInt16LE(2,32);sample.writeUInt16LE(16,34)
  sample.write('data',36);sample.writeUInt32LE(sample.length-44,40)
  await attach(sample)
  assert.ok(await p.isVisible('#file-hint.invalid'))
  assert.equal(await p.evaluate(()=>lab.audio.local),null)
  for(let i=0;i<200;i++)sample.writeInt16LE(Math.floor(30000*Math.exp(-i/20)),44+(300+i)*2)
  await attach(sample)
  const state=await p.evaluate(()=>{
    const a=lab.audio
    return [a.local?.name,a.region('new','launch').buffer===a.local?.buffer,
      a.region('old','launch').buffer===a.data,a.region('new','wind').buffer===a.data,
      a.region('new','launch').length]
  })
  assert.deepEqual(state,['launch',true,true,true,1])
  assert.ok(await p.getByText('本机',{exact:true}).isVisible())
  assert.equal(await p.locator('#local-file').inputValue(),'')
  for(const bad of [Buffer.from('not a valid WAV'), Buffer.alloc(2*1024*1024+1)]){
    await attach(bad)
    assert.ok(await p.isVisible('#file-hint.invalid'))
    assert.ok(await p.evaluate(()=>lab.audio.local?.name==='launch'))
  }
  await p.tap('#console [data-close]')
  await p.tap('#test')
  await advance(p,.361)
  assert.ok(await p.evaluate(()=>{
    const a=lab.audio
    return [...a.voices].some(v=>v.key==='launch'&&v.src.buffer===a.local.buffer)
  }))
  await p.tap('#mixer')
  await p.tap('#local-audio')
  await p.tap('#clear-clip')
  assert.ok(await p.evaluate(()=>lab.audio.region('new','launch').buffer===lab.audio.data&&lab.audio.local===null))
  await done(p)
  console.log('PASS  local clip in cannon, invalid/oversized/silent files, restore and isolation')
}
async function mobile(){
  const p=await open({w:390,h:844,touch:true})
  const tap=s=>p.tap(s)
  const cdp=await p.context().newCDPSession(p)
  const move=(type,xy)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:xy.map(([x,y],id)=>({x,y,id}))})
  await move('touchStart',[[130,398],[240,377]])
  await move('touchMove',[[96,398],[289,377]])
  await move('touchEnd',[])
  await advance(p,1)
  assert.ok((await read(p)).view.zoom>1.25)
  await tap('#camera')
  await advance(p,1)
  assert.ok((await read(p)).view.zoom<1.05)
  await tap('#begin')
  await advance(p,launchTime+.08)
  assert.equal((await read(p)).phase,'run')
  assert.ok((await read(p)).far)
  await advance(p,3.57)
  assert.equal(await p.locator('.drone').count(),2)
  await tap('.drone[data-id="1"]')
  assert.ok(await p.evaluate(()=>lab.trial.bolt?.enemy?.id===1))
  await advance(p,.7)
  assert.equal((await read(p)).hits,1)
  await tap('#mixer')
  const frozen=(await read(p)).t
  await advance(p,10)
  assert.equal((await read(p)).t,frozen)
  await tap('#console [data-close]')
  await tap('#pause')
  await tap('#changes [data-model=old]')
  await tap('#changes [data-sound=old]')
  await advance(p,10)
  assert.equal((await read(p)).t,frozen)
  await p.setViewportSize({width:844,height:390})
  await tap('#intermission .primary')
  assert.equal((await read(p)).model,'old')
  assert.equal((await read(p)).sound,'old')
  await advance(p,2.75)
  assert.ok(await p.isVisible('.attack-alert'))
  await tap('#dodge')
  await advance(p,1)
  assert.equal(await p.evaluate(()=>lab.trial.avoided),1)
  await p.evaluate(()=>{
    Object.defineProperty(document,'hidden',{get:()=>true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  assert.equal((await read(p)).screen,'intermission')
  await tap('#intermission .primary')
  await advance(p,1)
  await tap('#fire')
  await advance(p,.703)
  assert.equal((await read(p)).hits,2)
  await advance(p,36)
  assert.equal((await read(p)).screen,'result')
  assert.equal((await read(p)).phase,'finish')
  await tap('#restart')
  assert.equal((await read(p)).hits,0)
  await tap('#pause')
  await tap('#intermission [data-home]')
  assert.equal((await read(p)).phase,'yard')
  await done(p)
  console.log('PASS  touch, pinch, rotation, targeted shot, boost, pause, background, finish, retry, station')
}
const launchTime=1.59
async function production(){
  for(const config of [{w:740,h:390},{w:352,h:703,touch:true,noAudio:true},{w:650,h:418,noGL:true}]){
    const p=await open({...config,prod:true})
    assert.equal(await p.evaluate(()=>typeof window.lab),'undefined')
    const click=s=>config.touch?p.tap(s):p.click(s)
    if(config.noGL){
      await click('#loading .primary')
      await p.waitForSelector('.trace i',{state:'attached'})
      await click('[data-cue=horn][data-bank=new]')
      assert.equal(await p.locator('.take [aria-pressed=true]').count(),1)
    }else{
      await click('#ride')
      await p.waitForFunction(()=>Number(document.querySelector('#km').textContent)>1)
      await click('#mixer')
      await click('#console [data-close]')
      await click('#begin')
      await p.waitForSelector('.drone')
      await click('#fire')
      await p.waitForFunction(()=>document.querySelector('#count').textContent.startsWith('1 /'))
      await click('#pause')
      await click('#intermission [data-home]')
      await p.waitForSelector('body[data-phase=yard]')
    }
    await done(p)
  }
  console.log('PASS  offline production, touch without Web Audio, audition without WebGL, no saves or network')
}
const cases={desktop,desk,local,mobile,production}
try{
  for(const name of process.argv.length>2?process.argv.slice(2):Object.keys(cases))await cases[name]()
}finally{
  await browser.close()
}
