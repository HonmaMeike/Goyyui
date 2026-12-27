// Offline release HTML, no injected rewards and no seeded pulls. The browser
// clock holds a frame for inspection, while inputs go through hit testing.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { passengers } from '../src/fleetCast.js'
import { personBonus } from '../src/fleetCatalog.js'
import { crewRating, crewPlan } from '../src/crewPlan.js'
import { validFleet } from '../src/fleetSave.js'

const tm = Date.UTC(2026, 11, 21, 12)
const url = 'http://127.0.0.1/?inspect'
const ledger = ({ tickets, draws, medals, copies, sinceSR, sinceSSR, log }) => ({
  tickets,
  draws,
  medals,
  copies,
  sinceSR,
  sinceSSR,
  log,
})
const { p, browser, touch, dir, state, errors } = await play()
const amount = touch ? 'touch' : 'desktop'
const f = (cmd, id) => '[data-f="' + cmd + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]')
const step = async (dt = 64) => {
  await p.clock.fastForward(dt)
  assert.deepEqual(errors, [])
}
const phase = async (expected) => {
  const value = await p.evaluate(() => {
    const dialog = document.querySelector('#arShow[open]')
    return [
      dialog?.dataset.phase || null,
      document.querySelectorAll('#stage canvas').length,
      document.querySelectorAll('#arShow canvas').length,
    ]
  })
  const active = expected === 'track' || expected === 'stamp'
  assert.deepEqual(value, [expected, active ? 0 : 1, active ? 1 : 0])
}
async function press(sel) {
  const el = p.locator(sel + ':visible').first()
  const hit = await el.evaluate(
    (e) => {
      const box = () => {
        const b = e.getBoundingClientRect(),
          x = b.x + b.width * 0.5,
          y = b.y + b.height * 0.5
        return { x, y, ok: e.contains(document.elementFromPoint(x, y)) && !e.disabled }
      }
      if (!box().ok) e.scrollIntoView({ block: 'center', behavior: 'instant' })
      return box()
    },
    null,
    { timeout: 18000 },
  )
  assert(hit.ok, sel + ' cannot be tapped at ' + JSON.stringify(hit))
  if (touch) await p.touchscreen.tap(hit.x, hit.y)
  else await p.mouse.click(hit.x, hit.y)
}
async function click(id, n) {
  return press(f(id, n))
}
async function start() {
  await p.goto(url, { timeout: 95000 })
  await p.evaluate(() => document.fonts.ready)
  for (let i = 0; i < 60; i++) {
    await step(100)
    if ((await state()).depot?.view?.draws > 0) break
  }
  await press('[data-ui=supply]')
  await step(250)
}
const shot = async (name) =>
  p.screenshot({
    path: dir + '/arrival-' + amount + '-' + name + '.jpg',
    quality: 96,
    animations: 'disabled',
    timeout: 50000,
  })
const committed = async () => {
  const { profile, storage, warning } = await state()
  assert(!storage && !warning)
  assert(validFleet(profile))
  const disk = await p.evaluate(() => JSON.parse(localStorage.getItem('goyyui.rail.fleet.progress')).run.data)
  assert.deepEqual(ledger(disk), ledger(profile))
  return ledger(profile)
}
const card = async (row) => {
  await phase('guest')
  const s = (await state()).profile
  const person = passengers[row.id]
  assert.equal(await p.locator('#arShow').getAttribute('data-grade'), String(person.rank))
  assert.equal(await p.locator('#arShow .arGrade').evaluate((e) => e.firstChild.textContent), person.grade)
  assert((await p.locator('#arShow h2').innerText()).includes(person.name))
  const text = await p.locator('.arJob').innerText()
  assert(text.includes('品阶加成 +' + personBonus(person) + '%'))
  assert(text.includes(crewRating(s, row.id).score + '%'))
  assert.equal(await p.locator('.arWing').count(), person.rank === 2 ? 2 : 0)
  const issues = await p.evaluate(() => {
    const elements = ['.arJob', '.arPicture', '.arName h2', '.arSkip', '.arNext', '.arGrade']
    const boxes = elements.map((s) => document.querySelector(s).getBoundingClientRect())
    const bad = elements.filter((_, i) => {
      const b = boxes[i]
      return b.x < -0.5 || b.y < -0.5 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1
    })
    for (const [i, j] of [
      [0, 5],
      [0, 4],
      [1, 2],
      [0, 1],
    ]) {
      const a = boxes[i],
        b = boxes[j]
      if (
        Math.min(a.right, b.right) - Math.max(a.x, b.x) > 4 &&
        Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y) > 4
      )
        bad.push([elements[i], elements[j]])
    }
    return bad
  })
  assert.deepEqual(issues, [], JSON.stringify(p.viewportSize()))
}
try {
  if (touch)
    await p.addInitScript(() => {
      window.RailDevice = {}
    })
  await p.clock.install({ time: new Date(tm - 10000) })
  await p.clock.pauseAt(new Date(tm))
  await p.emulateMedia({ reducedMotion: touch ? 'no-preference' : 'reduce' })
  await start()
  const toggle = () => p.locator('[data-f=ticketShow]').getAttribute('aria-pressed')
  assert.equal(await toggle(), String(touch))
  if (!touch) {
    await click('ticketShow')
    await p.emulateMedia({ reducedMotion: 'no-preference' })
  }
  assert.equal(await toggle(), 'true')
  const initial = (await state()).profile
  await click('recruit', 10)
  const batch = await committed()
  assert.equal(batch.tickets, initial.tickets - 10)
  assert.equal(batch.draws, initial.draws + 10)
  const rows = batch.log.slice(0, 10).reverse()
  assert(rows.some((x) => passengers[x.id].rank > 0))
  await step(866)
  await phase('track')
  assert.equal(await p.locator('dialog[open]').count(), 2)
  assert(await p.evaluate(() => document.activeElement.closest('#arShow') !== null))
  await shot('bridge')
  const back = p.viewportSize()
  if (touch) {
    await p.setViewportSize({ width: 844, height: 390 })
    await step(40)
    await phase('track')
    await p.setViewportSize(back)
  }
  await step(878)
  await phase('stamp')
  await shot('fan')
  await step(445)
  await phase(null)
  assert.equal(await p.locator('.fTicketBack').count(), 10)
  await shot('sealed')
  // One of each naturally drawn grade, with different exit paths.
  const chosen = new Set()
  for (const [index, row] of rows.entries()) {
    const grade = passengers[row.id].grade
    if (chosen.has(grade)) continue
    chosen.add(grade)
    await click('reveal', index)
    await step(230)
    await phase('stamp')
    await step(490)
    await step(730)
    await shot(grade)
    await card(row)
    if (chosen.size === 1) {
      for (const [width, height] of touch
        ? [
            [320, 568],
            [360, 640],
            [568, 320],
            [844, 390],
          ]
        : [
            [760, 932],
            [1240, 624],
            [900, 600],
          ]) {
        await p.setViewportSize({ width, height })
        await step(8)
        await p.evaluate(() =>
          document.getAnimations().forEach((a) => {
            if (isFinite(a.effect.getComputedTiming().endTime)) a.finish()
          }),
        )
        await card(row)
      }
      await p.setViewportSize(back)
      if (touch) assert(await p.evaluate(() => window.railBack()))
      else await p.keyboard.press('Escape')
    } else if (chosen.size === 2) await press('.arSkip')
    else await press('.arNext')
    await step(40)
    await phase(null)
    assert.equal(await p.locator('.fTicketBack').count(), 10 - chosen.size)
    assert.deepEqual(await committed(), batch)
  }
  const unsealed = await p.locator('.fTicketBack').evaluateAll((a) => a.map((e) => +e.dataset.id))
  const ordered = unsealed.map((i) => rows[i]).sort((a, b) => passengers[b.id].rank - passengers[a.id].rank)
  await click('revealAll')
  await step(550)
  await step(766)
  await shot('best')
  await card(ordered[0])
  for (let i = 0; i < 3; i++) await step(2800)
  await phase(null)
  assert.deepEqual(await committed(), batch)
  assert.equal(await p.locator('.fTicketBack').count(), 0)
  await shot('result')
  const s = (await state()).profile,
    plan = crewPlan(s)
  await press('#fModal [data-f=crewPlan]')
  await step()
  await shot('recommend')
  assert.equal((await state()).dialog, 'crewPlan')
  assert.deepEqual((await state()).profile.cars, s.cars)
  if (plan.changes) {
    await click('crewDeploy')
    await step()
    assert.deepEqual(await committed(), batch)
    assert.notDeepEqual((await state()).profile.cars, s.cars)
    await shot('deploy')
    await click('crewUndo')
    await step()
    assert.deepEqual((await state()).profile.cars, s.cars)
  }
  // Two free gifts supply three more real tickets for the single-pull
  // paths. This is a new private test context every time.
  await press('.fDialogTop [data-f=close]')
  await click('tab', 'market')
  await click('market', 1)
  for (const offer of ['welcome', 'morning']) {
    await click('offer', offer)
    await step()
    if ((await state()).dialog) await press('#fModal [data-f=close]')
  }
  assert.equal((await state()).profile.tickets, 3)
  await click('tab', 'draw')
  await click('gearTab', 'crew')
  await click('recruit', 1)
  await step(70)
  await phase('track')
  const single = await committed()
  assert.equal(single.draws, batch.draws + 1)
  await step(2130)
  await step(690)
  await shot('single')
  await card(single.log[0])
  await press('.arNext')
  await step()
  await phase(null)
  await press('.fDialogTop [data-f=close]')
  await click('ticketShow')
  assert.equal(await toggle(), 'false')
  await click('recruit', 1)
  await step()
  await phase(null)
  assert.equal((await state()).dialog, 'results')
  await press('.fDialogTop [data-f=close]')
  await start()
  assert.equal(await toggle(), 'false')
  await click('ticketShow')
  await click('recruit', 1)
  await step(120)
  await phase('track')
  const last = await committed()
  if (touch)
    await p.evaluate(() => {
      window.railSuspend(Date.now())
      window.railResume()
    })
  else await p.evaluate(() => dispatchEvent(new Event('pagehide')))
  await step()
  await phase(null)
  assert.deepEqual(await committed(), last)
  await start()
  assert.deepEqual(await committed(), last)
  assert.equal(last.draws, initial.draws + 13)
  assert.equal(last.tickets, 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    amount,
    '3D departure, tickets, real drops',
    [...chosen].join('/'),
    'grades, ranking, single pulls, skip, return, reduced motion, save and reload',
  )
} catch (e) {
  await shot('failure').catch(() => {})
  console.error(
    'Last state',
    await p.evaluate(() => [
      document.querySelector('#arShow')?.dataset.phase,
      document.querySelector('#fModal')?.dataset.kind,
      document.querySelector('.fShell')?.dataset.page,
    ]),
  )
  throw e
} finally {
  await browser.close()
}
