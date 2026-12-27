// Input for browser scenarios. Visit the volcano on normal patrol first.
// Prepare the file through the same battles and purchases as a new conductor.
import assert from 'node:assert/strict'
import { newFleet, travel, upgrade, upgradeSlot } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { setItinerary } from '../src/railNetwork.js'
import { validFleet } from '../src/fleetSave.js'
import { assist } from '../src/fleetPilot.js'
import { archiveFleet } from './journey-fixture.mjs'
export function arrive(s, choice = 0) {
  const b = new Expedition(s)
  for (let i = 0; i < 60 * (b.limit + 1) && !b.result; i++) {
    if (b.waiting) assert(b.choose(choice))
    assist(b)
    b.tick(1 / 60)
  }
  assert(b.result?.win)
  assert(validFleet(s))
  return b
}
export function ready(now = Date.now(), wins = 5) {
  const s = newFleet(now)
  assert(travel(s, 1))
  for (let i = 1; i < wins; i++) arrive(s)
  assert(setItinerary(s, [0, 5], false, true))
  arrive(s)
  assert(upgrade(s, 'engine'))
  for (const c of s.cars) if (c.mounts.length) assert(upgradeSlot(s, c.id, 0))
  assert(validFleet(s))
  return s
}
export async function upload({ p, select, wait }, s) {
  const cmd = (name) => select('[data-f="' + name + '"]')
  await cmd('settings')
  const [dialog] = await Promise.all([p.waitForEvent('filechooser'), cmd('import')])
  await dialog.setFiles({
    name: 'railway.json',
    mimeType: 'application/json',
    buffer: Buffer.from(archiveFleet(s)),
  })
  await wait('s.dialog==="import"')
  await cmd('accept')
  await wait('!s.dialog')
}
