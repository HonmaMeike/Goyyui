// Exercise the JS side of the Android document handoff against the *built*
// offline game. The two callbacks stand in for the user's system file picker.
// Android SDK installation, launch and native rendering are separate checks.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'

const { browser, p, ui, wait, select, state, errors } = await play()
const root = 'http://127.0.0.1/?inspect'
const files = []
let pending
const back = async (handled = true) => assert.equal(await p.evaluate(() => window.railBack()), handled)
const cmd = (name, id = '', prefix = '') =>
  select(prefix + '[data-f="' + name + '"]' + (id !== '' ? '[data-id="' + id + '"]' : ''))
async function deliver(bytes) {
  await p.waitForFunction(() => window.waitingForPicker)
  await p.evaluate(
    (data) => {
      window.waitingForPicker = false
      window.railReceive(data)
    },
    bytes ? bytes.toString('base64') : null,
  )
  assert(await p.evaluate(() => !window.railReceive))
}
try {
  await p.exposeFunction('savedBySystem', (name, value) => {
    files.push({ name, value })
    pending?.()
  })
  await p.addInitScript(() => {
    window.RailDevice = {
      pickSave() {
        window.waitingForPicker = true
      },
      saveFile(name, value) {
        return window.savedBySystem(name, value)
      },
    }
  })
  await p.clock.setFixedTime(new Date('2026-12-22T11:40:00Z'))
  await p.goto(root)
  await back(false)
  const keyWithoutScanCode = (key, extra = {}) =>
    p.evaluate(
      ({ key, extra }) => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, key, ...extra }))
        document.body.dispatchEvent(new KeyboardEvent('keyup', { bubbles: true, key, ...extra }))
      },
      { key, extra },
    )
  await keyWithoutScanCode('2')
  await wait('s.fleet&&s.time>.1', 18000)
  await cmd('pause')
  await keyWithoutScanCode('i', { isComposing: true })
  assert.equal((await state()).dialog, '')
  await keyWithoutScanCode('i', { code: 'Unidentified' })
  await wait('s.dialog==="pilot"')
  await cmd('order', 'on')
  await back()
  await back()
  await wait('s.dialog==="settings"')
  await cmd('export')
  const save = files.at(-1)
  assert.match(save.name, /^Goyyui-rail.fleet-.*\.json$/)
  const data = JSON.parse(save.value).run.data
  assert(validFleet(data) && data.pilot.on)
  await cmd('import')
  await deliver(null)
  assert.equal((await state()).dialog, 'settings')
  await cmd('import')
  await deliver(Buffer.from('{broken'))
  await p.locator('dialog .fToast').waitFor({ state: 'visible' })
  assert.deepEqual((await state()).profile, data)
  await cmd('import')
  await deliver(await readFile(new URL('./fixtures/rail-fleet-0.5.json', import.meta.url)))
  await wait('s.dialog==="import"')
  await back()
  assert.deepEqual((await state()).profile, data)
  await cmd('import')
  await deliver(Buffer.from(save.value))
  await wait('s.dialog==="import"')
  // Snapshot the accepted backup before the next simulation frame. The
  // enabled pilot can use the main gun both here and on the next launch.
  await p.evaluate(() => {
    window.addEventListener(
      'click',
      () => {
        window.justImported = structuredClone(window.inspectGame().profile)
      },
      { once: true },
    )
  })
  await cmd('accept')
  assert.deepEqual(await p.evaluate(() => window.justImported), data)
  // Freeze the wave before comparing the explicit save to the pagehide save.
  await cmd('pause')
  const saved = await p.evaluate(() => {
    window.railSave()
    return JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data
  })
  await p.reload()
  assert.deepEqual(
    await p.evaluate(() => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data),
    saved,
  )
  await ui('fleet')
  await wait('s.fleet&&s.time>.1', 18000)
  await cmd('pause')
  // Only battle counters may advance once the train is moving again.
  const resumed = (await state()).profile
  assert(resumed.kills >= saved.kills && saved.kills >= data.kills)
  assert(resumed.pilot.stats.pulses >= saved.pilot.stats.pulses)
  assert(saved.pilot.stats.pulses >= data.pilot.stats.pulses)
  const expected = structuredClone(data)
  expected.kills = resumed.kills
  expected.pilot.stats.pulses = resumed.pilot.stats.pulses
  assert.deepEqual(resumed, expected)
  await cmd('pause')
  const departure = resumed.lastAt
  await p.evaluate((at) => window.railSuspend(at), departure)
  await p.clock.setFixedTime(new Date(departure + 10 * 60000))
  // Simulate an Android event pair queued while WebView was in the background,
  // with a redundant browser save between them and a duplicate resume.
  await p.evaluate((at) => {
    window.railSuspend(at)
    window.railSuspend(Date.now())
    window.railSave()
    window.railResume()
    window.railResume()
  }, departure)
  await wait('s.dialog==="idle"')
  const logged = (await state()).profile
  assert.equal(logged.pilot.away.wins, 2)
  assert.equal(logged.pilot.stats.wins, 2)
  assert.equal(logged.pilot.away.elapsed, 600000)
  await back()
  await cmd('pause')
  await cmd('tab', 'crew')
  await cmd('person')
  await p.setViewportSize({ width: 800, height: 360 })
  const image = new Promise((resolve) => {
    pending = resolve
  })
  await cmd('art')
  let timer
  try {
    await Promise.race([
      image,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(Error('missing portrait')), 12000)
      }),
    ])
  } finally {
    clearTimeout(timer)
    pending = null
  }
  assert.match(files.at(-1).name, /^末日列车-.+\.png$/)
  assert.match(files.at(-1).value, /^data:image\/png;base64,iVBOR/)
  await back()
  await back()
  assert.equal((await state()).tab, 'fight')
  await cmd('home')
  await ui('start-rail')
  await wait('s.id==="rail"&&!s.fleet', 18000)
  await back()
  await wait('s.panel==="pause"')
  await ui('export-rail')
  const story = files.at(-1)
  assert.equal(JSON.parse(story.value).game, 'rail')
  await ui('menu')
  await ui('log-rail')
  await ui('import-rail')
  await deliver(Buffer.from(JSON.stringify({ ...JSON.parse(save.value), game: 'unrelated' })))
  await p.getByText(/属于另一款游戏/).waitFor()
  await ui('import-rail')
  await deliver(Buffer.from(save.value))
  await wait('s.panel==="import"')
  assert.match(await p.locator('#sheet').innerText(), /仅恢复列车/)
  assert.match(await p.locator('#sheet').innerText(), /旧线回忆和急援最高分保留/)
  await back()
  await ui('import-rail')
  await deliver(Buffer.from(story.value))
  await wait('s.panel==="import"')
  await ui('accept-rail')
  await wait('s.panel==="log"')
  await ui('backup')
  await p.waitForFunction(() => window.railReceive === undefined)
  const bundle = files.at(-1)
  assert.match(bundle.name, /^Goyyui-rail\.backup-.*\.json$/)
  const payload = JSON.parse(bundle.value)
  assert.deepEqual(payload.story.run, JSON.parse(story.value).run)
  assert(validFleet(payload.fleet.run.data))
  assert.equal(payload.fleet.run.data.pilot.away.wins, 2)
  await ui('import-rail')
  await deliver(Buffer.from(bundle.value))
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await wait('s.panel==="log"')
  await p.locator('.saveStatus.confirmed').waitFor()
  await back()
  await back(false)
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline Android bridge contract, old and new saves, rejected files, rotation, PNG, Back and reload',
  )
} finally {
  if (errors.length) console.error(errors.map((v) => v.slice(0, 200)))
  await browser.close()
}
