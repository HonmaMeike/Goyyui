import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { play } from './play.mjs'

const { browser, p, state, errors, wait, dir, ui } = await play({ actionTimeout: 20000 })
const sizes = [
  // Very narrow foldable cover screens and square split-screen windows.
  [280, 653],
  [280, 280],
  [300, 280],
  [313, 655],
  [320, 320],
  [322, 319],
  [370, 342],
  [371, 342],
  [423, 415],
  [424, 415],
  [480, 465],
  [481, 472],
  [495, 494],
  [533, 532],
  [567, 480],
  [581, 580],
  [687, 684],
  [360, 330],
  [390, 310],
  [395, 390],
  [405, 395],
  [413, 407],
  [450, 393],
  [453, 410],
  [481, 455],
  [428, 638],
  [430, 551],
  [500, 500],
  [541, 700],
  [510, 509],
  [600, 532],
  [720, 280],
  [320, 568],
  [360, 640],
  [390, 844],
  [412, 915],
  [430, 932],
  [720, 1280],
  [768, 1024],
  [1024, 1366],
  [380, 460],
  [480, 640],
  [600, 660],
  [460, 320],
  [568, 320],
  [640, 360],
  [667, 375],
  [740, 360],
  [844, 390],
  [896, 414],
  [915, 412],
  [1024, 590],
  [720, 600],
  [900, 609],
  [1024, 768],
  [1080, 660],
  [1280, 720],
  [1440, 900],
  [1920, 1080],
]
const failures = []
const url = 'http://127.0.0.1/?inspect'
// Commands in the scroller must be reachable even below the fold.
async function panelCheck(name, profile) {
  await ui('st-' + name)
  const buttons = p.locator('.ct-sheet button[data-ui]')
  assert((await buttons.count()) > 5)
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const faults = await p.evaluate(() => {
      const root = document.querySelector('.ct-sheet')
      const body = root.querySelector('.ct-body')
      const issues = []
      for (const el of [root, body, ...root.querySelectorAll('.ct-nav, .ct-body>div, button[data-ui]')]) {
        if (!el.getClientRects().length) continue
        const id = el.dataset.ui || el.className
        if (el.clientWidth + 2 < el.scrollWidth) issues.push([id, 'overflow', el.clientWidth, el.scrollWidth])
        if (el.disabled || !el.matches('button')) continue
        el.scrollIntoView({ block: 'center', behavior: 'instant' })
        const r = el.getBoundingClientRect()
        if (
          r.left < -0.9 ||
          r.right > innerWidth + 0.9 ||
          r.top < -0.9 ||
          r.bottom > innerHeight + 0.9 ||
          r.height < 26
        )
          issues.push([id, 'placement', r.toJSON()])
        const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
        if (!el.contains(hit)) issues.push([id, 'behind', hit?.className])
      }
      body.scrollTop = 0
      return issues
    })
    if (faults.length) {
      const key = profile + '-' + name + '-' + width + 'x' + height
      failures.push([key, ...faults])
      console.log(key, JSON.stringify(faults).slice(0, 340))
      if (failures.length <= 9) await p.screenshot({ path: dir + '/st-size-' + key + '.jpg', quality: 89 })
    }
  }
  console.log('checked', profile, name, sizes.length)
}
async function check(name, profile) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const issues = await p.evaluate(async (help) => {
      // JS aligns the coach with the real controls on the next animation frame.
      // Sample the rendered size after layout, including the resize handler.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const rect = (n) => n.getBoundingClientRect()
      const visible = (el) => !!el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden'
      const root = document.querySelector(help ? '#sheet' : '#library')
      const buttons = [...root.querySelectorAll('button[data-ui]')].filter(visible)
      const ids = (el) => el?.dataset.ui || el?.className || el?.nodeName
      const problems = []
      if (help) {
        const tips = root.querySelector('.tiplist')
        const jumpCount = buttons.filter((b) => b.closest('.guideJump')).length
        if (
          jumpCount !== (innerHeight > 420 ? 4 : 0) ||
          buttons.length !== jumpCount + 3 ||
          tips.clientHeight < 40
        )
          problems.push('incomplete guide')
        for (const node of [root, tips, ...buttons])
          if (node.scrollWidth > node.clientWidth + 1) problems.push([ids(node), 'clipped guide'])
      }
      for (const [i, el] of buttons.entries()) {
        const r = rect(el)
        if (el.matches('.tdPin,.brPin')) {
          const label = rect(el.querySelector('span'))
          if (
            label.left < r.left - 0.9 ||
            label.right > r.right + 0.9 ||
            label.top < r.top - 0.9 ||
            label.bottom > r.bottom + 0.9 ||
            el.scrollWidth > el.clientWidth + 1
          )
            problems.push([ids(el), 'clipped label'])
          // Taps near the illustration and the outer edge must reach the same destination.
          for (const fraction of [0.12, 0.88]) {
            const edge = document.elementFromPoint(r.x + r.width * fraction, r.y + r.height * 0.5)
            if (!el.contains(edge)) problems.push([ids(el), 'covered edge', ids(edge)])
          }
        }
        const strip = el.closest('.st-order')
        if (strip) {
          if (el.getAttribute('aria-pressed') === 'false') continue
          if (el.disabled) continue
          if (r.x < rect(strip).x - 1 || r.right > rect(strip).right + 1)
            problems.push([ids(el), 'out of strip'])
        }
        if (r.x < -0.9 || r.y < -0.9 || r.right > innerWidth + 0.9 || r.bottom > innerHeight + 0.9)
          problems.push([ids(el), 'clipped'])
        const hit = document.elementFromPoint(r.x + r.width * 0.5, r.y + r.height * 0.5)
        if (!el.contains(hit) && !el.disabled) problems.push([ids(el), 'under', ids(hit)])
        for (const other of buttons.slice(i + 1)) {
          if (el.contains(other) || other.contains(el)) continue
          const q = rect(other)
          if (
            Math.min(r.right, q.right) - Math.max(r.x, q.x) > 1 &&
            Math.min(r.bottom, q.bottom) - Math.max(r.y, q.y) > 1
          )
            problems.push([ids(el), 'overlap', ids(other)])
        }
      }
      for (const el of root.querySelectorAll('.st-order~.st-pair,.st-drawer,.st-readout,.st-controls')) {
        if (visible(el) && el.scrollWidth > el.clientWidth + 1)
          problems.push([ids(el), 'overflow', el.clientWidth, el.scrollWidth])
      }
      return problems
    }, name === 'help')
    if (issues.length) {
      const id = profile + '-' + name + '-' + width + 'x' + height
      failures.push([id, ...issues])
      console.log(id, JSON.stringify(issues))
      if (failures.length <= 9) await p.screenshot({ path: dir + '/st-size-' + id + '.jpg', quality: 87 })
    }
  }
  console.log('checked', profile, name, sizes.length)
}
try {
  // Even a device that denies WebGL must still allow the player to manage
  // and export a save. The companion play test exercises a real 3D context.
  await p.addInitScript(() => {
    const native = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2' || type === 'webgl') throw new Error('GPU unavailable')
      return native.call(this, type, ...args)
    }
  })
  await p.goto(url, { timeout: 65000 })
  for (const profile of ['new', 'veteran']) {
    if (profile === 'veteran') {
      const raw = readFileSync(new URL('./fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8')
      await p.evaluate((raw) => localStorage.setItem('goyyui.rail.fleet.progress', raw), raw)
      await p.reload({ timeout: 65000 })
    }
    await wait('s.depot?.failed')
    assert.equal((await state()).depot.order.length, profile === 'veteran' ? 7 : 3)
    assert.equal(await p.locator('[data-ui="st-camera"]:visible').count(), 0)
    await check('home', profile)
    await ui('help-rail')
    await wait("s.panel==='help'")
    await check('help', profile)
    await ui('resume')
    await ui('st-work')
    await check('work', profile)
    await ui('st-heads')
    await check('heads', profile)
    await ui('st-work')
    await ui('st-choose1')
    await check('car', profile)
    await ui('st-close')
    await ui('st-haul')
    await panelCheck('storm', profile)
    assert(!(await p.locator('.st-note').isVisible()))
    await ui('st-aim1')
    assert((await p.locator('.st-note').boundingBox()).height < 64)
    await panelCheck('links', profile)
    await panelCheck('vault', profile)
    await ui('st-close')
    await ui('log-rail')
    await wait("s.panel==='log'")
    if (profile === 'veteran') assert(await p.locator('[data-ui="backup"]').isVisible())
    await ui('resume')
  }
  assert.deepEqual(errors, [])
  assert.equal(failures.length, 0)
  console.log('PASS', sizes.length * 16, 'station layouts including a mature fleet without WebGL')
} finally {
  await browser.close()
}
