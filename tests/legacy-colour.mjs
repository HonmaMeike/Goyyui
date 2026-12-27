// Open the archived railway and timed rescue through the same log a player sees.
import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { browser, p, touch, dir, act, ui, select, wait, errors } = await play({ actionTimeout: 45000 })
const screens = touch
  ? [
      [390, 844],
      [568, 320],
      [320, 568],
      [844, 390],
    ]
  : [[1080, 660]]
const issues = []
// Labels rendered on light paper used to retain the previous dark theme's
// pale foregrounds. Check text contrast against the shared paper swatch.
const labels = [
  '#sheet .rushInstructions p',
  '#sheet .rushBest',
  '#sheet .savedRun p',
  '#sheet .copy',
  '#sheet #markHint',
  '#portraitGallery .portraitQuote',
  '#portraitGallery .portraitInfo',
  '#game.rail #hpnum',
  '#game.rail #station',
  '#game.rail #signalLine',
  '#game.rail .radioBio p',
  '#game.rail .rpRoles b',
  '#game.rail .rpPath b',
  '#game.rail .rpStatus',
].join(',')
async function check(name, selector, sizes = screens) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(300)
    const bad = await p.locator(selector).evaluateAll((nodes) => {
      const issues = []
      for (const node of nodes) {
        const r = node.getBoundingClientRect()
        if (!r.width || getComputedStyle(node).visibility === 'hidden') continue
        if (
          r.left < -1 ||
          r.top < -1 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1 ||
          node.scrollWidth > node.clientWidth + 1
        )
          issues.push(node.id || node.className || node.dataset.act)
        if (
          node.matches('button:enabled:not(.readOnly)') &&
          !node.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        )
          issues.push('blocked ' + (node.dataset.act || node.dataset.ui))
      }
      return issues
    })
    const faint = await p.locator(labels).evaluateAll((nodes) => {
      const luminance = (rgb) =>
        rgb.reduce((l, c, i) => {
          const v = c / 255
          return l + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
        }, 0)
      // Resolve nested paint variables in the browser. Parsing the raw
      // custom property as hex would silently skip the check for rgb().
      const sample = document.createElement('span')
      sample.style.backgroundColor = 'var(--post-stock)'
      document.body.append(sample)
      const base = getComputedStyle(sample).backgroundColor
      sample.remove()
      if (!base.startsWith('rgb(')) throw Error('missing opaque paper colour ' + base)
      const paper = luminance(base.match(/\d+/g).map(Number))
      if (!Number.isFinite(paper)) throw Error('invalid luminance for ' + base)
      return nodes
        .filter((node) => {
          if (!node.getClientRects().length) return false
          const rgb = getComputedStyle(node).color.match(/\d+/g).slice(0, 3).map(Number)
          return (paper + 0.05) / (luminance(rgb) + 0.05) < 4.5
        })
        .map((node) => node.textContent)
    })
    if (bad.length || faint.length) issues.push({ name, width, bad, faint })
    await p.screenshot({ path: dir + '/legacy-' + name + '-' + width + '.jpg', quality: 90 })
  }
}
const first = [screens[0]]
try {
  await p.goto('http://127.0.0.1/?inspect', { timeout: 60000 })
  await ui('help-rail')
  await check('help', '#sheet,.tiplist,.dialogBtns button')
  await ui('resume')
  await ui('log-rail')
  await ui('inspect-2')
  await check('log', '#sheet,.cxLedger,.markRow,[data-ui="start-rail"],[data-ui="sprint"]')
  await ui('sprint')
  await check('sprint', '#sheet,.rushCrew,.dialogBtns button')
  await ui('resume')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  const controls = '#hud button,#corner button,.railhp'
  await check('stop', controls)
  await act('radio')
  await check('radio', '.rpSheet,.rpDone,.rpClose,.radioFiles')
  await ui('portrait-0')
  await ui('after')
  await check('portrait', '#portraitGallery,.portraitNav button')
  await ui('fold')
  await select('.rpDone')
  await act('route')
  await check('route', '.rpSheet,.rpClose,.rpDone')
  await select('.rpDone')
  await act('gather')
  await act('crew')
  await act('job-0-2')
  await check('crew', '.rpSheet,.rpClose,.rpDone,.rpRoster')
  await select('.rpDone')
  await act('gun')
  await check('shop', controls, first)
  await act('depart')
  await wait('s.phase==="run"')
  await act('turbo')
  await check('battle', controls)
  await ui('camera')
  await check('camera', controls, first)
  await ui('recenter')
  await ui('pause')
  await check('pause', '#sheet,.dialogBtns button')
  await ui('confirm')
  await check('confirm', '#sheet,.dialogBtns button', first)
  await ui('back')
  await ui('menu')
  await ui('log-rail')
  await check('checkpoint', '#sheet,.cxLedger', first)
  await ui('new-rail')
  await check('new', '#sheet,.dialogBtns button', first)
  await select('#sheet [data-ui="log-rail"]')
  await ui('sprint')
  await ui('rush')
  await wait('s.phase==="run" && s.rush')
  await ui('pause')
  await ui('help-rail')
  await check('rush-help', '#sheet,.rushCrew,.dialogBtns button')
  await ui('resume')
  await wait('s.rescue?.phase==="aim"', 90000)
  await check('signal', controls)
  assert.deepEqual(errors, [])
  assert.deepEqual(issues, [])
  console.log('PASS archived railway and timed rescue', screens)
} finally {
  await browser.close()
}
