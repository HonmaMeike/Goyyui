// A 15-car train must fit between the station's two rows, including at a
// head-on angle. Projected controls also have to survive free-camera mode.
import { journey } from './journey-ui.mjs'
import { huntTrain } from './hunt-fixture.mjs'
import assert from 'node:assert/strict'
const sizes = [
  [568, 320],
  [460, 320],
  [320, 460],
  [320, 568],
  [844, 390],
  [1152, 648],
  [360, 780],
  [412, 888],
  [720, 720],
  [393, 633],
  [680, 320],
  [390, 462],
]
await journey(async ({ p, ui, cmd, load, shot, wait, key }) => {
  await load(huntTrain(15, 0))
  await cmd('home')
  await ui('start-rail')
  await wait('s.phase==="stop" && s.train.count===15', 30000)
  const bad = []
  for (const angle of ['side', 'end', 'free']) {
    if (angle === 'end') for (let i = 0; i < 8; i++) await key('ArrowRight')
    if (angle === 'free') {
      await key('x')
      await wait('s.camera.free')
      for (let i = 0; i < 5; i++) await key('ArrowUp')
    }
    for (const [width, height] of sizes) {
      await p.setViewportSize({ width, height })
      const issues = await p.evaluate(async () => {
        await new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))
        const s = window.inspectGame()
        const top = document.querySelector('.railRoute').getBoundingClientRect().bottom
        const bottom = document.querySelector('#stationDock').getBoundingClientRect().top
        const issues = []
        for (const e of s.ends) {
          if (!e.visible || e.x <= 0 || e.x >= innerWidth || e.y <= top || e.y >= bottom)
            issues.push([e, top, bottom])
        }
        const marks = [...document.querySelectorAll('.stationMark')]
        if (marks.length !== 3) issues.push('missing pick-ups')
        const controls = [...document.querySelectorAll('#game button:not([disabled]),.railhp')].filter(
          (el) => el.getClientRects().length,
        )
        for (const el of marks) {
          const a = el.getBoundingClientRect()
          if (!a.width || !el.contains(document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)))
            issues.push('unreachable ' + el.dataset.act)
          for (const other of controls) {
            if (el === other) continue
            const b = other.getBoundingClientRect()
            if (
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1 &&
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1
            )
              issues.push([el.dataset.act, other.dataset.act || other.dataset.ui || other.id])
          }
        }
        return issues
      })
      const label = width + 'x' + height + '-' + angle
      if (issues.length) bad.push([label, issues])
      if (issues.length || [320, 568, 1152].includes(width)) await shot('station-' + label)
    }
  }
  await ui('recenter')
  await ui('pause')
  await ui('menu')
  await ui('fleet')
  assert.deepEqual(bad, [])
  console.log('PASS 15-car train ends, station supplies and camera buttons at 3 angles × 12 sizes')
})
