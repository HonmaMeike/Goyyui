import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { checkpoint, initial, validSave, restoreState, routes, legs } from '../src/railJourney.js'
import {
  specialists,
  specialistAt,
  validEscorts,
  advanceCall,
  startCall,
  latch,
  approachSeconds,
  transferSeconds,
  exitSeconds,
  callSnapshot,
} from '../src/railRescue.js'
import { awardsFor, validMarks } from '../src/mementos.js'
import { SaveSlot } from '../src/saves.js'

function until(call, predicate, dt = 1 / 60) {
  for (let i = 0; i < 60 / dt; i++) {
    if (predicate(call)) return
    advanceCall(call, dt)
  }
  assert.fail('Call stalled at ' + JSON.stringify(callSnapshot(call)))
}

test('each signal fits even a boosted trip and allows a second attempt', () => {
  assert.equal(specialistAt(2), undefined)
  assert.equal(specialistAt(4), undefined)
  for (const person of specialists) {
    const { stage, at, duration } = person
    assert.equal(specialistAt(stage), person)
    // W grants up to two 5 s boosts after contact on these legs.
    for (const key of legs[stage]) {
      assert(at + approachSeconds + duration + transferSeconds + 10 * 0.56 < routes[key].length)
    }
    const call = startCall(person)
    assert.equal(latch(call), undefined)
    until(call, (c) => c.phase === 'aim')
    assert.equal(latch(call), 'miss')
    assert.equal(call.left, duration - 0.65)
    const snapshot = callSnapshot(call)
    for (let i = 0; i < 6; i++) assert.equal(latch(call), undefined)
    assert.deepEqual(callSnapshot(call), snapshot)
    for (let j = 0; j < person.sockets.length; j++) {
      until(call, (c) => c.inside)
      assert.equal(latch(call), j + 1 === person.sockets.length ? 'transfer' : 'lock')
      assert.equal(latch(call), undefined)
      assert.equal(call.latched, j + 1)
    }
    until(call, (c) => c.phase === 'aboard')
    assert.equal(call.errors, 1)
    assert.equal(latch(call), undefined)
    until(call, (c) => c.phase === 'done')
    assert.equal(call.latched, person.sockets.length)
  }
})

test('an unattended or partial call expires without a transfer', () => {
  for (const person of specialists) {
    const call = startCall(person)
    until(call, (c) => c.inside)
    if (person.sockets.length > 1) assert.equal(latch(call), 'lock')
    until(call, (c) => c.phase === 'lost')
    assert.equal(call.left, 0)
    assert(!call.inside)
    assert.equal(latch(call), undefined)
    assert.equal(advanceCall(call, exitSeconds), 'done')
  }
})

test('a late miss cancels the last fraction of a second and cannot be reversed', () => {
  const call = startCall(specialists[1])
  until(call, (c) => c.phase === 'aim' && c.left <= 0.65 && !c.inside)
  assert.equal(latch(call), 'lost')
  assert.equal(call.left, 0)
  assert.equal(latch(call), undefined)
  assert.equal(call.latched, 0)
})

test('checkpoint includes only the specialists present before departure', () => {
  const state = initial(117)
  const before = checkpoint(state, [])
  state.escorts.push('kite')
  assert.deepEqual(before.state.escorts, [])
  assert(validSave(before))
  assert(!validSave(checkpoint(state, [])))
  state.stage++
  state.perks.push('cryo')
  const after = checkpoint(state, [])
  assert(validSave(after))
  assert.deepEqual(restoreState(after).escorts, ['kite'])
  assert(!validEscorts(null, 4))
  for (const bad of [
    ['kite', 'kite'],
    ['shield', 'kite'],
    ['salvo', 'shield'],
    ['constructor'],
    [7],
    ['kite', {}],
  ]) {
    assert(!validEscorts(bad, 4))
  }
  for (const subset of [
    [],
    ['kite'],
    ['shield'],
    ['salvo'],
    ['kite', 'salvo'],
    ['shield', 'salvo'],
    ['kite', 'shield', 'salvo'],
  ]) {
    assert(validEscorts(subset, 4))
  }
  assert(!validEscorts(['salvo'], 3))
})

test('genuine 0.2 start and final-station exports upgrade once, without rewriting the original', async () => {
  for (const path of ['./fixtures/rail-0.2.json', './fixtures/rail-0.2-final.json']) {
    const raw = await readFile(new URL(path, import.meta.url), 'utf8')
    const slot = new SaveSlot('rail', validSave, null)
    assert(slot.replace(raw))
    const { run } = slot.value
    const migrated = restoreState(run.data)
    assert.deepEqual(migrated, { ...JSON.parse(raw).run.data.state, escorts: [] })
    assert.equal(run.data.state.escorts, undefined)
    assert(slot.save({ ...run, data: checkpoint(migrated, run.data.supplies) }))
    assert.equal(slot.value.version, 2)
    assert.equal(slot.value.run.data.version, 3)
    const copy = new SaveSlot('rail', validSave, null)
    assert(copy.replace(slot.serialize()))
    assert.deepEqual(copy.value.run, slot.value.run)
    assert(!validSave({ ...run.data, state: { ...run.data.state, escorts: ['kite'] } }))
  }
})

test('the reunion ticket is independent of route, beacon and station jobs', () => {
  const s = { path: ['rust', 'forge', 'hive', 'marsh', 'city'], team: 5, escorts: ['kite', 'shield'] }
  assert.deepEqual(awardsFor('rail', s), ['forge', 'marsh'])
  s.escorts.push('salvo')
  assert.deepEqual(awardsFor('rail', s), ['forge', 'marsh', 'reunion'])
  s.beacon = true
  assert.deepEqual(awardsFor('rail', s), ['forge', 'marsh', 'beacon', 'reunion'])
  assert(validMarks('rail', ['lake', 'forge', 'wind', 'marsh', 'beacon', 'reunion']))
  assert(!validMarks('rail', ['reunion', 'reunion']))
})

import { Rush, RushRecords, storm, rushTrain, rushSignals } from '../src/railRush.js'

test('all three dispatches can run to the last moment without overlapping or cutting off', () => {
  let end = 0
  for (const { person, at } of rushSignals) {
    assert(at > end)
    end = at + approachSeconds + person.duration + transferSeconds + exitSeconds + 0.1
  }
  assert(end < storm.length)
  assert.equal(storm.length, 60)
  assert(!validSave(checkpoint(rushTrain(), [])))
})

test('rush points, flawless grade and local best have no effect on story saves', () => {
  const values = new Map()
  const storage = { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
  const data = new SaveSlot('rail', validSave, storage)
  assert(data.save({ data: checkpoint(initial(167), []), label: '锈湾', detail: '整备' }))
  const baseline = data.serialize()
  const game = new Rush(),
    state = rushTrain(),
    board = new RushRecords(storage)
  state.kills = 11
  game.collect()
  for (const person of specialists) {
    state.escorts.push(person.id)
    assert.equal(game.rescue(3.42), 1170)
  }
  const score = game.report(state, true)
  assert.equal(score.rank, 'S')
  assert.equal(score.score, 3650)
  assert(!board.record(game.report(state, false)))
  assert.equal(board.best, 0)
  assert(board.record(score))
  assert(!board.record(score))
  game.errors++
  assert.equal(game.report(state, true).rank, 'A')
  assert.equal(new RushRecords(storage).best, score.score)
  assert.equal(new SaveSlot('rail', validSave, storage).serialize(), baseline)
  assert.equal(new RushRecords(null).best, 0)
  const blocked = new RushRecords({
    getItem() {
      return 'oops'
    },
    setItem() {
      throw Error('full')
    },
  })
  assert.equal(blocked.best, 0)
  assert(blocked.record(score))
  assert.equal(blocked.storage, null)
  assert.equal(blocked.best, score.score)
})

test('each complete live green band stays readable even when swept at 60 Hz', () => {
  for (const spec of specialists) {
    const call = startCall(spec)
    until(call, (c) => c.inside)
    const begin = call.age
    until(call, (c) => !c.inside)
    assert(call.age - begin >= 0.74)
  }
})
