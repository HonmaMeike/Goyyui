import { audio } from './audio.js'
import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { portrait } from './fleetCards.js'
import { chassis, personBonus } from './fleetCatalog.js'
import { crewRating } from './crewPlan.js'
import { ArrivalStage, warmArrival } from './arrivalStage.js'

// Cosmetic preference only. A failed settings write must not affect recruitment.
const option = 'Goyyui-rail.ticket-show'
let preference
function playing() {
  if (preference === undefined) {
    try {
      preference = localStorage.getItem(option)
    } catch {
      preference = null
    }
  }
  return preference === null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : preference === '1'
}
function label(enabled) {
  return icon('play', 15) + '演出' + (enabled ? '开' : '关')
}
export function showSwitch() {
  const enabled = playing()
  return `<button type="button" data-f="ticketShow" class="arSwitch" aria-pressed="${enabled}" aria-label="招募演出">${label(enabled)}</button>`
}
export function switchShow(button) {
  preference = playing() ? '0' : '1'
  try {
    localStorage.setItem(option, preference)
  } catch {
    /* keep the session choice */
  }
  button.setAttribute('aria-pressed', String(playing()))
  button.innerHTML = label(playing())
  if (playing()) warmArrival()
}
export function warmShow() {
  if (playing()) warmArrival()
}

const gradeNames = ['晨光', '星辉', '日冕']
const hold = [1.64, 1.99, 2.55]
function burst(n) {
  let html = ''
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = 25 + ((i * 37) % 51)
    const dx = (r * Math.cos(a)).toFixed(2),
      dy = (r * Math.sin(a)).toFixed(2)
    html += `<i style="--dx:${dx}vmax;--dy:${dy}vmax;--j:${(i * 71) % 272}ms;--size:${4 + ((i * 7) % 15)}px"></i>`
  }
  return html
}

function billboard(s, entry, n, total) {
  const p = passengers[entry.id]
  const { best, score } = crewRating(s, p.id)
  const assignment = chassis[best.car].name + ' · ' + best.name
  const extra = p.rank === 2 ? '<i class="arWing"></i><i class="arWing"></i>' : ''
  return `<div class="arCrest" aria-hidden="true"><i></i><i></i><i></i></div>
    <div class="arPrint">${extra}
      <div class="arPicture">${portrait(p.id)}
        <b>${entry.first ? '新乘客' : '默契 +1'}</b>
      </div>
      <span class="arGrade">${p.grade}<small>${'✦'.repeat(p.rank + 1)}</small></span>
    </div>
    <div class="arName">
      <small>${gradeNames[p.rank]}车票　/　${p.line}${total > 1 ? '　' + (n + 1) + ' / ' + total : ''}</small>
      <h2>${p.name}<i>${p.job}</i></h2>
      <p>「${p.quote}」</p>
      <div class="arJob">
        <b>${icon('star', 17)}${p.talent}</b>　品阶加成 +${personBonus(p)}%
        <div><span>${assignment}</span><strong><small>效能</small> ${score}%</strong></div>
      </div>
    </div>`
}

// Everything below is presentation. The draw has already been saved, including
// pity, copies and tickets. Dismissing the show never rolls or grants a card.
export function playArrival(f, rows, opening = false) {
  if (!rows.length || f.modal?.kind !== 'results') return
  const top = Math.max(...rows.map((x) => passengers[x.id].rank))
  const ten = opening && rows.length > 1
  f.reel?.stop()
  if (!playing() || document.hidden) {
    if (!document.hidden) audio.fx(ten ? 'draw' : top === 2 ? 'rare' : top === 1 ? 'arrive' : 'ding')
    return
  }
  // Opening a batch leaves the ten cards sealed. "Reveal all" shows only the
  // top grade's highlights, with every card available in the actual results.
  const highlights = ten ? [] : rows.filter((x) => passengers[x.id].rank === top).slice(0, top === 2 ? 3 : 1)
  const veil = document.createElement('dialog')
  veil.id = 'arShow'
  veil.dataset.grade = String(top)
  veil.dataset.batch = String(ten)
  veil.setAttribute('aria-label', '星火号 · 进站检票')
  veil.innerHTML = `<div class="arViewport" aria-hidden="true"></div>
    <div class="arLight" aria-hidden="true"></div>
    <div class="arScarf" aria-hidden="true"></div>
    <div class="arFlash" aria-hidden="true"></div>
    <div class="arHead"><span>${icon('train', 25)}<b>星火号<small>中央车站</small></b></span>
      <button type="button" class="arSkip" autofocus>跳过 ${icon('speed', 17)}</button></div>
    <div class="arBanner" aria-hidden="true"><small>中央车站　·　特别班次</small><b>星火号即将进站</b></div>
    <div class="arHero" aria-live="polite"></div>
    <div class="arDust" aria-hidden="true"></div>
    <button class="arNext" type="button" hidden></button>`
  const controller = new AbortController()
  const on = (node, event, fn) => node.addEventListener(event, fn, { signal: controller.signal })
  const skip = veil.querySelector('.arSkip'),
    next = veil.querySelector('.arNext')
  const hero = veil.querySelector('.arHero'),
    motes = veil.querySelector('.arDust')
  const startHero = opening ? 2.04 : 0.53
  const punch = opening ? 1.22 : 0
  let stage,
    firstTime,
    index = -1,
    until,
    punched = false,
    stopped = false
  const focus = document.activeElement
  const stop = () => {
    if (stopped) return
    stopped = true
    controller.abort()
    audio.stopArrival()
    f.reel = null
    release()
    if (veil.open) veil.close()
    veil.remove()
    if (focus?.isConnected && f.box.open) focus.focus({ preventScroll: true })
  }
  function release() {
    stage?.dispose()
    stage = null
  }
  function light() {
    veil.classList.remove('arHit')
    void veil.offsetWidth
    veil.classList.add('arHit')
  }
  function advance(now) {
    if (++index >= highlights.length) return stop()
    release()
    const entry = highlights[index]
    const rank = passengers[entry.id].rank
    audio.arrival('reveal', rank)
    veil.dataset.phase = 'guest'
    hero.innerHTML = billboard(f.s, entry, index, highlights.length)
    motes.innerHTML = f.s.tempest.fx.sparks ? burst([18, 31, 50][rank]) : ''
    next.hidden = false
    next.textContent = index + 1 < highlights.length ? '下一位  ›' : '查看结果  ›'
    until = now + hold[rank] * 1000
    light()
  }
  function frame(now) {
    if (stopped) return
    if (!veil.open || document.hidden || f.closed || f.suspended) return stop()
    const t = (now - firstTime) / 1000
    if (index >= 0) {
      if (now >= until) advance(now)
      return
    }
    if (t >= punch && !punched) {
      punched = true
      veil.dataset.phase = 'stamp'
      if (ten) veil.querySelector('.arBanner b').textContent = '十张车票已送达'
      audio.arrival('punch', top)
      light()
    }
    if (t >= startHero) return advance(now)
    stage.draw(t)
  }
  try {
    f.hud.append(veil)
    veil.dataset.phase = 'track'
    stage = new ArrivalStage(f, veil.querySelector('.arViewport'), top, ten)
    stage.mount(f.s, opening)
    veil.showModal()
    stage.draw(0)
    firstTime = performance.now()
    if (opening) audio.arrival('departure', top)
    else frame(firstTime)
    const draw = () => {
      try {
        frame(performance.now())
      } catch {
        stop()
      }
    }
    f.reel = { draw, stop }
    on(veil, 'cancel', (e) => {
      e.preventDefault()
      stop()
    })
    on(veil, 'click', (e) => {
      e.stopPropagation()
      const now = performance.now()
      if (e.target.closest('.arSkip')) return stop()
      if (index >= 0) return advance(now)
      if (now - firstTime > 230) ten ? stop() : advance(now)
    })
    on(veil, 'keydown', (e) => {
      e.stopPropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        stop()
      }
    })
    on(document, 'visibilitychange', () => {
      if (document.hidden) stop()
    })
    on(window, 'pagehide', stop)
  } catch {
    // WebGL context loss and constrained WebViews still get the saved result.
    stop()
  }
}
