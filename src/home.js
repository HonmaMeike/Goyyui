import { $ } from './ui.js'
import { icon } from './icons.js'
import { designs } from './mementos.js'
import { specialists } from './railRescue.js'
import { portrait } from './fleetCards.js'

export const info = {
  rail: {
    title: '末日列车',
    chapter: '失联车队',
    opening: '主线闯关',
    book: '行车日志',
    intro: '循着最后的电波，把失联的队友带回曙光城。',
    resumeAt: '行驶中退出，续玩会回到本段发车前。',
    tips: [
      ['锈湾整备', '点物资与幸存者，或按 F 依次收取。点乘员面板或按 C 分配炮手、机修和电工。'],
      ['组装列车', '每站可加一节车厢。1 装机炮，2 装霜冻，3 强化主炮，4 维修。按回车发车。'],
      [
        '抛缆救援',
        '第 1、2、4 程有求援信号。指针进入绿区时按 F 或点抛缆，每次点亮一扣。整备时按 V 查看车队电台。',
      ],
      ['岔路抉择', '点站名或按 M 查看路线。去冰湖能增援电工，去熔炉能强化主炮。每条支线都有不同奖励。'],
      ['沿途火力', '按住敌人瞄准连射，直瞄威力更高。按住空格或「自动炮击」锁定近敌。点黄箱捡废铁。'],
      ['冲过夜幕', 'W 提速或 Q 震荡都能避开落弹。电弧炮充满后按 E，留到铁脊巨兽蓄力时打断它。'],
      ['火种委托', '最后一站可按 R 挑战火种护送。迎战更强的巨兽，抵达曙光城，点亮万家灯火。'],
    ],
  },
}
export function escapeText(value) {
  const chars = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
  return String(value).replace(/[&<>"']/g, (c) => chars[c])
}
export function howto(id) {
  return `<div class="tiplist">${info[id].tips.map(([t, d], i) => `<article><i>0${i + 1}</i><div><b>${t}</b><p>${d}</p></div></article>`).join('')}</div>`
}
export const btn = (act, label, symbol = 'play', cls = 'primary') =>
  `<button class="${cls}" data-ui="${act}">${icon(symbol, 18)}${escapeText(label)}</button>`
export function statsRow(stats) {
  return `<div class="result">${stats.map(([key, value]) => `<div><b>${escapeText(value)}</b>${escapeText(key)}</div>`).join('')}</div>`
}
export function saveStatus(message, success = false) {
  return message
    ? `<p class="saveStatus${success ? ' confirmed' : ''}" role="status">${icon(success ? 'check' : 'help', 16)}${escapeText(message)}</p>`
    : ''
}
export function savedRun(value, headline = '上次进度') {
  if (!value.run) return ''
  const when = new Date(value.at)
  const date = Number.isFinite(when.valueOf())
    ? when.toLocaleString('zh-CN', {
        month: 'numeric',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
    : ''
  return `<div class="savedRun">
  <div class="stamp">${icon('save', 15)} ${headline}<time>${date}</time></div>
  <strong>${escapeText(value.run.label)}</strong><p>${escapeText(value.run.detail)}</p></div>`
}
export function photoButton(won = false) {
  return `<button data-ui="photo" class="photoButton${won ? ' winning' : ''}">${won ? '<img alt="">' : ''}<span>${icon('photo', 16)}查看合影</span></button>`
}
export function collection(id, marks, newMarks) {
  const newOnly = !!newMarks
  if (newOnly && !newMarks.length) return ''
  const badges = designs[id].filter(([k]) => !newOnly || newMarks.includes(k))
  const title = '旅途车票'
  const top = newOnly ? '新获得' + title : title
  const hint = '抵达曙光城时可获得支线、火种和重逢车票。点选车票查看条件。'
  if (newOnly)
    return `<div class="acquired">${top}${badges.map(([, sym, name]) => `<b>${icon(sym, 16)}${name}</b>`).join('')}</div>`
  return `<section class="collection">
    <div class="winline"><b>${title}</b>${marks.includes('reunion') ? photoButton() : ''}<span>${marks.length} / ${badges.length}</span></div>
    <div class="markRow">${badges.map(([k, sym, name], i) => `<button class="token ${marks.includes(k) ? 'earned' : ''}" aria-label="${name} · ${marks.includes(k) ? '已获得' : '未获得'}" data-ui="inspect-${i}" aria-pressed="false">${icon(sym, 21)}${name}</button>`).join('')}</div>
    <p id="markHint" data-hint="${hint}" aria-live="polite">${hint}</p></section>`
}
export function inspectMark(id, n) {
  const hint = $('#markHint')
  const b = $(`[data-ui="inspect-${n}"]`)
  if (!hint || !b) return
  const open = b.getAttribute('aria-pressed') !== 'true'
  for (const mark of document.querySelectorAll('.token'))
    mark.setAttribute('aria-pressed', String(open && mark === b))
  hint.textContent = open ? designs[id][n][3] : hint.dataset.hint
}
export function logPage(id, slot, notice = '') {
  const entry = info[id],
    { value } = slot
  const win = value.lastWin
  const latest = win
    ? `<div class="winline">${icon('award', 18)}<b>${escapeText(win.title)}</b><span>共通关 ${value.wins} 次</span></div>${statsRow(win.stats)}`
    : ''
  const hasData = !!(value.run || win)
  const content =
    saveStatus(slot.message || notice, !slot.message && notice === '存档已导入。') +
    savedRun(value, slot.localOnly || slot.status === 'conflict' ? '本次进度' : '本地自动存档') +
    latest +
    collection(id, value.marks) +
    `<p class="copy bookTip">${entry.resumeAt}换设备或版本前请先导出。</p>`
  const controls =
    (!slot.playable
      ? ''
      : (value.run ? btn('start-' + id, '继续游戏') : btn('start-' + id, entry.opening)) +
        `<div class="dialogRow">${hasData ? btn('export-' + id, '导出存档', 'exportFile', 'secondary') : ''}${btn('import-' + id, '导入存档', 'importFile', 'secondary')}</div>` +
        (value.run ? btn('new-' + id, '另开新局', 'reset', 'inline') : '')) +
    btn('resume', '返回', 'back', 'inline')
  return [content, controls]
}
export function startText(slot) {
  return slot.value.run ? '继续游戏' : slot.value.lastWin ? '再玩一局' : info[slot.game].opening
}
export function home(slot, best = 0, fleet) {
  const id = slot.game,
    a = info[id],
    { run, wins } = slot.value
  const label = startText(slot)
  const detail = run ? escapeText(run.label) : wins ? '已通关 ' + wins + ' 次' : ''
  const status = detail
    ? `<div class="lastPlace">${icon(run ? 'save' : 'award', 16)}<span>${detail}</span></div>`
    : ''
  $('#covers').innerHTML = `<section class="cover ${id}" data-id="${id}" aria-label="${a.title}">
      <div class="art"></div><div class="motes" aria-hidden="true">${Array.from({ length: 32 }, (_, j) => `<i style="--x:${(j * 97.7) % 100}%;--y:${(j * 24.4) % 100}%;--s:${1.5 + (j % 5)}px;--d:${6 + (j % 9)}s;--w:${-j * 1.4}s"></i>`).join('')}</div>
      <div class="intro">
        <div class="genre">${icon('train', 23)}<i></i>失联车队
          <div class="homeCast" role="group" aria-label="车队立绘">${faceLinks(false)}</div>
        </div>
        <h1>${a.title}</h1>
        <p class="pitch">向曙光城进发，带每一位乘客回家。</p>
        <button class="fleetLink" data-ui="fleet">
        <span class="fleetLineup">${[8, 64, 79].map((id) => portrait(id)).join('')}</span>
        <span><b>星火远征</b><small>${fleet ? `${fleet.pilot?.on ? '值守中' : '挂机中'} · 机车 Lv.${fleet.cars[0].lv} · 第 ${fleet.stage} 关` : '移动堡垒 · 智能值守'}</small></span>${icon('arrow', 25)}</button>
        <div class="calls">
          <button class="launch" data-ui="start-${id}" aria-label="${label} · ${a.title}">${icon('play', 18)}${label}</button>
          <div class="sideCalls">
            <button class="guide" data-ui="help-${id}" aria-label="${a.title}操作指南">${icon('pad', 21)}<span>操作指南</span></button>
            <button class="guide" data-ui="log-${id}" aria-label="${a.title}存档" title="${a.book}">${icon('journal', 19)}<span>存档</span></button>
          </div>
        </div>
        ${status}
      </div>
      <button class="rushLink" data-ui="sprint" aria-label="60 秒急援 · 计时挑战">
        ${icon('timer', 25)}<span><b>60 秒急援</b><small>${best ? '最高 ' + best + ' 分' : '独立挑战'}</small></span>${icon('arrow', 18)}
      </button>
    </section>`
}

function faceLinks(caption) {
  return specialists
    .map(
      (
        { name, sockets },
        i,
      ) => `<button data-ui="portrait-${i}" aria-label="查看${name}立绘" aria-haspopup="dialog" title="查看${name}立绘">
    <span class="radioFace" style="--column:${i * 50}%"></span>${caption ? `<b>${name} · ${sockets.length} 扣</b>` : ''}</button>`,
    )
    .join('')
}
export function sprintBrief(best) {
  return `<div class="rushCrew">${faceLinks(true)}</div>
    <p class="copy rushDesc">守住列车 60 秒，接回三位队友。全员归队且没有失手，就能拿到 S 级评价。</p>
    <div class="rushInstructions"><p>${icon('shot', 18)}<span>按住空格或「自动炮击」开火。用震荡波或提速拦截落弹，点补给箱修复 8 点车体。</span></p>
    <p>${icon('cable', 18)}<span>指针进绿区时按 F 或点「抛缆」。救人得 1000 分，越快越高。击退敌人得 10 分，补给得 30 分。</span></p></div>
    <p class="rushBest">${best ? '最高 ' + best + ' 分 · ' : ''}独立计分，保留主线存档</p>`
}
export function sprintSummary(report, record, fresh) {
  const { survived, rank, score, count, errors, kills, boxes } = report
  const best = (record.storage ? '本机最高 ' : '本次最高 ') + record.best + ' 分'
  return `<div class="rushResult">
    <strong>${rank}</strong><div><b>${score} 分</b><span>${fresh ? '新纪录 · ' : ''}${survived ? best : '未抵达电台，本次不计纪录'}</span></div></div>
    ${statsRow([
      ['归队', count + '/3'],
      ['击退', kills],
      ['失手', errors],
    ])}
    <p class="copy">${survived ? (rank === 'S' ? '全员归队，六扣全中！海岸电台已收到你的呼叫。' : '接回三人且全程抛缆零失误，就能获得 S 级。') : '按住自动炮击，用震荡波清理近敌。每个补给箱能修复 8 点车体。'}</p>
    <p class="rushBest">救援 ${score - kills * 10 - boxes * 30} · 击退 ${kills * 10} · 补给 ${boxes * 30}</p>`
}
