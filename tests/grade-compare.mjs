import { chromium } from 'playwright'
import { readFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

assert(process.argv[2], 'Provide the comparison file')
const html = resolve(process.argv[2])
const dir = resolve(process.env.PLAY_OUTPUT || 'playtest-output')
await mkdir(dir, { recursive: true })
const source = await readFile(html, 'utf8')
const photos = JSON.parse(source.match(/<script id="photos"[^>]*>([^<]+)<\/script>/)[1])
const checks = new Set()
for (const key of ['platform', 'cannon', 'pair', 'xiyue', 'chaoge']) {
  for (const mode of ['lite', 'sharp', 'ultra', 'cinema']) {
    const image = photos[key][mode]
    assert.match(image, /^data:image\/webp;base64,/)
    const bytes = Buffer.from(image.split(',')[1], 'base64')
    if (process.argv[3])
      assert(bytes.equals(await readFile(join(process.argv[3], key + '-' + mode + '.webp'))))
    checks.add(createHash('sha256').update(bytes).digest('hex'))
  }
}
assert.equal(checks.size, 20)
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath })
const root = 'http://127.0.0.1/quality.html'
try {
  for (const [width, height, touch] of [
    [1280, 800, false],
    [390, 844, true],
    [320, 568, true],
    [740, 360, true],
    [920, 600, false],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      isMobile: touch,
      hasTouch: touch,
      serviceWorkers: 'block',
    })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.route('**/*', (r) => {
      const u = r.request().url()
      if (u === root) return r.fulfill({ path: html })
      errors.push(u.slice(0, 80))
      return r.abort()
    })
    page.setDefaultTimeout(30000)
    const press = (sel) => (touch ? page.tap(sel) : page.click(sel))
    const capture = (tag) =>
      page.screenshot({
        path: join(dir, 'quality-' + width + '-' + tag + '.jpg'),
        quality: 95,
        fullPage: true,
      })
    const check = async (hash) => {
      await page.waitForFunction((s) => location.hash === '#' + s, hash)
      await page.evaluate(async () => {
        await Promise.all(Array.from(document.images, (img) => img.decode()))
        if (document.documentElement.scrollWidth > window.innerWidth + 1)
          throw Error('page wider than viewport')
        const by = (id) => document.getElementById(id)
        for (const id of ['a', 'b', 'scenes']) {
          const picks = by(id).querySelectorAll('button[aria-pressed=true]')
          if (picks.length !== 1) throw Error('wrong selection count')
          for (const b of by(id).children) {
            if (b.clientWidth < b.scrollWidth - 1 || b.clientHeight < 41)
              throw Error('clipped ' + b.textContent)
          }
        }
        if (by('left').src === by('right').src) throw Error('duplicate frame')
        if (by('left').getBoundingClientRect().width !== by('right').getBoundingClientRect().width)
          throw Error('zoom mismatch')
        for (const id of ['left', 'right']) {
          const img = by(id)
          if (img.naturalWidth < 850 || Math.abs(img.naturalWidth / img.naturalHeight - 48 / 29) > 0.003)
            throw Error('incorrect aspect')
        }
      })
      await page.waitForFunction(() =>
        ['left', 'right'].every(
          (id) =>
            document.getElementById(id + 'Size').textContent ===
            document.getElementById(id).naturalWidth +
              ' × ' +
              document.getElementById(id).naturalHeight +
              ' px',
        ),
      )
    }
    await page.goto(root)
    await check('xiyue-lite-cinema')
    await capture('xiyue')
    const slider = page.locator('#split')
    await slider.scrollIntoViewIfNeeded()
    const { x, y, width: w, height: h } = await page.locator('#frame').boundingBox()
    if (touch) {
      const cdp = await page.context().newCDPSession(page)
      for (let n = 0; n <= 7; n++)
        await cdp.send('Input.dispatchTouchEvent', {
          type: n ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: x + w * (0.5 + n * 0.045), y: y + 0.7 * h }],
        })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    } else {
      await slider.press('ArrowRight')
      assert.equal(await slider.inputValue(), '51')
      await page.mouse.click(x + 0.815 * w, y + 0.49 * h)
    }
    const split = Number(await slider.inputValue())
    assert(split >= 76 && split <= 87, 'slider ' + width + ' → ' + split)
    assert.equal(
      await page.locator('#frame').evaluate((m) => m.style.getPropertyValue('--split')),
      split + '%',
    )
    await press('#scenes [data-key=chaoge]')
    await press('#a [data-key=ultra]')
    await press('#b [data-key=sharp]')
    await check('chaoge-ultra-sharp')
    await press('#zoom')
    assert.equal(await page.getAttribute('#zoom', 'aria-pressed'), 'true')
    await press('#swap')
    await check('chaoge-sharp-ultra')
    await press('#a [data-key=ultra]')
    await check('chaoge-ultra-sharp')
    await press('#zoom')
    await press('#scenes [data-key=cannon]')
    await check('cannon-ultra-sharp')
    await page.reload()
    await check('cannon-ultra-sharp')
    await capture('cannon')
    for (const name of ['pair', 'platform']) {
      await press('#scenes [data-key=' + name + ']')
      await check(name + '-ultra-sharp')
    }
    await page.evaluate(() => {
      location.hash = '#bogus-lite-lite'
    })
    await check('xiyue-lite-cinema')
    assert.deepEqual(errors, [])
    console.log(
      'PASS',
      width,
      height,
      touch ? 'touch' : 'mouse',
      'camera and grade changes, split at',
      split,
      '%, zoom, swap and link',
    )
    await page.close()
  }
  console.log('PASS', checks.size, 'standalone WebP captures')
} finally {
  await browser.close()
}
