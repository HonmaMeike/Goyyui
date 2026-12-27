// Fresh Playwright context. Only the native file picker is simulated.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
const { browser, p, ui, select, state, key, wait, dir, errors, touch } = await play({ actionTimeout: 90000 })
const fixture = async (name) =>
  JSON.parse(await readFile(new URL('./fixtures/rail-' + name + '.json', import.meta.url)))
const original = {
  game: 'rail.backup',
  version: 1,
  at: Date.now(),
  story: await fixture('0.2'),
  fleet: await fixture('fleet-1.3.0'),
  best: 4280,
}
const url = 'http://127.0.0.1/?inspect'
const storage = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage)))
const shot = (name) =>
  p.screenshot({
    path: dir + '/reset-' + (touch ? 'touch-' : 'mouse-') + name + '.jpg',
    quality: 93,
    animations: 'disabled',
    timeout: 90000,
  })
const fresh = async () => {
  const { depot, rushBest } = await state()
  assert.equal(depot.level, 1)
  assert.equal(depot.guide, 'work')
  assert.equal(rushBest, 0)
  assert.deepEqual(depot.order, ['engine', 'guard', 'cargo'])
  const disk = await storage()
  for (const key of [
    'progress',
    'progress.bak',
    'fleet.progress',
    'fleet.progress.bak',
    'rush.best',
    'restore',
    'reset',
  ])
    assert(!Object.hasOwn(disk, 'goyyui.rail.' + key), key)
  assert.match(disk['goyyui.rail.epoch'], /^[1-9][0-9]*$/)
}
async function restore(raw) {
  await wait('s.depot.failed||s.depot.view?.draws>0', 90000)
  await ui('log-rail')
  await p.evaluate((raw) => (window.importRaw = raw), raw)
  await ui('import-rail')
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await wait('s.panel==="log"')
  await ui('resume')
  const s = await state()
  assert.equal(s.depot.level, 10)
  assert.equal(s.rushBest, 4280)
  assert(s.saves.rail.label)
}
async function confirm() {
  await ui('reset-next')
  assert(await p.locator('[data-ui=reset-confirm]').isDisabled())
  await ui('reset-ack')
  assert(await p.locator('[data-ui=reset-confirm]').isEnabled())
  await shot('confirm')
  await ui('reset-confirm')
  await wait('!s.panel && !!s.depot', 90000)
  await fresh()
}
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript(() => {
    window.RailDevice = {
      saveFile(name, raw) {
        window.exportRaw = raw
      },
      pickSave() {
        window.railReceive(
          btoa(
            Array.from(new TextEncoder().encode(window.importRaw), (v) => String.fromCharCode(v)).join(''),
          ),
        )
      },
    }
  })
  await p.goto(url, { timeout: 90000 })
  await restore(JSON.stringify(original))
  await wait('s.depot.failed||s.depot.view?.draws>0', 90000)
  await ui('settings')
  await ui('console-picture-lite')
  await ui('console-sound')
  const before = await storage()
  await ui('reset-open')
  await shot('review')
  await ui('reset-backup')
  const exported = await p.evaluate(() => window.exportRaw)
  assert.equal(JSON.parse(exported).best, 4280)
  assert(!exported.includes('goyyui.rail.epoch'))
  await ui('reset-next')
  await ui('reset-ack')
  await ui('reset-ack')
  assert(await p.locator('[data-ui=reset-confirm]').isDisabled())
  await key('Escape')
  assert.equal((await state()).panel, 'settings')
  assert.deepEqual(await storage(), before)
  if (!touch) {
    await p.evaluate(() => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        if (key !== 'goyyui.rail.reset') return write.call(this, key, value)
        Storage.prototype.setItem = write
        throw new DOMException('storage full', 'QuotaExceededError')
      }
    })
    await ui('reset-open')
    await ui('reset-next')
    await ui('reset-ack')
    await ui('reset-confirm')
    assert.match(await p.locator('#sheet [role=alert]').innerText(), /存储/)
    assert.deepEqual(await storage(), before)
    await ui('reset-cancel')
    assert.equal((await state()).depot.level, 10)
  }
  await ui('reset-open')
  await confirm()
  await p.reload({ timeout: 90000 })
  await fresh()
  const after = await storage()
  assert.equal(after['goyyui.rail.graphics'], 'lite')
  assert.equal(after['goyyui.rail.sound'], '0')
  await restore(exported)
  await ui('log-rail')
  await ui('reset-open')
  await p.evaluate(() => window.railBack())
  assert.equal((await state()).panel, 'log')
  // Old Android exports contain just rail.fleet. Cancel and confirm through
  // the station picker while an unrelated story and high score are present.
  const retained = await storage()
  await p.evaluate((data) => (window.importRaw = data), JSON.stringify(await fixture('fleet-0.5')))
  await ui('import-rail')
  await wait('s.panel==="import"')
  assert.match(await p.locator('#sheet').innerText(), /仅恢复列车/)
  assert.match(await p.locator('#sheet').innerText(), /旧线回忆和急援最高分保留/)
  await shot('train-import')
  await p.evaluate(() => window.railBack())
  await wait('s.panel==="log"')
  assert.deepEqual(await storage(), retained)
  await ui('import-rail')
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await wait('s.panel==="log"')
  await p.locator('.saveStatus.confirmed').waitFor()
  const restored = await storage()
  for (const key of ['progress', 'progress.bak', 'rush.best', 'epoch'])
    assert.equal(restored['goyyui.rail.' + key], retained['goyyui.rail.' + key])
  const fleetKey = 'goyyui.rail.fleet.progress'
  assert.equal(restored[fleetKey + '.bak'], retained[fleetKey])
  assert.equal(JSON.parse(restored[fleetKey]).run.data.cars[0].lv, 1)
  await ui('resume')
  if (!touch) {
    await wait('s.depot.failed||s.depot.view?.draws>0', 90000)
    await ui('fleet')
    await wait('s.fleet', 60000)
    if ((await state()).dialog === 'idle') await select('#fModal [data-f=close]')
    await select('.fTopTools [data-f=settings]')
    await ui('reset-open')
    await ui('reset-cancel')
    assert.equal((await state()).dialog, 'settings')
    await ui('reset-open')
    await confirm()
    await p.reload({ timeout: 90000 })
    await fresh()
  }
  assert.deepEqual(errors, [])
  console.log(
    'PASS reset cancellation, backup, cold start, restore, preserved preferences, train-only import',
    touch ? 'touch' : 'mouse + quota and fleet teardown',
  )
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser.close()
}
