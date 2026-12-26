// Self-contained field guide for the release gallery and Studio. Check
// user-facing controls, the real WebGL scene and the decoded audio spans.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { mkdir, readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { giants, relics } from '../src/cataclysm/catalog.js'

const source = process.env.GUIDE_OUTPUT || fileURLToPath(new URL('../dist/Giants.html', import.meta.url))
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
const raw = await readFile(source, 'utf8')
const url = process.argv.includes('--file') ? pathToFileURL(source).href : 'http://127.0.0.1/Giants.html'
const touch = process.argv.includes('--touch')
const fallback = process.argv.includes('--still')
const mode = fallback ? 'fallback' : touch ? 'phone' : 'desktop'
await mkdir(dir, { recursive: true })
for (const notice of ['../assets/fflate-license.txt', '../node_modules/three/LICENSE']) {
  const license = (await readFile(new URL(notice, import.meta.url), 'utf8'))
    .trim()
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
  assert(raw.includes(license))
}
assert(!/<script[^>]+src=|<iframe\b|\b(?:localStorage|sessionStorage|indexedDB)\b/.test(raw))
const exe = process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({
  executablePath: exe,
  args: [fallback ? '--disable-webgl' : '--enable-unsafe-swiftshader'],
})
const errors = []
const page = await browser.newPage({
  offline: true,
  viewport: touch ? { width: 390, height: 844 } : { width: 1366, height: 768 },
  hasTouch: touch,
  isMobile: touch,
  reducedMotion: 'reduce',
})
page.on('pageerror', (e) => errors.push(String(e.stack || e)))
page.on('requestfailed', (r) => errors.push('Unexpected request ' + r.url().slice(0, 60)))
page.setDefaultTimeout(42000)
const frame = () =>
  page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve(true)))),
  )
const choose = async (sel, i = 0) => {
  const button = page.locator(sel).nth(i)
  if (touch) await button.tap()
  else await button.click()
  await frame()
}
const info = () =>
  page.evaluate(() => ({
    hp: document.querySelector('#hp').textContent,
    name: document.querySelector('#name').textContent,
    dimensions: [innerWidth, innerHeight],
    item: document.querySelector('#loot b').textContent,
    disabled: [...document.querySelectorAll('#audio button')].map((e) => e.disabled),
    cut: [...document.querySelectorAll('.spot')].map((e) => e.getAttribute('aria-pressed') === 'true'),
    total: document.querySelectorAll('button[aria-pressed=true]').length,
    state: document.querySelector('#repair').disabled,
    still: document.querySelector('canvas').hidden,
    view: [...document.querySelectorAll('.spot')].map((e) => e.style.cssText),
    samples: window.samples.length,
  }))

const shot = async (name) => {
  const data = await page.screenshot({
    path: dir + '/guide-' + mode + '-' + name + '.jpg',
    quality: 94,
    fullPage: true,
    timeout: 65000,
  })
  return createHash('sha256').update(data).digest('hex')
}

async function layout() {
  const issues = await page.evaluate(() => {
    const issues = []
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push('page overflow')
    const actions = document.querySelectorAll('button:not([hidden]), .go')
    for (const el of actions) {
      const rect = el.getBoundingClientRect()
      if (rect.width <= 0) continue
      const title = el.title || el.textContent
      const min = el.closest('header') ? 40 : 32
      if (rect.width < min || rect.height < min) issues.push([title, 'small', rect.width, rect.height])
      if (rect.left < -0.3 || rect.right > innerWidth + 0.3) issues.push([title, 'outside'])
      if (el.scrollHeight > el.clientHeight + 3 || el.scrollWidth > el.clientWidth + 3)
        issues.push([title, 'clipped', el.scrollWidth - el.clientWidth, el.scrollHeight - el.clientHeight])
      const x = rect.left + rect.width / 2,
        y = rect.top + rect.height / 2
      if (y >= 0 && y < innerHeight && !el.contains(document.elementFromPoint(x, y)))
        issues.push([title, 'blocked'])
    }
    const [a, b] = [...document.querySelectorAll('.spot')].map((e) => e.getBoundingClientRect())
    if (Math.hypot(a.x - b.x, a.y - b.y) < 47) issues.push('touch targets overlap')
    return issues
  })
  assert.deepEqual(issues, [], JSON.stringify({ issues, at: page.viewportSize() }))
}

try {
  await page.addInitScript(() => {
    window.samples = []
    const proto = AudioBufferSourceNode.prototype,
      start = proto.start
    proto.start = function (...args) {
      const sample = this.buffer.getChannelData(0),
        sr = this.buffer.sampleRate
      const s = Math.floor(args[1] * sr),
        e = Math.floor((args[1] + args[2]) * sr)
      let peak = 0
      for (let i = s; i < e; i += 4) peak = Math.max(peak, Math.abs(sample[i]))
      const result = start.apply(this, args)
      window.samples.push({ peak, stereo: this.buffer.numberOfChannels === 2, seconds: args[2] })
      return result
    }
  })
  if (url.startsWith('http:'))
    await page.route('**/*', (route) =>
      route.request().url() === url
        ? route.fulfill({ path: source, contentType: 'text/html;charset=utf-8' })
        : route.abort(),
    )
  await page.goto(url, { timeout: 120000 })
  await page.evaluate(() => document.fonts.ready)
  await frame()
  const first = await info()
  assert.equal(first.still, fallback)
  await layout()
  await shot('whole')
  if (!fallback) {
    const center = page.locator('canvas')
    await center.focus()
    await page.keyboard.press('ArrowRight')
    await frame()
    assert.notDeepEqual((await info()).view, first.view)
    await choose('#centerView')
    assert.deepEqual((await info()).view, first.view)
  }
  async function play(i) {
    const n = (await info()).samples
    if (i < 0) await choose('#roar')
    else await choose('#audio button', i)
    await page.waitForFunction((n) => window.samples.length > n, n)
  }
  for (const [i, g] of giants.entries()) {
    if (i) await choose('#targets button', i)
    const before = await info()
    assert.equal(before.name, g.name)
    assert.equal(before.item, relics[i][0])
    assert.equal(before.hp, '100%')
    assert.equal(before.still, fallback)
    if (!fallback && !touch) {
      await play(-1)
      for (let j = 0; j < 3; j++) await play(j)
    }
    for (const j of [0, 1]) {
      await choose(j ? '#parts button' : '.spot', j)
      const after = await info()
      assert.equal(after.hp, '80%')
      assert.deepEqual(after.cut, [j === 0, j === 1])
      assert.deepEqual(after.disabled, [j === 0, j === 1, false])
      assert.equal(after.state, false)
      await layout()
      if (j === 0 && (i === 0 || i === 1 || i === 5)) await shot(g.id)
    }
    await choose('#repair')
    assert.deepEqual((await info()).disabled, [false, false, false])
    assert.equal((await info()).hp, '100%')
  }
  if (!fallback && !touch) {
    const sounds = await page.evaluate(() => window.samples)
    assert.equal(sounds.length, 24)
    for (const cue of sounds) assert(cue.stereo && cue.peak > 0.035 && cue.seconds > 1, JSON.stringify(cue))
  }
  const sizes = [
    [320, 568],
    [360, 640],
    [375, 812],
    [412, 915],
    [667, 375],
    [768, 1024],
    [844, 390],
    [891, 540],
    [980, 680],
    [1024, 768],
    [1366, 768],
    [1920, 1080],
  ]
  for (const lang of ['zh-CN', 'en']) {
    if (lang === 'en') await choose('#language')
    assert.equal(await page.locator('html').getAttribute('lang'), lang)
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await page.evaluate(() => window.scrollTo(0, 0))
      await frame()
      await layout()
    }
  }
  if (!fallback) {
    await choose('#pauseView')
    const a = await info()
    await page.waitForFunction(
      (prev) => [...document.querySelectorAll('.spot')].some((e, i) => e.style.cssText !== prev[i]),
      a.view,
    )
    await choose('#pauseView')
    const b = await info()
    await frame()
    assert.deepEqual((await info()).view, b.view)
  }
  await page.reload({ timeout: 90000 })
  await frame()
  assert.equal((await info()).name, giants[0].name)
  assert.equal((await info()).hp, '100%')
  assert.equal((await info()).samples, 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    mode,
    '6 giants, 12 independent breaks, restore, bilingual controls at 24 layouts, fresh reload',
    !touch && !fallback ? 'and 24 decoded stereo samples' : '',
  )
} catch (error) {
  console.log(errors)
  await shot('failure').catch(() => {})
  throw error
} finally {
  await browser.close()
}
