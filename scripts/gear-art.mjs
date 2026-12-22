// Optional, offline. Re-render the catalog when a mesh or its paint changes.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('../', import.meta.url))
const rivals = process.argv.includes('--rivals')
const bundle = await build({
  write: false,
  bundle: true,
  stdin: {
    resolveDir: root,
    contents: `
    import * as T from 'three'
    import {trainModel,disposeCar} from './src/fleetModels.js'
    import {carIds,gunIds} from './src/fleetCatalog.js'
    import { rivalCar } from './src/huntModels.js'
    import { rivals } from './src/huntData.js'
    const enemy=${rivals}
    const w=enemy?792:416, h=enemy?300:260
    const sheet=document.createElement('canvas')
    const columns=enemy ? 2:4
    sheet.width=w*columns; sheet.height=h*(enemy?3:8)
    const ctx=sheet.getContext('2d')
    const view=new T.WebGLRenderer({antialias:true, alpha:true,preserveDrawingBuffer:true})
    view.setSize(2*w,2*h)
    const scene=new T.Scene()
    scene.add(new T.HemisphereLight(0xfffaff,0x93adde,1.9))
    const key=new T.DirectionalLight(0xffefd6,2.4)
    key.position.set(6,10,5);scene.add(key)
    const rim=new T.DirectionalLight(0x75eeff,3.8)
    rim.position.set(-4,6,-5);scene.add(rim)
    const camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,0.1,100)
    const list=enemy?rivals:[...gunIds,...carIds.slice(1),'engine']
    for (const [i,id] of list.entries()){
      const gun=!enemy && i<gunIds.length
      const model=enemy?{root:new T.Group()}: trainModel(scene,{id:gun?'guard':id,lv:1,mounts:[{gun:gun?id:null,op:null}]},0,null,0,{[id]:3})
      let root=model.root
      if(enemy){
        scene.add(root)
        const second=['command','battery','hangar','frost','railgun','shield'][i]
        for (const [j,key] of ['drive',second,i===5?'railgun':'battery'].entries()){
          const part=rivalCar(root,id,key,j===0?5.27:-(j-1)*4.65)
          if(part.weapon)part.weapon.yaw.rotation.y=-.55
        }
      }
      if(gun) {
        const {yaw,pitch}=model.towers.get('guard-0')
        pitch.rotation.z=.13
        root.removeFromParent()
        root=yaw
        scene.add(yaw)
        yaw.rotation.set(0,0,0)
        yaw.position.set(0,0,0)
      }
      root.updateMatrixWorld(true)
      camera.position.set(enemy?10:gun?6:5,enemy?4.2:gun?4.7:4,enemy?13:9)
      camera.lookAt(0,0,0)
      camera.updateMatrixWorld(true)
      // Fit the projected geometry instead of a world-space bounding box.
      const bounds=new T.Box3()
      root.traverse(m=>{
        if(!m.isMesh) return
        const attr=m.geometry.attributes.position
        const mat=camera.matrixWorldInverse.clone().multiply(m.matrixWorld)
        const v=new T.Vector3()
        for(let j=0;j<attr.count;++j) bounds.expandByPoint(v.fromBufferAttribute(attr,j).applyMatrix4(mat))
      })
      const center=bounds.getCenter(new T.Vector3())
      const size=bounds.getSize(new T.Vector3())
      camera.zoom=.92*Math.min(w/size.x,h/size.y)
      camera.translateX(center.x)
      camera.translateY(center.y)
      camera.updateProjectionMatrix()
      view.render(scene,camera)
      ctx.drawImage(view.domElement,(i%columns)*w,Math.floor(i/columns)*h,w,h)
      if(gun) model.root.add(root)
      disposeCar(model)
    }
    view.dispose()
    window.sheet=sheet.toDataURL('image/webp',.94)
  `,
  },
})
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ offline: true })
  page.on('pageerror', (err) => console.error(err))
  await page.addScriptTag({ content: bundle.outputFiles[0].text })
  const url = await page.evaluate(() => window.sheet)
  if (!url?.startsWith('data:image/webp;base64,')) throw new Error('No WebP output')
  await writeFile(
    new URL(rivals ? '../assets/hunt-trains.webp' : '../assets/rail-gear.webp', import.meta.url),
    Buffer.from(url.split(',')[1], 'base64'),
  )
} finally {
  await browser.close()
}
