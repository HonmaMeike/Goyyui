// Regenerate the catalog and hangar directly from the game asset pack.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
const root = fileURLToPath(new URL('../', import.meta.url))
const assets = join(root, 'assets')
const bundle = await build({
  write: false,
  bundle: true,
  entryPoints: [join(root, 'scripts/gear-view.js')],
})
const data = {}
for (const f of await readdir(join(assets, 'foundry'))) {
  if (f.endsWith('.gz'))
    data[f.slice(0, -3)] = (await readFile(join(assets, 'foundry', f))).toString('base64')
}
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
try {
  const p = await browser.newPage({ offline: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await p.setContent(
    '<script id="foundry" type="application/octet-stream">' + JSON.stringify(data) + '</script>',
  )
  await p.evaluate((flag) => (window.rivalSheet = flag), process.argv.includes('--rivals'))
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  const images = await p.evaluate(() => window.images)
  if (errors.length) throw Error(errors.join('\n').slice(0, 1200))
  for (const [name, url] of Object.entries(images)) {
    if (!url?.startsWith('data:image/webp;base64,')) throw Error('No WebP for ' + name)
    const bytes = Buffer.from(url.split(',')[1], 'base64')
    await writeFile(join(assets, name + '.webp'), bytes)
    console.log(name, bytes.length)
  }
} finally {
  await browser.close()
}
