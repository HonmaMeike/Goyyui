// Migration contract only. This read-only fixture represents the local
// journal after a process was killed. It has no ad SDK or earn endpoint.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { policy } from '../src/fleetSupply.js'
const { p, state, ui, wait, select, errors, browser } = await play()
const root = 'http://127.0.0.1/?inspect'
const raw = await readFile(new URL('./fixtures/rail-fleet-0.7.3.json', import.meta.url), 'utf8')
const data = JSON.parse(raw).run.data
const id = 'ee34f598-85d8-4688-9d8c-fb034c80370d',
  reward = policy.placements.daily.reward
const sealed = { id, spot: 'daily', stamp: 0, reward, started: data.lastAt }
const key = 'goyyui.rail.fleet.progress'
try {
  await p.clock.setFixedTime(new Date(data.lastAt + 12000))
  await p.addInitScript(
    ({ key, raw, sealed }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, raw)
      const snapshot = { v: 1, state: 'disabled', book: { last: sealed.started + 12000, pending: sealed } }
      window.checked = 0
      window.RailCargo = {
        status: () => JSON.stringify(snapshot),
        confirm(tx) {
          const saved = JSON.parse(localStorage.getItem(key)).run.data
          if (sealed.id !== tx || saved.freight.lastTx !== tx)
            throw Error('acknowledged without a durable entry')
          window.checked++
          // First page is discarded after writing the save, before native ack.
          if (sessionStorage.getItem('second')) delete snapshot.book
        },
      }
    },
    { key, raw, sealed },
  )
  await p.goto(root)
  await ui('fleet')
  await wait('s.fleet&&window.checked===1')
  const s = (await state()).profile
  assert(validFleet(s))
  assert.equal(s.freight.lastTx, id)
  assert.equal(s.format, 10)
  for (const [k, v] of Object.entries(reward)) {
    assert.equal(k === 'coins' ? s.coins : s.freight[k], (k === 'coins' ? data.coins : data.freight[k]) + v)
  }
  assert.equal(await p.evaluate(() => typeof window.railRewardIntent), 'undefined')
  await p.evaluate(() => sessionStorage.setItem('second', '1'))
  await p.reload()
  await ui('fleet')
  await wait('s.fleet&&window.checked===1')
  await p.evaluate(() => window.railRewardChanged())
  const restored = (await state()).profile
  assert.deepEqual(restored.freight, s.freight)
  assert.equal(restored.coins, s.coins)
  assert.deepEqual(restored.gear, s.gear)
  assert.equal(await p.evaluate(() => window.checked), 1)
  await select('[data-f=settings]')
  await select('[data-f=supply][data-id=daily]')
  assert.equal(await p.locator('[data-f=adAction],[data-f=retryCredit]').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS SDK-free 0.7.3 receipt recovery across two WebView sessions, no ad entry or duplicate credit',
  )
} finally {
  await browser.close()
}
