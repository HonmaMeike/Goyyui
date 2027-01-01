import { syncGallery } from '../bell/gallery.js'
import { bellPin, syncBellPin, bellPanel, bellAction } from '../bell/dispatch.js'
import { departureTime } from './framing.js'
import { stagePin } from '../stageStatus.js'
import { tidePin, syncTidePin, tidePanel, tideAction } from '../tide/dispatch.js'
import { bestFit, fitResult } from '../autoFit.js'
import { canUndoFit, undoFit } from '../fleetFormations.js'
import { trainLimit } from '../loadout.js'
import { atDesk, desk, stationPins, syncPins, crewAwakening } from '../cataclysm/desk.js'
import { activeLinks } from '../cataclysm/links.js'
import { icon } from '../icons.js'
import { audio } from '../audio.js'
import { stations, visited } from '../railNetwork.js'
import { arrivalLabel, nextCaption, suggestion } from '../line.js'
import { carArt, carName } from '../equipmentArt.js'
import { compact, weapons } from '../fleetCatalog.js'
import { reorder } from '../fleetFormations.js'
import { upgrade, carPrice } from '../fleetState.js'
import { settleAbsence } from '../fleetPilot.js'
import { hasLedger, adState, resumePendingClock } from '../gameRewards.js'
import { partCost, promote } from '../fleetGear.js'
import { carLimit, carGate } from '../fleetProgress.js'
import { passengers } from '../fleetCast.js'
import { portrait } from '../fleetCards.js'
import { heads, types, cruiseTips } from '../arena/catalog.js'
import { rankOfHead, freeRolls } from '../arena/league.js'
import { photoBar, viewfinder, photoAction, toggleTools } from './postcard.js'
import { createDepot } from './yard.js'

const command = (act, text, symbol, disabled = false) =>
  `<button data-ui="st-${act}" class="st-ice" ${disabled ? 'disabled' : ''}>${symbol ? icon(symbol, 18) : ''}${text}</button>`
const shortcuts = {
  homeCar: '5',
  arena: '6',
  boss: '3',
  network: '4 N',
  fleet: '1 2',
  'st-camera': 'X',
  'st-reset': 'Z',
  'st-left': '[',
  'st-right': ']',
}
const action = (act, label, content, cl = '') =>
  `<button data-ui="${act}" aria-label="${label}" title="${label}" class="${cl}"${shortcuts[act] ? ` aria-keyshortcuts="${shortcuts[act]}"` : ''}>${content}</button>`
const rail = (act, text, art, label = text, tip = '') =>
  action(
    act,
    label,
    art +
      `${shortcuts[act] ? `<kbd aria-hidden="true">${shortcuts[act][0]}</kbd>` : ''}<strong>${text}</strong>${tip ? `<small>${tip}</small>` : ''}`,
    'st-dock',
  )
const chevron = (id, label) =>
  action('st-' + id, label, icon(id === 'left' ? 'back' : 'arrow', 20), 'st-chevron')
const motor = (s) => s.arena.owned.head
const departure = (s) =>
  '出发 · ' + arrivalLabel(s) + ' · ' + nextCaption(s) + (s.pilot.on ? ' · 值守中' : '')
const face = (s) => s.cars[0].work ?? 0
const count = (s) => 1 + s.cars.reduce((n, c) => n + c.mounts.filter((m) => m.gun).length, 0)
const grade = (c) => (c.id === 'engine' ? 'Lv.' + c.lv : '★ ' + c.lv)

function badge(s) {
  return `${portrait(face(s))}<span><b>${carName(s, s.cars[0].id)}</b><small>Lv.${s.cars[0].lv}</small></span>
 <span class="st-numbers">${icon('formation', 18)} ${s.cars.length} 节 <i></i>${icon('shot', 17)} ${count(s)} 门</span>`
}
function layout(s, best, story, faces) {
  const station = stations[s.network.at].name
  const visits = visited(s) + '/' + stations.length
  const current = station + ' · ' + visits
  const now = s.arena.pending
  return `<section class="cover rail st-depot" data-id="rail" aria-label="末日列车整备站">
 <canvas id="st-world" aria-label="站台列车，可拖动旋转，点选车厢管理"></canvas>
 <div class="st-film"></div>
 <div class="st-ui">
 ${stationPins()}${tidePin()}${bellPin()}
 <button class="st-badge" data-ui="st-work" aria-label="列车总览与编组">${badge(s)}</button>
 <div class="st-name"><button type="button" data-ui="works" class="rvStation" aria-keyshortcuts="B" aria-label="铁道复兴 · ${station}，管理五境车站">${icon('lamp', 20)}<span>${station}</span><strong>复兴 ${icon('arrow', 12)}</strong></button></div>
 <nav class="st-port" aria-label="车站服务">
 ${rail('homeCar', '车厢', icon('car', 32), '车厢生活 · 同乘手记与宿舍')}
 ${rail('crew', '乘务', icon('cap', 32), '乘客与岗位')}
 ${rail('supply', '招募', icon('ticket', 27), '乘客招募和装备补给')}
 ${rail('market', '商城', icon('shop', 27), '补给商城')}
 </nav>
 <nav class="st-starboard" aria-label="战斗与铁路">
 ${rail('boss', now?.mode === 'boss' ? '续战' : '世界 BOSS', icon('beast', 32), '世界 BOSS · 环轨限时 60 秒')}
 ${rail('arena', now && now.mode !== 'boss' ? '续战' : '竞技场', icon('trophy', 32), '竞技场 · AI 排位与巅峰')}
 ${rail('network', '世界地图', icon('chart', 32), '世界地图 · 荒原铁路 · ' + current + ' · 追猎 ' + s.hunt.records.filter((r) => r.level).length + ' / 6', visits + ' 站')}
 ${rail('range', '试射', icon('turret', 32), '武器试射')}
 </nav>
 <div class="st-foot">
 <div class="st-readout"></div>
 <div class="st-controls">
 ${action('st-work', '编组与升级', icon('formation', 23) + '编组', 'st-work')}
 ${action('fleet', departure(s), icon('depart', 25) + '出发 <small>第 ' + (s.network.legs + 1) + ' 程</small><em hidden>值守中</em>', 'st-depart')}
 </div></div>
 <div class="st-extra">
 ${action('network', '查看行程 · ' + arrivalLabel(s), icon('route', 18) + '<span><b>下一站 · ' + stations[suggestion(s)].short + '</b><small>' + nextCaption(s) + '</small></span>' + icon('arrow', 14), 'st-line')}
 </div>
 <div class="st-tools">
 ${action('help-rail', '末日列车操作指南', icon('help', 18))}
 ${action('log-rail', '末日列车存档', icon('save', 18))}
 ${action('st-camera', '观景模式 · 隐藏界面', icon('photo', 18))}
 </div>
 <div class="st-portraits" role="group" aria-label="车队立绘">${faces}</div>
 </div>
 <div class="st-drawer" hidden></div>
 <div class="st-note" role="status" hidden></div>
 ${photoBar()}
 <div class="st-leaving" hidden><div>${icon('speed', 22)}驶离${station}</div>${command('skip', '跳过', 'arrow')}</div>
 </section>`
}
function dispatch(title, info, button) {
  return `<header class="rrDispatch">
    <div><b>${title}</b><small>${info}</small><span></span></div>
    ${button}${command('close', '完成', 'check')}
  </header>`
}
function workCard(s, c, undo) {
  const links = activeLinks(s.cars)
  const own = c.id === 'engine'
  const price = own ? carPrice(c) : partCost(c.lv)
  const amount = own ? s.coins : s.gear.car.parts[c.id]
  const capped = c.lv >= carLimit(s, c)
  const actionLabel = own ? '机车升级' : '车厢升星'
  const traction = capped && carGate(s, c, c.lv + 1) === 'traction'
  const cause = capped
    ? traction
      ? '动力不足'
      : '需提高工程等级'
    : amount < price
      ? own
        ? '铆币不足'
        : '同型零件不足'
      : ''
  const pay = own ? '铆币' : '零件'
  const message = `${pay} ${compact(amount)} / ${compact(price)}${cause ? ' · ' + cause : ''}`
  const rows = s.cars
    .map(
      (
        item,
        i,
      ) => `<button data-ui="st-choose${i}" data-car="${i}" class="${links.some((link) => link.from === i - 1) ? 'rrCoupled' : ''}" aria-pressed="${c === item}">
  ${carArt(s, item.id)}${i && s.cars.length > 3 ? '<span class="st-grip" title="拖动车厢换位，滑动下方名称浏览"></span>' : ''}<b>${carName(s, item.id)}</b><small>${grade(item)}</small>
 </button>`,
    )
    .join('')
  const post = c.work === null ? '空闲岗位' : passengers[c.work].name
  const mounted = own
    ? types[motor(s)].name
    : c.mounts
        .filter((x) => x.gun)
        .map((t) => weapons[t.gun].name)
        .join('、') || (c.mounts.length ? '尚未装备炮塔' : '辅助车 · 无炮位')
  const header = dispatch(
    '列车编组',
    `${s.cars.length}/${trainLimit} 节 · 待命 ${s.reserve.length} · 联动 ${links.length}`,
    action('rapid', '一键升级', icon('power', 16) + '一键升级', 'st-ice st-quick'),
  )
  return `${header}
 <div class="ct-inline">${command('links', '联动编组', 'formation')}${undo ? command('undoFit', '撤销配装', 'back') : command('bestFit', '一键最佳配装', 'gear')}${command('vault', '传奇组件', 'hex')}</div>
 <div class="st-order">${rows}</div>
 <div class="st-pair rrDuty"><b>${carName(s, c.id)} ${grade(c)}</b><span>${c.work === null ? '' : portrait(c.work)}${post} · ${mounted}</span></div>
 <div class="st-pair rrCost"><small>${message}</small>
 <div>${own ? command('heads', '车头库', 'train') : command('earlier', '前移', 'back', s.cars.indexOf(c) <= 1) + command('later', '后移', 'arrow', c === s.cars.at(-1))}</div></div>
 <div class="st-row st-manage">${action('garage', '管理炮位和乘客', icon('tune', 17) + '进车库', 'st-ice')}
 ${action('showroom', '检阅模型与试听音效', icon('orbit', 16) + '检阅', 'st-ice')}
 ${traction ? command('motor', '去升车头', 'train') : command('upgrade', actionLabel, 'power', !!cause)}</div>`
}
function headsCard(s) {
  const a = s.arena,
    locked = !!a.pending && a.pending.mode !== 'fair'
  return `${dispatch('选择车头', '使用中 · ' + heads[motor(s)].name, command('work', '编组', 'back'))}
 <div class="st-order">${heads
   .map(
     (
       h,
       i,
     ) => `<button data-ui="st-head${i}" aria-pressed="${motor(s) === i}" ${!a.engines[i] || locked ? 'disabled' : ''}>
 <i class="ar-unit" data-skin="${i}"></i><b>${h.name}</b><small>${a.engines[i] ? '进阶 ' + rankOfHead(a.engines[i]) : '未获得'}</small></button>`,
   )
   .join('')}</div>
 <div class="st-pair"><b>${types[motor(s)].name}</b><span title="${cruiseTips[motor(s)]}">${locked ? '对局进行中，暂时锁定' : cruiseTips[motor(s)]}</span></div>
 ${crewAwakening(s)}
 <div class="st-row">${command('work', '返回编组', 'back')}${action('hangar', a.pending ? '继续竞技场对局' : '打开竞技场车头库', a.pending ? icon('play', 18) + '继续对局' : icon('ticket', 19) + '图纸抽取 · ' + freeRolls(a), 'st-ice')}</div>`
}
export class Depot {
  constructor(slot, best, story, faces, onStart, records = {}) {
    this.records = records
    this.slot = slot
    this.s = slot.snapshot()
    this.focus = 0
    this.guided = !slot.value.run
    this.guideLevel = this.s.cars[0].lv
    this.go = onStart
    this.abort = new AbortController()
    const container = document.querySelector('#covers')
    container.innerHTML = layout(this.s, best, story, faces)
    this.el = container.querySelector('.st-depot')
    this.foot = this.el.querySelector('.st-foot')
    this.drawer = this.el.querySelector('.st-drawer')
    this.notice = this.el.querySelector('.st-note')
    this.canvas = this.el.querySelector('#st-world')
    this.film = this.el.querySelector('.st-film')
    this.refresh()
    this.listen()
    this.due = performance.now() + 65
    this.last = 0
    if (slot.message) this.notify(slot.message)
  }
  get car() {
    return this.s.cars[this.focus]
  }
  guide() {
    this.guided = true
    this.guideLevel = this.s.cars[0].lv
    this.sheet = ''
    this.choose(0)
    this.el.querySelector('.st-controls .st-work').focus({ preventScroll: true })
  }
  refresh() {
    const c = this.car,
      s = this.s
    const lesson = this.guided && !this.focus && !this.slot.message
    const ready = c.lv > this.guideLevel || c.lv >= carLimit(s, c) || s.coins < carPrice(c)
    const hint = ready ? '点「出发」沿铁路探索' : '点「编组」升级机车'
    this.el.dataset.guide = lesson ? (ready ? 'depart' : 'work') : ''
    this.el.querySelector('.st-readout').innerHTML =
      `<button data-ui="st-work" aria-label="管理${carName(s, c.id)}">
   ${carArt(s, c.id)}<b>${carName(s, c.id)} <small>${grade(c)}</small>${lesson ? `<i>${hint}</i>` : ''}</b></button>
   ${stagePin(s)}${chevron('left', '上一节')}<span>${this.focus + 1}<em> / ${s.cars.length}</em></span>${chevron('right', '下一节')}`
    this.el.querySelector('.st-badge').innerHTML = badge(s)
    this.el.querySelector('.st-name span').textContent = stations[s.network.at].name
    const start = this.el.querySelector('.st-depart')
    start.querySelector('small').textContent = '第 ' + (s.network.legs + 1) + ' 程'
    start.querySelector('em').hidden = !s.pilot.on
    start.title = departure(s)
    start.setAttribute('aria-label', start.title)
    this.caption = nextCaption(s)
    syncPins(this)
    syncTidePin(this)
    syncBellPin(this)
    this.foot.hidden = !!this.sheet
    this.drawer.hidden = !this.sheet
    this.el.classList.toggle('st-manage', !!this.sheet)
    const switched = this.openPanel !== this.sheet
    if (switched && !this.slot.message) this.notice.hidden = true
    this.openPanel = this.sheet
    this.frameDispatch = true
    this.el.classList.toggle('tdDesk', this.sheet === 'tide')
    this.el.classList.toggle('brDesk', this.sheet === 'bell')
    const panel = bellPanel(this) || tidePanel(this) || desk(this)
    this.el.classList.toggle('ct-full', !!panel)
    this.drawer.classList.toggle('ct-sheet', !!panel)
    if (!panel && this.gallery) {
      this.gallery.destroy()
      this.gallery = null
      this.el.classList.remove('brInspect')
    }
    if (this.sheet) {
      const offset = switched ? 0 : this.drawer.querySelector('.ct-body')?.scrollTop || 0
      this.drawer.innerHTML =
        panel || (this.sheet === 'heads' ? headsCard(s) : workCard(s, c, canUndoFit(s, this.fitChange)))
      if (panel) {
        this.drawer.querySelector('.ct-body').scrollTop = offset
        if (this.gallery || this.sheet === 'bell') syncGallery(this)
        this.invalidate()
        return
      }
      if (lesson && this.sheet === 'work') {
        const arrow = this.drawer.querySelector(ready ? '[data-ui="st-close"]' : '[data-ui="st-upgrade"]')
        arrow.classList.add('st-next')
        this.drawer.querySelector('.rrDispatch span').textContent = ready ? '完成后点出发' : '先升一级车头'
      }
      this.drawer
        .querySelector('[aria-pressed="true"]')
        ?.scrollIntoView({ inline: 'center', block: 'nearest' })
    }
    this.invalidate()
  }
  notify(text) {
    this.notice.hidden = false
    this.notice.textContent = text
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      this.notice.hidden = true
    }, 3100)
  }
  invalidate() {
    this.due = 0
    this.until = performance.now() + 925
  }
  initialize() {
    if (this.failed || this.world) return
    try {
      this.world = createDepot(this.canvas, this.film, this.s, this.focus)
    } catch {
      this.fallback()
    }
  }
  fallback() {
    this.world?.destroy()
    this.world = null
    this.failed = true
    if (this.gallery) syncGallery(this)
    this.el.classList.add('st-still')
    this.el.querySelector('[data-ui="st-camera"]').hidden = true
    this.photo = false
    this.sync()
    this.notify('当前设备未能开启 3D 预览，仍可管理列车和备份。')
  }
  frame(t, hidden) {
    // Keep the station still while the open drawer is running the battles.
    if (hidden || document.hidden || t < this.due || this.failed || this.trial?.busy) return
    this.initialize()
    const world = this.world
    if (!world) return
    // Departure is a timed camera move, not a physics simulation. Counting
    // fixed steps stretches the two-second transition on slow renderers.
    const delta = this.last ? Math.max(0, (t - this.last) * 0.001) : 0.016
    let dt = Math.min(0.163, delta)
    this.last = t
    if (this.leaving) {
      this.progress += delta
      const next = departureTime(this.renderedDeparture, this.progress)
      if (next >= 2.054) return this.finish()
      dt = next - this.renderedDeparture
      this.renderedDeparture = next
    }
    const still = t > this.until && !this.leaving
    this.due = t + (this.leaving ? 12 : world.soft && still ? 1000 : 32)
    try {
      if (this.frameDispatch) {
        world.frameDispatch(this.sheet === 'work' || this.sheet === 'heads' ? this.drawer : null)
        this.frameDispatch = false
      }
      if (this.gallery) {
        world.exhibit(this.gallery, dt)
        if (world.low) this.due = t + 80
        return
      }
      if (this.sheet === 'bell') return
      world.draw(dt)
      // On CPU-backed WebGL a cinema frame can take seconds. After each
      // input, paint once and wake for the end of a greeting or a new input.
      if (world.low && !this.leaving) this.due = world.nextPose()
    } catch {
      this.fallback()
      if (this.leaving) this.finish()
    }
  }
  resize() {
    this.world?.resize()
    this.frameDispatch = true
    this.drawer
      .querySelector('[aria-pressed="true"]')
      ?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    this.invalidate()
  }
  choose(i) {
    const n = this.s.cars.length
    this.focus = (i + n) % n
    this.world?.select(this.focus)
    this.refresh()
  }
  rebuild() {
    try {
      this.world?.refit(this.s, this.focus)
    } catch {
      this.fallback()
    }
    this.invalidate()
  }
  persist(msg, rebuild = false) {
    if (!this.slot.persist(this.s) && !this.slot.message) {
      this.s = this.slot.snapshot()
      msg = '无法保存这次操作，保留上次进度。'
    }
    if (rebuild) {
      this.trial = null
      this.rebuild()
    }
    this.refresh()
    this.notify(this.slot.message || msg)
  }
  // Settle the unattended period against the old roster and equipment.
  // If the pilot just spent resources, show the new prices before taking input.
  settleForEdit() {
    const s = this.s
    if (hasLedger) resumePendingClock(s, adState().book)
    const { report } = settleAbsence(s)
    if (!report) return false
    this.persist('离线值守 ' + report.wins + ' 胜 · 编组和资源已更新', true)
    return true
  }
  move(to) {
    if (this.settleForEdit()) return
    const next = this.s.cars[to]
    if (!next || !reorder(this.s, this.car.id, next.id)) return
    this.focus = to

    this.persist('已调整车厢顺序', true)
  }
  act(id) {
    if (this.leaving) return id === 'skip' && this.finish()
    const { s } = this
    if (this.photo && id !== 'camera' && id !== 'reset') return photoAction(this, id)
    if (bellAction(this, id) || tideAction(this, id) || atDesk(this, id)) return
    if (/^choose\d+$/.test(id)) return this.choose(Number(id.slice(6)))
    if (/^head\d+$/.test(id)) {
      const k = Number(id.slice(4))
      if (!s.arena.engines[k] || (s.arena.pending && s.arena.pending.mode !== 'fair')) return
      if (this.settleForEdit()) return
      s.arena.owned.head = k
      audio.fx('fit')
      this.persist('已换装' + heads[k].name, true)
      return
    }
    switch (id) {
      case 'left':
        return this.choose(this.focus - 1)
      case 'right':
        return this.choose(this.focus + 1)
      case 'earlier':
        return this.move(this.focus - 1)
      case 'later':
        return this.move(this.focus + 1)
      case 'close':
        this.sheet = ''
        break
      case 'heads':
        this.sheet = 'heads'
        break
      case 'motor':
        return this.choose(0)
      case 'work':
        this.sheet = 'work'
        this.settleForEdit()
        break
      case 'camera':
        if (this.sheet) return
        this.photo = !this.photo
        this.sync()
        viewfinder(this)
        return this.invalidate()
      case 'reset':
        if (this.photo) toggleTools(this, false)
        this.world?.reset()
        break
      case 'bestFit':
      case 'undoFit': {
        if (this.settleForEdit()) return
        if (id === 'undoFit') {
          if (undoFit(s, this.fitChange)) this.persist('已撤销配装', true)
          this.fitChange = null
        } else {
          this.fitChange = bestFit(s)
          this.persist(fitResult(this.fitChange), true)
        }
        return
      }
      case 'upgrade': {
        if (this.settleForEdit()) return
        const c = this.car
        if (c.id === 'engine' ? upgrade(s, c.id) : promote(s, 'car', c.id)) {
          audio.fx('reforge')
          this.persist(carName(s, c.id) + ' · ' + grade(c), true)
        }
        return
      }
    }
    this.refresh()
  }
  sync() {
    const cinema = this.photo || this.leaving
    document.querySelector('#library').classList.toggle('st-cinema', !!cinema)
    if (cinema) this.notice.hidden = true
    this.el.querySelector('.st-ui').hidden = !!cinema
    this.el.querySelector('.st-minimal').hidden = !this.photo
    if (!this.photo) this.el.querySelector('.st-guest').hidden = true
    this.el.querySelector('.st-leaving').hidden = !this.leaving
  }
  back() {
    if (this.leaving) {
      this.finish()
      return true
    }
    if (this.photo) {
      if (!this.el.querySelector('.st-optics').hidden) toggleTools(this, false)
      else this.act('camera')
      return true
    }
    if (this.sheet) {
      this.act(this.sheet === 'heads' ? 'work' : 'close')
      return true
    }
    return false
  }
  depart(mode) {
    if (this.leaving) return
    if (this.photo) return
    if (this.sheet) {
      this.sheet = ''
      this.refresh()
    }
    this.initialize()
    audio.prepare(['wind' + motor(this.s), 'gun-burst', 'hurt', 'dodge', 'roar' + this.s.tempest.quarry])
    audio.fx('depart')
    this.departMode = mode
    if (!this.world || this.world.soft) return this.go(mode)
    this.leaving = true
    this.progress = 0
    this.renderedDeparture = 0
    this.last = 0
    this.world.leave()
    this.sync()
    this.invalidate()
  }
  finish() {
    if (!this.leaving) return
    this.leaving = false
    this.go(this.departMode)
  }
  snapshot() {
    return {
      focus: this.focus,
      sheet: this.sheet,
      photo: !!this.photo,
      leaving: !!this.leaving,
      failed: !!this.failed,
      order: this.s.cars.map((c) => c.id),
      level: this.s.cars[0].lv,
      tempest: this.s.tempest,
      tide: this.s.tide,
      bell: this.s.bell,
      exhibit: this.gallery?.index,
      coins: this.s.coins,
      head: motor(this.s),
      guide: this.el.dataset.guide,
      view: this.world?.snapshot(),
    }
  }
  destroy() {
    this.abort.abort()
    this.gallery?.destroy()
    this.world?.destroy()
    this.world = null
    clearTimeout(this.timer)
    this.leaving = false
    this.photo = false
    document.querySelector('#library').classList.remove('st-cinema')
  }

  listen() {
    this.canvas.addEventListener('webglcontextrestored', () => this.invalidate(), {
      signal: this.abort.signal,
    })
    document.addEventListener(
      'visibilitychange',
      () => {
        this.last = 0
        if (!document.hidden) this.invalidate()
      },
      { signal: this.abort.signal },
    )
    const add = (type, fn) =>
      this.el.addEventListener(type, fn, { signal: this.abort.signal, passive: false })
    add('change', (e) => {
      if (this.photo && this.shot === 5 && e.target.matches('.st-guest select')) this.act('guest')
    })
    const fingers = new Map()
    let moved = false,
      start,
      pinch,
      drag,
      target,
      stepPress,
      blockClick = false
    const distance = () => {
      const [p, q] = fingers.values()
      return Math.max(12, Math.hypot(p.x - q.x, p.y - q.y))
    }
    // On long trains, swipe the labels to browse or drag the top of a
    // carriage to reorder it. Holding at either edge reveals off-screen cars.
    let scrolling = 0
    const pointAt = (x, y) => {
      target?.classList.remove('st-hover')
      target = document.elementFromPoint(x, y)?.closest('button[data-car]')
      if (Number(target?.dataset.car) > 0) target.classList.add('st-hover')
    }
    const autoPan = () => {
      scrolling = 0
      if (!drag?.moved || !drag.button.isConnected) return
      const { strip, px, py } = drag
      const r = strip.getBoundingClientRect()
      const gap = 32
      const v = px < r.left + gap ? -1 : px > r.right - gap ? 1 : 0
      if (!v || py < r.top || py > r.bottom) return
      const prev = strip.scrollLeft
      strip.scrollLeft += v * 7
      pointAt(px, py)
      if (strip.scrollLeft !== prev) scrolling = requestAnimationFrame(autoPan)
    }
    const endDrag = () => {
      if (scrolling) cancelAnimationFrame(scrolling)
      scrolling = 0
      drag?.button.classList.remove('st-drag')
      target?.classList.remove('st-hover')
      drag = target = null
    }
    this.abort.signal.addEventListener('abort', endDrag, { once: true })
    add('pointerdown', (e) => {
      blockClick = false
      stepPress = null
      if (this.leaving || e.button !== 0) return
      const { clientX: x, clientY: y, pointerId: id } = e
      // A preceding touch drag can suppress the browser's compatibility
      // click. Track a clean tap on the two non-destructive reorder controls.
      if (e.isPrimary && e.pointerType === 'touch' && !drag && !fingers.size) {
        const step = e.target.closest('button[data-ui="st-earlier"],button[data-ui="st-later"]')
        if (step && !step.disabled) {
          stepPress = { button: step, x, y, id }
          return
        }
      }
      const button = e.target.closest('button[data-car]')
      if (button && e.isPrimary) {
        const strip = button.closest('.st-order')
        if (
          e.pointerType === 'touch' &&
          strip.scrollWidth > strip.clientWidth &&
          button.querySelector('.st-grip') &&
          !e.target.closest('.st-grip')
        )
          return
        drag = { id, x, y, button, strip, i: Number(button.dataset.car) }
        button.setPointerCapture(id)
        return
      }
      if (e.target !== this.canvas) return
      fingers.set(id, { x, y })
      this.canvas.setPointerCapture(id)
      if (fingers.size === 1) {
        moved = false
        start = { x, y }
      } else {
        moved = true
        pinch = distance()
      }
    })
    add('pointermove', (e) => {
      const { clientX: x, clientY: y, pointerId: id } = e
      if (stepPress?.id === id && Math.hypot(stepPress.x - x, stepPress.y - y) > 10) stepPress.moved = true
      if (drag?.id === id && drag.i > 0 && Math.hypot(drag.x - x, drag.y - y) > 11) {
        drag.moved = true
        drag.px = x
        drag.py = y
        drag.button.classList.add('st-drag')
        pointAt(x, y)
        if (!scrolling) scrolling = requestAnimationFrame(autoPan)
      }
      if (!fingers.has(id) || !this.world) return
      const before = fingers.get(id)
      fingers.set(id, { x, y })
      if (fingers.size > 1) {
        const now = distance()
        this.world.scale(now / pinch)
        pinch = now
      } else {
        if (Math.hypot(x - start.x, y - start.y) > 6) moved = true
        if (moved) this.world.look(x - before.x, y - before.y)
      }
      this.invalidate()
    })
    add('pointerup', (e) => {
      const { clientX: x, clientY: y, pointerId: id } = e
      if (stepPress?.id === id) {
        const press = stepPress
        stepPress = null
        blockClick = true
        const hit = document.elementFromPoint(x, y)
        if (
          !this.leaving &&
          !press.moved &&
          Math.hypot(press.x - x, press.y - y) <= 10 &&
          !press.button.disabled &&
          press.button.contains(hit)
        ) {
          // detail=0 uses the same command path as keyboard activation.
          // Ignore the subsequent native click until the next pointerdown.
          press.button.click()
        }
        return
      }
      if (drag?.id === id) {
        const to = Number(target?.dataset.car),
          from = drag.i,
          move = drag.moved
        endDrag()
        if (move) {
          blockClick = true
          if (to > 0 && to !== from) {
            this.focus = from
            this.move(to)
          }
        }
      }
      if (!fingers.delete(id) || moved || !this.world || this.leaving) return
      if (this.photo && !this.el.querySelector('.st-optics').hidden) return toggleTools(this, false)
      const hit = this.world.pick(x, y)
      if (this.photo) {
        if (hit?.person !== undefined) this.invalidate()
        return
      }
      if (!hit) return
      if (hit.index !== undefined) {
        if (hit.index === this.focus) this.act('work')
        else this.choose(hit.index)
        audio.fx('select')
      } else {
        const p = passengers[hit.person]
        this.notify(p.name + '　' + p.quote)
        audio.fx('ding')
        this.invalidate()
      }
    })
    add('pointercancel', () => {
      stepPress = null
      fingers.clear()
      endDrag()
    })
    add('lostpointercapture', (e) => {
      if (stepPress?.id === e.pointerId) stepPress = null
      if (drag?.id === e.pointerId) endDrag()
    })
    add('wheel', (e) => {
      if (e.target !== this.canvas) return
      e.preventDefault()
      this.world?.scale(Math.exp(-e.deltaY * 0.001))
      this.invalidate()
    })
    add('click', (e) => {
      if (blockClick && e.detail) {
        e.preventDefault()
        e.stopPropagation()
        blockClick = false
      }
    })
  }
}
