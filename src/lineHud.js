import { guardTrain, guardStatus, radioBusy, freightBonus, warning, pinpoint } from './freightRun.js'
import { realms } from './meridian.js'
import { inRange, support, targetCourier } from './voyage.js'
import { offeredDepth, premium } from './cataclysm/abyss.js'
import { icon } from './icons.js'
import { branchOptions } from './line.js'
import { grip, updateOrder, crossing } from './lineBattle.js'
import { depart } from './fleetHunt.js'
import { recommendedThreat } from './huntBattle.js'
import { stations } from './railNetwork.js'
import { audio } from './audio.js'

const button = (id, label, kind = '') =>
  `<button type="button" data-f="ride" data-id="${id}" class="${kind}">${label}</button>`
const label = (title, sub) => `<span class="lr-copy"><strong>${title}</strong><small>${sub}</small></span>`
export const lineRadio = () => '<div id="lineRadio" hidden></div>'
const boon = ['到站多回收 12% 铆币', '已接通随车护盾', '每 6 秒发射双联火箭']

// Keep the actual buttons mounted while their meter is moving. Otherwise
// pointerdown and pointerup on a slow WebView may land on different nodes.
function paint(el, kind, build) {
  if (el.dataset.card === kind) return
  el.classList.remove('lr-ready')
  el.dataset.card = kind
  el.innerHTML = build()
  el.hidden = !kind
}
function distress(el, c, r, auto) {
  const p = c.person,
    aim = c.phase === 'aim'
  const face = `<span class="radioFace" aria-hidden="true" style="--column:${r.member * 50}%"></span>`
  const copy =
    c.phase === 'approach'
      ? [p.name + ' · 路旁求救', p.hail]
      : c.phase === 'lost'
        ? [p.name + ' · 信号丢失', '下一轮还有救援机会']
        : c.phase === 'transfer'
          ? [p.name + ' · 接应成功', p.reply]
          : [p.name + ' · 已上车', boon[r.member]]
  paint(
    el,
    'call-' + c.phase,
    () =>
      face +
      (aim
        ? `<span class="lr-copy"><strong>${p.name} · 对准绿区 <em></em></strong><span class="lr-wire"><i></i><b></b></span></span>` +
          button('tow', '接应', 'lr-target')
        : label(...copy)),
  )
  if (!aim) return
  const zone = el.querySelector('.lr-wire i'),
    marker = el.querySelector('.lr-wire b')
  zone.style.left = (p.sockets[c.latched] - p.width / 2) * 100 + '%'
  zone.style.width = p.width * 100 + '%'
  marker.style.left = c.position * 100 + '%'
  el.classList.toggle('lr-ready', c.inside)
  const text = el.querySelector('em'),
    target = el.querySelector('.lr-target')
  const progress = c.latched + 1 + '/' + p.sockets.length
  if (text.textContent !== progress) text.textContent = progress
  const action = c.miss ? '再瞄准' : c.inside ? '接应！' : auto ? '自动接应' : '接应 F'
  if (target.textContent !== action) target.textContent = action
  target.setAttribute('aria-label', '接应' + p.name + '，进度 ' + progress)
}
export function updateRadio(f) {
  if (f.hunt || f.page !== 'fight') return
  const el = f.main.querySelector('#lineRadio')
  if (!el) return
  const b = f.battle,
    r = b.ride,
    l = f.s.line
  if (!r || b.waiting || b.result) return paint(el, '', () => '')
  if (r.call) return distress(el, r.call, r, b.leg.crew)
  const a = r.incoming
  if (a) {
    paint(
      el,
      'duel',
      () =>
        icon('shot', 26) +
        label(a.name + ' · 并轨', '准备接战 · 可绕开') +
        button('evade', '避让') +
        button('engage', '迎击', 'lr-primary') +
        '<i class="lr-deadline"></i>',
    )
    el.querySelector('.lr-deadline').style.transform = 'scaleX(' + Math.max(0, a.left / 3.8) + ')'
  } else if (!f.showDuty && r.message && b.time < r.until) {
    paint(
      el,
      'voice-' + r.until + '-' + r.chapter,
      () =>
        icon('radio', 23) +
        (r.storm && !r.chapter
          ? label('追踪信号 · 乔禾', r.message)
          : label(r.message, '前往' + stations[b.leg.to].name)),
    )
  } else if (r.turn >= 0 && !l.forks[r.turn] && b.time < 5.1) {
    const opts = branchOptions(r)
    paint(
      el,
      'turn-' + r.turn + '-' + !!r.storm,
      () =>
        `<span class="lr-fork">${icon('route', 18)}岔道</span>` +
        opts.map(([name, , effect], i) => button(i + 1, label(name, effect.split(' · ').at(-1)))).join('') +
        '<i class="lr-deadline"></i>',
    )
    el.querySelector('.lr-deadline').style.transform = 'scaleX(' + Math.max(0, 1 - b.time / 5.1) + ')'
  } else if (offeredDepth(b)) {
    const layer = offeredDepth(b)
    const bonus = premium(layer)
    paint(
      el,
      'abyss-' + layer,
      () =>
        label('自选挑战 · 第 ' + layer + ' 层', '双重封锁 · 额外 ' + bonus.stars + ' 星晶') +
        button('beacon', '火种') +
        button('abyss', '深渊', 'lr-abyss') +
        '<i class="lr-deadline"></i>',
    )
    el.querySelector('.lr-deadline').style.transform = 'scaleX(' + Math.max(0, 1 - b.time / 6.5) + ')'
  } else if (r.chapter === 4 && b.time < 6.5 && !l.beacon && !r.depth) {
    paint(
      el,
      'beacon',
      () =>
        icon('flame', 24) +
        label('护送火种', '首领耐久 +25% · 到站铆币 +50%') +
        button('beacon', '点亮', 'lr-primary') +
        '<i class="lr-deadline"></i>',
    )
    el.querySelector('.lr-deadline').style.transform = 'scaleX(' + Math.max(0, 1 - b.time / 6.5) + ')'
  } else if (convoyRadio(el, b)) return
  else if (b.enemies.some((e) => e.special === 'titan' && e.mark)) {
    paint(el, 'strike', () => icon('shot', 25) + label('铁脊巨兽 · 蓄力', '发射主炮，打断重击并击穿装甲'))
  } else if (!f.showDuty && b.time < 2.85 && r.chapter === 0 && !r.started && f.s.network.legs === 0) {
    paint(el, 'first', () => icon('train', 23) + label('列车长已就位', '炮塔自动开火 · 点敌人集火'))
  } else if (!f.showDuty && voyageRadio(el, b)) return
  else paint(el, '', () => '')
}
function convoyRadio(el, b) {
  const status = guardStatus(b)
  if (!status || radioBusy(b)) return false
  const f = b.freighter
  const done = f.index >= 3
  if (done) {
    paint(
      el,
      'secured-' + f.crates + '-' + f.perfect,
      () =>
        icon('chest', 25) +
        label(
          '工务车脱险 · ' + f.crates + '/3 箱',
          f.crates
            ? '精准 ' + f.perfect + ' 次 · 到站铆币 +' + freightBonus(f) + '%'
            : '按原计划到站，常规奖励保留',
        ),
    )
    return true
  }
  paint(
    el,
    'freight',
    () =>
      icon('shield', 27) +
      `<span class="lr-copy"><strong></strong><small></small>
      <i aria-hidden="true" class="rvTrack" style="--pinpoint:${(100 * pinpoint) / warning}%"><i></i></i>
    </span>` +
      button('guard', '开盾 F', 'lr-target'),
  )
  const set = (sel, value) => {
    const elem = el.querySelector(sel)
    if (elem.textContent !== value) elem.textContent = value
  }
  set('strong', '护送工务车 · ' + f.crates + '/3 箱')
  const next = '第 ' + (f.index + 1) + ' 击 · '
  set(
    'small',
    f.guarded
      ? f.aim
        ? '精准拦截 · 额外 +5%'
        : '本次有盾保护'
      : status.open
        ? next + (status.precise ? '精准窗口' : '等指针进绿区')
        : status.automatic
          ? '列车长掩护 · 可接管'
          : '弹袭将至，准备开盾',
  )
  const buttonEl = el.querySelector('button')
  buttonEl.disabled = !status.open
  set('button', f.guarded ? '防护中' : status.precise ? '精准开盾' : status.open ? '开盾 F' : '准备')
  const phase = f.guarded ? 'safe' : status.precise ? 'perfect' : status.open ? 'incoming' : 'approach'
  if (buttonEl.dataset.phase !== phase) {
    buttonEl.dataset.phase = phase
    buttonEl.setAttribute('aria-keyshortcuts', 'F')
    buttonEl.setAttribute('aria-label', next + buttonEl.textContent)
  }
  el.classList.toggle('lr-ready', status.precise || f.aim)
  const pointer = el.querySelector('.rvTrack i')
  pointer.style.left = 100 - 100 * Math.min(1, Math.max(0, status.left) / warning) + '%'
  return true
}
function voyageRadio(el, b) {
  const v = b.voyage
  // A giant's weak points and interrupt prompt have priority. Automatic
  // support still arrives on time while the controls are occupied.
  if (!v || !b.leg || b.siege?.e?.hp > 0 || b.ambush?.active) return false
  const realm = realms[v.realm]
  const face = '<i class="postFace postArt" data-land="' + realm.key + '" aria-hidden="true"></i>'
  if (inRange(b)) {
    paint(
      el,
      'relay-' + v.realm,
      () =>
        face +
        label(realm.host + ' · 沿途支援', '维修加盾 或 装填增伤') +
        button('cover', '抢修') +
        button('charge', '超载', 'lr-primary') +
        '<i class="lr-deadline"></i>',
    )
    el.querySelector('.lr-deadline').style.transform = 'scaleX(' + Math.max(0, (25 - b.time) / 6.4) + ')'
  } else if (v.choice && b.time - v.choiceAt < 2.8) {
    paint(
      el,
      'boost-' + v.realm + v.choice,
      () =>
        face +
        label(
          v.at + (v.choice === 'cover' ? ' · 抢修' : ' · 超载'),
          v.choice === 'cover' ? '回复 22% 耐久 · 18% 护盾' : '主炮就绪 · 18 秒内伤害 +25%',
        ),
    )
  } else if (v.signalAt && b.time - v.signalAt < 3) {
    paint(
      el,
      'mail-' + v.realm + v.delivered,
      () =>
        face +
        label(
          v.delivered ? '夺回邮袋 · 到站加奖' : '邮袋已失联',
          v.delivered ? '到站额外获得 25% 基础铆币' : '继续进站 · 保留常规奖励',
        ),
    )
  } else if (!v.delivered && !v.missed && b.time >= v.hunt - 2.6) {
    paint(
      el,
      'mail',
      () =>
        icon('journal', 24) +
        label(v.foe + ' · 夺回邮袋', '6 秒内击破 3 个金标目标') +
        button('seek', '集火 <b>0/3</b>', 'lr-primary') +
        '<i class="lr-deadline"></i>',
    )
    const target = el.querySelector('button')
    target.disabled = !b.enemies.some((e) => e.courier)
    const count = v.secured + '/3'
    if (target.querySelector('b').textContent !== count) target.querySelector('b').textContent = count
    el.querySelector('.lr-deadline').style.transform =
      'scaleX(' + Math.min(1, Math.max(0, (v.hunt + 6 - b.time) / 6)) + ')'
  } else if (b.time >= 13.6 && b.time < 18.3) {
    // The first transmission introduces the region. Subsequent greetings
    // belong to the destination rather than repeating on every leg.
    const stop = stations[b.leg.to]
    const opening = b.leg.serial === 0 || stations[b.leg.from].realm !== v.realm
    paint(
      el,
      'broadcast-' + b.leg.to,
      () => face + label(realm.faction + ' · ' + realm.host, opening ? realm.call : stop.call),
    )
  } else return false
  return true
}
export function rideCommand(f, id) {
  const b = f.battle,
    s = f.s
  const inTactics = f.modal?.kind === 'tactics' && id === 'park' && b.ride
  if (f.hunt || f.page !== 'fight' || (f.modal && !inTactics)) return
  if (id === 'auto') {
    s.line.auto = !s.line.auto
    f.toast(s.line.auto ? '列车长自动使用主炮与抢修' : '手动主炮与抢修 · 炮塔继续开火')
  } else if (id === 'park') {
    s.line.standby = !s.line.standby
    f.toast(s.line.standby ? '本程结束后回车站' : '列车将连续行驶')
  } else if (f.paused || !b.ride || b.result) return
  else if (id === 'guard') return guardTrain(b)
  else if (id === 'tow') return grip(b)
  else if (id === 'seek') return targetCourier(b)
  else if (id === 'charge' || id === 'cover') {
    if (!support(b, id)) return
    audio.fx('tap')
  } else if (id === 'evade' || id === 'engage') {
    const a = b.ride.incoming
    if (!a) return
    const level = s.line.duel?.level || recommendedThreat(s, a.id)
    if (!crossing(b, level, id === 'evade')) return
    f.savePoint()
    if (id === 'engage') return depart(f, a.id, level, true)
  } else if (!updateOrder(b, id === 'beacon' || id === 'abyss' ? id : Number(id))) return
  f.savePoint()
  updateRadio(f)
  f.refresh()
  if (inTactics) {
    f.drawModal(true)
    f.box.querySelector('[data-id="park"]')?.focus({ preventScroll: true })
  }
}
export function rideEvent(f, key, value) {
  if (key === 'cable') {
    const sound = {
      approach: 'inRange',
      ready: 'inRange',
      lock: 'latched',
      miss: 'slip',
      transfer: 'ding',
      lost: 'slip',
    }
    if (sound[value]) audio.fx(sound[value])
    if (value === 'transfer') f.savePoint()
  } else if (key === 'rival') audio.fx('warning0')
  else if (key === 'switch') {
    f.savePoint()
    audio.fx('ding')
  } else if (key === 'rupture') f.toast('重击打断 · 装甲已击穿')
}
