// Walk the published game through the actual coach, never call its controller.
// On desktop we keep our tickets. On the phone the player elects to spend one.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { validFleet } from '../src/fleetSave.js'

const { p, browser, dir, ui, key, select, wait, touch, errors, state } = await play({ actionTimeout: 35000 })
const cmd = (name, id) => select(`[data-f="${name}"]` + (id == null ? '' : `[data-id="${id}"]`))
const coach = (name) => select(`[data-guide-act="${name}"]`)
const label = touch ? 'phone' : 'desk'
const url = 'http://127.0.0.1/?inspect'
async function home() {
  await p.goto(url, { timeout: 75000 })
  await wait('s.depot?.view?.draws>0', 60000)
  await p.evaluate(() => document.fonts.ready)
}
const shot = (name) =>
  p.screenshot({
    path: dir + '/coach-' + label + '-' + name + '.jpg',
    quality: 94,
    animations: 'disabled',
    timeout: 45000,
  })
const step = async (id, includes = '') => {
  await wait(
    `s.guide === "${id}" && document.querySelector('.coachLayer[data-step="${id}"] .coachSay p')?.innerText.includes(${JSON.stringify(includes)})`,
    30000,
  )
  await p.locator('.coachCard:visible').waitFor()
  // The ring must point at the real control, never the helper itself.
  const issues = await p.evaluate(() => {
    const rect = (element) => element.getBoundingClientRect()
    const ring = rect(document.querySelector('.coachRing'))
    const card = rect(document.querySelector('.coachCard'))
    const issues = []
    if (card.left < -1 || card.right > innerWidth + 1 || card.top < -1 || card.bottom > innerHeight + 1)
      issues.push(['outside', card.toJSON()])
    if (ring.height && ring.width) {
      const target = document.elementFromPoint(ring.x + ring.width / 2, ring.y + ring.height / 2)
      if (!target || target.closest('.coachLayer')) issues.push(['obscured', ring.toJSON()])
    }
    return issues
  })
  assert.deepEqual(issues, [], id + ' ' + JSON.stringify(issues))
}
try {
  await home()
  await step('train', '我是汐月')
  await shot('welcome')
  await coach('fold')
  await p.locator('.coachResume:visible').waitFor()
  await coach('expand')
  await step('train')
  await coach('skip')
  await home()
  assert.equal((await state()).guide, 'off')
  assert.equal(await p.locator('.coachLayer').count(), 0)
  await ui('help-rail')
  await ui('coach')
  await step('train')
  await coach('menu')
  await wait('s.panel === "lessons"')
  assert.equal(await p.locator('.coachList button').count(), 7)
  await shot('book')
  await ui('lesson-train')
  await select('.st-controls .st-work')
  await step('train', '铆币')
  await shot('engine')
  const initial = (await state()).depot
  await ui('st-upgrade')
  await step('train', '动力提升')
  assert.equal((await state()).depot.level, initial.level + 1)
  await ui('st-close')
  await step('leave')
  await home()
  await step('leave')
  assert.equal((await state()).depot.coins, initial.coins - 120)
  await ui('fleet')
  await wait('s.fleet && s.tab==="fight" && s.targets.length && !s.cool.pulse', 50000)
  await step('pulse')
  if (touch) await cmd('skill', 'pulse')
  else await key('Space')
  await step('repair')
  await shot('battle')
  await coach('next')
  await step('auto')
  await coach('next')
  await step('route')
  await cmd('chooseStage')
  await step('route', '输入关卡')
  await coach('next')
  await step('draw')
  await cmd('tab', 'draw')
  await step('draw', '招募券')
  const tickets = (await state()).profile.tickets
  if (touch) {
    await cmd('recruit', 1)
    // A single ticket opens automatically. Only ten-pulls have unopened cards.
    await wait('s.dialog==="results" && !document.querySelector("#arShow")', 45000)
    await step('draw', '上车啦')
    await select('.fGatherResults [data-f="close"]')
  } else await coach('next')
  await step('crew')
  assert.equal((await state()).profile.tickets, tickets - Number(touch))
  await cmd('tab', 'crew')
  await step('crew', '强度推荐')
  const prior = (await state()).profile.cars
  await cmd('crewPlan')
  await step('crew', '对比')
  await shot('crew')
  if (touch) {
    await cmd('crewDeploy')
    await step('crew', '到岗')
    assert.notDeepEqual((await state()).profile.cars, prior)
    await select('.fDialogTop [data-f="close"]')
  } else {
    await coach('next')
    assert.deepEqual((await state()).profile.cars, prior)
  }
  await step('gun')
  await cmd('tab', 'garage')
  await step('gun', '铁壁战车')
  await cmd('car', 'guard')
  await step('gun', '炮手')
  await cmd('gun', 0)
  await step('gun', '同名卡')
  const arsenal = (await state()).profile.gear
  await coach('next')
  await step('mount')
  await shot('mount')
  await coach('next')
  await step('map')
  const outcome = (await state()).profile
  assert.deepEqual(outcome.gear, arsenal)
  assert(validFleet(outcome))
  await coach('next')
  await home()
  assert.equal((await state()).guide, 'off')
  await ui('help-rail')
  await ui('coach')
  await coach('menu')
  await ui('lesson-map')
  await step('map', '世界地图')
  await coach('next')
  await step('tide')
  await coach('next')
  await step('boss')
  await coach('next')
  await step('done')
  await shot('done')
  await coach('next')
  assert.equal((await state()).guide, 'off')
  assert.equal(await p.locator('.coachLayer').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'PASS',
    label,
    'real upgrade, resume, manual fire, recruit/keep voucher, deploy/keep crew, hardpoint, graduation and replay',
  )
} catch (e) {
  console.error(
    'Last prompt',
    await p
      .locator('.coachLayer')
      .first()
      .textContent({ timeout: 1000 })
      .catch(() => '-'),
    errors,
  )
  await shot('failure').catch(() => {})
  throw e
} finally {
  await browser.close()
}
