import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, travel } from '../src/fleetState.js'
import {
  accessible,
  allLines,
  allTracks,
  currentLeg,
  entryAt,
  expressDefaults,
  expressNames,
  expressRoutes,
  lineId,
  pathsBetween,
  setItinerary,
  shortestPaths,
  tracks,
  traversed,
  validNetwork,
  validPath,
} from '../src/railNetwork.js'
import { estimate } from '../src/itinerary.js'
import { railPath } from '../src/atlasLayout.js'
import { suggestion } from '../src/line.js'
import { settleLeg } from '../src/roadEvents.js'
import { networkDialog } from '../src/networkUI.js'
import { commission, workOrder, buildWorks, lightHub } from '../src/railWorks.js'
import { validFleet } from '../src/fleetSave.js'
import { ready, arrive } from './network-fixture.mjs'

const exact = (v, keys) =>
  v && Object.keys(v).length === keys.length && keys.every((k) => Object.hasOwn(v, k))
const whole = (v, min = 0) => Number.isSafeInteger(v) && v >= min
const valid = (s) => validNetwork(s, exact, whole)
function finish(s) {
  s.network.plan.pick = 0
  const leg = currentLeg(s)
  s.wins++
  s.best = 1
  const result = settleLeg(s, leg, 1, 50)
  assert(result && valid(s))
  assert.equal(entryAt(s.network, 0).line, leg.line)
  return result
}
function ride(s, path, risk = false) {
  assert(setItinerary(s, path, risk, true))
  let result
  while (s.network.plan) result = finish(s)
  return result
}
function train() {
  const s = newFleet(1725552000000)
  travel(s, 1)
  return s
}

test('five bidirectional shortcuts require repair and both stamps, even after route cache changes', () => {
  assert.equal(tracks.length, 52)
  assert.equal(allLines, 2 ** 52 - 1)
  assert.equal(allTracks.length, 57)
  assert.deepEqual(expressDefaults(), { bridges: 0, express: 0, redExpress: 0 })
  assert.deepEqual(
    expressRoutes.map(([a, b]) => [a, b]),
    [
      [1, 5],
      [8, 15],
      [16, 23],
      [24, 31],
      [32, 39],
    ],
  )
  for (const [i, [a, b]] of expressRoutes.entries()) {
    const line = 52 + i
    assert.equal(lineId(a, b), line)
    assert.equal(lineId(b, a), line)
    assert.match(railPath(line), /^M[\d. -]+Q[\d. -]+$/)
    assert(!accessible(0, line, 31))
    assert(!validPath(allLines, [a, b]))
    assert(!validPath(allLines, [b, a], 31 ^ (1 << i)))
    assert(validPath(allLines, [b, a], 1 << i))
    assert.deepEqual(shortestPaths(allLines, a, 1 << i)[b], [a, b])
    assert(shortestPaths(allLines, a)[b].length > 2)
    const paths = pathsBetween(allLines, b, a, 31)
    assert.deepEqual(paths[0], [b, a])
    assert(paths.length > 1 && paths.every((path) => validPath(allLines, path, 31)))
    assert(pathsBetween(allLines, b, a)[0].length > 2)
  }
})

test('short journals, reversed loops, active plans and forged shortcut progress', () => {
  const s = train(),
    n = s.network
  ride(s, [0, 1])
  assert(!valid({ ...s, network: { ...n, bridges: 1 } }))
  ride(s, [1, 0, 5])
  assert(!setItinerary(s, [5, 1], false, true))
  n.bridges = 1
  assert(setItinerary(s, [5, 1, 0], true, true, true))
  assert(valid(s))
  const result = finish(s)
  assert.equal(result.loot.alloy, 1)
  assert(!result.row.first && result.row.opened)
  assert.equal(n.express, 1)
  assert.equal(n.redExpress, 1)
  assert.equal(n.lines, 9)
  assert.equal(n.danger, 0)
  for (const fields of [
    { bridges: 0 },
    { bridges: 3 },
    { bridges: 32 },
    { express: 0 },
    { express: 3 },
    { redExpress: -1 },
    { redExpress: 0 },
    { redExpress: 2 },
    { express: 1.2 },
  ])
    assert(!valid({ ...s, network: { ...n, ...fields } }))
  for (const fields of [{ first: true }, { opened: false }, { risk: false }])
    assert(!valid({ ...s, network: { ...n, log: [{ ...n.log[0], ...fields }, ...n.log.slice(1)] } }))
  finish(s)
  finish(s)
  assert.equal(finish(s).loot.alloy, undefined)
  assert(valid(JSON.parse(JSON.stringify(s))))
})

test('auto dispatch, forecast, maps and high risk arrivals preserve all 52 original bits', () => {
  const s = train(),
    n = s.network
  for (const [a, b] of tracks) {
    if (n.at !== a) ride(s, shortestPaths(n.lines, n.at)[a], true)
    ride(s, [a, b], true)
  }
  assert.equal(n.lines, allLines)
  for (const [i, [a, b]] of expressRoutes.entries()) {
    if (n.at !== a) ride(s, shortestPaths(n.lines, n.at)[a])
    n.bridges |= 1 << i
    assert.equal(suggestion(s), b)
    const m = { kind: 'netMap', realm: i, path: [a, b], risk: true, crew: true, step: 1 }
    const before = structuredClone(s)
    const e = estimate(s, m)
    assert.equal(e.leg.line, 52 + i)
    const [, html] = networkDialog({ s }, m)
    assert(html.includes(expressNames[i]))
    assert.deepEqual(s, before)
    assert(ride(s, [a, b]).row.opened)
    assert(traversed(n, e.leg.line))
    assert(!valid({ ...s, network: { ...n, redExpress: n.express } }), 'no earlier high-risk crossing')
    assert(!traversed(n, e.leg.line, true))
    assert(!ride(s, [b, a], true).row.opened)
    assert(traversed(n, e.leg.line, true))
    assert.equal(n.lines, allLines)
    assert.equal(n.danger, allLines)
    assert(valid(JSON.parse(JSON.stringify(s))))
  }
  assert.equal(n.express, 31)
  assert.equal(n.redExpress, 31)
  const [, atlas] = networkDialog({ s }, { kind: 'netAtlas', id: n.at })
  for (const name of expressNames) assert(atlas.includes(name))
})

test('the regional picker and atlas agree for every bridge combination and station pair', () => {
  for (let bridges = 0; bridges <= 31; bridges++) {
    for (let from = 0; from < 40; from++) {
      const paths = shortestPaths(allLines, from, bridges)
      for (let to = 0; to < 40; to++) {
        if (to === from) continue
        const options = pathsBetween(allLines, from, to, bridges)
        assert.deepEqual(paths[to], options[0])
        for (const path of options) assert(validPath(allLines, path, bridges))
      }
    }
  }
})

test('restore each district and fight through all five express lines on one fleet', () => {
  const s = ready(1725552000000),
    n = s.network
  s.pilot.on = true
  for (const [i, [a, b]] of expressRoutes.entries()) {
    for (const to of [b, a]) {
      if (to === n.at) continue
      assert(setItinerary(s, shortestPaths(n.lines, n.at, n.bridges)[to], false, true))
      while (n.plan) arrive(s)
    }
    assert(lightHub(s, i))
    for (const k of [1, 2]) {
      assert(!commission(s, i))
      assert(buildWorks(s, workOrder(s, i, k)))
    }
    assert(!setItinerary(s, [a, b], false, true))
    assert(commission(s, i))
    assert(!commission(s, i))
    const forecast = estimate(s, { path: [a, b], step: 1, risk: false, advance: false })
    assert(setItinerary(s, [a, b], false, true))
    assert(validFleet(JSON.parse(JSON.stringify(s))))
    const battle = arrive(s)
    assert.equal(battle.leg.line, 52 + i)
    assert.equal(battle.leg.sky, forecast.leg.sky)
    assert.equal(battle.result.arrival.loot.alloy, 1)
    assert(traversed(n, battle.leg.line))
  }
  assert.equal(n.express, 31)
  assert(validFleet(JSON.parse(JSON.stringify(s))))
})
