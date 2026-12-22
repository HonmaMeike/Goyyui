import { icon } from './icons.js'
import { $, text, show, setField } from './ui.js'
import { specialists, completeTeam, barrierCapacity } from './railRescue.js'

function face(person) {
  return `<span class="radioFace" aria-hidden="true" style="--column:${specialists.indexOf(person) * 50}%"></span>`
}
const color = (person) => '#' + person.color.toString(16).padStart(6, '0')
export function showPortrait(index) {
  const box = $('#portraitGallery')
  const n = (index + specialists.length) % specialists.length
  const person = specialists[n]
  if (!person) return
  box.dataset.index = n
  box.style.setProperty('--ink', color(person))
  if (!box.open) {
    box.innerHTML = `<div class="portraitPrint"></div>
      <section><button class="portraitClose" data-ui="fold" autofocus aria-label="收起立绘">${icon('close', 21)}</button>
        <div class="portraitData" aria-live="polite"></div>
        <div class="portraitNav">
          <button data-ui="before" aria-label="上一位">${icon('back', 20)}</button>
          <div>${specialists.map((p, i) => `<button data-ui="portrait-${i}" aria-label="${p.name}">${face(p)}</button>`).join('')}</div>
          <button data-ui="after" aria-label="下一位">${icon('arrow', 20)}</button>
        </div>
      </section>`
  }
  box.querySelector('.portraitPrint').innerHTML = face(person)
  box.querySelector('.portraitData').innerHTML = `<small>失联车队 · 0${n + 1} / 03</small>
    <h2>${person.name}<b>${person.role}</b></h2>
    <p class="portraitQuote">“${person.quote}”</p>
    <div class="portraitInfo"><b>${icon(person.icon, 18)}${person.device}</b>
      <p>${person.benefit}</p></div>
    <p class="portraitStage">${icon('radio', 16)}第 ${person.stage + 1} 程呼叫 · ${person.sockets.length} 个锁扣</p>`
  box
    .querySelectorAll('.portraitNav div button')
    .forEach((el, i) => el.setAttribute('aria-pressed', String(i === n)))
  if (!box.open) box.showModal()
}
export function radioControls() {
  return `<button id="radioBadge" data-act="radio" hidden>${icon('radio', 17)}车队电台<b></b><kbd>V</kbd></button>
    <button id="distress" data-act="cable" hidden aria-label="抛缆救援"></button>`
}
export function radioPanel(s) {
  const hint = completeTeam(s)
    ? s.beacon
      ? '三人都已归队。把火种送到曙光城，等电台里的最后一声呼叫。'
      : '三人都已归队。再带上火种，一起点亮曙光城。'
    : '同一局接回三人并抵达终点，可获得「重逢」车票。'
  return `<p class="rpTip">指针进绿区时按 <b>F</b> 或点「抛缆」，点亮全部锁扣。失手扣 0.65 秒，可再试。</p>
    <div class="radioFiles">${specialists
      .map((person) => {
        const rescued = s.escorts.includes(person.id),
          missed = !rescued && person.stage < s.stage
        const status = rescued
          ? '已归队'
          : missed
            ? '已失联'
            : person.stage === s.stage
              ? '本程呼叫'
              : '等待信号'
        return `<article class="${rescued ? 'rescued' : missed ? 'missed' : ''}" style="--ink:${color(person)}">
        <button data-ui="portrait-${specialists.indexOf(person)}" aria-label="查看${person.name}立绘" class="radioArt">${face(person)}<small>第 ${person.stage + 1} 程</small><span class="zoomHint">${icon('full', 14)}</span></button>
        <div class="radioBio">
          <div class="radioName"><b>${person.name}</b>${person.role}<strong>${rescued ? icon('check', 13) : ''}${status}</strong></div>
          <div class="radioDevice">${icon(person.icon, 16)}${person.device}</div><p>${person.benefit}</p>
        </div></article>`
      })
      .join('')}</div>
    <p class="radioHint">${icon('award', 16)}${hint}</p>`
}

// Only the needle uses frame-rate updates. Keep the same touch target from
// initial radio contact until the tow is complete, including between locks.
export class RadioDisplay {
  element = $('#distress')
  refresh(state, stop, barrier, armor = 0) {
    show('#radioBadge', stop)
    if (stop) text('#radioBadge b', state.escorts.length + '/3')
    show('#guardNum', barrier + armor > 0)
    text('#guardNum b', barrier + armor)
    setField($('#guardNum'), 'title', `随车防护 ${armor} · 护盾 ${barrier}/${barrierCapacity}`)
  }
  hide() {
    this.element.hidden = true
    this.displayed = null
  }
  show(call) {
    const { person, phase, latched, miss, inside, left, lockout, position } = call
    const el = this.element
    if (this.displayed !== call) {
      this.displayed = call
      this.tenths = null
      el.hidden = false
      el.style.setProperty('--ink', color(person))
      el.innerHTML = `${face(person)}<span class="signalBody">
        <span class="signalMeta"><b>${person.name}</b><span id="signalTitle"></span>
          <small id="signalTime"></small></span>
        <span id="signalLine" role="status"></span>
        <span id="signalGauge" aria-hidden="true"><i></i><b></b></span>
        </span><span class="signalAction">${icon('cable', 19)}<span id="signalVerb"></span><kbd>F</kbd></span>`
      this.band = $('#signalGauge i')
      this.needle = $('#signalGauge b')
      this.band.style.width = person.width * 100 + '%'
      this.last = ''
    }
    const aiming = phase === 'aim'
    if (aiming) {
      const t = Math.ceil(left * 10)
      if (t !== this.tenths) {
        this.tenths = t
        text('#signalTime', (t / 10).toFixed(1) + 's')
      }
      this.needle.style.left = position * 100 + '%'
    }
    const key = [phase, latched, !!lockout, miss, inside, left < 3].join('-')
    if (this.last === key) return
    this.last = key
    el.dataset.phase = phase
    el.classList.toggle('early', miss && aiming)
    el.classList.toggle('ready', inside)
    el.classList.toggle('urgent', left < 3 && aiming)
    show('#signalGauge', aiming)
    show('#signalTime', aiming)
    let title, line, verb
    if (aiming) {
      this.band.style.left = (person.sockets[latched] - person.width / 2) * 100 + '%'
      title = `锁扣 ${latched}/${person.sockets.length}`
      line = miss
        ? '偏了！扣 0.65 秒'
        : lockout
          ? '锁定！准备下一扣'
          : inside
            ? '现在抛缆！'
            : '等指针进入绿区'
      verb = lockout ? '收缆' : '抛缆'
    } else if (phase === 'approach') {
      title = '收到求援'
      line = person.hail
      verb = '接近'
    } else if (phase === 'transfer') {
      title = '锁扣已固定'
      line = '绞盘启动，正在接人…'
      verb = '牵引'
    } else if (phase === 'aboard') {
      title = person.device + '上线'
      line = person.reply
      verb = '归队'
    } else {
      title = '信号中断'
      line = '车辆掉队了，继续前进。'
      verb = '失联'
    }
    text('#signalTitle', title)
    text('#signalLine', line)
    text('#signalVerb', verb)
  }
}
