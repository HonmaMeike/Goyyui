// Optional, local listening copy. Use the release mixer at its default level,
// the actual shell travel times, no music, and fixed pitch for comparisons.
// The exported MP3 has 6 dB of make-up gain for headphone listening.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { types, heads } from '../src/arena/catalog.js'
import { weapons } from '../src/fleetCatalog.js'
import { fileURLToPath } from 'node:url'
import { resolve } from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const output = process.argv[2] || resolve(root, 'dist/Engine-Room.mp3')
const rate = 48000
const length = 45
const timeline = [
  [0.03, 7],
  [0.17, 'horn'],
  [1.18, 13],
  [2.22, 19],
  [3.2, 9],
  [3.23, 'brake'],
  [4.27, 0],
]
for (const [i, p] of types.entries()) {
  const t = 5 + i * 3
  console.log(t, heads[i].name, p.name)
  timeline.push(
    [t, 'wind' + i],
    [t + p.wind, 'launch' + i],
    [t + p.wind + p.travel, i ? 'strike' + i : 'impact0'],
  )
}
for (const [i, id] of ['burst', 'flak', 'laser', 'saw', 'barrage', 'void', 'gauss'].entries()) {
  const t = 29 + i * 1.4
  console.log(t.toFixed(1), weapons[id].name)
  timeline.push([t, 'gun-' + id, (i % 2 ? 1 : -1) * 0.17])
}
timeline.push(
  [39, 15],
  [39.17, 'warning1'],
  [40.05, 'boost'],
  [40.71, 'counter1'],
  [41.26, 'guard'],
  [42.05, 0],
  [42.56, 'latched'],
  [43.21, 'arrive'],
)
const html = readFileSync(resolve(root, 'dist/Rail.html'), 'utf8')
const scripts = html.match(/<script id="fx-[^"]+"[^>]*>[^<]+<\/script>/g)
const js = await build({
  entryPoints: [resolve(root, 'src/effectDeck.js')],
  bundle: true,
  format: 'iife',
  globalName: 'Rack',
  write: false,
})
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
try {
  const page = await browser.newPage({ offline: true })
  await page.setContent(scripts.join('\n'))
  await page.addScriptTag({ content: js.outputFiles[0].text })
  const bytes = await page.evaluate(
    async ({ rate, length, timeline }) => {
      const ctx = new OfflineAudioContext(2, rate * length, rate)
      const deck = new Rack.EffectDeck(ctx, Rack.createMaster(ctx))
      await deck.prepare(['rail', ...timeline.map(([, key]) => key)])
      if (deck.failed.size) throw Error('Reel decode failure')
      const events = timeline.map(([time, key, pan = 0]) =>
        ctx.suspend(time).then(() => {
          if (typeof key === 'number') deck.drive(key)
          else if (!deck.play(key, { audition: true, pitch: 1, pan })) throw Error(key)
          return ctx.resume()
        }),
      )
      const [buffer] = await Promise.all([ctx.startRendering(), ...events])
      const left = buffer.getChannelData(0),
        right = buffer.getChannelData(1)
      const pcm = new Float32Array(left.length * 2)
      for (let i = 0; i < left.length; i++) {
        pcm[i * 2] = left[i]
        pcm[i * 2 + 1] = right[i]
      }
      window.packed = new Uint8Array(pcm.buffer)
      return pcm.byteLength
    },
    { rate, length, timeline },
  )
  const chunks = []
  for (let start = 0; start < bytes; start += 262144) {
    const data = await page.evaluate((start) => {
      let s = ''
      const bytes = window.packed.slice(start, start + 262144)
      for (let i = 0; i < bytes.length; i += 16384) s += String.fromCharCode(...bytes.subarray(i, i + 16384))
      return btoa(s)
    }, start)
    chunks.push(Buffer.from(data, 'base64'))
  }
  execFileSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ac',
      '2',
      '-ar',
      String(rate),
      '-i',
      'pipe:0',
      '-af',
      'volume=6dB,afade=t=out:st=44.6:d=0.4',
      '-metadata',
      'title=末日列车 · 钢轨回响',
      '-metadata',
      'artist=HonmaMeike Studio',
      '-codec:a',
      'libmp3lame',
      '-b:a',
      '224k',
      output,
    ],
    { input: Buffer.concat(chunks) },
  )
  console.log('Saved', output)
} finally {
  await browser.close()
}
