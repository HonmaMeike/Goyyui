import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { validSave } from '../src/railJourney.js'
import { SaveSlot, epochKey, resetJournal } from '../src/saves.js'
import { FleetSlot } from '../src/fleetSave.js'
import { RushRecords, rushKey } from '../src/railRush.js'
import { backupFile, restoreBackup, stationBackup } from '../src/campaign.js'
import { recoverReset, resetProgress } from '../src/resetProgress.js'

const file = (name) => readFileSync(new URL('./fixtures/rail-' + name + '.json', import.meta.url), 'utf8')
const oldStory = file('0.2')
const oldTrain = file('fleet-1.3.0')
const options = {
  'goyyui.rail.sound': '0',
  'goyyui.rail.graphics': 'lite',
  'goyyui.rail.mix': '{"music":5,"effects":55}',
  'goyyui.rail.updates': '{"enabled":false}',
  'other.game': 'unrelated',
}
function open(storage) {
  const story = new SaveSlot('rail', validSave, storage)
  const fleet = new FleetSlot(storage)
  const rush = new RushRecords(storage)
  const reset = (pending = false) => resetProgress(story, fleet, rush, pending)
  return { story, fleet, rush, reset }
}
function fixture(seed = true) {
  const entries = new Map(Object.entries(options))
  const storage = {
    getItem: (k) => entries.get(k) ?? null,
    setItem: (k, v) => entries.set(k, v),
    removeItem: (k) => entries.delete(k),
  }
  const { story, fleet, rush, reset } = open(storage)
  if (seed) {
    assert(story.replace(oldStory))
    assert(fleet.replace(oldTrain))
    storage.setItem(story.backup, oldStory)
    storage.setItem(fleet.backup, oldTrain)
    assert(rush.record({ survived: true, score: 4200 }))
  }
  return { storage, entries, story, fleet, rush, reset }
}
const clean = (entries) => assert.deepEqual(Object.fromEntries(entries), { ...options, [epochKey]: '1' })

test('station picker restores individual train exports across versions without touching story or score', () => {
  const fixtures = new URL('./fixtures/', import.meta.url)
  const names = readdirSync(fixtures).filter((name) => /^rail-fleet-.*\.json$/.test(name))
  assert(names.includes('rail-fleet-1.3.3-watch-198.json'))
  for (const name of names) {
    const { story, fleet, rush, storage, entries } = fixture()
    const before = new Map(entries)
    const raw = readFileSync(new URL(name, fixtures), 'utf8')
    const input = stationBackup(raw, story, fleet)
    assert(input.trainOnly, name)
    assert.equal(input.value.story, null)
    assert.equal(input.value.best, 0)
    assert.equal(restoreBackup(input.raw, story, fleet, rush, true), 'pending')
    assert.deepEqual(entries, before)
    assert.equal(restoreBackup(input.raw, story, fleet, rush), 'ok')
    const fresh = open(storage)
    assert.deepEqual(fresh.fleet.value.run, fleet.parse(raw).value.run, name)
    assert.equal(fresh.story.raw, before.get(story.key))
    assert.equal(fresh.rush.best, 4200)
    assert.equal(entries.get(fleet.backup), before.get(fleet.key))
    assert.equal(entries.get(story.backup), before.get(story.backup))
  }
})

test('station picker keeps legacy stories distinct and rejects damaged, foreign or future trains', () => {
  const { story, fleet, entries } = fixture()
  const before = new Map(entries)
  const sample = JSON.parse(oldTrain)
  const check = (raw) => stationBackup(raw, story, fleet).problem
  assert.equal(check(oldStory), 'different')
  assert.equal(check(JSON.stringify({ ...sample, game: 'other' })), 'different')
  assert.equal(check(JSON.stringify({ ...sample, run: null })), 'bad')
  assert.equal(check('{broken'), 'bad')
  sample.run.data.format = 999
  assert.equal(check(JSON.stringify(sample)), 'newer')
  assert.deepEqual(entries, before)
})

test('clear both progress slots, both backups and sprint best, then restore a portable backup', () => {
  const { storage, entries, story, fleet, rush, reset } = fixture()
  const raw = backupFile(story, fleet, rush.best)
  assert(raw)
  assert.equal(reset(), 'ok')
  clean(entries)
  assert.equal(story.value.run, null)
  assert.equal(fleet.value.run, null)
  assert.equal(rush.read(), 0)
  assert.equal(new FleetSlot(storage).snapshot().cars[0].lv, 1)
  assert.equal(new SaveSlot('rail', validSave, storage).value.run, null)
  assert.equal(new RushRecords(storage).best, 0)
  assert.equal(restoreBackup(raw, story, fleet, rush), 'ok')
  assert.equal(fleet.snapshot().cars[0].lv, 10)
  assert(story.value.run)
  assert.equal(rush.best, 4200)
})

test('no changes when a reward is pending, a restore is incomplete or another tab owns progress', () => {
  const { storage, entries, story, fleet, reset } = fixture()
  const original = new Map(entries)
  assert.equal(reset(true), 'pending')
  assert.deepEqual(entries, original)
  storage.setItem('goyyui.rail.restore', 'pending')
  assert.equal(reset(), 'recovery')
  storage.removeItem('goyyui.rail.restore')
  for (const key of [story.key, fleet.key, rushKey]) {
    storage.setItem(key, '987654')
    assert.equal(reset(), 'conflict')
    assert.equal(storage.getItem(key), '987654')
    storage.setItem(key, original.get(key))
    assert.deepEqual(entries, original)
  }
})

test('failures at each journal and removal boundary keep all original progress', () => {
  for (const silent of [true, false])
    for (let step = 1; step <= 9; step++) {
      const { storage, entries, story, fleet, reset, rush } = fixture()
      let n = 0
      const original = new Map(entries)
      for (const action of ['setItem', 'removeItem']) {
        const write = storage[action]
        storage[action] = (...args) => {
          if (++n !== step) return write(...args)
          if (!silent) throw Error('simulated disk failure')
        }
      }
      assert.equal(reset(), 'storage')
      assert.deepEqual(entries, original)
      assert(story.value.run)
      assert.equal(fleet.snapshot().cars[0].lv, 10)
      assert.equal(rush.best, 4200)
    }
})

test('cold-start recovery after process loss never overwrites a newer save', () => {
  const { storage, entries, story, reset } = fixture()
  const original = new Map(entries)
  const remove = storage.removeItem
  const write = storage.setItem
  storage.removeItem = (key) => {
    if (key === story.key) {
      storage.setItem = () => {
        throw Error('offline')
      }
      throw Error('interrupted')
    }
    remove(key)
  }
  assert.equal(reset(), 'recovery')
  storage.setItem = write
  storage.removeItem = remove
  storage.setItem(story.key, oldStory)
  original.set(story.key, oldStory)
  assert.equal(recoverReset(storage), true)
  assert.deepEqual(entries, original)
  assert.equal(recoverReset(storage), true)
})

test('a transient read error on the last commit check restores the in-memory snapshot', () => {
  const { storage, entries, reset } = fixture()
  const previous = new Map(entries)
  const read = storage.getItem
  let committed = false
  const remove = storage.removeItem
  storage.removeItem = (key) => {
    remove(key)
    if (key === resetJournal) committed = true
  }
  storage.getItem = (key) => {
    if (key === resetJournal && committed) {
      committed = false
      throw Error('read failed')
    }
    return read(key)
  }
  assert.equal(reset(), 'storage')
  assert.deepEqual(entries, previous)
})

test('a corrupted local high score cannot block a deliberate reset', () => {
  const { storage, entries, reset } = fixture()
  storage.setItem(rushKey, '999999999')
  assert.equal(reset(), 'ok')
  clean(entries)
})

test('stale empty slots cannot revive progress after another tab resets, even when raw was always null', () => {
  const { storage, entries, story, fleet, rush, reset } = fixture(false)
  const stale = open(storage)
  const picker = open(storage)
  assert(story.replace(oldStory))
  assert(fleet.replace(oldTrain))
  const archive = backupFile(story, fleet, 5700)
  assert.equal(reset(), 'ok')
  assert.equal(stale.reset(), 'conflict')
  assert.equal(restoreBackup(archive, picker.story, picker.fleet, picker.rush), 'conflict')
  assert(!stale.rush.record({ survived: true, score: 1000 }))
  assert(stale.story.replace(oldStory))
  assert(stale.fleet.replace(oldTrain))
  assert.equal(stale.story.status, 'conflict')
  assert.equal(stale.fleet.status, 'conflict')
  assert(backupFile(stale.story, stale.fleet))
  clean(entries)
  assert(fleet.persist(fleet.snapshot()))
  assert(story.replace(oldStory))
  assert(rush.record({ survived: true, score: 1234 }))
  const again = open(storage)
  assert(again.fleet.value.run)
  assert.equal(again.fleet.snapshot().cars[0].lv, 1)
  assert(again.story.value.run)
  assert.equal(again.rush.read(), 1234)
  assert.equal(storage.getItem(fleet.backup), null)
  assert.equal(storage.getItem(story.backup), null)
  assert(!backupFile(story, fleet, rush.best).includes(epochKey))
  assert.equal(again.reset(), 'ok')
  assert.equal(storage.getItem(epochKey), '2')
  assert.equal(restoreBackup(archive, again.story, again.fleet, again.rush), 'ok')
  assert.equal(again.fleet.snapshot().cars[0].lv, 10)
  assert.equal(again.rush.best, 5700)
})

test('legacy .bak recovery cannot silently autosave a train or story that another tab erased', () => {
  const { storage, entries, story, fleet } = fixture()
  storage.removeItem(story.key)
  storage.removeItem(fleet.key)
  const recovered = open(storage)
  assert.equal(recovered.story.status, 'recovered')
  assert.equal(recovered.fleet.status, 'recovered')
  assert.equal(recovered.fleet.snapshot().cars[0].lv, 10)
  assert.equal(open(storage).reset(), 'ok')
  const train = recovered.fleet.snapshot()
  train.coins++
  assert(recovered.fleet.persist(train))
  assert(recovered.story.replace(oldStory))
  assert.equal(recovered.story.status, 'conflict')
  assert.equal(recovered.fleet.status, 'conflict')
  clean(entries)
  recovered.story.load()
  recovered.fleet.load()
  recovered.rush.load()
  assert.equal(recovered.story.value.run, null)
  assert.equal(recovered.fleet.value.run, null)
  assert.equal(recovered.rush.best, 0)
})

test('a second reset interrupted after updating the marker recovers the first marker and all old data', () => {
  const { storage, entries, story, fleet, rush, reset } = fixture()
  const archive = backupFile(story, fleet, rush.best)
  assert.equal(reset(), 'ok')
  assert.equal(restoreBackup(archive, story, fleet, rush), 'ok')
  const prior = new Map(entries)
  const remove = storage.removeItem
  const write = storage.setItem
  storage.removeItem = (key) => {
    if (key === resetJournal) {
      storage.setItem = () => {
        throw Error('offline')
      }
      throw Error('interrupted')
    }
    remove(key)
  }
  assert.equal(reset(), 'recovery')
  assert.equal(storage.getItem(epochKey), '2')
  assert(storage.getItem(resetJournal))
  storage.setItem = write
  storage.removeItem = remove
  assert(recoverReset(storage))
  assert.deepEqual(entries, prior)
  assert.equal(open(storage).fleet.snapshot().cars[0].lv, 10)
  assert.equal(reset(), 'ok')
})

test('memory-only sessions cannot claim a persistent reset or lose their export', () => {
  const { story, fleet, rush, reset } = open(null)
  assert(fleet.replace(oldTrain))
  assert(story.replace(oldStory))
  assert(rush.record({ survived: true, score: 1234 }))
  assert.equal(reset(), 'storage')
  const exported = JSON.parse(backupFile(story, fleet, rush.best))
  assert.equal(exported.best, 1234)
  assert(exported.story.run)
  assert.equal(exported.fleet.run.data.cars[0].lv, 10)
})

test('an old autosave must stop if a reset lands between backup rotation and primary write', () => {
  const { storage, entries, fleet, reset } = fixture()
  const stale = open(storage)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    write(key, value)
    if (key === fleet.backup) assert.equal(reset(), 'ok')
  }
  assert(stale.fleet.replace(oldTrain))
  assert.equal(stale.fleet.status, 'conflict')
  clean(entries)
})

test('a reset that wins during import validation leaves no old primary, backup, journal or score', () => {
  const { story, fleet, rush } = fixture()
  const raw = backupFile(story, fleet, rush.best)
  const { storage, entries, reset } = fixture(false)
  const stale = open(storage)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    if (key === 'goyyui.rail.restore') assert.equal(reset(), 'ok')
    write(key, value)
  }
  assert.equal(restoreBackup(raw, stale.story, stale.fleet, stale.rush), 'conflict')
  clean(entries)
})

test('two windows confirming a reset cannot undo the first successful reset', () => {
  const { storage, entries, reset } = fixture()
  const stale = open(storage)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    storage.setItem = write
    assert.equal(key, resetJournal)
    assert.equal(reset(), 'ok')
    write(key, value)
  }
  assert.equal(stale.reset(), 'conflict')
  clean(entries)
})

test('another startup rolling back the journal during commit prevents a false success', () => {
  const { storage, entries, reset, fleet } = fixture()
  const original = new Map(entries)
  const remove = storage.removeItem
  storage.removeItem = (key) => {
    if (key === resetJournal) {
      storage.removeItem = remove
      assert(recoverReset(storage))
    }
    remove(key)
  }
  assert.equal(reset(), 'storage')
  assert.equal(fleet.snapshot().cars[0].lv, 10)
  assert.deepEqual(entries, original)
})

test('a concurrent startup before or after sealing or changing epoch cannot cause a false success', () => {
  for (const target of ['seal', 'epoch'])
    for (const after of [false, true]) {
      const { storage, entries, reset, fleet } = fixture()
      const original = new Map(entries)
      const write = storage.setItem
      let raced = false
      storage.setItem = (key, value) => {
        const hit = target === 'seal' ? key === resetJournal && value.startsWith('+') : key === epochKey
        if (!hit) return write(key, value)
        storage.setItem = write
        if (after) write(key, value)
        raced = recoverReset(storage)
        if (!after) write(key, value)
      }
      assert.equal(reset(), 'storage')
      assert(raced)
      assert.deepEqual(entries, original)
      assert.equal(fleet.snapshot().cars[0].lv, 10)
      assert.equal(open(storage).fleet.snapshot().cars[0].lv, 10)
    }
})

test('a cold-start reader cannot roll back a sealed journal after its owner already committed', () => {
  const { storage, entries, reset } = fixture()
  const remove = storage.removeItem
  let snapshot
  storage.removeItem = (key) => {
    if (key === resetJournal) snapshot = storage.getItem(key)
    remove(key)
  }
  assert.equal(reset(), 'ok')
  assert(snapshot.startsWith('+'))
  const read = storage.getItem
  storage.getItem = (key) => {
    storage.getItem = read
    assert.equal(key, resetJournal)
    return snapshot
  }
  assert.equal(recoverReset(storage), true)
  clean(entries)
  assert(recoverReset(storage))
})

test('a reset landing inside a pending write leaves no orphan backup, main slot or sprint best', () => {
  for (const target of ['backup', 'key', 'score']) {
    const { storage, entries, fleet, reset } = fixture()
    const stale = open(storage)
    const write = storage.setItem
    storage.setItem = (key, value) => {
      if (key === (target === 'score' ? rushKey : fleet[target])) {
        storage.setItem = write
        assert.equal(reset(), 'ok')
      }
      write(key, value)
    }
    if (target === 'score') assert(!stale.rush.record({ survived: true, score: 7000 }))
    else {
      assert(stale.fleet.replace(oldTrain))
      assert.equal(stale.fleet.status, 'conflict')
    }
    clean(entries)
    assert.equal(open(storage).fleet.snapshot().cars[0].lv, 1)
  }
})

test('late-write cleanup leaves a different valid new train untouched', () => {
  const { storage, fleet, reset } = fixture()
  const stale = open(storage)
  const fresh = new FleetSlot(null)
  assert(fresh.persist(fresh.snapshot()))
  const write = storage.setItem
  storage.setItem = (key, value) => {
    if (key !== fleet.key) return write(key, value)
    storage.setItem = write
    assert.equal(reset(), 'ok')
    write(key, value)
    write(key, fresh.serialize())
  }
  assert(stale.fleet.replace(oldTrain))
  assert.equal(stale.fleet.status, 'conflict')
  assert.equal(storage.getItem(fleet.key), fresh.serialize())
  assert.equal(open(storage).fleet.snapshot().cars[0].lv, 1)
})

test('a silently discarded first write after reset stays portable without claiming autosave', () => {
  const { storage, fleet, reset } = fixture()
  assert.equal(reset(), 'ok')
  storage.setItem = () => {}
  assert(fleet.persist(fleet.snapshot()))
  assert(fleet.value.run)
  assert(fleet.localOnly)
  assert.equal(fleet.raw, null)
  assert.equal(storage.getItem(fleet.key), null)
  assert.equal(storage.getItem(fleet.backup), null)
  assert.equal(storage.getItem(epochKey), '1')
})

test('a stale reset interrupted after claiming the journal cannot resurrect another window’s cleared slots', () => {
  const { storage, entries, reset } = fixture()
  const stale = open(storage)
  const write = storage.setItem
  storage.setItem = (key, value) => {
    storage.setItem = write
    assert.equal(reset(), 'ok')
    write(key, value)
    // Process loss between the journal write and its first read.
    throw Error('interrupted')
  }
  assert.notEqual(stale.reset(), 'ok')
  assert(recoverReset(storage))
  assert.equal(storage.getItem(epochKey), '1')
  clean(entries)
})
