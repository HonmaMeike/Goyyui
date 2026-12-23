import assert from 'node:assert/strict'
import { tracks } from '../src/soundtrack.js'
import { play } from './play.mjs'

const { browser, p, touch, wait, ui, state, errors, dir, key, select } = await play({ actionTimeout: 20000 })
const capture = (name) =>
  p.screenshot({ path: dir + '/mix-' + (touch ? 'mobile-' : 'desk-') + name + '.jpg', quality: 93 })
const url = 'http://127.0.0.1/?inspect'
const playing = (id) => wait(`s.sound.playing && s.sound.track==='${id}'`, 19000)
async function set(name, value) {
  await p.locator('[data-mix="' + name + '"]').evaluate((range, v) => {
    range.value = v
    range.dispatchEvent(new Event('input', { bubbles: true }))
    range.dispatchEvent(new Event('change', { bubbles: true }))
  }, value)
}
try {
  await p.goto(url, { timeout: 60000 })
  await wait('!s.panel')
  await capture('home')
  await ui('mix')
  await playing('title')
  await capture('library')
  for (const [id] of tracks) {
    await ui('track-' + id)
    await playing(id)
    const s = (await state()).sound
    console.log('decoded', s.track, 'cached', s.cached)
    assert(s.cached <= 2)
    assert.deepEqual(s.unavailable, [])
  }
  await set('music', 0)
  await wait('!s.sound.playing && s.sound.mix.music===0')
  await set('music', 56)
  await set('effects', 38)
  await playing('titan')
  await select('#sheet [data-ui="sound"]')
  await wait('!s.sound.playing && !s.sound.on')
  await ui('track-duel')
  await playing('duel')
  await key('Escape')
  await playing('title')
  await p.reload({ timeout: 60000 })
  // The full 3D platform is rebuilt here. Check the mixer as soon as the
  // offline document has loaded, independent of WebGL animation frames.
  assert.deepEqual((await state()).sound.mix, { music: 56, effects: 38 })
  await ui('arena')
  await playing('night')
  await p.locator('[data-ar="mode:boss"]').click()
  await p.locator('[data-ar="start"]').click()
  await p.locator('[data-ar="engage"]').click({ timeout: 20000 })
  await playing('titan')
  await wait('s.contest.time>1', 30000)
  await key('Escape')
  await wait("s.phase==='pause' && !s.sound.playing")
  const frozen = (await state()).contest.time
  await ui('mix')
  await ui('track-cabin')
  await playing('cabin')
  await ui('resume')
  assert.equal((await state()).contest.time, frozen)
  await key('Escape')
  await playing('titan')
  await wait("s.phase==='run' && s.sound.duck", 48000)
  await key('Escape')
  await p.locator('[data-ar="home"]').click()
  await playing('title')
  await ui('fleet')
  await playing('line')
  // On a slower renderer the music and boss tests may leave cruise idle
  // for a full minute. Dismiss its normal summary before opening settings.
  if ((await state()).dialog === 'idle') {
    await select('#fModal [data-f="close"]')
    await wait('!s.dialog')
  }
  await p.locator('[data-f="settings"]').first().click({ timeout: 16000 })
  await select('#fModal [data-ui="mix"]')
  await ui('track-night')
  await playing('night')
  await ui('resume')
  assert.equal((await state()).panel, '')
  assert.deepEqual(errors, [])
  console.log('PASS offline playlist, pause, volume persistence and arena cues')
} finally {
  if (errors.length) console.error(errors.slice(0, 3))
  await browser.close()
}
