import { canAwaken } from './awaken.js'
import { awakenings } from '../cataclysm/catalog.js'
import { showCast, updatePower, castBanner, powerKey } from '../cataclysm/hud.js'
import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'
import { passengers } from '../fleetCast.js'
import { audio } from '../audio.js'
import { count, primary, panel, tool, stripTitle, btn, coachSlot, outcomeName, plus, visual } from './desk.js'
import { heads, types } from './catalog.js'
import { bossWeapons, boostWindow, protection } from './match.js'
import { bossPay, modes, titles, tierAt, freeRolls, seconds } from './league.js'
import { policies } from './opponent.js'

const ratio = (u) => Math.ceil((100 * u.hp[0]) / u.max[0]) + '%'
const unitName = (u, i) => (i ? coachSlot(u.cars[i - 1]).name : heads[u.p.head].name)
const bar = (id = '') => `<div class="ar-track"><i ${id ? `id="ar-${id}"` : ''}></i></div>`
function labels(m) {
  return m.them.hp
    .map((hp, i) => {
      const c = m.them.cars[i - 1]
      const def = i ? coachSlot(c) : null
      const name = i ? (c.actual ? def.name : c.gun ? def.label : def.name) : '车头'
      return `<button data-ar="focusCar:${i}" aria-label="集火 ${i + 1} 号位 ${name}"><b>${i + 1}</b><span>${name}</span>${bar()}<small></small></button>`
    })
    .join('')
}
export function cockpit({ m }) {
  const u = m.us,
    ring = m.ring
  const boss = `<div class="ar-opponent"><b>熔炉巨像 <span>∞</span></b><small>Lv.${m.ticket.level} · 无限耐久</small></div>`
  const duel = ring
    ? ''
    : `<div class="ar-opponent">${portrait(m.bot.captain)}<div><b>${m.bot.name}</b><small>AI · ${policies[m.bot.style][0]}</small></div></div>`
  return `<div class="ar-field ${ring ? 'ar-ring' : 'ar-parallel'}">
 <header class="ar-top">
 ${tool('pause', '暂停对局', 'pause')}${ring ? boss : duel}
 <div class="ar-timer"><small>${modes[m.ticket.mode]}</small><b id="ar-timer">${seconds}</b></div>
 <div class="ar-tally"><small>${ring ? '累计伤害' : '敌车头减伤'}</small><b id="ar-points"></b></div>
 ${tool('view', '俯瞰视角', 'orbit')}
 </header>
 ${ring ? '' : `<nav class="ar-aim" style="--positions:${m.them.hp.length}" aria-label="指定攻击目标">${labels(m)}</nav>`}
 ${m.drive ? castBanner() : ''}
 <div class="ar-glass" data-swipe></div>
 <div class="ar-impact" aria-hidden="true"></div>
 ${ring ? '' : '<i class="ar-lock" hidden></i>'}
 <div class="ar-alert"><span id="ar-alert"></span></div>
 <footer class="ar-bottom">
 <div class="ar-dash">
 <div class="ar-armor"><b>${heads[u.p.head].name}</b><span id="ar-life"></span></div>
 ${bar('hull')}
 <div class="ar-pips">${ring ? `<small id="ar-daily"></small>` : u.cars.map((c) => `<span>${u.cars.length > 4 ? '' : c.gun ? '战斗' : '辅助'}${bar()}</span>`).join('')}</div>
 </div>
 <div class="ar-helm">
 ${btn('auto', '自动', 'pilot', 'aria-label="切换主炮自动开火"')}
 ${m.ticket.convoy ? btn('repair', '抢修', 'shield', 'aria-label="抢修受损车厢"') : ''}
 ${
   ring
     ? `<button class="ar-boost" data-ar="boost" aria-label="加速闪避"><i></i>${icon('speed', 24)}<b></b></button>`
     : btn('release', '转火', 'formation', 'aria-label="交回集火指挥"')
 }
 ${m.drive ? powerKey(u.p.head, 'ring') : ''}
 <button class="ar-cannon" data-ar="fire" aria-label="手动发射主炮"><i></i>${icon('cannon', 26)}<span>${types[u.p.head].name}<b></b></span></button>
 </div></footer>
 </div>`
}
const field = (el, t) => {
  if (el.textContent !== t) el.textContent = t
}
const fill = (el, k) => {
  const value = 'scaleX(' + k.toFixed(3) + ')'
  if (el.style.transform !== value) el.style.transform = value
}
const pressed = (el, b) => {
  if (el.getAttribute('aria-pressed') !== String(b)) el.setAttribute('aria-pressed', String(b))
}
const key = (a, id) => a.querySelector('#ar-' + id)
const label = (v) => Math.max(0.1, v).toFixed(1) + 's'
export class Dashboard {
  constructor(host) {
    Object.assign(this, { host })
    const el = host.querySelector('.ar-field')
    this.el = el
    for (const name of ['timer', 'points', 'alert', 'life', 'hull', 'daily']) this[name] = key(el, name)
    this.danger = this.alert.parentNode
    this.top = el.querySelector('.ar-top')
    this.foot = el.querySelector('.ar-bottom')
    this.shield = [...el.querySelectorAll('.ar-pips i')]
    this.targets = [...el.querySelectorAll('.ar-aim button')]
    this.effect = el.querySelector('.ar-impact')
    this.mark = el.querySelector('.ar-lock')
    this.controller = {}
    for (const k of ['fire', 'auto', 'boost', 'release', 'view', 'repair']) {
      const button = el.querySelector('[data-ar="' + k + '"]')
      if (button)
        this.controller[k] = {
          button,
          title: button.querySelector('b') || button.querySelector('span'),
          meter: button.querySelector('i'),
        }
    }
    this.floaters = []
  }
  size(stage) {
    const n = this.el.querySelector('.ar-aim') || this.top
    const top = n.getBoundingClientRect().bottom
    this.lockedTarget = -1
    this.topEdge = top
    this.footEdge = this.foot.getBoundingClientRect().top
    // Reserve the warning line even when the prompt is hidden,
    // so the reticle and boss stay clear without zooming between warnings.
    const gutter = Math.min(32, innerHeight * 0.08)
    stage.bounds = { top: top + gutter, bottom: innerHeight - this.footEdge }
    this.danger.style.top = top + 7 + 'px'
  }
  signal(m, text) {
    this.note = text
    this.until = m.t + 1.55
  }
  number(m, id, side, label, kind) {
    if (this.floaters.length > 13) this.floaters.shift().node.remove()
    const node = document.createElement('b')
    node.className = kind
    node.textContent = label
    this.effect.append(node)
    const dx = ((this.floaters.filter((f) => f.id === id && f.side === side).length % 3) - 1) * 32
    this.floaters.push({ node, id, side, birth: m.t, dx })
  }
  refresh({ m, a, stage, s }) {
    const { ring, us: u, them: v, forge: f } = m
    const { boost, release, fire, auto, view } = this.controller
    field(this.timer, Math.ceil(m.left) + '″')
    field(this.life, count(u.hp[0]) + (u.ward[0] ? ' +' + count(u.ward[0]) : ''))
    fill(this.hull, u.hp[0] / u.max[0])
    field(this.points, ring ? count(u.damage) : protection(v) + '%')
    this.el.classList.toggle('ar-urgent', m.left <= 10)
    this.el.classList.toggle('ar-weak', u.hp[0] < u.max[0] * 0.35)
    let info = this.until > m.t ? this.note : '',
      style = ''
    if (ring) {
      if (m.drive) {
        updatePower(this.el, u.p.head, m.drive.charge, canAwaken(m), !!m.drive.cast)
        showCast(this.el, u.p.head, m.drive.cast, u.p.captain ?? 0, s.tempest.fx.cinema && !m.end)
      }
      const gain = Math.max(0, bossPay(u.damage, m.ticket.level) - a.paid)
      field(this.daily, `${count(f.miss)} 次闪避 · 预计 +${count(gain)} 铆币`)
      const danger = f.remaining > 0 && f.remaining <= boostWindow
      if (f.stunned) {
        info = '抢修中 · ' + label(f.stunned)
        style = 'red'
      } else if (f.remaining) {
        const safe = f.spin > f.remaining
        info = `${bossWeapons[f.attack % 3]}  ${label(f.remaining)}  ·  ${safe ? '已避开' : danger ? '现在加速' : '准备闪避'}`
        style = safe ? 'cyan' : 'red'
      } else if (f.open) {
        info = `${f.flash && f.avoided ? '闪避成功 · ' : ''}炉心暴露 ×1.85　${label(f.open)}`
        style = 'gold'
      } else if (!info && m.t < 2.7) info = '等倒计时提示，再加速避开攻击'
      field(boost.title, f.spin ? '加速中' : f.boost ? label(f.boost) : '加速')
      boost.button.classList.toggle('ar-prompt', danger && !f.boost)
      boost.button.classList.toggle('ar-wait', !!(f.boost || f.stunned))
      fill(boost.meter, 1 - f.boost / 4.54)
    } else {
      for (const [i, button] of this.targets.entries()) {
        const left = v.hp[i]
        pressed(button, !!left && u.focus === i)
        if (button.disabled !== !left) button.disabled = !left
        const percent = Math.ceil((left / v.max[i]) * 100)
        field(button.querySelector('small'), left ? percent + '%' + (v.ward[i] ? ' ◈' : '') : '已毁')
        fill(button.querySelector('i'), left / v.max[i])
      }
      // Bring a target picked on the track or by number into the visible
      // strip once. Do not move the strip under a finger during auto fire.
      const locked = u.locked ? u.focus : -1
      if (locked !== this.lockedTarget) {
        this.lockedTarget = locked
        this.targets[locked]?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      }
      for (const [j, g] of this.shield.entries()) fill(g, u.hp[j + 1] / u.max[j + 1])
      const pos = stage.project(u.focus)
      this.mark.hidden = !pos.visible || pos.y > this.footEdge || pos.y < this.topEdge
      this.mark.style.transform = `translate3d(${pos.x}px,${pos.y}px,0) translate(-50%,-50%)`
      const guard = protection(v)
      if (!info && u.locked && u.focus === 0 && guard) {
        const cars = v.cars.map((c, j) => ({ c, j, hp: v.hp[j + 1] + v.ward[j + 1] }))
        const pick = cars.filter(({ c, j }) => c.gun && v.hp[j + 1]).sort((a, b) => a.hp - b.hp)[0]
        info = `车头减伤 ${guard}% · 先拆 ${pick.j + 2} 号${coachSlot(pick.c).name}`
        style = 'gold'
      } else if (!info && m.t < 3.8) info = '点选敌方战斗车，解除车头保护'
      field(release.title, u.locked ? '解锁' : '选敌')
      pressed(release.button, u.locked)
    }
    this.danger.hidden = !info
    if (this.danger.dataset.tone !== style) this.danger.dataset.tone = style
    field(this.alert, info)
    pressed(auto.button, m.auto)
    pressed(view.button, stage.high)
    field(auto.title, m.auto ? '自动' : '手动')
    const cd = Math.max(u.cd, f.stunned)
    field(fire.title, cd ? label(cd) : m.auto ? '自动开火' : '点击开火')
    fill(fire.meter, Math.max(0, 1 - cd / types[u.p.head].wait))
    fire.button.classList.toggle('ar-loaded', !cd)
    const repair = this.controller.repair
    if (repair) {
      const cd = Math.max(u.service, f.stunned)
      const disabled = !!cd || !u.hp.some((hp, i) => hp > 0 && hp < u.max[i])
      if (repair.button.disabled !== disabled) repair.button.disabled = disabled
      field(repair.title, cd ? Math.ceil(cd) + 's' : '抢修')
    }
    const soft = stage.view.ordnance.reduced
    this.floaters = this.floaters.filter(({ node, id, side, birth, dx }) => {
      const age = m.t - birth
      if (age > 0.84) {
        node.remove()
        return false
      }
      const pos = stage.project(id, side)
      const y = pos.y - 10 - age * (soft ? 15 : 59)
      node.hidden = !pos.visible || y > this.footEdge || y < this.topEdge - 2
      node.style.transform = `translate3d(${pos.x + dx}px,${y}px,0) translate(-50%,-60%)`
      node.style.opacity = Math.min(1, (0.84 - age) * 4)
      return true
    })
  }
}

export function briefing({ m, mode }) {
  const player = m.us
  const { bot } = m
  const rule = m.ring
    ? [
        ['speed', '红区亮起后，看到「现在加速」就点加速。'],
        ['flame', '每轮攻击结束，打中炉心造成 1.85 倍伤害。'],
        ...(m.drive
          ? [['star', awakenings[player.p.head][0] + ' · 闪避和主炮命中充能，点觉醒或按 S。']]
          : []),
      ]
    : [
        ['shot', '选中敌车集火。击毁武装车厢，降低车头减伤。'],
        ['timer', '击毁敌车头即胜。超时先比车头剩余耐久比例。'],
      ]
  const duel = m.ring
    ? `<div class="ar-boss-art"><h3>熔炉巨像</h3><p>无限耐久　·　限时 60 秒</p></div>`
    : `<div class="ar-faceoff">
 <div>${player.p.captain === null ? icon('train', 36) : portrait(player.p.captain)}<small>我方车长</small><b>${passengers[player.p.captain]?.name || '自动驾驶'}</b></div>
 <span>VS</span>
 <div>${portrait(bot.captain)}<small>本地 AI · ${policies[bot.style][0]}</small><b>${bot.name}</b></div></div>
 <div class="ar-rival">${visual(bot.head)}<div><b>${heads[bot.head].name} · ${types[bot.head].name}</b>
 <p>${policies[bot.style][1]}</p></div></div>`
  return panel(
    modes[mode] + (m.tick ? ' · 继续对局' : ' · 作战简报'),
    `${duel}
 <div class="ar-hints">${rule.map(([i, t]) => `<p>${icon(i, 18)}${t}</p>`).join('')}</div>`,
    `<span>${m.auto ? '主炮自动开火' : '主炮手动开火'}</span>${primary('engage', m.tick ? '继续战斗' : m.ring ? '驶入环轨' : '开始交锋', 'play')}`,
    'ar-brief',
    'dock',
  )
}
export function pauseMenu({ view, mode, issue }) {
  return panel(
    '已暂停',
    `${stripTitle('画质', modes[mode])}<div class="ar-options">
 ${['auto', 'sharp', 'lite'].map((s, i) => btn('quality:' + s, ['自动', '高清', '流畅'][i], '', `aria-pressed="${view.detail === s}"`)).join('')}
 ${btn('sound', audio.on ? '声音开' : '静音', audio.on ? 'sound' : 'mute')}</div>
 <div class="ar-options">${btn('reset', '镜头回正', 'reset')}${btn('rules', '玩法说明', 'help')}<button class="ar-btn" data-ui="mix">${icon('note', 17)} 电台</button></div>${issue ? `<p>${issue}</p>` : ''}`,
    btn('retire', '撤离', 'flag') + btn('home', '保存离开', 'save') + primary('resume', '继续', 'play'),
    'ar-brief',
    'resume',
  )
}
export function surrender(m) {
  return panel(
    '确认撤离？',
    `<p>${m.ring ? '提前撤离没有伤害纪录和奖励。' : '提前撤离按落败扣分。'}这局不会获得车头抽取次数。也可以选择保存后离开。</p>`,
    btn('forfeit', '确认撤离', 'flag') + primary('resume', '继续', 'play'),
    'ar-brief',
    'resume',
  )
}
export function report({ m, result: r, a, issue }) {
  const boss = m.ring,
    other = m.them,
    us = m.us
  const status = boss
    ? r.newRecord
      ? '刷新个人纪录'
      : '环轨挑战结束'
    : r.promotion
      ? '晋级 · ' + titles[tierAt(r.score)]
      : outcomeName[r.outcome]
  const subtitle = boss
    ? `闪避 ${m.forge.miss} 次　·　弱点伤害 ${count(m.forge.exposed)}`
    : `AI · ${m.bot.name}　·　${r.outcome === 'retreat' ? '提前撤离' : m.end.expired ? '计时结束' : '车头击破'}　·　${ratio(us)} / ${ratio(other)}`
  const award = boss ? plus(r.coins) + ' 铆币' : plus(r.delta) + ' 分'
  const explanation = boss
    ? r.outcome === 'retreat'
      ? '撤离无奖励'
      : r.coins
        ? '已放入巡航钱包'
        : '未超过今日已领报酬'
    : titles[tierAt(r.score)] + '　' + count(r.score) + ' 分'
  return panel(
    r.outcome === 'retreat' ? '已撤离' : status,
    `<div class="ar-total rrPanorama${r.outcome === 'retreat' || (!boss && r.outcome !== 'win') ? ' rrRain' : ''}"><small>${subtitle}</small>
 <h3>${count(us.damage)} <span>伤害</span></h3>
 <p>${award} <span>${explanation}</span></p></div>
 ${stripTitle('火力贡献', `主炮 ${us.shots} 发 · 联动 ${us.links} 次`)}
 <div class="ar-contrib">${us.done.map((n, i) => `<span>${unitName(us, i)}<b>${i && !us.cars[i - 1].gun ? '支援' : count(n)}</b></span>`).join('')}</div>
 ${issue ? `<p>${issue}</p>` : ''}${r.pulls ? `<button class="ar-claim" data-ar="prize">${icon('ticket', 20)} 获得 1 次车头抽取　·　去抽取 (${freeRolls(a)}) ${icon('arrow', 17)}</button>` : ''}`,
    btn('home', '主菜单', 'home') +
      btn('dock', '调编组', 'formation') +
      primary('again', boss ? '再挑战' : '再匹配', 'reset'),
    'ar-brief',
    'dock',
  )
}
