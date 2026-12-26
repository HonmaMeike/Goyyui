// Bake transparent dispatch portraits from the same joints, finish shader
// and vertex occlusion the player sees in battle. No runtime image requests.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { giants, relics } from '../src/cataclysm/catalog.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const get = (path) => readFile(resolve(root, path))
const output = process.env.ART_OUTPUT || resolve(root, 'assets')
const only = process.argv.slice(2)
const workshop = only[0] === '--relics'
const prefix = workshop ? 'relic-' : 'giant-'
const ids = workshop
  ? relics.map((r) => r[2])
  : giants.map((g) => g.id).filter((id) => !only.length || only.includes(id))
const packed = {}
for (const id of ids)
  for (const detail of ['near', 'far']) {
    const name = prefix + id + '.' + detail
    packed[name] = (
      await get(resolve(workshop ? only[1] || 'dist/relics' : resolve(root, 'assets/foundry'), name + '.gz'))
    ).toString('base64')
  }
const code = await build({
  stdin: {
    resolveDir: root,
    contents: `
import * as T from 'three'
import { fitStock, updateStock, releaseStock, detachStock } from './src/foundry.js'
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true})
renderer.setSize(1120,784)
const view=new T.PerspectiveCamera(29,1120/784,0.1,140)
const lamp=(s,c,i,x,y,z)=>{
  const sun=new T.DirectionalLight(c,i)
  sun.position.set(x,y,z)
  s.add(sun)
}
window.paint=(id,angle,zoom,glow)=>{
  view.zoom=1
  view.clearViewOffset()
  const scene=new T.Scene()
  scene.add(new T.HemisphereLight(0xffefff,0x94c8fd,1.47))
  lamp(scene,0xffe2b4,2.43,4,6,3)
  lamp(scene,0x83dfff,2.03,-5,2,2)
  lamp(scene,glow,5.85,1,4,-6)
  lamp(scene,0xff6648,1.45,2,-2,4)
  const rig=fitStock(scene,'${prefix}'+id,14)
  const j=rig.joints
  rig.frame.rotation.y=angle
  if(id==='chain')rig.frame.rotation.z=-0.35
  if(id==='void')rig.frame.rotation.z=0.66
  if(id==='hunt')rig.frame.rotation.z=-0.29
  if(id==='clock')rig.frame.rotation.z=-0.18
  if(id==='drake'){
    j.NodeB.rotation.z=0.23
    j.PortWing.rotation.z=-0.24
    j.NodeA.rotation.x=0.2
    rig.frame.rotation.z=-0.07
  }
  if(id==='maw')rig.frame.rotation.z=0.39
  if(id==='arbiter'){
    j.NodeB.rotation.y=0.51
    j.Dial.rotation.z=0.44
  }
  if(id==='strider')j.NodeA.rotation.x=-0.14
  view.position.set(1,7.7,21)
  view.lookAt(0,0,0)
  updateStock(scene,view,784,0.65,0,'sharp')
  const box=new T.Box3().setFromObject(rig.frame,true)
  const item='${prefix}'==='relic-'
  const side=box.getSize(new T.Vector3())
  const center=box.getCenter(new T.Vector3())
  const dist=zoom*Math.max(1.45*side.x,2*side.y)+side.z*0.36
  view.position.set(0,dist*0.332,dist*0.943).add(center)
  view.lookAt(center)
  // Fit actual projected vertices; a perspective shot of a six-legged
  // machine or a diving dragon is rarely centred on its bounding box.
  scene.updateMatrixWorld(true)
  view.updateMatrixWorld(true)
  const point=new T.Vector3(), bounds=new T.Box3()
  scene.traverseVisible(o=>{
    if(!o.isMesh)return
    const coords=o.geometry.attributes.position
    for(let i=0;i<coords.count;i++)bounds.expandByPoint(point.fromBufferAttribute(coords,i).applyMatrix4(o.matrixWorld).project(view))
  })
  const span=bounds.getSize(new T.Vector3())
  const origin=bounds.getCenter(new T.Vector3())
  view.zoom=1.91/Math.max(span.x*(item?1120/784:1),span.y)
  view.setViewOffset(1120,784,560*origin.x*view.zoom,-392*origin.y*view.zoom,1120,784)
  rig.energy.value=0.72
  renderer.render(scene,view)
  const canvas=document.createElement('canvas')
  canvas.width=item?272:640
  canvas.height=item?272:448
  const ctx=canvas.getContext('2d')
  ctx.imageSmoothingQuality='high'
  ctx.drawImage(renderer.domElement,item?168:0,0,item?784:1120,784,0,0,canvas.width,canvas.height)
  const result=canvas.toDataURL('image/webp',0.94)
  detachStock(rig.frame)
  releaseStock(scene)
  return result
}
`,
  },
  bundle: true,
  write: false,
  minify: true,
})
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
try {
  await mkdir(output, { recursive: true })
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', (e) => console.error(e.stack))
  await page.setContent(
    '<script type="application/octet-stream" id="foundry">' + JSON.stringify(packed) + '</script>',
  )
  await page.addScriptTag({ content: code.outputFiles[0].text })
  for (const id of ids) {
    const i = workshop ? ids.indexOf(id) : giants.findIndex((g) => g.id === id)
    const src = await page.evaluate(
      (params) => window.paint(...params),
      workshop
        ? [
            id,
            [-0.57, -0.48, -0.24, 0.89, -0.33, -0.41][i],
            1.07,
            [0xff9941, 0x57fdda, 0xff6b38, 0xef4aff, 0x39d9ff, 0xff4668][i],
          ]
        : [
            id,
            [-0.38, -0.5, -0.23, -0.35, -0.42, -0.22][i],
            [1.04, 1.04, 1, 1.02, 1.03, 1.02][i],
            giants[i].glow,
          ],
    )
    if (!src.startsWith('data:image/webp;base64,')) throw Error('No WebP support')
    await writeFile(resolve(output, prefix + id + '.webp'), Buffer.from(src.split(',')[1], 'base64'))
    console.log(id, src.length)
  }
} finally {
  await browser.close()
}
