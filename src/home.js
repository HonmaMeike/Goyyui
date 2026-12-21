import { $ } from './ui.js'
import { icon } from './icons.js'
import { designs } from './mementos.js'

export const info = {
  rail: {
    title: '末日列车',
    chapter: '破晓岔路',
    opening: '开始游戏',
    book: '行车日志',
    intro: '穿过两处岔路，护送幸存者抵达曙光城。',
    resumeAt: '行驶中退出，续玩会回到本段发车前。',
    tips: [
      ['锈湾整备', '点物资与幸存者，或按 F 依次收取。点乘员面板或按 C 分配炮手、机修和电工。'],
      ['组装列车', '每站可加一节车厢。1 装机炮，2 装霜冻，3 强化主炮，4 维修。按回车发车。'],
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
export function collection(id, marks, newMarks) {
  const newOnly = !!newMarks
  if (newOnly && !newMarks.length) return ''
  const badges = designs[id].filter(([k]) => !newOnly || newMarks.includes(k))
  const title = '旅途车票'
  const top = newOnly ? '新获得' + title : title
  const hint = '每次抵达曙光城都能收下支线车票，火种委托另有一张。'
  if (newOnly)
    return `<div class="acquired">${top}${badges.map(([, sym, name]) => `<b>${icon(sym, 16)}${name}</b>`).join('')}</div>`
  return `<section class="collection">
    <div class="winline"><b>${title}</b><span>${marks.length} / ${badges.length}</span></div>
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
export function home(slot) {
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
        <div class="genre">${icon('train', 23)}<i></i>${a.chapter}</div>
        <h1>${a.title}</h1>
        <p class="pitch">${a.intro}</p>
        <div class="calls">
          <button class="launch" data-ui="start-${id}" aria-label="${label} · ${a.title}">${icon('play', 18)}${label}</button>
          <div class="sideCalls">
            <button class="guide" data-ui="help-${id}" aria-label="${a.title}操作指南">${icon('pad', 21)}<span>操作指南</span></button>
            <button class="guide" data-ui="log-${id}" aria-label="${a.title}存档" title="${a.book}">${icon('journal', 19)}<span>存档</span></button>
          </div>
        </div>
        ${status}
      </div>
    </section>`
}
