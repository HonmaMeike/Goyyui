import { lesson, lessons, steps } from './lessons.js'
import { carLimit } from './fleetProgress.js'
import { carPrice } from './fleetState.js'
import { audio } from './audio.js'

const preference = 'goyyui.rail.guide'
const clamp = (min, max, x) => Math.max(min, Math.min(max, x))
const hand = `<svg class="coachHand" aria-hidden="true" viewBox="0 0 56 64">
 <g stroke="#6b3017" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
  <path fill="#fffdf4" d="M17 33V8a5 5 0 0 1 10 0v13c2-5 9-4 10 1 3-3 8-2 9 3 5-2 8 1 8 6l-1 9-6 13-24 1-16-18c-4-6 1-11 6-8z"/>
  <path fill="#ffbd3b" d="M19 51h30v10H19z"/><path fill="none" d="M27 18v8m10-5v7m9-4v6M9 8l-5-3m6 13-6 2M34 9l5-5"/>
 </g></svg>`

// On compact screens a station drawer can sit immediately below the row of
// settings. Use the nearest empty strip instead of parking on a paid button.
function stationGap(station, x, y, w, h) {
  const controls = Array.from(station.querySelectorAll('button[data-ui]'))
    .filter((button) => getComputedStyle(button).visibility !== 'hidden')
    .map((button) => button.getBoundingClientRect())
    .filter((r) => r.width && r.height && r.right > 0 && r.left < innerWidth)
  function room(left, top) {
    return controls.every((r) => r.bottom <= top || r.top >= top + h || r.right <= left || r.left >= left + w)
  }
  if (room(x, y)) return [x, y]
  const offsets = (values) => values.sort((a, b) => Math.abs(a) - Math.abs(b))
  const candidates = (axis, start, end, extent, max) =>
    offsets(
      Array.from(
        new Set([0, ...controls.flatMap((r) => [r[start] - extent - 2 - axis, r[end] + 2 - axis])]),
      ).filter((delta) => axis + delta >= 3 && axis + delta + extent <= max - 3),
    )
  const dx = candidates(x, 'left', 'right', w, innerWidth)
  for (const dy of candidates(y, 'top', 'bottom', h, innerHeight)) {
    for (const delta of dx) if (room(x + delta, y + dy)) return [x + delta, y + dy]
  }
  return null
}

// Local reading position only. An import never changes the train to match a
// tutorial. A progress reset starts a new epoch even in a second WebView.
export class Coach {
  constructor(slot, view, openBook) {
    this.view = view
    this.slot = slot
    this.openBook = openBook
    this.step = 'off'
    this.layer = document.createElement('aside')
    this.layer.className = 'coachLayer'
    this.layer.setAttribute('aria-label', '汐月的新手引导')
    this.layer.innerHTML = `<div class="coachRing" aria-hidden="true">${hand}</div>
      <button class="coachResume" type="button" data-guide-act="expand" aria-label="继续引导" hidden>继续引导</button><div class="coachCard"><div class="coachFace" aria-hidden="true"></div>
      <div class="coachSay" role="status"><header></header><p></p></div><div class="coachBtns"></div></div>`
    this.ring = this.layer.firstElementChild
    this.resume = this.layer.querySelector('.coachResume')
    this.card = this.layer.lastElementChild
    this.title = this.card.querySelector('header')
    this.line = this.card.querySelector('p')
    this.buttons = this.card.lastElementChild
    const dirty = () => {
      this.due = 0
      this.moved = true
    }
    window.addEventListener('resize', dirty)
    window.visualViewport?.addEventListener('resize', dirty)
    document.addEventListener('animationend', (e) => {
      if (e.target.matches('#fModal, .st-drawer, .fShell')) dirty()
    })
    document.addEventListener('scroll', dirty, true)
    document.fonts.ready.then(dirty)
    this.layer.addEventListener('click', (e) => {
      const key = e.target.closest('[data-guide-act]')?.dataset.guideAct
      if (!key) return
      e.stopPropagation()
      this.action(key)
    })
    document.addEventListener('click', (e) => {
      if (this.step === 'off') return
      const button = e.target.closest('[data-f="skill"]')
      if (button && this.step === button.dataset.id && view().current?.battle?.cool[this.step] > 0)
        this.move(this.step === 'pulse' ? 'repair' : 'auto')
      this.due = 0
    })
  }
  station(d) {
    if (this.epoch !== this.slot.epoch || !this.loaded) {
      this.epoch = this.slot.epoch
      this.loaded = true
      this.initial = d.s.cars[0].lv
      this.folded = false
      this.step = this.slot.value.run ? 'off' : 'train'
      try {
        const old = JSON.parse(this.slot.storage?.getItem(preference))
        if (
          old?.epoch === this.epoch &&
          steps.includes(old.step) &&
          Number.isSafeInteger(old.initial) &&
          old.initial > 0
        ) {
          this.step = old.step
          this.initial = old.initial
          this.folded = old.folded === true
        }
      } catch {
        /* A storage-restricted page still has session guidance. */
      }
    }
    if (this.slot.message) this.step = 'off'
    else if (this.step === 'train') this.save()
    if (this.step === 'train' && this.slot.value.run && d.s.cars[0].lv > this.initial) this.move('leave')
    if (this.step === 'mount') this.move('gun')
    if (this.step === 'auto' || this.step === 'repair') this.move('route')
    if (this.step === 'off') this.hide()
    if (this.step === 'off' && d.guided) {
      d.guided = false
      d.refresh()
    }
    this.due = 0
  }
  begin(d, step = 'train') {
    if (!lessons.some(([id]) => step === id)) return
    this.initial = d.s.cars[0].lv
    this.folded = false
    if (step === 'train') d.guide()
    else {
      d.guided = false
      d.sheet = ''
      d.choose(0)
    }
    this.move(step)
    this.tick(0)
    this.target?.focus({ preventScroll: true })
  }
  move(step) {
    this.step = step
    this.due = 0
    this.visited = ''
    this.awake = false
    this.save()
    if (step === 'off') this.hide()
  }
  save() {
    try {
      this.slot.storage?.setItem(
        preference,
        JSON.stringify({ epoch: this.epoch, step: this.step, initial: this.initial, folded: this.folded }),
      )
    } catch {
      /* Optional reading position. Never overwrite the game save. */
    }
  }
  action(key) {
    const { depot: d, current: f } = this.view()
    if (key === 'fold' || key === 'expand') {
      this.folded = key === 'fold'
      this.awake = !this.folded
      this.moved = true
      this.save()
      this.tick(0)
      if (this.folded) this.resume.focus({ preventScroll: true })
      else this.target?.focus({ preventScroll: true })
      return
    }
    if (key === 'menu' && d) return this.openBook()
    if (key !== 'skip' && (key !== 'next' || !this.tip?.next)) return
    if (d?.guided) {
      d.guided = false
      d.refresh()
    }
    audio.fx('tap')
    if (key === 'skip') return this.move('off')
    const to = this.tip.next
    this.move(to)
    // Acknowledge a preview without pressing any underlying accept button.
    if (to !== 'mount' && f?.modal && ['route', 'crewPlan', 'gun', 'results'].includes(f.modal.kind)) f.back()
    if (to === 'leave' && d?.sheet === 'work') d.act('close')
    this.tick(0)
    if (this.target?.matches('button:enabled')) this.target.focus({ preventScroll: true })
  }
  track(d, f) {
    const name = f?.modal?.kind
    if (this.visited && name !== this.visited && !name) {
      const next = { route: 'draw', results: 'crew', crewPlan: 'gun', gun: 'map' }[this.visited]
      if (next) this.move(next)
    }
    if (d && this.step === 'train' && !d.sheet) {
      const c = d.s.cars[0]
      if (c.lv > this.initial || c.lv >= carLimit(d.s, c) || d.s.coins < carPrice(c)) this.move('leave')
    }
    if (d?.sheet === 'tide' && this.step === 'tide') this.move('boss')
    if (f?.arena && this.step === 'boss') this.move('done')
    if (!f?.fleet || f.arena) return
    if (this.step === 'map' && name === 'netWorld') this.move('tide')
    if (
      f.page === 'fight' &&
      !f.stationDoor &&
      f.battle?.ride &&
      !f.battle.tide &&
      (this.step === 'train' || this.step === 'leave')
    )
      this.move('pulse')
    if (this.step === 'draw' && f.page === 'crew') this.move('crew')
    if (this.step === 'crew' && f.page === 'garage') this.move('gun')
    if (
      (name === 'route' && this.step === 'route') ||
      (name === 'results' && this.step === 'draw') ||
      (name === 'crewPlan' && this.step === 'crew') ||
      (name === 'gun' && ['gun', 'mount'].includes(this.step))
    )
      this.visited = name
  }
  hide() {
    if (this.layer.isConnected) this.layer.remove()
    this.tip = this.target = null
  }
  tick(now) {
    if (this.step === 'off' || (now && now < this.due)) return
    if (!now) now = performance.now()
    this.due = now + 155
    const { depot: d, current: f, blocked } = this.view()
    if (blocked || this.slot.message || d?.photo || d?.leaving || f?.suspended || document.hidden)
      return this.hide()
    this.track(d, f)
    const tip = lesson(this.step, d, f, this.initial)
    if (!tip) return this.hide()
    const root = f?.modal ? f.box : d ? document.querySelector('#library') : document.body
    const target = root.querySelector(tip.target)
    if (!target || target.closest('[hidden]')) return this.hide()
    const changed = target !== this.target || this.layer.parentNode !== root
    const repaint = changed || tip.line !== this.tip?.line || tip.next !== this.tip?.next
    if (changed) {
      this.target = target
      if (this.layer.parentNode !== root) root.append(this.layer)
      if (!this.folded && (this.step === 'mount' || this.step === 'gun'))
        target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
    }
    this.tip = tip
    if (repaint) {
      this.layer.dataset.step = this.step
      this.layer.classList.toggle('coachOverMenu', !!f?.modal || (f?.fleet && f.page !== 'fight'))
      this.card.dataset.pose = tip.pose
      this.title.innerHTML = `<b>汐月</b><span>${lessons[tip.chapter][1]}</span><em>${tip.chapter + 1} / ${lessons.length}</em><button type="button" data-guide-act="fold" aria-label="收起引导">收起⌄</button>`
      this.line.textContent = tip.line
      const btn = (key, label) => `<button type="button" data-guide-act="${key}">${label}</button>`
      const actions =
        (this.step !== 'done' ? btn('skip', '跳过引导') : '') +
        (d && !d.sheet ? btn('menu', '选课') : '') +
        (tip.next ? btn('next', tip.label) : '')
      if (this.buttons.innerHTML !== actions) this.buttons.innerHTML = actions
    }
    if (repaint || this.moved || this.checkUntil > now || this.finalCheck) {
      if (repaint) this.checkUntil = now + 750
      this.finalCheck = now < this.checkUntil
      this.moved = false
      this.place(target)
    }
  }
  place(target, small = false) {
    const w = innerWidth,
      h = innerHeight,
      r = target.getBoundingClientRect()
    const station = target.closest('.st-depot'),
      drawer = target.closest('.st-drawer')
    // Split-screen windows may contain only a single row of free space.
    const tiny = station && ((h < 390 && w < 460) || (drawer && h < 470) || small)
    const folded = this.folded || (tiny && !this.awake)
    this.resume.hidden = !folded
    this.card.hidden = !!folded
    const pos = this.layer.getBoundingClientRect()
    const left = Math.max(3, r.left),
      top = Math.max(3, r.top)
    const right = Math.min(w - 3, r.right),
      bottom = Math.min(h - 3, r.bottom)
    const above = top > h - bottom
    const paper = folded ? this.resume : this.card
    const { width: cw, height: ch } = paper.getBoundingClientRect()
    const gap = h < 450 ? 9 : 24
    let y = above ? top - ch - gap : bottom + gap
    let x = (left + right - cw) / 2
    const home = target.closest('.st-controls')
    if (home) {
      const foot = home.closest('.st-foot').getBoundingClientRect()
      if (foot.top > ch + 12) y = foot.top - ch - 10
    }
    // Keep the track visible on short screens, with the speaker on the side
    // opposite the control. A scroll never pulls the player back to the target.
    if (w > 690 && (h < 520 || target.closest('.fBattleTop, .fBattleBar, .st-drawer'))) {
      if (w - right > cw + 25) x = right + 22
      else if (left > cw + 25) x = left - cw - 22
    }
    const bar = target.closest('.fArena')?.querySelector('.fBattleBar')
    if (bar && h > 520 && !folded) y = bar.getBoundingClientRect().top - ch - 14
    if (drawer && !folded) {
      const panel = drawer.getBoundingClientRect()
      if (panel.top >= ch + 12) y = panel.top - ch - 9
      else if (panel.left > cw + 18) x = panel.left - cw - 10
      else if (w - panel.right > cw + 18) x = panel.right + 10
    }
    if (station && !folded && !drawer && (home || target.matches('.st-stages')) && h < 605) {
      x = (w - cw) / 2
      y = station.querySelector('.st-foot').getBoundingClientRect().top - ch - 8
    }
    if (folded) {
      x = 7
      y = h / 2 - ch / 2
      if (station) {
        x = (w - cw) / 2
        y = Math.max(5, (drawer || station.querySelector('.st-foot')).getBoundingClientRect().top - ch - 8)
      }
    }
    this.ring.hidden = !!folded || right <= left || bottom <= top
    this.ring.style.cssText = `left:${left - pos.left - 3}px;top:${top - pos.top - 3}px;width:${right - left + 6}px;height:${bottom - top + 6}px;`
    this.ring.classList.toggle('pointDown', above)
    this.ring.classList.toggle('pointLeft', right > w - 35)
    x = clamp(7, w - cw - 7, x)
    y = clamp(6, h - ch - 6, y)
    if (station) {
      const place = stationGap(station, x, y, cw, ch)
      if (!place && !folded && !this.awake) {
        return this.place(target, true)
      }
      if (place) [x, y] = place
    }
    paper.style.left = x - pos.left + 'px'
    paper.style.top = y - pos.top + 'px'
  }
}
