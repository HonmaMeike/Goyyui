import assert from 'node:assert/strict'
import test from 'node:test'
import {
  day,
  latestAPI,
  repo,
  releasesPage,
  preferences,
  savePreferences,
  shouldCheck,
  versionCode,
  webRelease,
  releaseSummary,
} from '../src/releaseInfo.js'

import { SaveSlot, epochKey } from '../src/saves.js'
import { FleetSlot } from '../src/fleetSave.js'
import { RushRecords, rushKey } from '../src/railRush.js'
import { updateSaves } from '../src/updateSaves.js'
import { readBackup } from '../src/campaign.js'

const name = 'Last-Train-0.8.0-Play.zip'
const url = 'https://github.com/HonmaMeike/Goyyui/releases/download/v0.8.0/' + name
const asset = { name, state: 'uploaded', size: 18000000, browser_download_url: url }
const release = { draft: false, prerelease: false, tag_name: 'v0.8.0', assets: [asset], body: '一条新路线' }
const check = (overrides = {}) => webRelease({ ...release, ...overrides }, '0.7.1')

test('update versions follow the APK version code, never string comparison', () => {
  assert.equal(versionCode('0.7.1'), 701)
  assert.equal(versionCode('2.34.56'), 23456)
  assert(versionCode('0.10.0') > versionCode('0.9.99'))
  assert(versionCode('1.0.0') > versionCode('0.99.99'))
  for (const bad of [
    null,
    8,
    [],
    '0.7.01',
    '-1.0.4',
    '0.100.0',
    '0.1.100',
    '0.7',
    '0.7.0.0',
    '0.7.1-beta',
    '10000.0.0',
    '0.7.1/../',
    '0.7.1\n',
  ])
    assert.equal(versionCode(bad), -1)
})
test('only public stable releases of the official repo can create a download link', () => {
  assert.equal(repo, 'HonmaMeike/Goyyui')
  assert.equal(latestAPI, 'https://api.github.com/repos/HonmaMeike/Goyyui/releases/latest')
  assert.equal(releasesPage, 'https://github.com/HonmaMeike/Goyyui/releases/latest')
  assert.deepEqual(check(), {
    version: '0.8.0',
    state: 'available',
    notes: release.body,
    size: asset.size,
    url,
  })
  for (const k of ['draft', 'prerelease'])
    for (const value of [true, 'false', null, undefined])
      assert.throws(() => check({ [k]: value }), /invalid/)
  for (const name of ['0.8.0', 'v8', 'v0.8.0-rc', 'v0.8.0?x', 'x0.8.0', 'v0.8.0/', 'V0.8.0', null, []])
    assert.throws(() => check({ tag_name: name }), /invalid/)
  for (const bad of [null, undefined, {}, '']) assert.throws(() => webRelease(bad, '0.7.0'), /invalid/)
})
test('missing or malformed assets cannot downgrade or redirect the player', () => {
  for (const version of ['v0.1.0', 'v0.7.0', 'v0.7.1']) {
    const current = check({ tag_name: version, assets: undefined })
    assert.equal(current.state, 'current')
    assert(!current.url)
  }
  for (const wrong of [
    { size: 0 },
    { size: 257 * 1024 * 1024 },
    { size: 1.5 },
    { size: '500' },
    { state: 'new' },
    { name: 'Last-Train-0.8.0.apk' },
    ...[
      url + '?file=1',
      url.replace('https', 'http'),
      url.replace('github.com', 'github.com.invalid'),
      url.replace('v0.8', 'v0.7'),
    ].map((browser_download_url) => ({ browser_download_url })),
  ]) {
    const data = check({ assets: [{ ...asset, ...wrong }] })
    assert.equal(data.state, 'missing')
    assert(!data.url)
  }
  for (const value of [true, [], {}, null, [null], undefined, [asset, asset]])
    assert.equal(check({ assets: value }).state, 'missing')
})
test('release notes remain bounded plain text, with no executable Markdown links', () => {
  assert.deepEqual(
    releaseSummary('## 说明\n\n- **动力** · [详情](https://github.com/)\n- `车库`更新\n\nhttps://ignored'),
    ['动力 · 详情', '车库更新'],
  )
  assert.deepEqual(releaseSummary(null), [])
  const notes = releaseSummary(('- ' + '文'.repeat(800) + '\n').repeat(20))
  assert.equal(notes.length, 6)
  assert(notes.every((line) => line.length <= 180))
})
test('startup checks are opt-in, at most once per 24 hours, with corrupt and unavailable storage handled', () => {
  const now = Date.now()
  const disabled = { enabled: false, checked: 0, latest: '' }
  assert.deepEqual(preferences(null), disabled)
  for (const value of ['not json', null, '{}', '{"enabled":"false","checked":"now","latest":"5"}'])
    assert.deepEqual(preferences({ getItem: () => value }), disabled)
  assert.equal(savePreferences(null, disabled), false)
  assert(!shouldCheck(disabled, now))
  const pref = { enabled: true, checked: now, latest: '0.8.0' }
  assert(!shouldCheck(pref, now + day - 1))
  assert(shouldCheck(pref, now + day))
  assert(shouldCheck(pref, now - 1))
  let record
  const store = {
    setItem: (k, v) => {
      record = { k, v }
    },
    getItem: (k) => (record.k === k ? record.v : null),
  }
  assert(savePreferences(store, pref))
  assert.deepEqual(preferences(store), pref)
  assert.equal(record.k, 'goyyui.rail.updates')
})

function profile() {
  const data = new Map()
  const storage = {
    getItem: (k) => data.get(k) ?? null,
    setItem(k, v) {
      if (this.full) throw Error('quota')
      data.set(k, v)
    },
  }
  const story = new SaveSlot('rail', () => true, storage)
  const fleet = new FleetSlot(storage)
  const rush = new RushRecords(storage)
  const guard = (capture = () => true) => updateSaves(story, fleet, rush, capture)
  return { storage, story, fleet, rush, guard }
}

test('install rechecks the latest checkpoint after permission, with export and explicit retry', () => {
  const { storage, story, fleet, guard } = profile()
  const train = fleet.snapshot()
  const saves = guard((action) => !action || fleet.persist(train))
  assert(saves.ready())
  assert.equal(storage.getItem(fleet.key), null)
  assert(saves.ready('allow'))
  train.stage = 2
  storage.full = true
  assert(!saves.ready('install'))
  assert(fleet.localOnly)
  assert.equal(new FleetSlot(storage).snapshot().stage, 1)
  assert.equal(readBackup(saves.backup(), story, fleet).value.fleet.run.data.stage, 2)
  assert(!saves.ready('retry'))
  storage.full = false
  assert(saves.ready('retry'))
  assert.equal(new FleetSlot(storage).snapshot().stage, 2)
  assert(saves.ready('install'))
})

test('unchanged story wins and sprint records are also protected without blocking empty slots', () => {
  const { storage, story, rush, guard } = profile()
  const saves = guard()
  storage.full = true
  assert(saves.ready('install'))
  assert(story.clearRun('胜利', []))
  assert.equal(story.value.run, null)
  assert(!saves.ready('allow'))
  assert(rush.record({ score: 28, survived: true }))
  storage.full = false
  assert(saves.ready('retry'))
  assert.equal(JSON.parse(storage.getItem(story.key)).wins, 1)
  assert.equal(storage.getItem(rushKey), '28')
  assert.equal(rush.storage, storage)
})

test('saving again cannot overwrite a concurrent write, reset or protected newer train', () => {
  for (const type of ['write', 'reset', 'newer']) {
    const { storage, fleet, guard } = profile()
    const train = fleet.snapshot()
    if (type === 'newer') {
      storage.setItem(fleet.key, JSON.stringify({ ...fleet.value, version: 999 }))
      fleet.load()
      assert.equal(fleet.status, 'newer')
      assert(guard().ready('install')) // no temporary progress to lose
    }
    storage.full = true
    fleet.persist(train)
    storage.full = false
    if (type === 'write') storage.setItem(fleet.key, 'changed elsewhere')
    if (type === 'reset') storage.setItem(epochKey, 'another generation')
    const before = storage.getItem(fleet.key)
    assert(!guard().ready('retry'))
    assert.equal(storage.getItem(fleet.key), before)
  }
})

test('an interrupted or rejected checkpoint and missing durable bytes block both Android actions', () => {
  const { storage, fleet, guard } = profile()
  assert(fleet.persist(fleet.snapshot()))
  for (const action of ['allow', 'install']) {
    assert(!guard(() => false).ready(action))
    const interrupted = guard(() => {
      throw Error('interrupted')
    })
    assert(!interrupted.ready(action))
  }
  storage.setItem(fleet.key, 'bad')
  assert(!guard().ready('install'))
  storage.setItem(fleet.backup, fleet.serialize())
  fleet.load()
  assert.equal(fleet.status, 'recovered')
  assert(guard().ready('install'))
})
