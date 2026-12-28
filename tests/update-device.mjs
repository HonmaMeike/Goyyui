// Real touch UI against the APK's HTML. Only the native event source is stubbed here.
// tests/android-update.mjs exercises downloads, signatures, grants and Android's installer.
import assert from 'node:assert/strict'
import { play } from './play.mjs'
import { readFileSync } from 'node:fs'

const { browser, p, dir, ui, state, errors, select, wait, touch } = await play()
const root = 'http://127.0.0.1/?inspect'
const { version: local } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)))
const version = local
  .split('.')
  .map((v, i) => Number(v) + Number(i === 2))
  .join('.')
const meta = {
  version,
  size: 12 * 1024 * 1024,
  notes: '- **车厢** 可以升级动力。\n- <img src=x onerror="alert(1)">\n- [链接](https://example.invalid)',
}
const event = async (data) =>
  p.evaluate((encoded) => window.railUpdate(encoded), Buffer.from(JSON.stringify(data)).toString('base64'))
const calls = () => p.evaluate(() => window.nativeCalls)
const back = () => p.evaluate(() => window.railBack())
const panel = () => p.locator('#updatesBody')
const shot = (label) =>
  p.screenshot({ path: dir + '/native-' + label + '.jpg', quality: 94, animations: 'disabled' })
const phase = async (state) =>
  p.locator(`.upStatus[data-state="${state}"]`).waitFor({ state: 'visible', timeout: 4000 })
const canInstall = async (value) =>
  assert.equal(await panel().getByRole('button', { name: '安装更新', exact: true }).isVisible(), value)
try {
  await p.addInitScript(() => {
    window.nativeCalls = []
    window.RailDevice = {}
    window.RailUpdates = Object.fromEntries(
      ['restore', 'check', 'download', 'install', 'cancel', 'discard', 'allowInstall', 'openPage'].map(
        (name) => [
          name,
          (...args) => {
            window.nativeCalls.push([name, ...args])
            if (name === 'restore') return Boolean(sessionStorage.pending)
          },
        ],
      ),
    )
  })
  await p.goto(root)
  assert.deepEqual(await calls(), [['restore']])
  await ui('updates')
  await phase('checking')
  assert.deepEqual(await calls(), [['restore'], ['check']])
  await event({ state: 'error', error: 'limit' })
  assert.match(await panel().innerText(), /限制/)
  await ui('update-check')
  await event({ state: 'available', ...meta })
  await phase('available')
  assert.equal(await panel().locator('img,a').count(), 0)
  assert.match(await panel().innerText(), /12\.0 MB/)
  await ui('update-download')
  await event({ state: 'downloading', received: meta.size / 4 })
  assert.equal(await panel().locator('progress').getAttribute('value'), '25')
  await shot('progress')
  await canInstall(false)
  await ui('update-cancel')
  await event({ state: 'cancelled' })
  await phase('cancelled')
  await ui('update-check')
  await event({ state: 'available', ...meta })
  await ui('update-download')
  await event({ state: 'verifying', ...meta })
  await canInstall(false)
  await event({ state: 'error', error: 'verify' })
  await phase('error')
  await canInstall(false)
  await shot('rejected')
  await ui('update-check')
  await event({ state: 'available', ...meta })
  await ui('update-download')
  assert(await back())
  await event({ state: 'downloading', received: meta.size })
  await event({ state: 'verifying', ...meta })
  await event({ state: 'ready', ...meta, permission: false })
  assert.equal((await state()).panel, '')
  assert.equal(await p.locator('.mast.hasUpdate').count(), 1)
  await ui('updates')
  await phase('ready')
  await canInstall(false)
  await shot('source')
  await ui('update-allow')
  await event({ state: 'ready', ...meta, permission: false })
  await canInstall(false)
  await event({ state: 'ready', ...meta, permission: true })
  await canInstall(true)
  assert.deepEqual(
    (await calls()).map(([name]) => name),
    [
      'restore',
      'check',
      'check',
      'download',
      'cancel',
      'check',
      'download',
      'check',
      'download',
      'allowInstall',
    ],
  )
  await shot('install')
  await ui('update-install')
  assert.deepEqual((await calls()).at(-1), ['install'])
  await event({ state: 'ready', ...meta, permission: true })
  await ui('update-page')
  assert.deepEqual((await calls()).at(-1), ['openPage'])
  await p.evaluate(() => {
    sessionStorage.pending = '1'
  })
  await p.reload()
  await ui('updates')
  await phase('verifying')
  await event({ state: 'ready', ...meta, permission: true })
  await canInstall(true)
  assert.deepEqual(await calls(), [['restore']])
  await ui('update-discard')
  assert.deepEqual((await calls()).at(-1), ['discard'])
  await event({ state: 'discarded' })
  await canInstall(false)
  await ui('update-check')
  await event({ state: 'current', version: local })
  assert.equal(await p.locator('.mast.hasUpdate').count(), 0)
  await ui('update-toggle')
  await ui('update-check')
  await event({ state: 'error', error: 'offline' })
  await p.evaluate(() => {
    delete sessionStorage.pending
  })
  await p.reload()
  assert.deepEqual(await calls(), [['restore']])
  // A long visit to Android settings must not open a second dialog over Updates.
  await ui('fleet')
  await wait('s.fleet&&s.time>.1')
  await select('[data-f="settings"]')
  await select('[data-f="updates"]')
  await event({ state: 'current', version: local })
  const at = await p.evaluate(() => {
    const t = Date.now()
    window.railSuspend(t)
    return t
  })
  await p.clock.setFixedTime(new Date(at + 360000))
  await p.evaluate(() => window.railResume())
  assert.equal((await state()).panel, 'updates')
  assert.equal((await state()).dialog, '')
  await back()
  assert.equal((await state()).dialog, 'settings')
  assert.deepEqual(errors, [])
  console.log(
    'PASS ' + (touch ? 'touch' : 'pointer') + ' · native update interface, progress, cancellation, failure, separate permission and install taps, offline restore and idle throttle',
  )
} catch (error) {
  await shot('failure')
  console.error(errors)
  throw error
} finally {
  await browser.close()
}
