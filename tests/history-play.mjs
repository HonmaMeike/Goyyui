// Requires the original release tags in a full Git checkout. Never read or
// write browser storage directly. Load both pages from disk at one origin.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { play } from './play.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { gearDefaults, gearTickets } from '../src/fleetGear.js'
import { beginLine, lineDefaults } from '../src/line.js'
import { migrateFleet, validFleet } from '../src/fleetSave.js'
const root = 'http://127.0.0.1/?inspect'
function contains(live, old, k = '') {
  if (old && !Array.isArray(old) && typeof old === 'object') {
    for (const [name, value] of Object.entries(old)) contains(live[name], value, k + '.' + name)
    return
  }
  assert.deepEqual(live, old, k)
}
// Time and automatic income have their own clock-based tests. New maps
// can contain more keys, but every existing key and ordered array must match.
function diff(live, old) {
  for (const [key, val] of Object.entries(old)) {
    if (['format', 'lastAt', 'bank', 'ticketMs', 'idleMs'].includes(key)) continue
    contains(live[key], val, key)
  }
}
const history = [
  ['1.3.0', 'a4f96ae30369f8147daecb834106cb982e333f833549f53e70d9c8a680235baf', 12],
  ['1.2.0', 'ea64a7f9183ac6b49735a0a68aa247930263abbeb481ae4ea327890475909827', 11],
  ['1.1.0', 'cc5c2c3e8373844b4352f8157374a697e1fe9c3f99e8654e228a613bb677abcd', 10],
  ['1.0.1', 'e5d41f4c83b0eb9856bcb936c99dfcc20b1951298c615db6bd728d0b662d1477', 10],
  ['0.9.0', '2b0c90e3d7413a7e6b3d76875cfdff992ac0cef8bca27d29f257b34fd680c372'],
  ['0.8.0', '2c4571689ce45db07c867b1cf793e69d336ce17041ee8414c3a5e70b272a0761'],
  ['0.6', 'e5baee6cbb69621f24b6022a65f4b30ee505bc181380c59872516779c99d193c'],
  ['0.7.0', 'aa169e9b40840a6c74ef96a4703752cd1730ebf4ab27101f50e1a8eb0f0b49b7'],
  ['0.7.1', '1aaa057fde27933f26846986edf4a13845c3c24297653e16c84bfa17bcb5621e'],
  ['0.7.2', '4503705607508c07ad0e52e6f2f7231d2b2920694cf10c41f50b52b79055b3a0'],
  ['0.7.3', '3e65023ec958da862317c81099d8446f7acab124a6a4989d3d5553012f27f318'],
]
for (const [version, expected, format] of history) {
  const tag = version === '0.6' ? 'v0.6.0' : version === '0.7.3' ? 'v0.7.3-adtest.1' : 'v' + version
  const previous = execFileSync('git', ['show', 'refs/tags/' + tag + ':dist/Rail.html'], {
    maxBuffer: 48 * 1024 * 1024,
  })
  assert.equal(createHash('sha256').update(previous).digest('hex'), expected, tag)
  const { browser, p, errors, select, ui, state, wait, dir } = await play({ actionTimeout: 22000 })
  try {
    const cmd = (name, id) =>
      select('[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
    const before = (r) => r.fulfill({ body: previous, contentType: 'text/html; charset=utf-8' })
    await p.route(root, before)
    const blob = readFileSync(
      'tests/fixtures/rail-fleet-' + (version.startsWith('1.') ? '0.9.0' : version) + '.json',
    )
    const s = JSON.parse(blob).run.data
    await p.clock.setFixedTime(new Date(s.lastAt))
    await p.goto(root)
    await ui('fleet')
    await wait('s.fleet')
    await cmd('settings')
    const [dialog] = await Promise.all([p.waitForEvent('filechooser'), cmd('import')])
    await dialog.setFiles({ name: 'old-rail.json', mimeType: 'application/json', buffer: blob })
    await wait('s.dialog==="import"')
    // Click both controls within one task. A second frame before pause can
    // already award kills to a veteran train, making comparison ambiguous.
    await p.evaluate(() => {
      document.querySelector('[data-f="accept"]').click()
      document.querySelector('[data-f="pause"]').click()
    })
    await wait('!s.dialog && s.paused', 25000)
    const old = (await state()).profile
    assert.equal(old.format, format ?? s.format)
    // 1.2 opens its unified journey on import, before we ever load the
    // new game. The 0.9 fixture is at station 1 with no route selected.
    // Check that exact first dispatch, without ignoring any network data.
    const imported = structuredClone(s)
    if (['1.2.0', '1.3.0'].includes(version)) {
      assert.equal(imported.network.plan, null)
      assert.equal(imported.network.at, 1)
      imported.line = { ...lineDefaults(imported.network.legs), active: true }
      imported.network.plan = {
        path: [1, 0],
        index: 1,
        risk: false,
        crew: true,
        loop: false,
        pick: -2,
      }
    }
    diff(old, imported)
    await cmd('home')
    await p.unroute(root, before)
    // Same offline origin, newer HTML, same browser profile. No storage writes in the test.
    await p.reload()
    await p.waitForSelector('[data-ui="fleet"]')
    await p.evaluate(() => {
      document.querySelector('[data-ui="fleet"]').click()
      if (window.inspectGame().depot?.leaving) document.querySelector('[data-ui="st-skip"]').click()
      document.querySelector('[data-f="pause"]').click()
    })
    await wait('s.fleet && s.paused', 25000)
    const live = (await state()).profile
    assert.equal(live.format, 16)
    assert(validFleet(live))
    const departed = migrateFleet(structuredClone(old))
    beginLine(departed)
    diff(live, departed)
    if (!s.gear) assert.deepEqual(live.gear, gearDefaults())
    if (!s.freight) {
      assert.equal(live.freight.alloy, 0)
      assert.equal(live.freight.repair, 0)
      assert.equal(live.freight.fuel, 0)
    }
    assert.equal(live.network.at, s.network?.at ?? 0)
    assert.equal(live.network.legs, s.network?.legs ?? 0)
    assert(live.home.crew.every((r) => r === null))
    if (s.hunt) assert.deepEqual(live.hunt, departed.hunt)
    else assert(live.hunt.records.every((r) => !r.level && !r.wins && !r.recovered))
    await cmd('tab', 'garage')
    await cmd('car', 'guard')
    await p.screenshot({ path: dir + '/upgrade-' + version + '-guard.jpg' })
    await cmd('tab', 'draw')
    await cmd('gearTab', 'gun')
    await cmd('gearPull', 1)
    await wait('s.dialog==="gearResults"')
    const pulled = (await state()).profile
    assert.equal(gearTickets(pulled), gearTickets(live) - 1)
    await p.reload()
    await ui('fleet')
    await wait('s.fleet')
    const saved = (await state()).profile
    assert.deepEqual(pulled.gear, saved.gear)
    assert.equal(saved.draws, s.draws)
    console.log(
      'PASS real HTML',
      version,
      'upgrade with',
      s.cars.length,
      'cars,',
      s.draws,
      'prior draws,',
      gearTickets(live),
      'equipment vouchers and persistence',
    )
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
