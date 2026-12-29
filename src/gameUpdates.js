import { version } from '../package.json'
import { $ } from './ui.js'
import { btn, escapeText } from './home.js'
import { icon } from './icons.js'
import { browserStorage, downloadSave } from './saves.js'
import {
  preferences,
  savePreferences,
  shouldCheck,
  latestAPI,
  webRelease,
  versionCode,
  releaseSummary,
  releasesPage,
} from './releaseInfo.js'

const app = window.RailUpdates
const storeBuild = app?.store?.() === true
const storage = browserStorage()
const pref = preferences(storage)
const states = {
  idle: '检查正式版本',
  checking: '正在连接 GitHub…',
  current: '已是最新版本',
  missing: '新版附件尚未就绪',
  available: '发现新版本',
  downloading: '正在下载更新',
  verifying: '正在校验安装包…',
  ready: '安装包已校验',
  cancelled: '下载已取消',
  discarded: '已移除下载的安装包',
  error: '暂时无法更新',
}
const errors = {
  offline: '无法连接 GitHub，请检查网络或稍后重试。游戏仍可离线运行。',
  limit: 'GitHub 暂时限制了请求次数，请稍后再试。',
  invalid: '未能确认正式版本，请稍后重试或查看发布页。',
  verify: '文件、包名、版本或签名校验未通过。已丢弃安装包，请重新检查更新。',
  space: '存储空间不足，请清理空间后重试。',
  install: '未能打开系统安装界面，请检查安装权限或前往发布页。',
  preview: '此为独立预览包。如需使用正式版，请先导出进度，再到发布页下载。',
}
let status = { state: 'idle' }
let saved = true
let warnSave = false
let progress
let backupFailed = false
const mb = (bytes) => (bytes / 1048576).toFixed(1) + ' MB'
const percent = () => Math.min(100, Math.floor((100 * (status.received || 0)) / (status.size || 1)))
function details() {
  const { state, version: latest, size, notes, error, permission } = status
  const lines = releaseSummary(notes)
  let action = '',
    tip = ''
  if (state === 'available') {
    action = btn('update-download', app ? '下载更新 · ' + mb(size) : '下载离线包 · ' + mb(size), 'exportFile')
    tip = app
      ? '下载后会核对文件、包名、版本和签名。安装前还需你确认。'
      : '请先从车站存档页导出完整备份。解压新版后打开 Rail.html，必要时导入存档。'
  } else if (state === 'ready') {
    // Settings or a download can outlive the checkpoint seen on panel open.
    if (!warnSave && app && !progress.ready()) warnSave = true
    action = permission
      ? btn('update-install', '安装更新', 'check')
      : btn('update-allow', '允许此来源安装', 'gear')
    tip = permission
      ? '将交给安卓系统确认。直接覆盖安装可保留本机存档，请勿先卸载。'
      : '在安卓设置中允许《末日列车》安装应用，再返回这里点「安装更新」。'
    if (warnSave) {
      tip = backupFailed
        ? '未能导出备份。请留在游戏中，检查存储空间后重试。'
        : '尚未确认进度已保存，已暂停安装。请检查存储空间，或导出最近通过校验的进度。'
      action =
        btn('update-retry', '重试保存', 'reset') +
        btn('update-backup', '导出备份', 'exportFile', 'secondary')
    }
  } else if (state === 'downloading') {
    action = btn('update-cancel', '取消下载', 'close', 'secondary')
    tip = '可以返回游戏继续玩，下载完成后回到这里安装。'
  } else if (state === 'verifying') tip = '正在核对 SHA-256、包名、版本和签名。'
  else if (state === 'missing') tip = '请稍后重新检查。'
  else if (state === 'current')
    tip = latest === version ? '你已安装 GitHub 上的最新正式版。' : '当前版本比已发布的正式版更新，无需降级。'
  else if (state === 'error') tip = errors[error] || errors.offline
  const busy = ['checking', 'downloading', 'verifying'].includes(state)
  const showNotes =
    lines.length &&
    versionCode(latest) >= versionCode(version) &&
    ['current', 'available', 'ready'].includes(state)
  return `<div class="upStatus cxHero cxSignal" data-state="${state}" role="status">
    <small>${icon(busy ? 'reset' : state === 'error' ? 'help' : state === 'current' || state === 'ready' ? 'check' : 'exportFile', 18)} ${app ? '安卓' : '离线网页'} · 本机 v${version}</small>
    <b>${states[state]}</b>${latest ? '<span>正式版 v' + escapeText(latest) + '</span>' : ''}
    ${state === 'downloading' ? `<progress value="${percent()}" max="100"></progress><small>${progressText()}</small>` : ''}
  </div>
  ${tip ? `<p class="upTip">${escapeText(tip)}</p>` : ''}
  ${action ? `<div class="upMain${state === 'ready' && warnSave ? ' upActions' : ''}">${action}</div>` : ''}
  ${showNotes ? `<div class="upNews" tabindex="0" role="region" aria-label="更新说明"><b>本版更新</b><ul>${lines.map((line) => '<li>' + escapeText(line) + '</li>').join('')}</ul></div>` : ''}
  <button class="upAuto" data-ui="update-toggle" role="switch" aria-checked="${pref.enabled}">
     <span>启动时检查更新<small>每天最多一次，只提醒，不自动下载</small></span><i></i>
  </button>
  <p class="upPrivacy">${saved ? '仅向 GitHub 查询和下载，不上传存档。' : '本机无法保存设置，本次选择仅在当前会话生效。'}</p>
  <div class="upActions">
    ${state === 'ready' ? btn('update-discard', '移除下载', 'close', 'secondary') : !busy ? btn('update-check', state === 'error' ? '重试' : '重新检查', 'reset', 'secondary') : ''}
    ${btn('update-page', '发布页', 'journal', 'secondary')}
    ${btn('resume', '返回', 'back', 'secondary')}
  </div>`
}
const progressText = () => percent() + '%　' + mb(status.received || 0) + ' / ' + mb(status.size)
function redraw() {
  const newer = versionCode(pref.latest) > versionCode(version)
  $('.mast').classList.toggle('hasUpdate', newer)
  const view = $('#updatesBody')
  if (!view) return
  const last = document.activeElement?.dataset.ui
  const notesPosition = view.querySelector('.upNews')?.scrollTop
  view.innerHTML = details()
  const news = view.querySelector('.upNews')
  if (news && notesPosition) news.scrollTop = notesPosition
  const back = view.querySelector('[data-ui="resume"]')
  const same = [...view.querySelectorAll('button')].find((el) => el.dataset.ui === last)
  ;(same || back)?.focus({ preventScroll: true })
}
function change(data) {
  if (!Object.hasOwn(states, data.state)) return
  if (data.state === 'idle') {
    status = data
    redraw()
    if ($('#updatesBody') || shouldCheck(pref, Date.now())) check()
    return
  }
  const before = status.state
  if (data.state === 'downloading' && before === 'downloading') {
    status.received = data.received
    const bar = $('#updatesBody progress')
    if (bar) {
      bar.value = percent()
      bar.nextElementSibling.textContent = progressText()
    }
    return
  }
  status = ['current', 'missing', 'available', 'checking', 'error'].includes(data.state)
    ? data
    : { ...status, ...data }
  if (['available', 'current', 'missing', 'ready'].includes(data.state)) {
    if (versionCode(status.version) < 0) return change({ state: 'error', error: 'invalid' })
    pref.latest = status.version
    savePreferences(storage, pref)
  }
  redraw()
}
async function check() {
  if (['checking', 'downloading', 'verifying', 'ready'].includes(status.state)) return
  pref.checked = Date.now()
  savePreferences(storage, pref)
  change({ state: 'checking' })
  if (app) {
    try {
      app.check()
    } catch {
      change({ state: 'error', error: 'offline' })
    }
    return
  }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const response = await fetch(latestAPI, {
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    })
    if (response.status === 403 || response.status === 429) throw Error('limit')
    if (!response.ok) throw Error('offline')
    if (Number(response.headers.get('content-length')) > 524288) throw Error('invalid')
    const raw = await response.text()
    if (raw.length > 524288) throw Error('invalid')
    change(webRelease(JSON.parse(raw), version))
  } catch (e) {
    change({
      state: 'error',
      error:
        e.message === 'limit'
          ? 'limit'
          : e.message === 'invalid' || e instanceof SyntaxError
            ? 'invalid'
            : 'offline',
    })
  } finally {
    clearTimeout(timer)
  }
}
function openWeb(url) {
  const a = document.createElement('a')
  a.href = url
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  a.click()
}
export function bootUpdates() {
  if (storeBuild) return
  redraw()
  if (app) {
    window.railUpdate = (encoded) => {
      try {
        const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
        change(JSON.parse(new TextDecoder().decode(bytes)))
      } catch {
        change({ state: 'error', error: 'invalid' })
      }
    }
    if (app.restore()) {
      change({ state: 'verifying' })
      return
    }
  }
  if (shouldCheck(pref, Date.now())) check()
}
export function updatePanel(modal, saves) {
  if (storeBuild) {
    modal(
      'rail',
      '末日列车 / Google Play',
      '版本更新',
      `<div id="updatesBody"><header class="cxHero cxSignal"><small>Google Play</small><strong>本机 v${version}</strong></header><p>请通过 Google Play 管理应用更新。</p>${btn('resume', '返回', 'back', 'secondary')}</div>`,
      '',
      'updates',
    )
    $('#updatesBody [data-ui="resume"]').focus({ preventScroll: true })
    return
  }
  progress = saves
  warnSave = false
  backupFailed = false
  modal(
    'rail',
    '末日列车 / ' + (app ? '安卓' : '离线网页'),
    '版本更新',
    `<div id="updatesBody">${details()}</div>`,
    '',
    'updates',
  )
  $('#updatesBody [data-ui="resume"]').focus({ preventScroll: true })
  if (['idle', 'error', 'cancelled', 'discarded'].includes(status.state)) check()
}
export function updateAction(action) {
  if (storeBuild) return
  if (!$('#updatesBody')) return
  if (action === 'toggle') {
    pref.enabled = !pref.enabled
    saved = savePreferences(storage, pref)
    redraw()
    return
  }
  if (action === 'page') return app ? app.openPage() : openWeb(releasesPage)
  if (action === 'check') return check()
  if (action === 'download' && status.state === 'available') {
    if (!app) return openWeb(status.url)
    change({ state: 'downloading', received: 0 })
    return app.download()
  }
  if (action === 'cancel' && status.state === 'downloading') return app?.cancel()
  if (status.state !== 'ready' || !app) return
  if (action === 'discard') return app.discard()
  if (action === 'backup' && warnSave) {
    try {
      const raw = progress.backup()
      backupFailed = !raw
      if (raw) downloadSave({ game: 'rail.backup', serialize: () => raw })
    } catch {
      backupFailed = true
    }
    return redraw()
  }
  if (!['retry', 'allow', 'install'].includes(action)) return
  if (warnSave && action !== 'retry') return
  backupFailed = false
  warnSave = !progress.ready(action)
  if (warnSave || action === 'retry') return redraw()
  if (action === 'allow' && !status.permission) return app.allowInstall()
  if (action === 'install' && status.permission) return app.install()
}
