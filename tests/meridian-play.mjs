import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { stations } from '../src/railNetwork.js'
import { realms } from '../src/meridian.js'
const { browser, p, ui, wait, dir, select, state, touch, errors } = await play({ actionTimeout: 28000 })
const modal = (name) => wait('s.dialog==="' + name + '"', 30000)
const cmd = (name, id) =>
  select('#fModal [data-f="net' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
const shot = (id) => p.screenshot({ path: dir + '/' + id + '.jpg', quality: 94, animations: 'disabled' })
const back = () => select('#fModal .fDialogTop [data-f="back"]')
const problems = []
async function visible(sel, tag) {
  const misses = await p.evaluate((sel) => {
    const bad = []
    for (const btn of document.querySelectorAll(sel)) {
      const r = btn.getBoundingClientRect()
      if (!r.width) continue
      const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      if (
        !btn.contains(el) ||
        r.x < -0.5 ||
        r.y < -0.5 ||
        r.right > innerWidth + 0.5 ||
        r.bottom > innerHeight + 0.5
      )
        bad.push([
          btn.dataset.f,
          btn.dataset.id,
          btn.textContent.trim().slice(0, 10),
          Math.round(r.x),
          Math.round(r.y),
          el?.className,
        ])
    }
    return bad
  }, sel)
  if (misses.length) {
    problems.push([tag, ...misses])
    console.log('Hidden', tag, JSON.stringify(misses).slice(0, 350))
  }
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  await ui('network')
  await modal('netWorld')
  const original = (await state()).profile.network
  assert.equal(await p.locator('.mdPin').count(), 5)
  const sizes = touch
    ? [
        [390, 844],
        [320, 568],
        [360, 640],
        [414, 896],
        [380, 460],
        [460, 320],
        [568, 320],
        [844, 390],
        [768, 1024],
      ]
    : [
        [1280, 760],
        [1000, 720],
        [860, 530],
        [1920, 1080],
      ]
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(125)
    await shot('atlas-' + width)
    await visible('.mdPin,.mdGold,.mdOpenAll,.fDialogTop button', 'world-' + width)
    await cmd('Land', 2)
    await cmd('Realm', 2)
    await modal('netMap')
    assert.equal(await p.locator('.nwPin').count(), 8)
    await cmd('Station', 23)
    await visible('.nwPin,.nwFooter button,.fDialogTop button', 'route-' + width)
    assert.match(await p.locator('.mdMileage').innerText(), /9 段 · 684 km/)
    assert.equal(await p.locator('.nwSegments button').count(), 9)
    await shot('north-' + width)
    await back()
    await modal('netWorld')
    await cmd('Land', 0)
  }
  await p.setViewportSize({ width: sizes[0][0], height: sizes[0][1] })
  for (const [i, r] of realms.entries()) {
    if (i) await cmd('Land', i)
    await cmd('Realm', i)
    await modal('netMap')
    assert.equal(await p.locator('#fTitle').textContent(), r.name)
    const initial = await p.locator('.nwNames').innerText()
    assert(stations.some((st) => st.realm === i && initial.includes(st.name)))
    for (const [j, a] of stations.entries())
      if (a.realm === i) {
        if (j === 0) continue
        await cmd('Station', j)
        assert((await p.locator('.nwNames').innerText()).includes(a.name))
      }
    await shot('area-' + i)
    await back()
  }
  await cmd('Land', 0)
  await cmd('Book')
  await modal('netBook')
  await shot('postcard')
  assert.match(await p.locator('.nwLetter').innerText(), /钟楼停了十七年/)
  for (const [i, r] of realms.entries()) {
    await cmd('Chapter', i)
    assert((await p.locator('.mdJournal').innerText()).includes(r.chapter))
    if (i) assert.match(await p.locator('.nwLetter').innerText(), /尚未抵达/)
  }
  await cmd('Page', 39)
  await cmd('Locate', 39)
  await modal('netMap')
  assert.match(await p.locator('.nwNames').innerText(), /黎明总站/)
  assert.deepEqual((await state()).profile.network, original)
  assert.deepEqual(problems, [])
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    sizes.length,
    'layouts, 5 lands, 40 station pins and unrevealed letters, 684-km route.',
    touch,
  )
} catch (e) {
  console.log('Page errors', JSON.stringify(errors).slice(0, 400))
  // Preserve the failed assertion even when Chromium cannot capture the page.
  await shot('error').catch((err) => console.warn('Diagnostic screenshot unavailable', err.message))
  throw e
} finally {
  await browser.close()
}
