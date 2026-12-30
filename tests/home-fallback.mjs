// Deliberately model a low-memory WebView which grants the first GL
// context for the game, then refuses another for the character stage.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
const { browser, p, ui, state, wait, select, errors, dir } = await play({ actionTimeout: 20000 })
const cm = (name, id) =>
  select('#fModal [data-f="cm' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  // A low-detail reduced-motion stage should stop rendering at rest. Test a
  // *real* loss and restoration before simulating a refused allocation below.
  await p.addInitScript(() => localStorage.setItem('goyyui.rail.graphics', 'lite'))
  await p.goto('http://127.0.0.1/?inspect')
  await ui('homeCar')
  await select('[data-f="cmBook"][data-id="0"]')
  await wait('s.dialog==="cmBook"&&s.paused&&s.portrait?.triangles>0')
  const actor = p.locator('.cmActor canvas')
  const art = p.locator('.cmActor .fArt')
  assert(
    await actor.evaluate(
      (canvas) => canvas.width <= canvas.clientWidth && canvas.height <= canvas.clientHeight,
    ),
  )
  assert(!(await art.isVisible()))
  const stillFrame = (await state()).portrait.frame
  assert(Number.isInteger(stillFrame))
  await p.waitForTimeout(500)
  assert.equal((await state()).portrait.frame, stillFrame)
  await actor.evaluate((canvas) => {
    window.lostPortrait = canvas.getContext('webgl2').getExtension('WEBGL_lose_context')
    window.lostPortrait.loseContext()
  })
  await art.waitFor({ state: 'visible', timeout: 10000 })
  assert(!(await actor.isVisible()), 'lost canvas must not cover the illustration')
  await cm('Step', 1)
  assert(await art.isVisible())
  assert(!(await actor.isVisible()), 'switching passengers must not reattach an opaque error tile')
  assert(
    await art.evaluate(
      (el) =>
        !!el.querySelector('.fPrint') &&
        getComputedStyle(el.querySelector('.fPrint')).backgroundImage !== 'none',
    ),
  )
  assert.equal((await state()).portrait.id, 1)
  const beforeText = await p.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect()
    return rect('.cmActor .fArt').right <= Math.min(rect('.cmIdentity').left, rect('.cmChat').left)
  })
  assert(beforeText, 'the upright fallback illustration must not extend into the text column')
  await p.screenshot({ path: dir + '/portrait-lost.jpg', quality: 94 })
  await p.evaluate(() => window.lostPortrait.restoreContext())
  await art.waitFor({ state: 'hidden', timeout: 10000 })
  await wait('s.dialog==="cmBook"&&s.portrait.id===1&&s.portrait.triangles>0')
  assert(await actor.isVisible())
  await cm('Greet')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.screenshot({ path: dir + '/portrait-restored.jpg', quality: 94 })
  assert.deepEqual(errors, [])
  assert.equal((await state()).profile.home.lead, null)
  await p.setViewportSize({ width: 390, height: 844 })
  console.log(
    'PASS reduced motion, lite resolution, context loss while switching characters and live restoration',
  )
  await p.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    window.skippedPortrait = 0
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      if (name === 'webgl2' && document.querySelector('#fModal .cmActor') && !this.isConnected) {
        window.skippedPortrait++
        return null
      }
      return get.call(this, name, ...args)
    }
  })
  await p.goto('http://127.0.0.1/?inspect')
  await ui('homeCar')
  await select('[data-f="cmBook"][data-id="0"]')
  await wait('s.dialog==="cmBook"&&s.paused')
  const refused = await p.evaluate(() => window.skippedPortrait)
  assert(refused > 0)
  assert.equal(await p.locator('.cmActor canvas').count(), 0)
  assert.equal(await p.locator('[data-f="cmArt"]').count(), 0)
  assert.equal(await p.locator('[data-f="cmExhibit"]').count(), 0)
  assert(await p.locator('.cmActor .fArt').isVisible())
  await cm('Greet')
  await cm('Step', 1)
  await cm('Give')
  await cm('Read')
  await cm('Choice', 0)
  await cm('Tab', 2)
  await cm('Lead')
  assert.equal(await p.evaluate(() => window.skippedPortrait), refused)
  const { profile, storage, warning } = await state()
  assert(!storage && !warning)
  assert.equal(profile.home.lead, 1)
  assert(profile.home.crew[1].worn)
  await p.screenshot({ path: dir + '/portrait-fallback.jpg', quality: 94 })
  await select('.fDialogTop [data-f="close"]')
  await select('[data-f="dmOpen"]')
  await select('[data-f="dmTint"][data-id="2"]')
  await select('[data-f="dmSave"]')
  await p.reload()
  await ui('homeCar')
  const after = (await state()).profile.home
  assert.equal(after.lead, 1)
  assert.equal(after.room.finish, 2)
  // THREE logs its one deliberate context allocation failure to console.error.
  assert.equal(errors.length, 1, errors.join('\n'))
  assert.match(errors[0], /^(?:THREE\.WebGLRenderer: ){1,2}Error creating WebGL context\.$/)
  console.log('PASS low-memory fallback kept original portrait, dialogue, support and dorm controls')
} finally {
  await browser.close()
}
