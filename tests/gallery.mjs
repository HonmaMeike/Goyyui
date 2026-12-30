// Only serve files from the extracted release album on an ephemeral loopback
// port. Chromium hands file downloads to the browser outside the page route.
import { chromium } from 'playwright'
import { createHash } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { existsSync, createReadStream } from 'node:fs'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { pipeline } from 'node:stream'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'
import { passengers } from '../src/fleetCast.js'
import { artFrame } from '../src/fleetCards.js'

assert(process.argv[2], 'Provide the extracted album directory')
const base = resolve(process.argv[2])
const dest = resolve(process.env.PLAY_OUTPUT || 'playtest-output')
await mkdir(dest, { recursive: true })
const files = new Set(['index.html'])
const modes = ['front', 'side', 'back', 'portrait']
const people = passengers.map((p) => ({ ...p, serial: String(p.id + 1).padStart(2, '0') }))
const unique = new Set()
for (let i = 0; i < 13; i++) {
  const name = 'art/' + i + '.webp'
  const asset = i ? 'rail-crew-' + i + '.webp' : 'crew.webp'
  assert(
    (await readFile(join(base, name))).equals(await readFile(new URL('../assets/' + asset, import.meta.url))),
  )
  files.add(name)
}
for (const actor of people) {
  for (const mode of modes) {
    const name = mode + '/' + actor.serial + '.webp'
    const bytes = await readFile(join(base, name))
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
    const key = createHash('sha256').update(bytes).digest('hex')
    assert(!unique.has(key), 'repeated station photograph: ' + name)
    unique.add(key)
    files.add(name)
  }
}
assert.equal(unique.size, 320)
const doc = await readFile(join(base, 'index.html'), 'utf8')
const {
  pages,
  people: roster,
  quality,
} = JSON.parse(doc.match(/<script[^>]+id="roster"[^>]*>([^<]+)<\/script>/)[1])
assert.equal(roster.length, 80)
for (const entry of roster) {
  assert.equal(entry.name, people[entry.id - 1].name)
  assert.deepEqual(entry.art, artFrame(entry.id - 1))
}
for (const page of pages) {
  assert.match(page.file, /^screens\/[a-z0-9_.-]+\.(png|jpg|webp)$/i)
  assert(!files.has(page.file))
  assert((await readFile(join(base, page.file))).length > 1000)
  files.add(page.file)
}
if (quality) assert((await readFile(join(base, 'quality.html'), 'utf8')).includes('id="photos"'))
const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const types = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', html: 'text/html; charset=utf-8' }
const server = createServer((req, res) => {
  const name = req.url.replace(/^\/(?:play\/portraits\/)?/, '')
  if (req.method !== 'GET' || !files.has(name)) return res.writeHead(404).end()
  res.writeHead(200, { 'Content-Type': types[name.split('.').at(-1)], 'Cache-Control': 'no-store' })
  pipeline(createReadStream(join(base, name)), res, (error) => {
    if (error && error.code !== 'ERR_STREAM_PREMATURE_CLOSE') res.destroy(error)
  })
})
const browser = await chromium.launch({ executablePath })
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  for (const [width, height, touch] of [
    [1240, 825, false],
    [390, 844, true],
    [320, 568, true],
    [740, 360, true],
  ]) {
    const errors = []
    const ctx = await browser.newContext({
      isMobile: touch,
      hasTouch: touch,
      viewport: { width, height },
      serviceWorkers: 'block',
    })
    const p = await ctx.newPage()
    const prefix = origin + (width === 1240 ? '/play/portraits/' : '/')
    p.on('pageerror', (e) => errors.push(e.message))
    await p.route('**/*', (route) => {
      const url = route.request().url()
      const name = url.slice(prefix.length)
      if (url.startsWith(prefix) && files.has(name)) return route.continue()
      errors.push(url)
      return route.abort()
    })
    p.setDefaultTimeout(15000)
    const get = (selector) => p.locator(selector)
    const press = (selector) => (touch ? get(selector).tap() : get(selector).click())
    const capture = async (name) =>
      p.screenshot({ path: join(dest, 'album-' + width + '-' + name + '.jpg'), quality: 92 })
    const decoded = async (sel) => {
      await get(sel).evaluate(async (img) => {
        await img.decode()
        if (!img.naturalWidth) throw Error('Empty picture')
      })
    }
    const fits = async (sel) => {
      const size = await get(sel).evaluate((e) => [
        e.scrollWidth,
        e.clientWidth,
        e.scrollHeight,
        e.clientHeight,
      ])
      assert(size[0] <= size[1] + 1, sel + ' overflows at ' + width + ' ' + size)
      if (sel !== 'html' && sel !== '#catalog')
        assert(size[2] <= size[3] + 1, sel + ' vertical overflow ' + width + ' ' + size)
    }
    const hash = async (name) => {
      await p.waitForFunction((h) => location.hash === '#' + h, name)
      await decoded('#picture')
    }
    const swipe = async (sel) => {
      const rect = await get(sel).boundingBox()
      const y = rect.y + rect.height * 0.5
      const cdp = await ctx.newCDPSession(p)
      for (let i = 0; i <= 6; i++)
        await cdp.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: rect.x + rect.width * (0.8 - 0.1 * i), y }],
        })
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    }
    await p.goto(prefix + 'index.html')
    await p.evaluate(() => document.fonts.ready)
    await hash('13-front')
    await fits('html')
    assert.equal(await get('#person').textContent(), '汐月')
    assert.equal(await get('#jump').isVisible(), width === 1240)
    if (width === 1240) assert.equal(await get('#jump').getAttribute('href'), '../crew/#compare-13')
    assert.equal(await get('#quality').isVisible(), Boolean(quality))
    if (quality) assert.equal(await get('#quality').getAttribute('href'), 'quality.html#xiyue-lite-cinema')
    await capture('xiyue')
    await press('#compare')
    await decoded('#print')
    await decoded('#rendered')
    await fits('#contrast')
    await capture('compare')
    // Keep Xiyue still, choose someone else by name and verify that
    // changing the lens moves both views without swapping subjects.
    await press('#pin')
    await hash('13+14-front')
    await press('#preceding')
    await hash('13+12-front')
    await press('#spoken')
    assert.equal(await get('#grid button').count(), 79)
    await get('#search').fill('汐月')
    assert(await get('#empty').isVisible())
    await get('#search').fill('珊瑚')
    await press('#grid button')
    await hash('13+15-front')
    const duo = async (first, second, lens) => {
      await hash(first + '+' + second + '-' + lens)
      await get('#contrast').waitFor({ state: 'visible' })
      await decoded('#fixedPhoto')
      await decoded('#rendered')
      assert.equal(await get('#fixedPhoto').getAttribute('src'), lens + '/' + first + '.webp')
      assert.equal(await get('#rendered').getAttribute('src'), lens + '/' + second + '.webp')
      assert.equal(await get('#anchorName').textContent(), people[+first - 1].name)
      assert.equal(await get('#otherName').textContent(), people[+second - 1].name)
      assert.equal(await get('#reference').isVisible(), false)
      await fits('#contrast')
      const a = await get('#fixedPhoto').boundingBox()
      const b = await get('#rendered').boundingBox()
      assert(Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1)
      assert(Math.abs(a.width / a.height - 862 / 770) < 0.01)
      assert(a.x + a.width <= b.x || a.y + a.height <= b.y)
    }
    await duo('13', '15', 'front')
    await capture('duo')
    for (const lens of ['side', 'back', 'portrait']) {
      await press('#compareAngles [data-angle=' + lens + ']')
      await duo('13', '15', lens)
    }
    if (touch) await swipe('#stage')
    else await p.keyboard.press('ArrowRight')
    await duo('13', '16', 'portrait')
    await press('#pin')
    await hash('16-portrait')
    assert(await get('#reference').isVisible())
    await press('#contrast [data-close]')
    await p.evaluate(() => {
      location.hash = '#13+80-side'
    })
    await duo('13', '80', 'side')
    await p.reload()
    await duo('13', '80', 'side')
    await press('#following')
    await duo('13', '01', 'side')
    await p.keyboard.press('Escape')
    await hash('01-side')
    await p.evaluate(() => {
      location.hash = '#13+13-back'
    })
    await hash('13-front')
    await press('#compare')
    await press('#compareAngles [data-angle=back]')
    await hash('13-back')
    if (touch) await swipe('#stage')
    else await p.keyboard.press('ArrowRight')
    await hash('14-back')
    assert.equal(await get('#who').textContent(), '14 · ' + people[13].name)
    await press('#preceding')
    await press('#contrast [data-close]')
    await hash('13-back')
    await press('#view')
    await decoded('#expanded')
    await fits('#enlarged')
    await press('#forward')
    await hash('13-portrait')
    await press('#enlarged [data-close]')
    await press('#browse')
    assert.equal(await get('#grid button').count(), 80)
    await fits('#catalog')
    assert.equal(await get('#grid h3').count(), 10)
    await get('#district').selectOption(people[12].line)
    assert.equal(await get('#grid h3').count(), 1)
    assert.equal(await get('#grid button').count(), 8)
    await get('#rarity').selectOption('R')
    assert.deepEqual(
      await get('#grid .name').allTextContents(),
      people.filter((q) => q.line === people[12].line && q.grade === 'R').map((q) => q.name),
    )
    await capture('district')
    await get('#district').selectOption('')
    await get('#rarity').selectOption('')
    for (const key of ['R', 'sr', 'SSR']) {
      await get('#search').fill(key)
      assert.deepEqual(
        await get('#grid .name').allTextContents(),
        people.filter((q) => q.grade === key.toUpperCase()).map((q) => q.name),
      )
    }
    await get('#search').fill('no such member')
    assert(await get('#empty').isVisible())
    await get('#search').fill(people[79].name)
    assert.equal(await get('#grid button').count(), 1)
    await press('#grid button')
    await hash('80-portrait')
    if (quality) assert.equal(await get('#quality').getAttribute('href'), 'quality.html#chaoge-lite-cinema')
    const wanted = 'portrait/80.webp'
    assert.equal(await get('#save').getAttribute('href'), wanted)
    await decoded('#picture')
    if (!touch) {
      const [download] = await Promise.all([p.waitForEvent('download'), press('#save')])
      assert((await readFile(await download.path())).equals(await readFile(join(base, wanted))))
    }
    await press('#next')
    await hash('01-portrait')
    await p.keyboard.press('2')
    await hash('01-side')
    if (touch) {
      await get('#view').scrollIntoViewIfNeeded()
      await swipe('#view')
    } else await p.keyboard.press('ArrowRight')
    await hash('02-side')
    assert.equal(await get('#enlarged').isVisible(), false)
    if (touch) {
      // Swipes must not open the loupe or swallow the next deliberate tap.
      await press('#view')
      await decoded('#expanded')
      await swipe('#expanded')
      await hash('02-back')
      await press('#back')
      await hash('02-side')
      await press('#enlarged [data-close]')
    }
    if (pages.length) {
      await press('#extra')
      await hash('s1')
      if (quality)
        assert.equal(await get('#quality').getAttribute('href'), 'quality.html#platform-lite-cinema')
      assert.equal(await get('#compare').isVisible(), false)
      await fits('html')
      await press('#browse')
      assert.equal(await get('#grid button').count(), pages.length)
      await press('#grid button:last-child')
      await hash('s' + pages.length)
      await press('#extra')
      await hash('02-side')
    } else assert.equal(await get('#extra').isVisible(), false)
    await p.evaluate(() => {
      location.hash = '#80-front'
    })
    await hash('80-front')
    await press('#compare')
    await decoded('#print')
    assert.equal(await get('#print').getAttribute('src'), 'art/12.webp')
    await press('#contrast [data-close]')
    await p.evaluate(() => {
      location.hash = '#999-portrait'
    })
    await hash('13-front')
    await p.goto(prefix + 'index.html#roster')
    await get('#catalog').waitFor({ state: 'visible' })
    await decoded('#grid button:first-of-type img')
    await capture('roster')
    if (width === 1240) {
      await p.setViewportSize({ width: 1280, height: 3300 })
      await get('#grid img').evaluateAll((list) => Promise.all(list.map((img) => img.decode())))
      const all = await get('#catalog').evaluate((el) => ({
        fits: el.scrollHeight <= el.clientHeight + 1,
        entries: el.querySelectorAll('button[data-grade]').length,
        cropped: Array.from(el.querySelectorAll('button[data-grade]')).some((b) => b.scrollWidth > b.clientWidth),
      }))
      assert.deepEqual(all, { fits: true, entries: 80, cropped: false })
      await get('#catalogTitle').click()
      await get('#catalog').screenshot({ path: join(dest, 'album-80.jpg'), quality: 96 })
      await p.setViewportSize({ width, height })
    }
    await press('#catalog [data-close]')
    await hash('13-front')
    if (width === 1240) {
      for (let i = 0; i < 80; i += 10) {
        const dims = await p.evaluate(
          async (list) =>
            Promise.all(
              list.map(async (name) => {
                const img = new Image()
                img.src = name
                await img.decode()
                return img.naturalWidth + '/' + img.naturalHeight
              }),
            ),
          people.slice(i, i + 10).flatMap((q) => modes.map((mode) => mode + '/' + q.serial + '.webp')),
        )
        assert(dims.every((value) => value === dims[0]))
        assert.equal(dims[0], '862/770')
      }
    }
    assert.deepEqual(errors, [])
    await ctx.close()
    console.log(
      'PASS',
      width,
      height,
      touch ? 'touch' : 'mouse',
      'album, art comparison, angle, navigation, filtering, deep links',
    )
  }
  console.log(
    'PASS release gallery:',
    unique.size,
    'unique playable-camera exports and',
    pages.length,
    'game screenshots',
  )
} finally {
  server.close()
  await browser.close()
}
