// Play eight different 12-hour watches from scratch. Once a crew owns all
// six components, take its first fifth-leg rematch for each giant. An
// independently run battle on each profile checks the garage's forecast.
import assert from 'node:assert/strict'
import { newFleet, capacity } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import { selectGiant, equipRelic } from '../src/cataclysm/records.js'
import { compareRelics, trialModes } from '../src/cataclysm/trial.js'
import { giants, relics } from '../src/cataclysm/catalog.js'
import { beginLine, chapterAt } from '../src/line.js'
import { updateOrder } from '../src/lineBattle.js'
import { Expedition } from '../src/fleetBattle.js'
import { assist, catchUp } from '../src/fleetPilot.js'
import { dutyInterval } from '../src/fleetOrders.js'

const ticks = capacity / dutyInterval
const components = [-1, ...relics.keys()]
const names = ['空槽', ...relics.map(([name]) => name)]
const cases = []
function run(s, index, mode) {
  const id = s.tempest.quarry
  assert(equipRelic(s, index))
  assert.equal(s.tempest.depth[id], 0)
  beginLine(s)
  let gates = 0
  const b = new Expedition(s, (event) => {
    if (event === 'gate') gates++
  })
  let ready = mode === 'normal'
  for (let frame = 0; !b.result && frame < 6300; frame++) {
    if (b.waiting) b.choose(0)
    if (!ready) ready = updateOrder(b, mode)
    assist(b)
    b.tick(1 / 60)
  }
  assert(ready && b.result)
  assert(validFleet(s))
  const { win, timeout, taken } = b.result
  if (win) assert.equal(gates, mode === 'abyss' ? 2 : 0)
  assert.equal(s.tempest.depth[id], Number(win && mode === 'abyss'))
  const remaining = win ? Math.max(1, Math.min(100, Math.round((100 * b.hp) / b.kit.hp))) : 0
  return { index, win, remaining, taken, timeout }
}

function check(s, mode) {
  const control = components.map((index) => run(structuredClone(s), index, mode))
  const process = compareRelics(s, mode)
  let step = process.next()
  while (!step.done) step = process.next()
  const { rows, current, best } = step.value
  assert.equal(current, s.tempest.socket)
  assert.deepEqual(rows, current === -1 ? control : control.slice(1))
  const cleared = rows.filter((r) => r.win)
  if (!cleared.length) assert.equal(best, null)
  else {
    const top = cleared.filter((r) => r.remaining === Math.max(...cleared.map((v) => v.remaining)))
    const least = top.filter((r) => r.taken === Math.min(...top.map((v) => v.taken)))
    assert.equal(best, least.some((r) => r.index === current) ? current : least[0].index)
  }
  return { mode, control, best }
}

for (let i = 0; i < 8; i++) {
  const start = Date.UTC(2026, 11, 26) + i * 173053
  const s = newFleet(start)
  s.pilot.on = true
  s.pilot.priority = 'even'
  assert(selectGiant(s, 0))
  s.tempest.loop = true
  beginLine(s)
  const done = new Set()
  for (let tick = 1; tick <= ticks; tick++) {
    const { report } = catchUp(s, start + tick * dutyInterval)
    assert.equal(report.wins + report.losses, 1)
    assert(validFleet(s))
    assert.equal(s.cars.length, 3)
    const q = s.tempest.quarry
    if (s.tempest.artifacts !== 63 || chapterAt(s) !== 4 || s.tempest.wins[q] === 0 || done.has(q)) continue
    done.add(q)
    const untouched = structuredClone(s)
    assert.deepEqual(trialModes(s), ['normal', 'beacon', 'abyss'])
    for (const mode of trialModes(s)) cases.push({ i, tick, q, ...check(s, mode) })
    assert.deepEqual(s, untouched)
    if (done.size === giants.length) break
  }
  console.log('列车', i + 1, '复战样本', done.size, [...done].map((q) => giants[q].name).join(' · '))
}

assert.equal(new Set(cases.map((c) => c.q)).size, giants.length)
console.log(
  '首份和末份样本取自值守轮次',
  Math.min(...cases.map((c) => c.tick)),
  Math.max(...cases.map((c) => c.tick)),
)
console.log(
  '独立对照',
  cases.length * components.length,
  '次。下表为这批存档中自动战斗的胜场数，无法代表玩家胜率。',
)
for (const mode of ['normal', 'beacon', 'abyss']) {
  const group = cases.filter((x) => x.mode === mode)
  const total = group.length
  const picks = group.filter((x) => x.best !== null)
  const wins = names.map((name, i) => name + ' ' + group.filter((x) => x.control[i].win).length)
  console.log(mode, total, wins.join(' · '), '· 试配可胜', picks.length, '· 全部未过', total - picks.length)
  console.log(
    '推荐分布',
    names.map((name, i) => name + ' ' + picks.filter((x) => x.best === i - 1).length).join(' · '),
  )
}
