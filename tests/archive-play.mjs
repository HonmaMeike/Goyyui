// Use an unmodified, unpacked game from disk, including file:// origin
// rules. This complements the instrumented offline tests served by play.mjs.
import { chromium, firefox, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
const engine = process.argv[2] || 'chromium'
const engines = { chromium, firefox, webkit }
assert(Object.hasOwn(engines, engine), 'Use chromium, firefox or webkit')
const name = 'Last-Train-' + version + '-Play.zip'
const file = join('dist', name)
const hash = createHash('sha256')
  .update(await readFile(file))
  .digest('hex')
assert.deepEqual((await readFile(file + '.sha256', 'utf8')).trim().split(/\s+/), [hash, name])
const d = process.env.PLAY_OUTPUT || join('playtest-output', 'archive-' + engine)
await mkdir(d, { recursive: true })
const dir = await mkdtemp(join(tmpdir(), 'rail-local-'))
const home = pathToFileURL(join(dir, 'Rail.html')).href
const options = { headless: !process.env.RAIL_HEADED }
if (engine === 'chromium') {
  options.executablePath =
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  options.args = ['--enable-unsafe-swiftshader']
}
const note = (s) => console.log((process.env.GITHUB_ACTIONS ? '::notice::' : '') + s)
let browser
const remote = [],
  errors = []
let p
const ck = (sel) =>
  p
    .locator(sel + ':visible')
    .first()
    .click({ timeout: 45000 })
const ui = (name) => ck('[data-ui="' + name + '"]')
const game = (name, n) => ck('[data-f="' + name + '"]' + (n === undefined ? '' : '[data-id="' + n + '"]'))
const screen = async (name) => p.screenshot({ path: join(d, 'direct-' + name + '.jpg'), quality: 91 })
async function clean(width, height) {
  // WebKit's offline emulation can reject the very first file:// URL.
  // Block external protocols explicitly there, and fail on any attempt.
  const page = await browser.newPage({
    offline: engine !== 'webkit',
    acceptDownloads: true,
    viewport: { width, height },
  })
  if (engine === 'webkit') {
    await page.route(/^https?:\/\//i, (route) => route.abort('internetdisconnected'))
    await page.routeWebSocket(/^wss?:\/\//i, (socket) => {
      remote.push('WebSocket')
      return socket.close()
    })
  }
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (/^https?:/i.test(r.url())) remote.push(r.url().slice(0, 96))
  })
  return page
}
async function grab() {
  await ui('log-rail')
  const [download] = await Promise.all([p.waitForEvent('download'), ui('backup')])
  assert.match(download.suggestedFilename(), /^Goyyui-rail\.backup-\d+\.json$/)
  return download
}
try {
  execFileSync('unzip', ['-q', '-j', file, 'Rail.html', 'Crew-80.html', '试玩说明.html', '-d', dir])
  for (const page of ['Rail.html', 'Crew-80.html'])
    assert((await readFile(join(dir, page))).equals(await readFile(join('dist', page))))
  browser = await engines[engine].launch(options)
  note(engine + ' ' + browser.version() + ' offline ZIP ' + hash)
  p = await clean(1132, 700)
  await p.goto(pathToFileURL(join(dir, '试玩说明.html')).href)
  await p.getByRole('link', { name: '开始游戏' }).click()
  await p.waitForURL(home)
  note('Opened the offline guide and game in ' + engine)
  const text = async (sel, re) => assert.match(await p.locator(sel).innerText(), re)
  const net = '[data-ui="network"]'
  await ui('network')
  await game('netStation', 1)
  await game('netGo')
  await p.locator('[data-f=netReply][data-id="1"]').waitFor({ state: 'visible', timeout: 85000 })
  await screen('radio')
  await text('.nwRadio', /牵引救援/)
  await p.reload()
  note('Reload after radio • ' + (await p.locator(net).innerText()).slice(0, 60))
  await ui('fleet')
  await p.locator('[data-f=netReply][data-id="1"]').waitFor({ state: 'visible', timeout: 85000 })
  await game('netReply', 1)
  await game('speed')
  await p.locator('#fResult.nwArrival').waitFor({ state: 'visible', timeout: 125000 })
  await screen('rescue')
  await p.reload()
  await text(net, /幸存者都市 · 2\/8/)
  note('Offline signal preserved after reload, rescue choice and arrival at survivor city')
  await ui('hunt')
  await game('htTactic', 1)
  await game('htStart')
  await game('htSpeed')
  note('Started a pursuit in ' + engine)
  await p.getByText('追猎成功', { exact: true }).waitFor({ state: 'visible', timeout: 270000 })
  await screen('win')
  await game('htGarage')
  await game('rigPath', 2)
  await game('rigPart', 0)
  await screen('part')
  await p.reload()
  assert.match(await p.locator('[data-ui="hunt"]').innerText(), /1 \/ 6/)
  const f = await grab(),
    save = join(d, 'direct-save.json')
  await f.saveAs(save)
  note(
    'Local file mode, offline victory with undamaged cargo, attachment installed, progress reloaded and backup downloaded',
  )
  const before = JSON.parse(await readFile(save, 'utf8')).fleet.run.data
  assert.equal(before.network.saved, 1)
  assert.equal(before.network.at, 1)
  assert.equal(before.format, 8)
  assert.equal(before.hunt.records[0].recovered, 1)
  assert.deepEqual(before.hunt.rigs['engine-0'], { route: 2, parts: 1 })
  await p.context().close()
  p = await clean(390, 844)
  await p.goto(home)
  assert.match(await p.locator('[data-ui="hunt"]').innerText(), /0 \/ 6/)
  await ui('log-rail')
  const [picker] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await picker.setFiles(save)
  await p.locator('[data-ui=restore-rail]').waitFor({ state: 'visible' })
  await screen('confirm')
  await ui('restore-rail')
  await p.locator('.saveStatus.confirmed').waitFor()
  await p.reload()
  assert.match(await p.locator('[data-ui="hunt"]').innerText(), /1 \/ 6/)
  await text(net, /幸存者都市 · 2\/8/)
  const after = JSON.parse(await readFile(await (await grab()).path(), 'utf8')).fleet.run.data
  for (const k of ['network', 'hunt', 'cars', 'gear', 'copies', 'coins', 'lab', 'engineering'])
    assert.deepEqual(after[k], before[k], k)
  await p.goto(pathToFileURL(join(dir, '试玩说明.html')).href)
  await p.getByRole('link', { name: '乘务图鉴', exact: true }).click()
  await p.waitForURL('**/Crew-80.html')
  await p
    .getByRole('heading', { name: /乘务图鉴/ })
    .first()
    .waitFor({ state: 'visible', timeout: 30000 })
  assert.deepEqual(remote, [])
  assert.deepEqual(errors, [])
  note(
    'PASS standalone file:// from guide to auto fight, salvage AP, module, cold reload, JSON across contexts, 80-person album. No HTTP(S) or page errors.',
  )
} catch (e) {
  const detail = [e.message.slice(0, 350), ...errors.slice(0, 3)].join(' • ').replaceAll('\n', ' ')
  console.error((process.env.GITHUB_ACTIONS ? '::error::' : '') + detail)
  if (p && !p.isClosed()) {
    await screen('error')
    note('Last screen • ' + (await p.locator('body').innerText()).replaceAll('\n', ' ').slice(0, 215))
  }
  throw e
} finally {
  await browser?.close()
  await rm(dir, { recursive: true, force: true })
}
