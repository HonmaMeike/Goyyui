import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { play } from './play.mjs'
const {
  browser,
  p,
  dir,
  errors,
  touch,
  state,
  wait,
  key,
  ui,
  act,
  select,
  shot,
  press,
  startFire,
  endFire,
  signal,
} = await play()
const rescue = process.argv.includes('--rescue')
async function verifyPhoto(from) {
  await ui('photo')
  await p.locator('#album[open]').waitFor()
  await p.locator('#album img').evaluate((image) => image.decode())
  await checkpoint('photo-' + from)
  if (from === 'book') {
    const event = p.waitForEvent('download')
    await ui('keepsake')
    const downloaded = await event
    assert.match(downloaded.suggestedFilename(), /\.webp$/)
    const data = await readFile(await downloaded.path())
    assert.equal(data.toString('ascii', 8, 12), 'WEBP')
    assert(data.length > 10000)
  }
  if (touch) await ui('putaway')
  else await key('Escape')
  await p.locator('#album').waitFor({ state: 'hidden' })
  assert.equal((await state()).panel, from === 'book' ? 'log' : 'over')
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
  'escorts',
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
  await key('a')
  assert.equal((await state()).auto, false)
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
    const blocked = await p.locator('.reward').evaluateAll((nodes) =>
      nodes
        .filter((el) => {
          const r = el.getBoundingClientRect()
          return !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
        })
        .map((el) => el.dataset.act),
    )
    assert.deepEqual(blocked, [], 'station supply covered')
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
  if (rescue && (i === 0 || i === 1 || i === 2 || i === 4)) {
    await (touch ? act('radio') : key('v'))
    await wait('s.slotsOpen==="radio"')
    await checkpoint('radio-' + i)
    assert.equal(await p.locator('#portraitGallery[open]').count(), 0, 'radio tapped through into gallery')
    assert.equal(await p.locator('.radioFiles .rescued').count(), (await state()).escorts.length)
    await (touch ? select('.rpDone') : key('Escape'))
    await wait('!s.slotsOpen')
  }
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
  if (rescue && i === 4) {
    await ui('pause')
    const file = p.waitForEvent('download')
    await ui('export-rail')
    const station = await file
    await station.saveAs(dir + '/rescue-checkpoint.json')
    await ui('resume')
  }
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
  if (process.argv.includes('--orbit')) {
    // Keep an off-axis camera through the live rescue and the titan's
    // windup. A static HUD reticle would miss its projected weak point.
    await key('ArrowLeft')
    await key('ArrowUp')
    assert((await state()).camera.yaw < 0)
  }
  if (!i && !touch) {
    await wait('s.near.some(o=>o.x>100&&o.x<960&&o.y>155&&o.y<478)', 17000)
    const target = (await state()).near.find((o) => o.x > 70 && o.x < 1000 && o.y > 100 && o.y < 550)
    if (target) await p.mouse.move(target.x, target.y)
    await p.mouse.down()
    await wait('s.shots>0')
    await p.mouse.up()
  }
  await startFire()
  await press('w')
  let start = Date.now(),
    midway = false,
    boss = false,
    windup = false
  const seen = new Set()
  let maxRecovered = 0,
    maxShield = 0,
    maxSalvos = 0
  while (Date.now() - start < 200000) {
    const s = await state()
    if (s.panel || s.phase !== 'run') break
    maxRecovered = Math.max(maxRecovered, s.recovered)
    maxShield = Math.max(maxShield, s.barrier)
    maxSalvos = Math.max(maxSalvos, s.salvos)
    if (rescue && s.rescue) {
      const r = s.rescue
      await signal(r)
      if (!seen.has(r.phase) && (r.phase !== 'transfer' || r.age > 0.89)) {
        seen.add(r.phase)
        await checkpoint('signal-' + r.id + '-' + r.phase)
      }
      // Auto-fire stays latched while the player follows the live marker.
      // Avoid queuing skill taps based on an old frame during a cable sweep.
      if (touch && r.phase === 'aim') {
        await p.waitForTimeout(45)
        continue
      }
    }
    if ((s.enemies >= 5 || s.barrage) && s.shock <= 0) await press('q')
    if (s.turbo <= 0) await press('w')
    if (s.windup > 0 && s.charge >= 100) {
      const aim = direct && s.core && s.interrupts === 0
      // Start tracking the live weak point before encoding a screenshot.
      // On a software renderer the readback can otherwise take most of the windup.
      if (aim) {
        await p.mouse.move(s.core.x, s.core.y)
        await p.mouse.down()
      }
      if (!windup) {
        windup = true
        await checkpoint('charge')
      }
      if (aim) {
        for (let n = 0; n < 36; n++) {
          const target = await state()
          if (!target.windup) break
          await p.mouse.move(target.core.x, target.core.y)
          await p.waitForTimeout(120)
        }
        await p.mouse.up()
        await wait('s.interrupts>0')
        // Manual weak-point hits do not consume charge. The titan can die
        // before another windup, especially after reloading the last leg.
        // Verify that the first stun was manual, then actually use the arc.
        const stunned = await state()
        assert.equal(stunned.arcs, s.arcs)
        assert.equal(stunned.charge, 100)
        await press('e')
        await wait('s.arcs>' + stunned.arcs)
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
    await p.waitForTimeout(rescue && s.rescue ? 85 : 390)
  }
  await endFire()
  if (process.argv.includes('--orbit') && !(await state()).panel) await key('z')
  if (i === 4 && (await state()).phase === 'arrival') {
    await p.waitForTimeout(beacon ? 1930 : 1100)
    if ((await state()).phase === 'arrival') await checkpoint('dawn')
  }
  await wait('s.panel!==""', 15000)
  await checkpoint('end-' + i)
  const s = await state()
  assert(s.hp > 0, 'Lost on leg ' + (i + 1))
  const expected = ['kite', 'shield', 'salvo'].filter((_, j) => rescue && i >= [0, 1, 3][j])
  assert.deepEqual(s.escorts, expected)
  if (rescue) {
    console.log('Equipment', i, maxRecovered, maxShield, maxSalvos)
    if (i > 0) assert(maxRecovered > 0, 'drone picked up cargo')
    if (i >= 1) assert(maxShield > 0, 'barrier charged')
    if (i >= 3) assert(maxSalvos > 0, 'twin rockets fired')
  }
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
    if (rescue) await verifyPhoto('win')
    assert.equal(saved.wins, 1)
    assert.equal(saved.label, undefined)
    assert.deepEqual(saved.marks, [
      path[1],
      path[3],
      ...(beacon ? ['beacon'] : []),
      ...(rescue ? ['reunion'] : []),
    ])
    assert(
      await p
        .locator('#sheet')
        .getByText(rescue && beacon ? '全员归队' : beacon ? '万家灯火' : '抵达曙光城', { exact: true })
        .isVisible(),
    )
  }
}
try {
  await p.goto('http://127.0.0.1/?inspect')
  await ui('start-rail')
  await wait('s.phase==="stop"')
  await checkpoint('intro')
  if (!second && !touch && !rescue) await failAndRetry()
  for (let i = 0; i < 5; i++) {
    await provision(i)
    await fight(i)
  }
  await ui('menu')
  await p.reload()
  await ui('log-rail')
  assert.equal(await p.locator('#sheet .token.earned').count(), 2 + Number(beacon) + Number(rescue))
  await ui(beacon ? 'inspect-4' : second ? 'inspect-1' : 'inspect-0')
  assert.match(await p.locator('#markHint').textContent(), beacon ? /火种/ : second ? /熔炉/ : /冰封湖/)
  if (rescue) {
    await verifyPhoto('book')
    await ui('inspect-5')
    assert.match(await p.locator('#markHint').textContent(), /乔禾/)
  }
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
