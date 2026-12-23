import { build } from 'esbuild'
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import { tracks } from '../src/soundtrack.js'
import { rosterCsv } from './roster.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFile(resolve(root, path), 'utf8')
const license = await Promise.all(['node_modules/three/LICENSE', 'assets/noto-license.txt'].map(read))
const files = await readdir(resolve(root, 'src'))
const levels = files.filter((name) => name.startsWith('rail') && name.endsWith('.css')).sort()
const encoded = new Map()
const mime = { woff: 'font/woff', webp: 'image/webp' }
async function inline(html) {
  for (const path of new Set(html.match(/asset:[\w.-]+/g) || [])) {
    if (!encoded.has(path)) {
      const file = path.slice(6),
        type = mime[file.split('.').pop()]
      if (!type || file.includes('..')) throw new Error('Unsupported asset: ' + file)
      const bytes = await readFile(resolve(root, 'assets', file))
      encoded.set(path, 'data:' + type + ';base64,' + bytes.toString('base64'))
    }
    html = html.replaceAll(path, () => encoded.get(path))
  }
  if (html.includes('asset:')) throw new Error('An inline asset is missing.')
  return html
}
async function bundle(name, entry, page, styles) {
  const js = await build({
    entryPoints: [resolve(root, 'src/' + entry)],
    bundle: true,
    minify: true,
    write: false,
    target: 'es2020',
    format: 'iife',
    legalComments: 'inline',
    charset: 'utf8',
  })
  const css = (await Promise.all(styles.map((file) => read('src/' + file)))).join('\n')
  const layout = (await read('src/' + page)).replace('/*STYLE*/', () => css)
  const html = (await inline(layout))
    .replace('/*CODE*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace('<!--LICENSE-->', () => '<!--\n' + license.join('\n').replaceAll('--', '—') + '\n-->')
  // Inject large audio resources last so asset inlining does not repeatedly
  // scan the recordings. Nothing in this data block executes or fetches URLs.
  const scores = []
  if (html.includes('<!--SCORES-->')) {
    for (const [id] of tracks) {
      const file = await readFile(resolve(root, 'assets', 'rail-music-' + id + '.mp3'))
      scores.push(
        `<script type="application/octet-stream" id="music-${id}">${file.toString('base64')}</script>`,
      )
    }
  }
  const complete = html.replace('<!--SCORES-->', () => scores.join('\n'))
  const output = resolve(root, 'dist/' + name)
  await writeFile(output, complete)
  console.log(output, (Buffer.byteLength(complete) / 1048576).toFixed(2) + ' MiB')
}
await mkdir(resolve(root, 'dist'), { recursive: true })
await bundle('Rail.html', 'main.js', 'page.html', ['game.css', 'home.css', ...levels])
await bundle('Crew-80.html', 'atlas.js', 'atlas.html', ['railFleetArt.css'])
await writeFile(resolve(root, 'dist/Crew-80.csv'), rosterCsv())
