// Shared between the retail upgrade and disposable preview AVD. Use only
// controls which are visible in the WebView, without scripts or imported saves.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'

// Exercise the actual DocumentsUI write on a clean emulator. Accept only
// the new image selected through the system picker, never arbitrary files.
async function savePhoto({ run, sh, find, capture }, label, kind) {
  const folder = '/sdcard/Download'
  const files = () => sh('find', folder, '-maxdepth', '1', '-type', 'f').split('\n')
  const before = new Set(files())
  await find(label, { tap: true, attempts: 15 })
  const picker = { documents: true, together: ['末日列车-'], attempts: 20 }
  await find('Save', picker)
  capture('26-pick-' + kind)
  await find('Save', { ...picker, tap: true })
  const allowed =
    kind === 'webp'
      ? /^末日列车-人像-[\p{L}·]+-\d{8}-\d{6}\.webp$/u
      : /^末日列车-[\p{L}·]+-\d{13}\.png$/u
  for (let attempt = 0; attempt < 24; attempt++) {
    await delay(500)
    const found = files().filter(
      (p) => !before.has(p) && p.startsWith(folder + '/') && allowed.test(p.slice(folder.length + 1)),
    )
    if (!found.length) continue
    assert.equal(found.length, 1)
    const data = run('exec-out', 'cat', found[0])
    if (data.length < 2048) continue
    if (kind === 'webp') {
      assert.equal(data.toString('ascii', 0, 4), 'RIFF')
      assert.equal(data.toString('ascii', 8, 12), 'WEBP')
      if (data.readUInt32LE(4) + 8 !== data.length) continue
    } else {
      assert.equal(data.toString('hex', 0, 8), '89504e470d0a1a0a')
      if (data.toString('ascii', data.length - 8, data.length - 4) !== 'IEND') continue
      assert(data.readUInt32BE(16) > 80 && data.readUInt32BE(20) > 80)
      assert.equal(data[25], 6, 'Expected RGBA for the cutout')
    }
    writeFileSync('playtest-output/android/26-photo.' + kind, data)
    console.log('PASS DocumentsUI', kind, data.length, 'bytes')
    return
  }
  assert.fail('The picker did not save a complete ' + kind + ' image')
}

export async function inspectFigures(context) {
  const { find, capture, home, stage } = context
  const press = (name, opts) => find(name, { tap: true, attempts: 20, ...opts })
  const controls = ['回正镜头', '保存无界面照片']
  const choices = ['流畅', '高清', '极致', '电影', '人像']
  stage('station viewfinder')
  await press('观景模式')
  await press('全景 · ', { together: controls, attempts: 24 })
  await find('电影', { exact: true, together: choices, attempts: 12 })
  capture('22-grades')
  await press('电影', { exact: true, together: choices })
  await press('全景 · 电影', { together: controls })
  await press('人像', { exact: true, together: ['全景', '车头', '乘务'] })
  await find('人像 · 电影', { together: ['上一位乘客', '下一位乘客'], attempts: 22 })
  await delay(3200)
  capture('22-camera')
  stage('save station portrait through DocumentsUI')
  await savePhoto(context, '保存无界面照片', 'webp')
  await find('人像 · 电影', { attempts: 18 })
  stage('passenger switch and lightweight mode')
  await press('下一位乘客')
  await press('人像 · 电影', { together: controls })
  await press('流畅', { exact: true, together: choices })
  await find('人像 · 流畅', { attempts: 18 })
  await delay(2100)
  capture('22-next')
  await press('人像 · 流畅')
  await press('高清', { exact: true, together: choices })
  await press('返回车站', { together: ['人像 · 高清'] })
  await home()
  stage('enter the cabin from the station')
  await press('车厢生活')
  // The station button's accessible name also contains 同乘手记. Require
  // the passenger's Invite button in the same snapshot before tapping.
  stage('open the journal from the cabin')
  await press('同乘手记', { cockpit: true, together: ['邀请'] })
  stage('open the passenger exhibit from the journal')
  await press('打开手办展台')
  stage('check exhibit export and passenger controls')
  await find('保存手办透明图', { together: ['上一位乘客', '下一位乘客'] })
  await delay(1700)
  capture('23-exhibit')
  stage('save passenger PNG through DocumentsUI')
  await savePhoto(context, '保存手办透明图', 'png')
  stage('compare the passenger to their portrait')
  await press('立绘对照')
  await find('放大', { exact: true, together: ['立绘对照', '回正'] })
  await delay(1200)
  capture('23-art')
  await press('立绘对照')
  await press('放大', { exact: true })
  await delay(1200)
  capture('24-detail')
  await press('下一位乘客')
  await find('保存手办透明图', { together: ['回正'] })
  await delay(1400)
  capture('25-next')
  await press('返回上页')
  await find('打开手办展台')
}
