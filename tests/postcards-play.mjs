// Exercise the packed game. Only the Android document writer is substituted.
import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { newFleet } from '../src/fleetState.js'

const { browser, p, ui, key, state, wait, touch, dir, errors } = await play({ actionTimeout: 90000 })
const route = 'http://127.0.0.1/?inspect'
const mode = touch ? 'touch' : 'mouse'
const saveKey = 'goyyui.rail.fleet.progress'
const detailKey = 'goyyui.rail.graphics'
const archive = archiveFleet(newFleet())
const read = (k) => p.evaluate((name) => localStorage.getItem(name), k)
const act = (id) => ui('st-' + id)
const until = (expr) => wait(expr, 90000)
const labels = ['全景', '车头', '主炮', '乘务', '车厢', '人像']
const grades = { lite: '流畅', sharp: '高清', ultra: '极致', cinema: '电影' }
const tools = p.locator('.st-optics')
const control = p.locator('.st-switch')
const path = (id) => dir + '/postcard-' + mode + '-' + id

async function checkLayout(width, height) {
  await p.setViewportSize({ width, height })
  const problems = await p.locator('.st-minimal').evaluate((bar) => {
    const issues = []
    for (const el of [bar, ...bar.querySelectorAll('.st-optics,button')]) {
      const name = el.dataset.ui || el.className
      const r = el.getBoundingClientRect()
      // The floating menu deliberately extends beyond its parent toolbar.
      if (el !== bar && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))
        issues.push([name, 'overflow'])
      if (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
        issues.push([name, 'bounds'])
      if (!el.matches('button')) continue
      if (Math.min(r.width, r.height) < 38) issues.push([name, 'small'])
      const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
      if (!el.contains(hit)) issues.push([name, 'covered', hit?.className])
    }
    return issues
  })
  if (problems.length || (touch ? width === 320 : width === 760))
    await p.screenshot({ path: path(width + 'x' + height) + '.jpg', quality: 94, timeout: 90000 })
  assert.deepEqual(problems, [], width + 'x' + height + ' ' + JSON.stringify(problems))
}

async function savePhoto(shot) {
  const file = path(shot) + '.webp'
  let name
  if (touch) {
    await act('expose')
    const saved = await p.evaluate(() => window.photos.splice(0))
    assert.equal(saved.length, 1)
    name = saved[0].name
    const [type, payload] = saved[0].value.split(',')
    assert.equal(type, 'data:image/webp;base64')
    await writeFile(file, Buffer.from(payload, 'base64'))
  } else {
    const next = p.waitForEvent('download', { timeout: 90000 })
    await act('expose')
    const download = await next
    name = download.suggestedFilename()
    await download.saveAs(file)
  }
  assert(name.startsWith('末日列车-' + labels[shot] + '-'))
  assert(name.endsWith('.webp'))
  const bytes = await readFile(file)
  assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
  assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
  // Decode the exported bytes, not a screenshot of the UI around the scene.
  return p.evaluate(async (data) => {
    const photo = new Image()
    photo.src = 'data:image/webp;base64,' + data
    await photo.decode()
    const world = document.querySelector('#st-world')
    if (photo.width !== world.width || photo.height !== world.height) throw Error('wrong canvas dimensions')
    const sample = document.createElement('canvas')
    sample.width = sample.height = 32
    const ctx = sample.getContext('2d')
    ctx.drawImage(photo, 0, 0, 32, 32)
    const pixels = ctx.getImageData(0, 0, 32, 32).data
    const light = []
    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] !== 255) throw Error('transparent photo')
      light.push((pixels[i] + 2 * pixels[i + 1] + pixels[i + 2]) / 4)
    }
    if (Math.max(...light) - Math.min(...light) < 60) throw Error('blank photo')
    return light
  }, bytes.toString('base64'))
}

try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript(
    ({ touch, saveKey, archive }) => {
      if (!localStorage.getItem(saveKey)) localStorage.setItem(saveKey, archive)
      if (touch) {
        window.photos = []
        window.RailDevice = { saveFile: (name, value) => window.photos.push({ name, value }) }
      }
    },
    { touch, saveKey, archive },
  )
  const size = touch ? [390, 704] : [760, 448]
  await p.setViewportSize({ width: size[0], height: size[1] })
  await p.goto(route, { timeout: 90000 })
  await until('s.depot?.view?.draws > 0')
  await p.evaluate(() => document.fonts.ready)
  const original = await read(saveKey)
  assert.deepEqual(JSON.parse(original).run.data, JSON.parse(archive).run.data)
  await act('camera')
  await until('s.depot.photo')
  assert(await p.locator('.st-ui').isHidden())
  assert.equal(await control.innerText(), '全景 · 高清')
  await act('optics')
  assert.deepEqual(await tools.locator('[data-ui^=st-shot]').allTextContents(), labels)
  assert.deepEqual(await tools.locator('[data-ui^=st-light]').allTextContents(), Object.values(grades))
  for (const [w, h] of touch ? [[320, 568], [460, 320], [844, 390], size] : [[568, 320], size])
    await checkLayout(w, h)
  await key('Escape')
  assert(await tools.isHidden())
  assert((await state()).depot.photo)
  const samples = []
  let active = 'sharp'
  for (const [shot, grade] of ['lite', 'sharp', 'ultra', 'cinema', 'cinema', 'cinema'].entries()) {
    await act('optics')
    await act('shot' + shot)
    assert.equal(await control.innerText(), labels[shot] + ' · ' + grades[active])
    if (active !== grade) {
      await act('optics')
      await act('light' + grade)
      active = grade
    }
    await until(`s.depot.view?.shot===${shot}&&s.depot.view.finish==="${grade}"`)
    assert.equal(await read(detailKey), grade)
    assert.equal(await control.innerText(), labels[shot] + ' · ' + grades[grade])
    await act('optics')
    assert.deepEqual(await tools.locator('[aria-pressed=true]').allTextContents(), [
      labels[shot],
      grades[grade],
    ])
    const sample = await savePhoto(shot)
    assert.equal(await control.getAttribute('aria-expanded'), 'false')
    for (const prev of samples) {
      const delta = sample.reduce((n, v, i) => n + Math.abs(prev[i] - v), 0) / sample.length
      assert(delta > 5, 'duplicate framing for ' + labels[shot])
    }
    samples.push(sample)
    assert.equal(await read(saveKey), original)
    console.log(mode, labels[shot], grade, 'WebP')
  }
  // The portrait selector previews everyone, including unowned passengers.
  // It must not touch dispatch assignments, recruitment or the zoom level.
  const guest = p.locator('.st-guest select')
  const before = (await state()).depot.view
  assert.equal(await guest.locator('option').count(), 80)
  assert.equal(await guest.inputValue(), String(before.captain))
  await guest.selectOption('79')
  await until('s.depot.view.subject===79')
  await act('next')
  await until('s.depot.view.subject===0')
  await act('previous')
  const after = (await state()).depot.view
  assert.equal(after.subject, 79)
  assert.equal(after.zoom, before.zoom)
  assert.equal(after.captain, before.captain)
  await savePhoto(5)
  await p.screenshot({ path: path('guest') + '.jpg', quality: 94, timeout: 90000 })
  assert.equal(await read(saveKey), original)
  if (touch) await act('camera')
  else await key('Escape')
  await until('!s.depot.photo&&s.depot.view.shot===0')
  assert(await guest.isHidden())
  assert.equal((await state()).depot.view.subject, before.captain)
  assert(await p.locator('.st-ui').isVisible())
  assert.equal(await read(detailKey), 'cinema')
  await ui('settings')
  assert.equal(await p.locator('.rigGraphics [aria-pressed=true]').getAttribute('data-id'), 'cinema')
  await ui('console-picture-sharp')
  await ui('console-close')
  await act('camera')
  assert.equal(await control.innerText(), '全景 · 高清')
  await act('camera')
  assert.equal(await read(saveKey), original)
  assert.deepEqual(errors, [])
  console.log('PASS', mode, 'postcards, six compositions, four grades, device and progress isolation')
} finally {
  if (errors.length) console.log(errors.slice(0, 2))
  await browser.close()
}
