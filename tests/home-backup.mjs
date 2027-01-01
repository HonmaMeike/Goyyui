import { bellDefaults } from '../src/bell/catalog.js'
import { expanded, relayed } from './catalog-fixture.mjs'
// Let the previous official HTML write the actual complete backup file.
// Hand that download to a new, empty profile through the file picker.
import { play } from './play.mjs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { infinityDefaults } from '../src/infinity/catalog.js'
import { homeDefaults } from '../src/companions.js'

const infinity = process.argv.includes('--infinity')
const advance = infinity || process.argv.includes('--advance')
const tide = advance || process.argv.includes('--tide')
const works = tide || process.argv.includes('--revival')
const meridian = works || process.argv.includes('--meridian')
const workshop = meridian || process.argv.includes('--workshop')
const tempest = process.argv.includes('--tempest')
const station = workshop || tempest || process.argv.includes('--station')
const version = infinity ? '1.6.1' : advance ? '1.6.0' : tide ? '1.5.0' : works ? '1.4.0-preview.1' : meridian ? '1.3.3' : workshop ? '1.3.2' : tempest ? '1.2.0' : station ? '1.0.1' : '0.9.0'
const releaseHashes = {
  '1.6.1': 'b16ffbce236b15fd7ad68b8abd9e9bb81478ea38c9478ded0b2a9e9b0046f5c1',
  '1.6.0': 'b31445a7c0b373bda34059f39f2a1c7062a6ec270a475e26598cb455ad24dbaf',
  '1.5.0': '2f4671789c552dd8f7466079e00d25b6d13d65dbd123dd88cbdc4315c11ca934',
  '1.4.0-preview.1': 'ac4b4afb6bd7192d3eb76f881850633e6102aacc91e10e52178ccc39d13d49df',
  '1.3.3': 'dcfa4767ce00b9ede4eb703fec6b6f2f7023898e472512e6bca0a2e8f19a2076',
  '1.3.2': '1239b8a1184326cafce6175b0663b3fcfce8679f2e053067b27f44c3c3fc20d6',
  '1.2.0': 'ea64a7f9183ac6b49735a0a68aa247930263abbeb481ae4ea327890475909827',
  '1.0.1': 'e5d41f4c83b0eb9856bcb936c99dfcc20b1951298c615db6bd728d0b662d1477',
  '0.9.0': '2b0c90e3d7413a7e6b3d76875cfdff992ac0cef8bca27d29f257b34fd680c372',
}
const previous = execFileSync('git', ['show', `refs/tags/v${version}:dist/Rail.html`], {
  maxBuffer: 70 * 1024 * 1024,
})
assert.equal(createHash('sha256').update(previous).digest('hex'), releaseHashes[version])
const story = await readFile(new URL('./fixtures/rail-0.2-final.json', import.meta.url), 'utf8')
const rail = await readFile(new URL('./fixtures/rail-fleet-0.9.0.json', import.meta.url), 'utf8')
const time = new Date(JSON.parse(rail).run.data.lastAt)
const root = 'http://127.0.0.1/?inspect'
async function exportFile({ p, ui }) {
  await ui('log-rail')
  const [download] = await Promise.all([p.waitForEvent('download'), ui('backup')])
  assert.match(download.suggestedFilename(), /^Goyyui-rail\.backup-\d+\.json$/)
  return readFile(await download.path())
}
const old = await play({ actionTimeout: 45000 })
let exported
try {
  await old.p.clock.setFixedTime(time)
  await old.p.route(root, (r) => r.fulfill({ body: previous, contentType: 'text/html; charset=utf-8' }))
  await old.p.addInitScript(
    ([story, rail]) => {
      localStorage.setItem('goyyui.rail.progress', story)
      if (rail) localStorage.setItem('goyyui.rail.fleet.progress', rail)
      localStorage.setItem('goyyui.rail.rush.best', '717')
    },
    // Have each recent build create its own fresh train, with no older refit refunds.
    [story, workshop ? null : rail],
  )
  await old.p.goto(root, { timeout: 85000 })
  if (station) {
    await old.wait('s.depot?.view?.draws > 0', 60000)
    await old.select('.st-controls [data-ui="st-work"]')
    await old.ui('st-upgrade')
    await old.wait('s.depot.level === 2', 35000)
    await old.ui('st-choose1')
    await old.ui('st-later')
    await old.wait('s.depot.order[2] === "guard"', 35000)
    await old.ui('st-close')
  }
  exported = await exportFile(old)
  const file = JSON.parse(exported)
  assert.equal(file.game, 'rail.backup')
  assert.equal(file.best, 717)
  assert.deepEqual(file.story.run, JSON.parse(story).run)
  if (station) {
    const data = file.fleet.run.data
    assert.equal(data.format, infinity ? 16 : advance ? 15 : tide ? 14 : workshop ? 13 : tempest ? 11 : 10)
    assert.equal(data.cars[0].lv, 2)
    assert.deepEqual(
      data.cars.map((c) => c.id),
      ['engine', 'cargo', 'guard'],
    )
    assert.equal(data.coins, (workshop ? 1650 : JSON.parse(rail).run.data.coins) - 120)
  } else {
    assert.deepEqual(file.fleet.run, JSON.parse(rail).run)
    assert.equal(file.fleet.run.data.format, 8)
  }
  assert.deepEqual(old.errors, [])
} finally {
  await old.browser.close()
}
const now = await play({ actionTimeout: 45000 })
const { p, ui, wait, dir } = now
const read = () =>
  p.evaluate(() =>
    Object.fromEntries(
      ['progress', 'fleet.progress', 'rush.best'].map((k) => [k, localStorage.getItem('goyyui.rail.' + k)]),
    ),
  )
async function choose(data) {
  const [file] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await file.setFiles({ name: `Train-${version}.json`, mimeType: 'application/json', buffer: data })
}
try {
  await p.clock.setFixedTime(time)
  await p.goto(root, { timeout: 85000 })
  await ui('log-rail')
  const empty = await read()
  assert(!empty['fleet.progress'] && !empty.progress)
  await choose(exported)
  await wait('s.panel==="import"')
  await p.screenshot({ path: dir + '/bundle-old.jpg', quality: 94 })
  await p.locator('#sheet [data-ui="log-rail"]').click()
  assert.deepEqual(await read(), empty)
  const broken = JSON.parse(exported)
  if (station) broken.fleet.run.data.arena.owned.head = 88
  else broken.fleet.run.data.home = homeDefaults()
  await choose(Buffer.from(JSON.stringify(broken)))
  await p.getByText('无法读取这个文件。', { exact: false }).waitFor({ timeout: 8000 })
  assert.deepEqual(await read(), empty)
  await choose(exported)
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await p.locator('.saveStatus.confirmed').waitFor()
  await p.reload({ timeout: 85000 })
  if (station) {
    await wait('s.depot?.view?.draws > 0 && s.depot.level === 2 && s.depot.order[2] === "guard"', 60000)
    await now.select('.st-controls [data-ui="st-work"]')
    await ui('showroom')
    await wait('s.inspection?.detail && s.inspection.key === "head-0"', 60000)
    await now.select('[data-sample="salvo"]')
    await wait('s.sound.effects.recent.includes("launch0")', 45000)
    await ui('unview')
    await ui('st-close')
  }
  const rebuilt = JSON.parse(await exportFile(now))
  const original = JSON.parse(exported)
  assert.deepEqual(rebuilt.story.run, original.story.run)
  assert.equal(rebuilt.best, 717)
  const run = original.fleet.run
  const expected = advance
    ? { ...run.data, format: 19, bell: bellDefaults(), infinity: infinityDefaults() }
    : workshop ? relayed(run.data) : expanded(run.data)
  if (tempest && !workshop) expected.line = run.data.line
  assert.equal(rebuilt.fleet.run.data.format, 19)
  assert.deepEqual(rebuilt.fleet.run, { ...run, data: expected })
  await p.screenshot({ path: dir + '/bundle-current.jpg', quality: 94 })
  assert.deepEqual(now.errors, [])
  console.log(
    `PASS actual ${version} complete backup, cancellation, damaged fleet rollback, story, best and train in the current build`,
  )
} finally {
  await now.browser.close()
}
