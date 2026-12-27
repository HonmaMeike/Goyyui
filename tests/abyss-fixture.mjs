import { huntTrain } from './hunt-fixture.mjs'
import { validFleet } from '../src/fleetSave.js'
import { Expedition } from '../src/fleetBattle.js'
import { beginLine, chapterAt } from '../src/line.js'
import { crossing } from '../src/lineBattle.js'
import { selectGiant } from '../src/cataclysm/records.js'
import assert from 'node:assert/strict'

export function rematch(id = 5, depth = 0, size = 15) {
  const s = huntTrain(size, 0)
  beginLine(s)
  for (let i = 0; i < 4; i++) {
    if (!s.network.plan) beginLine(s)
    const b = new Expedition(s)
    for (let f = 0; f <= 60 * (b.limit + 1) && !b.result; f++) {
      if (b.waiting) b.choose(0)
      if (b.ride?.incoming) crossing(b, 1, true)
      b.tick(1 / 60)
    }
    assert(b.result?.win)
  }
  assert.equal(chapterAt(s), 4)
  for (let i = 0; i <= id; i++) s.tempest.wins[i] = 1
  s.tempest.wins[id] += depth
  s.tempest.seen = (1 << (id + 1)) - 1
  s.tempest.artifacts = s.tempest.seen
  s.tempest.depth[id] = depth
  assert(selectGiant(s, id))
  s.speed = 1
  s.line.auto = false
  s.tempest.auto = 0
  assert(validFleet(s))
  return s
}
