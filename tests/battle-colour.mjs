// Inspect the packed game while a real first train is on its way. The radio
// must leave the engine visible on a narrow landscape WebView, including
// while crew and weapons occupy the two screen edges.
import { play } from './play.mjs'
import assert from 'node:assert/strict'
const { p, dir, state, touch, errors, browser } = await play({ actionTimeout: 46000 })
const start = Date.UTC(2026, 11, 15, 12)
const step = async (n) => {
  await p.clock.fastForward(n)
  assert.deepEqual(errors, [])
}
async function press(sel) {
  const [x, y, ok] = await p
    .locator(sel + ':visible')
    .first()
    .evaluate(
      (e) => {
        const b = e.getBoundingClientRect(),
          x = b.x + b.width / 2,
          y = b.y + b.height / 2
        return [x, y, e.contains(document.elementFromPoint(x, y)) && !e.disabled]
      },
      null,
      { timeout: 45000 },
    )
  assert(ok, 'not actionable ' + sel + ' at ' + [x, y])
  if (touch) await p.touchscreen.tap(x, y)
  else await p.mouse.click(x, y)
  await step(46)
}
const snap = async (name) =>
  p.screenshot({
    path: dir + '/battle-' + name + '.jpg',
    animations: 'disabled',
    quality: 94,
    timeout: 65000,
  })
const errorsBySize = []
const check = async (name, width, height) => {
  await p.setViewportSize({ width, height })
  await step(27)
  const issues = await p.evaluate(() => {
    const issues = []
    const luma = (rgb) =>
      rgb
        .map((v) => v / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)))
        .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0)
    const colors = (style) =>
      [...style.matchAll(/rgb\((\d+), (\d+), (\d+)\)/g)].map((m) => luma(m.slice(1).map(Number)))
    const one = (s) => document.querySelector(s)
    for (const [parent, items] of [
      ['.fSpeedTip', '#fClock,#fTip'],
      ['.fReceive', '#fBank,small'],
      ['.fBattleTop .fHealth', '.fGauge strong, .fGauge small'],
      ['.fBattleTop .fArea', '.fGauge strong,.fGauge small'],
    ]) {
      const el = one(parent),
        style = getComputedStyle(el)
      if (!el.offsetHeight) continue
      const stops = colors(style.backgroundImage + ' ' + style.backgroundColor)
      if (!stops.length) issues.push(parent + ' has no opaque fill')
      for (const text of el.querySelectorAll(items)) {
        if (!text.offsetHeight) continue
        const [fg] = colors(getComputedStyle(text).color)
        const contrast = Math.min(...stops.map((bg) => (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05)))
        if (contrast < 3.75) issues.push((text.id || parent) + ' contrast ' + contrast.toFixed(1))
      }
    }
    // Probe the warning style independently of live HP, without changing
    // the saved theme, the battle or the march order. Include the amber
    // retry badge, which has a light background even on a damaged train.
    const root = document.documentElement
    const health = one('.fBattleTop .fHealth')
    const active = root.dataset.livery
    const march = health.dataset.march
    const wasLow = health.classList.contains('fLow')
    try {
      health.classList.add('fLow')
      for (const theme of ['sunset', 'orchid', 'carbon']) {
        root.dataset.livery = theme
        for (const mode of ['on', 'hold', 'retry']) {
          health.dataset.march = mode
          const panel = colors(getComputedStyle(health).backgroundImage)
          for (const node of health.querySelectorAll('#fLv,#fBest,#fHP')) {
            if (!node.offsetHeight) continue
            const style = getComputedStyle(node)
            const [text] = colors(style.color)
            const own = colors(style.backgroundColor)
            const stops = own.length ? own : panel
            const contrast = Math.min(...stops.map((bg) => (Math.max(text, bg) + 0.05) / (Math.min(text, bg) + 0.05)))
            if (!Number.isFinite(contrast) || contrast < 4.5)
              issues.push([theme, mode, node.id, 'low armour contrast', contrast])
          }
        }
      }
    } finally {
      root.dataset.livery = active
      health.dataset.march = march
      health.classList.toggle('fLow', wasLow)
    }
    for (const el of document.querySelectorAll(
      '.fBattleTop button,.fBattleBar button,.fFieldTools button,#lineRadio button',
    )) {
      if (!el.offsetHeight) continue
      const name = el.dataset.id || el.dataset.f || el.dataset.ui
      const b = el.getBoundingClientRect()
      const x = b.x + b.width / 2,
        y = b.y + b.height / 2
      if (
        b.width < 28 ||
        b.height < 28 ||
        b.left < 0 ||
        b.right > innerWidth + 1 ||
        b.y < 0 ||
        b.bottom > innerHeight
      )
        issues.push([name, 'edge', b.x, b.width])
      if (!el.contains(document.elementFromPoint(x, y))) issues.push([name, 'covered'])
      if (el.scrollWidth > el.clientWidth + 2) issues.push([name, 'wide', el.scrollWidth - el.clientWidth])
    }
    for (const id of ['pulse', 'repair']) {
      const svg = one('.fSkills [data-id=' + id + '] svg')
      if (!svg.getClientRects().length || getComputedStyle(svg).backgroundImage === 'none')
        issues.push(id + ' missing decal')
    }
    const tip = one('#lineRadio')
    const stage = one('.fFocus').getBoundingClientRect()
    const radio = tip.getBoundingClientRect()
    if (radio.height && radio.bottom > stage.top + stage.height / 2 - 4)
      issues.push(['radio on engine', radio.bottom, stage.top + stage.height / 2])
    return issues
  })
  if (issues.length) errorsBySize.push([name, width, height, issues])
  await snap(name + '-' + width)
}
const until = async (goal, n = 96) => {
  for (let i = 0; i < n; i++) {
    await step(123)
    if (goal(await state())) return
  }
  throw Error(String(goal))
}
try {
  await p.clock.install({ time: new Date(start - 10000) })
  await p.clock.pauseAt(new Date(start))
  await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  await until((s) => s.depot?.view?.draws > 0)
  await press('[data-ui=fleet]')
  await until((s) => s.fleet && s.time >= 1.23)
  await press('[data-f=pause]')
  const paused = (await state()).time
  const sizes = touch
    ? [
        [320, 568],
        [360, 640],
        [375, 667],
        [380, 460],
        [390, 844],
        [430, 932],
        [460, 320],
        [568, 320],
        [667, 375],
        [844, 390],
        [768, 1024],
      ]
    : [
        [1024, 640],
        [1080, 660],
        [1280, 720],
        [1440, 900],
      ]
  for (const [w, h] of sizes) await check('hold', w, h)
  assert.equal((await state()).time, paused)
  const [w, h] = touch ? [390, 844] : [1280, 720]
  await p.setViewportSize({ width: w, height: h })
  await step(55)
  await press('[data-f=pause]')
  await until((s) => s.time > 3)
  for (const [width, height] of touch
    ? [
        [390, 844],
        [568, 320],
        [844, 390],
      ]
    : [[1280, 720]])
    await check('run', width, height)
  await p.setViewportSize({ width: w, height: h })
  await step(60)
  await press('[data-ui=camera]')
  await press('[data-ui=lens]')
  await step(510)
  await snap('head-' + w)
  await press('[data-ui=recenter]')
  await press('[data-f=tactics]')
  await step(250)
  await snap('tactics-' + w)
  await press('.fDialogTop [data-f=close]')
  assert.deepEqual(errors, [])
  assert.deepEqual(errorsBySize, [])
  console.log(
    'PASS engine visibility, signal contrast, pause, decal controls, camera and tactics on',
    sizes.length,
    'screens',
  )
} finally {
  await browser.close()
}
