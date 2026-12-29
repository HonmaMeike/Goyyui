// Manual release rehearsal, only on the fresh, disposable GitHub runner emulator.
// Install a disposable game, reject untrusted updates, then use Android's own
// confirmation dialog for an actual same-signer upgrade and check save retention.
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { writeFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'
import { fixtures, digest, trialId, gameId, port, version, previous } from './android-fixtures.mjs'

const serial = process.argv[2]
assert.equal(process.env.GITHUB_ACTIONS, 'true')
assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
assert.equal(serial, 'emulator-5554')
const call = promisify(execFile)
const adb = async (...args) =>
  (
    await call('adb', ['-s', serial, ...args], {
      timeout: 45000,
      maxBuffer: 10 * 1024 * 1024,
      encoding: 'buffer',
    })
  ).stdout
const shell = async (...args) => (await adb('shell', ...args)).toString().trim()
assert.equal(await shell('getprop', 'ro.kernel.qemu'), '1')
assert.equal(await shell('pm', 'list', 'packages', trialId), '')
const shot = async (label) =>
  writeFileSync('playtest-output/android/upgrade-' + label + '.png', await adb('exec-out', 'screencap', '-p'))
const notice = (label) => console.log('::notice::' + label)
const file = join(process.env.RUNNER_TEMP, 'older-test.apk')
const { initial, update, other } = fixtures()
const path = '/github.com/HonmaMeike/Goyyui/releases/download/v' + version + '/Last-Train-' + version + '-Android.apk'
const api = '/api.github.com/repos/HonmaMeike/Goyyui/releases/latest'
const cdn = 'release-assets.githubusercontent.com'
const journal = []
let mode = 'current'
const server = createServer(async (req, res) => {
  assert(['GET', 'HEAD'].includes(req.method))
  assert.equal(req.headers.authorization, undefined)
  assert.equal(req.headers.cookie, undefined)
  journal.push([mode, req.url, req.method])
  const payload = mode === 'signer' ? other : update
  if (mode === 'valid') {
    if (req.url === api) {
      res.writeHead(429)
      return res.end()
    }
    if (req.url === '/github.com/HonmaMeike/Goyyui/releases/latest') {
      res.writeHead(302, { Location: 'https://github.com/HonmaMeike/Goyyui/releases/tag/v' + version })
      return res.end()
    }
    if (req.url === path + '.sha256') {
      res.writeHead(302, { Location: 'https://' + cdn + '/sum' })
      return res.end()
    }
    if (req.url === '/' + cdn + '/sum') return res.end(digest(payload) + '  Last-Train-' + version + '-Android.apk\n')
  }
  if (req.url === api) {
    const tag = mode === 'current' ? previous : version
    const name = `Last-Train-${version}-Android.apk`
    const legacy = name.replace('-Android.apk', '.apk')
    const info = {
      draft: false,
      prerelease: false,
      tag_name: 'v' + tag,
      body: '- 检查安装前后的本机进度',
      assets:
        tag === version
          ? [
              {
                state: 'uploaded',
                name: mode === 'legacy' ? legacy : name,
                size: payload.length,
                digest: 'sha256:' + (mode === 'digest' ? '0'.repeat(64) : digest(payload)),
                browser_download_url: 'https:/' + (mode === 'legacy' ? path.replace('-Android.apk', '.apk') : path),
              },
            ]
          : [],
    }
    res.writeHead(200, { 'Content-Type': 'application/json' })
    return res.end(JSON.stringify(info))
  }
  if (req.url === path) {
    res.writeHead(302, {
      Location: 'https://' + (mode === 'redirect' ? 'example.invalid' : cdn) + '/fixture',
    })
    return res.end()
  }
  if (req.url === '/' + cdn + '/fixture') {
    res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Length': payload.length })
    if (req.method === 'HEAD') return res.end()
    const slow = mode === 'cancel'
    for (let i = 0; i < payload.length && !res.destroyed; i += 131072) {
      res.write(payload.subarray(i, i + 131072))
      if (slow) await delay(400)
    }
    return res.end()
  }
  res.writeHead(404)
  res.end()
})
const start = () => shell('am', 'start', '-W', '-n', trialId + '/' + gameId + '.TrainActivity')
let seen = ''
const xml = '/data/local/tmp/update-ui.xml'
const text = (e) => e.text || e['content-desc'] || ''
const isGame = (e) => e.package === trialId
const isInstaller = (e) => /packageinstaller|permissioncontroller/i.test(e.package)
async function tree(attempts = 3) {
  // During an Android transition the accessibility service can report "not idle"
  // without writing a file. Never reuse the previous window's dump.
  for (let i = 0; i < attempts; i++) {
    try {
      return await readWindow()
    } catch (error) {
      if (i + 1 === attempts) throw error
      await delay(800)
    }
  }
}
async function readWindow() {
  await shell('rm', '-f', xml)
  await shell('uiautomator', 'dump', xml)
  const data = await shell('cat', xml)
  const items = [...data.matchAll(/<node\b[^>]*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])),
  )
  seen = [items[0]?.package, ...items.filter((e) => text(e)).map((e) => text(e).slice(0, 40))]
    .join(' / ')
    .slice(0, 510)
  return items
}
async function tap(node) {
  const [a, b, x, y] = node.bounds.match(/\d+/g).map(Number)
  assert(a < x && b < y)
  await shell('input', 'tap', String(Math.round((a + x) / 2)), String(Math.round((b + y) / 2)))
}
async function find(label, click = false, belongs = isGame, { together = [], absent, routeField } = {}) {
  for (let i = 0; i < 14; i++) {
    await delay(550)
    let list
    try {
      list = await tree(1)
    } catch {
      continue
    }
    // The station remains in the accessibility tree beneath the tutorial.
    // Check the foreground and the target on the same snapshot before tapping.
    const controls = list.filter(belongs)
    const has = (name) => controls.some((e) => [e.text, e['content-desc']].some((s) => s?.includes(name)))
    if ((absent && has(absent)) || !together.every(has)) continue
    const matches = controls.filter((e) => {
      if (e.enabled === 'false') return false
      if (routeField) return e.class === 'android.widget.EditText'
      return [e.text, e['content-desc']].some(
        (s) => s && (label instanceof RegExp ? label.test(s) : s.includes(label)),
      )
    })
    if (routeField && matches.length !== 1) continue
    const item = matches.find((e) => e.clickable === 'true') || matches[0]
    if (item) {
      if (click) await tap(item)
      return item
    }
  }
  throw Error('Missing ' + label + ' • ' + seen)
}
async function download(test, label) {
  mode = test
  await find(label, true)
  await find('下载更新', true)
}
const packageVersion = async () =>
  (await shell('dumpsys', 'package', trialId)).match(/versionName=(\S+)/)?.[1]
const grant = async () => {
  await find('允许此来源安装', true)
  await delay(1400)
  // Android 16 Settings may expose only the Compose row label until the
  // switch has settled. Use its accessible title and verify the actual grant.
  const allowed = async () =>
    /REQUEST_INSTALL_PACKAGES:\s*allow\b/i.test(
      await shell('cmd', 'appops', 'get', trialId, 'REQUEST_INSTALL_PACKAGES'),
    )
  const settings = (e) => e.package === 'com.android.settings'
  const switchNode = (e) => settings(e) && (e.checkable === 'true' || e.class.endsWith('Switch'))
  const label = (e) => settings(e) && /Allow from this source|允许来自此来源|允许此来源/i.test(text(e))
  let options = await tree()
  for (let i = 0; i < 3 && !options.some(switchNode); i++) {
    await delay(800)
    options = await tree()
  }
  const toggle = options.find(switchNode) || options.find(label)
  assert(toggle, 'No installation switch • ' + seen)
  await shot('permission')
  if (!(await allowed())) await tap(toggle)
  await delay(1300)
  let current = await tree()
  if (current.some(settings)) {
    if (!(await allowed()) && current.some(switchNode) && current.find(switchNode).checked !== 'true') {
      await tap(current.find(switchNode))
      await delay(1500)
      current = await tree()
    }
    const checked = current.find(switchNode)
    const granted = await allowed()
    notice('Install unknown apps switch after tap • ' + checked?.checked + ' • app-op ' + granted)
    assert(checked?.checked === 'true' || granted, 'Install switch not enabled via Settings • ' + seen)
    if (current.some(settings)) await shell('input', 'keyevent', 'KEYCODE_BACK')
    await delay(1900)
    current = await tree()
  }
  if (!current.some(isGame)) {
    await start()
    await delay(2300)
    current = await tree()
  }
  if (!current.some((e) => isGame(e) && text(e).trim() === '安装更新')) {
    if (current.some((e) => isGame(e) && text(e).includes('检查更新'))) await find('检查更新', true)
  }
  await find(/^安装更新$/)
}
try {
  server.listen(port, '127.0.0.1')
  await once(server, 'listening')
  await adb('reverse', 'tcp:' + port, 'tcp:' + port)
  await shell('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
  await shell('settings', 'put', 'system', 'screen_off_timeout', '1800000')
  await shell('cmd', 'window', 'user-rotation', 'lock', '0')
  await shell('wm', 'size', '900x1920')
  await shell('wm', 'density', '300')
  await shell('input', 'keyevent', 'KEYCODE_WAKEUP')
  await shell('wm', 'dismiss-keyguard')
  writeFileSync(file, initial)
  assert.match((await adb('install', '--no-streaming', file)).toString(), /Success/)
  await start()
  assert.equal(await packageVersion(), previous)
  const first = '自由选关 · 第 1 关 · 最高通关 0 · 自动推关'
  const second = '自由选关 · 第 2 关 · 最高通关 0 · 自动推关'
  await find('跳过引导', true, isGame, { together: [first] })
  await find(first, true, isGame, { absent: '跳过引导' })
  // As in the production upgrade test, use the single numeric field. WebView
  // can split the text of a wrapping shortcut into several accessible nodes.
  await find('输入挑战关卡', true, isGame, { routeField: true, together: ['当前 1', '最高通关 0', '前线 1'] })
  await delay(650)
  await shell('input', 'keyevent', 'KEYCODE_MOVE_END', 'KEYCODE_DEL', 'KEYCODE_2', 'KEYCODE_ENTER')
  await find('挑战第 2 关', false, isGame, { together: ['满血试算'] })
  await shell('input', 'swipe', '330', '1100', '330', '420', '450')
  await find(/^逐步增难$/, true, isGame, { together: ['固定难度'] })
  await find(second)
  await shell('am', 'force-stop', trialId)
  await start()
  await find(second, false, isGame, { absent: '跳过引导' })
  await find('检查更新', true)
  await find('已是最新版本')
  mode = 'legacy'
  await find('重新检查', true)
  await find('新版附件尚未就绪')
  assert(!journal.some(([m, u]) => m === 'legacy' && u !== api))
  notice('PASS legacy filename ignored without offering an incompatible APK')
  await download('redirect', '重新检查')
  await find('未能确认正式版本')
  assert(!journal.some(([m, u]) => m === 'redirect' && u.includes('example.invalid')))
  await download('cancel', '重试')
  await find('取消下载', true)
  await find('下载已取消')
  await download('digest', '重新检查')
  await find('已丢弃安装包')
  await download('signer', '重试')
  await find('已丢弃安装包')
  assert.equal(await packageVersion(), previous)
  await shot('blocked')
  notice(
    'PASS blocked third-party redirect, cancelled transfer, rejected wrong digest and correctly hashed APK with wrong signer',
  )
  mode = 'valid'
  await find('重试', true)
  await find('下载更新')
  assert(journal.some(([m, u, method]) => m === 'valid' && u === path && method === 'HEAD'))
  assert(!journal.some(([m, u, method]) => m === 'valid' && u === path && method === 'GET'))
  await find('下载更新', true)
  await find('安装包已校验')
  await shot('verified')
  notice(
    'PASS fallback after API rate limit, metadata only until explicit download, validated SHA-256 and signing certificate',
  )
  const count = journal.length
  await shell('am', 'force-stop', trialId)
  await start()
  await find('检查更新', true)
  await find('安装包已校验')
  assert.equal(journal.length, count)
  await grant()
  assert.equal(await packageVersion(), previous)
  await find(/^安装更新$/, true)
  const cancel = await find(/^(cancel|取消)$/i, false, isInstaller)
  await shot('prompt')
  await tap(cancel)
  await find(/^安装更新$/)
  assert.equal(await packageVersion(), previous)
  notice('PASS offline restore, explicit per-source Android settings, system confirmation and cancellation')
  await find(/^安装更新$/, true)
  await find(/^(update|install|更新|安装)$/i, true, isInstaller)
  for (let n = 0; n < 40 && (await packageVersion()) !== version; n++) await delay(800)
  assert.equal(await packageVersion(), version)
  await delay(2400)
  const done = await tree()
  if (done.some(isInstaller)) await find(/^(open|打开)$/i, true, isInstaller)
  else if (!done.some(isGame)) await start()
  await find(second, false, isGame, { absent: '跳过引导' })
  await shot('retained')
  notice(
    'PASS Android system installer upgraded the isolated test app ' +
      previous +
      ' to ' +
      version +
      ' and preserved the selected stage',
  )
} catch (error) {
  await shot('failure').catch(() => {})
  const context = (await shell('logcat', '-t', '400', '-d', '-v', 'brief'))
    .split('\n')
    .filter((l) => /AndroidRuntime|FATAL EXCEPTION|CONSOLE|PackageInstaller.+(Invalid|error|failed)/i.test(l))
    .slice(-4)
    .map((l) => l.slice(0, 140))
  console.error(
    '::error::' +
      [String(error), mode, seen, JSON.stringify(journal.slice(-4)), ...context]
        .join(' • ')
        .replaceAll('\n', ' ')
        .slice(0, 2000),
  )
  throw error
} finally {
  server.close()
  await adb('reverse', '--remove', 'tcp:' + port).catch(() => {})
  unlinkSync(file)
}
