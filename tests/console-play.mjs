// Use real controls on the offline build. Only device APIs are simulated.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { play } from './play.mjs'
const { version } = JSON.parse(await readFile(new URL('../package.json', import.meta.url)))
const { browser, p, ui, state, wait, select, dir, errors, touch, key } = await play({ actionTimeout: 90000 })
const phone = touch ? 'touch' : 'mouse'
const view = touch ? [390, 844] : [1080, 660]
const resize = ([width, height]) => p.setViewportSize({ width, height })
const cmd = (name, id) =>
  select(
    (name === 'settings' ? '.fTopTools ' : ':is(#fModal[open], #veil:not([hidden]) #sheet) ') +
      `[data-f="${name}"]` +
      (id === undefined ? '' : `[data-id="${id}"]`),
  )
const back = () => p.evaluate(() => window.railBack())
const shot = (name) =>
  p.screenshot({
    path: dir + '/console-' + phone + '-' + name + '.jpg',
    quality: 93,
    animations: 'disabled',
    timeout: 90000,
  })
const focus = () => p.evaluate(() => document.activeElement.dataset.ui || document.activeElement.dataset.f)
const faults = []
async function check(name, sizes = [view, [320, 568], [568, 320]]) {
  for (const size of sizes) {
    await resize(size)
    const issues = await p.evaluate(() => {
      const root = document.querySelector('dialog[open]') || document.querySelector('#sheet')
      const errors = []
      if (!root.contains(document.activeElement)) errors.push('focus outside dialog')
      const panels = [root, ...root.querySelectorAll('.fScroll,.tiplist,.upNews')]
      const was = panels.map((el) => el.scrollTop)
      const buttons = root.querySelectorAll('button:enabled,input:enabled:not([type=hidden])')
      for (const el of [...panels, ...buttons]) {
        if (!el.getClientRects().length) continue
        const id = el.dataset.f || el.dataset.ui || el.className
        if (el.clientWidth + 1 < el.scrollWidth) errors.push([id, 'overflow', el.clientWidth, el.scrollWidth])
        if (panels.includes(el)) continue
        // Help has a separate scroller. Its footer must fit without ever
        // scrolling the sheet (even overflow:hidden can scroll in JS).
        if (!root.querySelector(':scope > .tiplist'))
          el.scrollIntoView({ block: 'center', behavior: 'instant' })
        const r = el.getBoundingClientRect()
        const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)
        if (!el.contains(hit)) errors.push([id, 'blocked', hit?.className])
        if (
          r.height < 35 ||
          r.width < 33 ||
          r.top < -1 ||
          r.left < -1 ||
          r.right > innerWidth + 1 ||
          r.bottom > innerHeight + 1
        )
          errors.push([id, 'bounds', Math.round(r.width), Math.round(r.height), Math.round(r.top)])
      }
      panels.forEach((el, i) => (el.scrollTop = was[i]))
      return errors
    })
    if (issues.length) {
      faults.push([name, size, issues])
      console.log(name, size, JSON.stringify(issues).slice(0, 500))
    }
    if (issues.length || size === view) await shot(name + '-' + size.join('x'))
  }
  await resize(view)
}
try {
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.addInitScript((version) => {
    window.RailDevice = {
      saveFile(name, raw) {
        window.archive = raw
      },
      pickSave() {
        window.railReceive(
          btoa(Array.from(new TextEncoder().encode(window.archive), (n) => String.fromCharCode(n)).join('')),
        )
      },
    }
    window.RailUpdates = {
      restore: () => false,
      check: () =>
        queueMicrotask(() => window.railUpdate(btoa(JSON.stringify({ state: 'current', version })))),
    }
  }, version)
  await p.goto('http://127.0.0.1/?inspect', { timeout: 90000 })
  await wait('s.depot?.failed||s.depot?.view?.draws>0', 90000)
  await ui('settings')
  await check('station', [view, [320, 568], [460, 320], [667, 375], [844, 390], [1280, 720]])
  await cmd('picture', 'lite')
  await cmd('motion', 'shake')
  assert.equal(await p.locator('#sheet [data-id="shake"]').getAttribute('aria-pressed'), 'false')
  await cmd('sound')
  assert(!(await state()).sound.on)
  await select('#sheet [data-ui=mix]')
  await ui('track-night')
  await wait('s.sound.on&&s.sound.track==="night"', 30000)
  await check('mixer')
  await select('#sheet input[data-mix="music"]')
  const volume = (await state()).sound.mix.music
  assert(Math.abs(volume - 50) <= 1)
  if (!touch) {
    await key('Home')
    await key('ArrowRight')
    assert.equal((await state()).sound.mix.music, 1)
  }
  await back()
  assert.equal(await focus(), 'mix')
  await cmd('updates')
  await ui('update-toggle')
  await check('updates')
  await key('Escape')
  assert.equal(await focus(), 'console-updates')
  await cmd('notice')
  await check('notice')
  await back()
  await cmd('help')
  await check('help', [view, [280, 280], [320, 568], [568, 320]])
  for (const id of [4, 16, 10, 0]) {
    await ui('chapter-' + id)
    const heading = p.locator('[data-section="' + id + '"]')
    assert(
      await heading.evaluate((el) => {
        const b = el.getBoundingClientRect(),
          parent = el.parentElement.getBoundingClientRect()
        return (
          b.top >= parent.top &&
          b.bottom <= parent.bottom &&
          getComputedStyle(el).backgroundImage.includes('url(')
        )
      }),
    )
    if (id === 10) await shot('guide-crew')
  }
  await key('End')
  assert(await p.locator('#sheet .tiplist').evaluate((el) => el.scrollTop > 0))
  await back()
  await cmd('pilot')
  await check('pilot')
  await cmd('order', 'on')
  await cmd('autoCast', 2)
  await cmd('pilotTab', 'supply')
  await cmd('policy', 'reserve-3')
  await cmd('taskOrder', 'engine')
  await cmd('taskOrder', 'coach')
  await check('policy')
  await cmd('pilotTab', 'report')
  await check('report')
  await back()
  await cmd('log')
  await ui('inspect-1')
  await check('log')
  await ui('backup')
  assert.equal(await p.evaluate(() => JSON.parse(window.archive).game), 'rail.backup')
  await ui('import-rail')
  await wait('s.panel==="import"')
  await check('restore')
  await ui('restore-rail')
  await wait('s.panel==="log"')
  await back()
  await back()
  assert.equal(await focus(), 'settings')
  await p.reload({ timeout: 90000 })
  assert.equal((await state()).sound.mix.music, touch ? volume : 1)
  await wait('s.depot.failed||s.depot.view?.draws>0', 90000)
  await ui('fleet')
  await wait('s.fleet', 60000)
  if ((await state()).dialog === 'idle') await cmd('close')
  const s = (await state()).profile
  assert.equal(s.tempest.fx.shake, false)
  assert.deepEqual(s.tempest.order, ['engine', 'coach'])
  assert.equal(s.pilot.on, true)
  assert.equal(s.pilot.reserve, 20000)
  assert.equal(s.tempest.auto, 2)
  await cmd('settings')
  await check('train')
  if (!touch) {
    const header = p.locator('#fModal .fDialogTop button').first()
    await header.focus()
    await key('Shift+Tab')
    assert(await p.locator('#fModal .cxFinish button:last-child:focus').count())
    await key('Tab')
    assert(await header.evaluate((b) => b === document.activeElement))
  }
  assert.equal(await p.locator('#fModal [data-id=lite]').getAttribute('aria-pressed'), 'true')
  await cmd('export')
  await cmd('import')
  await wait('s.dialog==="import"')
  await check('import')
  await back()
  await cmd('picture', 'sharp')
  await cmd('motion', 'numbers')
  await select('#fModal [data-ui=mix]')
  await back()
  assert.equal(await focus(), 'mix')
  await cmd('updates')
  await back()
  assert.equal(await focus(), 'updates')
  await cmd('privacy')
  await check('privacy')
  await cmd('notice')
  await check('policy-text')
  await back()
  await back()
  assert.equal(await focus(), 'privacy')
  await cmd('help')
  await check('manual')
  await back()
  await cmd('pilot')
  await cmd('order', 'on')
  await cmd('pilotTab', 'supply')
  await cmd('order', 'eco')
  await cmd('policy', 'priority-1')
  await check('train-orders')
  await back()
  await cmd('picture', 'cinema')
  assert.match(await p.locator('#fModal .rigGraphics').innerText(), /省电优先/)
  assert.equal((await state()).graphics.detail, 'cinema')
  await cmd('close')
  const final = (await state()).profile
  assert.equal(final.pilot.on, false)
  assert.equal(final.pilot.eco, true)
  assert.equal(final.pilot.priority, 'even')
  assert.equal(final.tempest.fx.numbers, false)
  assert.deepEqual(final.tempest.order, [])
  assert.deepEqual(errors, [])
  assert.deepEqual(faults, [])
  console.log(
    'PASS',
    phone,
    'station and train settings, mixer, log, policy, pilot, update, persistence, Back and focus',
  )
} finally {
  if (errors.length) console.log(errors.slice(0, 3))
  await browser.close()
}
