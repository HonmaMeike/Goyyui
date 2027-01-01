// Use an unmodified, unpacked game from disk, including file:// origin
// rules. This complements the instrumented offline tests served by play.mjs.
import { chromium, firefox, webkit } from 'playwright'
import { offlineDocuments } from './offline-page.mjs'
import { pathToFileURL } from 'node:url'
import { readFile, mkdir, mkdtemp, rm } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { archiveFleet } from './journey-fixture.mjs'
import { intermission } from './infinity-field.mjs'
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
// Keep the default file-origin test on machines with local navigation.
// The opt-in loopback mode exercises the same ZIP where file: is disabled.
const loopback = process.argv.includes('--loopback')
const label = loopback ? 'isolated loopback' : 'local file://'
const entry = (name) =>
  loopback ? new URL(name, 'http://127.0.0.1/').href : pathToFileURL(join(dir, name)).href
const home = entry('Rail.html')
const manual = entry('试玩说明.html')
const docs = new Map(
  ['Rail.html', 'Crew-80.html', '试玩说明.html', 'Giants.html'].map((n) => [
    new URL(entry(n)).pathname,
    join(dir, n),
  ]),
)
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
const screen = async (name) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: join(d, 'direct-' + name + '.jpg'), quality: 91, animations: 'disabled' })
}
async function clean(width, height) {
  // WebKit's offline emulation can reject the very first file:// URL.
  // Block external protocols explicitly there, and fail on any attempt.
  const page = await browser.newPage({
    offline: !loopback && engine !== 'webkit',
    serviceWorkers: 'block',
    acceptDownloads: true,
    viewport: { width, height },
  })
  if (loopback) await offlineDocuments(page, docs, remote)
  else if (engine === 'webkit') {
    await page.route(/^https?:\/\//i, (route) => route.abort('internetdisconnected'))
  }
  await page.routeWebSocket(/^wss?:\/\//i, (socket) => {
    remote.push('WebSocket')
    return socket.close()
  })
  page.setDefaultTimeout(45000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => {
    if (loopback) return // offlineDocuments already rejects and records all non-document requests.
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
  execFileSync('unzip', [
    '-q',
    '-j',
    file,
    'Rail.html',
    'Crew-80.html',
    'Giants.html',
    'Railway.pdf',
    '试玩说明.html',
    '-d',
    dir,
  ])
  for (const page of ['Rail.html', 'Crew-80.html'])
    assert((await readFile(join(dir, page))).equals(await readFile(join('dist', page))))
  assert((await readFile(join(dir, 'Railway.pdf'))).equals(await readFile('docs/preview/revival-rails.pdf')))
  browser = await engines[engine].launch(options)
  note(engine + ' ' + browser.version() + ' ' + label + ' offline ZIP ' + hash)
  p = await clean(1132, 700)
  await p.goto(manual)
  const playLink = p.getByRole('link', { name: '开始游戏' })
  assert.equal(await playLink.getAttribute('href'), 'Rail.html')
  await p.setViewportSize({ width: 320, height: 568 })
  assert.equal(await p.locator('header').evaluate((el) => el.scrollWidth <= innerWidth), true)
  // Stay on the local file. The manual must survive arbitrary search text,
  // identify a table row and take us directly to the illustrated target.
  await p.evaluate(() => Promise.all([...document.images].map((image) => image.decode())))
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  assert.equal(await p.locator('.index a[href^="Giants.html#"]').count(), 6)
  assert.equal(await p.locator('.first a').count(), 9)
  for (const id of ['怎么接回旧港居民', '噬钟者怎么打']) {
    await p.locator('.first a[href="#' + id + '"]').click()
    await p.waitForFunction((section) => document.querySelector(':target')?.id === section, id)
    await p.locator('header a[href="#top"]').click()
  }
  await p.locator('.first a[href="#在站台拍一张合照"]').click()
  await p.waitForFunction(() => document.querySelector(':target')?.id === '在站台拍一张合照')
  await p.locator('header a[href="#top"]').click()
  await p.locator('.cover a[href="Crew-80.html#compare-13"]').click()
  await p.waitForURL('**/Crew-80.html#compare-13')
  await p.locator('dialog .cmExhibit.paired canvas').waitFor()
  assert.equal(await p.locator('.cmExhibitName b').innerText(), '汐月')
  await screen('xiyue')
  await p.goto(manual)
  note('PASS manual photography shortcut and Xiyue from the extracted 3D guide in ' + engine)
  const lookup = p.getByRole('searchbox', { name: '搜索手册' })
  assert.equal(await p.locator('.cover a[href="Railway.pdf"]').count(), 1)
  await lookup.fill('噬钟者怎么打')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#噬钟者怎么打')
  await lookup.fill('第一次岔道怎么选')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#第一次岔道怎么选')
  await lookup.fill('怎么找到永夜君王')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#怎么找到永夜君王')
  await lookup.fill('蚀日母体怎么打')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#蚀日母体怎么打')
  await lookup.fill('跳关')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#自由选关和战败再战')
  await lookup.fill('反应堆暴走')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#怎么迎战断轨巨神')
  await lookup.fill('工务车 精准开盾')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#工务车来了怎么开盾')
  await lookup.fill('重置存档')
  assert.match(await p.locator('#results').innerText(), /重置存档/)
  await lookup.fill('双重封锁 50%')
  assert.equal(await p.locator('#results a').first().getAttribute('href'), '#深渊复战与战利品')
  await lookup.press('Enter')
  await p.waitForFunction(() => document.querySelector(':target')?.id === '深渊复战与战利品')
  await p.locator('header a[href="#top"]').click()
  await lookup.fill('<img src="broken">')
  assert.equal(await p.locator('#results *').count(), 0)
  assert.match(await p.locator('#lookup [role="status"]').textContent(), /没找到/)
  await lookup.fill('巨兽 试拆')
  assert((await p.locator('#results a').count()) > 0)
  await p.locator('#lookup button').click()
  assert.equal(await lookup.inputValue(), '')
  await p.locator('details summary').first().click()
  assert((await p.locator('.contents a').count()) > 35)
  assert(
    await p.evaluate(() =>
      [...document.querySelectorAll('.contents a')].every((el) =>
        document.getElementById(el.getAttribute('href').slice(1)),
      ),
    ),
  )
  await p.locator('details summary').first().click()
  await screen('manual')
  await p.locator('.index a[href="Giants.html#maw"]').click()
  await p.waitForURL('**/Giants.html#maw')
  await p.waitForSelector('#targets button[aria-pressed=true]')
  assert.equal(await p.locator('#name').textContent(), '深渊吞轨者')
  await p.goto(manual)
  note(
    'PASS manual search, offline navigation, six illustrated giant links and the Maw deep link in ' + engine,
  )
  await p.locator('header a[href="Giants.html"]').click()
  await p.waitForURL('**/Giants.html')
  await p.waitForSelector('#targets button[aria-pressed=true]')
  await p.locator('#targets button').last().click()
  assert.equal(await p.locator('#name').textContent(), '终末审判者')
  await p.locator('#parts button').first().click()
  assert.equal(await p.locator('#hp').textContent(), '80%')
  assert.equal(await p.locator('#audio button').first().isDisabled(), true)
  await p.setViewportSize({ width: 1132, height: 700 })
  await screen('giants')
  await p.locator('.go').click()
  await p.waitForURL(home)
  await p.waitForSelector('[data-ui="st-storm"]')
  note('Opened the local giant viewer, broke one part and loaded Rail.html in ' + engine)
  await p.goto(manual)
  await playLink.click()
  await p.waitForURL(home)
  note('Opened the offline guide and game in ' + engine)
  const text = async (sel, re) => {
    const loc = p.locator(sel)
    assert.match(
      sel.startsWith('[data-ui=') ? await loc.getAttribute('aria-label') : await loc.innerText(),
      re,
    )
  }
  const net = '[data-ui="network"].st-dock'
  await p.waitForFunction(() => document.querySelector('#st-world')?.width > 320)
  assert(!(await p.locator('.st-still').count()))
  await text(net, /世界地图.*中央车站 · 1\/40/)
  await p.locator('.coachLayer[data-step="train"] .coachCard:visible').waitFor()
  await screen('station')
  await ck('[data-guide-act="menu"]')
  assert.equal(await p.locator('.coachList button').count(), 7)
  await ui('lesson-route')
  await ck('[data-guide-act="skip"]')
  await ui('stages')
  await p.locator('#fRoute').fill('25')
  await text('.vBoss', /首领/)
  assert(await p.locator('[data-f="pioneer"]').isEnabled())
  await screen('stage-preview')
  await ck('.fDialogTop [data-f="close"]')
  await text('[data-ui="stages"]', /第 1 关 · 最高通关 0/)
  await ui('st-tide')
  await ui('st-tideTab4')
  await text('.ixGo', /进入无尽挑战/)
  assert.equal(await p.locator('.ixPrizes li').count(), 6)
  await screen('infinity')
  await ui('st-tideTab0')
  for (let level = 1; level <= 5; level++) {
    await ui('st-tideLevel' + level)
    assert(await p.locator('[data-ui=st-tideGo]').isEnabled())
    await text('.tdRating', /本车秒伤.*建议/)
  }
  await text('.tdRating.tdRisk', /高危/)
  await ui('st-tideTab1')
  await ui('st-tideFoe6')
  assert.equal(await p.locator('.tdPoster h2').innerText(), '飞翼兽')
  assert.equal(await p.locator('.tdAlbum button').count(), 10)
  assert.equal(await p.locator('.tdTraits button').count(), 7)
  await screen('tide-dossier')
  await ui('st-tideTab2')
  assert.equal(await p.locator('.tdTactics li').count(), 5)
  await ui('st-close')
  note('PASS seven lessons, free stage preview, five unlocked threats, risk label and bestiary in ' + engine)
  await ui('works')
  await game('rrStart')
  await screen('table')
  await game('tieAuto')
  await game('rrLight')
  await p.locator('.rvMark.rvPlace0.rvOn').waitFor()
  await screen('yard')
  await game('rrBook')
  assert.equal(await p.locator('.rvTicket').count(), 5)
  await game('rrArt')
  await p.locator('.rvMural').waitFor()
  await screen('mural')
  await ck('.rvHead [data-f="close"]')
  await p.waitForSelector('[data-ui="st-storm"]')
  note('Restored the central station and opened the offline rail pass in ' + engine)
  await ui('st-storm')
  await text('.ct-hero h2', /裂地重装者/)
  await ui('st-giant5')
  assert(await p.locator('[data-ui=st-track5]').isDisabled())
  await ui('showroom-giant5')
  await text('.in-copy h3', /终末审判者/)
  await ck('[data-sample="warning0"]')
  await screen('arbiter')
  await ui('unview')
  await ui('st-vault')
  assert.equal(await p.locator('.ct-collection .ct-gem').count(), 6)
  const relic = await p
    .locator('.ct-collection .gem0')
    .evaluate((el) => getComputedStyle(el, '::before').backgroundImage.slice(0, 40))
  assert(relic.includes('data:image/webp'))
  await ui('st-close')
  note('PASS giant dispatch, inspection, six inline relics and return to depot in ' + engine)
  await ck('.st-controls [data-ui="st-work"]')
  await ui('showroom')
  await p.locator('.in-display canvas').waitFor({ state: 'visible' })
  await text('.in-copy h3', /星火号/)
  await ck('[data-sample="salvo"]')
  await p.waitForFunction(
    () =>
      !document.querySelector('#fx-main0').textContent.length ||
      /解码失败/.test(document.querySelector('.in-meter span').textContent),
  )
  await screen('salvo')
  const decoded = await p.evaluate(() => !document.querySelector('#fx-main0').textContent.length)
  await ck('[data-look="tab2"]')
  await ck('[data-look="pick13"]')
  await text('.in-copy h3', /锯刃发射器/)
  await ck('[data-sample="shot"]')
  await screen('saw')
  await ui('unview')
  note('Station inspection and weapon cards from file in ' + engine + ' • MP3 decoded ' + decoded)
  await ui('st-heads')
  assert.equal(await p.locator('.st-order button').count(), 8)
  assert.equal(await p.locator('.st-order button:disabled').count(), 7)
  await ui('st-close')
  note('Interactive offline station and eight engines in ' + engine)
  await ui('homeCar')
  await game('swapSeat')
  await game('cmBook', 0)
  await p.locator('.cmActor.painted canvas').waitFor({ state: 'visible', timeout: 45000 })
  await game('cmGreet')
  await game('cmGive')
  await game('cmRead')
  await screen('question')
  await game('cmChoice', 1)
  await text('.cmScript', /我来画个太阳/)
  await game('cmTab', 2)
  await game('cmLead')
  await text('.cmCombat', /撤下支援/)
  await screen('ability')
  await ck('.fDialogTop [data-f="close"]')
  await game('dmOpen')
  await game('dmTint', 1)
  await game('dmTool', 5)
  await game('dmCell', 4)
  await game('dmUndo')
  await game('dmRedo')
  await screen('layout')
  await game('dmSave')
  await p.reload()
  await text('[data-ui="homeCar"]', /车厢生活/)
  note('Gift, reply, companion support, seat switch, dorm layout and undo/redo from disk')
  await ck(net)
  await game('netRealm', 0)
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
  await p.locator('#fResult.nwArrival').waitFor({ state: 'visible', timeout: 265000 })
  await screen('rescue')
  await p.reload()
  await text(net, /世界地图.*幸存者都市 · 2\/40/)
  note('Offline signal preserved after reload, rescue choice and arrival at survivor city')
  await ck(net)
  await game('netRealm', 0)
  await game('htBoard')
  await game('htTactic', 1)
  await game('htStart')
  await game('htSpeed')
  note('Started a pursuit in ' + engine)
  await p.getByText('追猎成功', { exact: true }).waitFor({ state: 'visible', timeout: 360000 })
  await screen('win')
  await game('htGarage')
  await text('.rigSlots > b', /铁壁战车/)
  assert.equal(await p.locator('.rigSlots [aria-pressed="true"]').getAttribute('data-id'), '0')
  await game('rigPath', 2)
  await game('rigPart', 0)
  assert.equal(await p.locator('[data-f="rigPart"][data-id="0"]').getAttribute('aria-pressed'), 'true')
  await screen('part')
  await p.reload()
  assert.match(await p.locator(net).getAttribute('aria-label'), /1 \/ 6/)
  const f = await grab(),
    save = join(d, 'direct-save.json')
  await f.saveAs(save)
  note(
    label +
      ', offline victory with undamaged cargo, attachment installed, progress reloaded and backup downloaded',
  )
  const before = JSON.parse(await readFile(save, 'utf8')).fleet.run.data
  assert.equal(before.network.saved, 1)
  assert.equal(before.network.at, 1)
  assert.equal(before.format, 19)
  assert.deepEqual(before.works.yards[0].level, [1, 0, 0])
  assert.equal(before.home.crew[0].story, 2)
  assert(before.home.crew[0].worn)
  assert(before.home.crew[0].xp > 0)
  assert.equal(before.home.seats[0], 2)
  assert.equal(before.home.lead, 0)
  assert(before.home.auto)
  assert.equal(before.home.room.slots[4], 5)
  assert.equal(before.home.room.finish, 1)
  assert.equal(before.hunt.records[0].recovered, 1)
  assert.deepEqual(before.hunt.rigs['guard-0'], { route: 2, parts: 1 })
  await p.context().close()
  p = await clean(390, 844)
  await p.goto(home)
  await text(net, /世界地图.*中央车站 · 1\/40/)
  assert.match(await p.locator(net).getAttribute('aria-label'), /0 \/ 6/)
  await ui('log-rail')
  const [picker] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await picker.setFiles(save)
  await p.locator('[data-ui=restore-rail]').waitFor({ state: 'visible' })
  await screen('confirm')
  await ui('restore-rail')
  await p.locator('.saveStatus.confirmed').waitFor()
  await p.reload()
  assert.match(await p.locator(net).getAttribute('aria-label'), /1 \/ 6/)
  await text(net, /世界地图.*幸存者都市 · 2\/40/)
  const after = JSON.parse(await readFile(await (await grab()).path(), 'utf8')).fleet.run.data
  assert.deepEqual(after.tide, before.tide)
  assert.equal(after.works.priority, before.works.priority)
  assert.deepEqual(
    after.works.yards.map((y) => y.level),
    before.works.yards.map((y) => y.level),
  )
  assert(after.works.yards[0].elapsed >= before.works.yards[0].elapsed)
  for (const k of [
    'network',
    'hunt',
    'cars',
    'gear',
    'copies',
    'coins',
    'lab',
    'engineering',
    'home',
    'arena',
  ])
    assert.deepEqual(after[k], before[k], k)
  await p.goto(home)
  await ui('homeCar')
  await game('cmBook', 0)
  await game('cmRead')
  await text('.cmScript', /校徽/)
  await text('.cmAnswer', /在车尾挂失物牌/)
  await screen('reply')
  await p.goto(home)
  const arena = (id) => ck('[data-ar="' + id + '"]')
  await ui('boss')
  await arena('start')
  await arena('engage')
  await p.waitForFunction(() => parseInt(document.querySelector('#ar-timer')?.textContent) < 58, null, {
    timeout: 85000,
  })
  await screen('ring')
  await arena('pause')
  await arena('home')
  await p.locator('[data-ui="arena"]').waitFor({ state: 'visible' })
  await p.reload()
  assert.match(await p.locator('[data-ui="boss"]').innerText(), /续战/)
  await ui('boss')
  const lockedGarage = p.locator('[data-ar="garage:engine"]')
  assert((await lockedGarage.count()) > 0)
  for (const entry of await lockedGarage.all()) assert(await entry.isDisabled())
  await arena('start')
  await text('[data-ar="engage"]', /继续战斗/)
  await screen('resuming')
  note('PASS ring play, pause, save and resume after a file reload in ' + engine)
  await p.goto(manual)
  await p.getByRole('link', { name: '乘务图鉴', exact: true }).click()
  await p.waitForURL('**/Crew-80.html')
  await p
    .getByRole('heading', { name: /乘务图鉴/ })
    .first()
    .waitFor({ state: 'visible', timeout: 30000 })
  await p.locator('[data-by="gift"]').selectOption({ label: '发条小鸟' })
  await p.locator('[data-by="style"]').selectOption({ label: '蜂群齐射' })
  await p.locator('input[type="search"]').fill('萤石小扳手')
  await p.locator('#pages .fTile').click()
  await text('dialog .crewEntry', /失物箱里的太阳/)
  await text('dialog .crewEntry', /小蜂，归队！/)
  await screen('album')
  await p.locator('dialog [data-f="close"]').click()
  await p.locator('#select [data-f="reset"]').click()
  assert.equal(await p.locator('#pages .fTile').count(), 80)
  // Use a fresh install of the ZIP. The artwork, locomotives, score
  // and harbor must work before the player has visited any other game mode.
  await p.close()
  p = await clean(1220, 710)
  await p.goto(home, { timeout: 90000 })
  await ck('[data-guide-act="menu"]')
  await ui('lesson-route')
  await ck('[data-guide-act="skip"]')
  await ui('st-bell')
  await ui('st-bellForm')
  await ui('st-bellHead5')
  assert.equal(await p.locator('.brProfile h2').innerText(), '空中母舰')
  await ui('st-bellReplay')
  await p.waitForTimeout(2850)
  await screen('harbor-carrier')
  await ui('st-bellMain')
  await ui('st-bellGo')
  await p.locator('[data-br="pause"]').waitFor({ state: 'visible' })
  await p.waitForTimeout(2400)
  assert.match(await p.locator('.brRoot').innerText(), /越过海堤/)
  await screen('harbor-route')
  await ck('[data-br="pause"]')
  await ck('[data-br="guide"]')
  assert.match(await p.locator('.brRoot').innerText(), /海上行车手册/)
  await screen('harbor-manual')
  note('Opened the carrier, departed for the harbor and checked boss controls in ' + engine)
  // An independent player arrives at the third intermission using a normal saved run.
  // Only seed an empty profile. Subsequent navigation must use the save written by Rail.html.
  await p.close()
  p = await clean(1220, 710)
  const ixKey = 'goyyui.rail.fleet.progress'
  const archived = archiveFleet(intermission(3))
  // A new file:// document can have a new sessionStorage namespace.
  // Remove the fixture before playing, so a lost save can never be reseeded.
  const seed = await p.addInitScript(
    ({ key, data, target }) => {
      if (location.href === target && localStorage.getItem(key) === null) localStorage.setItem(key, data)
    },
    { key: ixKey, data: archived, target: home },
  )
  const ixResume = async () => {
    await ui('st-tide')
    await ui('st-tideTab4')
    await ui('st-tideEndless')
  }
  const hand = async () => {
    await p.locator('.ixCard').first().waitFor({ state: 'visible' })
    const cards = await p
      .locator('.ixCard')
      .evaluateAll((els) => els.map((el) => el.getAttribute('aria-label')))
    assert.equal(cards.length, 3)
    return cards
  }
  const persistedRoute = () =>
    p.evaluate((key) => JSON.parse(localStorage.getItem(key)).run.data.infinity.run.fate.route, ixKey)
  await p.goto(home, { timeout: 90000 })
  await seed.dispose()
  await ixResume()
  await p.locator('[data-ix="left"]').waitFor({ state: 'visible' })
  assert.equal(await p.locator('.ixRoute').count(), 2)
  await screen('junction')
  await p.locator('.ixRoute').filter({ hasText: '极寒冻土' }).click()
  const draft = await hand()
  assert.equal(await persistedRoute(), 'ice')
  await screen('frost')
  await ck('[data-ix="station"]')
  await p.locator('[data-ui="st-tide"]').first().waitFor({ state: 'visible' })
  assert.equal(await persistedRoute(), 'ice', 'Saved route changed on return to the station')
  await p.goto(home, { timeout: 90000 })
  assert.equal(await persistedRoute(), 'ice', 'Route not loaded from local storage on navigation')
  await ixResume()
  assert.deepEqual(await hand(), draft)
  assert.equal(await persistedRoute(), 'ice')
  await ck('[data-ix="report"]')
  await ck('[data-ix="log-tactics"]')
  await screen('record')
  await ck('[data-ix="back"]')
  assert.deepEqual(await hand(), draft)
  note('PASS offline junction, ice route, preserved hand on reload and tactics report in ' + engine)
  assert.deepEqual(remote, [])
  assert.deepEqual(errors, [])
  note(
    'PASS standalone ' +
      label +
      ' from guide to dorm, journal, support, auto fight, salvage AP, module, cold reload, JSON across contexts, 80-person album, support and gift filters. No external requests or page errors.',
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
