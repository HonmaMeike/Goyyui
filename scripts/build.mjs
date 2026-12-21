import { build } from 'esbuild'
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFile(resolve(root, path), 'utf8')
const output = resolve(root, 'dist/Rail.html')
const js = await build({
  entryPoints: [resolve(root, 'src/main.js')],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  format: 'iife',
  legalComments: 'inline',
  charset: 'utf8',
})
const license = await Promise.all(['node_modules/three/LICENSE', 'assets/noto-license.txt'].map(read))
const files = await readdir(resolve(root, 'src'))
const levels = files.filter((name) => name.startsWith('rail') && name.endsWith('.css')).sort()
const styles = ['game.css', 'home.css', ...levels]
let css = (await Promise.all(styles.map((file) => read('src/' + file)))).join('\n')
for (const [file, mime] of [
  ['rail.woff', 'font/woff'],
  ['rail.webp', 'image/webp'],
  ['crew.webp', 'image/webp'],
]) {
  const asset = await readFile(resolve(root, 'assets', file))
  css = css.replaceAll(
    'url(asset:' + file + ')',
    'url(data:' + mime + ';base64,' + asset.toString('base64') + ')',
  )
}
if (css.includes('asset:')) throw new Error('An inline asset is missing.')
const photo = await readFile(resolve(root, 'assets/reunion.webp'))
const html = (await read('src/page.html'))
  .replace('asset:reunion.webp', 'data:image/webp;base64,' + photo.toString('base64'))
  .replace('/*STYLE*/', () => css)
  .replace('/*CODE*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('<!--LICENSE-->', () => '<!--\n' + license.join('\n').replaceAll('--', '—') + '\n-->')
await mkdir(resolve(root, 'dist'), { recursive: true })
await writeFile(output, html)
console.log(output, (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB')
