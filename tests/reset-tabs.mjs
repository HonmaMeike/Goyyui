// Same origin and normal controls in two pages of a disposable browser.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { browser, p, newTab, ui, wait, state, errors } = await play({ actionTimeout: 90000 })
const url = 'http://127.0.0.1/?inspect'
const disk = () => p.evaluate(() => Object.fromEntries(Object.entries(localStorage)))
const start = async (page) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(url, { timeout: 90000 })
  await page.waitForFunction(() => window.inspectGame().depot?.view?.draws > 0, null, { timeout: 90000 })
}
try {
  await start(p)
  const peer = await newTab()
  await start(peer)
  const click = (action) =>
    peer
      .locator('[data-ui="' + action + '"]:visible')
      .first()
      .click({ timeout: 90000 })
  await click('settings')
  // The peer retains an empty raw slot. The owner creates a saved train,
  // then clears it. An old null-vs-null check alone could let the peer write.
  assert.equal((await disk())['goyyui.rail.fleet.progress'], undefined)
  await ui('settings')
  await ui('console-motion-shake')
  assert((await disk())['goyyui.rail.fleet.progress'])
  for (const action of ['reset-open', 'reset-next', 'reset-ack', 'reset-confirm']) await ui(action)
  await wait('!s.panel && !!s.depot', 90000)
  const cleared = await disk()
  assert.equal(cleared['goyyui.rail.epoch'], '1')
  assert.equal(cleared['goyyui.rail.fleet.progress'], undefined)
  await click('console-motion-sparks')
  assert.match(await peer.locator('#sheet .fWarn').innerText(), /其他窗口/)
  assert.deepEqual(await disk(), cleared)
  for (const action of ['reset-open', 'reset-next', 'reset-ack', 'reset-confirm']) await click(action)
  assert.match(await peer.locator('#sheet [role=alert]').innerText(), /其他窗口/)
  assert.deepEqual(await disk(), cleared)
  await peer.close()
  await start(p)
  assert.equal((await state()).depot.level, 1)
  await ui('settings')
  await ui('console-motion-numbers')
  const fresh = await disk()
  assert.equal(fresh['goyyui.rail.fleet.progress.bak'], undefined)
  const data = JSON.parse(fresh['goyyui.rail.fleet.progress']).run.data
  assert.equal(data.tempest.fx.shake, true)
  assert.equal(data.tempest.fx.sparks, true)
  assert.equal(data.tempest.fx.numbers, false)
  assert.deepEqual(errors, [])
  console.log(
    'PASS reset generation blocks stale empty-page writes and repeat reset, first new save succeeds',
  )
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser.close()
}
