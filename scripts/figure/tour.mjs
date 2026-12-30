// 24 fps camera track for the 1.9.0 station short. Render actual WebGL
// frames at fixed times, including the idle animation on a software GPU.
// No replacement models, still-image pans or pre-rendered backplates.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { readFigures } from './archive.mjs'
import { passengers } from '../../src/fleetCast.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const proof = process.argv.includes('--proof')
const out = process.env.PLAY_OUTPUT || 'playtest-output/tour'
const set = process.argv
  .slice(2)
  .filter((a) => !a.startsWith('--'))
  .map(Number)
const fps = 24
// Frames, station camera, subject, start and end yaw, zoom and pitch.
const clips = [
  [72, 1, 12, -0.043, 0.286, 0.751, 0.817, 0.042, -0.048],
  [132, 5, 12, -3.08, 0.17, 1, 1.046, 0, 0],
  [66, 5, 12, 0.152, -0.418, 1.64, 2.03, -0.016, 0.024],
  [72, 5, 0, 0.802, -0.32, 1, 1.125, 0, 0.01],
  [66, 5, 21, -0.68, 0.34, 1.065, 1.038, 0.043, -0.038],
  [78, 5, 59, 1.08, -0.099, 1, 1.25, 0, 0],
  [96, 5, 62, -2.981, 0.25, 1, 1, 0.032, -0.033],
  [66, 5, 38, 0.697, -0.401, 0.985, 1.058, 0, 0.028],
  [78, 5, 68, -0.815, 0.187, 1, 1.152, 0.026, -0.028],
  [84, 5, 79, 0.66, -0.182, 1.018, 1.27, -0.045, 0],
  [66, 3, 12, 0.185, 0.439, 0.909, 1.035, 0.075, 0.012],
  [48, 0, 12, 0, 0, 1, 1, 0, 0],
]
assert(set.every((v) => Number.isInteger(v) && clips[v]))
const dir = proof ? join(out, 'proof') : out
await mkdir(dir, { recursive: true })
const width = proof ? 768 : 1152,
  height = (width * 9) / 16
const { outputFiles } = await build({
  stdin: {
    contents: `
 import {createDepot} from './src/station/yard.js'
 import {newFleet} from './src/fleetState.js'
 const s=newFleet()
 s.cars[0].work=12
 s.cars[1].work=0
 const yard=createDepot(document.querySelector('canvas'),document.body,s)
 yard.setDetail('cinema')
 let angle=0,zoom=1,pitch=0,time=0,last=-1
 window.expose=({cue,start,fps,frame,clip})=>{
   const [count,slot,who,a,b,from,to,up,down]=clip
   if(last!==cue){
      yard.preset(slot)
      if(slot===5)yard.guest(who)
      last=cue
      angle=pitch=0
      zoom=1
   }
   const t=frame/(count-1)
   const u=t*t*(3-2*t)
   const yaw=a+(b-a)*u,level=from+(to-from)*u,tilt=up+(down-up)*u
   const scale=slot===5?Math.min(innerWidth,1.6*innerHeight)/(2*Math.PI):innerWidth/2.7
   yard.look((yaw-angle)*scale,(tilt-pitch)*innerHeight/1.733)
   yard.scale(level/zoom)
   angle=yaw;pitch=tilt;zoom=level
   const next=2+cue*1.25+(start+frame)/fps
   if(slot===0&&frame===12)yard.leave()
   yard.draw(next-time,true)
   time=next
   const canvas=document.querySelector('canvas')
   return {view:yard.snapshot(),width:canvas.width,height:canvas.height,data:canvas.toDataURL('image/jpeg',.982)}
 }
 window.shutdown=()=>yard.destroy()
 `,
    resolveDir: root,
  },
  bundle: true,
  write: false,
})
const foundry = join(root, 'assets', 'foundry')
const stock = {}
for (const name of await readdir(foundry)) {
  if (name.endsWith('.gz'))
    stock[name.slice(0, -3)] = (await readFile(join(foundry, name))).toString('base64')
}
const roster = [...new Set([0, ...clips.map((c) => c[2])])]
const crew = JSON.parse(await readFigures(roster))
crew['prop-hammer'] = (await readFile(join(root, 'assets/figures/prop-hammer.gz'))).toString('base64')
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width, height }, reducedMotion: 'no-preference' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.setContent(
    '<body style="margin:0"><canvas style="display:block;width:100vw;height:100vh"></canvas></body>',
  )
  await p.evaluate(
    (archive) => {
      for (const [id, text] of Object.entries(archive)) {
        const el = document.createElement('script')
        el.id = id
        el.type = 'application/octet-stream'
        el.textContent = text
        document.body.append(el)
      }
    },
    { foundry: JSON.stringify(stock), 'rail-figure': JSON.stringify(crew) },
  )
  await p.addScriptTag({ content: outputFiles[0].text })
  let start = 0
  for (const [cue, clip] of clips.entries()) {
    const [count, slot, who] = clip
    if (!set.length || set.includes(cue)) {
      const label = slot === 5 ? passengers[who].name : '站台'
      console.log(new Date().toISOString(), cue, label, 'frames', start, start + count - 1)
      const frames = proof
        ? slot === 0
          ? [0, 12, 30, 47]
          : [0, Math.floor(count / 2), count - 1]
        : Array.from({ length: count }, (_, i) => i)
      for (const frame of frames) {
        const shot = await p.evaluate((data) => window.expose(data), { cue, clip, start, fps, frame })
        assert.deepEqual(errors, [])
        assert.equal(shot.width, width)
        assert.equal(shot.height, height)
        assert.equal(shot.view.shot, slot)
        assert.equal(shot.view.subject, who)
        assert.equal(shot.view.finish, 'cinema')
        assert.equal(shot.view.hdr, true)
        const jpeg = Buffer.from(shot.data.split(',')[1], 'base64')
        assert(jpeg.byteLength > width * 12)
        await writeFile(join(dir, String(start + frame).padStart(5, '0') + '.jpg'), jpeg)
        if (frame % 12 === 0)
          console.log(new Date().toISOString(), 'frame', start + frame, shot.view.draws, 'draws')
      }
    }
    start += count
  }
  await p.evaluate(() => window.shutdown())
  assert.deepEqual(errors, [])
  console.log('PASS', proof ? 'proof' : 'footage', start, 'frame timeline at', fps, 'fps')
} finally {
  await browser.close()
}
