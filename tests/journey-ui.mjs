import { play } from './play.mjs'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { validFleet } from '../src/fleetSave.js'
import { archiveFleet } from './journey-fixture.mjs'

export async function journey(scenario) {
  const game = await play()
  const { p, state, select, wait, browser, ui, dir, errors, touch } = game
  const root = 'http://127.0.0.1/?inspect'
  const stamp = Date.parse('2026-12-21T18:24:11Z')
  const advance = async (ms = 0) => p.clock.setFixedTime(new Date(stamp + ms))
  const cmd = (name, id, from = '') =>
    select(from + '[data-f="' + name + '"]' + (id === undefined ? '' : '[data-id="' + id + '"]'))
  const modal = async (name) => assert.equal((await state()).dialog, name)
  const data = async () => {
    const { profile, storage, warning } = await state()
    assert.equal(storage, '')
    assert.equal(warning, '')
    assert(validFleet(profile), 'invalid expedition state')
    return profile
  }
  const shot = async (label) =>
    p.screenshot({ path: dir + '/journey-' + label + '.jpg', quality: 92, animations: 'disabled' })
  async function start() {
    await ui('fleet')
    await wait('s.fleet&&(s.time>.1||s.dialog==="idle")', 18000)
    if ((await state()).dialog === 'idle') await cmd('close')
    if (!(await state()).paused) await cmd('pause')
  }
  const send = async (raw) => {
    const [chooser] = await Promise.all([p.waitForEvent('filechooser'), cmd('import')])
    await chooser.setFiles({ name: 'rail.json', mimeType: 'application/json', buffer: Buffer.from(raw) })
  }
  async function load(profile) {
    await cmd('settings')
    await send(typeof profile === 'string' ? profile : archiveFleet(profile))
    await wait('s.dialog==="import"')
    await cmd('accept')
    await modal('')
    await cmd('pause')
    assert((await state()).paused)
    return data()
  }
  async function backup() {
    await cmd('settings')
    const [dl] = await Promise.all([p.waitForEvent('download'), cmd('export')])
    const raw = await readFile(await dl.path(), 'utf8')
    assert.deepEqual(JSON.parse(raw).run.data, await data())
    await cmd('close')
    return raw
  }
  try {
    await advance()
    await p.goto(root)
    await start()
    await scenario({ ...game, cmd, modal, shot, data, advance, stamp, start, load, backup, send })
    await data()
    assert.deepEqual(errors, [])
    console.log('passed', touch ? 'touch' : 'desktop')
  } finally {
    if (errors.length) console.error(errors.map((v) => v.slice(0, 320)))
    await browser.close()
  }
}
