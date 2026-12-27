import { icon } from './icons.js'
import { audio } from './audio.js'
export const $ = (sel) => document.querySelector(sel)
// Suppress duplicate HUD mutations. WebView dispatches accessibility
// changes for some repeated writes even when nothing visibly changed.
export function setField(el, name, value) {
  if (el[name] !== value) el[name] = value
}
export function setAttr(el, name, value) {
  if (el.getAttribute(name) !== value) el.setAttribute(name, value)
}
export const text = (sel, t) => {
  let e = $(sel)
  if (e && e.textContent !== String(t)) e.textContent = t
}
export const show = (sel, v) => {
  let e = $(sel)
  if (e) setField(e, 'hidden', !v)
}
export function meter(sel, v) {
  $(sel).style.transform = `scaleX(${Math.min(1, Math.max(0, v))})`
}
export function notice(message, duration = 2300) {
  const n = $('#notice')
  n.innerHTML = message
  n.classList.remove('pop')
  void n.offsetWidth
  n.classList.add('pop')
  clearTimeout(n.timer)
  n.timer = setTimeout(() => n.classList.remove('pop'), duration)
}
export function harm() {
  const h = $('#harm')
  h.classList.remove('flash')
  void h.offsetWidth
  h.classList.add('flash')
}
export function makeAction(name, key, symbol, caption, sub = '') {
  return `<button class="action" data-act="${name}" aria-label="${caption}">
    <i class="cool"></i>${icon(symbol, 26)}
    <span><b>${caption}</b>${sub ? `<small>${sub}</small>` : ''}</span>
    ${key ? `<kbd>${key}</kbd>` : ''}<em></em></button>`
}
export function cooldown(act, remaining, total) {
  let b = $(`[data-act="${act}"]`)
  if (!b) return
  const h = Math.max(0, remaining) / total
  b.querySelector('.cool').style.transform = 'scaleY(' + h + ')'
  setField(b.querySelector('em'), 'textContent', h > 0 ? Math.ceil(remaining) + 's' : '')
  b.classList.toggle('cooling', h > 0)
}
export function makeMark(label, cls, act) {
  let el = document.createElement(act ? 'button' : 'div')
  el.className = 'mark ' + cls
  el.innerHTML = label
  if (act) el.dataset.act = act
  $('#marks').append(el)
  return el
}
export function floatText(x, y, label, color = '#fff', big = false) {
  const box = $('#numbers')
  if (box.childElementCount > 38) box.firstChild.remove()
  const el = document.createElement('b')
  el.textContent = label
  el.className = 'number' + (big ? ' big' : '')
  el.style.cssText = `left:${x}px;top:${y}px;color:${color}`
  box.appendChild(el)
  el.onanimationend = () => el.remove()
}
export function choices(options) {
  return `<div class="choices">${options.map((x, i) => `<button data-ui="choice-${i}" class="option">${icon(x.icon, 30)}<div><b>${x.name}</b><span>${x.desc}</span></div><kbd aria-hidden="true">${i + 1}</kbd>${icon('arrow', 18)}</button>`).join('')}</div>`
}
export function tools() {
  const ico = (key, name, label) =>
    `<button class="tool" title="${label}" aria-label="${label}" data-ui="${key}">${icon(name, 21)}</button>`
  const common =
    ico('sound', audio.on ? 'sound' : 'mute', audio.on ? '关闭声音' : '开启声音') +
    (document.fullscreenEnabled
      ? ico(
          'full',
          document.fullscreenElement ? 'restore' : 'full',
          document.fullscreenElement ? '退出全屏' : '全屏',
        )
      : '')
  $('.mast .tools').innerHTML =
    `<button class="tool updateEntry" title="检查更新" aria-label="检查更新" data-ui="updates">${icon('exportFile', 19)}<span>更新</span></button>` +
    ico('mix', 'note', '列车电台与音量') +
    common +
    ico('settings', 'settings', '设置')
  $('#corner').innerHTML = common + ico('pause', 'pause', '暂停游戏')
}
