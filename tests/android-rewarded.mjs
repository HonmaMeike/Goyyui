// Real official rewarded TEST unit on a disposable Android emulator only.
// No ad mocks, ad-content clicks, production requests or device selection.
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import { createHash } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const [serial, file] = process.argv.slice(2)
const base = 'io.github.honmameike.lasttrain'
let id = base
const previous = process.env.RAIL_PREVIOUS || '0.7.2'
assert(['0.7.2', '1.0.1'].includes(previous))
const scenario = process.env.RAIL_AD_CASE
const isolated = scenario === 'parallel'
if (isolated || scenario === 'stable') assert.equal(previous, '1.0.1')
const extra = Object.freeze({
  cabin: '车内福利',
  workshop: '工坊急件',
  offline: '巡航加餐',
  defeat: '战后补给',
})
assert(
  [
    'early',
    'reward',
    'recover',
    'load',
    'fresh',
    'restore',
    'turn',
    'parallel',
    'stable',
    ...Object.keys(extra),
  ].includes(scenario),
)
const call = promisify(execFile)
const run = async (exe, args) =>
  (await call(exe, args, { timeout: 60000, maxBuffer: 96 * 1024 * 1024, encoding: 'buffer' })).stdout
const adb = (...args) => run('adb', ['-s', serial, ...args])
const shell = async (...args) => (await adb('shell', ...args)).toString().trim()
const note = (message) => console.log('::notice::' + message.replaceAll('\n', ' ').slice(0, 840))
const start = async (reopen = false) => {
  await shell(
    'am',
    'start',
    '-W',
    '-a',
    'android.intent.action.MAIN',
    '-c',
    'android.intent.category.LAUNCHER',
    '-f',
    reopen ? '0x34000000' : '0x10200000',
    '-n',
    id + '/' + base + '.TrainActivity',
  )
  await delay(reopen ? 1500 : 4600)
}
const packageVersion = async () => (await shell('dumpsys', 'package', id)).match(/versionName=(\S+)/)?.[1]
const resumed = async () =>
  (await shell('dumpsys', 'activity', 'activities'))
    .split('\n')
    .find((l) => /topResumedActivity=|mResumedActivity:|ResumedActivity:/.test(l)) || ''
const sdkVisible = async () => (await resumed()).includes(id + '/com.google.android.gms.ads.AdActivity')
const trace = async () =>
  (await shell('logcat', '-t', '9000', '-d', '-v', 'raw', 'RailRewardQA:I', '*:S'))
    .split('\n')
    .filter((l) => /^[a-zA-Z0-9 ]+$/.test(l))
    .slice(-40)
const key = (name) => shell('input', 'keyevent', 'KEYCODE_' + name)
let seen = ''
let readerReported = false
async function shot(name) {
  const who = await resumed()
  if (!who.includes(id + '/')) return false
  const data = await adb('exec-out', 'screencap', '-p')
  assert.equal(data.toString('ascii', 1, 4), 'PNG')
  writeFileSync('playtest-output/android/' + name + '.png', data)
  return true
}
function tap(row) {
  const [x, y, a, b] = row.bounds.match(/\d+/g).map(Number)
  assert(x < a && y < b)
  return shell('input', 'tap', String(Math.round((x + a) / 2)), String(Math.round((y + b) / 2)))
}
const title = (e) => e.text || e['content-desc'] || ''
const matches = (e, label) =>
  [e.text, e['content-desc']].some(
    (s) => s && (label instanceof RegExp ? label.test(s.trim()) : s.includes(label)),
  )
async function tree(documents = false) {
  const xml = '/data/local/tmp/rail-ad-ui.xml'
  await shell('rm', '-f', xml)
  await shell('uiautomator', 'dump', xml)
  const data = await shell('cat', xml)
  const nodes = [...data.matchAll(/<node\b[^>]*>/g)].map(([tag]) =>
    Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, v])),
  )
  const game = nodes.filter(
    (e) =>
      title(e) &&
      (documents ? /^(com\.android|com\.google\.android)\.documentsui$/.test(e.package) : e.package === id),
  )
  seen = game
    .map((e) => title(e).slice(0, 42))
    .join(' / ')
    .slice(0, 730)
  return game
}
async function find(label, click = false, options = {}) {
  for (let i = 0; i < (options.tries || 9); i++) {
    await delay(600)
    let list
    try {
      list = await tree(options.documents)
    } catch (failure) {
      if (i === 1 && !readerReported) {
        readerReported = true
        note('UI reader • ' + failure.message.replace(/https?:\S+/g, '[network]').slice(0, 140))
      }
      continue
    }
    const items = list.filter((e) => matches(e, label) && (!click || e.enabled === 'true'))
    const item = items.find((e) => e.clickable === 'true') || items[0]
    if (item) {
      // WebView can expose a garage control whose center is behind the
      // fixed tabs. Scroll the actual panel and read its new bounds first.
      if (click && options.garage) {
        const nav = list.find((e) => matches(e, /^乘务$/))
        const [, top, , bottom] = item.bounds.match(/\d+/g).map(Number)
        const edge = nav ? Number(nav.bounds.match(/\d+/g)[1]) - 72 : 1710
        if (top + bottom >= 2 * edge || top === bottom) {
          assert(!(await sdkVisible()))
          await shell('input', 'swipe', '460', '1430', '460', '960', '420')
          continue
        }
      }
      // This helper never operates on the SDK's full screen creative.
      if (click) {
        assert(!(await sdkVisible()), 'Refuse an input over an ad')
        await tap(item)
        await delay(950)
      }
      return item
    }
    if (options.cockpit && list.some((e) => matches(e, '可领取的巡航收益'))) {
      const idle = list.find((e) => matches(e, /^关闭$/))
      if (idle) await tap(idle)
      continue
    }
    if (options.cockpit && i && i % 3 === 0) {
      const again = list.find((e) => matches(e, /^出发 · /) && e.clickable === 'true')
      if (again) await tap(again)
    }
    if (options.scroll && (i === 1 || i === 3)) {
      assert(!(await sdkVisible()))
      await shell('input', 'swipe', '460', '1420', '460', '615', '460')
    }
    if (
      options.video &&
      list.some((e) =>
        matches(e, /没有合适的视频|暂时无法确认授权|未获授权|网络暂不可用|视频暂不可用|连接超时/),
      )
    )
      break
  }
  throw Error('Missing ' + label + ' • ' + seen)
}
// Only operate on the file just exported by this game in the empty test AVD.
async function backupBeforeAd() {
  await key('BACK')
  await find('导出远征', true)
  await find(/^save$/i, true, { documents: true })
  await find('物资仓', true, { scroll: true })
  await find('1,900 铆币')
  await shot('02-before')
  note('PASS OS document picker saved a pre-video backup')
}
// A reader on the host survives Android app restarts and log rotation.
// Count only the test build's fixed receipt event, never private log lines.
function receiptCounter() {
  const processLog = spawn('adb', ['-s', serial, 'logcat', '-T', '1', '-v', 'raw', 'RailRewardQA:I', '*:S'], {
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  let line = '',
    count = 0
  processLog.stdout.setEncoding('utf8')
  processLog.stdout.on('data', (chunk) => {
    const rows = (line + chunk).split('\n')
    line = rows.pop().slice(-80)
    for (const event of rows) if (event.trim() === 'SDK earned receipt written') count++
  })
  return {
    check() {
      assert.equal(processLog.exitCode, null)
      assert.equal(processLog.signalCode, null)
      assert.equal(count, 1)
    },
    stop() {
      processLog.kill()
    },
  }
}
// A long test can cross local midnight. Read the emulator's date without
// changing it. A new day resets availability, never inventory or receipts.
let freeDay, requestDay
async function localDay() {
  const day = await shell('date', '+%Y%m%d')
  assert.match(day, /^\d{8}$/)
  return day
}
async function checkDaily(day, claimed, reset) {
  const current = await localDay()
  assert(day && current >= day)
  await find(current === day ? claimed : reset)
}
let receipts
async function restoreBeforeAd(pass) {
  await key('BACK')
  await find('导入远征', true)
  await find(/^Goyyui-rail\.fleet-/i, true, { documents: true })
  const picker = await tree(true).catch(() => [])
  const open = picker.find((e) => e.enabled === 'true' && e.clickable === 'true' && matches(e, /^open$/i))
  if (open && !(await sdkVisible())) await tap(open)
  await find('导入远征存档')
  await shot(pass === 1 ? '10-import' : '12-import')
  await find('确认导入', true)
  await find('设置与存档', true, { cockpit: true })
  await find('物资仓', true, { scroll: true })
  await checkDaily(requestDay, '今日次数已用完', '今日可领 1 次')
  await checkDaily(freeDay, '今天已领取', '免费领取')
  await find('1,900 铆币')
  receipts.check()
  await shot(pass === 1 ? '11-denied' : '13-denied')
  note(
    'PASS pre-video save import ' +
      pass +
      ' restored the chosen balance and respected the device date and cap, no repeated reward',
  )
}
// Some versions of the demo UMP WebView expose labels but not the
// radio's checked state. Verify the blue marker on this fixed-size AVD.
// This check only reads the privacy form, never any ad content.
async function formMarkers() {
  assert(!(await sdkVisible()))
  const raw = await adb('exec-out', 'screencap')
  const w = raw.readUInt32LE(0)
  const h = raw.readUInt32LE(4)
  const offset = raw.length - 4 * w * h
  if (w !== 900 || h !== 1920 || offset < 12 || offset > 48) return []
  return [845, 993].map((center) => {
    let n = 0
    for (let y = center - 65; y < center + 65; y++) {
      for (let x = 85; x < 164; x++) {
        const p = offset + 4 * (y * w + x)
        if (raw[p + 2] > 94 && raw[p + 2] - raw[p] > 70 && raw[p + 2] - raw[p + 1] > 40) n++
      }
    }
    return n > 75
  })
}
async function enter() {
  await find('出发 · ', true)
  await delay(2200)
  await find('设置与存档', true, { cockpit: true })
  await find('物资仓', true, { scroll: true })
  await find('沿线补给站')
}
async function rotate(n) {
  await shell('cmd', 'window', 'user-rotation', 'lock', String(n))
  await delay(2400)
}
async function online(enable) {
  await shell('cmd', 'connectivity', 'airplane-mode', enable ? 'disable' : 'enable')
  await shell('svc', 'wifi', enable ? 'enable' : 'disable')
  await shell('svc', 'data', enable ? 'enable' : 'disable')
  await delay(enable ? 10500 : 3800)
}
// Cut the disposable emulator's radios while the SDK is loading. Do not
// modify requests, intercept traffic or fabricate a no-fill response.
function cutDuringLoad() {
  const logger = spawn('adb', ['-s', serial, 'logcat', '-T', '1', '-v', 'raw', 'RailRewardQA:I', '*:S'], {
    stdio: ['ignore', 'pipe', 'ignore'],
  })
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      logger.kill()
      resolve(false)
    }, 65000)
    let status = ''
    logger.stdout.on('data', (chunk) => {
      status = (status + chunk).slice(-180)
      if (!/(^|\n)loading\r?\n/.test(status)) return
      clearTimeout(timeout)
      logger.stdout.removeAllListeners()
      logger.kill()
      online(false).then(
        () => resolve(true),
        () => resolve(false),
      )
    })
  })
}
async function waitSDK() {
  for (let i = 0; i < 20; i++) {
    if (await sdkVisible()) return
    await delay(650)
  }
  throw Error('The official AdActivity did not become visible')
}
async function dismissAd() {
  // OS Back first. Only the SDK's explicit close controls are eligible.
  if (await sdkVisible()) await key('BACK')
  for (let n = 0; n < 6; n++) {
    await delay(1700)
    if (!(await sdkVisible())) return
    const list = await tree().catch(() => [])
    const exits = list.filter((e) =>
      matches(
        e,
        /^(close( (ad|video|button|advertisement))?|dismiss|关闭(广告|视频|按钮)?|跳过|skip( (ad|video))?|放弃奖励|leave)$/i,
      ),
    )
    const button = exits.find((e) => e.clickable === 'true') || exits[0]
    if (button && (await sdkVisible())) await tap(button)
    else if (n === 2) await key('BACK')
  }
  throw Error('Could not locate a safe SDK close control')
}

async function playToReceipt() {
  for (let i = 0; i < 80; i++) {
    if ((await trace()).some((line) => line.includes('SDK earned'))) break
    if (!(await sdkVisible())) break
    await delay(1100)
  }
  await shot('08-complete')
  await dismissAd()
  await find('补给已入仓')
  await shot('09-saved')
  const events = await trace()
  assert.equal(events.filter((x) => x === 'SDK earned receipt written').length, 1, events.join(' → '))
  assert(events.some((x) => x.includes('credited')))
  note('PASS actual SDK reward callback, saved and acknowledged once • ' + events.slice(-11).join(' → '))
}

async function extraPlacement(test) {
  let offlineCoins = 0
  if (test === 'defeat') {
    await find('主线闯关', true)
    await find('收齐补给')
    await key('F')
    await delay(900)
    await key('ENTER')
    await delay(1000)
    await key('A')
    await find('从本段重试', false, { tries: 45 })
    await shot('02-defeat')
    await find('战后补给', true)
    await find('从本段免费重试')
  } else {
    await find('出发 · ', true)
    await find('智能值守已关闭', false, { cockpit: true })
    await key('P')
    await find('继续战斗')
    if (test === 'offline') {
      await key('HOME')
      // Wait out a real idle interval. No clock or save modification.
      await delay(70000)
      await start()
      await find('可领取的巡航收益')
      const row = await find('额外铆币', false, { scroll: true })
      offlineCoins = Number(title(row).match(/额外铆币\s*\+(\d+)/)?.[1])
      assert(offlineCoins > 0 && offlineCoins <= 600)
      await shot('02-away')
      await find('额外铆币', true, { scroll: true })
    } else if (test === 'cabin') {
      await find(/^车内$/, true)
      await find(/车内补给站|^补给$/, true, { scroll: true })
    } else {
      await find(/^车库$/, true)
      await find('试射场')
      await shot('02-garage')
      await find('配置 1 号炮塔', true, { scroll: true, garage: true })
      await shot('02-hardpoint')
      await find('工坊补给', true, { scroll: true })
    }
  }
  await find(extra[test] + ' · 测试广告')
  await shot('03-entry')
  const coins = async () =>
    Number(
      title(await find(/^([\d,]+) 铆币$/))
        .split(' ')[0]
        .replaceAll(',', ''),
    )
  const before = await coins()
  assert(before >= 1650)
  await find('广告与隐私', true, { scroll: true })
  await find('同意并启用本次广告', true)
  await find('视频已就绪', false, { tries: 25, video: true })
  await key('BACK')
  await find('观看测试广告')
  await shot('06-ready')
  await find('观看测试广告', true, { scroll: true })
  await waitSDK()
  await delay(2300)
  assert(await shot('07-ad'))
  await playToReceipt()
  const after = await coins()
  assert.equal(after, before + { offline: offlineCoins, cabin: 80, workshop: 0, defeat: 60 }[test])
  const credits = seen.split('补给已入仓').at(-1).split('车上库存')[0]
  assert(credits.includes({ offline: '+' + offlineCoins, cabin: '+80', workshop: '+2', defeat: '+60' }[test]))
  if (test === 'cabin') assert(credits.includes('燃料') && credits.includes('+1'))
  if (test === 'defeat') assert(credits.includes('维修包') && credits.includes('+1'))
  if (test === 'workshop') assert(credits.includes('强化合金'))
  note(
    'PASS ' +
      test +
      ' voluntary bonus, one receipt • ' +
      before +
      ' → ' +
      after +
      ' • ' +
      credits.slice(0, 115),
  )
  if (test === 'defeat') {
    await find('从本段免费重试', true)
    await find('收齐补给')
    await shot('10-retry')
    note('PASS free retry from the original station after optional reward')
  }
  if (test === 'offline') {
    await key('BACK')
    await find('领取收益', true, { scroll: true })
    await find('继续战斗')
    await shot('10-free')
    note('PASS free base income still collectible after the extra coins')
  }
}

assert.equal(process.env.GITHUB_ACTIONS, 'true')
assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
assert.equal(serial, 'emulator-5554')
assert.match(file, /Last-Train-\d+\.\d+\.\d+-AdTest(?:-preview)?\.apk$/)
assert.equal(file.endsWith('-preview.apk'), isolated)
const testId = 'ca-app-pub-3940256099942544/5224354917'
const dex = (await run('unzip', ['-p', file, 'classes*.dex'])).toString('latin1')
assert.deepEqual([...new Set(dex.match(/ca-app-pub-\d+\/\d+/g))], [testId])
const manifest = await run('unzip', ['-p', file, 'AndroidManifest.xml'])
const sampleApp = 'ca-app-pub-3940256099942544~3347511713'
assert(manifest.includes(sampleApp) || manifest.includes(Buffer.from(sampleApp, 'utf16le')))
if (basename(file) === 'Last-Train-0.7.3-AdTest.apk') {
  // The archived APK predates the placement map. Accept only that exact
  // signed artifact, and still require the sample app and unit checks above.
  const sha = createHash('sha256').update(readFileSync(file)).digest('hex')
  assert.equal(sha, '3541e750671598879ca67c6b7c784a688bd1ae02079ddfd6e76858cffed2f40b')
} else {
  for (const key of ['daily', ...Object.keys(extra)]) {
    assert(dex.includes(`"${key}":"${testId}"`), 'Every placement must route to the official sample unit')
  }
}
assert.equal(await shell('getprop', 'ro.kernel.qemu'), '1')
assert.equal(await shell('pm', 'list', 'packages', id), '')
try {
  note('Fresh Android emulator API ' + (await shell('getprop', 'ro.build.version.sdk')) + ' • ' + scenario)
  await delay(6000)
  await shell('settings', 'put', 'secure', 'immersive_mode_confirmations', 'confirmed')
  await shell('settings', 'put', 'system', 'screen_off_timeout', '1800000')
  await rotate(0)
  await shell('wm', 'size', '900x1920')
  await shell('wm', 'density', '300')
  await key('WAKEUP')
  await shell('wm', 'dismiss-keyguard')
  note(
    'WebView • ' +
      (await shell('dumpsys', 'webviewupdate'))
        .split('\n')
        .find((line) => line.includes('Current WebView package'))
        ?.trim(),
  )
  if (scenario === 'fresh' || extra[scenario]) {
    assert.match((await adb('install', '--no-streaming', file)).toString(), /Success/)
    await start()
    await find('出发 · ')
    await shot('01-home')
    note('PASS clean install • ' + (await packageVersion()))
    if (extra[scenario]) {
      await extraPlacement(scenario)
      process.exit(0)
    }
  } else {
    assert.match(
      (await adb('install', '--no-streaming', join(process.env.RUNNER_TEMP, 'old-signed.apk'))).toString(),
      /Success/,
    )
    await start()
    assert.equal(await packageVersion(), previous)
    note('PASS base install and launch ' + previous + ' • ' + (await resumed()).includes(id + '/'))
    await find('出发 · ', true)
    await delay(3000)
    await find('智能值守已关闭', true, { cockpit: true })
    await find('开启值守', true)
    await find('关闭值守')
    await shell('am', 'force-stop', id)
    if (isolated) {
      assert.match((await adb('install', '--no-streaming', file)).toString(), /Success/)
      id = base + '.preview'
      const installed = (await shell('pm', 'list', 'packages', base)).split('\n')
      assert.deepEqual(installed.sort(), ['package:' + base, 'package:' + id])
      await start()
      await find('出发 · ')
      assert((await resumed()).includes(id + '/'))
      await shot('01-isolated')
    } else {
      assert.match((await adb('install', '-r', '--no-streaming', file)).toString(), /Success/)
      await start()
      await find('值守中')
      await shot('01-upgraded')
      note(
        'PASS official update over ' + previous + ' retained watch setting, app ' + (await packageVersion()),
      )
    }
  }
  await enter()
  await find('广告已关闭')
  await shot('02-box')
  assert(!(await trace()).some((line) => /loading|initializing|UMP/.test(line)))
  freeDay = await localDay()
  await find('免费领取', true)
  await checkDaily(freeDay, '今天已领取', '免费领取')
  if (scenario === 'restore') {
    receipts = receiptCounter()
    await backupBeforeAd()
  }
  await find('广告与隐私', true)
  await find('保持关闭', true)
  await find('广告已关闭')
  await shot('03-consent')
  assert(!(await trace()).some((line) => /loading|initializing|UMP/.test(line)))
  note('PASS free collection and explicit refusal before any UMP or ad request')
  if (scenario === 'fresh') {
    await find('联网查询 Google 隐私选项', true)
    const response = await find(
      /当前地区无可用表单|my data preferences|privacy (choices|options)|do not sell|do not share|personal data|opt out|privacy rights/i,
      false,
      { tries: 18 },
    )
    note('UMP regional options • ' + title(response).slice(0, 64))
    assert(!(await trace()).some((line) => /loading|initializing/.test(line)))
    await shot('03-options')
    note('PASS standalone regional options check did not start advertising')
    if (/my data preferences/i.test(title(response))) {
      // An official UMP privacy form in a disposable, account-free AVD.
      // Exercise refusal only. Never select a permissive option or touch a creative.
      const prior = await formMarkers()
      const refuse = /^Don(?:'|’|&apos;)t sell or share my data/i
      if (process.env.API_LEVEL === '34' && prior[0] && !prior[1]) {
        // The label is not actionable on WebView 113. This exact Google
        // demo form has its second radio at (126, 993) on the 900x1920 AVD.
        await find(refuse)
        await find(/^Save and close$/i)
        assert(!(await sdkVisible()))
        await shell('input', 'tap', '126', '993')
        await delay(1000)
      } else {
        await find(refuse, true)
      }
      const form = await tree()
      const negative = form.find((e) => matches(e, refuse) && e.checked === 'true')
      await shot('04-selection')
      const next = await formMarkers()
      const moved = prior[0] && !prior[1] && !next[0] && next[1]
      assert(negative || moved, 'Do not submit unless the opt-out is selected')
      await find(/^Save and close$/i, true)
      await find('广告已关闭')
      await find('同意并启用本次广告', true)
      await find('未获授权，广告已关闭')
      assert(!(await trace()).some((line) => /loading|initializing|watching|showing|SDK earned/.test(line)))
      await shot('05-refused')
      note('PASS explicit Google regional opt-out vetoed an in-game enable request before initialization')
    }
    process.exit(0)
  }
  if (scenario === 'early') {
    await online(false)
    await find('同意并启用本次广告', true)
    await find('网络暂不可用')
    await shot('04-offline')
    await key('BACK')
    await checkDaily(freeDay, '今天已领取', '免费领取')
    await rotate(1)
    await find('沿线补给站')
    await shot('05-rotation')
    await rotate(0)
    await online(true)
    await find('广告与隐私', true)
    note('PASS airplane mode, error, free supply retained, rotation and network return')
  }
  const interrupted = scenario === 'load' && cutDuringLoad()
  await find('同意并启用本次广告', true)
  if (scenario === 'load') {
    assert(await interrupted, 'No SDK loading state observed')
    await find(/网络暂不可用|连接超时|视频暂不可用|暂时没有合适的视频/, false, { tries: 18 })
    const status = await trace()
    assert(!status.some((e) => /watching|showing|SDK earned/.test(e)))
    await shot('04-load-failed')
    await key('BACK')
    await find('今日可领 1 次')
    await find('1,900 铆币')
    await shot('05-no-charge')
    note('PASS connection interrupted during SDK load, no video or charge • ' + status.slice(-10).join(' → '))
    await online(true)
    if (!(await tree()).some((e) => matches(e, '观看测试广告') || matches(e, '正在准备视频')))
      await find('重新准备视频', true)
    await find('观看测试广告', false, { tries: 25, video: true })
    await shot('06-recovered')
    await find('隐私选项', true)
    await find('关闭并撤回授权', true)
    await find('广告已关闭')
    assert(!(await trace()).some((e) => /watching|showing|SDK earned/.test(e)))
    note('PASS recovered preload after load failure, no autoplay')
    process.exit(0)
  }
  await find('视频已就绪', false, { tries: 25, video: true })
  await key('BACK')
  await find('观看测试广告')
  await shot('06-ready')
  note('PASS UMP consent flow and official Google test unit ready • ' + (await trace()).slice(-8).join(' → '))
  if (scenario === 'early') {
    // Drop connectivity after preloading. The native show gate must discard
    // the cached ad, release the UI and allow a fresh, deliberate request.
    await online(false)
    await find('观看测试广告', true)
    await find('网络暂不可用')
    await find('今日可领 1 次')
    assert(!(await sdkVisible()))
    assert(!(await trace()).some((line) => /showing|watching|SDK earned/.test(line)))
    await shot('06-drop')
    await online(true)
    await find('重新准备视频', true)
    await find('观看测试广告', false, { tries: 25, video: true })
    note('PASS connection lost after load, show refused, no charge, manual retry succeeded')
  }
  requestDay = await localDay()
  await find('观看测试广告', true)
  await waitSDK()
  await delay(scenario === 'early' ? 350 : 1800)
  assert(await shot('07-ad'))
  note('PASS real Google AdActivity foreground with official test rewarded unit')
  if (isolated) {
    await playToReceipt()
    await find('2,080 铆币')
    await shell('am', 'force-stop', id)
    id = base
    await start()
    await find('值守中')
    await enter()
    await find('免费领取')
    await find('1,650 铆币')
    assert(!(await tree()).some((e) => matches(e, /观看测试广告|测试广告|广告与隐私/)))
    await shot('10-stable-intact')
    note('PASS preview earned once, official app kept its settings, balance and unclaimed free pack')
  } else if (scenario === 'turn') {
    await rotate(1)
    assert(await sdkVisible())
    assert(await shot('07-turn'))
    await rotate(0)
    await playToReceipt()
    await find('2,080 铆币')
    await shot('10-after-return')
    note('PASS changed Android rotation setting twice during AdActivity and saw one real reward')
  } else if (scenario === 'restore') {
    await playToReceipt()
    await find('2,080 铆币')
    receipts.check()
    await restoreBeforeAd(1)
    await shell('am', 'force-stop', id)
    await start()
    await enter()
    await checkDaily(requestDay, '今日次数已用完', '今日可领 1 次')
    await find('1,900 铆币')
    await restoreBeforeAd(2)
  } else if (scenario === 'early') {
    // Short test creatives may not expose an exit until after the reward.
    // Use Android's real back stack to return to the existing game activity
    // before completion. No touch input is sent to any creative.
    if (await sdkVisible()) await key('BACK')
    if (await sdkVisible()) await start(true)
    await find('未达到奖励条件')
    await find('今日可领 1 次')
    await find('1,900 铆币')
    assert(!(await trace()).some((line) => line.includes('SDK earned')))
    await shot('08-early')
    note(
      'PASS early Android return, zero receipts and no loss of free supplies • ' +
        (await trace()).slice(-6).join(' → '),
    )
  } else if (scenario === 'recover' || scenario === 'stable') {
    // End the process after the actual callback, while the SDK still owns
    // the foreground and before the WebView can acknowledge the receipt.
    for (let i = 0; i < 140; i++) {
      if ((await trace()).some((line) => line === 'SDK earned receipt written')) break
      await delay(500)
    }
    const earned = await trace()
    assert.equal(earned.filter((e) => e === 'SDK earned receipt written').length, 1)
    assert(!earned.some((e) => e.includes('credited')))
    assert(await sdkVisible())
    await shot('08-interrupt')
    await shell('am', 'force-stop', id)
    if (scenario === 'stable') {
      // Reinstall the same-version, SDK-free original before the WebView can
      // confirm the actual earned ticket. This must not discard or double it.
      const original = join(process.env.RUNNER_TEMP, 'old-signed.apk')
      assert.match((await adb('install', '-r', '--no-streaming', original)).toString(), /Success/)
      for (let pass = 1; pass <= 2; pass++) {
        await start()
        await find('值守中')
        await enter()
        await find('2,080 铆币')
        await checkDaily(freeDay, '今天已领取', '免费领取')
        assert(!(await tree()).some((e) => matches(e, /观看测试广告|测试广告|广告与隐私/)))
        await shot(pass === 1 ? '09-no-sdk' : '10-recheck')
        await shell('am', 'force-stop', id)
      }
      note('PASS SDK-free original delivered the outstanding reward only once across two cold starts')
      process.exit(0)
    }
    await start()
    assert((await trace()).includes('pending restored'))
    await find('值守中')
    await enter()
    await checkDaily(requestDay, '今日次数已用完', '今日可领 1 次')
    await find('2,080 铆币')
    await shot('09-restored')
    const log = await trace()
    assert(log.some((e) => e.includes('credited')))
    assert.equal(log.filter((e) => e === 'SDK earned receipt written').length, 1)
    note('PASS process killed between real SDK callback and WebView receipt, cold launch credited once')
    await shell('am', 'force-stop', id)
    await start()
    await enter()
    await checkDaily(requestDay, '今日次数已用完', '今日可领 1 次')
    await find('2,080 铆币')
    await shot('10-recheck')
    assert.equal((await trace()).filter((e) => e === 'pending restored').length, 1)
    note('PASS second full restart, no duplicate and original watch and free supplies intact')
  } else {
    await key('HOME')
    await delay(2100)
    assert(!(await sdkVisible()))
    await start()
    await waitSDK()
    await shot('07-resumed')
    note('PASS background and resume in the real AdActivity')
    await playToReceipt()
    await find('2,080 铆币')
    await rotate(1)
    await find('补给已入仓')
    await shot('10-landscape')
    await rotate(0)
    await key('HOME')
    await delay(4000)
    await start()
    await find('补给已入仓')
    assert.equal((await trace()).filter((x) => x === 'SDK earned receipt written').length, 1)
    await key('BACK')
    await find('广告与隐私', true, { scroll: true })
    await find('关闭并撤回授权', true)
    await find('广告已关闭')
    await shot('11-revoked')
    note('PASS rotation, background, return, reward not duplicated and authorization revoked')
    await shell('am', 'force-stop', id)
    await start()
    await find('值守中')
    await enter()
    await checkDaily(requestDay, '今日次数已用完', '今日可领 1 次')
    await checkDaily(freeDay, '今天已领取', '免费领取')
    await find('2,080 铆币')
    await shot('12-restarted')
    note('PASS earned daily cap persisted across complete process restart • ' + seen)
  }
} catch (error) {
  const why = String(error)
    .split('\n')
    .slice(0, 2)
    .join(' ')
    .replace(/https?:\S+/g, '[network]')
    .slice(0, 320)
  note('QA stopped • ' + why)
  note('Foreground • ' + (await resumed().catch(() => '')).slice(0, 160))
  const graphics = (await shell('logcat', '-t', '9000', '-d', '-v', 'brief').catch(() => ''))
    .split('\n')
    .filter(
      (l) =>
        /WebGL|Failed to create context|Uncaught TypeError/i.test(l) &&
        !/(http|identifier|ad unit|test device|token|key=)/i.test(l),
    )
    .slice(-4)
    .map((l) => l.slice(0, 126))
  if (graphics.length) note('Graphics • ' + graphics.join(' • '))
  await shot('99-failure').catch(() => {})
  const codes = await trace().catch(() => [])
  note('Reward status • ' + codes.join(' → '))
  const detail = (await shell('logcat', '-t', '6000', '-d', '-v', 'brief').catch(() => ''))
    .split('\n')
    .filter((l) =>
      /AndroidRuntime.+(FATAL|Caused by:)|chromium.*CONSOLE|No fill|Publisher misconfiguration|Consent gathering failed/i.test(
        l,
      ),
    )
    .filter((l) => !/(http|identifier|ad unit|test device|token|key=)/i.test(l))
    .slice(-3)
    .map((l) => l.slice(0, 125))
  console.error(
    '::error::' + [String(error), seen, ...detail].join(' • ').replaceAll('\n', ' ').slice(0, 1580),
  )
  throw error
} finally {
  receipts?.stop()
}
