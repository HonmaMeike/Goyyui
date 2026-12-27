import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'
import { memories } from '../src/personalLines.js'
const h = await play({ actionTimeout: 19000 })
const { p, ui, key, browser, select, state, dir, wait, touch, errors } = h
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const cm = (name, id) => cmd('cm' + name, id, '#fModal ')
const snap = async (label) => {
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({
    path: dir + '/' + label + '.jpg',
    quality: 94,
    animations: label === 'cast' ? 'allow' : 'disabled',
  })
  console.log(label)
}
const tick = Date.parse('2026-12-23T09:00:00Z')
const profile = async () => {
  const s = await state()
  assert(!s.storage && !s.warning)
  assert(validFleet(s.profile))
  return s.profile
}
const close = () => cmd('close', undefined, '.fDialogTop ')
try {
  await p.clock.setFixedTime(new Date(tick))
  await p.goto('http://127.0.0.1/?inspect')
  await snap('home')
  if (touch) await ui('homeCar')
  else await key('5')
  await wait('s.tab==="cabin"')
  await snap('diner')
  const id = (await state()).guest
  assert.equal(id, 0)
  const before = await profile()
  await cmd('cmBook', id)
  await wait('s.dialog==="cmBook"&&s.paused')
  await p.locator('.cmActor.painted canvas').waitFor({ timeout: 8000 })
  await snap('journal')
  await cm('Greet')
  await snap('wave')
  await cm('Art')
  await snap('art')
  await cm('Art')
  await cm('Gift', 0)
  await cm('Gift', memories[id].likes)
  await cm('Give')
  const heart = await profile()
  assert.equal(heart.coins, before.coins)
  assert.equal(heart.home.crew[0].affection, 8)
  assert(await p.locator('[data-f="cmGive"]').isDisabled())
  await cm('Read')
  await snap('choice')
  if (touch) await cm('Choice', 1)
  else await key('1')
  const r = (await profile()).home.crew[id]
  assert.equal(r.story, touch ? 2 : 1)
  assert(r.worn)
  await snap('reply')
  await cm('Tab', 2)
  await cm('Wear')
  assert(!(await profile()).home.crew[id].worn)
  await cm('Wear')
  await cm('Lead')
  await cm('Auto')
  assert.equal((await profile()).home.lead, id)
  assert(!(await profile()).home.auto)
  await snap('ability')
  await cm('Tab', 1)
  await snap('training')
  await cm('Step', 1)
  assert((await p.locator('.cmIdentity').innerText()).includes('程野'))
  await cm('Index')
  await snap('collection')
  await cm('Book', 0)
  await cm('Tab', 0)
  await cm('Read')
  assert.equal(await p.locator('[data-f="cmChoice"]').count(), 0)
  await cm('Page', touch ? 'go' : 'stay')
  assert.equal(
    await p.locator('.cmScript p').innerText(),
    touch ? memories[id].text.right : memories[id].text.left,
  )
  await close()
  await cmd('tab', 'fight')
  await snap('assist')
  await wait(
    's.time>=7&&!s.result&&!!s.targets.length && !!document.querySelector(".cmAssist:enabled")',
    50000,
  )
  if (touch) await cmd('callCrew')
  else await key('g')
  await wait('s.assistCast?.id===0')
  await p.waitForTimeout(330)
  await snap('cast')
  await wait('s.result', 185000)
  assert((await state()).result.win)
  await snap('victory')
  const after = await profile()
  assert.equal(after.network.legs, before.network.legs + 1)
  assert(after.home.crew[id].xp > 0)
  assert.equal(after.home.crew[id].gift, 1)
  await cmd('tab', 'cabin')
  await p.reload()
  await ui('homeCar')
  assert.deepEqual((await profile()).home, after.home)
  await cmd('room', 1)
  await snap('bunks')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(errors)
  await snap('fail').catch(() => {})
  throw e
} finally {
  await browser.close()
}
