import assert from 'node:assert/strict'
import { play } from './play.mjs'

const { browser, p, ui, state, errors, dir, select } = await play({ actionTimeout: 30000 })
const sizes = [
  [320, 568],
  [360, 640],
  [390, 844],
  [430, 932],
  [380, 460],
  [540, 720],
  [768, 1024],
  [460, 320],
  [568, 320],
  [640, 360],
  [740, 360],
  [844, 390],
  [915, 412],
  [720, 600],
  [1080, 660],
  [1280, 720],
  [1440, 900],
]
const ar = (k) => select('[data-ar="' + k + '"]')
let checks = 0
const issues = []
async function testPanel(label) {
  for (const [width, height] of sizes) {
    await p.setViewportSize({ width, height })
    const problems = await p.evaluate(() => {
      const failures = []
      const root = document.querySelector('.ar-pane') || document.querySelector('.ar-lobby')
      const name = (n) => n?.dataset?.ar || n?.className || n?.tagName
      for (const el of root.querySelectorAll(
        '.ar-scroll,.ar-roster,.ar-title,.ar-action,.ar-orders,.ar-recipes,header,footer,.ar-group,.ar-row,.ar-head,.ar-head nav,.ar-deck,.ar-strip,.ar-options',
      )) {
        if (el.clientWidth && el.scrollWidth > el.clientWidth + 1)
          failures.push([name(el), 'overflow', el.scrollWidth - el.clientWidth])
      }
      const btn = [...root.querySelectorAll('button')].filter(
        (n) => n.offsetWidth && !n.closest('.ar-scroll'),
      )
      for (let i = 0; i < btn.length; i++) {
        const el = btn[i],
          r = el.getBoundingClientRect()
        if (r.top < -0.9 || r.left < -0.9 || r.bottom > innerHeight + 0.9 || r.right > innerWidth + 0.9)
          failures.push([name(el), 'cut'])
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        if (!el.contains(hit) && !el.disabled) failures.push([name(el), 'covered', name(hit)])
        for (const other of btn.slice(i + 1)) {
          const q = other.getBoundingClientRect()
          if (
            Math.min(q.right, r.right) - Math.max(q.left, r.left) > 1 &&
            Math.min(q.bottom, r.bottom) - Math.max(q.top, r.top) > 1
          )
            failures.push([name(el), 'overlap', name(other)])
        }
      }
      return failures
    })
    checks++
    if (problems.length) {
      const id = label + '-' + width + 'x' + height
      issues.push([id, problems])
      console.log(id, JSON.stringify(problems))
      if (issues.length <= 8) await p.screenshot({ path: dir + '/ar-size-' + id + '.jpg', quality: 87 })
    }
  }
  console.log('checked', label)
}
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.goto('http://127.0.0.1/?inspect', { timeout: 75000 })
  await ui('arena')
  await p.evaluate(() => document.fonts.ready)
  await testPanel('fair')
  for (const k of ['pick:head', 'arrange', 'pick:captain', 'history', 'hangar', 'rules']) {
    await ar(k)
    await testPanel(k.replace(':', '-'))
    await ar('close')
  }
  await ar('mode:peak')
  await testPanel('peak')
  await ar('mode:boss')
  await testPanel('boss')
  await ar('start')
  assert.equal((await state()).phase, 'brief')
  await testPanel('brief')
  assert.deepEqual(errors, [])
  assert.equal(issues.length, 0)
  console.log('PASS', checks, 'arena screens')
} finally {
  await browser.close()
}
