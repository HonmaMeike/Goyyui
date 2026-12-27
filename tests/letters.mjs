import { play } from './play.mjs'
import assert from 'node:assert/strict'
import { portrait } from '../src/fleetCards.js'
import { letters } from '../src/fleetLetters.js'
import { dutyOf } from '../src/fleetState.js'
const { browser, p, dir, errors, ui, state, wait, select } = await play()
const click = (f, id, from = '') =>
  select(from + '[data-f="' + f + '"]' + (id == null ? '' : '[data-id="' + id + '"]'))
const shot = async (label) =>
  p.screenshot({ path: dir + '/letters-' + label + '.jpg', quality: 90, animations: 'disabled' })
try {
  const origin = Date.now()
  const clock = (ms) => p.clock.setFixedTime(new Date(origin + ms))
  await clock(0)
  await p.goto('http://127.0.0.1/?inspect')
  await ui('fleet')
  await click('tab', 'crew')
  await click('person', 79)
  await wait('s.dialog==="person"')
  await click('close')
  await click('trips')
  await click('routeJob', 0)
  await click('sendTrip', 3)
  await shot('running')
  let s = (await state()).profile
  assert.equal(s.trips[0].id, 3)
  await click('close')
  await click('staff')
  s = (await state()).profile
  assert.equal(dutyOf(s, 3), undefined)
  await click('returnBattle')
  await click('home')
  await clock(61000)
  await p.reload()
  await ui('fleet')
  await click('close')
  await click('tab', 'crew')
  await click('trips')
  await shot('done')
  await click('return', 3)
  await wait('s.dialog==="letter"')
  assert.equal(await p.locator('.fPostcard p').textContent(), letters[3][1])
  await shot('letter')
  s = (await state()).profile
  assert.deepEqual(s.mail, [3])
  assert.equal(s.trips.length, 0)
  const purse = s.stars
  await click('close')
  await click('mail')
  await click('letter', 3)
  assert.equal((await state()).profile.stars, purse)
  await click('trips', null, 'dialog ')
  await click('routeJob', 1)
  await click('sendTrip', 3)
  await click('recall', 3)
  await click('recallNow')
  assert.equal((await state()).profile.trips.length, 0)
  assert.equal((await state()).profile.stars, purse)
  assert(await p.locator('dialog .fToast').isVisible())
  await click('close')
  await click('person', 12)
  await click('rest')
  await click('trips')
  await click('routeJob', 0)
  await click('sendTrip', 12)
  await click('close')
  await clock(124000)
  await click('trips')
  await click('return', 12)
  await wait('s.dialog==="letter"')
  await click('place')
  // Talents accompany a mounted gun. The engine only carries a dedicated main cannon.
  await select('[data-f="moveTo"][data-car="guard"][data-id="-1"]')
  assert.equal((await state()).dialog, 'confirmMove')
  await click('confirmMove')
  assert.equal((await state()).profile.cars.find((c) => c.id === 'guard').work, 12)
  await click('tab', 'fight')
  await click('routes')
  await click('netSeven')
  await click('travel', 1)
  await click('netStop')
  await wait('s.talent?.id===12 && s.talent.car==="guard"', 45000)
  // Freeze the short talent indicator while switching between the two layouts.
  await click('pause')
  assert((await state()).paused)
  // The compact bar keeps the active portrait and moves the text to
  // the report. Check the actual visible talent in both layouts.
  await p.waitForFunction(
    (markup) => {
      const face = document.querySelector('.fLive .fArt')
      const template = document.createElement('template')
      template.innerHTML = markup
      return (
        face?.offsetWidth > 0 &&
        face.isEqualNode(template.content.firstElementChild) &&
        face.nextElementSibling?.textContent.includes('雾中鸣钟')
      )
    },
    portrait(12),
    { timeout: 3300 },
  )
  await shot('talent')
  await p.setViewportSize({ width: 1080, height: 660 })
  await p.locator('.fLive .fSpark').waitFor({ state: 'visible', timeout: 3300 })
  await shot('talent-wide')
  await p.setViewportSize({ width: 390, height: 844 })
  await click('tactics')
  await click('report')
  assert((await p.locator('#fModal[open]').textContent()).includes('雾中鸣钟'))
  assert.deepEqual(errors, [])
  console.log(
    'PASS on-duty exclusion, last crew card, offline assignment, mail collection, early recall and active talent',
  )
} catch (error) {
  console.error(error, errors)
  await shot('failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
