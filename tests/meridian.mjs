import test from 'node:test'
import assert from 'node:assert/strict'
import { newFleet, travel, goalState, goals } from '../src/fleetState.js'
import { validFleet } from '../src/fleetSave.js'
import {
  stations,
  tracks,
  lineId,
  networkDefaults,
  forecastLeg,
  accessible,
  explored,
  hasBit,
  setBit,
  countBits,
  completed,
  stampsFor,
  pathsBetween,
  validPath,
  allLines,
  setItinerary,
  copyNetwork,
  visited,
} from '../src/railNetwork.js'
import { points, railPath } from '../src/atlasLayout.js'
import { realms } from '../src/meridian.js'
import { tripDistance } from '../src/meridianUI.js'
import { wave, Expedition, monsters } from '../src/fleetBattle.js'
import { beginLine } from '../src/line.js'
import { railDistance, support, chargeFactor, voyageTick, recoverMail, targetCourier } from '../src/voyage.js'
import { settleLeg } from '../src/roadEvents.js'
const full = () => {
  const s = newFleet(10100)
  travel(s, 1)
  beginLine(s)
  return new Expedition(s)
}
test('the five painted regions, signals, letters, 3D landmarks and atlas agree', () => {
  assert.equal(stations.length, 40)
  assert.equal(tracks.length, 52)
  assert.equal(points.length, stations.length)
  assert.equal(new Set(points.map(String)).size, stations.length)
  for (const k of ['name', 'letter', 'call', 'landmark'])
    assert.equal(new Set(stations.map((a) => a[k])).size, 40, k)
  for (const [i, a] of stations.entries()) {
    assert.equal(a.realm, Math.floor(i / 8))
    assert(realms[a.realm].name && a.boon && a.landmark)
    const [x, y] = points[i]
    assert(x > 0 && x < 100 && y > 0 && y < 100)
  }
  assert.equal(tracks.filter((_, i) => accessible(0, i)).length, 41)
  for (const [i, [a, b]] of tracks.entries()) {
    assert.equal(lineId(b, a), i)
    assert.equal(lineId(a, b), i)
    assert(accessible(allLines, i))
    assert.match(railPath(i), /^M[\d. -]+Q[\d. -]+$/)
  }
})
test('arithmetic stamps survive an old 13-bit network and exact JSON round trips over bit 31', () => {
  let lines = 0
  for (const i of [51, 0, 31, 35, 32, 50, 15, 8, 38]) {
    lines = setBit(lines, i)
    assert.equal(setBit(lines, i), lines)
    assert.equal(JSON.parse(JSON.stringify({ lines })).lines, lines)
  }
  assert.equal(countBits(lines), 9)
  assert.equal(countBits(allLines), 52)
  assert.equal(explored(allLines), 2 ** 40 - 1)
  assert.equal(explored(8191), 255)
  assert.equal(stampsFor(8191, 0), 255)
  assert.equal(stampsFor(8191, 4), 0)
  for (const realm of realms.keys()) assert(completed(allLines, realm))
  const s = full().s
  s.network.lines = 2 ** 51
  s.network.legs = s.wins = 1
  assert(!validFleet(s), 'disconnected shortcut cannot unlock the entire rail')
  const n = networkDefaults(123)
  n.lines = allLines
  assert.deepEqual(copyNetwork(n), n)
})
test('the shortest opening route north is nine legs and 684 km, initial plans cannot jump a locked siding', () => {
  const n = networkDefaults(1)
  const [north] = pathsBetween(0, 0, 23)
  assert.deepEqual(north, [0, 3, 16, 17, 18, 19, 20, 21, 22, 23])
  assert.equal(tripDistance(n, north), 684)
  assert.equal(tripDistance(n, [...north].reverse()), 684)
  assert(!validPath(0, [8, 12]))
  assert(validPath(allLines, [8, 12]))
  assert(!validPath(allLines, [8, 12, 8]))
  assert(!validPath(0, [31, 39]))
  assert(validPath(allLines, [31, 39]))
  for (const lines of [0, 8191, allLines])
    for (const a of stations.keys()) {
      for (const b of stations.keys()) {
        if (a === b) continue
        const paths = pathsBetween(lines, a, b)
        assert(paths.length >= 1 && paths.length <= 3)
        assert.equal(new Set(paths.map(String)).size, paths.length)
        paths.forEach((path, i) =>
          assert(validPath(lines, path) && (!i || path.length >= paths[i - 1].length)),
        )
      }
    }
})
test('52 route timings are symmetric, every route adds exactly three mail carriers and has a deterministic ending', () => {
  const limits = new Set()
  for (const [from, to] of tracks) {
    const n = networkDefaults(1)
    const leg = forecastLeg(n, from, to, false),
      back = forecastLeg(n, to, from, true)
    const d = railDistance(leg)
    assert.equal(railDistance(back), d)
    limits.add(d)
    for (const level of [1, 5, 12, 31, 100]) {
      const table = wave(level, leg.region, leg)
      assert.deepEqual(table, wave(level, leg.region, leg))
      assert(table.length >= 75 && table.length < 256)
      assert.equal(table.filter((e) => e.courier).length, 3)
      assert(table.every((e, i) => monsters[e.kind] && (!i || e.at >= table[i - 1].at)))
      assert.equal(new Set(table.map((e) => Math.floor(e.at / 4.2 + 0.0001))).size, d / 6)
    }
  }
  assert.deepEqual([...limits].sort(), [66, 72, 78, 84, 90])
})
test('stock departure has more than twice the original enemies and never finishes after the fifth pack', () => {
  const b = full()
  assert.equal(b.wave.length, 75)
  while (b.time < 24 && !b.result) b.tick(1 / 60)
  assert(!b.result)
  for (let i = 0; i < 3700 && !b.result; i++) b.tick(1 / 60)
  assert(b.result?.win && b.time >= 43 && b.time < 60)
  assert.equal(b.voyage.progress, 1)
  assert.equal(b.s.network.at, 1)
  assert(validFleet(b.s))
})
test('free support can be spent once, obeys the combat clock and guards both sides of the 72% threshold', () => {
  const b = full()
  assert(!support(b, 'charge'))
  b.time = 19
  b.cool.pulse = 12
  b.waiting = true
  assert(!support(b, 'cover'))
  b.waiting = false
  assert(!support(b, 'invalid'))
  assert(support(b, 'charge'))
  assert.equal(b.cool.pulse, 0)
  assert(!support(b, 'cover'))
  assert.equal(chargeFactor(b), 1.25)
  b.time = 37
  assert.equal(chargeFactor(b), 1)
  for (const [ratio, expect] of [
    [0.719, 'cover'],
    [0.72, 'charge'],
    [1, 'charge'],
  ]) {
    const c = full()
    c.hp = c.kit.hp * ratio
    c.time = 25.1
    voyageTick(c)
    assert.equal(c.voyage.choice, expect)
    if (expect === 'cover') {
      assert(Math.abs(c.hp / c.kit.hp - ratio - 0.22) < 1e-9)
      assert.equal(c.shield, c.kit.hp * 0.18)
    }
  }
})
test('mail can only be claimed before six seconds and once per valid leg', () => {
  for (const timedOut of [false, true]) {
    const b = full(),
      v = b.voyage
    b.time = v.hunt
    b.enemies = [{ id: 23, courier: true, hp: 1 }]
    assert(targetCourier(b))
    assert.equal(b.focus, 23)
    for (let i = 0; i < 2; i++) recoverMail(b, { courier: true })
    b.time = v.hunt + (timedOut ? 6 : 5.98)
    voyageTick(b)
    recoverMail(b, { courier: true })
    recoverMail(b, { courier: true })
    assert.equal(v.delivered, !timedOut)
    assert.equal(v.secured, timedOut ? 2 : 3)
    assert(!targetCourier(b))
    const s = newFleet(11)
    assert(setItinerary(s, [0, 1], false, true))
    s.network.plan.pick = 0
    const leg = { ...forecastLeg(s.network, 0, 1, false), crew: true, pick: 0 }
    const arrival = settleLeg(s, leg, 1, 100, v.delivered)
    assert.equal(arrival.row.bonus, timedOut ? 68 : 93)
    const before = JSON.stringify(s)
    assert.equal(settleLeg(s, leg, 1, 100, v.delivered), null)
    assert.equal(JSON.stringify(s), before)
  }
})
test('completing a region grants only its own perks, legacy goals are neither lost nor awarded twice', () => {
  const s = full().s
  const status = (id) =>
    goalState(
      s,
      goals.find((g) => g.id === id),
    )
  s.network.lines = 8191
  assert.equal(visited(s), 8)
  assert(status('traverse').ready && status('siding').ready)
  s.claimed.push('traverse', 'siding')
  assert(!status('traverse').ready && !status('siding').ready)
  assert(!status('region1').ready && !status('meridian').ready)
  const b = new Expedition(s)
  assert.deepEqual(b.stamps, [true, false, false, false, false])
  assert.equal(b.shield, b.kit.hp * 0.05)
  s.network.lines = allLines
  for (const id of ['region1', 'region2', 'region3', 'region4', 'meridian', 'spectrum'])
    assert(status(id).ready)
  assert.equal(hasBit(s.network.lines, 51), true)
})
