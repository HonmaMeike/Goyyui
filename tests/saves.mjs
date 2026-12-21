import assert from 'node:assert/strict'
import { test } from 'node:test'
import { SaveSlot, decodeSave, MAX_SAVE_SIZE } from '../src/saves.js'

const makeStore = () => {
  const values = new Map()
  return { getItem: (k) => values.get(k) ?? null, setItem: (k, v) => values.set(k, v) }
}
const valid = (d) => [1, 2, 3].includes(d.step)
const point = (step = 1) => ({ data: { step, crew: ['scout'] }, label: '冰湖', detail: '3 名幸存者' })
const slot = (storage, game = 'rail') => new SaveSlot(game, valid, storage)

test('save and resume store only plain data, scoped to one game', () => {
  const store = makeStore()
  const s = slot(store),
    p = point()
  assert(s.save(p))
  p.data.crew.pop()
  assert.deepEqual(s.value.run, point())
  assert.deepEqual(slot(store).value.run, point())
  assert.equal(slot(store, 'other').value.run, null)
  const first = store.getItem(s.key)
  s.save(point())
  assert.equal(store.getItem(s.backup), null)
  s.save(point(2))
  assert.equal(store.getItem(s.backup), first)
  store.setItem(s.key, '{')
  const recovered = slot(store)
  assert.equal(recovered.status, 'recovered')
  assert.deepEqual(recovered.value.run, point())
  recovered.save(point(3))
  assert.equal(store.getItem(s.backup), first)
  assert.deepEqual(slot(store).value.run, point(3))
})
test('finished runs and imported histories are independent of the next game', () => {
  const store = makeStore(),
    s = slot(store)
  s.save(point())
  assert(s.clearRun('破晓', [['击退', 98]]))
  const exported = s.serialize()
  const reloaded = slot(store)
  assert.equal(reloaded.value.run, null)
  assert.equal(reloaded.value.lastWin.stats[0][1], 98)
  reloaded.save(point(2))
  assert.equal(reloaded.value.wins, 1)
  assert.equal(reloaded.value.run.data.step, 2)
  assert(reloaded.replace(exported))
  assert.equal(reloaded.value.run, null)
  assert.equal(reloaded.value.lastWin.title, '破晓')
  assert(!slot(store, 'other').replace(exported))
})
test('malformed, incompatible and untrusted saves do not overwrite data', () => {
  const store = makeStore(),
    s = slot(store)
  s.save(point())
  const before = s.serialize()
  const change = (patch) => JSON.stringify({ ...s.value, ...patch })
  for (const raw of [
    '',
    '{',
    '[]',
    '{"__proto__":{}}',
    ' '.repeat(MAX_SAVE_SIZE + 1),
    change({ game: 'other' }),
    change({ wins: -1 }),
    change({ version: 8 }),
    change({ version: null }),
    change({ run: point(-9) }),
    change({ run: { ...point(), detail: '<script>bad</script>' } }),
    change({ run: { ...point(), data: { step: 1, extra: '"><img>' } } }),
    change({ run: { ...point(), data: { step: 1, constructor: 'hidden' } } }),
    change({ lastWin: { title: '', stats: [{}], at: 2 } }),
    change({ run: null }),
  ]) {
    assert(!s.replace(raw))
    assert.equal(s.serialize(), before)
    assert.equal(store.getItem(s.key), before)
  }
  assert.equal(decodeSave(before, 'other', valid).problem, 'different')
  const newer = change({ version: 3 })
  store.setItem(s.key, newer)
  store.setItem(s.backup, before)
  const old = slot(store)
  assert.equal(old.status, 'newer')
  assert.equal(old.save(point(2)), false)
  assert(!old.replace(before))
  assert.equal(store.getItem(s.key), newer)
})
test('unavailable storage, full disk and conflicting windows keep a portable run', () => {
  const s = slot(null)
  assert(s.save(point()))
  assert(s.localOnly)
  const a = slot(makeStore())
  assert(a.replace(s.serialize()))
  const b = slot(a.storage)
  a.save(point(2))
  b.save(point(3))
  assert.equal(b.status, 'conflict')
  assert.equal(b.value.run.data.step, 3)
  assert.equal(slot(a.storage).value.run.data.step, 2)
  a.storage.setItem = () => {
    throw new Error('quota')
  }
  assert(a.save(point(3)))
  assert(a.localOnly)
  assert.deepEqual(a.value.run, point(3))
  assert.deepEqual(slot(a.storage).value.run, point(2))
  assert.deepEqual(
    slot({
      getItem() {
        throw new Error('denied')
      },
    }).value.run,
    null,
  )
})

import { awardsFor } from '../src/mementos.js'

test('route tickets survive transfers and multiple clear paths', () => {
  const s = slot(makeStore())
  const clear = (path, beacon = false) =>
    s.clearRun('曙光城', [['击退', 211]], awardsFor('rail', { path, beacon }))
  assert(clear(['forge', 'wind']))
  assert(clear(['forge', 'marsh']))
  assert.deepEqual(s.value.marks, ['forge', 'wind', 'marsh'])
  assert(clear(['lake', 'wind'], true))
  assert(s.save(point()))
  const local = slot(null)
  assert(local.replace(s.serialize()))
  assert.equal(local.value.marks.length, 5)
  assert.equal(local.value.wins, 3)
  assert(!local.replace(JSON.stringify({ ...local.value, marks: ['lake', 'lake'] })))
})
