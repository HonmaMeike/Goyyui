import { chromium } from 'playwright'
import { existsSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
try {
  const page = await browser.newPage({ viewport: { width: 728, height: 522 }, offline: true, hasTouch: true })
  const errors = []
  page.setDefaultTimeout(60000)
  page.on('pageerror', (e) => {
    errors.push(String(e))
    console.log(e.message.slice(0, 186))
  })
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 160))
    }
  })
  page.on('dialog', async (d) => {
    errors.push(d.message())
    await d.dismiss()
  })
  page.on('request', (r) => {
    if (/^https?:/.test(r.url())) errors.push('Unexpected network ' + r.url())
  })
  await page.evaluate(() => {
    window.voices = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      const a = this.buffer,
        ch = a.numberOfChannels,
        data = a.getChannelData(0),
        rate = a.sampleRate
      const offset = Math.floor((args[1] || 0) * rate)
      const end = Math.min(data.length, offset + Math.floor((args[2] || a.duration) * rate))
      let peak = 0
      for (let k = offset; k < end; k += 9) peak = Math.max(peak, Math.abs(data[k]))
      window.voices.push({ channels: ch, rate, peak })
      return start.apply(this, args)
    }
    window.regions = new Set()
    const proto = WebGL2RenderingContext.prototype
    const viewport = proto.viewport
    const now = new WeakMap()
    proto.viewport = function (...args) {
      now.set(this, args.slice(0, 2).join('-'))
      return viewport.apply(this, args)
    }
    for (const key of ['drawElements', 'drawArrays']) {
      const draw = proto[key]
      proto[key] = function (...args) {
        window.regions.add(now.get(this))
        return draw.apply(this, args)
      }
    }
  })
  await page.setContent(readFileSync(new URL('../dist/Rail-Compare.html', import.meta.url), 'utf8'), {
    timeout: 90000,
  })
  await page.waitForSelector('#strip button')
  assert.deepEqual(errors, [])
  await page.locator('.listen').first().tap()
  await page.waitForFunction(() => window.voices.length >= 3)
  await page.keyboard.press('Escape')
  if (!process.argv.includes('--layout')) {
    for (const tab of [0, 1, 2, 3]) {
      const count = [8, 18, 16, 17][tab]
      await page.locator('#tabs button').nth(tab).click()
      assert.equal(await page.locator('#strip button').count(), count)
      const data = await page.evaluate(async (count) => {
        const buttons = [...document.querySelectorAll('#strip button')],
          sounds = [...document.querySelectorAll('.listen')]
        const tick = () => new Promise((r) => requestAnimationFrame(() => r()))
        const tested = []
        for (let k = 0; k < count; k++) {
          window.regions.clear()
          buttons[k].click()
          await tick()
          await tick()
          if (window.regions.size < 2) throw Error(buttons[k].textContent + ' missing old or new model')
          for (const n of [0, 1]) {
            const length = window.voices.length
            sounds[n].click()
            const start = performance.now()
            while (window.voices.length === length) {
              if (performance.now() - start > 6000)
                throw Error(buttons[k].textContent + ' missing sound ' + n)
              await tick()
            }
            const samples = window.voices.slice(length)
            if (samples.some((v) => v.channels !== n + 1 || !(v.peak > 0.0001 && v.peak <= 1)))
              throw Error('mistuned: ' + JSON.stringify(samples))
          }
          tested.push(buttons[k].textContent)
        }
        return tested
      }, count)
      console.log('PASS dual rendered + audible', tab, data.length, data.at(-1))
      assert.deepEqual(errors, [])
    }
    await page.locator('#tabs button').first().click()
    await page.locator('#items').selectOption('0')
    for (const phase of ['wind', 'launch', 'impact']) {
      await page.locator('#phase').selectOption(phase)
      const offset = await page.evaluate(() => voices.length)
      await page.locator('#sequence').click()
      await page.waitForFunction((n) => voices.length >= n + 2, offset)
      await page.waitForFunction(() => !document.querySelector('.listen.playing'))
      assert.deepEqual(await page.evaluate((n) => voices.slice(n).map((v) => v.channels), offset), [1, 2])
    }
    console.log('PASS staged firing A/B')
  }
  await page.locator('#phase').selectOption('full')
  await page.locator('#items').selectOption('0')
  await page.keyboard.press('Escape')
  await page.locator('canvas').focus()
  const canvas = page.locator('canvas')
  const view = await canvas.boundingBox()
  const tool = page.locator('#run')
  await tool.click()
  assert.equal(await tool.getAttribute('aria-pressed'), 'true')
  await tool.click()
  await page.mouse.move(view.x + view.width * 0.26, view.y + view.height * 0.48)
  await page.mouse.down()
  await page.mouse.move(view.x + view.width * 0.5, view.y + view.height * 0.5, { steps: 4 })
  await page.mouse.up()
  await page.mouse.wheel(0, -220)
  await page.locator('#reset').click()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#items').inputValue(), '1')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('b')
  await page.waitForSelector('.listen.playing')
  await page.evaluate(() => dispatchEvent(new Event('blur')))
  assert.equal(await page.locator('.listen.playing').count(), 0)
  await page.locator('#info').click()
  await page.locator('#about[open]').waitFor()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('#about').isVisible(), false)
  for (const [width, height] of [
    [320, 568],
    [360, 640],
    [375, 667],
    [390, 844],
    [414, 896],
    [448, 320],
    [460, 320],
    [568, 320],
    [696, 375],
    [844, 390],
    [640, 498],
    [640, 530],
    [672, 960],
    [701, 528],
    [722, 540],
    [768, 1024],
    [900, 682],
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const bounds = await page.evaluate(async () => {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      const outside = Array.from(document.querySelectorAll('button,select,input'))
        .filter(
          (el) =>
            el.offsetWidth &&
            !el.closest('#strip') &&
            (el.getBoundingClientRect().left < -1 || el.getBoundingClientRect().right > innerWidth + 1),
        )
        .map((el) => el.id || el.textContent)
      return [
        document.documentElement.scrollWidth,
        document.documentElement.scrollHeight,
        Math.round(document.querySelector('.tools').getBoundingClientRect().bottom),
        outside,
      ]
    })
    console.log('size', width, height, JSON.stringify(bounds))
    assert(bounds[0] <= width + 1 && !bounds[3].length)
    assert(bounds[2] <= height + 1, 'Controls below screen at ' + width + ' × ' + height)
  }
  assert.deepEqual(errors, [])
  console.log('PASS framing, interactions, silence on blur, 21 sizes, no network')
} finally {
  await browser.close()
}
