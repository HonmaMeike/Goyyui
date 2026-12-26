// Round-trip real progress through a closed browser, a download and a fresh
// profile. No test hooks mutate game state and all responses are the shipped files.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, mkdir, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'

const dir = process.env.PLAY_OUTPUT || 'playtest-output'
const base = process.env.PLAY_DIST || 'dist'
const id = 'rail',
  edition = 'Rail'
await mkdir(dir, { recursive: true })
const profile = await mkdtemp(join(tmpdir(), 'goyyui-play-'))
const errors = []
let file
let page, browser
const state = () => page.evaluate(() => window.inspectGame())
const shot = async (name) => {
  await page.waitForTimeout(240)
  return page.screenshot({ path: resolve(dir, 'save-' + name + '.jpg'), quality: 92 })
}
const click = (name) => page.locator('[data-ui="' + name + '"]:visible:not([inert] *)').click()
const key = (k) => page.keyboard.press(k)
const wait = (expr) => page.waitForFunction('(()=>{const s=window.inspectGame();return ' + expr + '})()')
const start = async (edition, persist = false, blockStorage = false) => {
  await browser?.close()
  const args = {
    executablePath:
      process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
    args: ['--enable-unsafe-swiftshader'],
  }
  const ctx = { viewport: { width: 1024, height: 600 }, acceptDownloads: true, offline: true }
  if (persist) {
    browser = await chromium.launchPersistentContext(profile, { ...args, ...ctx })
    page = browser.pages()[0] || (await browser.newPage())
  } else {
    browser = await chromium.launch(args)
    page = await browser.newPage(ctx)
  }
  page.setDefaultTimeout(18000)
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  if (blockStorage)
    await page.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('not supported', 'SecurityError')
        },
      })
    })
  await page.route('**/*', (r) => {
    if (r.request().url() === 'http://127.0.0.1/?inspect')
      return r.fulfill({ path: resolve(base, edition + '.html'), contentType: 'text/html;charset=utf-8' })
    errors.push('extra resource ' + r.request().url().slice(0, 50))
    return r.abort()
  })
  await page.goto('http://127.0.0.1/?inspect')
  assert.equal(await page.locator('.cover').count(), 1)
}
async function verify(id, data) {
  await wait('s.phase==="stop"')
  const s = await state()
  assert(!s.captureFailed)

  assert.equal(s.phase, 'stop')
  assert.equal(s.loot, 0)
  assert.deepEqual(s.jobs, data.state.jobs)
  assert.deepEqual(s.cars, data.state.cars)
  assert.deepEqual(s.scrap, data.state.scrap)
  assert.equal(s.team, 1)
}
async function upload(id, buffer) {
  const chooser = page.waitForEvent('filechooser')
  await click('import-' + id)
  await (await chooser).setFiles({ name: 'checkpoint.json', mimeType: 'application/json', buffer })
}
async function exportRun(id) {
  const event = page.waitForEvent('download')
  await click('export-' + id)
  const download = await event
  assert(download.suggestedFilename().includes(id))
  const data = await readFile(await download.path())
  assert.equal(JSON.parse(data).game, id)
  return data
}
async function exercise(id) {
  await click('log-' + id)
  await click('start-' + id)
  await wait('s.id==="' + id + '"')

  for (const k of ['f', 'f', 'f', '2', 'c', '1', 'c', 'Enter']) await key(k)
  await wait('s.phase==="run"&&s.enemies>0')
  await key('Escape')
  await wait('s.panel==="pause"')
  const s = await state()
  assert(!s.captureFailed && s.saves[id].label)
  await shot('pause-' + id)
  file = await exportRun(id)
  await click('menu')
  await click('log-' + id)
  assert.equal(await page.locator('[data-ui="start-' + id + '"]').textContent(), '继续旧线')
}
try {
  {
    await start(edition, true)
    await exercise(id)
    await start(edition, true)
    await click('log-' + id)
    await click('start-' + id)
    const { run } = JSON.parse(file)
    await verify(id, run.data)
    await click('pause')
    await click('menu')
    console.log('PASS persistent profile ' + id, run.label, run.detail)
  }
  await shot('home')
  {
    await start(edition)
    await click('log-' + id)
    await upload(id, Buffer.from('{"version":1, "game": "' + id + '", "run": "<bad>"}'))
    await page.getByText(/无法读取这个文件/).waitFor()
    const unrelated = Buffer.from(JSON.stringify({ ...JSON.parse(file), game: 'other' }))
    await upload(id, unrelated)
    await page.getByText(/属于另一款游戏/).waitFor()
    await upload(id, file)
    await wait('s.panel==="import"')
    await key('Escape')
    await wait('s.panel==="log"')
    assert.equal((await state()).saves[id].label, undefined)
    await upload(id, file)
    await click('accept-' + id)
    await wait('s.panel==="log"')
    await shot('imported-' + id)
    await click('inspect-1')
    assert.equal(await page.locator('[data-ui="inspect-1"]').getAttribute('aria-pressed'), 'true')
    await click('start-' + id)
    await verify(id, JSON.parse(file).run.data)
    await click('pause')
    await click('menu')
    await click('log-' + id)
    await click('new-' + id)
    await key('Escape')
    await wait('s.panel==="log"')
    assert((await state()).saves[id].label)
    await click('new-' + id)
    await click('fresh-' + id)
    await wait('s.loot===3&&s.team===0')
    console.log('PASS file export/import, invalid file, cancel & new game ' + id)
  }
  await start(edition, false, true)
  await click('log-' + id)
  await click('start-' + id)
  await click('pause')
  assert.match((await state()).saves[id].issue, /关闭前请导出/)
  await exportRun(id)
  await click('menu')
  assert((await state()).saves[id].label)
  console.log('PASS local only and portable backup')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors, await state().catch(() => null))
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser?.close()
  await rm(profile, { recursive: true, force: true })
}
