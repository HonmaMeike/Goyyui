import { audio } from '../audio.js'
import { changeDetail } from '../graphics.js'
import { notice } from '../ui.js'
import { heads } from './catalog.js'
import {
  applyResult,
  eligible,
  enlist,
  focusHead,
  freeRolls,
  modes,
  recruitEngine,
  tickCalendar,
  tierAt,
} from './league.js'
import { Contest, actions } from './match.js'
import { ArenaStage } from './stage.js'
import { frequency, voiceKey, soundOf } from './pcm.js'
import { panel, lobby, picker, history, hangar, arrangement, swapSlots, rules, primary, btn } from './desk.js'
import { briefing, report, cockpit, pauseMenu, surrender, Dashboard } from './battleUI.js'

const cap = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const tones = { dash: 'repair', aux: 'turret', strike: 'counter', wreck: 'destroy' }
const fingerPair = (points) => {
  const [one, two] = points.values()
  if (!two) return { ...one, distance: 0 }
  return {
    x: (one.x + two.x) / 2,
    y: (one.y + two.y) / 2,
    distance: Math.max(20, Math.hypot(two.x - one.x, two.y - one.y)),
  }
}
export class Arena {
  constructor(slot, host) {
    this.id = 'rail'
    this.page = 'arena'
    this.arena = this.fleet = true
    this.phase = 'lobby'
    this.slot = slot
    this.host = host
    this.s = slot.snapshot()
    this.a = this.s.arena
    this.dirty = tickCalendar(this.a)
    this.mode = this.a.pending?.mode || 'fair'
    this.pointers = new Map()
    this.abort = new AbortController()
    const hud = document.querySelector('#hud')
    hud.innerHTML = '<div class="ar-root"><div class="ar-base"></div><div class="ar-overlay"></div></div>'
    this.root = hud.firstChild
    this.base = this.root.firstChild
    this.layer = this.root.lastChild
    this.controls()
    this.dock()
  }
  get p() {
    return this.mode === 'fair' ? this.a.plan : this.a.owned
  }
  get issue() {
    return this.slot.message || this.writeError || ''
  }
  get view() {
    return this.stage?.view
  }
  savePoint() {
    if (!this.dirty) return
    this.writeError = this.slot.persist(this.s) ? '' : '存档写入失败，当前进度仅暂存。'
    this.dirty = !!this.writeError
  }
  commit() {
    this.dirty = true
    this.savePoint()
  }
  release() {
    this.pointers.clear()
    this.touch = null
    this.pressed = null
    this.drag?.button.classList.remove('ar-dragging')
    this.drag?.target?.classList.remove('ar-target')
    this.drag = null
  }
  unmount() {
    this.release()
    audio.stopSamples()
    this.stage?.destroy()
    this.stage = this.m = this.dashboard = null
  }
  destroy() {
    this.abort.abort()
    this.unmount()
  }
  suspend() {
    this.suspended = true
    this.release()
    if (this.phase === 'run') this.pause()
    this.savePoint()
  }
  returned() {
    this.suspended = false
    this.host.resumeClock()
    this.resize()
  }
  resize() {
    if (!this.stage) return
    this.stage.resize()
    this.dashboard.size(this.stage)
    this.paint = true
    if (this.phase !== 'run') this.draw(0)
  }
  popup(kind, html) {
    this.release()
    this.modal = kind
    this.base.inert = true
    this.layer.innerHTML = html
    this.focus(this.layer.querySelector('.ar-go:enabled') || this.layer.querySelector('button:enabled'))
  }
  focus(el) {
    el?.focus({ preventScroll: true })
  }
  clear() {
    this.modal = ''
    this.layer.replaceChildren()
    this.base.inert = false
  }
  dock() {
    this.unmount()
    this.clear()
    if (tickCalendar(this.a)) this.commit()
    this.phase = 'lobby'
    this.base.innerHTML = lobby(this)
  }
  updatePlan(p) {
    if (this.a.pending || !eligible(this.s, p, this.mode === 'fair')) return
    const from = this.modal
    Object.assign(this.p, p)
    this.commit()
    this.dock()
    if (from) this.focus(this.root.querySelector('[data-ar="' + from + '"]'))
  }
  start() {
    if (this.phase !== 'lobby') return
    const ticket = this.a.pending || enlist(this.s, this.mode, Math.floor(Math.random() * 4294967296))
    if (!ticket) return
    this.commit()
    this.m = new Contest(ticket, this.p, (name, x) => this.event(name, x))
    this.phase = 'brief'
    this.popup('brief', briefing(this))
  }
  engage() {
    if (this.phase !== 'brief') return
    const m = this.m
    try {
      this.stage = new ArenaStage(m, this.a.decor ? tierAt(this.a.record) : 0)
    } catch (error) {
      console.error(error)
      document.querySelector('#stage').replaceChildren()
      this.popup(
        'unavailable',
        panel(
          '无法启动 3D 战场',
          '<p>请在支持 WebGL 2 的设备打开游戏。本局已保留。也可选择撤离，排位撤离将按失败结算。</p>',
          btn('forfeit', '撤离', 'flag') + primary('dock', '返回备战', 'back'),
          '',
          'dock',
        ),
      )
      return
    }
    this.base.innerHTML = cockpit(this)
    this.dashboard = new Dashboard(this.base)
    this.clear()
    this.phase = 'run'
    audio.prepare(['gun-burst', 'destroy', 'warning0', ...this.m.sides.map((u) => 'wind' + u.p.head)])
    this.resize()
    this.draw(0)
    this.host.resumeClock()
  }
  event(name, x) {
    const m = this.m,
      d = this.dashboard
    this.stage?.handle(name, x)
    if (!d) return
    if (audio.on && !audio.held) {
      const k = voiceKey(tones[name] || name, m.sides[x.side || 0].p.head, x.absorbed, x.gun, x.kind)
      if (k) {
        const [voice, head, pattern = 0] = k
        const level = (x.side ? 0.57 : 1) * (name === 'aux' ? 0.77 : 1)
        const position = name === 'aux' ? (x.index - 1.5) * 0.236 : 0
        const opt = {
          level,
          pan: x.side ? -0.39 : position + 0.137,
          fallback: () => audio.sample(soundOf(...k), frequency, level * 0.75),
        }
        if (['launch', 'wind', 'impact'].includes(voice)) audio.cannon(voice, head, opt)
        else if (voice === 'turret') audio.fx('gun-' + x.gun, opt)
        else if (voice === 'warning' || voice === 'counter') audio.fx(voice + pattern, opt)
        else audio.fx(voice, opt)
      }
    }
    if (name === 'hit') {
      const heavy = x.type === 'main'
      if ((heavy || x.chain || !this.view.ordnance.reduced) && x.damage)
        d.number(
          m,
          x.id,
          1 - x.side,
          (x.chain ? x.chain + ' ' : '') + x.damage,
          x.side ? 'hurt' : x.core || x.chain ? 'core' : heavy ? 'main' : '',
        )
    } else if (name === 'heal' || name === 'hurt') {
      d.number(m, x.id, x.side, (name === 'hurt' ? '-' : '+') + x.value, name)
    } else if (name === 'wreck') {
      d.signal(m, x.side ? '击毁敌车 · 转移火力' : '我方车厢受损停用')
    }
  }
  update(dt) {
    if (this.phase !== 'run') return
    this.m.update(dt)
    this.stage.tick(dt)
    this.dirty = true
    if (this.m.end) this.settle()
  }
  draw(dt) {
    if (!this.stage || (this.phase !== 'run' && !this.paint)) return
    this.paint = false
    this.stage.draw(dt)
    this.dashboard.refresh(this)
  }
  settle() {
    if (this.phase === 'result') return
    this.release()
    audio.stopSamples()
    const { m } = this
    this.a.auto = m.auto
    this.result = applyResult(this.s, m.ticket, m.end)
    this.commit()
    this.phase = 'result'
    this.paint = true
    audio.fx(['win', 'time'].includes(m.end.outcome) ? 'win' : 'lose')
    this.popup('result', report(this))
  }
  pause() {
    if (this.phase !== 'run' && this.phase !== 'pause') return
    this.phase = 'pause'
    this.savePoint()
    audio.stopSamples()
    this.popup('pause', pauseMenu(this))
  }
  resume() {
    if (this.phase !== 'pause' || this.suspended) return
    this.clear()
    this.host.resumeClock()
    this.phase = 'run'
  }
  back() {
    if (this.phase === 'run') return this.pause()
    if (this.phase === 'pause') return this.modal === 'pause' ? this.resume() : this.pause()
    if (this.phase !== 'lobby') return this.dock()
    if (!this.modal) return this.host.menu()
    const last = this.modal
    this.clear()
    this.focus(this.base.querySelector('[data-ar="' + last + '"]'))
  }
  command(action) {
    const { m, dashboard: d } = this
    if (!m || this.phase !== 'run' || this.suspended) return
    if (!m.command(action)) {
      if (action === actions.fire && m.us.cd > 0 && !m.forge.stunned)
        d.signal(m, m.auto ? '自动开火中 · 点「自动」可改手动' : '主炮装填中')
      if (action === actions.boost && m.forge.boost) d.signal(m, '加速冷却中')
      return
    }
    this.dirty = true
    if (action === actions.auto || action === actions.manual) {
      d.signal(m, action === actions.auto ? '主炮自动开火' : '手动开火 · 点主炮发射')
    } else if (action === actions.release) d.signal(m, '解除锁定 · 车长自动选敌')
    else if (action <= 4) d.signal(m, action === 1 ? '集火车头' : '集火 ' + action + ' 号位')
  }
  act(value) {
    if (this.suspended) return
    const [key, id, choice] = value.split(':')
    const { a, m, stage } = this
    if (key === 'home') return this.host.menu()
    if (key === 'close') return this.back()
    if (key === 'dock') return this.dock()
    if (key === 'rules') return this.popup('rules', rules(this))
    if (this.phase === 'run') {
      switch (key) {
        case 'pause':
          return this.pause()
        case 'view':
          stage.high = !stage.high
          stage.pitch = 0
          stage.zoom = 1
          return
        case 'reset':
          return stage.reset()
        case 'focusCar':
          return this.command(Number(id) + 1)
        case 'auto':
          return this.command(m.auto ? actions.manual : actions.auto)
        case 'release':
          if (m.us.locked) this.command(actions.release)
          else this.dashboard.signal(m, '点上方目标栏或敌车，锁定集火')
          return
        case 'fire':
          return this.command(actions.fire)
        case 'boost':
          return this.command(actions.boost)
      }
      return
    }
    if (key === 'forfeit' && ['retire', 'unavailable'].includes(this.modal)) {
      m.retire()
      this.settle()
      return
    }
    if (this.phase === 'pause') {
      switch (key) {
        case 'resume':
          return this.resume()
        case 'retire':
          return this.popup('retire', surrender(m))
        case 'sound':
          this.host.sound()
          return this.pause()
        case 'reset':
          stage.reset()
          this.paint = true
          return this.resume()
        case 'quality':
          changeDetail(this.view, id)
          this.view.renderer.shadowMap.enabled = false
          this.resize()
          return this.pause()
      }
      return
    }
    if (this.phase === 'brief' && key === 'engage') return this.engage()
    if (this.phase === 'result') {
      if (key === 'again') {
        this.dock()
        return this.start()
      }
      if (key === 'prize') {
        this.dock()
        return this.act('hangar')
      }
    }
    if (this.phase !== 'lobby') return
    if (key === 'history') return this.popup('history', history(this))
    if (key === 'decor') {
      a.decor = !a.decor
      this.commit()
      this.dock()
      return this.act('history')
    }
    if (key === 'start') return this.start()
    if (a.pending) return
    const p = this.p
    switch (key) {
      case 'mode':
        if (Object.hasOwn(modes, id)) this.mode = id
        return this.dock()
      case 'pick':
        return this.popup(value, picker(this, id))
      case 'arrange':
        return this.popup(key, arrangement(this))
      case 'order': {
        const j = Number(id)
        const next = { ...p, position: j % 3 }
        if (j >= 3) {
          next.first = p.second
          next.second = p.first
        }
        return this.updatePlan(next)
      }
      case 'equip': {
        if (!Object.hasOwn(p, id)) return
        return this.updatePlan({ ...p, [id]: id === 'head' || id === 'captain' ? Number(choice) : choice })
      }
      case 'fit': {
        const n = Number(id)
        if (this.modal !== 'hangar' || !a.engines[n] || !heads[n]) return
        a.owned.head = n
        this.commit()
        this.dock()
        audio.fx('ding')
        notice('车站、巅峰和世界 BOSS 已换装' + heads[n].name)
        return
      }
      case 'focus':
        if (focusHead(a, Number(id))) {
          this.commit()
          this.popup('hangar', hangar(this))
          this.layer.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' })
        }
        return
      case 'hangar':
        return this.popup('hangar', hangar(this))
      case 'recruit': {
        const next = recruitEngine(a)
        if (next) {
          this.commit()
          this.dock()
          this.popup('hangar', hangar(this, next))
          audio.fx('ding')
        }
      }
    }
  }

  controls() {
    const { root } = this
    const listen = (type, fn) =>
      root.addEventListener(type, fn, { signal: this.abort.signal, passive: false })
    const coords = (e) => ({ x: e.clientX, y: e.clientY })
    listen('pointerdown', (e) => {
      if (e.button !== 0) return
      audio.unlock()
      this.pressed = e.target.closest('[data-ar]')
      if (this.pressed?.dataset.index) {
        this.drag = { id: e.pointerId, button: this.pressed, ...coords(e) }
        this.pressed.setPointerCapture(e.pointerId)
      }
      if (this.phase !== 'run' || !e.target.closest('[data-swipe]')) return
      e.target.setPointerCapture(e.pointerId)
      this.pointers.set(e.pointerId, coords(e))
      const pair = fingerPair(this.pointers)
      this.touch = { ...pair, moved: this.pointers.size !== 1 }
    })
    listen('pointermove', (e) => {
      const { x, y } = coords(e),
        d = this.drag
      if (d?.id === e.pointerId) {
        if (Math.hypot(x - d.x, y - d.y) > 9) d.moved = true
        if (!d.moved) return
        this.pressed = null
        d.button.classList.add('ar-dragging')
        d.target?.classList.remove('ar-target')
        d.target = document.elementFromPoint(x, y)?.closest('.ar-card[data-index]')
        if (d.target !== d.button) d.target?.classList.add('ar-target')
      }
      if (!this.pointers.has(e.pointerId) || !this.touch) return
      const old = fingerPair(this.pointers)
      this.pointers.set(e.pointerId, { x, y })
      const now = fingerPair(this.pointers)
      if (Math.hypot(now.x - this.touch.x, now.y - this.touch.y) > 6) this.touch.moved = true
      if (!this.touch.moved) return
      const st = this.stage
      st.yaw = cap(st.yaw + ((now.x - old.x) * 2.6) / innerWidth, -0.72, 0.72)
      st.pitch = cap(st.pitch + ((now.y - old.y) * 1.35) / innerHeight, -0.16, 0.27)
      if (now.distance && old.distance) st.zoom = cap((st.zoom * old.distance) / now.distance, 0.8, 1.35)
    })
    listen('pointercancel', () => this.release())
    listen('pointerup', (e) => {
      const d = this.drag
      if (d?.id === e.pointerId) {
        if (d.moved) {
          const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ar-card[data-index]')
          const next = swapSlots(this.p, Number(d.button.dataset.index), Number(target?.dataset.index))
          this.release()
          if (next) this.updatePlan(next)
        } else this.drag = null
      }
      if (!this.pointers.delete(e.pointerId) || !this.touch) return
      const click = !this.touch.moved
      if (!this.pointers.size) this.touch = null
      if (!click || !this.m?.them || this.phase !== 'run') return
      let best = cap(innerWidth * 0.084, 34, 118),
        target
      for (const [i, n] of this.m.them.hp.entries()) {
        if (!n) continue
        const p = this.stage.project(i)
        const distance = Math.hypot(e.clientX - p.x, e.clientY - p.y)
        if (p.visible && distance < best) {
          best = distance
          target = i
        }
      }
      if (target !== undefined) this.command(target + 1)
    })
    listen('wheel', (e) => {
      if (this.phase !== 'run') return
      e.preventDefault()
      this.stage.zoom = cap(this.stage.zoom * Math.exp(e.deltaY * 0.00093), 0.8, 1.35)
    })
    listen('click', (e) => {
      const b = e.target.closest('[data-ar]'),
        down = this.pressed
      this.pressed = null
      if (!b || b.disabled || (e.detail > 0 && b !== down)) return
      audio.unlock()
      this.act(b.dataset.ar)
    })
  }
  keyboard(e, k) {
    if (k === 'Escape' || k === 'KeyP') {
      if (!e.repeat) this.back()
      e.preventDefault()
      return
    }
    if (k === 'Tab') {
      const el = this.modal ? this.layer : this.base
      const list = [...el.querySelectorAll('button:enabled')].filter((b) => b.offsetWidth)
      if (!list.length) return
      const i = list.indexOf(document.activeElement)
      if (e.shiftKey ? i <= 0 : i === list.length - 1) {
        e.preventDefault()
        this.focus(e.shiftKey ? list.at(-1) : list[0])
        document.activeElement?.scrollIntoView({ block: 'nearest' })
      }
      return
    }
    if (this.phase !== 'run' || e.repeat) return
    let action = { KeyF: 'boost', Space: 'fire', KeyA: 'auto', KeyZ: 'reset', KeyH: 'view' }[k]
    if (!this.m.ring && /^Digit[1-4]$/.test(k)) action = 'focusCar:' + (Number(k.at(-1)) - 1)
    if (!action) return
    e.preventDefault()
    audio.unlock()
    this.act(action)
  }
  snapshot() {
    const { m, a, phase, mode, stage } = this
    const combatant = (u) => ({
      hp: u.hp,
      ward: u.ward,
      focus: u.focus,
      locked: u.locked,
      links: u.links,
      damage: u.damage,
      shots: u.shots,
      cd: u.cd,
      done: u.done,
    })
    return {
      arena: true,
      page: this.page,
      phase,
      mode,
      modal: this.modal,
      suspended: !!this.suspended,
      issue: this.issue,
      pulls: freeRolls(a),
      coins: this.s.coins,
      standing: a,
      plan: this.p,
      contest: m
        ? {
            time: m.t,
            left: m.left,
            auto: m.auto,
            us: combatant(m.us),
            boss: m.ring ? m.forge : null,
            enemy: m.them ? combatant(m.them) : null,
            bot: m.bot,
            end: m.end,
          }
        : null,
      scene: stage
        ? {
            yaw: stage.yaw,
            pitch: stage.pitch,
            zoom: stage.zoom,
            high: stage.high,
            targets: (m.them?.hp || [1]).map((_, i) => stage.project(i)),
            fx: stage.effects.diagnostics(),
          }
        : null,
    }
  }
}
