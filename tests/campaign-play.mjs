// Real browser download and file chooser round-trip across two independent saves.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { FleetSlot } from '../src/fleetSave.js'
import { huntTrain } from './hunt-fixture.mjs'
import { setItinerary } from '../src/railNetwork.js'
import { travel } from '../src/fleetState.js'
import { arrive } from './network-fixture.mjs'
import { assignLead, remember, offerGift, dutyExperience, promoteMember } from '../src/companions.js'
import { DormPlan } from '../src/dormPlan.js'
import { arrange, swapActivity } from '../src/fleetActivities.js'

const { browser, p, ui, wait, errors } = await play()
const root = 'http://127.0.0.1/?inspect'
const story = await readFile(new URL('./fixtures/rail-0.2.json', import.meta.url), 'utf8')
const slot = new FleetSlot(null)
const crew = huntTrain(15, 6)
assert(travel(crew, 1))
assert(setItinerary(crew, [0, 1], false, false))
arrive(crew, 1)
assert(setItinerary(crew, [1, 0, 3], true, true, true))
assert(offerGift(crew, 0, 0))
assert(remember(crew, 0, 1))
assert(assignLead(crew, 0))
dutyExperience(crew, 1200)
assert(promoteMember(crew, 0))
const room = new DormPlan(crew)
room.tint(2)
room.arrange(crew, 13, 3)
assert(room.commit(crew))
for (const i of [0, 1, 2]) {
  assert(arrange(crew, i, i))
  assert(swapActivity(crew, i, i))
}
assert(slot.persist(crew))
const read = () =>
  p.evaluate(() => [
    localStorage['goyyui.rail.progress'],
    localStorage['goyyui.rail.fleet.progress'],
    localStorage['goyyui.rail.rush.best'],
  ])
async function choose(raw) {
  const [picker] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await picker.setFiles({ name: 'Train.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
}
try {
  await p.goto(root)
  await p.evaluate(
    ([s, f]) => {
      localStorage['goyyui.rail.progress'] = s
      localStorage['goyyui.rail.fleet.progress'] = f
      localStorage['goyyui.rail.rush.best'] = '437'
    },
    [story, slot.serialize()],
  )
  await p.reload()
  await ui('log-rail')
  const [download] = await Promise.all([p.waitForEvent('download'), ui('backup')])
  assert.match(download.suggestedFilename(), /^Goyyui-rail\.backup-\d+\.json$/)
  const content = await readFile(await download.path(), 'utf8')
  assert.equal(JSON.parse(content).best, 437)
  await p.evaluate(() => {
    localStorage.clear()
    localStorage['goyyui.rail.rush.best'] = '900'
  })
  await p.reload()
  await p.setViewportSize({ width: 568, height: 320 })
  await ui('log-rail')
  const unchanged = await read()
  await choose(content)
  await wait('s.panel==="import"')
  assert.match(await p.locator('#sheet').innerText(), /追猎已击破 6 列敌车/)
  assert.match(await p.locator('#sheet').innerText(), /幸存者都市 2\/40 站/)
  assert.match(await p.locator('#sheet').innerText(), /宿舍 焦糖日落/)
  await p.locator('#sheet [data-ui="log-rail"]').click()
  assert.deepEqual(await read(), unchanged)
  const corrupt = JSON.parse(content)
  corrupt.fleet.run.data.cars.pop()
  await choose(JSON.stringify(corrupt))
  await p.getByText('无法读取这个文件。', { exact: false }).waitFor({ timeout: 3000 })
  assert.deepEqual(await read(), unchanged)
  await choose(content)
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await wait('s.panel==="log"')
  await p.locator('.saveStatus.confirmed').waitFor()
  await p.reload()
  const [s, f, r] = await read()
  assert.deepEqual(JSON.parse(s).run, JSON.parse(story).run)
  assert.deepEqual(JSON.parse(f).run, slot.value.run)
  const { home } = JSON.parse(f).run.data
  assert.deepEqual(home, crew.home)
  assert.equal(home.lead, 0)
  assert.equal(home.crew[0].tier, 1)
  assert.equal(home.crew[0].story, 2)
  assert.equal(home.room.finish, 2)
  assert.equal(home.room.slots[13], 3)
  assert.equal(r, '900')
  // Compact station icons keep their full progress in the accessible labels.
  // Rotate and verify them against the data restored above.
  assert.equal(await p.locator('[data-ui="hunt"]').count(), 0)
  const railway = p.locator('.st-dock[data-ui="network"]')
  assert(await railway.isVisible())
  for (const entry of ['fleet', 'arena', 'boss'])
    assert(await p.locator('[data-ui="' + entry + '"]').isVisible())
  await p.setViewportSize({ width: 390, height: 844 })
  assert.match(await railway.getAttribute('aria-label'), /6 \/ 6/)
  assert.match(await railway.getAttribute('aria-label'), /幸存者都市 · 2\/40/)
  const network = JSON.parse(f).run.data.network
  assert.equal(network.saved, 1)
  assert.deepEqual(network.plan.path, [1, 0, 3])
  assert(network.plan.loop)
  assert.deepEqual(errors, [])
  console.log(
    'PASS offline full archive download, cancel, validation, confirmed restore, reload and higher score',
  )
} finally {
  if (errors.length) console.error(errors)
  await browser.close()
}
