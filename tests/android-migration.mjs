// Only imported by android-smoke after verifying a blank, disposable GitHub-hosted
// emulator with no installed game package. Never use a player's device or save.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

export async function rehearseMigration({ apk, base, isolated, run, sh, start, find, shot, notify, select }) {
  const sibling = process.env.RAIL_SIBLING_APK
  const legacy = process.env.RAIL_MIGRATE_LEGACY
  assert.equal(process.env.RUNNER_ENVIRONMENT, 'github-hosted')
  assert.equal(process.env.GITHUB_ACTIONS, 'true')
  assert.equal(sh('getprop', 'ro.kernel.qemu'), '1')
  assert.equal(sh('pm', 'list', 'packages', base), '')
  assert.equal(base, 'io.github.honmameike.lasttrain')
  assert.equal(isolated, base + '.v10601.preview')
  assert(apk.endsWith('Last-Train-1.6.1-Android.apk'))
  const digest = (path) => createHash('sha256').update(readFileSync(path)).digest('hex')
  assert.equal(digest(sibling), '4d205e65a64ff7a5c4b542e4e5ab3d3a265ea8be2751b9485c19178c9d502638')
  if (legacy)
    assert.equal(digest(legacy), '18f184b3b3ee6c4db14efb2b2fd4e72c0ed8624f5f7b7362475adad30f2fe21a')
  const first = '自由选关 · 第 1 关'
  const second = '自由选关 · 第 2 关'
  const marker = legacy ? '值守中' : second
  const capture = (name) => shot((legacy ? 'legacy-' : 'sign-') + name)
  const press = (label, options = {}) => find(label, { attempts: 12, tap: true, ...options })
  const home = (label) => find(label, { together: ['出发 · '], attempts: 14 })
  const install = (...args) => assert.match(run('install', '--no-streaming', ...args).toString(), /Success/)
  const stop = async (id) => {
    sh('input', 'keyevent', 'KEYCODE_HOME')
    await delay(1900)
    sh('am', 'force-stop', id)
  }
  const onboard = async () => {
    await start()
    await press('跳过引导', { together: [first] })
    await find(first, { absent: '跳过引导' })
  }
  const exportFile = async () => {
    await press('末日列车存档')
    await press('完整备份', { exact: true })
    await find('Save', { documents: true })
    capture('02-export')
    await press('Save', { documents: true })
    await find('导入存档')
    await delay(1100)
  }
  const restore = async (name) => {
    await press('末日列车存档')
    await press('导入存档', { exact: true })
    await press('Goyyui-rail.backup-', { documents: true, file: true })
    await find('恢复完整备份', { afterPick: true })
    await find('确认恢复')
    capture(name)
    await press('确认恢复')
    await find('存档已导入', { attempts: 14 })
    sh('input', 'keyevent', 'KEYCODE_BACK')
    await home(marker)
  }

  if (legacy) {
    install(legacy)
    select(base, true)
    await start()
    await press('出发 · ')
    await delay(3000)
    await press('智能值守已关闭', { cockpit: true })
    await press('开启值守')
    await find('关闭值守', { legacyToggle: true })
    await stop(base)
    // Android must preserve the old installation when the new signer is rejected.
    assert.throws(
      () => install('-r', apk),
      (e) => /INSTALL_FAILED_UPDATE_INCOMPATIBLE/.test(String(e.stdout) + String(e.stderr)),
    )
    await start()
    await home(marker)
    capture('01-old-intact')
    notify('PASS Android rejected cross-signature update; original 1.3.3 save is still available')
    await exportFile()
    await stop(base)
  }

  install(sibling)
  select(isolated)
  await onboard()
  if (legacy) {
    await restore('03-check-in-preview')
    await stop(isolated)
    await start()
    await home(marker)
    capture('04-legacy-safe-in-preview')
    notify('PASS old 1.3.3 full backup verified in separate 1.6.1 preview after cold start')
    // Only this test's synthetic profile in the initially empty emulator.
    // Keep both the verified parallel copy and the independent system document.
    assert.match(run('uninstall', base).toString(), /Success/)
  } else {
    await press(first)
    await press('输入挑战关卡', { routeField: true })
    await delay(650)
    sh('input', 'keyevent', 'KEYCODE_MOVE_END', 'KEYCODE_DEL', 'KEYCODE_2', 'KEYCODE_ENTER')
    await find('挑战第 2 关')
    sh('input', 'swipe', '330', '1100', '330', '420', '450')
    await press('逐步增难', { exact: true, together: ['固定难度'] })
    await home(marker)
    capture('01-before')
    await exportFile()
  }
  await stop(isolated)
  install(apk)
  select(base)
  const installed = sh('pm', 'list', 'packages', base).split(/\s+/)
  for (const id of [isolated, base]) assert(installed.includes('package:' + id))
  assert(sh('dumpsys', 'package', base).includes('versionName=1.6.1'))
  await onboard()
  await restore('05-confirm-restore')
  capture('06-imported')
  await stop(base)
  await start()
  await home(marker)
  notify('PASS full backup imported into 1.6.1 signed package and retained after restart')
  await stop(base)
  install('-r', apk)
  await start()
  await home(marker)
  capture('07-reinstalled')
  notify('PASS identical release APK reinstalled with -r and original progress retained')
  await press('检查更新')
  await find('暂时无法更新', { together: ['本机 v1.6.1', '无法连接 GitHub'], attempts: 14 })
  capture('08-offline')
  sh('input', 'keyevent', 'KEYCODE_BACK')
  await home(marker)
  await stop(base)
  select(isolated)
  await start()
  await home(marker)
  capture('09-preview-still-playable')
  notify('PASS offline recovery and parallel copy still playable, signed APK SHA-256 ' + digest(apk))
}
