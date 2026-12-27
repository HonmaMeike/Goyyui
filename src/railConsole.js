import { version } from '../package.json'
import { audio } from './audio.js'
import { icon } from './icons.js'
import { countCrew } from './fleetState.js'
import { pictureSettings, changeDetail, deviceDetail } from './graphics.js'
import { liveryControls, selectLivery } from './livery.js'
import { effectOptions } from './cataclysm/preferences.js'
import { effectKeys } from './cataclysm/records.js'
import { action, code } from './fleetPanels.js'
import { settingsEntry, noticeSheet } from './fleetSupplyUI.js'
import { pilotPanel, editPilot } from './fleetPilotUI.js'

export const consolePages = new Set([
  'settings',
  'pilot',
  'notice',
  'privacy',
  'mix',
  'help',
  'log',
  'updates',
  'pause',
  'confirm',
  'import',
  'new',
  'tactics',
  'idle',
  'reset',
])

const open = (key, label, symbol, text = '', id = '') =>
  `<button data-f="${key}" ${id ? code(id) : ''}>${icon(symbol, 23)}<span>${label}${text ? `<small>${text}</small>` : ''}</span>${icon('arrow', 16)}</button>`

export function settings(s, slot, issue, view, station = false) {
  const warn = issue || slot.message
  const safe = !issue && !slot.protected && !slot.localOnly && slot.status !== 'conflict'
  const levels = audio.mix
  return `<div class="fSettings fScroll">
    <section class="cxControls">
      <header class="cxHero"><small>${icon('tune', 17)} 星火号 · ${station ? '整备中' : '已暂停'}</small>
        <strong>车长控制室</strong>
        <span>末日列车　v${version}</span>
      </header>
      <div class="cxAudio">
        <button data-ui="mix">${icon('note', 24)}<span>列车电台与音量<small>音乐 ${levels.music}%　音效 ${levels.effects}%</small></span>${icon('arrow', 17)}</button>
        ${action('sound', audio.on ? '声音开' : '声音关', audio.on ? 'sound' : 'mute', '', `aria-pressed="${audio.on}"`)}
      </div>
      ${liveryControls()}
      ${pictureSettings(view)}
      ${view.pictureWarning ? `<p class="fWarn" role="status">${view.pictureWarning}</p>` : ''}
      ${effectOptions(s)}
    </section>
    <section class="cxRecords">
      <header><strong>${icon('save', 19)} 本机存档</strong><span data-safe="${safe}">${safe ? '自动保存' : '仅暂存'}</span></header>
      <div class="cxStats">
        <span>最高通关<b>${s.best}</b></span>
        <span>累计胜场<b>${s.wins}</b></span>
        <span>乘客<b>${countCrew(s)}<small> / 80</small></b></span>
      </div>
      ${warn ? `<p class="fWarn" role="status">${warn}</p>` : ''}
      ${
        station
          ? `<div class="cxLinks">${open('log', '行车日志', 'journal', '完整备份、导入存档与纪念车票')}</div>`
          : `<div class="cxFiles">${action('export', '导出列车', 'exportFile')}${action('import', '导入列车', 'importFile', '', '', !slot.playable || slot.status === 'conflict')}</div>
        <p>仅含列车和行程。换设备请在车站的行车日志做完整备份。</p>`
      }
      <div class="cxLinks">
        ${open('pilot', '智能值守', 'pilot', s.pilot.on ? '已开启' : '已关闭')}
        ${open('pilot', '作战分析', 'pulse', '离线战报', 'report')}
        ${station ? '' : open('netMap', '铁路行程', 'route') + open('htBoard', '指定敌车', 'shot') + open('supply', '物资仓', 'chest', '', 'daily')}
        ${open('help', '玩法说明', 'help')}
        ${open('updates', '检查更新', 'exportFile')}
        ${document.fullscreenEnabled ? open('full', '全屏切换', 'full') : ''}
        ${station ? open('notice', '关于与隐私', 'shield', '隐私政策与许可') : settingsEntry()}
        <button data-ui="reset-open">${icon('reset', 20)}<span>重置存档</span>${icon('arrow', 16)}</button>
      </div>
    </section>
  </div>
  <footer class="cxFinish">
    ${station ? '' : action('home', '返回车站', 'home')}
    ${action('close', station ? '返回车站' : '返回列车', 'play', 'fGold')}
  </footer>`
}

// The station has no battle or HUD. Share policy edits while keeping
// its renderer and its offline clock intact.
export function stationConsole(getDepot, show) {
  let position
  let page = 'settings'
  let tab = 'tactics'
  let detail = deviceDetail()
  let pictureWarning = ''
  const sheet = document.querySelector('#sheet')
  const remember = () => ({
    at: sheet.querySelector('.fScroll')?.scrollTop ?? sheet.scrollTop,
    focus: document.activeElement?.dataset.ui,
  })
  function draw(old) {
    const { s, slot } = getDepot()
    const issue = page === 'pilot' && slot.message ? `<p class="fWarn" role="status">${slot.message}</p>` : ''
    const body =
      page === 'pilot'
        ? pilotPanel(s, { tab, station: true })
        : page === 'notice'
          ? noticeSheet()
          : settings(s, slot, '', { detail, powerSave: s.pilot.eco, pictureWarning }, true)
    const heading = { settings: '设置与存档', pilot: '智能值守', notice: '关于与隐私' }[page]
    const back =
      page === 'settings'
        ? ''
        : `<button class="fCircle" data-ui="resume" aria-label="返回上页">${icon('back')}</button>`
    show(
      'rail',
      '末日列车',
      heading,
      `<header class="cxBar">${back}<strong>${heading}</strong><button class="fCircle" data-ui="console-exit" aria-label="关闭">${icon('close')}</button></header>${issue}${body}`,
      '',
      page,
    )
    for (const b of sheet.querySelectorAll('button[data-f]'))
      b.dataset.ui = 'console-' + b.dataset.f + (b.dataset.id ? '-' + b.dataset.id : '')
    const scroll = sheet.querySelector('.fScroll') || sheet
    if (old) scroll.scrollTop = old.at
    const selected = [...sheet.querySelectorAll('button')].find((b) => b.dataset.ui === old?.focus)
    ;(selected || sheet.querySelector('.cxBar button')).focus({ preventScroll: true })
  }
  draw()
  return {
    back() {
      page = 'settings'
      draw(position)
    },
    remember() {
      position = remember()
    },
    command(key, id, ui) {
      const depot = getDepot()
      const old = remember()
      if (key === 'close' || key === 'back') return ui('resume')
      if (key === 'full') return ui('full')
      if (['log', 'help', 'updates', 'pilot', 'notice'].includes(key)) {
        position = old
        if (key === 'log' || key === 'help') return ui(key + '-rail')
        if (key === 'updates') return ui(key)
        page = key
        tab = id || 'tactics'
        return draw()
      }
      if (key === 'pilotTab') {
        tab = id
        return draw({ ...old, at: 0 })
      }
      if (key === 'livery') return selectLivery(id)
      if (key === 'sound') ui('sound')
      else if (key === 'picture') {
        const saved = changeDetail(depot.world, id)
        depot.invalidate()
        pictureWarning = saved ? '' : '已临时应用画质，设备无法保存偏好。'
        detail = id
      } else {
        depot.settleForEdit()
        const s = depot.s
        if (key === 'motion' && effectKeys.includes(id)) s.tempest.fx[id] = !s.tempest.fx[id]
        else if (page !== 'pilot' || !editPilot(s, tab, key, id)) return
        depot.persist('设置已更新')
      }
      draw(old)
    },
  }
}
