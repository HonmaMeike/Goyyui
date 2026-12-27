import { play } from './play.mjs'
import assert from 'node:assert/strict'
const sizes = [
  [390, 844],
  [320, 568],
  [360, 640],
  [320, 440],
  [360, 460],
  [380, 460],
  [390, 474],
  [540, 380],
  [460, 320],
  [568, 320],
  [667, 375],
  [844, 390],
  [720, 600],
  [768, 1024],
  [1080, 660],
  [1440, 900],
]
const { p, dir, wait, ui, key, errors, select, browser } = await play({ actionTimeout: 45000 })
const cmd = (name, id) => select(`[data-f="${name}"]` + (id != null ? `[data-id="${id}"]` : ''))
const issues = []
async function check(where, selectors) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const faults = await p.evaluate(
      async ({ where, selectors }) => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        const root = document.querySelector('dialog[open]') || document.querySelector('.fArena')
        const visible = (n) => !!n?.getClientRects().length
        const list = (rule) => [...root.querySelectorAll(rule)].filter(visible)
        const buttons = list(selectors)
        const faults = []
        const label = (b) => (b.dataset.ui || b.dataset.f) + (b.dataset.id ?? '')
        if (!buttons.length) return ['no controls']
        // The preset lens adds a recenter key. A route choice must stay
        // tappable beside it, with dark ink on the first gold ticket.
        for (const button of list('#lineRadio button')) {
          const ink = getComputedStyle(button).color
          for (const text of button.querySelectorAll('strong,small'))
            if (getComputedStyle(text).color !== ink) faults.push([label(button), 'inconsistent ink'])
          const rect = button.getBoundingClientRect()
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
          if (!button.contains(hit)) faults.push([label(button), 'inaccessible route'])
          if (button.scrollWidth > button.clientWidth + 1) faults.push([label(button), 'clipped route'])
        }
        for (const n of [
          root,
          ...list(
            '.nwPlan,.nwDetails,.nwRadio,.nwPaper,.nwChecks,.nwRules,.nwItinerary,.nwForecast,.nwJournal,.fDialogTop,.nwGuide,.nwFooter',
          ),
        ]) {
          if (n.scrollWidth > n.clientWidth + 1)
            faults.push([n.className || n.id, 'wide', n.scrollWidth, n.clientWidth])
        }
        const selected = root.querySelector('.nwSegments [aria-pressed=true]')
        if (selected) {
          const btn = selected.getBoundingClientRect()
          const list = selected.parentElement.getBoundingClientRect()
          if (btn.left < list.left - 1 || btn.right > list.right + 1)
            faults.push(['segment', 'clipped', btn.width, list.width])
        }
        for (const [i, n] of buttons.entries()) {
          const a = n.getBoundingClientRect()
          const r = root.getBoundingClientRect()
          const shortAtlas = where === 'chart' && innerWidth <= 540 && innerHeight <= 474
          const min = shortAtlas && n.matches('.fDialogTop .nwTool') ? 36 : 30
          if (a.width < min || a.height < 28) faults.push([label(n), 'tiny', a.width, a.height])
          if (a.x < r.x - 1 || a.right > r.right + 1) faults.push([label(n), 'outside panel'])
          // On very small screens the radio and book are scrolling pages.
          if (a.top >= r.top && a.bottom <= r.bottom) {
            const hit = document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)
            if (!n.disabled && !n.contains(hit)) faults.push([label(n), 'covered', hit?.className])
          } else if (
            where !== 'radio' &&
            where !== 'book' &&
            where !== 'guide' &&
            !(where === 'chart' && innerHeight <= 474 && innerWidth <= 540)
          ) {
            faults.push([label(n), 'clipped', Math.round(a.y), Math.round(a.bottom)])
          }
          for (const other of buttons.slice(i + 1)) {
            const b = other.getBoundingClientRect()
            if (
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
            )
              faults.push([label(n), 'overlap', label(other)])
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
  await ui('network')
  await wait('s.dialog==="netWorld"', 65000)
  assert.equal(await p.locator('.mdPin').count(), 5)
  await check('world', '.fDialogTop button,.mdPin,.mdOpenAll,.mdGold')
  await cmd('netRealm', 0)
  await wait('s.dialog==="netMap"')
  assert.equal(await p.locator('#fTitle').innerText(), '旧路腹地')
  assert.equal(await p.locator('.nwPin').count(), 8)
  await cmd('netStation', 7)
  await cmd('netAlt')
  await cmd('netRisk', 1)
  await cmd('netCrew', 1)
  await cmd('netLoop')
  await check('chart', '.fDialogTop button,.nwPin,.nwFooter button')
  await cmd('netBook')
  assert.equal(await p.locator('.mdChapters button').count(), 5)
  await check('book', '.fDialogTop button,.mdChapters button,.nwJournal nav button')
  await cmd('back')
  await cmd('netGuide')
  await check('guide', '.fDialogTop button')
  await cmd('back')
  await cmd('netStation', 3)
  await cmd('netRisk', 0)
  await cmd('netCrew', 0)
  await cmd('netGo')
  await wait('s.waiting', 85000)
  await check('radio', '.fDialogTop button,.nwOptions button')
  await cmd('close')
  const controls =
    '#nwEntry,.htEntry,.cameraTools button,#fChallenge,.fToggles button,.fSkill,.fArea,.fReceive,#fResult button'
  await check('fight', controls)
  await cmd('netSignal')
  await cmd('netReply', 0)
  await wait('s.answered')
  await cmd('speed')
  await wait('s.result', 265000)
  await cmd('pause')
  await wait('s.result?.arrival && s.paused')
  await check('arrival', controls)
  await cmd('speed')
  await cmd('pause')
  await wait('s.ride?.serial===1 && s.leg?.from===3 && !s.result', 38000)
  await cmd('pause')
  await cmd('tactics')
  await cmd('push')
  await check('hold', controls)
  await key('h')
  await check('head', controls)
  await key('x')
  await check('orbit', controls)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log('PASS route planner, log, field guide, radio and battle across', sizes.length, 'viewports')
} finally {
  await browser.close()
}
