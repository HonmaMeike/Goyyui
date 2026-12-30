// Open the distributable without the inspection interface, with all external requests denied.
import { chromium } from 'playwright'
import { offlineDocuments } from './offline-page.mjs'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const fromDisk = process.argv.includes('--file')
const page = await browser.newPage({
  offline: fromDisk,
  serviceWorkers: 'block',
  viewport: { width: 1280, height: 720 },
  hasTouch: true,
})
page.setDefaultTimeout(7500)
const errors = []
page.on('pageerror', (err) => errors.push(err.message))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const root = process.env.RAIL_HTML || fileURLToPath(new URL('../dist/Rail.html', import.meta.url))
const url = fromDisk ? pathToFileURL(root).href : 'http://127.0.0.1/'
// Read the same uninstrumented release as archive-play. Passing this file
// through route.fulfill would exceed Chromium's DevTools message limit.
if (fromDisk) {
  await page.route(/^https?:\/\//i, (route) => {
    errors.push(route.request().url().slice(0, 100))
    return route.abort('internetdisconnected')
  })
} else {
  await offlineDocuments(page, new Map([['/', root]]), errors)
}
await page.routeWebSocket(/^wss?:\/\//i, (socket) => {
  errors.push('WebSocket')
  return socket.close()
})
const shot = (name) => page.screenshot({ path: dir + '/faces-' + name + '.jpg', quality: 94 })
const key = (k) => page.keyboard.press(k)
const tap = (sel) =>
  page
    .locator(sel + ':visible:not([inert] *)')
    .first()
    .tap()
const ui = (k) => tap('[data-ui="' + k + '"]')
const gallery = page.locator('#portraitGallery')
async function checkPortrait(index) {
  const expected = ['乔禾', '程野', '白榆'][index]
  const displayed = await gallery.evaluate((box) => {
    const print = box.querySelector('.portraitPrint .radioFace')
    const style = getComputedStyle(print)
    return {
      name: box.querySelector('.portraitData h2').firstChild.textContent.trim(),
      selected: box.querySelector('button[aria-pressed=true]').getAttribute('aria-label'),
      column: style.backgroundPositionX,
      size: style.backgroundSize,
      inline: style.backgroundImage.includes('data:image/webp;base64,'),
    }
  })
  assert.deepEqual(displayed, {
    name: expected,
    selected: expected,
    column: index * 50 + '%',
    size: '300% 100%',
    inline: true,
  })
}
const sizes = [
  [320, 568],
  [390, 844],
  [568, 320],
  [844, 390],
  [768, 1024],
  [1080, 660],
  [1440, 900],
]
async function swipeLeft() {
  const cdp = await page.context().newCDPSession(page)
  const { x, y, width, height } = await page.locator('.portraitPrint').boundingBox()
  for (const [i, t] of [0.85, 0.61, 0.41, 0.13].entries()) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: i === 0 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x: x + width * t, y: y + height * 0.4, id: 1 }],
    })
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await cdp.detach()
}
const fit = async (selector) => {
  const dims = await page
    .locator(selector)
    .evaluate((el) => [el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight])
  assert(dims[0] + 1 >= dims[1] && dims[2] + 1 >= dims[3], selector + ': ' + dims.join('/'))
}
try {
  await page.goto(url)
  await page.context().setOffline(true)
  assert.equal(await page.evaluate(() => navigator.onLine), false)
  assert.equal(await page.evaluate(() => typeof window.inspectGame), 'undefined')
  for (const [i, [width, height]] of sizes.entries()) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await shot('home-' + width)
    await ui('portrait-' + (i % 3))
    await gallery.waitFor()
    await checkPortrait(i % 3)
    await swipeLeft()
    await checkPortrait((i + 1) % 3)
    await ui('fold')
    await gallery.waitFor({ state: 'hidden' })
  }
  await page.setViewportSize({ width: 568, height: 320 })
  await ui('log-rail')
  await ui('sprint')
  await page
    .locator('#veil')
    .evaluate((el) => Promise.all(el.getAnimations().map((anim) => anim.finished)).then(() => true))
  await fit('#sheet')
  await shot('sprint-short')
  await ui('portrait-1')
  await gallery.waitFor()
  await checkPortrait(1)
  await key('ArrowRight')
  await checkPortrait(2)
  await ui('after')
  await checkPortrait(0)
  await ui('before')
  await checkPortrait(2)
  await tap('#portraitGallery [data-ui="portrait-1"]')
  await checkPortrait(1)
  await key('Escape')
  await gallery.waitFor({ state: 'hidden' })
  await page.setViewportSize({ width: 380, height: 460 })
  await fit('#sheet')
  await ui('resume')
  await ui('log-rail')
  await ui('start-rail')
  await page.locator('#radioBadge').waitFor()
  for (const [i, [width, height]] of sizes.entries()) {
    await page.setViewportSize({ width, height })
    await tap('#radioBadge')
    await page.waitForTimeout(210)
    assert(!(await gallery.isVisible()), 'tap on radio opened gallery')
    await shot('radio-' + width)
    await fit('.rpSheet')
    const who = i % 3
    await ui('portrait-' + who)
    await gallery.waitFor()
    await shot('gallery-' + width)
    await fit('#portraitGallery')
    await checkPortrait(who)
    const rect = await page.locator('.portraitPrint .radioFace').boundingBox()
    assert(Math.abs(rect.width * 2 - rect.height) < 2, 'full illustration cropped ' + JSON.stringify(rect))
    await ui('fold')
    await gallery.waitFor({ state: 'hidden' })
    await tap('.rpDone')
  }
  await tap('[data-act="depart"]')
  await page.locator('#distress.ready').waitFor({ timeout: 26000 })
  await shot('green')
  assert.deepEqual(errors, [])
  console.log('PASS offline build, chibi gallery, swipe, full portraits, radio and timing cue')
} catch (error) {
  console.error(error, errors)
  await shot('failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
