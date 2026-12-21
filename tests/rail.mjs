import { chromium } from 'playwright'
import { fileURLToPath } from 'node:url'
import { existsSync } from 'node:fs'
import { mkdir, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const root = process.env.RAIL_HTML || fileURLToPath(new URL('../dist/Rail.html', import.meta.url))
const dir = process.env.PLAY_OUTPUT || 'playtest-output'
await mkdir(dir, { recursive: true })
const exe = process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath: exe, args: ['--enable-unsafe-swiftshader'] })
const errors = []
const touch = process.argv.includes('--touch')
const page = await browser.newPage({
  viewport: touch ? { width: 390, height: 844 } : { width: 1080, height: 660 },
  offline: true,
  hasTouch: touch,
  isMobile: touch,
})
const p = page
page.on('pageerror', (e) => errors.push(String(e.stack)))
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text())
})
page.on('requestfailed', (r) => errors.push('request failed ' + r.url().slice(0, 85)))
// Serve a single HTML response from disk. Fail any attempt to fetch other assets.
await page.route('**/*', (route) => {
  if (route.request().url() === 'http://127.0.0.1/?inspect')
    return route.fulfill({ path: root, contentType: 'text/html; charset=utf-8' })
  return route.abort()
})
const state = () => p.evaluate(() => window.inspectGame())
const wait = async (expr, t = 10000) =>
  p.waitForFunction('(()=>{const s=window.inspectGame();return ' + expr + '})()', null, { timeout: t })
const key = async (k) => p.keyboard.press(k)
const select = async (sel) => {
  const loc = p.locator(sel + ':visible').first()
  if (touch && sel.includes('^="loot"')) {
    const rect = await loc.boundingBox({ timeout: 9000 })
    await p.touchscreen.tap(rect.x + rect.width / 2, rect.y + rect.height / 2)
  } else if (touch) await loc.tap({ timeout: 9000 })
  else await loc.click({ timeout: 9000 })
}
const ui = (id) => select('[data-ui="' + id + '"]')
const act = (id) => select('[data-act="' + id + '"]')
const cdp = touch ? await page.context().newCDPSession(page) : null
let held
let touching = false
async function touchInput(type, touchPoints = []) {
  // If a skill ended the leg, both fingers were already lifted. Chromium
  // rejects a second touchEnd without an intervening touchStart.
  if (type === 'touchEnd' && !touching) return
  await cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  touching = type === 'touchStart'
}
const center = async (id, index) => {
  const { x, y, width: w, height: h } = await page.locator('[data-act="' + id + '"]:visible').boundingBox()
  const { width, height } = page.viewportSize()
  assert(x >= -0.8 && y >= -0.8 && x + w <= width + 0.8 && y + h <= height + 0.8, 'out of bounds ' + id)
  return { x: x + w / 2, y: y + h / 2, id: index }
}
const press = async (k) => {
  if (!touch) return key(k)
  if (!touching) return
  const name = { w: 'turbo', q: 'shock', e: 'arc' }[k]
  const button = await center(name, 2)
  await touchInput('touchStart', [held, button])
  await touchInput('touchEnd')
  const current = await state()
  if (current.phase === 'run' && !current.panel) await touchInput('touchStart', [held])
}
async function log(id) {
  const s = await state()
  await writeFile(dir + '/' + id + '.json', JSON.stringify(s, null, 2))
  console.log(
    id,
    JSON.stringify({ ...s, near: undefined, foes: undefined, targets: undefined, graphics: s.graphics?.fps }),
  )
}
async function shot(id) {
  if ((await state()).panel) await p.waitForTimeout(280)
  await p.screenshot({ path: dir + '/' + id + '.jpg', quality: 91 })
  await log(id)
}

const second = process.argv.includes('--south')
const beacon = process.argv.includes('--beacon')
const resume = process.argv.includes('--resume')
const direct = process.argv.includes('--aim') && !touch
async function restore(tag, fields) {
  const start = await state()
  await p.reload()
  await ui('start-rail')
  await wait('s.phase==="stop"')
  const after = await state()
  assert.equal(after.captureFailed, false, 'auto-save')
  for (const k of fields) assert.deepEqual(after[k], start[k], 'restore ' + tag + ' ' + k)
  await checkpoint('resume-' + tag)
}
const equipment = [
  'seed',
  'stage',
  'perks',
  'pending',
  'jobs',
  'team',
  'cars',
  'path',
  'built',
  'level',
  'beacon',
]
const path = second ? ['rust', 'forge', 'hive', 'marsh', 'city'] : ['rust', 'lake', 'hive', 'wind', 'city']
const checkpoint = async (tag) => {
  await shot('rail-' + tag)
  assert.notEqual((await state()).captureFailed, true, 'Bad save at ' + tag)
  assert.deepEqual(errors, [])
}
async function failAndRetry() {
  await key('f')
  const before = await state()
  assert.equal(before.loot, 2)
  if (resume) await restore('supply', [...equipment, 'loot', 'scrap'])
  await key('Enter')
  await wait('s.hp<125', 30000)
  await wait('s.panel==="over"', 65000)
  assert.equal((await state()).hp, 0)
  await checkpoint('loss')
  await ui('retry')
  await wait('s.phase==="stop"&&s.hp===125')
  const retry = await state()
  assert.equal(retry.loot, before.loot)
  assert.equal(retry.scrap, before.scrap)
  await ui('pause')
  await ui('confirm')
  await ui('restart')
  await wait('s.phase==="stop"&&s.loot===3')
}
async function provision(i) {
  await wait('s.phase==="stop"&&s.panel===""')
  assert.equal((await state()).stage, i)
  assert.equal((await state()).loot, 3)
  if (touch) {
    const [width, height] = [
      [390, 844],
      [844, 390],
      [320, 568],
      [1024, 600],
      [568, 320],
    ][i]
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(390)
    await checkpoint('loot-' + i)
    for (let j = 0; j < 3; j++) await select('[data-act^="loot"]')
  } else for (let j = 0; j < 3; j++) await key('f')
  assert.equal((await state()).loot, 0)
  if (touch) await act(i % 2 ? 'ice' : 'gun')
  else await key(i === 1 || i === 3 ? 'Digit2' : 'Digit1')
  assert.equal((await state()).cars.length, 3 + i)
  assert.equal(await p.locator('#shop small').filter({ hasText: '已加装' }).count(), 1)
  const s = await state()
  if (s.hp < s.maxHp - 20 && s.scrap >= 6) await (touch ? act('fix') : key('Digit4'))
  if ((await state()).scrap >= 10) await (touch ? act('up') : key('Digit3'))
  if (i === 0 || i === 4) {
    await act('crew')
    await wait('s.slotsOpen==="crew"')
    if (!i) {
      await act('job-0-2')
      assert.equal((await state()).jobs[0], 2)
      await (touch ? act('job-0-0') : key('Digit1'))
      assert.equal((await state()).jobs[0], 0)
    } else {
      await act('job-0-2')
      await act('job-1-1')
    }
    await checkpoint('crew-' + i)
    await select('.rpDone')
    await wait('!s.slotsOpen')
  }
  if (i === 3 || i === 4) {
    await (touch ? act('route') : key('m'))
    await wait('s.slotsOpen==="path"')
    await checkpoint('route-' + i)
    if (i === 3) {
      await act('chooseRoute')
      await wait('s.panel==="choice"')
      await ui('choice-' + Number(second))
      assert.equal((await state()).path[i], path[i])
    } else await (touch ? select('.rpDone') : key('m'))
  }
  if (i === 4 && beacon) {
    const old = await state()
    assert(old.scrap >= 36, 'save enough scrap for the alternate ending')
    await (touch ? act('beacon') : key('r'))
    await wait('s.panel==="choice"')
    await ui('choice-0')
    assert.equal((await state()).scrap, old.scrap - 36)
    await act('beacon')
    assert.equal((await state()).scrap, old.scrap)
    await act('beacon')
    await ui('choice-0')
    assert.equal((await state()).beacon, true)
  }
  await checkpoint('station-' + i)
  await act('depart')
  if (i === 1) {
    await wait('s.panel==="choice"')
    await checkpoint('fork')
    if (touch) await ui('choice-' + Number(second))
    else await key(second ? 'Digit2' : 'Digit1')
  }
  await wait('s.phase==="run"&&s.enemies>=1', 20000)
  assert.equal((await state()).biome, path[i])
  if (resume && (i === 1 || i === 4)) {
    await restore('leg' + i, equipment)
    await act('depart')
    await wait('s.phase==="run"&&s.enemies>=1')
  }
}
async function fight(i) {
  if (!i && !touch) {
    await wait('s.near.some(o=>o.x>100&&o.x<960&&o.y>155&&o.y<478)', 17000)
    const target = (await state()).near.find((o) => o.x > 70 && o.x < 1000 && o.y > 100 && o.y < 550)
    if (target) await p.mouse.move(target.x, target.y)
    await p.mouse.down()
    await wait('s.shots>0')
    await p.mouse.up()
  }
  if (touch) {
    held = await center('auto', 1)
    await touchInput('touchStart', [held])
  } else await p.keyboard.down('Space')
  await press('w')
  let start = Date.now(),
    midway = false,
    boss = false,
    windup = false
  while (Date.now() - start < 200000) {
    const s = await state()
    if (s.panel || s.phase !== 'run') break
    if ((s.enemies >= 5 || s.barrage) && s.shock <= 0) await press('q')
    if (s.turbo <= 0) await press('w')
    if (s.windup > 0 && s.charge >= 100) {
      if (!windup) {
        windup = true
        await checkpoint('charge')
      }
      if (direct && s.core && s.interrupts === 0) {
        await p.mouse.move(s.core.x, s.core.y)
        await p.mouse.down()
        for (let n = 0; n < 12; n++) {
          const target = await state()
          if (!target.windup) break
          await p.mouse.move(target.core.x, target.core.y)
          await p.waitForTimeout(120)
        }
        await p.mouse.up()
        await wait('s.interrupts>0')
        await checkpoint('manual-stun')
      } else await press('e')
    }
    if (i !== 4 && s.charge >= 100 && s.enemies >= 3) await press('e')
    if (!midway && s.elapsed > 14) {
      midway = true
      await checkpoint('run-' + s.biome)
    }
    if (s.boss && !boss) {
      boss = true
      await checkpoint(s.bossKind)
    }
    await p.waitForTimeout(420)
  }
  if (touch) await touchInput('touchEnd')
  else await p.keyboard.up('Space')
  if (i === 4 && (await state()).phase === 'arrival') {
    await p.waitForTimeout(beacon ? 1930 : 1100)
    if ((await state()).phase === 'arrival') await checkpoint('dawn')
  }
  await wait('s.panel!==""', 15000)
  await checkpoint('end-' + i)
  const s = await state()
  assert(s.hp > 0, 'Lost on leg ' + (i + 1))
  if (i < 4) {
    assert.equal(s.panel, 'choice')
    assert.equal(s.pending.length, 3)
    if (resume && i === 1) await restore('reward', [...equipment, 'loot', 'scrap', 'hp'])
    const id = ['speed', 'split', 'battery', 'arc', 'cryo', 'fuel', 'wall', 'guard'].find((k) =>
      s.pending.includes(k),
    )
    await ui('choice-' + s.pending.indexOf(id))
    const settled = await state()
    assert.equal(settled.perks.length, i + 1)
    assert(settled.perks.includes(id))
    if (i === 1) assert.equal(settled.team, second ? 2 : 3)
    if (i === 3 && second) assert(settled.maxHp >= 180)
  } else {
    assert.equal(s.panel, 'over')
    assert.deepEqual(s.path, path)
    assert(s.arcs > 0)
    assert(s.interrupts > 0)

    const fit = await p.locator('#sheet').evaluate((sheet) => ({
      height: sheet.clientHeight,
      content: sheet.scrollHeight,
      width: sheet.clientWidth,
      right: sheet.scrollWidth,
    }))
    assert(
      fit.height + 1 >= fit.content && fit.width + 1 >= fit.right,
      'end actions clipped: ' + JSON.stringify(fit),
    )
    const saved = s.saves.rail
    assert.equal(saved.wins, 1)
    assert.equal(saved.label, undefined)
    assert.deepEqual(saved.marks, [path[1], path[3], ...(beacon ? ['beacon'] : [])])
    assert(
      await p
        .locator('#sheet')
        .getByText(beacon ? '万家灯火' : '抵达曙光城', { exact: true })
        .isVisible(),
    )
  }
}
try {
  await page.goto('http://127.0.0.1/?inspect')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  await checkpoint('intro')
  if (!second && !touch) await failAndRetry()
  for (let i = 0; i < 5; i++) {
    await provision(i)
    await fight(i)
  }
  await ui('menu')
  await p.reload()
  await ui('log-rail')
  assert.equal(await p.locator('#sheet .token.earned').count(), beacon ? 3 : 2)
  await ui(beacon ? 'inspect-4' : second ? 'inspect-1' : 'inspect-0')
  assert.match(await p.locator('#markHint').textContent(), beacon ? /火种/ : second ? /熔炉/ : /冰封湖/)
  await shot('rail-tickets')
  await ui('resume')
  assert.deepEqual(errors, [])
  console.log('PASS', path.join(' > '))
} catch (err) {
  console.error(err, errors)
  await shot('rail-failure').catch(() => {})
  process.exitCode = 1
} finally {
  await browser.close()
}
