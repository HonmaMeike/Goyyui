// Exercise a clean, disposable CI emulator. Never install on a default device.
// UI Automator sees Android's actual accessibility tree, including WebView.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
import assert from 'node:assert/strict'

const [serial, apk] = process.argv.slice(2)
assert(/^emulator-\d+$/.test(serial))
assert(/Last-Train-\d+\.\d+\.\d+(-AdTest|-Android)?(-preview)?\.apk$/.test(apk))
const preview = apk.endsWith('-preview.apk')
const base = 'io.github.honmameike.lasttrain'
const parallel = process.env.RAIL_PARALLEL_PREVIEW === '1'
if (parallel) assert(preview && !apk.includes('-AdTest'))
const [, major, minor, patch] = /Last-Train-(\d+)\.(\d+)\.(\d+)/.exec(apk)
const isolated = base + '.v' + (Number(major) * 10000 + Number(minor) * 100 + Number(patch)) + '.preview'
let pkg = parallel ? isolated : base + (preview ? '.preview' : '')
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
  let launcherPosition = ''
  for (let i = 0; i < (options.attempts || 8); i++) {
    await delay(i === 0 ? (options.initialDelay ?? 800) : 800)
    try {
      const path = '/data/local/tmp/rail-ui.xml'
      sh('rm', '-f', path)
      const dump = sh('uiautomator', 'dump', path)
      if (dump.includes('ERROR')) throw Error(dump.slice(0, 180))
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
      // Confirm state and action on a single accessibility snapshot. Between
      // dumps a leg can finish and the same word can refer to the next route.
      if (
        options.together &&
        !options.together.every((text) =>
          controls.some((e) => [e.text, e['content-desc']].some((s) => s?.includes(text))),
        )
      )
        continue
      // Android WebView can expose only the numeric value of an EditText,
      // with its accessible name in a separate node. The route has one field.
      if (options.absent && controls.some((e) => [e.text, e['content-desc']].includes(options.absent)))
        continue
      const choices = options.routeField
        ? controls.filter((e) => e.class === 'android.widget.EditText')
        : controls.filter((e) =>
            [e.text, e['content-desc']].some((s) =>
              options.exact ? s === label : s?.toLowerCase().includes(label.toLowerCase()),
            ),
          )
      if (options.routeField && choices.length !== 1) continue
      const el =
        (options.file && choices.find((e) => e.text?.startsWith(label))) ||
        choices.find((e) => e.clickable === 'true') ||
        choices.find((e) => e.text === label) ||
        choices[0]
      if (el) {
        if (options.launcher) {
          assert.equal(el.text || el['content-desc'], '末日列车')
          // During a cold launch, the app drawer inserts a suggestions row.
          // Wait for the real icon bounds to settle before tapping.
          if (el.bounds !== launcherPosition) {
            launcherPosition = el.bounds
            continue
          }
          notify('Stable app drawer icon at ' + launcherPosition)
          shot('00-launcher')
        }
        if (options.file) console.log('Selecting ' + el['resource-id'] + ' ' + el.bounds + ' in ' + observed)
        if (options.tap) {
          if (el.enabled === 'false') continue
          tap(el)
          if (waitingForLegacy) await delay(950)
        }
        return el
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
const start = async (captureStart = false) => {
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
  // Give the old WebView time to compile its first shader programs on a
  // cold software renderer before sending the first touch.
  if (captureStart) {
    await delay(350)
    shot('00-opening')
  }
  await delay(waitingForLegacy ? 13500 : 4600)
}
// On a freshly booted API 34 Google APIs AVD, Android may restart the
// Google Play services process that supplies WebView with system fonts.
// A dependent Activity is killed as well. Observe first-boot stabilization
// *before* installing anything. Never retry a failed app action.
async function waitForFontService() {
  const started = Date.now()
  let previous = '',
    quiet = started,
    changed = false
  const pids = () =>
    sh('ps', '-A', '-o', 'PID,NAME')
      .split('\n')
      .filter((line) => /\scom\.google\.android\.gms(?:\.persistent)?\s*$/.test(line))
      .map((line) => line.trim().split(/\s+/)[0])
      .sort()
      .join(',')
  for (;;) {
    const current = pids()
    const now = Date.now()
    if (previous !== current) {
      if (previous) changed = true
      quiet = now
      previous = current
    }
    const age = now - started
    if (age >= 210000 || (age >= (changed ? 115000 : 175000) && now - quiet >= 30000)) {
      notify(
        'API 34 first boot observed for ' +
          Math.round(age / 1000) +
          ' s before install. Play services changed process: ' +
          changed +
          '; stable for ' +
          Math.round((now - quiet) / 1000) +
          ' s',
      )
      break
    }
    await delay(5000)
  }
}
const releaseTrial = process.env.RAIL_RELEASE_TRIAL !== undefined || process.env.RAIL_RELEASE_PREVIOUS !== undefined
let release
try {
  if (releaseTrial) {
    release = await import('./android-release.mjs')
    release.preflight({ serial, apk, base, run, sh })
  }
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
  sh('wm', 'size', '720x1440')
  sh('wm', 'density', process.env.RAIL_PREVIOUS_APK ? '240' : '300')
  sh('input', 'keyevent', 'KEYCODE_WAKEUP')
  sh('wm', 'dismiss-keyguard')
  // Let the launcher's first-boot work finish before installing either APK.
  await delay(7500)
  // WebView 113 on the Android 14 system image can send UI events for
  // every frame of a live fight. Use the player's normal pause shortcut
  // before requesting a stable accessibility tree. The 3D view stays live.
  const pauseForTree = async () => {
    if (sdk !== '34' && process.env.RAIL_LOADOUT_TRIAL !== '1') return
    sh('input', 'keyevent', 'KEYCODE_P')
    await delay(1100)
  }
  const previous = process.env.RAIL_PREVIOUS_APK
  const atlasTrial = process.env.RAIL_ATLAS_TRIAL === '1'
  // A reset trial must not seed, open, force-stop or clear the production package.
  const revivalTrial = process.env.RAIL_REVIVAL_TRIAL === '1'
  const coachTrial = process.env.RAIL_COACH_TRIAL === '1'
  if (coachTrial) assert(revivalTrial && process.env.RAIL_TIDE_TRIAL === '1')
  if (revivalTrial) assert(atlasTrial && parallel)
  if (atlasTrial)
    assert(preview && !previous && pkg === (parallel ? isolated : base + '.preview') && pkg !== base)
  const migration = process.env.RAIL_MIGRATION_TRIAL === '1'
  if (migration) assert(!previous && !preview && !parallel && !atlasTrial && pkg === base)
  const offlineRelease = process.env.RAIL_RELEASE_TRIAL === 'offline'
  if (process.env.RAIL_OFFLINE_TRIAL === '1' || migration || offlineRelease) {
    // Change radios only in the blank disposable CI image checked above.
    assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
    assert.equal(process.env.GITHUB_ACTIONS, 'true')
    assert((previous || atlasTrial || migration || offlineRelease) && ['34', '35', '36'].includes(sdk))
    sh('cmd', 'connectivity', 'airplane-mode', 'enable')
    sh('svc', 'wifi', 'disable')
    sh('svc', 'data', 'disable')
    await delay(3000)
    assert.equal(sh('settings', 'get', 'global', 'airplane_mode_on'), '1')
    assert(
      !sh('ip', 'route', 'show', 'table', 'all')
        .split('\n')
        .some((line) => /^default .* dev (wlan|rmnet)/.test(line)),
    )
    notify('API ' + sdk + ' airplane mode, cellular data and Wi-Fi off before installation')
  }
  if (release) {
    await release.upgrade({
      apk, base, run, sh, start, find, shot, notify, tap,
      legacy: (active) => { waitingForLegacy = active },
    })
    process.exit(0)
  }
  if (sdk === '34' && process.env.RUNNER_ENVIRONMENT === 'github-hosted') await waitForFontService()
  if (migration) {
    const { rehearseMigration } = await import('./android-migration.mjs')
    await rehearseMigration({
      apk, base, isolated, run, sh, start, find, shot, notify,
      select: (target, legacy = false) => {
        assert(target === base || target === isolated)
        pkg = target
        waitingForLegacy = legacy
      },
    })
    process.exit(0)
  }
  if (previous) {
    assert(!preview && /^.*Last-Train-\d+\.\d+\.\d+(-AdTest|-Android)?\.apk$/.test(previous))
    assert.match(run('install', '--no-streaming', previous).toString(), /Success/)
    notify('Booting previous APK before the upgrade')
    waitingForLegacy = true
    await start()
    // The unified station in 1.2.0 labels its legacy cruise entry 出发.
    const unified = /Last-Train-1\.(?:[2-9]|\d\d+)\./.test(previous)
    await find(unified ? '出发 · ' : '列车巡航', { tap: true })
    await delay(3000)
    await pauseForTree()
    await find('智能值守已关闭', { tap: true, cockpit: true })
    await find('开启值守', { tap: true })
    await find('关闭值守', { legacyToggle: true })
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1500)
    sh('am', 'force-stop', pkg)
    waitingForLegacy = false
    sh('wm', 'density', '300')
    await delay(1800)
  }
  const sibling = process.env.RAIL_SIBLING_APK
  const siblingVersion = sibling && /Last-Train-(1\.[56789]\.0|1\.6\.1)-preview\.apk$/.exec(sibling)?.[1]
  const siblingHash = {
    '1.9.0': '3eddfd532fdcdc4dc25eec7fd0c050056f32c53630368bd785ffdb195383889b',
    '1.8.0': '8306cbc76f07b9d5a8176bae9c512dfc8608ce152520f40961279b2412ea783f',
    '1.7.0': '3c688c605e3f6ef2773cea6797ddc322f0085adaa45b6a2b097a42cf16d6258f',
    '1.6.1': '4d205e65a64ff7a5c4b542e4e5ab3d3a265ea8be2751b9485c19178c9d502638',
    '1.5.0': '52b8fb114aa2833547d65df4b89d2cda5b7e64651408fc71254e9994fe1b980c',
    '1.6.0': '13a6d99026562ac4f5f6084ddd2440b3a09e5101b3a76d6597438ce119452af9',
  }
  const siblingCode = { '1.9.0': 10900, '1.8.0': 10800, '1.7.0': 10700, '1.6.1': 10601, '1.6.0': 10600, '1.5.0': 10500 }
  const siblingPackage = base + '.v' + siblingCode[siblingVersion] + '.preview'
  if (sibling) {
    assert(siblingVersion && revivalTrial && pkg !== siblingPackage)
    assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
    assert.equal(
      createHash('sha256').update(readFileSync(sibling)).digest('hex'),
      siblingHash[siblingVersion],
    )
    assert.match(run('install', '--no-streaming', sibling).toString(), /Success/)
  }
  assert.match(run('install', '--no-streaming', ...(previous ? ['-r'] : []), apk).toString(), /Success/)
  if (sibling) {
    const installed = sh('pm', 'list', 'packages', base).split(/\s+/)
    for (const id of [siblingPackage, pkg]) assert(installed.includes('package:' + id))
    assert(!installed.includes('package:' + base))
    notify('PASS installed ' + siblingVersion + ' plus ' + pkg + ' at the same time without removing either sandbox')
  }
  if (process.env.RAIL_LAUNCHER_ONLY === '1') {
    assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
    assert(!preview && !previous)
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(3000)
    sh('input', 'swipe', '350', '1240', '350', '250', '365')
    await delay(1800)
    await find('末日列车', { launcher: true, tap: true })
    await delay(4800)
    await find('出发 · ')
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
  await start(atlasTrial)
  if (previous) {
    await find('值守中')
    notify('PASS preserved watch settings after upgrading ' + previous + ' to ' + apk)
  }
  await find('出发 · ')
  console.log('WebView loaded the offline home screen')
  shot('01-home')
  if (atlasTrial) {
    const see = (label, together = []) => find(label, { together, attempts: 12 })
    const press = (label, together = []) => find(label, { together, tap: true, attempts: 12 })
    const back = () => sh('input', 'keyevent', 'KEYCODE_BACK')
    const station = async (enabled) => {
      const depart = await see('出发 · ', ['中央车站', '世界地图'])
      const description = [depart.text, depart['content-desc']].join(' ')
      assert.equal(description.includes('值守中'), enabled, description)
    }
    const restart = async (enabled) => {
      sh('input', 'keyevent', 'KEYCODE_HOME')
      await delay(2000)
      sh('am', 'force-stop', pkg)
      await start()
      await station(enabled)
    }
    const settings = async (name) => {
      await press('设置', ['出发 · '])
      await see('车长控制室', ['列车电台与音量', '战斗表现'])
      if (name) shot(name)
      // Only scroll by coordinates. Resolve taps again from the Android
      // accessibility tree after the sheet moves on the 720 x 1440 AVD.
      sh('input', 'swipe', '330', '1120', '330', '290', '500')
      await see('重置存档', ['设置与存档', '智能值守', '自动保存'])
    }
    const enableWatch = async () => {
      await press('智能值守', ['设置与存档'])
      await press('开启值守', ['未开启值守'])
      await see('关闭值守')
      back()
      await see('重置存档', ['设置与存档'])
    }
    const review = async (capture) => {
      await press('重置存档', ['设置与存档'])
      await see('先导出完整备份', ['重置本机存档', '继续重置'])
      if (capture) shot('121-review')
      await press('继续重置')
      const locked = await see('确认重置', ['保留存档', '我知道此操作无法撤销'])
      assert.equal(locked.enabled, 'false', 'confirmation must start disabled')
      if (capture) shot('122-locked')
    }

    const skipCoach = async () => {
      await press('跳过引导', ['出发 · '])
      await find('出发 · ', { absent: '跳过引导', together: ['世界地图'] })
    }
    if (coachTrial) {
      // Use the untouched profile before the existing reset test. That reset
      // restores the starter stage and budget for the 1.5 and 1.6 scenarios.
      const first = '自由选关 · 第 1 关 · 最高通关 0 · 自动推关'
      const second = '自由选关 · 第 2 关 · 最高通关 0 · 自动推关'
      await see('跳过引导', [first, '出发 · '])
      shot('170-first-guide')
      await skipCoach()
      await press('末日列车操作指南', [first])
      await press('车站实操引导')
      await see('跳过引导', [first])
      shot('171-guide-reopened')
      await skipCoach()
      notify('PASS new player guide, skip and manual replay from station help')

      await press('末日狂潮', [first])
      for (const [rank, percent] of [['I', 32], ['II', 48], ['III', 72], ['IV', 110], ['V', 160]]) {
        // Match the separator as well so that I cannot accidentally select IV.
        await press('威胁 ' + rank + ' ·', ['自动鸣笛'])
        const go = await see('迎战巨神', ['胜利铆币 +' + percent + '%', '本车秒伤', '建议'])
        assert.equal(go.enabled, 'true', 'Starter crew cannot dispatch rank ' + rank)
        assert.equal(go.clickable, 'true')
      }
      await see('高危', ['天灾降临', '迎战巨神'])
      shot('172-threat-v')
      back()
      await station(false)
      notify('PASS I through V selectable before first clear, with enabled dispatch and V risk warning')

      await press(first, ['世界地图'])
      await find('输入挑战关卡', {
        together: ['当前 1', '最高通关 0', '前线 1'],
        routeField: true,
        tap: true,
      })
      await delay(650)
      // End + delete removes the initial 1 regardless of the tap position.
      sh('input', 'keyevent', 'KEYCODE_MOVE_END', 'KEYCODE_DEL', 'KEYCODE_2', 'KEYCODE_ENTER')
      await see('挑战第 2 关', ['满血试算'])
      sh('input', 'swipe', '330', '1100', '330', '420', '450')
      await find('逐步增难', { exact: true, together: ['固定难度'] })
      shot('173-stage-preview')
      await find('逐步增难', { exact: true, tap: true, together: ['固定难度'] })
      await see(second, ['出发 · '])
      shot('174-stage-selected')
      await press('出发 · ', [second])
      // Open the route directly from the HUD. This pauses the simulation,
      // avoiding any dependence on when a particular enemy appears.
      await find(second, { tap: true, together: ['暂停战斗'], cockpit: true, attempts: 16 })
      await see('当前 2', ['前线 1', '最高通关 0', '自由选关'])
      shot('175-stage-in-battle')
      await restart(false)
      await see(second, ['出发 · '])
      notify('PASS stage entry, saved selection, battle HUD route picker and cold restart at stage 2')
    }

    // A real non-default setting makes cancellation and cold launches
    // observable without importing a fixture or inspecting WebView storage.
    await station(false)
    await press('设置', ['出发 · '])
    await see('珍珠白 × 日落橙', ['界面配色'])
    await press('樱花粉配紫晶')
    await see('樱花粉 × 紫晶')
    shot('118-orchid')
    back()
    await station(false)
    await restart(false)
    await press('设置', ['出发 · '])
    await see('樱花粉 × 紫晶')
    await press('瓷白配炭黑')
    await see('瓷白 × 炭黑')
    shot('119-carbon')
    await press('珍珠白配日落橙')
    await see('珍珠白 × 日落橙')
    back()
    await station(false)
    notify('PASS three paint choices, cold restart persistence and default restoration')
    await settings('120-console')
    await enableWatch()
    await review(true)
    await press('保留存档')
    await see('设置与存档')
    back()
    await station(true)
    await restart(true)
    shot('123-cancelled')
    notify('PASS preview settings and cancelled reset retained watch across process death')

    await settings()
    await review(false)
    await press('我知道此操作无法撤销')
    assert.equal((await see('确认重置')).enabled, 'true')
    shot('124-armed')
    await press('确认重置', ['保留存档'])
    await station(false)
    shot('125-cleared')
    if (coachTrial) await skipCoach()
    await restart(false)
    await settings()
    await enableWatch()
    back()
    await station(true)
    await restart(true)
    if (parallel && coachTrial && Number(major) * 10000 + Number(minor) * 100 + Number(patch) >= 10900) {
      const { inspectFigures } = await import('./android-figures.mjs')
      await inspectFigures({
        run,
        sh,
        find,
        capture: (name) => shot('190-' + name),
        home: () => station(true),
        stage: (name) => console.log('1.9.0', name),
      })
      await restart(true)
      notify('PASS station photography, graphics modes, journal and 3D character comparison')
    }
    if (parallel && coachTrial && Number(major) >= 2) {
      const { inspectBell } = await import('./android-bell.mjs')
      await inspectBell({
        sh,
        find,
        capture: (name) => shot('200-' + name),
        home: () => station(true),
        stage: (name) => console.log('2.0.0', name),
      })
      await restart(true)
      notify('PASS harbor ticket, 3D transformation and logbook on Android')
    }
    shot('126-first-save')
    notify('PASS reset returned to Central Station, stayed cleared and accepted the first new save')

    if (revivalTrial) {
      await press('铁道复兴', ['出发 · '])
      await see('免费接轨', ['铜钟总站', '一键收取'])
      shot('140-yard')
      await press('免费接轨')
      await see('接轨台', ['提示', '撤回', '重置'])
      shot('141-table')
      await press('交给工程队')
      await see('送电', ['全线接通'])
      shot('142-power')
      await press('送电')
      await see('规划去', ['钟楼货场', '调度'])
      await delay(2200)
      shot('143-workshop')
      await press('调度', ['钟楼货场'])
      await see('已驻扎', ['车站调度', '铆币'])
      shot('144-shift')
      await press('关闭')
      await station(true)
      await restart(true)
      await press('铁道复兴', ['世界地图'])
      await see('规划去', ['钟楼货场', '调度'])
      await press('欣赏车站全景')
      await see('当前车站', ['修复前', '返回建设'])
      shot('145-restored')
      await press('修复前')
      await see('当前车站')
      shot('146-then')
      await press('返回建设')
      await press('规划去')
      await see('发车 · ', ['预计余血', '幸存者都市'])
      shot('147-plan')
      await press('关闭')
      await station(true)
      await press('铁道复兴', ['世界地图'])
      await press('通车纪念册', ['调度'])
      await see('晨钟高架', ['晨光同行', '通车纪念册'])
      shot('148-album')
      await press('欣赏插画')
      await see('返回纪念册', ['晨光同行'])
      shot('149-dawn')
      await press('返回纪念册')
      await see('晨钟高架', ['通车纪念册'])
      await press('关闭')
      await station(true)
      notify('PASS offline rail pass, illustrated cover and return to station')
      notify(
        'PASS offline workbench power, first warehouse, force-stop, before/after photo and route preview',
      )
    }
    await press('世界地图', ['出发 · '])
    await see('失声之夜', ['世界地图', '全线图', '手记'])
    shot('127-world')
    await press('全线图')
    await see('全线图 · 40 站')
    shot('128-atlas')
    back()
    await press('查看路网', ['旧路腹地', '失声之夜'])
    await see('手记', ['中央车站'])
    shot('129-region')
    await press('手记')
    await see('停摆的第十三响', ['行车手记'])
    // Read the unlocked station letter, not just the chapter heading.
    sh('input', 'swipe', '330', '1060', '330', '750', '640')
    await see('钟楼停了十七年', ['站台来信', '中央车站'])
    shot('130-letter')
    await press('关闭')
    await station(true)
    notify('PASS world map, all 40 stations, regional map and first letter in Android WebView')

    // New, disposable preview profile only. Use its starting tickets and
    // real WebView controls. Don't buy anything or claim the daily gift.
    await press('乘客招募', ['出发 · '])
    await see('招募十次', ['概率说明', '心愿乘客'])
    shot('131-radio')
    await press('概率说明')
    await see('招募概率', ['双保底'])
    shot('132-rates')
    await press('关闭')
    await press('招募十次', ['概率说明'])
    await delay(830)
    shot('132-train')
    await see('揭晓第 1 位乘客', ['到站欢迎礼'])
    await delay(1900)
    shot('133-tickets')
    await press('全部揭晓')
    await delay(1510)
    shot('133-spotlight')
    await see('推荐上阵', ['到站欢迎礼'])
    await delay(700)
    shot('134-crew')
    await press('推荐上阵')
    await see('预计秒伤', ['强度推荐', '耐久'])
    shot('134-plan')
    if (!observed.includes('暂无更优搭配')) {
      await press('一键上阵', ['预计秒伤'])
      await see('撤销上阵', ['上阵完成'])
      shot('134-posts')
      await press('撤销上阵', ['上阵完成'])
      await see('强度推荐', ['预计秒伤'])
    }
    await press('关闭')
    await press('商城', ['乘务图鉴'])
    await see('整备补给站', ['每日补给箱', '列车商城'])
    shot('135-market')
    await press('每日补给箱')
    await see('列车补给', ['每日免费礼包', '车上库存'])
    shot('136-daily')
    await press('关闭')
    await press('乘务', ['整备补给站'])
    await see('乘务图鉴', ['外勤'])
    shot('137-album')
    notify('PASS offline recruitment, odds, ten printed tickets, recommendation, shop, stock and album')
    await press('回车站', ['乘务图鉴'])
    await press('出发 · ', ['世界地图'])
    await see('暂停战斗', ['战术'])
    shot('138-battle')
    await press('暂停战斗')
    await see('继续战斗', ['战术'])
    shot('139-hold')
    await press('继续战斗')
    await see('暂停战斗')
    notify('PASS real WebView departure, pause and resume in airplane mode')

    if (process.env.RAIL_TIDE_TRIAL === '1') {
      assert(revivalTrial && parallel)
      // A cold restart leaves normal station orders intact. Exercise a
      // full raid using the same profile, real clock and WebView controls.
      await restart(true)
      await press('末日狂潮', ['世界地图'])
      await see('迎战巨神', ['怪物图鉴', '巨神攻略', '自动鸣笛'])
      shot('160-depart')
      await press('怪物图鉴')
      await see('飞翼兽', ['精英特性', '狂奔者'])
      await press('飞翼兽')
      await see('俯冲攻击', ['寄生体'])
      shot('161-album')
      await press('巨神攻略')
      await see('终结时机', ['轨道重炮', '机械臂'])
      shot('162-core')
      await press('出击', ['部件破坏'])
      await press('迎战巨神', ['自动鸣笛'])
      await press('鸣笛引怪', ['暂停战斗'])
      // Inspect the horn count and press pause from one UI dump. A slow
      // Android capture can cross the transition to part targeting, which
      // replaces the horn readout. Preserve the actual paused phase on both
      // rotations, then verify the one horn again in the saved raid report.
      await find('暂停战斗', { together: ['已鸣笛 1/3'], tap: true, initialDelay: 250, attempts: 12 })
      await see('继续战斗')
      const pausedHud = observed.includes('左肩导弹架') ? '左肩导弹架' : '已鸣笛 1/3'
      await see('继续战斗', [pausedHud])
      shot('163-swarm')
      sh('cmd', 'window', 'user-rotation', 'lock', '1')
      await delay(1700)
      await see('继续战斗', [pausedHud])
      shot('164-side', true)
      sh('cmd', 'window', 'user-rotation', 'lock', '0')
      await delay(1700)
      await press('继续战斗', [pausedHud])
      await find('左肩导弹架', { together: ['机械臂', '胸口装甲'], attempts: 75 })
      shot('165-breaker')
      await find('突破狂潮', { together: ['再战一程', '整备站'], attempts: 65 })
      shot('166-receipt')
      await press('整备站', ['再战一程'])
      await press('末日狂潮', ['世界地图'])
      await press('战报', ['迎战巨神'])
      await see('最近一程', ['鸣笛 1 次', '突破次数'])
      shot('167-record')
      notify('PASS offline raid, horn, rotation, five components, victory and saved report on Android')
    }
    process.exit(0)
  }
  const tempest = process.env.RAIL_TEMPEST_TRIAL
  if (tempest) {
    const press = (label) => find(label, { tap: true, attempts: 14 })
    await press('机械天灾')
    await find('裂地重装者')
    await find('支撑腿')
    shot('102-dispatch')
    await press('联动')
    await find('应急牵引')
    shot('103-links')
    await press('传奇')
    await find('凤凰反应炉')
    shot('104-relics')
    await press('追踪')
    await find('追踪这只巨兽')
    await press('追踪这只巨兽')
    await find('裂地重装者')
    await find('出发 · ')
    sh('am', 'force-stop', pkg)
    await start()
    await find('裂地重装者')
    await find('出发 · ')
    if (previous) await find('值守中')
    shot('105-tracked')
    notify('PASS giant selection, linked cars, six relics, tracked target after process restart')
  }
  if (process.env.RAIL_INSPECTION_TRIAL === '1') {
    const press = (label) => find(label, { tap: true, attempts: 12 })
    await press('编组与升级')
    await press('检阅模型与试听音效')
    await find('回正')
    await find('贯星电磁炮')
    shot('90-engine')
    // The sound prompt expires in 3.6 s. A cold UI Automator dump can
    // outlast the cue. Replay it on the same inspection screen and still
    // require a positive acknowledgement from the actual WebView.
    for (let trial = 1; ; trial++) {
      await press('鸣笛')
      try {
        await find('再点一次停止', { attempts: 1, initialDelay: 80 })
        break
      } catch (e) {
        if (trial === 3 || !observed.includes('鸣笛') || observed.includes('解码失败')) throw e
      }
    }
    await press('试射主炮')
    await delay(445)
    shot('91-fire')
    if (tempest) {
      await press('群星贯穿')
      await delay(1190)
      shot('106-awaken')
    }
    await press('下一款')
    await find('壁垒震荡炮')
    notify('PASS offline inspection, horn bank ready, main gun and switching locomotives')
    await press('车厢')
    await find('铁壁战车')
    await press('上一款')
    await find('装甲运输车')
    await press('行车')
    await delay(640)
    shot('92-transport')
    sh('cmd', 'window', 'user-rotation', 'lock', '1')
    await delay(3100)
    await find('装甲运输车')
    await press('炮塔')
    await find('蜂群机炮')
    await press('上一款')
    await find('超大型电磁主炮')
    await press('试射')
    await delay(320)
    shot('93-gun', true)
    await press('敌车')
    await find('荒原掠夺号')
    shot('94-enemy', true)
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1800)
    await start()
    await find('荒原掠夺号')
    sh('cmd', 'window', 'user-rotation', 'lock', '0')
    await delay(2200)
    await find('荒原掠夺号')
    if (tempest) {
      await press('巨兽')
      await find('巨兽鸣吼')
      await find('断桥重炮')
      await press('断桥重炮')
      await delay(900)
      shot('107-strider')
      await press('部件破坏')
      await delay(970)
      shot('108-sever')
      await press('上一款')
      await find('天基裁决')
      await press('天基裁决')
      await delay(1050)
      shot('109-arbiter')
      notify('PASS inspected awakening, bridge battery, severed parts and orbital attack in WebView')
    }
    sh('input', 'keyevent', 'KEYCODE_BACK')
    await find('列车编组')
    await press('完成')
    await find('出发 · ')
    if (previous) await find('值守中')
    shot('95-return')
    notify('PASS carriage, gun, enemy, rotation, background, Back and return to the same station')
    if (!process.env.RAIL_ARENA_TRIAL && !process.env.RAIL_ENDLESS_TRIAL) process.exit(0)
  }
  if (process.env.RAIL_ENDLESS_TRIAL === '1') {
    const press = (label) => find(label, { tap: true, cockpit: true, attempts: 14 })
    await press('出发 · ')
    // Wait for the actual battle HUD. Slow WebViews can still be playing
    // the station transition after several seconds.
    await press('暂停战斗')
    await find('继续战斗', { cockpit: true })
    await find('荒原铁路', { cockpit: true })
    await press('到站停车')
    await find('恢复连续行驶')
    shot('96-journey')
    await press('车库')
    await find('回巡航')
    sh('cmd', 'window', 'user-rotation', 'lock', '1')
    await delay(2400)
    await find('回巡航')
    shot('97-train', true)
    await press('回巡航')
    await find('恢复连续行驶')
    await press('继续战斗')
    await find('暂停战斗', { cockpit: true })
    sh('input', 'keyevent', 'KEYCODE_Q')
    await delay(475)
    shot('98-cannon', true)
    sh('cmd', 'window', 'user-rotation', 'lock', '0')
    await find('出发 · 第 2 程', { attempts: 65 })
    if (previous) await find('值守中')
    shot('99-arrival')
    sh('am', 'force-stop', pkg)
    await start()
    await find('出发 · 第 2 程')
    if (previous) await find('值守中')
    notify(
      'PASS live departure, pause, garage, rotation, automatic parking, second leg after process restart',
    )
    await press('编组与升级')
    await press('一键升级')
    await find('升级明细')
    await press('25%')
    await find('升级后剩余')
    shot('100-estimate')
    await press('一键升级')
    await find('列车编组')
    await find('Lv.4')
    await press('完成')
    sh('am', 'force-stop', pkg)
    await start()
    await find('出发 · 第 2 程')
    await press('编组与升级')
    await find('Lv.4')
    shot('101-upgraded')
    await press('完成')
    notify('PASS reserved budget, balanced engine + mounts upgrade and persistence after restart')
    if (tempest === 'journey') {
      // Continue the existing second leg after the real stop and restart.
      // Use only WebView accessibility nodes, never inject a save or time.
      await find('裂地重装者')
      await press('出发 · ')
      await find('暂停战斗', { attempts: 32 })
      await find('支撑腿', { attempts: 88 })
      shot('110-bridge')
      // Start looking at the fifth departure. A powered-up train can
      // finish the rematch in the time it takes to dump a live WebView
      // and send the next key event. Stop moving while reading each tree.
      await find('第5程', { together: ['暂停战斗'], attempts: 128 })
      const pauseKey = () => sh('input', 'keyevent', 'KEYCODE_P')
      pauseKey()
      const inherited = ['右肩炮', '已毁', '支撑腿', '核心', '第5程']
      for (let step = 0; step < 24; step++) {
        await find('继续战斗', { together: ['第5程'], attempts: 6, initialDelay: 320 })
        if (inherited.every((word) => observed.includes(word))) break
        assert(!observed.includes('巨兽已击破'), 'Missed fifth-leg target strip ' + observed)
        pauseKey()
        await delay(1150)
        pauseKey()
      }
      // Require all five markers in one paused accessibility snapshot.
      await find('继续战斗', { together: inherited, attempts: 3 })
      shot('111-rematch')
      notify('PASS rematch on leg 5 with shoulder cannon destroyed, support legs and core on screen')
      // On a narrow display the giant uses the quick controls. Set
      // the stop order from Tactics without leaving this encounter.
      await press('战术、编组与值班')
      await find('到站停车', { tap: true, together: ['战术指挥'] })
      await find('取消停车', { together: ['本程结束后回站'] })
      shot('111-park')
      sh('input', 'keyevent', 'KEYCODE_BACK')
      await press('继续战斗')
      notify('PASS stop order during rematch without advancing the fight')
      await find('出发 · ', { attempts: 70 })
      await press('机械天灾')
      await find('天穹龙皇')
      await find('追踪这只巨兽')
      shot('112-next-giant')
      await press('传奇')
      await find('永动弹链', { together: ['使用中', '卸下组件'] })
      shot('112-first-drop')
      sh('am', 'force-stop', pkg)
      await start()
      await press('机械天灾')
      await press('传奇')
      await find('永动弹链')
      await find('使用中')
      await find('卸下组件')
      shot('113-first-equipped')
      await press('关闭')
      await find('出发 · ')
      notify('PASS five legs, bridge target, rematch, first drop and equipped relic after restart')
    }
    if (!process.env.RAIL_ARENA_TRIAL) process.exit(0)
  }
  if (process.env.RAIL_ARENA_TRIAL) {
    const press = async (label, opts = {}) => find(label, { tap: true, attempts: 12, ...opts })
    const side = async (landscape) => {
      sh('cmd', 'window', 'user-rotation', 'lock', landscape ? '1' : '0')
      await delay(2600)
    }
    const relaunch = async () => {
      sh('am', 'force-stop', pkg)
      await start()
      await find('出发 · ')
    }
    if (!previous) {
      await press('末日列车操作指南')
      await find('车站实操引导')
      await find('返回车站')
      shot('79-guide')
      await press('返回车站')
      await find('出发 · ')
      await press('末日列车操作指南')
      await press('车站实操引导')
      await press('编组与升级')
      await find('机车升级')
      shot('80-formation')
      await press('机车升级')
      await find('Lv.2')
      await press('车头库')
      await find('磐石号')
      shot('81-garage')
      await press('完成')
      await press('出发 · ')
      await find('机车 Lv.2', { cockpit: true, attempts: 14 })
      shot('82-depart')
      await press('返回车站', { cockpit: true })
      await find('出发 · ')
      notify('PASS station workbench, engine upgrade, hangar and departure on Android')
    }
    const ring = process.env.RAIL_ARENA_TRIAL === 'boss'
    const door = ring ? '世界 BOSS' : '竞技场'
    await press(door)
    await find(ring ? '世界 BOSS' : '并轨排位')
    shot('83-match')
    await press(ring ? '挑战巨像' : '匹配 AI')
    await find(ring ? '驶入环轨' : '开始交锋')
    shot('84-brief')
    await press(ring ? '驶入环轨' : '开始交锋')
    await delay(7100)
    shot('85-track')
    sh('input', 'keyevent', 'KEYCODE_BACK')
    await find('保存离开')
    await side(true)
    await find('保存离开')
    shot('86-paused', true)
    await press('保存离开')
    await find('出发 · ')
    await side(false)
    await relaunch()
    await press(door)
    await press('继续对局')
    await find('继续战斗')
    shot('87-resume')
    notify('PASS rotation, manual suspension, new process and same match on Android')
    await press('继续战斗')
    await delay(7000)
    shot('88-running')
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1550)
    await start()
    await find('保存离开')
    shot('89-return')
    await press('继续')
    if (ring) {
      sh('input', 'keyevent', 'KEYCODE_F')
      await delay(3500)
      shot('90-boost')
    }
    await find('火力贡献', { attempts: 95 })
    shot('91-result')
    await press('去抽取')
    await find('免费抽取')
    shot('92-ticket')
    await press('免费抽取')
    await find('免费抽取 · 0')
    shot('93-cab')
    notify(
      'PASS Android offline ' +
        (ring ? 'timed ring challenge' : 'local AI ranked duel') +
        ', foreground recovery, settlement and single permit',
    )
    process.exit(0)
  }
  // In a moving scene an accessibility dump can wait indefinitely for
  // idle on older WebViews. Check the real map between stretches of play.
  const atStation = async (name, firstWait = 25500) => {
    for (let i = 0; i < 10; i++) {
      await delay(i ? 12000 : firstWait)
      sh('input', 'keyevent', 'KEYCODE_N')
      await find('手记', { attempts: 6 })
      if (observed.includes('自选经停') || observed.includes(name + '，当前车站')) {
        await find(name + '，当前车站')
        return
      }
      sh('input', 'keyevent', 'KEYCODE_BACK')
      await delay(700)
    }
    assert.fail('did not reach ' + name + ' • ' + observed)
  }
  if (process.env.RAIL_HOME_TRIAL) {
    // All actions below go through the public WebView controls. Even after
    // process death the game must load the same reply, support and furniture.
    const trial = process.env.RAIL_HOME_TRIAL
    const exerciseSupport = trial === 'manual' || trial === 'auto'
    const book = trial === 'journal' || exerciseSupport
    assert(book || trial === 'dorm')
    if (exerciseSupport) assert(!previous && !preview)
    const press = async (label) => find(label, { tap: true })
    const rotate = async (wide) => {
      sh('cmd', 'window', 'user-rotation', 'lock', wide ? '1' : '0')
      await delay(2400)
    }
    const reopen = async () => {
      sh('input', 'keyevent', 'KEYCODE_HOME')
      await delay(2300)
      sh('am', 'force-stop', pkg)
      await start()
      await press('车厢生活')
      await find('同乘手记')
    }
    await press('车厢生活')
    await find('同乘手记')
    shot('50-diner')
    if (book) {
      await press('同乘手记')
      await find('失物箱里的太阳')
      shot('51-book')
      await press('向乔禾打招呼')
      await press('立绘')
      await find('动态')
      shot('52-original')
      await press('动态')
      await press('免费送出')
      await find('好感 8')
      await press('赴约')
      await find('在车尾挂失物牌')
      shot('53-choices')
      await press('让小蜂沿旧路去找')
      await find('一节电池')
      await rotate(true)
      await find('失物箱里的太阳')
      shot('54-answer', true)
      await rotate(false)
      await press('查看支援')
      await find('萤石小扳手')
      if (exerciseSupport) {
        // Start on a fresh install and use the same public journal buttons as
        // players. A cold launch must remember both the lead and the mode.
        const manual = trial === 'manual'
        await press('任命为支援')
        await find('撤下支援')
        if (manual) await press('自动释放')
        await find(manual ? '手动 · G' : '自动释放')
        shot('70-mode')
        sh('input', 'keyevent', 'KEYCODE_HOME')
        await delay(1900)
        sh('am', 'force-stop', pkg)
        await start()
        await press('出发 · ')
        // UI Automator can outwait a live wave on an emulator. Observe the
        // clock while paused and advance using the player's actual shortcut.
        const pause = async () => {
          sh('input', 'keyevent', 'KEYCODE_P')
          await find('继续战斗')
          return find('小蜂，归队！ · ' + (manual ? '手动' : '自动'))
        }
        await delay(4800)
        let button = await pause()
        shot('71-patrol')
        for (let i = 0; i < 10; i++) {
          const label = button.text + ' ' + button['content-desc']
          if (manual) assert(!label.includes('已援'), 'the game used a manual support automatically')
          if (label.includes(manual ? '手动 · 支援' : '自动 · 已援')) break
          const remaining = label.match(/(\d+)s/)
          await press('继续战斗')
          await delay(remaining ? 1000 * Number(remaining[1]) + 450 : 1200)
          button = await pause()
        }
        if (manual) {
          assert.match(button.text + ' ' + button['content-desc'], /手动 · 支援/)
          shot('72-ready')
          await press('继续战斗')
          await delay(370)
          tap(button)
          await delay(300)
          shot('73-call')
          button = await pause()
        }
        assert.match(button.text + ' ' + button['content-desc'], manual ? /手动 · 已援/ : /自动 · 已援/)
        shot('74-used')
        notify(
          'PASS ' +
            trial +
            ' support from a fresh gift and story choice through process death to a confirmed cast',
        )
        process.exit(0)
      }
      await press('卸下')
      await find('已卸下')
      await press('任命为支援')
      await find('撤下支援')
      shot('55-support')
      await press('培养')
      await find('因材施用')
      shot('56-growth')
      await reopen()
      await press('同乘手记')
      await press('重温')
      await find('当时的回答')
      await find('让小蜂沿旧路去找')
      shot('57-still-chosen')
      await press('回到手记')
      sh('input', 'keyevent', 'KEYCODE_3')
      await find('撤下支援')
      await find('已卸下')
      shot('58-still-on-duty')
      notify('PASS gift, remembered personal choice, gear, support and rotation through process death')
    } else {
      await press('去端菜')
      await find('去吃饭')
      shot('60-tray')
      await press('布置宿舍')
      await find('宿舍布置')
      await press('松林晨雾')
      await press('窗台 1 · 空位')
      await find('窗台 1 · 窗台月季')
      shot('61-layout')
      await press('撤销')
      await find('窗台 1 · 空位')
      await press('重做')
      await find('窗台 1 · 窗台月季')
      await rotate(true)
      await find('窗台 1 · 窗台月季')
      await press('显示乘客')
      await find('隐藏乘客')
      shot('62-wide', true)
      await rotate(false)
      await press('保存')
      await find('星河卧铺')
      shot('63-room')
      await reopen()
      await find('去吃饭')
      await press('布置宿舍')
      await find('窗台 1 · 窗台月季')
      await find('松林晨雾')
      shot('64-reloaded')
      await press('恢复默认')
      await find('窗台 1 · 空位')
      await press('取消')
      await press('布置宿舍')
      await find('窗台 1 · 窗台月季')
      notify('PASS change activity, decorate, undo and redo, rotate, save, reopen and discard edits')
    }
    process.exit(0)
  }
  if (process.env.RAIL_ENCOUNTER) {
    // All progress here starts with the shipped three-car train. No imported
    // save, clock manipulation or direct access to private WebView storage.
    assert(!previous && !preview && ['eclipse', 'intercept'].includes(process.env.RAIL_ENCOUNTER))
    const sun = process.env.RAIL_ENCOUNTER === 'eclipse'
    const city = sun ? '终焉之城' : '荒原要塞'
    const press = async (key) => {
      sh('input', 'keyevent', 'KEYCODE_' + key)
      await delay(1100)
    }
    const chooseStation = async (label, short) => {
      // Only tap after the modal has opened and the full map is visible.
      await find('自选经停')
      const pin = await find(label)
      notify('Choosing ' + label + ' at ' + pin.bounds)
      tap(pin)
      await delay(1150)
      shot(label === city ? '44-pin' : '40-pin')
      await find('1 · ' + short)
    }
    await find('荒原铁路', { tap: true })
    await chooseStation('火山隧道', '隧道')
    await find('在预报和行车设置间切换', { tap: true })
    await find('逐关前进', { tap: true })
    await find('留在第 1 关')
    shot('40-volcano')
    await find('发车 · 1 站', { tap: true })
    await find('接通地线', { attempts: 32 })
    shot('41-relay')
    await find('接通地线', { tap: true })
    await atStation('火山隧道')
    shot('42-junction')
    notify('PASS reached the volcano on the first wave after the storm relay')
    await press('BACK')
    await press('2')
    await delay(900)
    shot('43-garage')
    await find('升 1 级', { tap: true })
    await find('车头 Lv.2')
    shot('43-engine')
    await press('1')
    await press('A')
    await find('开启值守', { tap: true })
    await find('关闭值守')
    await press('BACK')
    await press('N')
    await chooseStation(city, sun ? '终焉' : '要塞')
    await find('高风险', { tap: true })
    await find('敌人耐久 +28%')
    shot('44-approach')
    await find('发车 · 1 站', { tap: true })
    const accept = sun ? '迎战日轮' : '并轨反击'
    await find(accept, { attempts: 32 })
    shot('45-offer')
    await find(accept, { tap: true })
    await delay(sun ? 2700 : 9000)
    shot('46-encounter')
    await delay(sun ? 5500 : 12000)
    shot('47-defense')
    if (!sun) {
      await find('追猎战报', { attempts: 72 })
      await find('追猎成功')
      await find('本段炮伤 +25%')
      shot('48-pursuit')
      await find('返回原线路', { tap: true })
      await delay(2200)
      shot('49-resumed')
    }
    await atStation(city, sun ? 20000 : 25500)
    shot('50-destination')
    await find('手记', { tap: true })
    await find('站台来信 · ' + city)
    shot('51-letter')
    sh('input', 'swipe', '335', '1110', '335', '395', '450')
    await find(sun ? '击落日轮 1' : '反击成功 1')
    shot('52-award')
    notify(
      'PASS starter train, level 2 engine, captain and first ' +
        process.env.RAIL_ENCOUNTER +
        ' logged at ' +
        city,
    )
    process.exit(0)
  }
  if (process.env.RAIL_NETWORK_TRIAL === '1') {
    // Use real accessibility nodes and the release clock throughout. Starting
    // a journey, force-stopping mid-call, then finishing the same section
    // covers both the new save fields and the older cruise on the device.
    assert(!preview)
    const restart = async () => {
      sh('input', 'keyevent', 'KEYCODE_HOME')
      await delay(1550)
      sh('am', 'force-stop', pkg)
      await start()
    }
    await find('荒原铁路', { tap: true })
    await find('自选经停')
    shot('30-chart')
    await find('幸存者都市')
    await find('发车 · 1 站')
    sh('cmd', 'window', 'user-rotation', 'lock', '1')
    await delay(1950)
    await find('手记')
    shot('31-chart', true)
    sh('cmd', 'window', 'user-rotation', 'lock', '0')
    await delay(1950)
    await find('发车 · 1 站', { tap: true })
    await find('牵引救援', { attempts: 32 })
    await find('战斗暂停')
    shot('32-radio')
    await restart()
    await find('出发 · ', { tap: true })
    await find('牵引救援', { attempts: 32, cockpit: true })
    shot('33-recovered')
    notify('PASS map rotation and unanswered survivor signal after process death')
    await find('牵引救援', { tap: true })
    await delay(8700)
    shot('34-escort')
    await atStation('幸存者都市')
    await find('手记', { tap: true })
    await find('站台来信 · 幸存者都市')
    shot('35-letter')
    sh('input', 'swipe', '335', '1110', '335', '395', '450')
    await find('牵引救援 1')
    shot('36-log')
    await restart()
    if (previous) await find('值守中')
    await find('幸存者都市')
    shot('37-home')
    notify('PASS station letter, one rescued coach and persistent city after restart')
    await find('出发 · ', { tap: true })
    await delay(4100)
    sh('input', 'keyevent', 'KEYCODE_P')
    await find('继续战斗', { cockpit: true })
    shot('38-paused')
    const keys = process.env.RAIL_NETWORK_KEYS === '1'
    if (keys) sh('input', 'keyevent', 'KEYCODE_H')
    else await find('自由视角', { tap: true })
    await delay(1350)
    shot(keys ? '38-head' : '38-free')
    // In a paused fight WebView 124 can keep the old accessibility tree
    // even after the buttons have visibly moved. Check the same camera
    // in both orientations, including a real input in landscape.
    sh('cmd', 'window', 'user-rotation', 'lock', '1')
    await delay(2100)
    shot('38-wide', true)
    await find('视角回正')
    if (keys) sh('input', 'keyevent', 'KEYCODE_X')
    else await find('切换镜头，当前侧追', { tap: true })
    await delay(1250)
    shot('38-wide-head', true)
    sh('cmd', 'window', 'user-rotation', 'lock', '0')
    await delay(2100)
    shot('38-orbit')
    await find('切换镜头，当前车头')
    await find('视角回正', { tap: true })
    await delay(1200)
    shot('38-centered')
    await find('自由视角', { tap: true })
    await delay(1400)
    shot('38-tools')
    notify('PASS ' + (keys ? 'H and X' : 'touch') + ' switch camera across rotation and recenter by touch')
    await find('荒原铁路', { tap: true })
    await find('追踪敌车', { tap: true })
    await find('开始追猎')
    shot('39-hunt')
    notify('PASS open pursuit by touch with free camera, lens switch and recenter all visible')
    process.exit(0)
  }
  if (process.env.RAIL_WORKSHOP_TRIAL === '1') {
    // Let the captain protect the crate. Use the Android controls to fit
    // the earned component and check its hardpoint again after process death.
    assert(!previous)
    await find('荒原铁路', { tap: true })
    await find('追踪敌车', { tap: true })
    await find('夺货', { tap: true })
    await find('开始追猎', { tap: true })
    await find('追猎战报', { attempts: 72 })
    await find('追猎成功')
    await find('扩容弹匣')
    shot('18-cargo')
    await find('进化改装', { tap: true })
    await find('武器进化与组件')
    await find('穿甲机炮', { tap: true })
    await find('恢复标准')
    await find('扩容弹匣', { tap: true })
    await find('拆下')
    shot('19-fit')
    notify('PASS captured the cargo, selected armour piercing and fitted the earned magazine')
    const back = async () => {
      sh('input', 'keyevent', 'KEYCODE_BACK')
      await delay(800)
    }
    await back()
    await find('编排车厢', { tap: true })
    await find('车厢编排')
    const arrow = async (label) => {
      const el = await find(label)
      const [x, y, x2, y2] = el.bounds.match(/\d+/g).map(Number)
      assert(x > 0 && x2 > x && x2 < 720 && y > 0 && y2 > y && y2 < 1440)
      return [Math.round((x + x2) / 2), Math.round((y + y2) / 2)]
    }
    const guard = '铁壁战车向后移动',
      cargo = '拾荒货仓向前移动'
    const [, front] = await arrow(guard)
    const [up, rear] = await arrow(cargo)
    assert(rear > front + 60)
    shot('20-original')
    const swipe = ['input', 'swipe', '90', String(front), '325', String(rear), '425']
    sh(...swipe)
    await delay(500)
    const moved = await arrow('铁壁战车向前移动')
    assert(Math.abs(moved[1] - rear) < 8)
    shot('21-dragged')
    sh('input', 'tap', String(up), String(rear))
    assert(Math.abs((await arrow(guard))[1] - front) < 8)
    shot('22-restored')
    sh(...swipe)
    sh('input', 'tap', String(up), String(rear))
    assert(Math.abs((await arrow(guard))[1] - front) < 8)
    await find(guard, { tap: true })
    assert(Math.abs((await arrow('拾荒货仓向后移动'))[1] - front) < 8)
    notify('PASS Android handle drag, arrow, quick drag then tap, final car order')
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1500)
    sh('am', 'force-stop', pkg)
    await start()
    await find('1 / 6')
    await find('出发 · ', { tap: true })
    await delay(3000)
    await pauseForTree()
    await find('车库', { tap: true, cockpit: true })
    await find('编排车厢', { tap: true })
    assert(Math.abs((await arrow('铁壁战车向前移动'))[1] - rear) < 8)
    shot('23-restart')
    await back()
    await find('武器进化', { tap: true })
    await find('武器进化与组件')
    await find('恢复标准')
    await find('拆下')
    shot('24-persistent')
    await find('扩容弹匣', { tap: true })
    await find('安装')
    await find('恢复标准', { tap: true })
    await find('标准弹道')
    shot('25-detached')
    notify(
      'PASS retained car order, evolution and module, then detached the module and restored the standard weapon',
    )
    process.exit(0)
  }
  await find('检查更新', { tap: true })
  await find('本机 v')
  await delay(3500)
  await find('本机 v')
  notify('Update sheet • ' + observed)
  shot('01-update')
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await find('出发 · ', { tap: true })
  await delay(4500)
  await pauseForTree()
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
  sh('input', 'keyevent', 'KEYCODE_I')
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
  if (process.env.RAIL_LOADOUT_TRIAL === '1') {
    await find('编组与升级', { tap: true })
    await find('一键最佳配装')
    await find('管理炮位和乘客')
    shot('06-formation')
    if (process.env.RAIL_ROUNDHOUSE_TRIAL === '1') {
      // Use the regular signed WebView. The preview must be dismissible
      // without submitting a purchase or changing the upgraded save.
      await find('一键升级', { tap: true })
      await find('本次预留')
      shot('06a-forecast')
      sh('input', 'keyevent', 'KEYCODE_BACK')
      await find('管理炮位和乘客', { tap: true })
      await find('预览形态', { together: ['一键最佳配装', '试射场'] })
      shot('06b-roundhouse')
      await find('预览形态', { tap: true })
      await find('查看当前')
      shot('06c-preview')
      await find('车辆一览', { tap: true })
      await find('已收集')
      shot('06d-catalogue')
      sh('input', 'keyevent', 'KEYCODE_BACK')
      await find('回车站', { tap: true })
      // Returning from this entrance restores the formation drawer.
      await find('列车编组', { together: ['管理炮位和乘客', '1,650'] })
      notify('PASS illustrated forecast, shape preview, index and unchanged station budget offline')
    }
    await find('完成', { tap: true })
    await find('补给商城', { tap: true })
    await find('整备补给站')
    await find('装备补给券')
    shot('07-market')
    notify('PASS station fit controls and illustrated supply station after restart')
    process.exit(0)
  }

  if (process.env.RAIL_HUNT_TRIAL === '1') {
    // This path runs on the stock signed release with system UI and input.
    // The starter formation wins without clock manipulation or extra items.
    await find('荒原铁路', { tap: true })
    await find('追踪敌车', { tap: true })
    await find('开始追猎')
    await find('夺货', { tap: true })
    shot('12-contract')
    await find('开始追猎', { tap: true })
    // A live combat HUD emits accessibility events continuously. A UI
    // Automator idle wait can outlast the first target. Use the fixed
    // emulator viewport here and inspect the resulting lock and lens
    // screenshots. Resume tree assertions on the paused screen.
    await delay(4900)
    shot('12-combat')
    sh('input', 'tap', '186', '1254') // Priority fire on the command car
    await delay(900)
    shot('13-lock')
    sh('input', 'keyevent', 'KEYCODE_C')
    await delay(950)
    sh('cmd', 'window', 'user-rotation', 'lock', '1')
    await delay(2700)
    shot('14-head', true)
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1900)
    await start()
    await find('作战暂停')
    await find('继续战斗')
    shot('15-resumed', true)
    await find('继续战斗', { tap: true })
    await delay(1250)
    sh('input', 'tap', '1299', '47') // 2× at 1440 × 720, 300 dpi
    await delay(950)
    shot('15-speed', true)
    await find('追猎战报', { attempts: 72 })
    await find('追猎成功')
    shot('16-win', true)
    notify(
      'PASS rotation, suspended battle and first contract victory. Review targeting, speed and lens images.',
    )
    sh('cmd', 'window', 'user-rotation', 'lock', '0')
    await delay(1700)
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1400)
    sh('am', 'force-stop', pkg)
    await start()
    await find('1 / 6')
    await find('存档', { tap: true })
    await find('完整备份', { tap: true })
    await find('Save', { documents: true, tap: true })
    await find('导入存档', { tap: true })
    await find('Goyyui-rail.backup-', { documents: true, tap: true, file: true })
    await find('恢复完整备份', { afterPick: true })
    await find('确认恢复')
    shot('17-backup')
    await find('确认恢复', { tap: true })
    await find('存档已导入')
    sh('input', 'keyevent', 'KEYCODE_BACK')
    await find('1 / 6')
    await find('值守中')
    notify(
      'PASS restart, retained contract and watch settings, Android document picker combined save round trip',
    )
    process.exit(0)
  }

  // Use only the file just created on this otherwise empty test device.
  await find('出发 · ', { tap: true })
  await delay(3000)
  await pauseForTree()
  await find('设置与存档', { tap: true, cockpit: true })
  await find('导出远征', { tap: true })
  await find('Save', { documents: true, tap: true })
  await find('导入远征', { tap: true })
  await find('Goyyui-rail.fleet-', { documents: true, tap: true, file: true })
  await find('导入远征存档', { afterPick: true })
  shot('06-confirm')
  await find('确认导入', { tap: true })
  await pauseForTree()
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
  await find('返回车站', { tap: true, cockpit: true })
  await find('末日列车存档', { tap: true })
  await find('旧线回忆', { tap: true })
  await delay(2400)
  shot('09-entering')
  // WebView 113 can keep Android 14's UI Automator waiting for an
  // accessibility-idle window throughout a moving 3D scene. The fixed
  // emulator also exposes its real framebuffer. Verify controls there
  // before tapping with adb, then check the next frame and save the PNG.
  if (sdk === '34') {
    const mint = [154, 244, 214],
      gold = [255, 180, 84]
    const frame = async (label, check) => {
      let sample
      for (let attempt = 0; attempt < 12; attempt++) {
        await delay(550)
        const data = run('exec-out', 'screencap')
        assert.equal(data.readUInt32LE(0), 720)
        assert.equal(data.readUInt32LE(4), 1440)
        assert([1, 2].includes(data.readUInt32LE(8))) // RGBA or RGBX
        const base = data.length - 720 * 1440 * 4
        assert([12, 16].includes(base))
        const at = (x, y) => Array.from(data.subarray(base + (720 * y + x) * 4, base + (720 * y + x) * 4 + 3))
        const close = (rgb, expected) => rgb.every((v, i) => Math.abs(v - expected[i]) < 12)
        const dark = ([r, g, b]) => r < 68 && g < 80 && b < 96 && r < b
        const [dock, fire, cam, reset] = [at(490, 1207), at(600, 1320), at(677, 365), at(528, 340)]
        sample = { dock, fire, cam, reset }
        if (
          check({
            gather: close(dock, mint),
            ready: dark(dock),
            depart: close(fire, gold),
            auto: close(fire, mint),
            rotate: close(cam, [28, 72, 56]),
            reset: dark(reset),
          })
        ) {
          shot(label)
          return
        }
      }
      throw Error('Android 14 story controls missing at ' + label + ' ' + JSON.stringify(sample))
    }
    await frame('09-station', (s) => s.gather && s.depart && !s.rotate)
    sh('input', 'tap', '659', '365')
    await frame('09-camera', (s) => s.rotate && s.reset)
    sh('input', 'swipe', '430', '620', '196', '806', '365')
    await frame('10-orbit', (s) => s.gather && s.rotate && s.reset)
    sh('input', 'tap', '558', '365')
    await frame('10-center', (s) => s.gather && !s.rotate && !s.reset)
    sh('input', 'tap', '580', '1230')
    await frame('10-collected', (s) => s.ready && s.depart)
    sh('input', 'tap', '640', '1344')
    await frame('11-battle', (s) => s.auto && !s.gather)
    notify('PASS Android 14 range, garage, shared train, camera, collection and departure on screen')
    process.exit(0)
  }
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
  if (releaseTrial) {
    // Network failures can contain signed download URLs. Never print raw errors,
    // WebView text, logcat or an unverified foreground screenshot in this mode.
    console.error('::error::Release upgrade failed • ' + (release?.diagnostic(e, observed) || 'test setup'))
    process.exit(1)
  }
  try {
    shot('failure')
    const foreground = sh('dumpsys', 'window', 'windows')
      .split('\n')
      .find((l) => l.includes('mCurrentFocus'))
    if (foreground) notify('Android focus after failure • ' + foreground.trim().slice(0, 160))
    if (observed.includes("isn't responding")) {
      const anr = sh('dumpsys', 'activity', 'lastanr')
        .split('\n')
        .filter((line) => /Reason:|ANR in|load:|Input dispatching|lasttrain/i.test(line))
        .slice(0, 6)
        .join(' ')
      notify('App not responding • ' + anr.slice(0, 720))
      const app = sh('dumpsys', 'activity', 'lastanr-traces').split('Cmd line: ' + pkg)[1]
      const main = app?.split('"main"')[1]?.split('\n\n')[0]
      if (main) {
        const frames = main.split('\n').filter((s) => /^\s+at [^ ]+\(/.test(s))
        notify('Main thread • ' + frames.slice(0, 16).join(' ').slice(0, 1320))
      }
    }
    // Keep only system reason codes and graphics failures from this empty
    // test emulator. Filter out network details and UI Automator launches.
    try {
      const reasons = sh('dumpsys', 'activity', 'exit-info', pkg)
        .split('\n')
        .filter((line) => /reason=\d+/.test(line))
        .slice(0, 4)
        .map(
          (line) =>
            line.match(
              /reason=\d+\s*(?:\([^)]+\))?(?:\s+subreason=\d+\s*(?:\([^)]+\))?)?(?:\s+status=\d+)?/,
            )?.[0],
        )
        .filter(Boolean)
      if (reasons.length) notify('Process exit reasons • ' + reasons.join(' / '))
      const lifecycle = sh(
        'logcat',
        '-b',
        'events',
        '-d',
        '-v',
        'brief',
        'am_kill:I',
        'am_proc_died:I',
        'am_crash:I',
        'am_anr:I',
        '*:S',
      )
        .split('\n')
        .filter(
          (line) =>
            (line.includes(pkg) || line.includes('com.google.android.webview')) &&
            !/https?:|Authorization|Bearer |token=|password/i.test(line),
        )
        .slice(-8)
        .map((line) => line.slice(0, 155))
      if (lifecycle.length) notify('Android process events • ' + lifecycle.join(' / '))
      const provider = sh('dumpsys', 'webviewupdate')
        .split('\n')
        .find((line) => line.includes('Current WebView package'))
      if (provider) notify('WebView after failure • ' + provider.trim().slice(0, 150))
    } catch {
      /* Older Android images may lack exit-info. */
    }
    const errors = sh('logcat', '-t', '3200', '-d', '-v', 'brief')
      .split('\n')
      .filter(
        (s) =>
          /chromium|WebViewFactory|FATAL EXCEPTION|E\/AndroidRuntime|Renderer process|CONSOLE|Fatal signal|ANR in io.github.honmameike|Killing .*lasttrain|lowmemorykiller|has died: .*lasttrain/.test(
            s,
          ) && !/https?:|Authorization|Bearer |token=|password|InitDefaultPublicLibraries/i.test(s),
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
