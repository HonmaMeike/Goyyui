import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { FleetSlot } from '../src/fleetSave.js'
import { play } from './play.mjs'

const story = await readFile(new URL('./fixtures/rail-0.2.json', import.meta.url), 'utf8')
const train = new FleetSlot(null)
assert(train.persist(train.snapshot()))
const fleet = train.serialize()
const { browser, p, ui, state, wait, select, key, errors, touch, dir } = await play({ actionTimeout: 30000 })
const saved = () =>
  p.evaluate(() => [localStorage['goyyui.rail.progress'], localStorage['goyyui.rail.fleet.progress']])
const download = async (action) => {
  const [file] = await Promise.all([p.waitForEvent('download'), ui(action)])
  return JSON.parse(await readFile(await file.path(), 'utf8'))
}
async function blocked() {
  await wait('s.panel==="error" && s.depot?.failed')
  assert.match(await p.locator('#sheet').innerText(), /WebGL 2/)
  assert(await p.locator('#game').isHidden())
  assert.equal(await p.evaluate(() => window.glAttempts), 1)
}
try {
  // Mouse covers a shortcut before the first frame. Touch covers an unsupported renderer at rest.
  await p.addInitScript(
    ({ story, fleet, cold }) => {
      localStorage['goyyui.rail.progress'] = story
      localStorage['goyyui.rail.fleet.progress'] = fleet
      const get = HTMLCanvasElement.prototype.getContext
      window.glAttempts = 0
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (type !== 'webgl2' && type !== 'webgl') return get.call(this, type, ...args)
        window.glAttempts++
        if (cold) throw new Error('GPU unavailable')
        return null
      }
      if (cold)
        document.addEventListener('DOMContentLoaded', () => {
          document.querySelector('.st-dock[data-ui="network"]').click()
        })
    },
    { story, fleet, cold: !touch },
  )
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.failed', 60000)
  if (touch) await ui('network')
  await blocked()
  await p.screenshot({ path: dir + '/station-fallback-' + (touch ? 'touch' : 'mouse') + '.jpg', quality: 93 })
  await key('Escape')
  await key('x')
  assert.equal((await state()).depot.photo, false)
  await select('.st-controls [data-ui="st-work"]')
  await ui('st-choose1')
  await ui('garage')
  await blocked()
  await ui('resume')
  assert.equal((await state()).depot.focus, 1)
  assert.equal((await state()).depot.sheet, 'work')
  await ui('st-close')
  for (const route of ['homeCar', 'crew', 'supply', 'market', 'boss', 'arena', 'range', 'fleet']) {
    await ui(route)
    await blocked()
    await ui('resume')
  }
  await ui('settings')
  await wait('s.panel==="settings"')
  await ui('console-log')
  await ui('start-rail')
  await blocked()
  assert.match(await p.locator('#sheet [data-ui="resume"]').innerText(), /返回设置/)
  await ui('resume')
  await wait('s.panel==="settings"')
  await key('Escape')
  await ui('start-rail')
  await blocked()
  await select('#sheet [data-ui="log-rail"]')
  await wait('s.panel==="log"')
  const backup = await download('backup')
  assert.equal(backup.game, 'rail.backup')
  assert.deepEqual(backup.fleet.run, JSON.parse(fleet).run)
  assert.deepEqual(backup.story.run, JSON.parse(story).run)
  assert.deepEqual((await download('export-rail')).run, backup.story.run)
  await ui('resume')
  assert.deepEqual(await saved(), [story, fleet])
  assert.deepEqual(errors, [])
  console.log('PASS WebGL unavailable, station recovery, settings, both downloads and unchanged progress')
} finally {
  await browser.close()
}
