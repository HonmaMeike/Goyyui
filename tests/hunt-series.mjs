// From one unmodified old save to all six contracts. The clock stays at
// a fixed date to avoid an offline payout. Combat runs in the real renderer.
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { journey } from './journey-ui.mjs'
import { rivals, beaten } from '../src/huntData.js'
import { recommendedThreat } from '../src/huntBattle.js'
import { gearTickets } from '../src/fleetGear.js'

await journey(async ({ p, ui, cmd, load, wait, state, data, shot, backup, touch }) => {
  const raw = await readFile(new URL('./fixtures/rail-fleet-0.7.1.json', import.meta.url), 'utf8')
  const before = await load(raw)
  assert.equal(beaten(before), 0)
  assert.equal(before.cars.length, 7)
  const tickets = gearTickets(before)
  await p.setViewportSize(touch ? { width: 864, height: 412 } : { width: 1152, height: 648 })
  await cmd('settings')
  await cmd('htBoard', undefined, '.fSettings ')
  for (const [i, rival] of rivals.entries()) {
    await wait('s.dialog==="htBoard"')
    // No stop for repairs between contracts. Suppress command and service
    // cars first to preserve hull for the railgun on the fifth train.
    if (!i) await cmd('htTactic', 2)
    assert.equal((await data()).hunt.tactic, 2)
    const level = recommendedThreat(await data(), i)
    assert.equal(await p.locator('#htThreatPick').inputValue(), String(level))
    await cmd('htStart')
    await wait('s.hunt && s.hunt.index===' + i)
    await shot(rival.id + '-entry')
    await wait('s.hunt.time>.8', 45000)
    const battle = (await state()).hunt
    assert.equal(battle.name, rival.name)
    assert.equal(battle.level, level)
    assert(battle.assist)
    assert.equal(battle.tactic, 2)
    await shot(rival.id + '-battle')
    // A rolling contract inherits the train's speed, including the choice
    // made in the previous duel in this same journey.
    assert.equal(battle.speed, i === 0 ? 1 : 2)
    if (!i) await cmd('htSpeed')
    await wait('s.hunt.speed===2 && s.profile.speed===2')
    await wait('s.dialog==="htEnd"', 240000)
    const { result, phase } = (await state()).hunt
    assert(result.win && result.loot.first, rival.name + ' ' + JSON.stringify(result))
    if (rival.id === 'ark') assert.equal(phase, 3)
    const fleet = await data()
    const { wins, cleared } = fleet.hunt.records[i]
    assert.equal(wins, 1)
    assert.deepEqual(cleared, [level])
    assert.equal(beaten(fleet), i + 1)
    assert.equal(gearTickets(fleet), tickets + i + 1)
    assert.deepEqual(fleet.cars, before.cars)
    await shot(rival.id + '-win')
    console.log('PASS', rival.name, 'level', level, result.time, 's, cargo', result.loot.cargo)
    await cmd(i === rivals.length - 1 ? 'htReturn' : 'htNext')
  }
  await wait('s.dialog==="htBoard"')
  await cmd('close', undefined, '.fDialogTop ')
  const archive = JSON.parse(await backup()).run.data
  await p.reload()
  await ui('hunt')
  await wait('s.dialog==="htBoard"', 25000)
  const after = await data()
  assert.deepEqual(after.hunt, archive.hunt)
  assert.equal(beaten(after), rivals.length)
  assert.equal(gearTickets(after), tickets + rivals.length)
  console.log('PASS original 0.7.1 save through six consecutive battles, portable records and reload')
})
