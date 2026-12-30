// Open the extracted album itself. No HTTP preview server or injected data.
// Some browser sandboxes disable file: navigation. Use a desktop or Linux CI.
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium, firefox, webkit } from 'playwright'

const [input, engine = 'chromium'] = process.argv.slice(2)
assert(input, 'Provide the extracted album folder and optionally chromium, firefox or webkit')
const engines = { chromium, firefox, webkit }
assert(Object.hasOwn(engines, engine))
const entry = (name) => pathToFileURL(resolve(input, name)).href
const dest = process.env.PLAY_OUTPUT || join('playtest-output', 'gallery-' + engine)
await mkdir(dest, { recursive: true })
const html = await readFile(resolve(input, 'index.html'), 'utf8')
const { people, pages, quality } = JSON.parse(html.match(/<script id="roster"[^>]*>([^<]+)<\/script>/)[1])
assert.equal(people.length, 80)
assert(quality && pages.length >= 1, 'Include the field shots and quality page')
const settings = { headless: !process.env.RAIL_HEADED }
if (engine === 'chromium')
  settings.executablePath =
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await engines[engine].launch(settings)
const errors = []
try {
  const context = await browser.newContext({
    offline: engine !== 'webkit',
    serviceWorkers: 'block',
    viewport: { width: 1140, height: 728 },
  })
  await context.route(/^https?:\/\//i, (r) => {
    errors.push(r.request().url())
    return r.abort()
  })
  context.on('request', (r) => {
    if (!/^(file|data|blob):/i.test(r.url())) errors.push(r.url())
  })
  context.on('weberror', (e) => errors.push(e.error().message))
  const page = await context.newPage()
  const waitHash = (name) => page.waitForFunction((h) => location.hash === '#' + h, name)
  const img = async (key, relative) => {
    assert.equal(await page.locator('#' + key).getAttribute('src'), relative)
    const size = await page.locator('#' + key).evaluate(async (e) => {
      await e.decode()
      return [e.naturalWidth, e.naturalHeight]
    })
    assert(size[0] > 80 && size[1] > 80)
  }
  const capture = async (p, tag) => {
    await p.evaluate(() => document.fonts.ready)
    await p.screenshot({ path: join(dest, engine + '-' + tag + '.jpg'), quality: 93 })
  }
  console.log('Inspecting local files', engine, browser.version())
  await page.goto(entry('index.html') + '#13+80-back')
  await page.waitForSelector('#contrast[open]')
  await img('fixedPhoto', 'back/13.webp')
  await img('rendered', 'back/80.webp')
  await page.click('#compareAngles [data-angle=portrait]')
  await waitHash('13+80-portrait')
  await img('fixedPhoto', 'portrait/13.webp')
  await img('rendered', 'portrait/80.webp')
  await capture(page, 'pair')
  await page.reload()
  await page.waitForSelector('#contrast[open]')
  await img('rendered', 'portrait/80.webp')
  await page.click('#pin')
  await waitHash('80-portrait')
  await img('print', 'art/12.webp')
  await page.click('#contrast [data-close]')
  assert.equal(await page.isVisible('#jump'), false)
  await page.goto(entry('index.html') + '#roster')
  await page.waitForSelector('#catalog[open]')
  assert.equal(await page.locator('#grid h3').count(), 10)
  await page.selectOption('#district', people[12].line)
  await page.selectOption('#rarity', 'R')
  assert.equal(await page.locator('#grid button').count(), 4)
  await page.fill('#search', '汐月')
  await page.click('#grid button')
  await waitHash('13-front')
  await page.click('#angles [data-angle=side]')
  await waitHash('13-side')
  await img('picture', 'side/13.webp')
  await page.click('#angles [data-angle=front]')
  await waitHash('13-front')
  await img('picture', 'front/13.webp')
  await page.click('#extra')
  await waitHash('s1')
  await img('picture', pages[0].file)
  await page.click('#prev')
  await waitHash('s' + pages.length)
  await img('picture', pages.at(-1).file)
  await page.click('#extra')
  await waitHash('13-front')
  const [comparison] = await Promise.all([context.waitForEvent('page'), page.click('#quality')])
  await comparison.waitForURL(entry('quality.html') + '#xiyue-lite-cinema')
  await comparison.click('#scenes [data-key=cannon]')
  await comparison.click('#a [data-key=ultra]')
  await comparison.click('#swap')
  await comparison.waitForURL(entry('quality.html') + '#cannon-cinema-ultra')
  await comparison.locator('#split').press('ArrowRight')
  const dims = await comparison.evaluate(async () =>
    Promise.all(
      ['left', 'right'].map(async (key) => {
        const e = document.getElementById(key)
        await e.decode()
        return e.naturalWidth
      }),
    ),
  )
  assert(dims.every((w) => w > 400))
  await capture(comparison, 'grades')
  await context.close()
  assert.deepEqual(errors, [])
  console.log('PASS', engine, 'file:// paired view, art, search, field shots, quality link, grade swap')
} finally {
  await browser.close()
}
