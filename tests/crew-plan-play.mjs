import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { crewPlan, crewRating } from '../src/crewPlan.js'
import { posts } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'

const { browser, p, dir, errors, touch, ui, key, wait, select, state } = await play({ actionTimeout: 36000 })
const profile = async () => {
  const s = (await state()).profile
  assert(validFleet(s))
  return s
}
const click = (f, id) => select(`[data-f="${f}"]` + (id == null ? '' : `[data-id="${id}"]`))
const shot = (label) =>
  p.screenshot({
    path: dir + '/crew-plan-' + label + '-' + p.viewportSize().width + '.jpg',
    quality: 92,
    animations: 'disabled',
  })
async function sizes(label) {
  const initial = p.viewportSize()
  const issues = []
  const checks = touch
    ? [
        [320, 568],
        [360, 640],
        [370, 740],
        [380, 460],
        [430, 932],
        [460, 320],
        [568, 320],
        [844, 390],
      ]
    : [
        [720, 600],
        [1440, 900],
      ]
  for (const [width, height] of [...checks, [initial.width, initial.height]]) {
    await p.setViewportSize({ width, height })
    await shot(label)
    const broken = await p.evaluate(() => {
      const bad = []
      const modal = document.querySelector('#fModal[open]')
      const grid = document.querySelector('#fCrewGrid')
      if (!modal && grid.clientHeight < 60) bad.push('grid too short ' + grid.clientHeight)
      const sel = modal
        ? '#fModal,.cpBody,.cpStats,.cpPost,.cpActions,.cpActions button'
        : '.fRoster,.cpEntry,.cpEntry button,.fFilters,.fRosterCount'
      for (const el of document.querySelectorAll(sel)) {
        const r = el.getBoundingClientRect()
        if (r.left < -1 || r.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1)
          bad.push([el.className, r.x, r.width, el.scrollWidth])
        if (
          el.tagName === 'BUTTON' &&
          !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          bad.push('covered ' + el.innerText)
      }
      return bad
    })
    if (broken.length) issues.push([width, height, broken])
  }
  assert.deepEqual(issues, [])
}

try {
  await p.clock.setFixedTime(new Date())
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await ui('fleet')
  await wait('s.fleet && s.time>.15', 60000)
  if (touch) await click('tab', 'crew')
  else await key('3')
  await wait('s.tab==="crew"')
  const before = await profile()
  const plan = crewPlan(before)
  assert(plan.changes > 0)
  await sizes('roster')
  await click('crewSort')
  const cards = await p
    .locator('#fCrewGrid .fHas')
    .evaluateAll((els) => els.map((el) => [Number(el.dataset.id), el.querySelector('.cpScore').textContent]))
  for (const [id, score] of cards) assert.equal(crewRating(before, id).score + '%', score)
  assert.deepEqual(
    cards.map(([, score]) => parseInt(score)),
    cards.map(([, score]) => parseInt(score)).sort((a, b) => b - a),
  )
  await click('person', cards[0][0])
  await shot('profile')
  assert.match(await p.locator('.cpRating').innerText(), /SSR \+24%/)
  const badges = await p.locator('.cpRating .cpGrades b').evaluateAll((nodes) => {
    const luminance = (css) =>
      css
        .match(/\d+/g)
        .slice(0, 3)
        .reduce((sum, channel, i) => {
          const c = Number(channel) / 255
          const l = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
          return sum + l * [0.2126, 0.7152, 0.0722][i]
        }, 0)
    return nodes.map((el) => {
      const style = getComputedStyle(el)
      const a = luminance(style.color)
      const b = luminance(style.backgroundColor)
      return [style.backgroundColor, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)]
    })
  })
  assert.equal(badges.length, 3)
  assert.equal(new Set(badges.map(([bg]) => bg)).size, 3)
  for (const [bg, ratio] of badges) assert(ratio >= 4.5, bg + ' rarity label must be readable')
  await key('Escape')
  await click('crewPlan')
  await wait('s.dialog==="crewPlan"')
  assert.equal(await p.locator('.cpChange').count(), plan.changes)
  assert.equal(
    await p.locator('.cpStats strong').first().innerText(),
    String(Number(plan.after.dps.toFixed(2))),
  )
  await sizes('preview')
  assert.deepEqual((await profile()).cars, before.cars)
  if (touch) await click('crewDeploy')
  else {
    await p.locator('[data-f="crewDeploy"]').focus()
    await key('Enter')
  }
  await wait('document.querySelector("[data-f=crewUndo]")')
  assert.deepEqual(
    posts(await profile()).map((t) => t.person),
    plan.rows.map((row) => row.to),
  )
  await shot('deployed')
  await click('close')
  await click('crewPlan')
  await click('crewUndo')
  assert.deepEqual((await profile()).cars, before.cars)
  await select('#fModal [data-f="toCrew"]')
  assert.equal(await p.locator('[data-by="status"]').inputValue(), '已招募')
  const worker = plan.rows.find((row) => row.from !== null).from
  await click('person', worker)
  await click('place')
  assert.match(await p.locator('[data-f="moveTo"]').first().innerText(), /专长/)
  await key('Escape')
  await click('rest')
  assert(posts(await profile()).some((t) => t.person === null))
  await click('staff')
  assert(posts(await profile()).every((t) => t.person !== null))
  assert.deepEqual(errors, [])
  console.log(
    touch ? 'Touch' : 'Keyboard and mouse',
    'crew ratings, preview, deployment, undo, manual rest and refill passed',
  )
} finally {
  await browser.close()
}
