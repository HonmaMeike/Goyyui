// A shareable offline viewer. All 3D, animation, silhouette and audio data
// come from the game. No progress, permissions, worker, CDN or API required.
import { build } from 'esbuild'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, dirname } from 'node:path'
import { giants, relics } from '../../src/cataclysm/catalog.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const get = (file) => readFile(resolve(root, file))
const text = async (file) => (await get(file)).toString('utf8')
const payload = async (file) => (await get('assets/' + file)).toString('base64')
const folder = 'scripts/giant-guide/'
const stock = {},
  cards = {},
  banks = {}
const { rate, timings } = JSON.parse(await text('assets/effects/cues.json'))
const samples = Object.fromEntries(
  Object.entries(timings).filter(([key]) => /^(roar\d|siege\d\d)$/.test(key)),
)
for (const [i, beast] of giants.entries()) {
  const key = 'giant-' + beast.id
  for (const lod of ['near', 'far']) {
    const name = key + '.' + lod
    stock[name] = await payload('foundry/' + name + '.gz')
  }
  for (const image of [key, 'relic-' + relics[i][2]])
    cards[image] = 'data:image/webp;base64,' + (await payload(image + '.webp'))
  for (const cue of ['roar' + i, ...beast.skills.map((_, j) => 'siege' + i + j)]) {
    const [bank] = samples[cue]
    banks[bank] ??= await payload('effects/' + bank + '.mp3')
  }
}
const bundle = await build({
  entryPoints: [resolve(root, folder + 'guide.js')],
  write: false,
  bundle: true,
  minify: true,
  legalComments: 'inline',
  target: ['es2020'],
})
const rights = await Promise.all(['node_modules/three/LICENSE', 'assets/fflate-license.txt'].map(text))
// Embed the same painted surfaces and controls as the station. Both the
// site and the downloadable copy must work without any sibling assets.
let textCss = await text(folder + 'guide.css')
for (const id of ['roundhouse', 'controls', 'parchment']) {
  const image = await payload('rail-' + id + '.webp')
  textCss = textCss.replace('asset:rail-' + id, 'data:image/webp;base64,' + image)
}
let template = await text(folder + 'page.html')
if (process.argv.includes('--offline-game')) {
  template = template.replace(
    'href="https://honmameike.github.io/play/" target="_blank" rel="noopener"',
    'href="Rail.html"',
  )
}
const body = template
  .replace('<!-- RIGHTS -->', () => rights.join('\n\n').replaceAll('&', '&amp;').replaceAll('<', '&lt;'))
  .replace('/* THEME */', () => textCss)
  .replace('<!-- STOCK -->', () => JSON.stringify(stock))
  .replace('<!-- LIBRARY -->', () => JSON.stringify({ cards, banks, samples, rate }))
  .replace('/* VIEWER */', () => bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
const output = resolve(root, process.env.GUIDE_OUTPUT || 'dist/Giants.html')
await mkdir(dirname(output), { recursive: true })
await writeFile(output, body)
console.log(output, (Buffer.byteLength(body) / 1024 ** 2).toFixed(2) + ' MiB')
