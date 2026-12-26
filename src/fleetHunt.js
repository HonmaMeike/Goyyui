import { driveInfo } from './cataclysm/overdrive.js'
import { beginLine } from './line.js'
import { boardParallel, rejoin } from './crossing.js'
import { castFlash } from './supportUI.js'
import { callSupport } from './crewSupport.js'
import { ambushWon } from './roadEvents.js'
import { Pursuit, recommendedThreat } from './huntBattle.js'
import { eligible, tactics, threatLimit, targetTypes } from './huntData.js'
import { contract, instruments, cameras } from './huntUI.js'
import { audio } from './audio.js'
import { accrue } from './fleetState.js'
import { chassis } from './fleetCatalog.js'
import { advise } from './huntCrew.js'

export function huntBoard(f, index, level) {
  if (f.fromStation || f.hunt) return
  f.open('htBoard', contract(f.s, index, level))
  f.box
    .querySelector('[data-f="htSelect"][aria-pressed=true]')
    ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}
// Deliberately tracking a particular train from the map preserves the
// optional in-depth combat report. Passing trains return automatically.
export function pursueOrder(f) {
  const b = f.battle,
    order = f.s.line.duel
  if (order?.state !== 'trail' || !b.ride || b.waiting || b.result || f.hunt) return false
  const { id, level } = order
  order.state = 'active'
  b.ride.incoming = { id, name: '指定拦截', engaged: true, left: 0 }
  depart(f, id, level)
  return true
}
function orderHunt(f, id, level) {
  if (!eligible(f.s, id, level)) return
  if (f.battle.waiting) return f.toast('请先接听沿途电台')
  if (f.hunt) leaveHunt(f)
  beginLine(f.s)
  f.s.line.duel = { id, level, state: 'trail' }
  if (f.stationDoor === 'network') {
    f.savePoint()
    return f.host.takeTrain()
  }
  if (!f.battle.ride || f.battle.result) f.battle.start()
  f.stopped = false
  f.go('fight')
  return pursueOrder(f)
}
export function depart(f, index, level, intercept = false) {
  if (!eligible(f.s, index, level)) return
  const returning = f.hunt
  f.hunt = new HuntRun(f, index, level)
  f.hunt.intercept = intercept
  f.hunt.rolling = !!f.battle.ride?.incoming?.engaged
  if (f.hunt.rolling) {
    boardParallel(f.battle, f.hunt.battle)
    f.hunt.speed = f.s.speed
  }
  if (returning) f.hunt.pose = returning.pose
  f.close()
  f.host.camera.reset()
  f.go('hunt')
  f.savePoint()
  f.host.resumeClock()
  audio.fx('load')
}
export function leaveHunt(f, next = 'fight', index, level) {
  const run = f.hunt
  if (!run) return
  if (run.rolling && !run.battle.result) rejoin(f.battle, run.battle)
  f.close()
  f.host.camera.reset()
  f.host.camera.set(run.pose)
  f.hunt = null
  f.battle.refit()
  f.go(next)
  f.savePoint()
  if (index !== undefined) huntBoard(f, index, level)
}
export function huntCommand(f, button, e) {
  const cmd = button.dataset.f,
    id = button.dataset.id,
    n = Number(id)
  const { s, modal: m, hunt: run } = f,
    b = run?.battle
  switch (cmd) {
    case 'htBoard': {
      if (f.fromStation) return f.toast('先回巡航，再从战场开启追猎')
      if (id === 'unbroken') {
        const target = s.hunt.records.findIndex((r) => !r.intact)
        if (target >= 0) return huntBoard(f, target)
      }
      return huntBoard(f, id === 'spoils' ? 0 : undefined)
    }
    case 'htSelect':
      Object.assign(m, contract(s, n))
      return f.drawModal(true)
    case 'htGuide':
      return f.open('htGuide')
    case 'htLevel': {
      const high = threatLimit(s, m.id)
      m.level =
        id === 'max'
          ? high
          : id === 'rec'
            ? recommendedThreat(s, m.id)
            : n === 0
              ? 1
              : Math.max(1, Math.min(high, m.level + n))
      return f.drawModal(true)
    }
    case 'htTactic':
      if (tactics[n]) {
        if (b) b.setTactic(n)
        else s.hunt.tactic = n
        f.savePoint()
        f.drawModal(true)
      }
      return
    case 'htSuggest': {
      if (m?.kind !== 'htBoard' || run) return
      const plan = advise(s, m.id)
      if (!plan) return
      if (id === 'crew' && plan.candidate)
        return f.open('order', { mode: 'crew', worker: plan.candidate.p.id })
      return f.open('order', { mode: 'guns', gun: plan.gun })
    }
    case 'htStart':
      if (m?.kind === 'htBoard') return orderHunt(f, m.id, m.level)
      return
    case 'htRetry':
      return orderHunt(f, b.index, b.level)
    case 'htNext':
      return leaveHunt(f, 'fight', b.index + 1)
    case 'htGarage': {
      const won = !!b?.result?.win
      if (run) leaveHunt(f, 'garage')
      else f.go('garage')
      if (won) {
        const c = f.s.cars.find((c) => c.mounts.some((a) => a.gun))
        f.car = c.id
        f.render(true)
        f.open('rigs', { car: c.id, id: c.mounts.findIndex((a) => a.gun) })
      }
      return
    }
    case 'htReturn':
      if (run.intercept) return leaveHunt(f)
      return leaveHunt(f, 'fight', b.index, b.level)
    case 'htRetreat':
      return run.pause(true)
    case 'htPause':
      return run.pause()
    case 'htSkip':
      return run.skip()
    case 'htCamera':
      return run.cycle()
  }
  if (!run || run.intro || b.result || f.paused) return
  switch (cmd) {
    case 'htAim':
      return run.pick(e.clientX, e.clientY)
    case 'htUnlock':
      b.focus = -1
      b.repairTarget = -1
      run.tell('列车长接管 · ' + tactics[s.hunt.tactic][0])
      break
    case 'htSpeed':
      run.speed = run.speed === 1 ? 2 : 1
      if (run.rolling) s.speed = run.speed
      break
    case 'htAssist':
      b.assist = !b.assist
      if (run.rolling) s.line.auto = b.assist
      run.tell(b.assist ? '列车长会自动释放技能' : '手动释放技能 · 炮塔继续开火')
      break
    case 'htTarget':
      run.target(n)
      break
    case 'htCar':
      run.repair(n)
      break
    case 'htSkill':
      run.skill(id)
      break
  }
  instruments(run)
}
export class HuntRun {
  constructor(f, index, level) {
    this.f = f
    this.pose = { ...f.host.camera.pose, lens: f.host.camera.lens }
    this.speed = 1
    this.camera = 0
    this.duration = index === 5 ? 2.54 : 1.75
    this.intro = f.world.still ? 0 : this.duration
    this.outro = 0
    this.poll = 0
    this.labels = new Map()
    this.battle = new Pursuit(f.s, index, level, (key, data) => this.event(key, data))
    this.tell(index === 0 ? '点敌车集火 · 先拆动力，保住货箱' : this.battle.rival.counter, 4.6)
  }
  bind() {
    const nodes = (s) => [...this.f.main.querySelectorAll(s)]
    this.labels = new Map(nodes('[data-label]').map((el) => [el.dataset.label, el]))
    this.chips = nodes('[data-f="htTarget"]')
    this.cars = nodes('[data-f="htCar"]')
    this.skills = nodes('[data-f="htSkill"]:not(.ct-power)')
    instruments(this)
  }
  tell(msg, seconds = 2.3) {
    this.message = msg
    this.before = this.battle.time + seconds * this.speed
  }
  skip() {
    this.intro = 0
    this.f.main.querySelector('.htIntro').hidden = true
  }
  cycle() {
    this.f.host.camera.reset()
    this.camera = (this.camera + 1) % cameras.length
    this.tell(cameras[this.camera] + '镜头', 1.25)
    instruments(this)
  }
  pause(retreat = false) {
    if (this.battle.result) return
    if (retreat && this.f.modal?.kind === 'htRetreat') return this.f.back()
    if (this.f.modal?.kind === 'htPause' && !retreat) return this.f.close()
    this.f.release()
    this.f.host.camera.release()
    this.f.open(retreat ? 'htRetreat' : 'htPause')
  }
  pick(x, y) {
    if (this.f.paused || this.intro || this.battle.result || this.f.host.camera.free) return
    const unit = this.f.world.chase?.pick(x, y)
    if (unit?.section) this.target(unit.id)
    else if (unit) this.repair(unit.index)
    else this.battle.focus = -1
    instruments(this)
  }
  target(id) {
    const b = this.battle
    if (!b.target(id)) return
    const e = b.lock
    this.tell(e ? targetTypes[e.section][2] : '交回列车长')
    if (e) audio.fx('inRange')
  }
  repair(index) {
    const b = this.battle
    if (!b.selectRepair(index)) return
    this.tell(b.repairTarget < 0 ? '自动选择抢修对象' : chassis[b.hull[index].id].name + ' · 点抢修修复')
  }
  skill(id) {
    const b = this.battle
    if (!b.use(id) && id === 'repair' && !b.cool.repair) this.tell('所选车厢状态良好')
  }
  event(key, data) {
    const { f, battle: b } = this
    f.world.huntEvent(key, data)
    if (key === 'support') castFlash(f.view, data, f.world.still, f.world.cars, f.s.cars)
    switch (key) {
      case 'wreck':
        if (data.section === 'cargo') this.tell('货箱损毁 · 本场仍可结算胜利奖励')
        else if (data.section === 'ammo') this.tell('弹药殉爆 · 敌方全列受创')
        else if (data.section === 'drive') this.tell('动力中断 · 敌车减速')
        else if (data.section === 'command') this.tell('指挥车失联 · 敌方陷入混乱')
        else if (data.section === 'repair') this.tell('维修车失能 · 敌车无法修复')
        break
      case 'phase':
        this.tell(data.phase === 2 ? '方舟第二阶段 · 机群出击' : '方舟最终阶段 · 火力全开', 3)
        break
      case 'interrupt':
        this.tell('蓄力打断 · ' + targetTypes[data.section][0])
        break
      case 'disabled':
        this.tell(chassis[data.id].name + '失能 · 可紧急抢修')
        break
      case 'stolen':
        this.tell('本场货箱被抢走 · 仓库物资安全')
        break
      case 'finish':
        if (this.intercept && b.result.win) ambushWon(f.battle)
        if (this.rolling) {
          rejoin(f.battle, b)
          const node = f.main.querySelector('.htRejoin')
          node.hidden = !this.intercept
          node.textContent = b.result.win
            ? '并轨胜利 · 铆币 +' + b.result.loot.amount.coins + (b.result.loot.cargo ? ' · 货箱完整' : '')
            : '脱离追击 · 继续行驶'
        }
        this.outro = this.rolling && this.intercept ? 1.68 : f.world.still ? 0.08 : 0.98
        f.savePoint()
        audio.fx(b.result.win ? 'ding' : 'slip')
        break
    }
  }
  update(dt) {
    if (this.f.paused) return
    const { battle: b, f } = this
    if (this.intro > 0) {
      this.intro -= dt
      if (this.intro <= 0) this.skip()
      return
    }
    if (this.outro > 0) {
      f.view.ordnance.advance(dt * 0.23)
      this.outro -= dt
      if (this.outro <= 0) this.rolling && this.intercept ? leaveHunt(f) : f.open('htEnd')
      return
    }
    if (b.result) return
    for (let i = 0; i < this.speed && !b.result; i++) {
      f.view.ordnance.advance(dt)
      b.tick(dt)
    }
    this.poll -= dt
    if (this.poll <= 0 || b.result) {
      this.poll = 0.1
      accrue(f.s, Date.now(), f.battle.kit.perMin)
      instruments(this)
    }
  }
  key(e, code) {
    if (e.repeat) return
    if (this.f.modal) {
      if (code === 'KeyP' && this.f.modal.kind === 'htPause') this.f.close()
      return
    }
    if (code === 'Escape') {
      e.preventDefault()
      return this.pause(true)
    }
    if (code === 'KeyP') return this.pause()
    if (code === 'KeyC') return this.cycle()
    if (this.intro && ['Space', 'Enter'].includes(code)) {
      e.preventDefault()
      return this.skip()
    }
    if (this.intro || this.battle.result) return
    if (code === 'KeyG') callSupport(this.battle)
    if (code === 'KeyA') {
      this.battle.assist = !this.battle.assist
      if (this.rolling) this.f.s.line.auto = this.battle.assist
    }
    if (/^Digit[1-9]$/.test(code)) this.target(Number(code.at(-1)))
    const skill = { KeyS: 'awaken', KeyQ: 'pulse', Space: 'pulse', KeyE: 'repair', KeyW: 'brace' }[code]
    if (skill) this.skill(skill)
    instruments(this)
  }
  snapshot() {
    return {
      ...this.battle.snapshot(),
      drive: driveInfo(this.battle),
      assistCast: this.battle.usedSupport,
      camera: this.camera,
      intercept: !!this.intercept,
      rolling: !!this.rolling,
      intro: this.intro,
      speed: this.speed,
      positions: Object.fromEntries([...(this.f.world.chase?.spots || [])].map(([id, e]) => [id, e.point])),
    }
  }
}
