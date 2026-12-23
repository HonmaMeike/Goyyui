// Real layout in portrait, landscape and short split-screen windows. Only
// scrollable lists may extend vertically beyond their enclosing viewport.
import { play } from './play.mjs'
import assert from 'node:assert/strict'
const sizes = [
  [390, 844],
  [320, 568],
  [360, 640],
  [380, 460],
  [460, 320],
  [568, 320],
  [667, 375],
  [844, 390],
  [720, 600],
  [768, 1024],
  [1080, 660],
  [1440, 900],
]
const { p, dir, wait, ui, errors, select, browser } = await play({ actionTimeout: 20000 })
const cmd = (name, id, from = '') =>
  select(from + '[data-f="' + name + '"]' + (id != null ? '[data-id="' + id + '"]' : ''))
const cm = (name, id) => cmd('cm' + name, id, '#fModal ')
const issues = []
async function check(where, selectors = 'button') {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const faults = await p.evaluate(
      async ({ where, selectors }) => {
        await document.fonts.ready
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const root = document.querySelector('dialog[open]') || document.getElementById('game')
        const list = (rule) => [...root.querySelectorAll(rule)].filter((n) => n.getClientRects().length)
        const label = (n) => (n.dataset.ui || n.dataset.f || n.dataset.act) + (n.dataset.id ?? '')
        const buttons = list(selectors)
        if (!buttons.length) return ['no controls']
        const faults = []
        for (const box of list(
          '.cmAtHome,.cmRight,.cmTabs,.cmSide,.cmIndex,.cmScroll,.dmBase,.dmShop,.dmTop,.dmWorkspace,.cmScript,.cmChapter,.cmGifts,.cmChat,.cmIdentity,.cmSkills,.dmTray',
        )) {
          if (box.scrollWidth > box.clientWidth + 1)
            faults.push([box.className, 'wide', box.scrollWidth, box.clientWidth])
        }
        for (const [index, n] of buttons.entries()) {
          const a = n.getBoundingClientRect()
          let depth = n.parentElement
          while (depth && !['auto', 'scroll'].includes(getComputedStyle(depth).overflowY))
            depth = depth.parentElement
          const r = (depth || root).getBoundingClientRect()
          const l = label(n)
          const actor = n.dataset.f === 'cmGreet'
          const spot = n.dataset.f === 'dmSpot'
          if (!spot && (a.width < 24 || a.height < 24)) faults.push([l, 'tiny', a.width, a.height])
          if (a.x < -1 || a.right > innerWidth + 1 || a.left < r.left - 1 || a.right > r.right + 1)
            faults.push([l, 'outside panel'])
          if (depth && (a.top < r.top || a.bottom > r.bottom)) continue
          if (a.y < -1 || a.bottom > innerHeight + 1) faults.push([l, 'off screen', a.y, a.bottom])
          const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
          if (!n.disabled && !n.contains(hit)) faults.push([l, 'covered', hit?.dataset.f || hit?.className])
          if (actor || spot) continue
          for (const other of buttons.slice(index + 1)) {
            if (['cmGreet', 'dmSpot'].includes(other.dataset.f)) continue
            const b = other.getBoundingClientRect()
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
              faults.push([l, 'overlap', label(other)])
          }
        }
        return faults
      },
      { where, selectors },
    )
    if (faults.length) {
      console.log(where, width, height, JSON.stringify(faults))
      issues.push([where, width, height, faults])
    }
    if (process.env.TRACE_SIZES || faults.length)
      await p.screenshot({ path: dir + '/' + where + width + '.jpg', quality: 92 })
  }
  await p.setViewportSize({ width: 390, height: 844 })
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  await ui('homeCar')
  await wait('s.tab==="cabin"')
  await check('cabin', '.cmAtHome button,[data-f="dmOpen"],[data-f="zoomCab"],[data-f="rotateCab"]')
  await cmd('cmBook', 0)
  await check('journal')
  await cm('Give')
  await cm('Read')
  await check('choice')
  await cm('Choice', 1)
  await check('reply')
  await cm('Tab', 2)
  await cm('Lead')
  await check('skill')
  await cm('Tab', 1)
  await check('level')
  await cm('Index')
  await check('roster')
  await cm('Book', 0)
  await cmd('close', null, '.fDialogTop ')
  await cmd('dmOpen')
  await wait('s.dialog==="dmEdit"')
  await check('editor')
  await cmd('dmCancel')
  await cmd('tab', 'fight')
  await cmd('pause')
  await wait('s.paused')
  await check(
    'combat',
    '#nwEntry,.htEntry,.cameraTools button,#fChallenge,.fToggles button,.fSkill,.fArea,.fReceive,.cmAssist',
  )
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log(
    'PASS cabin, portrait, conversations, growth, support, roster and editor across',
    sizes.length,
    'viewports',
  )
} finally {
  await browser.close()
}
