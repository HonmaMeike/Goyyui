// A real late-run warning with a live weak point, damage numbers, power,
// view controls and the drift button present at once. No DOM modifications.
import assert from 'node:assert/strict'

// setViewportSize can return before the browser delivers its native resize.
// With the RAF clock paused that can leave the old 3D coordinates under
// the new HTML controls. Advance one frame only after both sizes match.
export async function resizeGame(p, { width, height }, ms) {
  const before = p.viewportSize()
  if (before.width !== width || before.height !== height) {
    const event = await p.evaluateHandle(() => ({
      size: new Promise((resolve) => {
        window.addEventListener('resize', () => resolve([innerWidth, innerHeight]), { once: true })
      }),
    }))
    try {
      await p.setViewportSize({ width, height })
      assert.deepEqual(await event.evaluate((e) => e.size), [width, height])
    } finally {
      await event.dispose()
    }
  }
  await p.clock.fastForward(ms)
}

export async function stormSizes(p, shot, state) {
  const start = p.viewportSize()
  const sizes = [
    [320, 568],
    [360, 640],
    [390, 844],
    [380, 460],
    [460, 320],
    [568, 320],
    [615, 350],
    [616, 350],
    [667, 375],
    [720, 600],
    [768, 1024],
    [780, 520],
    [844, 390],
    [896, 414],
    [960, 540],
    [1024, 768],
    [1080, 660],
    [1366, 768],
    [1440, 900],
    [320, 320],
    [405, 395],
    [430, 551],
    [390, 310],
    [320, 308],
    [355, 340],
    [430, 424],
    [486, 447],
    [600, 600],
    [790, 775],
    [712, 879],
    [912, 1200],
    [1000, 500],
  ]
  const errors = []
  const blocked = []
  for (const [width, height] of sizes) {
    await resizeGame(p, { width, height }, 19)
    const s = await state()
    assert(s.siege?.locked && s.siege.canDrift)
    const { issues, parts } = await p.evaluate((nodes) => {
      const issues = [],
        parts = []
      const check = (el, id) => {
        const r = el.getBoundingClientRect()
        if (!r.width || !r.height) {
          issues.push([id, 'hidden'])
          return
        }
        const x = r.x + r.width / 2,
          y = r.y + r.height / 2
        if (r.x < -0.8 || r.y < -0.8 || r.right > innerWidth + 0.8 || r.bottom > innerHeight + 0.8)
          issues.push([id, 'clipped', r.x, r.y, r.width, r.height])
        const other = document.elementFromPoint(x, y)
        if (!el.disabled && !el.contains(other))
          issues.push([id, 'covered', other?.className || other?.tagName])
        if (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2)
          issues.push([id, 'overflow', el.scrollWidth, el.clientWidth, el.scrollHeight, el.clientHeight])
        if (r.height < 30 || r.width < 30) issues.push([id, 'small', r.width, r.height])
      }
      const selectors = [
        '.fBattleTop .fArea',
        '.vWayTools button',
        '.ct-drift',
        '.ct-power',
        '.ct-grid button',
        '[data-f="skill"][data-id="pulse"]',
        '[data-f="skill"][data-id="repair"]',
        '[data-f="tactics"]',
      ]
      for (const query of selectors) {
        const group = document.querySelectorAll('.fArena ' + query)
        if (!group.length) issues.push([query, 'missing'])
        for (const el of group) check(el, el.dataset.id || query)
      }
      const targets = [
        ...document.querySelectorAll(
          '.fTop button,.fBattleTop,.fFieldTools button,.ct-aim,.ct-drift,.fBattleBar,.fNav',
        ),
      ].filter((el) => !el.hidden && el.offsetWidth)
      for (const [i, { x, y }] of nodes.entries()) {
        if (document.querySelector('.ct-grid [data-id="' + i + '"]')?.disabled) continue
        const over = targets.find((el) => {
          const r = el.getBoundingClientRect()
          return r.left <= x && r.right >= x && r.top <= y && r.bottom >= y
        })
        if (over || x < 0 || y < 0 || x >= innerWidth || y >= innerHeight)
          parts.push([i, Math.round(x), Math.round(y), over?.className || 'off screen'])
      }
      return { issues, parts }
    }, s.beast)
    // Verify the real 3D hit test as well as the screen-space rectangles.
    // Aim at an intact side, then back at the core before resuming combat.
    if (process.argv.includes('--touch') && ((width === 380 && height === 460) || height === 320)) {
      const side = s.siege.parts.findIndex((hp) => hp > 0)
      assert(side >= 0)
      for (const i of [side, 2]) {
        const { x, y } = s.beast[i]
        await p.touchscreen.tap(x, y)
        assert.equal((await state()).siege.aim, i, 'Tap ' + i + ' at ' + width + 'x' + height)
      }
    }
    if (issues.length) errors.push([width, height, issues])
    if (parts.length) blocked.push([width, height, parts])
    if (issues.length || parts.length || process.env.STORM_SHOTS) await shot('size-' + width + 'x' + height)
  }
  await resizeGame(p, start, 19)
  console.log('Giant target occlusions', JSON.stringify(blocked))
  console.log('Control layout issues', JSON.stringify(errors))
  assert.deepEqual(errors, [])
  assert.deepEqual(blocked, [])
  console.log('PASS', sizes.length, 'live drift and targeting layouts')
}

// A pose stored by TrainCamera isn't enough. A second pass for a giant can
// overwrite the render camera, leaving the same point under a changed pose.
// Stop the clock in-game to separate actual camera movement from the rig.
export async function turnDuringWarning(p, touch, press, state, shot) {
  const frame = async () => {
    await p.clock.fastForward(88)
    return state()
  }
  await press('[data-f="pause"]')
  const before = await frame()
  assert(before.paused && before.siege.locked)
  const delta = (after) =>
    Math.max(...before.beast.map(({ x, y }, i) => Math.hypot(x - after.beast[i].x, y - after.beast[i].y)))
  if (touch) {
    const cdp = await p.context().newCDPSession(p)
    const gesture = (type, points) =>
      cdp.send('Input.dispatchTouchEvent', {
        type: 'touch' + type,
        touchPoints: points.map(([x, y], id) => ({ x, y, id })),
      })
    try {
      await gesture('Start', [
        [126, 390],
        [226, 390],
      ])
      for (let i = 1; i <= 5; i++)
        await gesture('Move', [
          [126 + 9 * i, 390 + i * 6],
          [226 + 14 * i, 390 + i * 6],
        ])
      await gesture('End', [])
    } finally {
      await cdp.detach()
    }
  } else {
    await p.mouse.move(463, 326)
    await p.mouse.down({ button: 'right' })
    await p.mouse.move(602, 363, { steps: 5 })
    await p.mouse.up({ button: 'right' })
    await p.mouse.wheel(0, -120)
  }
  await frame()
  const turned = await frame()
  const c = turned.camera
  assert(!c.free && !c.fingers && c.tilt > 0.03 && c.yaw < -0.4 && c.zoom < 0.93, JSON.stringify(c))
  assert(delta(turned) > 10, 'The camera changed but the projected giant did not move')
  assert.equal(turned.time, before.time)
  assert.equal(turned.siege.aim, before.siege.aim)
  await shot('turn')
  if (touch) await press('[data-ui="recenter"]')
  else await p.keyboard.press('z')
  const home = await frame()
  assert.deepEqual(home.camera, before.camera)
  assert(delta(home) < 3, 'Recenter did not restore the giant framing')
  assert.equal(home.siege.wait, before.siege.wait)
  assert.equal(home.siege.dodged, 0)
  await shot('reset')
  await press('[data-f="pause"]')
  console.log('PASS paused camera, pose and projection moved', Math.round(delta(turned)), 'px and returned')
}
