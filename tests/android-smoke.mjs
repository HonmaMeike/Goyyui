// Exercise a clean, disposable CI emulator. Never install on a default device.
// UI Automator sees Android's actual accessibility tree, including WebView.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'

const [serial, apk] = process.argv.slice(2)
assert(/^emulator-\d+$/.test(serial))
assert(/Last-Train-\d+\.\d+\.\d+(-AdTest)?(-preview)?\.apk$/.test(apk))
const preview = apk.endsWith('-preview.apk')
const base = 'io.github.honmameike.lasttrain'
const pkg = base + (preview ? '.preview' : '')
const run = (...args) =>
  execFileSync('adb', ['-s', serial, ...args], {
    timeout: 45000,
    maxBuffer: 8 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe'],
  })
const sh = (...args) =>
  run('shell', ...args)
    .toString()
    .trim()
const output = 'playtest-output/android'
const shot = (name, landscape = false) => {
  const img = run('exec-out', 'screencap', '-p')
  writeFileSync(output + '/' + name + '.png', img)
  if (name !== 'failure') {
    const w = img.readUInt32BE(16),
      h = img.readUInt32BE(20)
    assert.equal(w > h, landscape, name + ' has unexpected dimensions ' + w + ' x ' + h)
  }
}
const notify = (s) => console.log('::notice::' + s)
let observed = ''
let waitingForLegacy = false,
  legacyWaitUsed = false
const launcher = (e) => ['com.google.android.apps.nexuslauncher', 'com.android.launcher3'].includes(e.package)
const picker = (e) => /^(com\.android|com\.google\.android)\.documentsui$/.test(e.package)
function tap(el) {
  const [a, b, x, y] = el.bounds.match(/\d+/g).map(Number)
  assert(x > a && y > b)
  sh('input', 'tap', String(Math.round((a + x) / 2)), String(Math.round((b + y) / 2)))
}
async function find(label, options = {}) {
  let confirmed = false
  for (let i = 0; i < 8; i++) {
    await delay(800)
    try {
      const path = '/data/local/tmp/rail-ui.xml'
      sh('rm', '-f', path)
      sh('uiautomator', 'dump', path)
      const xml = sh('cat', path)
      const els = [...xml.matchAll(/<node\b[^>]*>/g)].map(([tag]) =>
        Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])),
      )
      const visible = els.filter((e) => e.text || e['content-desc'])
      const controls = visible.filter((e) =>
        options.documents
          ? picker(e)
          : options.launcher
            ? launcher(e)
            : e.package === (options.appInfo ? 'com.android.settings' : pkg),
      )
      observed = (controls.length ? controls : visible)
        .map((e) => (e.text || e['content-desc']).slice(0, 40))
        .join(' / ')
        .slice(0, 460)
      // The previous public build can take longer than Android's input
      // timeout on a cold software renderer. Never hide a warning on the
      // release candidate. Only let the old, already installed app finish.
      if (waitingForLegacy && !legacyWaitUsed && observed.includes("末日列车 isn't responding")) {
        const wait = visible.find(
          (e) => e.package === 'android' && /^Wait$/i.test(e.text) && e.enabled === 'true',
        )
        if (wait) {
          notify('Old APK slow startup: allowed Android to wait once, before installing the new APK')
          legacyWaitUsed = true
          tap(wait)
          await delay(5000)
          continue
        }
      }
      // Only while seeding an old version, retry a dropped touch if the
      // previous UI still offers the exact, enabled action after two reads.
      if (waitingForLegacy && i === 2 && label === '关闭值守' && options.legacyToggle) {
        const on = controls.find(
          (e) => e.text === '开启值守' && e.enabled === 'true' && e.clickable === 'true',
        )
        if (on && !controls.some((e) => e.text === label)) {
          notify('Previous APK still in manual mode, tapping its enabled watch toggle once more')
          tap(on)
          await delay(1000)
          continue
        }
      }
      if (options.afterPick && (i === 0 || i === 3)) {
        console.log('After choosing file ' + (els[0]?.package || '-') + ' ' + observed)
      }
      if (options.afterPick && !confirmed && !controls.length) {
        const open = visible.find(
          (e) => picker(e) && /^open$/i.test(e.text) && e.enabled === 'true' && e.clickable === 'true',
        )
        if (open) {
          tap(open)
          confirmed = true
          continue
        }
      }
      if (options.cockpit && controls.some((e) => e.text === '可领取的巡航收益')) {
        const dismiss = controls.find((e) => [e.text, e['content-desc']].includes('关闭'))
        if (dismiss) tap(dismiss)
        continue
      }
      const choices = controls.filter((e) =>
        [e.text, e['content-desc']].some((s) => s?.toLowerCase().includes(label.toLowerCase())),
      )
      const el =
        (options.file && choices.find((e) => e.text?.startsWith(label))) ||
        choices.find((e) => e.clickable === 'true') ||
        choices.find((e) => e.text === label) ||
        choices[0]
      if (el) {
        if (options.launcher) {
          assert.equal(el.text || el['content-desc'], '末日列车')
          shot('00-launcher')
        }
        if (options.file) console.log('Selecting ' + el['resource-id'] + ' ' + el.bounds + ' in ' + observed)
        if (options.tap) {
          if (el.enabled === 'false') continue
          tap(el)
          if (waitingForLegacy) await delay(950)
        }
        return
      }
      if (options.launcher && (i === 1 || i === 4) && controls.length)
        sh('input', 'swipe', '330', '1200', '330', '400', '450')
      if (/重新上车|无法打开离线游戏|更新 Android 系统 WebView/.test(observed)) break
    } catch (e) {
      observed = e.message.slice(0, 210)
    }
  }
  throw Error('Missing ' + label + ' • ' + observed)
}
const start = async () => {
  sh(
    'am',
    'start',
    '-W',
    '-a',
    'android.intent.action.MAIN',
    '-c',
    'android.intent.category.LAUNCHER',
    '-f',
    '0x10200000',
    '-n',
    pkg + '/' + base + '.TrainActivity',
  )
  await delay(4600)
}
try {
  assert.equal(sh('getprop', 'ro.kernel.qemu'), '1')
  assert.equal(sh('pm', 'list', 'packages', pkg), '', 'Use a fresh emulator with no saved game')
  mkdirSync(output, { recursive: true })
  const sdk = sh('getprop', 'ro.build.version.sdk')
  const engine = sh('dumpsys', 'webviewupdate')
    .split('\n')
    .find((line) => line.includes('Current WebView package'))
  notify('Android API ' + sdk + ' · ' + engine?.trim())
  sh('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
  sh('settings', 'put', 'system', 'screen_off_timeout', '1800000')
  sh('cmd', 'window', 'user-rotation', 'lock', '0')
  await delay(2200)
  sh('wm', 'size', process.env.RAIL_PREVIOUS_APK ? '900x1920' : '720x1440')
  sh('wm', 'density', '300')
  sh('input', 'keyevent', 'KEYCODE_WAKEUP')
  sh('wm', 'dismiss-keyguard')
  // Let the launcher's first-boot work finish before installing the old APK.
  await delay(7500)
  const previous = process.env.RAIL_PREVIOUS_APK
  if (previous) {
    assert(!preview && /^.*Last-Train-\d+\.\d+\.\d+\.apk$/.test(previous))
    assert.match(run('install', '--no-streaming', previous).toString(), /Success/)
    notify('Booting previous APK before the upgrade')
    waitingForLegacy = true
    await start()
    await find('列车巡航', { tap: true })
    await delay(3000)
    await find('智能值守已关闭', { tap: true, cockpit: true })
    await find('开启值守', { tap: true })
    await find('关闭值守', { legacyToggle: true })
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1500)
    sh('am', 'force-stop', pkg)
    waitingForLegacy = false
    sh('wm', 'size', '720x1440')
    await delay(1800)
  }
  assert.match(run('install', '--no-streaming', ...(previous ? ['-r'] : []), apk).toString(), /Success/)
  if (process.env.RAIL_LAUNCHER_ONLY === '1') {
    assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
    assert(!preview && !previous)
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(3000)
    sh('input', 'swipe', '350', '1240', '350', '250', '365')
    await delay(1800)
    await find('末日列车', { launcher: true, tap: true })
    await delay(4800)
    await find('列车巡航')
    shot('01-launched')
    notify('PASS opened the game by its actual installed icon in the Android app drawer')
    process.exit(0)
  }
  if (!preview) {
    // Let Android render the installed adaptive icon with its own mask.
    // Inspect the app header only. No settings or permissions are changed.
    sh('am', 'start', '-W', '-a', 'android.settings.APPLICATION_DETAILS_SETTINGS', '-d', 'package:' + pkg)
    await find('末日列车', { appInfo: true })
    shot('00-android-icon')
    notify('PASS Android app details shows the installed game and icon')
    sh('input', 'keyevent', 'KEYCODE_BACK')
    await delay(750)
  }
  await start()
  if (previous) {
    await find('值守中')
    notify('PASS preserved watch settings after upgrading ' + previous + ' to ' + apk)
  }
  await find('列车巡航')
  console.log('WebView loaded the offline home screen')
  shot('01-home')
  await find('检查更新', { tap: true })
  await find('本机 v')
  await delay(3500)
  await find('本机 v')
  notify('Update sheet • ' + observed)
  shot('01-update')
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await find('列车巡航', { tap: true })
  await delay(4500)
  const watch = previous ? '智能值守已开启' : '智能值守已关闭'
  await find(watch, { cockpit: true })
  shot('02-expedition')
  await find(watch, { tap: true, cockpit: true })
  if (!previous) {
    await find('开启值守')
    await find('开启值守', { tap: true })
  }
  notify('Installed ' + pkg + ' and launched the expedition and watch panel')
  await find('关闭值守')
  console.log('Enabled watch through touch')
  shot('03-on-duty')
  sh('cmd', 'window', 'user-rotation', 'lock', '1')
  await delay(2200)
  await find('关闭值守')
  shot('04-landscape', true)
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await delay(900)
  await find('智能值守已开启')
  sh('input', 'keyevent', 'KEYCODE_A')
  await find('关闭值守')
  // The launcher can rotate the display again on Android 16. Choose the
  // starting orientation explicitly before testing process recreation.
  sh('cmd', 'window', 'user-rotation', 'lock', '0')
  await delay(1800)
  sh('input', 'keyevent', 'KEYCODE_HOME')
  await delay(1400)
  sh('am', 'force-stop', pkg)
  await start()
  await find('值守中')
  shot('05-restart')
  notify('PASS touch, watch enabled, rotation, Android Back, keyboard shortcut and save after restart')

  // Use only the file just created on this otherwise empty test device.
  await find('列车巡航', { tap: true })
  await delay(3000)
  await find('设置与存档', { tap: true, cockpit: true })
  await find('导出远征', { tap: true })
  await find('Save', { documents: true, tap: true })
  await find('导入远征', { tap: true })
  await find('Goyyui-rail.fleet-', { documents: true, tap: true, file: true })
  await find('导入远征存档', { afterPick: true })
  shot('06-confirm')
  await find('确认导入', { tap: true })
  await find('智能值守已开启')
  notify('PASS Android document picker export, import, confirmation and watch settings')

  await find('车库', { tap: true })
  await find('试射场', { tap: true })
  await find('炮塔试射场')
  await find('常速', { tap: true })
  await find('慢放')
  await find('集束弹', { tap: true })
  await find('5.4 米')
  shot('07-range')
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await find('升至 3 级', { tap: true })
  await find('免费整备', { tap: true })
  await find('撤销')
  shot('08-garage')
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await delay(650)
  sh('input', 'keyevent', 'KEYCODE_P')
  await find('主线 · 第1程', { tap: true })
  await find('收齐补给')
  shot('09-station')
  await find('自由视角', { tap: true })
  sh('input', 'swipe', '430', '620', '196', '806', '365')
  await find('视角回正')
  shot('10-orbit')
  await find('视角回正', { tap: true })
  await find('收齐补给', { tap: true })
  await find('发车', { tap: true })
  await find('主炮自动开火')
  shot('11-battle')
  notify('PASS slow-motion range, turret specialization, garage, shared train, camera and story controls')
} catch (e) {
  try {
    shot('failure')
    const errors = sh('logcat', '-t', '400', '-d', '-v', 'brief')
      .split('\n')
      .filter((s) =>
        /chromium|WebViewFactory|FATAL EXCEPTION|AndroidRuntime|Renderer process|CONSOLE/.test(s),
      )
      .map((s) => s.slice(0, 170))
      .slice(-10)
    console.error(
      '::error::' + [e.message, observed, ...errors].join(' • ').replaceAll('\n', ' ').slice(0, 1800),
    )
  } catch {
    console.error('::error::' + e.message.slice(0, 300))
  }
  throw e
}
