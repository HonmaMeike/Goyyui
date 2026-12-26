// Real legacy files and inputs only. Exercise failure, one-handed recovery,
// pausing, a reload mid-rescue, and the station after a missed signal.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
const root = process.env.RAIL_HTML || fileURLToPath(new URL('../dist/Rail.html', import.meta.url))
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ offline: true, viewport: { width: 1280, height: 720 } })
const errors = []
page.on('pageerror', (e) => errors.push(String(e.stack)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
const url = 'http://127.0.0.1/?inspect'
await page.route('**/*', (r) => {
  if (r.request().url() === url) return r.fulfill({ path: root, contentType: 'text/html; charset=utf-8' })
  errors.push(r.request().url().slice(0, 100))
  return r.abort()
})
const view = () => page.evaluate(() => window.inspectGame())
const key = (k) => page.keyboard.press(k)
// Starting a legacy run or returning to the depot replaces the WebGL
// scene. Let Playwright finish the input after shader compilation.
const click = (a) =>
  page
    .locator('[data-ui="' + a + '"]:visible:not([inert] *)')
    .click({ timeout: ['start-rail', 'menu', 'accept-rail'].includes(a) ? 45000 : 16000 })
const snap = (name) => page.screenshot({ path: dir + '/contact-' + name + '.jpg', quality: 94 })
const wait = async (expr) =>
  page.waitForFunction('(()=>{ const s=window.inspectGame(); return ' + expr + '})()', null, {
    timeout: 55000,
  })
async function load(file) {
  const path = new URL('./fixtures/' + file, import.meta.url)
  const { run } = JSON.parse(await readFile(path, 'utf8'))
  await wait('s.depot?.failed || s.depot?.view?.draws > 0')
  await click('log-rail')
  const ask = page.waitForEvent('filechooser')
  await click('import-rail')
  await (await ask).setFiles(fileURLToPath(path))
  await wait('s.panel==="import"')
  await click('accept-rail')
  await click('start-rail')
  await wait('s.phase==="stop"')
  const current = await view()
  for (const [k, v] of Object.entries(run.data.state)) assert.deepEqual(current[k], v, k)
  assert.deepEqual(current.escorts, [])
  assert(!current.captureFailed)
  return current
}

const sizes = [
  [320, 568],
  [390, 844],
  [568, 320],
  [667, 375],
  [844, 390],
  [1024, 600],
  [1280, 720],
]
async function size(width, height) {
  await page.setViewportSize({ width, height })
  await page.waitForTimeout(200)
}
async function checkButtons(selectors) {
  const issues = await page.evaluate((selectors) => {
    const issues = []
    const buttons = Array.from(document.querySelectorAll(selectors)).filter(
      (el) => el.offsetWidth && getComputedStyle(el).visibility !== 'hidden',
    )
    for (const a of buttons) {
      const r = a.getBoundingClientRect()
      const name = a.dataset.act || a.id || a.className
      if (r.x < -0.8 || r.y < -0.8 || r.right > innerWidth + 0.8 || r.bottom > innerHeight + 0.8)
        issues.push('off screen: ' + name)
      for (const b of buttons.slice(buttons.indexOf(a) + 1)) {
        const s = b.getBoundingClientRect()
        if (
          Math.min(r.right, s.right) - Math.max(r.left, s.left) > 2 &&
          Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 2
        )
          issues.push('touch overlap: ' + name + ' / ' + (b.dataset.act || b.id || b.className))
      }
    }
    return issues
  }, selectors)
  assert.deepEqual(issues, [], JSON.stringify(page.viewportSize()) + ' ' + issues.join(', '))
}

try {
  await page.goto(url)
  await load('rail-0.2-final.json')
  for (const [w, h] of sizes) {
    await size(w, h)
    await snap('final-' + w)
    await checkButtons('#hud button,#corner,.railhp')
    await key('v')
    await wait('s.slotsOpen==="radio"')
    await snap('radio-' + w)
    await checkButtons('.rpDone,.rpClose')
    await key('v')
  }
  await click('pause')
  await click('menu')
  const start = await load('rail-0.2.json')
  await key('Enter')
  await page.keyboard.down('Space')
  await wait('s.rescue?.phase==="aim"')
  await key('f')
  await key('f')
  await snap('miss')
  assert.equal((await view()).rescue.errors, 1)
  await key('Escape')
  await page.keyboard.up('Space')
  await wait('s.panel==="pause"')
  const frozen = await view()
  await page.waitForTimeout(490)
  assert.deepEqual((await view()).rescue, frozen.rescue)
  await click('resume')
  await page.keyboard.down('Space')
  await wait('s.rescue?.inside')
  await key('f')
  await wait('s.rescue?.phase==="transfer"')
  await key('f')
  await wait('s.rescue?.phase==="aboard"')
  assert.deepEqual((await view()).escorts, ['kite'])
  await page.keyboard.up('Space')
  await click('pause')
  const event = page.waitForEvent('download')
  await click('export-rail')
  const archive = JSON.parse(await readFile(await (await event).path(), 'utf8'))
  assert.equal(archive.version, 2)
  assert.equal(archive.run.data.version, 3)
  assert.deepEqual(archive.run.data.state.escorts, [])
  await page.reload({ timeout: 65000 })
  await wait('s.depot?.failed || s.depot?.view?.draws > 0')
  await click('log-rail')
  await click('start-rail')
  await wait('s.phase==="stop"')
  const reloaded = await view()
  for (const k of ['seed', 'jobs', 'cars', 'scrap', 'team', 'escorts', 'loot', 'hp'])
    assert.deepEqual(reloaded[k], start[k])
  await key('Enter')
  await page.keyboard.down('Space')
  await wait('s.rescue?.phase==="aim"')
  for (const [w, h] of sizes) {
    await size(w, h)
    await checkButtons('#distress,#corner,.railhp,#fight button')
    await snap('aim-' + w)
  }
  await wait('s.rescue?.phase==="lost"')
  await snap('lost')
  await wait('s.barrage>0')
  await key('q')
  await wait('s.panel==="choice"')
  await page.keyboard.up('Space')
  const next = await view()
  assert.equal(next.stage, 1)
  assert.deepEqual(next.escorts, [])
  await click('choice-0')
  await key('v')
  assert.equal(await page.locator('.radioFiles .missed').count(), 1)
  await snap('next')
  assert.deepEqual(errors, [])
  console.log('PASS 0.2 file migration, radio layout, miss, pause, recovery, reload and missed-call arrival')
} catch (err) {
  await snap('failure').catch(() => {})
  console.error(err, errors)
  process.exitCode = 1
} finally {
  await browser.close()
}
