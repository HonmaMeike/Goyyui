import { between, policies } from './routes.js'
import { steer, destinations, bestSide, bestAnswer, answer } from './signals.js'
import { junctionPanel, switchPanel, incidentPanel, reportPanel, bondFor, bondPopup } from './fatePanels.js'
import { bossTitle, bossHint } from './bosses.js'
import { railCue } from './railCue.js'
import { audio } from '../audio.js'
import { FleetWorld } from '../fleetWorld.js'
import { InfinityBattle, simulation } from './battle.js'
import { beginRun, checkpoint, choosePerk, choices, recommend, settle } from './run.js'
import { battleHUD, hudElements, refreshHUD, draftPanel, receiptPanel, pausePanel } from './panels.js'
import { setField } from '../ui.js'

const hotkeys = {
  KeyV: 'horn',
  KeyP: 'pause',
  KeyQ: 'pulse',
  Space: 'pulse',
  KeyE: 'repair',
  KeyS: 'awaken',
  KeyF: 'support',
  KeyA: 'assist',
  KeyB: 'auto',
  KeyT: 'speed',
}
export class Endurance {
  constructor(slot, host) {
    this.id = 'rail'
    this.fleet = this.infinity = true
    this.page = 'fight'
    this.host = host
    this.slot = slot
    this.s = slot.snapshot()
    this.a = this.s.infinity
    this.copy = simulation(this.s)
    this.assist = true
    this.abort = new AbortController()
    const hud = document.querySelector('#hud')
    hud.innerHTML =
      '<div class="ixRoot"><div class="ixLive"></div><div class="ixPanel" hidden></div><div class="ixNotice" role="status" hidden></div></div>'
    this.root = hud.firstElementChild
    this.live = this.root.firstElementChild
    this.layer = this.live.nextElementSibling
    this.alert = this.root.lastElementChild
    this.listen()
    this.prepare()
  }
  get issue() {
    return this.slot.message || this.writeError || ''
  }
  get view() {
    return this.world.view
  }
  get paused() {
    return this.phase !== 'run'
  }
  savePoint() {
    if (!this.dirty) return
    this.writeError = this.slot.persist(this.s) ? '' : '本次进度仅暂存，回站后请导出备份。'
    this.dirty = !!this.writeError
    this.alert.hidden = !this.issue
    this.alert.textContent = this.issue
  }
  commit() {
    this.dirty = true
    this.savePoint()
  }
  prepare() {
    const r = beginRun(this.s)
    this.oldBest = this.a.bestKills
    this.finished = this.bond = null
    this.returnTo = ''
    this.commit()
    this.enter(r.draft)
  }
  enter(held = false, turn = null) {
    const b = (this.battle = new InfinityBattle(this.copy, this.a.run, (key, data) => this.event(key, data)))
    b.assist = this.assist
    this.live.innerHTML = battleHUD(b, this.a)
    this.hud = hudElements(this.live)
    if (!this.world) {
      this.world = new FleetWorld(b, this.host.camera)
      this.world.display('fight', null, true)
    } else {
      this.view.ordnance.clear()
      this.world.battle = b
      this.world.box = null
    }
    this.hitStop = 0
    this.tenFor = 0
    this.world.impact = false
    this.host.camera.refresh()
    this.viewDirty = true
    if (turn) {
      b.junction = turn
      this.show('switching')
      railCue('points')
      return
    }
    if (held) {
      // Never resume a countdown on reload. It takes a fresh choice to move.
      this.present(false)
      return
    }
    this.show('run')
    this.msgFor = 0
    if (this.bond) {
      this.hud.radio.innerHTML = bondPopup(this.bond)
      this.hud.radio.hidden = false
      this.msgFor = 2.7
      railCue('merge')
      this.bond = null
    } else this.say(b.plan.gate ? bossTitle(b.plan.boss) + ' · ' + bossHint(b.plan.boss) : b.plan.tip, 3.5)
    b.open()
  }
  present(automatic = true) {
    const r = this.a.run,
      phase = between(r)
    if (phase === 'junction') {
      this.battle.junction = { routes: destinations(r).map((x) => x.id), time: 0, from: r.fate.route }
      railCue('signal')
    }
    if (phase === 'incident') railCue('radio')
    this.show(phase)
    this.timer(automatic)
  }
  timer(enabled = true) {
    this.untilChoice =
      enabled && this.a.auto && !this.issue && ['draft', 'junction', 'incident'].includes(this.phase)
        ? this.phase === 'draft'
          ? 5
          : 7
        : 0
  }
  travel(side) {
    const j = this.battle.junction
    if (this.phase !== 'junction' || !steer(this.s, side)) return
    this.commit()
    const quick = this.world.still || this.view.preferences?.cinema === false
    this.continueAuto = true
    this.enter(false, { ...j, side, time: 0, duration: quick ? 0.45 : 2.8 })
  }
  arrive() {
    if (this.phase !== 'switching') return
    this.battle.junction = null
    this.present(this.continueAuto)
  }
  decide(n) {
    if (this.phase !== 'incident' || !answer(this.s, n)) return
    this.commit()
    railCue('install')
    this.present()
  }
  report(view = 'cars') {
    if (this.phase !== 'report') this.returnTo = this.phase
    this.untilChoice = 0
    this.reportTab = view
    this.show('report')
  }
  event(key, data) {
    this.world.event(key, data)
    if (key === 'tideHorn') this.say('鸣笛增援 +' + data.count + ' 只 · 通过本波多得 24 铆币')
    if (key === 'infTen') {
      this.hud.ten.classList.add('ixCelebrate')
      this.tenFor = 3.4
    }
    if (key === 'eclipseEnter') {
      this.hud.radio.hidden = true
      this.host.camera.reset()
    }
    if (key === 'eclipseDeath' && !this.world.still && this.view.preferences?.cinema !== false)
      this.hitStop = this.battle.plan.boss === 'eclipse' ? 0.36 : 0.5
  }
  say(message, seconds = 2.55) {
    if (this.paused) return
    this.hud.radio.textContent = message
    this.hud.radio.hidden = false
    this.msgFor = seconds
  }
  toast(message) {
    this.say(message)
  }
  show(phase) {
    this.phase = phase
    if (!['draft', 'junction', 'incident'].includes(phase)) this.untilChoice = 0
    this.battle.infinitePhase = phase === 'run' ? 'battle' : phase
    this.page = this.paused ? 'infinity' : 'fight'
    this.release()
    this.root.dataset.scene = phase
    this.live.inert = this.paused
    this.layer.hidden = !this.paused
    const draw = {
      pause: pausePanel,
      draft: draftPanel,
      result: receiptPanel,
      incident: incidentPanel,
      junction: junctionPanel,
      switching: switchPanel,
      report: reportPanel,
    }[phase]
    this.layer.innerHTML = draw ? draw(this) : ''
    this.msgFor = 0
    this.layer.setAttribute('aria-label', this.layer.querySelector('h2')?.textContent || '战斗')
    this.layer.scrollTop = 0
    this.viewDirty = true
    if (this.paused) {
      this.host.camera.release()
      if (phase === 'pause') audio.stopSamples()
    } else {
      this.host.resumeClock()
      this.host.camera.refresh()
    }
  }
  finish() {
    const b = this.battle
    if (b.result.win) {
      if (!checkpoint(this.s, b)) return
      this.commit()
      this.present()
      this.world.event('infClear', { gate: b.plan.gate })
    } else this.closeRun(b)
  }
  closeRun(loss = null) {
    const r = this.a.run
    if (!settle(this.s, loss)) return
    this.untilChoice = 0
    this.finished = r
    this.commit()
    this.show('result')
    this.world.event('infRetreat', { lost: !!loss })
  }
  pick(i) {
    const r = this.a.run
    if (this.phase !== 'draft' || !choosePerk(this.s, i)) return
    const bond = bondFor(r, i)
    this.bond = bond?.gain ? bond : null
    this.world.event('infPick', { tier: Math.min(3, this.a.run.picks[i]) })
    this.commit()
    this.enter()
  }
  focusEnemy(x, y) {
    if (this.paused) return
    const b = this.battle
    if (b.target(this.world.pick(x, y))) {
      audio.fx('inRange')
      if (!b.eclipse) this.say('集火目标 · 伤害 +22%', 1.4)
    }
  }
  command(id) {
    if (!id || this.suspended) return
    if (this.phase !== 'run' && id === 'station') return this.host.menu()
    if (this.phase === 'report') {
      if (id === 'back') return this.back()
      if (/^log-(cars|crew|guns|tactics)$/.test(id)) this.report(id.slice(4))
      return
    }
    if (id === 'report' && ['result', 'pause', 'draft'].includes(this.phase)) return this.report()
    if (id === 'manual' && ['pause', 'draft'].includes(this.phase)) return this.report('tactics')
    if (this.phase === 'switching') {
      if (id === 'skip') this.arrive()
      return
    }
    if (this.phase === 'result') {
      if (id === 'again') this.prepare()
      return
    }
    if (id === 'auto' || (id === 'assist' && ['run', 'pause'].includes(this.phase))) {
      if (id === 'auto') {
        this.a.auto = !this.a.auto
        this.commit()
        this.timer()
        this.say(this.a.auto ? '自动续战 · 按偏好选路和战术' : '已关闭自动续战 · 波间等待选择')
      } else {
        this.battle.assist = this.assist = !this.assist
        this.say(this.assist ? '乘客接管主炮、觉醒与抢修' : '已切换手动技能')
      }
      audio.fx('lock', { gap: 0.1 })
      if (this.paused) this.show(this.phase)
      return
    }
    if (id === 'retreat' && this.a.run?.draft) return this.closeRun()
    if (this.phase === 'junction') {
      if (id === 'left' || id === 'right') this.travel(id === 'left' ? -1 : 1)
      return
    }
    if (this.phase === 'incident') {
      if (id === 'answer1' || id === 'answer2') this.decide(Number(id.at(-1)))
      return
    }
    if (this.phase === 'draft') {
      if (/^pick\d+$/.test(id)) this.pick(Number(id.slice(4)))
      return
    }
    if (this.phase === 'pause') {
      if (id === 'resume') this.show('run')
      return
    }
    const b = this.battle
    if (id === 'pause') return this.show('pause')
    if (id === 'speed') {
      this.copy.speed = this.a.speed = (this.a.speed % 3) + 1
      this.hud.speed.textContent = this.a.speed + '×'
      this.commit()
      return
    }
    if (id === 'aim' || (id === 'horn' && b.eclipse)) {
      if (b.eclipse && b.eclipse.age >= 1.35 && !b.eclipse.dead) b.target(b.eclipse.e.id)
      return
    }
    if (!b.use(id) && id === 'support') this.say('支援就绪且满足使用条件时可释放。')
  }
  listen() {
    const on = (name, fn) => this.root.addEventListener(name, fn, { signal: this.abort.signal })
    on('pointerdown', (e) => {
      if (e.button !== 0) return
      audio.unlock()
      this.pressed = e.target.closest('[data-ix]')
      if (e.pointerType === 'mouse' && e.target.closest('.fSceneInput') && !this.host.camera.free)
        this.focusEnemy(e.clientX, e.clientY)
    })
    on('pointercancel', () => this.release())
    // Opening the system picker on a phone must not spend its timer.
    on('focusin', (e) => {
      if (e.target.matches('[data-ix-policy]')) this.untilChoice = 0
    })
    on('change', (e) => {
      const el = e.target
      if (!el.matches('[data-ix-policy]') || !Object.hasOwn(policies, el.value)) return
      this.a.policy = el.value
      this.commit()
      this.show(this.phase)
      this.timer()
    })
    on('click', (e) => {
      const el = e.target.closest('[data-ix]')
      if (el && !el.disabled && (!e.detail || this.pressed === el)) this.command(el.dataset.ix)
      this.release()
    })
  }
  keyboard(e, k) {
    if (e.target.closest('[data-ix-policy]')) return
    if (k === 'Tab' || ((k === 'Enter' || k === 'Space') && e.target.closest('button'))) return
    if (e.repeat) return
    let id
    if (k === 'Escape' || k === 'KeyP') {
      e.preventDefault()
      return this.back()
    }
    if (this.phase === 'draft' && /^Digit[1-3]$/.test(k))
      id = 'pick' + choices(this.a.run)[Number(k.at(-1)) - 1]
    else if (this.phase === 'junction')
      id = { Digit1: 'left', Digit2: 'right', ArrowLeft: 'left', ArrowRight: 'right', KeyB: 'auto' }[k]
    else if (this.phase === 'switching' && ['Enter', 'Space'].includes(k)) id = 'skip'
    else if (this.phase === 'incident') id = { Digit1: 'answer1', Digit2: 'answer2', KeyB: 'auto' }[k]
    else if (this.phase === 'draft' && k === 'KeyB') id = 'auto'
    else if (this.phase === 'run') id = hotkeys[k]
    else if (this.phase === 'pause' && k === 'Enter') id = 'resume'
    if (!id) return
    e.preventDefault()
    audio.unlock()
    this.command(id)
  }
  update(dt) {
    if (this.suspended) return
    const j = this.battle.junction
    if (this.phase === 'junction' || this.phase === 'switching') {
      j.time += dt
      if (this.phase === 'switching') {
        if (j.time >= j.duration) this.arrive()
        return
      }
    }
    if (this.untilChoice > 0 && ['draft', 'junction', 'incident'].includes(this.phase)) {
      this.untilChoice = Math.max(0, this.untilChoice - dt)
      if (!this.untilChoice) {
        const { run, policy } = this.a
        if (this.phase === 'junction') this.travel(bestSide(run, policy))
        else if (this.phase === 'incident') this.decide(bestAnswer(run, policy))
        else this.pick(recommend(run, policy))
      }
      return
    }
    if (this.paused) return
    if ((this.msgFor -= dt) <= 0) setField(this.hud.radio, 'hidden', true)
    if (this.tenFor > 0 && (this.tenFor -= dt) <= 0) this.hud.ten.classList.remove('ixCelebrate')
    // Use an identical integrator at 1×, 2× and 3×, including the last shot.
    this.world.impact = this.hitStop > 0
    if (this.world.impact) this.hitStop -= dt
    const step = this.world.impact ? dt * 0.37 : dt
    const speed =
      this.battle.eclipse?.dead &&
      this.battle.plan.boss !== 'eclipse' &&
      !this.world.still &&
      this.view.preferences?.cinema !== false
        ? 1
        : this.copy.speed
    for (let n = 0; n < speed && !this.battle.result; n++) {
      this.view.ordnance.advance(step)
      this.battle.tick(step)
    }
    if (this.battle.result) this.finish()
  }
  draw(dt) {
    if (['draft', 'junction', 'incident'].includes(this.phase)) {
      const text = this.untilChoice
        ? Math.ceil(this.untilChoice) + ' 秒后选推荐'
        : this.a.auto
          ? '等待手选'
          : ''
      setField(this.layer.querySelector('#ixAutoTime'), 'textContent', text)
    }
    if (!this.viewDirty && this.paused && !['junction', 'switching'].includes(this.phase)) return
    this.world.draw(dt, this.paused)
    if (this.phase === 'run' || this.phase === 'pause') refreshHUD(this)
    this.viewDirty = false
  }
  back() {
    if (this.phase === 'report') this.show(this.returnTo)
    else if (this.phase === 'switching') this.arrive()
    else if (this.phase === 'pause') this.show('run')
    else if (this.phase === 'run') this.show('pause')
    else this.host.menu()
  }
  suspend() {
    this.suspended = true
    if (this.phase === 'run') this.show('pause')
    this.untilChoice = 0
    this.continueAuto = false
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
      g = b.eclipse,
      t = b.tide
    return {
      id: this.id,
      fleet: true,
      infinity: true,
      phase: this.phase,
      page: this.page,
      time: b.time,
      hp: b.hp,
      max: b.kit.hp,
      stage: this.s.stage,
      speed: this.a.speed,
      auto: this.a.auto,
      assist: this.assist,
      wave: b.plan.wave,
      route: b.plan.route,
      boss: b.plan.boss,
      horde: b.plan.horde,
      junction: b.junction,
      policy: this.a.policy,
      countdown: this.untilChoice,
      fusions: b.fusions,
      damage: b.damage,
      report: this.phase === 'report' ? this.reportTab : null,
      pending: this.a.run,
      choices: choices(this.a.run),
      last: this.a.last,
      bestKills: this.a.bestKills,
      tide: {
        total: t.total,
        spawned: t.spawned,
        kills: t.kills,
        detonated: t.detonated,
        horns: t.horns,
        best: t.best,
      },
      cooldown: { ...b.cool },
      focus: b.focus,
      charge: b.drive.charge,
      issue: this.issue,
      targets: [...this.world.targetScreen].map(([id, p]) => ({ id, x: p.x, y: p.y })),
      living: b.enemies.length,
      suspended: !!this.suspended,
      eclipse: g && {
        id: g.e.id,
        hp: g.e.hp,
        phase: g.phase,
        age: g.age,
        attack: g.attack,
        stun: g.stun,
        dead: g.dead,
      },
    }
  }
}
