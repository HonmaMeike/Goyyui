import { freshLeague } from '../src/arena/league.js'
// Let the previous official HTML write the actual complete backup file.
// Hand that download to a new, empty profile through the file picker.
import { play } from './play.mjs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { homeDefaults } from '../src/companions.js'

const previous = execFileSync('git', ['show', 'refs/tags/v0.9.0:dist/Rail.html'], {
  maxBuffer: 24 * 1024 * 1024,
})
assert.equal(
  createHash('sha256').update(previous).digest('hex'),
  '2b0c90e3d7413a7e6b3d76875cfdff992ac0cef8bca27d29f257b34fd680c372',
)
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
const old = await play({ actionTimeout: 20000 })
let exported
try {
  await old.p.clock.setFixedTime(time)
  await old.p.route(root, (r) => r.fulfill({ body: previous, contentType: 'text/html; charset=utf-8' }))
  await old.p.addInitScript(
    ([story, rail]) => {
      localStorage.setItem('goyyui.rail.progress', story)
      localStorage.setItem('goyyui.rail.fleet.progress', rail)
      localStorage.setItem('goyyui.rail.rush.best', '717')
    },
    [story, rail],
  )
  await old.p.goto(root)
  exported = await exportFile(old)
  const file = JSON.parse(exported)
  assert.equal(file.game, 'rail.backup')
  assert.equal(file.best, 717)
  assert.deepEqual(file.story.run, JSON.parse(story).run)
  assert.deepEqual(file.fleet.run, JSON.parse(rail).run)
  assert.equal(file.fleet.run.data.format, 8)
  assert.deepEqual(old.errors, [])
} finally {
  await old.browser.close()
}
const now = await play({ actionTimeout: 20000 })
const { p, ui, wait, dir } = now
const read = () =>
  p.evaluate(() =>
    Object.fromEntries(
      ['progress', 'fleet.progress', 'rush.best'].map((k) => [k, localStorage.getItem('goyyui.rail.' + k)]),
    ),
  )
async function choose(data) {
  const [file] = await Promise.all([p.waitForEvent('filechooser'), ui('import-rail')])
  await file.setFiles({ name: 'Train-0.9.0.json', mimeType: 'application/json', buffer: data })
}
try {
  await p.clock.setFixedTime(time)
  await p.goto(root)
  await ui('log-rail')
  const empty = await read()
  assert(!empty['fleet.progress'] && !empty.progress)
  await choose(exported)
  await wait('s.panel==="import"')
  await p.screenshot({ path: dir + '/bundle-old.jpg', quality: 94 })
  await p.locator('#sheet [data-ui="log-rail"]').click()
  assert.deepEqual(await read(), empty)
  const broken = JSON.parse(exported)
  broken.fleet.run.data.home = homeDefaults()
  await choose(Buffer.from(JSON.stringify(broken)))
  await p.getByText('无法读取这个文件。', { exact: false }).waitFor({ timeout: 8000 })
  assert.deepEqual(await read(), empty)
  await choose(exported)
  await wait('s.panel==="import"')
  await ui('restore-rail')
  await p.locator('.saveStatus.confirmed').waitFor()
  await p.reload()
  const rebuilt = JSON.parse(await exportFile(now))
  const original = JSON.parse(exported)
  assert.deepEqual(rebuilt.story.run, original.story.run)
  assert.equal(rebuilt.best, 717)
  assert.deepEqual(rebuilt.fleet.run.data, { ...original.fleet.run.data, format: 10, home: homeDefaults(), arena: freshLeague() })
  await p.screenshot({ path: dir + '/bundle-current.jpg', quality: 94 })
  assert.deepEqual(now.errors, [])
  console.log(
    'PASS actual 0.9.0 complete backup, cancellation, damaged fleet rollback, story, best and train in the current build',
  )
} finally {
  await now.browser.close()
}
