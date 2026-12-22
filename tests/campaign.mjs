import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SaveSlot } from '../src/saves.js'
import { FleetSlot } from '../src/fleetSave.js'
import { validSave } from '../src/railJourney.js'
import { RushRecords, rushKey } from '../src/railRush.js'
import { MAX_BACKUP_SIZE, backupFile, readBackup, restoreBackup, recoverBackup } from '../src/campaign.js'
import { huntTrain } from './hunt-fixture.mjs'

const file = (id) => readFileSync(new URL('./fixtures/rail-' + id + '.json', import.meta.url), 'utf8')
function disk() {
  const m = new Map()
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }
}
function open(storage = disk()) {
  const story = new SaveSlot('rail', validSave, storage),
    fleet = new FleetSlot(storage),
    rush = new RushRecords(storage)
  return {
    story,
    fleet,
    rush,
    storage,
    export: () => backupFile(story, fleet, rush.read()),
    restore: (raw, pending) => restoreBackup(raw, story, fleet, rush, pending),
  }
}
const old = file('0.2'),
  prior = file('fleet-0.7.3')
const source = open()
assert(source.story.replace(old))
assert(source.fleet.persist(huntTrain(15, 6)))
source.rush.record({ survived: true, score: 3402 })
const raw = source.export(),
  parsed = JSON.parse(raw)
const journal = 'goyyui.rail.restore'

test('one file takes a 0.2 station, 15-car refit, 6 pursuit records, receipts and rush high score to a clean install', () => {
  const first = open()
  assert.equal(first.export(), null)
  assert.equal(first.restore(raw), 'ok')
  const next = open(first.storage)
  assert.deepEqual(next.story.value.run, source.story.value.run)
  assert.deepEqual(next.fleet.value.run, source.fleet.value.run)
  assert.equal(next.rush.read(), 3402)
  assert.equal(next.storage.getItem(journal), null)
  const prev = next.fleet.raw
  assert.equal(next.restore(raw), 'ok')
  assert.deepEqual(next.fleet.value.run.data.freight, source.fleet.value.run.data.freight)
  assert.equal(next.storage.getItem(next.fleet.backup), prev)
})

test('in-memory export, partial files and higher scores are preserved without merging items', () => {
  const a = open(null),
    b = open(null)
  assert(a.story.replace(old))
  assert(b.fleet.replace(prior))
  assert(b.rush.record({ survived: true, score: 4000 }))
  const before = b.fleet.serialize()
  assert.equal(b.restore(a.export(), true), 'memory')
  assert.equal(b.fleet.serialize(), before)
  assert.deepEqual(b.story.value.run, a.story.value.run)
  assert.equal(b.restore(raw, true), 'pending')
  assert.equal(b.restore(raw), 'memory')
  assert.equal(b.rush.read(), 4000)
  const c = open()
  assert(c.story.clearRun('抵达曙光城', [['列车', 6]]))
  assert.equal(a.restore(c.export()), 'memory')
  assert.equal(a.story.value.wins, 1)
  assert.equal(a.story.value.run, null)
  assert.equal(c.restore(JSON.stringify({ ...parsed, fleet: JSON.parse(prior), story: null })), 'ok')
  assert.equal(c.fleet.value.run.data.format, 7)
  assert.deepEqual(c.fleet.value.run.data.freight, JSON.parse(prior).run.data.freight)
  assert.equal(c.story.value.wins, 1)
})

test('invalid file, future format, out-of-range values and pending receipt cannot replace either progress slot', () => {
  const a = open()
  assert(a.fleet.replace(prior))
  const before = a.fleet.raw
  assert.equal(a.restore(raw, true), 'pending')
  assert.equal(a.restore(prior), 'different')
  assert.equal(a.restore(JSON.stringify({ ...parsed, version: 2 })), 'newer')
  for (const damaged of [
    { ...parsed, best: -5 },
    { ...parsed, best: 1000000 },
    { ...parsed, best: 0.1 },
    { ...parsed, story: undefined },
    { ...parsed, x: 'extra' },
    { ...parsed, story: { ...parsed.story, game: 'rail.fleet' } },
    { ...parsed, story: null, fleet: null, best: 0 },
    { ...parsed, fleet: JSON.parse(old) },
  ])
    assert.equal(a.restore(JSON.stringify(damaged)), 'bad')
  const bad = structuredClone(parsed)
  bad.fleet.run.data.hunt.records[0].level = 100
  assert.equal(a.restore(JSON.stringify(bad)), 'bad')
  bad.fleet.run.data.format++
  assert.equal(a.restore(JSON.stringify(bad)), 'newer')
  assert.equal(readBackup('x'.repeat(MAX_BACKUP_SIZE + 1), a.story, a.fleet).problem, 'bad')
  assert.equal(a.storage.getItem(a.fleet.key), before)
  assert.equal(a.story.raw, null)
  assert.equal(a.rush.read(), 0)
})

test('conflicting tab prevents either write and recovery does not erase its save', () => {
  const a = open(),
    b = open(a.storage)
  assert(b.fleet.replace(prior))
  assert.equal(a.restore(raw), 'conflict')
  assert.equal(a.storage.getItem(a.story.key), null)
  assert.equal(a.storage.getItem(a.fleet.key), b.fleet.raw)
  const set = a.storage.setItem
  const c = open(a.storage)
  a.storage.setItem = (k, v) => {
    set(k, v)
    if (k === a.story.key) set(k, old)
    if (k === a.story.key) set(c.fleet.key, prior)
  }
  assert.equal(c.restore(raw), 'storage')
  assert.equal(c.storage.getItem(a.story.key), old)
  assert.equal(c.storage.getItem(a.fleet.key), prior)
})

test('a failed second write restores the previous good station and old train, including on app restart', () => {
  for (const crash of [false, true]) {
    const a = open()
    assert(a.story.replace(file('0.2-final')))
    assert(a.fleet.replace(prior))
    const before = [a.story.raw, a.fleet.raw]
    const set = a.storage.setItem
    let interrupted = false
    a.storage.setItem = (k, v) => {
      if (k === a.fleet.key) interrupted = true
      if (k === a.fleet.key || (crash && interrupted)) throw new Error('device full')
      set(k, v)
    }
    assert.equal(a.restore(raw), 'storage')
    assert.equal(!!a.storage.getItem(journal), crash)
    assert.equal(a.storage.getItem(rushKey), null)
    a.storage.setItem = set
    const b = open(a.storage)
    recoverBackup(b.story, b.fleet)
    assert.equal(b.storage.getItem(journal), null)
    assert.deepEqual([b.story.raw, b.fleet.raw], before)
  }
})
