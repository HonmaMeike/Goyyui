// Independent deterministic sweep used across processes and before release.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  forecastLeg,
  networkDefaults,
  tracks,
  stations,
  accessible,
  pathsBetween,
  validPath,
  setBit,
  siding,
  drawSeed,
  weatherTypes,
} from '../src/railNetwork.js'
const digest = createHash('sha256')
let routes = 0,
  forecasts = 0
const skies = Object.fromEntries(Object.keys(weatherTypes).map((key) => [key, 0]))
const signals = Array(8).fill(0)
for (let seed = 1; seed <= 256; seed++) {
  const net = networkDefaults(seed + 1700000000000)
  // Vary the opened lines, walk both directions on every available edge.
  for (const i of tracks.keys())
    if (!siding(i) && drawSeed(net.seed, seed, i, 11) % 2) net.lines = setBit(net.lines, i)
  net.legs = seed * 31
  for (const a of stations.keys()) {
    for (const b of stations.keys()) {
      if (a === b) continue
      const choices = pathsBetween(net.lines, a, b)
      assert(choices.length && choices.length <= 3)
      assert.equal(new Set(choices.map((p) => p.join(','))).size, choices.length)
      for (const path of choices) {
        assert(validPath(net.lines, path) && path[0] === a && path.at(-1) === b)
        assert(path.length >= choices[0].length)
        routes++
      }
    }
  }
  for (const [index, [a, b]] of tracks.entries()) {
    if (!accessible(net.lines, index)) continue
    for (const [from, to] of [
      [a, b],
      [b, a],
    ])
      for (const risk of [true, false]) {
        const leg = forecastLeg(net, from, to, risk, seed % 5)
        const again = forecastLeg({ ...net, legs: net.legs + (seed % 5) }, from, to, risk)
        assert.deepEqual(leg, again)
        assert.equal(leg.line, index)
        assert.equal(leg.region, stations[to].zone)
        assert(Number.isInteger(leg.event) && leg.event >= 0 && leg.event < 8)
        assert(Object.hasOwn(skies, leg.sky))
        if (!risk) assert(leg.event < 6)
        if (risk && (to === 6 || to === 7)) assert.equal(leg.event, to)
        if (leg.event === 7) assert.equal(leg.sky, 'storm')
        signals[leg.event]++
        skies[leg.sky]++
        digest.update(JSON.stringify(leg))
        forecasts++
      }
  }
}
assert(signals.every((n) => n > 0) && Object.values(skies).every((n) => n > 0))
console.log(JSON.stringify({ seeds: 256, routes, forecasts, signals, skies, sha256: digest.digest('hex') }))
