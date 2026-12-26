// Builds an isolated single-page prototype. Does not touch dist/, game saves or APKs.
import {build} from 'esbuild'
import {mkdir,readFile,writeFile} from 'node:fs/promises'
import {gzipSync} from 'node:zlib'
import {resolve,dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
const base=dirname(fileURLToPath(import.meta.url))
const read=(f,enc='utf8')=>readFile(resolve(base,f),enc)
const debug=process.argv.includes('--inspect')
const js=await build({
  entryPoints:[resolve(base,'src/main.js')],bundle:true,minify:true,write:false,format:'iife',target:'es2020',
  legalComments:'inline',charset:'utf8',define:{SANDBOX_PROBES:String(debug)},
})
const data={
  MARK:await read('art/wordmark.svg','base64'),
  HORIZON:await read('art/sky.webp','base64'),
  MODEL:gzipSync(await read('art/spark.glb',null),{level:9}).toString('base64'),
  FAR:gzipSync(await read('art/spark-far.glb',null),{level:9}).toString('base64'),
  SOUND:await read('sound/effects.mp3','base64'),
  STYLE:await read('src/style.css'),
  THREE:((await read('../node_modules/three/LICENSE'))+'\n\nfflate 0.8.3\n'+(await read('FFLATE-LICENSE.txt'))).replaceAll('--','—'),
  SCRIPT:js.outputFiles[0].text.replace(/<\/script/gi,'<\\/script'),
}
const page=(await read('src/index.html')).replace(/@@(\w+)@@/g,(_,name)=>{
  if(!Object.hasOwn(data,name))throw new Error('Missing '+name)
  return data[name]
})
await mkdir(resolve(base,'out'),{recursive:true})
const target=resolve(base,debug?'out/inspect.html':'out/Spark.html')
await writeFile(target,page)
console.log('Built',target,(Buffer.byteLength(page)/1048576).toFixed(2),'MiB')
