import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
const root = process.env.RAIL_HTML || fileURLToPath(new URL('../dist/Rail.html', import.meta.url))
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 1,
  offline: true,
})
const cdp = await page.context().newCDPSession(page)
const errs = []
page.on('pageerror', (e) => errs.push(e.message))
page.on('console', (e) => {
  if (e.type() === 'error') errs.push(e.text())
})
await page.route('**/*', (r) => {
  if (r.request().url() !== 'http://127.0.0.1/?inspect') {
    errs.push(r.request().url())
    return r.abort()
  }
  return r.fulfill({ path: root, contentType: 'text/html; charset=utf-8' })
})
const snapshot = () => page.evaluate(() => window.inspectGame())
const shot = async (tag) => {
  await page.waitForTimeout(420)
  await page.screenshot({ path: dir + '/' + tag + '.jpg', quality: 93 })
}
async function center(selector) {
  const box = await page
    .locator(selector + ':visible')
    .first()
    .boundingBox()
  const { width, height } = page.viewportSize()
  assert(
    box && box.x >= 0 && box.x + box.width <= width + 0.5 && box.y >= 0 && box.y + box.height <= height + 0.5,
    'outside screen: ' + selector + JSON.stringify(box),
  )
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}
const tap = async (sel) => {
  const { x, y } = await center(sel)
  await page.touchscreen.tap(x, y)
}
const ui = (a) => tap('[data-ui="' + a + '"]')
const act = (a) => tap('[data-act="' + a + '"]')
const touch = (type, points = []) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points })
const wait = async (expr) =>
  page.waitForFunction('(()=>{const s=window.inspectGame();return ' + expr + '})()', null, { timeout: 22000 })
async function rotate(width, height) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(360)
}
async function enterOldLine(label) {
  await ui('log-rail')
  await wait('s.panel==="log"')
  const open = page.locator('#sheet [data-ui="start-rail"]')
  await open.scrollIntoViewIfNeeded()
  assert.equal(await open.textContent(), label)
  await ui('start-rail')
}
try {
  await page.goto('http://127.0.0.1/?inspect')
  await shot('phone')
  await ui('help-rail')
  await ui('resume')
  await enterOldLine('旧线回忆')
  await wait('s.id==="rail"')
  await shot('phone-rail')
  for (let i = 0; i < 3; i++) await tap('[data-act^="loot"]')
  assert.equal((await snapshot()).team, 1)
  assert.equal((await snapshot()).loot, 0)
  await act('ice')
  assert.equal((await snapshot()).built, true)
  await act('crew')
  await wait('s.slotsOpen==="crew"')
  await act('job-0-2')
  await wait('s.jobs[0]===2')
  await shot('phone-crew')
  await tap('.rpDone')
  await wait('!s.slotsOpen')
  await rotate(844, 390)
  await shot('landscape-rail')
  await act('depart')
  await wait('s.phase==="run"&&s.enemies>0')
  await wait('s.shots>0&&s.train.shots>0')
  await act('auto')
  await wait('!s.auto')
  const aim = await center('[data-act="auto"]')
  await touch('touchStart', [aim])
  await wait('s.auto')
  const shock = await center('[data-act="shock"]')
  await touch('touchStart', [
    { ...aim, id: 0 },
    { ...shock, id: 1 },
  ])
  await touch('touchEnd')
  await wait('s.shock>0')
  await ui('pause')
  await wait('s.panel==="pause"')
  const paused = (await snapshot()).elapsed
  await rotate(390, 844)
  assert.equal((await snapshot()).elapsed, paused)
  await ui('menu')
  await rotate(320, 568)
  await shot('small-phone')
  await enterOldLine('继续旧线')
  await wait('s.id==="rail"&&s.loot===0&&s.jobs[0]===2')
  await ui('pause')
  await ui('confirm')
  await ui('restart')
  await wait('s.loot===3')
  await shot('small-rail')
  assert.equal(await page.locator('[data-act^="loot"]:visible').count(), 3)
  await center('[data-act^="loot"]')
  await center('[data-act="depart"]')
  await ui('pause')
  await ui('menu')
  await rotate(1024, 600)
  await shot('laptop')
  assert.deepEqual(errs, [])
  console.log('PASS phone, multitouch, rotation, pause, resume, mini and landscape')
} catch (e) {
  console.error(e, errs, await snapshot())
  await shot('touch-failure')
  process.exitCode = 1
} finally {
  await browser.close()
}
