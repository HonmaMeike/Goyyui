import { expanded } from './catalog-fixture.mjs'
// Load a real 0.9 file over a progressed train. The review dialog and
// rejection paths must not mutate either file. Then restore the current save.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { upload } from './network-fixture.mjs'
import { newFleet } from '../src/fleetState.js'
import {
  assignLead,
  dutyExperience,
  homeDefaults,
  offerGift,
  promoteMember,
  remember,
} from '../src/companions.js'
import { DormPlan } from '../src/dormPlan.js'
import { validFleet } from '../src/fleetSave.js'
const h = await play({ actionTimeout: 20000 })
const { p, state, ui, wait, select, errors, browser, dir } = h
const raw = await readFile(new URL('./fixtures/rail-fleet-0.9.0.json', import.meta.url))
const legacy = JSON.parse(raw).run.data
const tick = legacy.lastAt + 120000
const cmd = (name) => select('[data-f="' + name + '"]')
const shot = (label) => p.screenshot({ path: dir + '/import-' + label + '.jpg', quality: 94 })
const send = async (buffer) => {
  const [dialog] = await Promise.all([p.waitForEvent('filechooser'), cmd('import')])
  await dialog.setFiles({ name: 'rail.json', mimeType: 'application/json', buffer })
}
const confirm = async () => {
  await cmd('accept')
  await wait('!s.dialog')
  await cmd('pause')
  await wait('s.paused')
  const s = await state()
  assert(!s.storage && !s.warning && validFleet(s.profile))
  return s.profile
}
try {
  const s = newFleet(tick)
  assert(offerGift(s, 0, 2))
  assert(remember(s, 0, 1))
  assert(assignLead(s, 0))
  dutyExperience(s, 1440)
  assert(promoteMember(s, 0))
  assert(remember(s, 0, 2))
  const layout = new DormPlan(s)
  assert(layout.tint(1))
  assert(layout.arrange(s, 1, 9))
  assert(layout.commit(s))
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  await ui('homeCar')
  await upload(h, s)
  await cmd('pause')
  await cmd('settings')
  const before = (await state()).profile
  assert.deepEqual(before.home, s.home)
  const [out] = await Promise.all([p.waitForEvent('download'), cmd('export')])
  const backup = await readFile(await out.path())
  assert.deepEqual(JSON.parse(backup).run.data, before)
  await send(raw)
  await wait('s.dialog==="import"')
  assert.match(await p.locator('#fModal').innerText(), /0\.9\.0 荒原新生存档/)
  await shot('old')
  await select('.fActions [data-f="back"]')
  await wait('s.dialog==="settings"')
  assert.deepEqual((await state()).profile, before)
  // A mixed-schema save must not overwrite progress or even reach confirmation.
  const mixed = JSON.parse(raw)
  mixed.run.data.home = s.home
  await send(Buffer.from(JSON.stringify(mixed)))
  await p.locator('#fModal .fToast').filter({ hasText: '请选择本游戏导出的远征存档' }).waitFor()
  assert.equal((await state()).dialog, 'settings')
  assert.deepEqual((await state()).profile, before)
  await send(raw)
  await wait('s.dialog==="import"')
  const migrated = await confirm()
  assert.equal(migrated.format, 19)
  assert.deepEqual(migrated.home, homeDefaults())
  // Importing into an active train starts its next free leg. All old rail
  // records, the previous station, and the seed must remain unchanged.
  assert.equal(legacy.network.plan, null)
  assert.deepEqual(migrated.network, {
    ...legacy.network,
    // The 0.9 backup predates repairable express lines. Do not award any
    // bridge repairs or first crossings when the player imports it.
    bridges: 0,
    express: 0,
    redExpress: 0,
    plan: { path: [1, 0], index: 1, pick: -2, crew: true, risk: false, loop: false },
  })
  const expected = expanded(legacy)
  for (const key of [
    'cars',
    'copies',
    'visits',
    'mail',
    'gear',
    'hunt',
    'engineering',
    'lab',
    'plans',
    'reserve',
    'vouchers',
  ])
    assert.deepEqual(migrated[key], expected[key], key)
  await cmd('settings')
  await send(backup)
  await wait('s.dialog==="import"')
  const preview = await p.locator('#fModal').innerText()
  assert.match(preview, /阅读 1 篇 · 珍藏 1 篇/)
  assert.match(preview, /松林晨雾/)
  await shot('current')
  const restored = await confirm()
  assert.deepEqual(restored.home, before.home)
  await p.reload()
  await ui('homeCar')
  assert.deepEqual((await state()).profile.home, before.home)
  assert.deepEqual(errors, [])
  console.log(
    'PASS migration preview, cancellation, mixed-schema rejection, 0.9.0 upgrade and current re-import',
  )
} finally {
  await browser.close()
}
