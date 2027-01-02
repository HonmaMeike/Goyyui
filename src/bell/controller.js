import { audio } from '../audio.js'
import { FleetWorld } from '../fleetWorld.js'
import { BellBattle } from './battle.js'
import { chime } from './chimes.js'
import { beginTrip, recordChoice, completeLeg } from './order.js'
import { mountHUD, refresh } from './hud.js'
import { arrival, pausePage, defeat, receipt, guidePage, details } from './report.js'
import { channels, passage } from './catalog.js'
import { formAge } from './fortress.js'

const keys = {
  KeyQ: 'pulse',
  Space: 'pulse',
  KeyE: 'repair',
  KeyS: 'awaken',
  KeyF: 'support',
  KeyA: 'assist',
  KeyT: 'speed',
  KeyD: 'drift',
  KeyV: 'horn',
  KeyR: 'leave',
}
export class BellRescue {
  constructor(slot, host) {
    this.id = 'rail'
    this.page = 'fight'
    this.bell = this.fleet = true
    this.stationDoor = 'st-bell'
    this.slot = slot
    this.host = host
    this.s = slot.snapshot()
    this.a = this.s.bell
    this.abort = new AbortController()
    const hud = document.querySelector('#hud')
    hud.innerHTML =
      '<div class="brRoot"><div class="brLive"></div><div class="brLayer" hidden></div><div class="brNotice" role="alert" hidden></div></div>'
    this.root = hud.firstElementChild
    this.live = this.root.firstElementChild
    this.layer = this.live.nextElementSibling
    this.alert = this.root.lastElementChild
    this.listen()
    this.prepare()
  }
  get view() {
    return this.world.view
  }
  get issue() {
    return this.slot.message || this.writeError || ''
  }
  get paused() {
    return this.phase !== 'run'
  }
  savePoint() {
    if (!this.dirty) return
    this.writeError = this.slot.persist(this.s) ? '' : '进度未能写入，回站后请导出备份。'
    this.dirty = !!this.writeError
    this.alert.hidden = !this.issue
    this.alert.textContent = this.issue
  }
  commit() {
    this.dirty = true
    this.savePoint()
  }
  prepare() {
    beginTrip(this.s)
    this.commit()
    this.enter()
  }
  enter() {
    this.release()
    this.out = null
    const b = (this.battle = new BellBattle(this.s, this.a.run, (key, data) => this.event(key, data)))
    this.hud = mountHUD(this.live, b)
    if (!this.world) {
      this.world = new FleetWorld(b, this.host.camera)
      this.world.display('fight', null, true)
    } else {
      this.world.battle = b
      this.world.state = b.s
      this.world.view.preferences = b.s.tempest.fx
      this.world.box = null
      this.world.theme()
      this.world.scroll = 0
      this.view.update(4)
      document.querySelector('#numbers').replaceChildren()
    }
    this.world.impact = false
    this.intro = this.world.still || !b.s.tempest.fx.cinema || b.bell.leg === 5 ? 0 : 1.65
    this.msgFor = 0
    this.hitStop = 0
    this.thunder = 1.04
    this.mooring = false
    this.countdown = 0
    this.host.camera.refresh()
    this.show('run')
    this.say(passage[b.bell.leg - 1][2], this.intro + 2.7)
    if (b.bell.leg === 1 || b.bell.leg === 5) chime(b.bell.boss ? 'alarm' : 'call')
  }
  say(text, life = 2.5) {
    this.message = text
    this.msgFor = life
  }
  toast(text) {
    this.say(text)
  }
  event(key, data) {
    this.world.event(key, data)
    if (key === 'bellChoice') {
      if (recordChoice(this.s, this.battle)) this.commit()
      this.say(channels[data.route][0] + '，返程将获支援。')
    }
    if (key === 'bellRequest') this.say('听到汽笛了！再撑一会儿。')
    if (key === 'bellBoard' && data.boarded === 20) this.say('登车口已开，掩护下一批！')
    if (key === 'bellLeave') this.say('车门已关闭，收起支架！')
    if (key === 'bellTrue') this.say('找到真核！主炮重新就绪。')
    if (key === 'bellStrike' && data.type === 'toll')
      this.say(data.guard === 2 ? '成功打断！钟壳裂开了。' : '钟声干扰，装填暂缓。')
    if (key === 'bellShore' && this.battle.bell.calls === 1)
      this.say(data.gun ? '「收到，岸炮为你开路！」' : '「灯塔在线，沿着光走！」')
    if (key === 'awaken') chime('transform')
    if (key === 'bellSink' && !this.world.still && this.view.preferences?.cinema) this.hitStop = 0.38
  }
  show(phase) {
    this.release()
    this.phase = phase
    this.layer.hidden = !this.paused
    this.layer.dataset.state = phase
    this.live.inert = this.paused
    this.root.dataset.phase = phase
    this.viewDirty = true
    if (!this.paused) {
      this.layer.replaceChildren()
      this.host.resumeClock()
      refresh(this)
      return
    }
    const b = this.battle
    const parts = {
      passing: () => arrival(b),
      pause: () => pausePage(b, !!b.result),
      lost: () => defeat(b, this.out),
      guide: guidePage,
      result: () => receipt(this.out, this.countdown > 0),
      details: () => details(this.out.last),
    }
    this.layer.innerHTML = parts[phase]()
    this.layer.scrollTop = 0
    if (phase !== 'passing') this.layer.querySelector('.brAction,button')?.focus({ preventScroll: true })
    if (phase === 'pause') audio.stopSamples()
    this.updateTimer()
  }
  finish() {
    const b = this.battle
    const out = (this.out = completeLeg(this.s, b))
    if (!out) {
      this.host.menu()
      return
    }
    this.commit()
    this.countdown = 0
    if (!out.win) return this.show('lost')
    if (out.leg < 5) {
      this.countdown = this.issue ? 0 : 2.75
      return this.show(this.countdown ? 'passing' : 'pause')
    }
    if (this.a.auto && this.a.repeat && !this.issue) this.countdown = 7
    this.show('result')
  }
  command(id) {
    if (!id || this.suspended) return
    const b = this.battle
    const phase = this.phase
    if (phase !== 'run') {
      if (id === 'station') return this.host.menu()
      if (id === 'back') return this.back()
      if (id === 'guide' && ['pause', 'lost'].includes(phase)) {
        this.from = phase
        return this.show('guide')
      }
      if (id === 'report' && phase === 'result') {
        this.countdown = 0
        return this.show('details')
      }
      if (id === 'hold' && phase === 'passing') return this.back()
      if (id === 'stop' && phase === 'result') {
        this.countdown = 0
        this.a.repeat = false
        this.commit()
        return this.show('result')
      }
      if (id === 'again' && phase === 'result') return this.prepare()
      if (id === 'retry' && phase === 'lost') return this.enter()
      if (id === 'resume' && phase === 'pause' && !b.result) return this.show('run')
      if (id === 'next' && ['passing', 'pause'].includes(phase) && b.result && this.a.run) return this.enter()
      return
    }
    if (id === 'pause') return this.back()
    if (id === 'assist' || id === 'speed') {
      if (id === 'speed') {
        this.a.speed = b.s.speed = this.a.speed === 1 ? 2 : 1
        this.say(this.a.speed === 1 ? '全程常速' : this.a.repeat ? '全程二倍速' : '二倍速 · 限时操作切回常速')
      } else {
        this.a.auto = b.assist = !b.assist
        if (!b.assist) this.a.repeat = b.s.bell.repeat = false
        this.say(b.assist ? '自动指挥已接手' : '手动指挥 · 炮塔仍自动开火')
      }
      audio.fx('lock')
      this.commit()
    } else if (id === 'light' || id === 'gun') b.chooseRoute(id)
    else if (/^echo[0-2]$/.test(id)) b.echo(+id[4])
    else b.use(id === 'counter' ? 'pulse' : id)
    refresh(this)
  }
  focusEnemy(x, y) {
    if (this.paused) return
    const b = this.battle
    const g = b.bell.boss
    if (g) {
      const points = this.points()
      let nearest = -1,
        best = Infinity
      for (let i = 0; i < points.length; i++) {
        const p = points[i]
        if (!p.visible) continue
        const d = Math.hypot(x - p.x, y - p.y)
        if (d < best) {
          best = d
          nearest = i
        }
      }
      if (nearest < 0 || best > Math.max(49, Math.min(this.view.w, this.view.h) * 0.124)) return
      if (g.mask) return this.command('echo' + nearest)
      b.target(g.e.id)
      this.say(b.focus === g.e.id ? '已集火 · 伤害 +22%' : '已取消集火', 1.4)
      return
    }
    if (b.target(this.world.pick(x, y))) {
      audio.fx('inRange')
      this.say('集火目标 · 伤害 +22%', 1.4)
    }
  }
  points() {
    const g = this.battle.bell.boss
    if (!g || !this.world.leviathan) return []
    return (g.mask ? [0, 1, 2] : [-1]).map((i) => {
      const { x, y, z } = this.world.leviathan.point(i)
      return this.view.project(x, y, z)
    })
  }
  listen() {
    const on = (name, fn) => this.root.addEventListener(name, fn, { signal: this.abort.signal })
    on('pointerdown', (e) => {
      if (e.button !== 0) return
      audio.unlock()
      this.pressed = e.target.closest('[data-br]')
      if (e.pointerType === 'mouse' && e.target.closest('.fSceneInput') && !this.host.camera.free)
        this.focusEnemy(e.clientX, e.clientY)
    })
    on('pointercancel', () => this.release())
    on('click', (e) => {
      const el = e.target.closest('[data-br]')
      if (el && !el.disabled && (!e.detail || this.pressed === el)) this.command(el.dataset.br)
      this.release()
    })
  }
  keyboard(e, k) {
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (k === 'Tab' || ((k === 'Enter' || k === 'Space') && e.target.closest('button'))) return
    if (e.repeat) return
    if (k === 'Escape' || k === 'KeyP') {
      e.preventDefault()
      return this.back()
    }
    let id
    if (!this.paused) {
      const n = Number(k.at(-1)) - 1
      if (/^Digit[1-3]$/.test(k)) {
        if (this.battle.canChoose) id = ['light', 'gun'][n]
        if (this.battle.bell.boss?.mask) id = 'echo' + n
      } else id = keys[k]
    } else if (k === 'Enter' || k === 'Space')
      id = this.layer.querySelector('.brAction')?.dataset.br || 'next'
    if (id) {
      e.preventDefault()
      this.command(id)
    }
  }
  updateTimer() {
    const text = this.layer.querySelector('[data-br-time]')
    if (text) text.textContent = Math.ceil(this.countdown) + ' 秒后再次出发'
  }
  update(dt) {
    if (this.suspended) return
    if (this.paused) {
      if (!this.countdown) return
      this.countdown = Math.max(0, this.countdown - dt)
      if (this.phase === 'result') this.updateTimer()
      if (!this.countdown) {
        if (this.phase === 'passing') this.enter()
        else if (this.phase === 'result') this.prepare()
      }
      return
    }
    const b = this.battle,
      g = b.bell
    this.intro -= dt
    this.msgFor -= dt
    this.world.impact = this.hitStop > 0
    if (this.world.impact) this.hitStop -= dt
    const step = dt * (this.world.impact ? 0.37 : 1)
    for (let i = 0, pace = b.pace; i < pace && !b.result; i++) {
      this.view.ordnance.advance(step)
      b.tick(step)
    }
    if (g.leg === 3 && !this.mooring && b.time >= 1.68) {
      chime('anchor')
      this.mooring = true
    }
    if (g.leg === 1 && b.time >= this.thunder) {
      if (!this.world.still) chime('thunder')
      this.thunder += 6.9
    }
    if (b.result) this.finish()
  }
  draw(dt) {
    if (this.paused && !this.viewDirty) return
    this.world.draw(dt, this.paused)
    if (!this.paused) refresh(this)
    this.viewDirty = false
  }
  back() {
    this.countdown = 0
    if (this.phase === 'details') return this.show('result')
    if (this.phase === 'guide') return this.show(this.from)
    if (this.phase === 'pause') return this.battle.result ? this.enter() : this.show('run')
    if (this.phase === 'run' || this.phase === 'passing') return this.show('pause')
    return this.host.menu()
  }
  suspend() {
    this.suspended = true
    this.countdown = 0
    if (this.phase === 'run' || this.phase === 'passing') this.show('pause')
    else if (this.phase === 'result') this.show('result')
    this.release()
    this.savePoint()
  }
  returned() {
    this.suspended = false
    this.host.resumeClock()
    this.resize()
  }
  resize() {
    this.world.resize()
    this.viewDirty = true
  }
  release() {
    this.pressed = null
  }
  destroy() {
    this.abort.abort()
    this.world.destroy()
    audio.stopSamples()
  }
  snapshot() {
    const b = this.battle,
      g = b.bell,
      h = g.boss
    return {
      id: this.id,
      phase: this.phase,
      fleet: true,
      page: this.page,
      hp: b.hp,
      max: b.kit.hp,
      time: b.time,
      paused: this.paused,
      suspended: !!this.suspended,
      assist: b.assist,
      speed: b.s.speed,
      pace: b.pace,
      focus: b.focus,
      stage: this.s.stage,
      head: this.s.arena.owned.head,
      issue: this.issue,
      bell: {
        leg: g.leg,
        boarded: g.boarded,
        goal: g.goal,
        anchor: g.anchor,
        leaving: g.leaving,
        route: g.route,
        choice: b.canChoose,
        horn: b.canHorn,
        leave: b.canLeave,
        meters: g.meters,
        charge: b.drive.charge,
        active: formAge(b),
        calls: g.calls,
        ultimates: b.drive.ultimates,
        kills: b.defeated,
        enemies: b.enemies.length,
        points: this.points(),
        run: this.a.run,
        last: this.a.last,
        saved: this.a.saved,
        seals: this.a.seals,
        clears: this.a.clears,
        countdown: this.countdown,
        boss: h && {
          hp: h.hp,
          phase: h.phase,
          attack: h.attack,
          mask: h.mask,
          truth: h.truth,
          wrong: h.wrong,
          shown: h.revealed,
          dead: h.dead,
          fall: h.fall,
          dodges: g.dodges,
          errors: g.errors,
        },
      },
    }
  }
}
