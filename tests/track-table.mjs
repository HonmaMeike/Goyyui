import assert from 'node:assert/strict'
import { adjustTable, startTable, traceTable, turnTrack } from '../src/trackTable.js'
import { tableReady, tableView } from '../src/trackTableUI.js'
import { expressNames, expressRoutes, stations } from '../src/railNetwork.js'

assert.equal(startTable(-2), null)
assert.equal(startTable(5), null)
assert.equal(startTable('1'), null)
assert.equal(tableReady(null), false)
assert.equal(tableReady({ kind: 'rrTable', route: 0 }), false)
for (const ports of [3, 6, 12, 9, 5, 10, 15]) {
  assert.equal(turnTrack(turnTrack(turnTrack(turnTrack(ports)))), ports)
}
assert.equal(turnTrack(9), 3)
assert.equal(turnTrack(5), 10)

const moves = [2, 5, 9, 11, 16, 26]
for (let route = -1; route < expressRoutes.length; route++) {
  const original = startTable(route)
  assert.notDeepEqual(startTable(route, true).tiles, original.tiles)
  for (const replay of [false, true]) {
    const m = { kind: 'rrTable', route, replay }
    const html = tableView({}, m)
    assert.ok(html.includes(route === -1 ? '中央车站' : expressNames[route]))
    if (route >= 0)
      for (const i of expressRoutes[route].slice(0, 2)) assert.ok(html.includes(stations[i].name))
    assert.doesNotMatch(html, /data-f="rrLight"/)
    assert.equal(tableReady(m), false)
    const t = m.table
    const { plan } = t
    assert.equal(plan.goal.filter((kind) => kind === 15).length, Math.max(0, route - 1))
    assert.equal(plan.start % plan.n, 0)
    assert.equal(plan.end % plan.n, plan.n - 1)
    assert.ok(plan.goal.every((k) => [0, 3, 6, 12, 9, 10, 5, 15].includes(k)))
    assert.equal(adjustTable(t, 'tieUndo'), false)
    for (const id of [-1, 0.5, NaN, plan.n ** 2, plan.goal.indexOf(0), plan.goal.indexOf(15)])
      assert.equal(adjustTable(t, 'tieTurn', id), false)
    assert.equal(adjustTable(t, 'tieTurn', plan.start), true)
    assert.equal(traceTable(t).path.length, 0)
    const rotated = t.tiles.slice()
    assert.equal(adjustTable(t, 'tieAuto'), true)
    assert.equal(tableReady(m), true)
    assert.equal(tableReady({ ...m, route: route + 1 }), false)
    assert.equal(tableReady({ ...m, kind: 'rrHub' }), false)
    assert.equal(adjustTable(t, 'tieAuto'), false)
    assert.equal(adjustTable(t, 'tieTurn', plan.start), false)
    assert.equal(adjustTable(t, 'tieUndo'), true)
    assert.deepEqual(t.tiles, rotated)
    assert.equal(adjustTable(t, 'tieReset'), true)
    assert.deepEqual(t, startTable(route, replay))

    for (let step = 0; step < moves[route + 1]; step++) {
      assert.equal(tableReady(m), false)
      assert.equal(adjustTable(t, 'tieHint'), true)
      const { id, count } = t.hint
      assert.ok(count > 0 && count <= 3)
      assert.ok(adjustTable(t, 'tieTurn', id))
      if (count > 1) assert.deepEqual(t.hint, { id, count: count - 1 })
    }
    assert.equal(tableReady(m), true)
    const { path } = traceTable(t)
    assert.deepEqual(
      path.map((p) => p.id),
      plan.order,
    )
    for (const step of path) {
      if (t.tiles[step.id] === 15) assert.equal(step.entry ^ step.exit, 2)
    }
    const ready = tableView({}, m)
    assert.match(ready, /data-f="rrLight"/)
    assert.match(ready, /<animateMotion/)
    assert.doesNotMatch(ready, /data-f="tieAuto"/)
    for (let i = t.moves; i > 0; i--) assert.ok(adjustTable(t, 'tieUndo'))
    assert.equal(t.moves, 0)
    assert.deepEqual(t.tiles, plan.initial)
    assert.equal(tableReady(m), false)
  }
  assert.deepEqual(startTable(route), original)
}
console.log('Track table · six routes and return trips, crossings, hints, undo, reset and dispatch')
