import { bellDefaults } from '../src/bell/catalog.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { SaveSlot } from '../src/saves.js'
import { emptyRun, infinityDefaults } from '../src/infinity/catalog.js'
import { FleetSlot } from '../src/fleetSave.js'
import { validSave } from '../src/railJourney.js'
import { RushRecords, rushKey } from '../src/railRush.js'
import { MAX_BACKUP_SIZE, backupFile, readBackup, restoreBackup, recoverBackup } from '../src/campaign.js'
import { memories } from '../src/personalLines.js'
import { DormPlan, finishedNotes } from '../src/dormPlan.js'
import {
  bond,
  offerGift,
  remember,
  assignLead,
  dutyExperience,
  thresholds,
  top,
  promoteMember,
  wear,
  levelOf,
} from '../src/companions.js'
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

test('a complete 80-person roster and full dorm survive repeated complete restores and a damaged final entry', (t) => {
  const full = open()
  assert.equal(full.restore(raw), 'ok')
  const s = structuredClone(full.fleet.value.run.data)
  assert.equal(s.copies.filter(Boolean).length, 80)
  for (const [id, m] of memories.entries()) {
    if (bond(s, id) < 5) assert(offerGift(s, id, m.likes))
    assert(remember(s, id, id % 2))
    assert(assignLead(s, id))
    // Boundary data for serialization. Simulate a full career in one grant.
    dutyExperience(s, thresholds[top])
    for (let i = 0; i < 3; i++) assert(promoteMember(s, id))
    assert(remember(s, id, 2))
    if (id % 3 === 0) assert(wear(s, id, false))
    assert.equal(levelOf(s.home.crew[id]), 30)
  }
  assert.equal(finishedNotes(s), 80)
  const plan = new DormPlan(s)
  assert(plan.tint(3))
  for (let i = 0; i < 18; i++) {
    const tool = 1 + ((i + 4) % 12)
    if (plan.room.slots[i] !== tool) assert(plan.arrange(s, i, tool))
  }
  assert(plan.commit(s))
  assert.equal(new Set(s.home.room.slots).size, 12)
  assert(s.home.room.slots.every(Boolean))
  assert(full.fleet.persist(s))
  const payload = full.export()
  assert(payload)
  const used = Buffer.byteLength(payload)
  t.diagnostic('80 entries with all upgrades, full backup ' + used + ' / ' + MAX_BACKUP_SIZE + ' bytes')
  assert(used < MAX_BACKUP_SIZE)
  const target = open()
  for (let i = 0; i < 3; i++) {
    assert.equal(target.restore(payload), 'ok')
    const after = open(target.storage)
    assert.deepEqual(after.fleet.value.run.data, s)
    assert.deepEqual(after.story.value.run, source.story.value.run)
    assert.equal(after.rush.read(), 3402)
    assert.equal(after.storage.getItem(journal), null)
  }
  const damaged = JSON.parse(payload)
  damaged.fleet.run.data.home.crew.at(-1).story = 5
  damaged.story = JSON.parse(file('0.2-final'))
  damaged.best = 7777
  assert.equal(target.restore(JSON.stringify(damaged)), 'bad')
  const retained = open(target.storage)
  assert.deepEqual(retained.fleet.value.run.data, s)
  assert.deepEqual(retained.story.value.run, source.story.value.run)
  assert.equal(retained.rush.read(), 3402)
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
  assert.equal(c.fleet.value.run.data.format, 19)
  assert.deepEqual(c.fleet.value.run.data.freight, JSON.parse(prior).run.data.freight)
  assert.equal(c.story.value.wins, 1)
})

test('format 16 preserves a freely selected stage and upgrades only once across full exports', () => {
  const old = structuredClone(parsed)
  const data = old.fleet.run.data
  delete data.bell
  delete data.infinity
  data.format = 16
  data.stage = data.best + 500
  const target = open()
  const parsedOld = target.fleet.parse(JSON.stringify(old.fleet))
  assert.equal(parsedOld.sourceFormat, 16)
  assert.equal(parsedOld.migrated, true)
  const expected = { ...data, format: 19, bell: bellDefaults(), infinity: infinityDefaults() }
  assert.deepEqual(parsedOld.value.run.data, expected)
  assert.equal(target.restore(JSON.stringify(old)), 'ok')
  assert.deepEqual(target.fleet.snapshot(), expected)
  const copy = open()
  assert.equal(copy.restore(target.export()), 'ok')
  assert.equal(copy.fleet.parse(copy.fleet.serialize()).migrated, false)
  assert.deepEqual(copy.fleet.snapshot(), expected)
  expected.infinity.run = emptyRun(1234)
  assert(copy.fleet.persist(expected))
  assert.equal(target.restore(copy.export()), 'ok')
  assert.deepEqual(target.fleet.snapshot(), expected)
  for (const bad of [
    { ...data, infinity: infinityDefaults() },
    { ...data, tide: undefined },
    { ...data, unknown: 1 },
    { ...data, format: 17 },
    { ...expected, infinity: { ...expected.infinity, unknown: 1 } },
    { ...expected, infinity: { ...expected.infinity, run: { ...emptyRun(1), seed: -1 } } },
  ]) {
    const broken = structuredClone(old)
    broken.fleet.run.data = bad
    assert.equal(target.restore(JSON.stringify(broken)), 'bad')
    assert.deepEqual(target.fleet.snapshot(), expected)
  }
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
