import { withHan } from './han.mjs'
import { readFigures } from './figure/archive.mjs'
import { build } from 'esbuild'
import { mkdir, writeFile, readFile, readdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
import effects from '../assets/effects/cues.json' with { type: 'json' }
import { gunzipSync } from 'node:zlib'
import { heads, combat, support } from '../src/arena/catalog.js'
import { gunIds, carIds } from '../src/fleetCatalog.js'
import { rivals, targetTypes } from '../src/huntData.js'
import { giants } from '../src/cataclysm/catalog.js'
import { tracks } from '../src/soundtrack.js'
import { rosterCsv } from './roster.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const read = (path) => readFile(resolve(root, path), 'utf8')
const license = await Promise.all(
  ['node_modules/three/LICENSE', 'assets/noto-license.txt', 'assets/fflate-license.txt'].map(read),
)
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
async function rollingStock() {
  const parts = {
    head: heads.map((_, i) => i),
    car: new Set([...carIds.filter((id) => id !== 'engine'), ...[...combat, ...support].map((x) => x.id)]),
    gun: gunIds,
    giant: giants.map((g) => g.id),
    enemy: [...rivals.map((r) => r.id), ...Object.keys(targetTypes).filter((t) => t !== 'drive')],
  }
  const archive = {}
  for (const [kind, items] of Object.entries(parts)) {
    for (const item of items) {
      for (const detail of ['far', 'near']) {
        const key = [kind, item].join('-') + '.' + detail
        const block = await readFile(resolve(root, 'assets/foundry', key + '.gz'))
        const data = gunzipSync(block)
        const header = JSON.parse(data.toString('utf8', 4, 4 + data.readUInt32LE(0)))
        if (header.v !== 1 || !header.nodes.length) throw Error('Invalid model ' + key)
        archive[key] = block.toString('base64')
      }
    }
  }
  return '<script id="foundry" type="application/octet-stream">' + JSON.stringify(archive) + '</script>'
}
async function bundle(name, entry, page, styles) {
  // The rail*.css glob and the ordered overlays must never inline the same artwork twice.
  if (new Set(styles).size !== styles.length) throw Error('Duplicate stylesheet in ' + name)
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
  const html = withHan(await inline(layout))
    .replace('/*CODE*/', () => js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace('<!--LICENSE-->', () => '<!--\n' + license.join('\n').replaceAll('--', '—') + '\n-->')
  // Inject large audio resources last so asset inlining does not repeatedly
  // scan the recordings. Nothing in this data block executes or fetches URLs.
  const scores = []
  const figureData = await readFigures(
    entry === 'main.js' ? undefined : Array.from({ length: 80 }, (_, i) => i),
  )
  scores.push('<script id="rail-figure" type="application/octet-stream">' + figureData + '</script>')
  if (html.includes('<!--SCORES-->')) {
    scores.push(await rollingStock())
    for (const bank of new Set(Object.values(effects.timings).map(([name]) => name))) {
      const bytes = await readFile(resolve(root, 'assets/effects', bank + '.mp3'))
      scores.push(
        '<script id="fx-' +
          bank +
          '" type="application/octet-stream">' +
          bytes.toString('base64') +
          '</script>',
      )
    }
    for (const [id] of tracks) {
      const file = await readFile(resolve(root, 'assets', 'rail-music-' + id + '.mp3'))
      scores.push(
        `<script type="application/octet-stream" id="music-${id}">${file.toString('base64')}</script>`,
      )
    }
  }
  const complete = html.replace(/<!--(?:SCORES|FIGURES)-->/, () => scores.join('\n'))
  const output = resolve(root, 'dist/' + name)
  await writeFile(output, complete)
  console.log(output, (Buffer.byteLength(complete) / 1048576).toFixed(2) + ' MiB')
}
await mkdir(resolve(root, 'dist'), { recursive: true })
// Shared controls precede map-specific overrides. Keep the cascade independent of filename prefixes.
const overlays = [
  'postalCommon.css',
  'postalBooking.css',
  'console.css',
  'wayfinding.css',
  'worldAtlas.css',
  'meridian.css',
  'postalGarage.css',
  'postalCrew.css',
  'figure/exhibit.css',
  'postalArena.css',
  'postalDispatch.css',
  'postalRoster.css',
  'postalIcons.css',
  'postalCinema.css',
  'postalCarriage.css',
  'postalLegacy.css',
  'postalCockpit.css',
  'postalBattle.css',
  'livery.css',
  'expressRail.css',
  'trackTable.css',
  'revival.css',
  'revivalPass.css',
  'tide/dispatch.css',
  'tide/hud.css',
  'chooseStage.css',
  'stageStatus.css',
  'coach.css',
  'infinity/style.css',
  'infinity/fate.css',
  'bell/pass.css',
  'bell/battle.css',
]
await bundle('Rail.html', 'main.js', 'page.html', [
  'palette.css',
  'game.css',
  'home.css',
  ...levels,
  ...overlays,
])
await bundle('Crew-80.html', 'atlas.js', 'atlas.html', [
  'palette.css',
  'railFleetArt.css',
  'figure/exhibit.css',
])
await writeFile(resolve(root, 'dist/Crew-80.csv'), rosterCsv())
