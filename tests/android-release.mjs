// Public production APKs only. Run via scripts/test-android.sh on a new
// GitHub-hosted RailSmoke AVD, once per RAIL_RELEASE_TRIAL=offline|online.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const mode = process.env.RAIL_RELEASE_TRIAL
const previous = process.env.RAIL_RELEASE_PREVIOUS
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const oldHash = '1d9c5a1fcb2d2637077ae806687794e92bb3021db2b81b5472a4954dba831a98'
let step = 'runner and mode checks'
let newHash
let diagnoseWindow
const milestones = []
const statuses = [
  '正在连接 GitHub',
  '无法连接 GitHub',
  '暂时限制了请求次数',
  '未能确认正式版本',
  '已是最新版本',
  '新版附件尚未就绪',
  '发现新版本',
  '正式版 v2.0.0',
  '正在下载更新',
  '正在校验安装包',
  '已丢弃安装包',
  '安装包已校验',
  '存储空间不足',
  '未能打开系统安装界面',
  '允许此来源安装',
  '安装更新',
  '跳过引导',
  '第 1 关',
  '第 2 关',
  '自动推关',
  '末日列车整备站',
  '出发 · ',
  '可领取的巡航收益',
  '关闭',
  '存档',
  '继续游戏',
  '第 2 关 · 最高通关 0',
  '正在加载',
  'App installed',
  'Google Play Protect',
  'keeps stopping',
  'has stopped',
  '末日狂潮',
  "isn't responding",
  '万怪无尽',
  '重新上车',
  '无法打开离线游戏',
  '更新 Android 系统 WebView',
  '进入无尽挑战',
  '继续第 1 波',
  '继续战斗',
  '保存回站',
  '选择战术',
]
export function diagnostic(error, observed) {
  const detail = statuses.filter((s) => observed.includes(s))
  const code = String(error?.stderr || error?.message).match(/\bINSTALL_FAILED_[A-Z_]+\b/)?.[0]
  const failure = String(error?.message).startsWith('Missing ') ? 'control' :
    error?.code === 'ETIMEDOUT' ? 'timeout' : error?.name === 'AssertionError' ? 'assertion' : 'command'
  return [step, failure, code, ...detail, diagnoseWindow?.(), ...milestones].filter(Boolean).join(' • ')
}

// Only return fixed labels. An installer intent or an accessibility dump
// may contain signed download URLs. No unfiltered Android text is logged.
function screenStatus(sh, base) {
  try {
    const focus = sh('dumpsys', 'window').split('\n').find(l => l.includes('mCurrentFocus')) || ''
    const states = [
      [base, 'game'],
      ['packageinstaller', 'installer'],
      ['permissioncontroller', 'permissions'],
      ['com.android.settings', 'settings'],
      ['launcher', 'launcher'],
      ['SystemUI', 'system'],
      ['com.android.systemui', 'system'],
    ]
    const window = states.find(([id]) => focus.includes(id))?.[1] ?? 'other'
    const out = ['focus ' + window]
    const top = sh('dumpsys', 'activity', 'activities').split('\n').find(l => l.includes('ResumedActivity')) || ''
    const foreground = top.match(/ u0 (com\.(?:android|google)\.[a-z0-9._]+)\//)?.[1]
    if (foreground) out.push('activity ' + foreground)
    if (top.includes(base)) out.push('activity game')
    if (sh('ps', '-A', '-o', 'NAME').split('\n').includes(base)) out.push('game process')
    const record = sh('dumpsys', 'activity', 'exit-info', base)
    const cause = record.match(/reason=\d+ \(([A-Z_ ]+)\)/)?.[1]
    if (cause) out.push('last exit ' + cause)
    const pkg = sh('dumpsys', 'package', base)
    if (/\bstopped=true\b/.test(pkg)) out.push('package stopped')
    const xml = sh('cat', '/data/local/tmp/rail-ui.xml')
    const layer = xml.match(/package="(com\.(?:google|android)\.[a-z0-9._]+)"/)?.[1]
    if (layer) out.push('UI ' + layer)
    const labels = statuses.filter(s => xml.includes(s))
    if (xml.includes('class="android.webkit.WebView"')) out.push('WebView')
    if (xml.includes('package="' + base + '"')) out.push('game window')
    if (xml.includes('package="android"')) out.push('system dialog')
    return [...out, ...labels].join(' • ')
  } catch {
    return 'no UI dump'
  }
}

export function preflight({ serial, apk, base, run, sh }) {
  assert(['offline', 'online'].includes(mode))
  assert.equal(process.platform, 'linux')
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
  assert.equal(serial, 'emulator-5554')
  assert.equal(base, 'io.github.honmameike.lasttrain')
  assert(
    !Object.keys(process.env).some(
      (k) =>
        k.startsWith('RAIL_') &&
        !['RAIL_RELEASE_TRIAL', 'RAIL_RELEASE_PREVIOUS', 'RAIL_RENDERER'].includes(k),
    ),
  )
  step = 'fresh RailSmoke API 35/36 emulator'
  assert.equal(sh('getprop', 'ro.kernel.qemu'), '1')
  assert(['35', '36'].includes(sh('getprop', 'ro.build.version.sdk')))
  assert.match(run('emu', 'avd', 'name').toString().trim(), /^RailSmoke(?:\s+OK)?$/)
  assert.equal(sh('am', 'get-current-user'), '0')
  assert.equal(run('reverse', '--list').toString().trim(), '')
  step = 'blank Android package inventory including retained data'
  const packages = sh('pm', 'list', 'packages', '-u')
  assert(/^package:android$/m.test(packages) && !packages.includes(base))
  assert.equal(sh('pm', 'list', 'packages', '-3', '-u'), '')

  step = 'public 1.9.0 APK checksum'
  assert.equal(digest(previous), oldHash)
  const sdk = (name, ...args) =>
    execFileSync(join(process.env.ANDROID_HOME, 'build-tools/36.0.0', name), args, {
      timeout: 45000,
      stdio: 'pipe',
      encoding: 'utf8',
    })
  const pinned = readFileSync('android/signer.sha256', 'utf8').trim()
  assert.match(pinned, /^[0-9a-f]{64}$/)
  for (const [file, version, code] of [
    [previous, '1.9.0', 10900],
    [apk, '2.0.0', 20000],
  ]) {
    step = 'production package and certificate ' + version
    assert.equal(basename(file), 'Last-Train-' + version + '-Android.apk')
    assert(
      sdk('aapt', 'dump', 'badging', file).startsWith(
        "package: name='" + base + "' versionCode='" + code + "' versionName='" + version + "'",
      ),
    )
    const signers = [
      ...sdk('apksigner', 'verify', '--print-certs', file).matchAll(
        /^Signer #\d+ certificate SHA-256 digest: ([a-f0-9]+)$/gim,
      ),
    ]
    assert.deepEqual(
      signers.map((m) => m[1].toLowerCase()),
      [pinned],
    )
  }
  newHash = digest(apk)
  step = mode + ' emulator preparation'
}

export async function upgrade({ apk, base, run, sh, start, find, shot, notify: report, tap, legacy }) {
  assert(newHash)
  // A hosted Actions step retains only the first few notices. Group the
  // verified milestones so the cold-start and combat checks stay visible.
  const notify = (value) => milestones.push(value)
  diagnoseWindow = () => screenStatus(sh, base)
  assert.equal(sh('pm', 'list', 'packages', '-u', base), '')
  const capture = (name) => shot('release-' + mode + '-' + name)
  const press = (label, opts) => find(label, { attempts: 14, tap: true, ...opts })
  const first = '自由选关 · 第 1 关'
  const second = '自由选关 · 第 2 关 · 最高通关 0 · 自动推关'
  const home = () => find(second, { absent: '跳过引导', together: ['出发 · ', '末日狂潮'], attempts: 16 })
  const stop = async () => {
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(2000)
    sh('am', 'force-stop', base)
  }
  const version = () => sh('dumpsys', 'package', base).match(/versionName=(\S+)/)?.[1]
  const check = (expected, hash) => {
    assert.equal(version(), expected)
    const path = sh('pm', 'path', base).match(/^package:(\/data\/app\/[\w./=+~-]+\/base\.apk)$/)?.[1]
    assert(path)
    assert.equal(sh('sha256sum', path).split(/\s+/)[0], hash)
    notify('PASS installed production ' + expected + ' SHA-256 ' + hash)
  }
  step = 'install public 1.9.0'
  assert.match(run('install', '--no-streaming', previous).toString(), /Success/)
  check('1.9.0', oldHash)
  legacy(true)
  step = '1.9.0 skip guide'
  await start()
  await press('跳过引导', { together: [first] })
  step = '1.9.0 select stage 2'
  await press(first, { absent: '跳过引导' })
  await press('输入挑战关卡', { routeField: true })
  await delay(650)
  sh('input', 'keyevent', 'KEYCODE_MOVE_END', 'KEYCODE_DEL', 'KEYCODE_2', 'KEYCODE_ENTER')
  await find('挑战第 2 关')
  sh('input', 'swipe', '330', '1100', '330', '420', '450')
  await press('逐步增难', { exact: true, together: ['固定难度'] })
  await home()
  step = '1.9.0 cold start and progress'
  await stop()
  await start()
  await home()
  capture('01-before')
  notify('PASS 1.9.0 stage 2 automatic progression persisted after cold start')

  const openTide = async () => {
    await press('末日狂潮', { together: [second] })
    // The station pin also mentions the challenge. Match its actual tab in
    // the dispatch menu, not the subtitle on the station screen.
    return find('万怪无尽', { exact: true, together: ['怪物图鉴', '巨神攻略'], attempts: 14 })
  }
  const launch = async (button, label, name) => {
    tap(button)
    await find('最高波次', { together: ['最高连击'] })
    // Bring the launch button into view on short portrait WebViews.
    sh('input', 'swipe', '330', '1080', '330', '460', '450')
    const go = await find(label, { attempts: 12 })
    assert.equal(go.enabled, 'true')
    capture(name)
    tap(go)
  }
  const saveAndReturn = async (name) => {
    const back = await find('保存回站', { together: ['继续战斗'], attempts: 14 })
    capture(name)
    tap(back)
    await home()
  }
  // Leave an actual v18 wave in the production WebView before replacing
  // the package. A new run would also pass a stage-only migration check.
  step = '1.9.0 save an active endless checkpoint'
  await launch(await openTide(), '进入无尽挑战', '01-legacy-dispatch')
  const before = await waveControls(sh, base)
  tap(before.pause)
  await saveAndReturn('01-legacy-save')
  notify('PASS 1.9.0 saved first wave through in-game pause')

  if (mode === 'offline') {
    step = 'offline same-signature install -r'
    await stop()
    assert.equal(sh('settings', 'get', 'global', 'airplane_mode_on'), '1')
    assert.match(run('install', '--no-streaming', '-r', apk).toString(), /Success/)
  } else {
    step = '1.9.0 live GitHub check for 2.0.0'
    await press('检查更新')
    const versions = ['本机 v1.9.0', '正式版 v2.0.0']
    await press('下载更新 · ', { together: [...versions, '发现新版本'], attempts: 30 })
    notify('PASS 1.9.0 offered public 2.0.0 via GitHub')
    step = 'live download and in-game package verification'
    await find('安装包已校验', { together: [...versions, '允许此来源安装'], attempts: 60 })
    capture('02-verified')
    await confirmUpdate({ base, sh, find, press, capture, tap, version, notify })
  }

  legacy(false)
  step = mode + ' installed 2.0.0 byte comparison'
  check('2.0.0', newHash)
  if (mode === 'online') {
    step = 'Android installer handoff to 2.0.0'
    await openInstalled({ sh, start, base, tap, notify })
  } else {
    step = 'first 2.0.0 launch'
    await start()
  }
  step = 'first 2.0.0 station with stage 2'
  await home()
  capture('05-upgraded')
  notify('PASS 2.0.0 first launch retained stage 2 and automatic progression')
  if (mode === 'online') {
    step = 'resume upgraded game from installed icon'
    await openIcon({ sh, find })
    await home()
    notify('PASS upgraded game reopened from its Android icon')
  }
  step = 'stop upgraded game before cold restart'
  await stop()
  if (mode === 'online') {
    // An installer handoff can leave an empty task behind. A normal launcher
    // intent can report "task brought to the front" with the package still
    // force-stopped. Start a fresh task and require a real cold process.
    step = 'cold start 2.0.0 with a fresh task after installer handoff'
    assert.match(sh('dumpsys', 'package', base), /\bstopped=true\b/)
    const status = sh(
      'am', 'start', '-W',
      '-a', 'android.intent.action.MAIN',
      '-c', 'android.intent.category.LAUNCHER',
      '-f', '0x10008000', // FLAG_ACTIVITY_NEW_TASK | FLAG_ACTIVITY_CLEAR_TASK
      '-n', base + '/' + base + '.TrainActivity',
    )
    assert.match(status, /Status: ok/)
    assert.match(status, /LaunchState: COLD/)
    assert.match(sh('dumpsys', 'package', base), /\bstopped=false\b/)
    await delay(4500)
    notify('PASS Android confirmed a cold start in a new task')
  } else {
    step = 'start 2.0.0 again via launcher intent'
    await start()
  }
  step = '2.0.0 station after cold restart'
  await home()
  capture('06-restarted')
  notify('PASS ' + mode + ' 1.9.0 to 2.0.0 retained stage 2, auto progression and tide entry after restart')

  step = '2.0.0 endless tab in tide dispatch'
  const tab = await openTide()
  assert.equal(tab.enabled, 'true')
  capture('07-tide')
  notify('PASS 2.0.0 endless challenge tab in tide dispatch')

  step = 'resume migrated 1.9.0 endless run in 2.0.0'
  await launch(tab, '继续第 1 波', '08-endless')
  step = 'wave 1 live controls'
  // Take both button bounds from the same live snapshot. A second UI
  // Automator idle wait while the swarm is moving can outlast wave one.
  const hud = await waveControls(sh, base)
  step = 'wave 1 horn and pause'
  tap(hud.horn)
  await delay(900)
  capture('09-horn')
  tap(hud.pause)
  await saveAndReturn('10-paused')
  step = 'cold restart with saved wave 1 and stage 2'
  await stop()
  if (mode === 'online') await openIcon({ sh, find })
  else await start()
  await home()
  await launch(await openTide(), '继续第 1 波', '11-continue')
  step = 'resume saved first wave'
  const resumed = await waveControls(sh, base)
  tap(resumed.pause)
  await saveAndReturn('12-resumed')
  capture('13-returned')
  notify(
    'PASS ' + mode + ' endless wave 1 horn, pause, saved restart and playable resume without changing stage 2',
  )
  // Drive the real WebView through two offers and the first route signal.
  // Leave the controls at 1x so slower emulators get a full targeting window.
  step = 'new encounter and tactical fusion'
  await launch(await openTide(), '继续第 1 波', '14-enter')
  const choose = async (text, together) => {
    const card = await find(text, { together, attempts: 52 })
    assert.equal(card.enabled, 'true')
    tap(card)
  }
  // The legacy save predates wave 1. A player who started with no battles
  // completed must still get a guaranteed partner on the second offer.
  await choose('天火坠击', ['选择战术'])
  const offered = await find('熔核点火', { together: ['选择战术', '灭世陨星'], attempts: 52 })
  capture('15-fusion')
  tap(offered)
  step = 'fork and return to a saved signal'
  const both = ['极寒冻土', '熔岩工业区']
  await find('命运岔道', { together: both, attempts: 52 })
  capture('16-points')
  await press('保存回站', { together: both })
  await home()
  await stop()
  await start()
  await home()
  await launch(await openTide(), '继续选择路线', '17-fork-resume')
  await press('极寒冻土', { together: ['熔岩工业区'] })
  await find('选择战术', { together: ['极寒冻土'], attempts: 18 })
  capture('18-ice')
  step = 'route report, fusion manual, bank a single reward'
  await press('战报')
  await find('战斗报告', { together: ['车厢', '乘客', '炮塔'] })
  capture('19-log')
  await press('战术', { exact: true })
  await find('灭世陨星', { together: ['极寒雷狱'] })
  capture('20-bonds')
  await press('返回', { together: ['战斗报告'] })
  await press('撤离结算', { together: ['选择战术'] })
  await find('再战一局', { together: ['返回车站'], attempts: 16 })
  capture('21-result')
  await press('返回车站')
  await home()
  notify('PASS v18 save, real wave 3 fusion, cold restart at fork, ice choice, report, payout and stage 2')

  const { inspectBell } = await import('./android-bell.mjs')
  await inspectBell({ sh, find, capture, home, full: true, stage: (name) => { step = '2.0.0 ' + name } })
  notify('PASS five-leg harbor rescue on an upgraded save, paused handbook, ledger and logbook')
  const { inspectFigures } = await import('./android-figures.mjs')
  await inspectFigures({
    run,
    sh,
    find,
    capture,
    home,
    stage: (name) => {
      step = '2.0.0 ' + name
    },
  })
  notify('PASS retail WebView, saved WebP and transparent PNG, portrait camera, four graphics choices, journal turntable, art comparison, zoom, passenger switch and back')
  report(milestones.join(' • '))
}

async function openIcon({ sh, find }) {
  sh('input', 'keyevent', 'KEYCODE_HOME')
  await delay(3000)
  sh('input', 'swipe', '350', '1240', '350', '250', '365')
  await delay(1800)
  await find('末日列车', { launcher: true, tap: true, attempts: 12 })
  await delay(4800)
}

function waveControls(sh, base) {
  return readWindow(sh, (nodes) => {
    const game = nodes.filter((e) => e.package === base)
    const matches = (e, label) => [e.text, e['content-desc']].some((s) => s?.includes(label))
    if (!['觉醒', '抢修', '主炮'].every((label) => game.some((e) => matches(e, label)))) return
    const action = (label) =>
      game.find((e) => e.enabled === 'true' && e.clickable === 'true' && matches(e, label))
    const horn = action('鸣笛')
    const pause = action('暂停')
    if (horn && pause && horn.bounds !== pause.bounds) return { horn, pause }
  })
}

async function readWindow(sh, choose) {
  const path = '/data/local/tmp/rail-system.xml'
  for (let attempt = 0; attempt < 15; attempt++) {
    await delay(700)
    let xml
    try {
      sh('rm', '-f', path)
      sh('uiautomator', 'dump', path)
      xml = sh('cat', path)
    } catch {
      continue
    }
    const nodes = [...xml.matchAll(/<node\b[^>]*>/g)].map(([tag]) =>
      Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, key, value]) => [key, value])),
    )
    if (!nodes.length) continue
    const result = choose(nodes)
    if (result) return result
  }
  throw Error('Missing Android control')
}

const installer = /^com\.(?:google\.)?android\.(?:packageinstaller|permissioncontroller)$/
async function openInstalled({ sh, start, base, tap, notify }) {
  // The package version changes before Android finishes its installer UI.
  // Follow its actual Open button instead of launching a second activity
  // behind the completion dialog. Never tap a similarly named app control.
  const target = await readWindow(sh, (nodes) => {
    const foreground = nodes[0].package
    if (installer.test(foreground)) {
      const open = nodes.find(
        (e) =>
          e.package === foreground &&
          e.enabled === 'true' &&
          /^(open|打开)$/i.test(e.text || e['content-desc']),
      )
      if (open) return { open }
    } else if (foreground === base) return { active: true }
    else if (/^(com\.android\.launcher3|com\.google\.android\.apps\.nexuslauncher)$/.test(foreground))
      return { launcher: true }
  })
  if (target.open) {
    tap(target.open)
    notify('Android installer Open tapped after verifying installed bytes')
  } else if (target.launcher) {
    notify('Android returned to launcher after upgrade')
    await start()
  } else notify('Android returned directly to the upgraded game')
}

async function confirmUpdate({ base, sh, find, press, capture, tap, version, notify }) {
  const allowed = () =>
    /REQUEST_INSTALL_PACKAGES:\s*allow\b/i.test(sh('cmd', 'appops', 'get', base, 'REQUEST_INSTALL_PACKAGES'))
  const window = (belongs, choose) =>
    readWindow(sh, (nodes) => choose(nodes.filter((e) => belongs.test(e.package) && e.enabled === 'true')))
  step = 'per-source install permission'
  assert(!allowed())
  await press('允许此来源安装', { exact: true, together: ['安装包已校验'] })
  await delay(1400)
  const toggle = () =>
    window(/^com\.android\.settings$/, (nodes) => {
      const row = nodes.find((e) =>
        /Allow from this source|允许来自此来源|允许此来源/i.test(e.text || e['content-desc']),
      )
      if (!row) return
      const switches = nodes.filter((e) => e.checkable === 'true' || e.class.endsWith('Switch'))
      return switches.length === 1 ? switches[0] : row
    })
  const control = await toggle()
  capture('03-permission')
  await tap(control)
  await delay(1700)
  if (!allowed()) {
    const retry = await toggle()
    assert.equal(retry.checked, 'false')
    if (!allowed()) await tap(retry)
    await delay(1800)
  }
  assert(allowed())
  notify('PASS source install permission granted via Android Settings')
  // Depending on Android's Settings implementation, the source screen may
  // close itself. Avoid a stray Back that dismisses the game's update panel.
  const current = await window(
    /^(?:com\.android\.settings|io\.github\.honmameike\.lasttrain)$/,
    (nodes) => nodes[0],
  )
  if (current.package === 'com.android.settings') sh('input', 'keyevent', 'KEYCODE_BACK')
  await delay(1800)
  step = 'verified package after returning from Settings'
  assert.equal(version(), '1.9.0')
  await find('安装更新', { exact: true, together: ['安装包已校验'], attempts: 14 })
  await press('安装更新', { exact: true })
  step = 'Android installer Update prompt'
  const update = await window(
    installer,
    (nodes) => nodes.find((e) => /^(update|更新)$/i.test(e.text || e['content-desc'])),
  )
  capture('04-confirm')
  await tap(update)
  step = 'Android installer completion'
  for (let n = 0; n < 45 && version() !== '2.0.0'; n++) await delay(900)
  assert.equal(version(), '2.0.0')
  await delay(2400)
  notify('PASS Android system installer updated production app through game UI')
}
