// Capture actual 1.0.1 signals in isolation. No game saves or output device.
import {build} from 'esbuild'
import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import {mkdir, writeFile} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {soundOf, frequency} from '../../src/arena/pcm.js'

const output = fileURLToPath(new URL('../out/reference/',import.meta.url))
await mkdir(output,{recursive:true})
for (const id of ['rail','wind','launch','impact','destroy','hurt','warning','tick','guard','repair','turret']) {
  const clip = soundOf(id)
  await writeFile(output + id + '-' + frequency + '.raw',Buffer.from(clip.buffer))
}
const {outputFiles} = await build({entryPoints:[fileURLToPath(new URL('../../src/audio.js',import.meta.url))],
  bundle:true,format:'iife',globalName:'reference',write:false})
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || (existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined)})
try {
  for (const [id,key,length] of [['horn','depart',2.32],['boost','pulse',1.07],['reload','load',.54],['brake','winch',1.14],['lock','lock',.51]]) {
    const p = await browser.newPage({offline:true})
    await p.addScriptTag({content:outputFiles[0].text})
    const base64 = await p.evaluate(async ({key,length})=>{
      const ac = new OfflineAudioContext(1,Math.ceil(44100*length),44100)
      let seed=871
      Math.random = () => (seed=16807*seed%2147483647)/2147483647
      window.AudioContext = function(){ return ac }
      reference.audio.unlock()
      reference.audio.fx(key)
      const samples = (await ac.startRendering()).getChannelData(0)
      const bytes=new Uint8Array(samples.buffer)
      let str=''
      for(let i=0;i<bytes.length;i+=8192) str+=String.fromCharCode(...bytes.subarray(i,i+8192))
      return btoa(str)
    },{key,length})
    await writeFile(output+id+'-44100.raw',Buffer.from(base64,'base64'))
    await p.close()
  }
} finally {
  await browser.close()
}
console.log('1.0.1 reference cues captured.')
