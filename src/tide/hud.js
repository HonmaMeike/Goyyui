import { setAttr, setField } from '../ui.js'
import { targetPercent } from '../cataclysm/hud.js'
import { hornRates, partBenefits, swarms, threats, traits } from './catalog.js'

const symbols = {
  eye: '<path d="M2 12q10-15 20 0Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.5"/><path d="m4 21 16-18"/>',
  restore: '<path d="M2 12q10-15 20 0Q12 27 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
  menu: '<path d="M4 6h16M4 12h12M4 18h8"/><path fill="currentColor" d="m17 15 4 2.5-4 2.5z"/>',
  pulse:
    '<path d="m5 11 9-6 5 6-10 6zM12 7l4 6M4 15l1 2m-3 4h15m-7-3h3l1 3H6l1-3z"/><path d="m18 6 4-3m-2 5 3-1M16 4l1-3"/><path d="m6 10 3 4 4-3-3-4z" fill="currentColor"/>',
  repair:
    '<path d="M12 2q5 4 10 4L20 15l-8 7-8-7-2-9q5 0 10-4z"/><path d="M10 7h4v3h3v4h-3v3h-4v-3H7v-4h3z" fill="currentColor" stroke="none"/>',
  horn: '<path d="m3 9 6 1 9-6-2 14-8-4H2zM5 14l1 6h3l-1-6M15 6l-1 11M21 8l2-2m-3 5h3m-3 3 2 2"/>',
  sight:
    '<circle cx="12" cy="12" r="8"/><path d="M2 12h6m8 0h6M12 2v6m0 8v6"/><circle cx="12" cy="12" r="1"/>',
  danger: '<path d="M12 3 1 21h22zM12 10v4m0 3v.2"/>',
  bolt: '<path fill="currentColor" d="M11 2h9l-7 8h6L5 22l5-10H4z"/>',
}
const glyph = (name) =>
  `<svg class="tdGlyph" aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="1.85" fill="none">${symbols[name]}</svg>`

const put = (node, text) => {
  if (node.textContent !== text) node.textContent = text
}
const fill = (node, value) => {
  const width = Math.max(0, Math.min(1, value))
  setField(node.style, 'transform', 'scaleX(' + width + ')')
}
const parts = ['左肩', '右肩', '机械臂', '支腿', '胸甲']

function install(root) {
  root
    .querySelector('.fToggles')
    .insertAdjacentHTML(
      'beforeend',
      `<button class="tdEye fGlass" data-f="tideHide" data-id="hide" aria-label="隐藏界面" title="隐藏界面 · U" aria-keyshortcuts="U">${glyph('eye')}</button>`,
    )
  root.insertAdjacentHTML(
    'beforeend',
    `<button class="tdRestore" data-f="tideHide" data-id="show" aria-label="恢复界面" aria-keyshortcuts="U" title="恢复界面 · U" hidden>${glyph('restore')}</button>`,
  )
}

function instruments(root) {
  for (const key of ['repair', 'pulse']) {
    root.querySelector('.fSkill[data-id="' + key + '"] em').insertAdjacentHTML('beforebegin', glyph(key))
  }
  root.querySelector('.fFieldTools').insertAdjacentHTML(
    'beforeend',
    `<div class="tdBoss" role="group" aria-label="断轨巨神 · 指定集火部位" hidden>
       <button data-f="tidePart" data-id="-1" class="tdCore" title="集火核心">
         ${glyph('sight')}<b>断轨巨神</b><span></span><i><i></i></i><strong></strong>
       </button>
       <div class="tdParts">${parts
         .map(
           (name, i) =>
             `<button data-f="tidePart" data-id="${i}"><span>${name}</span><b></b><i><i></i></i></button>`,
         )
         .join('')}</div>
     </div>`,
  )
  root.querySelector('.fBattleBar').insertAdjacentHTML(
    'afterbegin',
    `<div class="tdScore">
       <div>${glyph('bolt')}<b></b> 连杀</div>
       <span>击杀 <strong></strong></span>
     </div>
     <div class="tdAlert" hidden>
       ${glyph('danger')}<span role="status"></span><b></b><i></i>
     </div>`,
  )
  root.querySelector('.fSkills').insertAdjacentHTML(
    'afterbegin',
    `<button class="tdHorn" data-f="tideHorn" aria-keyshortcuts="V">
       <span>${glyph('horn')}<em></em></span><span><b></b><small></small></span><i></i><kbd>V</kbd>
     </button>`,
  )
}

function horn(root, f, t) {
  const el = root.querySelector('.tdHorn')
  const { time, result } = f.battle
  const n = t.horns
  const wait = Math.ceil(t.readyAt - time)
  const closed = time >= t.cutoff || !!t.boss
  const done = n >= 3 || closed
  const rate = hornRates[done ? n : n + 1]
  setField(el, 'hidden', !!t.boss)
  setField(el, 'disabled', done || f.paused || !!result || wait > 0)
  put(el.querySelector('b'), done ? (n === 3 ? '已满' : '停笛') : wait > 0 ? wait + ' 秒' : '鸣笛')
  put(el.querySelector('small'), '+' + rate + '%')
  put(el.querySelector('em'), n + '/3')
  const hint = `已鸣笛 ${n}/3 · ${done ? '当前' : '再引一波后'}基础铆币 +${rate}%`
  if (el.title !== hint + ' · V') {
    el.title = hint + ' · V'
    el.setAttribute('aria-label', '鸣笛引怪 · ' + hint)
    el.dataset.used = n
  }
}

function giant(root, g, paused) {
  const strip = root.querySelector('.tdBoss')
  const active = !!g && !g.dead
  setField(strip, 'hidden', !active)
  if (!active) return
  const core = strip.querySelector('.tdCore')
  setField(core, 'disabled', paused || g.final > 0)
  setAttr(core, 'aria-pressed', String(g.target === -1))
  put(core.querySelector('span'), ['Ⅰ', 'Ⅱ', 'Ⅲ'][g.phase - 1] + ' 阶段')
  put(core.querySelector('strong'), targetPercent(g.e) + '%')
  fill(core.querySelector('i i'), g.e.hp / g.e.max)
  const buttons = strip.querySelectorAll('.tdParts button')
  g.parts.forEach((part, i) => {
    const el = buttons[i]
    const status = part.hp <= 0 ? '已破' : targetPercent(part) + '%'
    setField(el, 'disabled', paused || part.hp <= 0 || g.final > 0)
    setAttr(el, 'aria-pressed', String(i === g.target))
    setField(el, 'title', [part.name, status, partBenefits[i]].join(' · '))
    setAttr(el, 'aria-label', el.title)
    el.classList.toggle('tdBroken', part.hp <= 0)
    put(el.querySelector('b'), status)
    fill(el.querySelector('i i'), part.hp / part.max)
  })
}

function warning(root, b) {
  const { time, tide: t } = b
  const g = t.boss
  const attack = g?.attack
  let text = '',
    left = 0,
    fraction = 0,
    urgent = false
  if (g?.dead) text = '断轨巨神已击破'
  else if (g?.final > 0) {
    text = g.primed ? '主炮已发射' : '开主炮击穿核心'
    fraction = g.final / attack.duration
    left = g.final
    urgent = true
  } else if (g?.age < 2.5) {
    text = '首领接近 · 选择集火部件'
  } else if (g?.grab > 0) {
    text = '列车被抓 · 集火机械臂'
    left = g.grab
    urgent = true
  } else if (g?.stun > 0) {
    text = '首领失衡 · 集中火力'
    left = g.stun
  } else if (attack) {
    const counter = { missiles: '集火左肩', rail: '集火右肩', grab: '集火机械臂' }
    const hint = b.cool.pulse < attack.left ? '主炮打断' : counter[attack.type]
    text = attack.name + (hint ? ' · ' + hint : '')
    left = attack.left
    fraction = left / attack.duration
    urgent = true
  } else if (t.until > time) text = t.warning
  else if (g) text = g.target < 0 ? '点选部件集火' : g.parts[g.target].name + ' · ' + partBenefits[g.target]
  else if (t.blocked || t.acid) text = (t.blocked ? '寄生体附着' : '酸液腐蚀') + ' · 抢修解除'
  else if (t.jammed) text = '信号干扰 · 无法集火'
  else if (b.focus >= 0) {
    const e = b.enemies.find((enemy) => enemy.id === b.focus)
    if (e?.tide) text = ['集火 ' + swarms[e.kind].name, ...e.traits.map((id) => traits[id])].join(' · ')
  }
  if (!text && !g) {
    const threat = t.leader ? '统领强化敌军' : t.guard ? '护卫掩护敌军' : b.enemies.length + ' 只逼近'
    text = '威胁 ' + threats[t.level - 1].rank + ' · ' + threat
  }
  const el = root.querySelector('.tdAlert')
  setField(el, 'hidden', !text)
  el.classList.toggle('tdUrgent', urgent)
  root.classList.toggle('tdFinal', g?.final > 0)
  put(el.querySelector('span'), text)
  put(el.querySelector('b'), left > 0 ? (Math.ceil(left * 10) / 10).toFixed(1) + 's' : '')
  fill(el.querySelector('i'), fraction)
}

export function toggleTideMenu(f) {
  const shell = f.main.parentElement
  const button = f.main.querySelector('.tdMore')
  if (!button) return
  const open = shell.classList.toggle('tdOpen')
  button.setAttribute('aria-expanded', open)
  button.setAttribute('aria-label', open ? '收起导航' : '展开导航')
  f.world.box = null
}

export function toggleTideHud(f) {
  const root = f.main.querySelector('.fArena')
  if (!root || f.modal || f.battle.result || f.battle.waiting) return
  const quiet = root.classList.toggle('tdQuiet')
  f.world.view.tideQuiet = quiet
  f.main.parentElement.classList.toggle('tdClean', quiet)
  root.querySelector('.tdRestore').hidden = !quiet
}

// A new route can replace the current one without remounting the arena.
// Keep controls stable throughout a press and reset only at transitions.
export function updateTideHud(f) {
  const root = f.main.querySelector('.fArena')
  if (!root) return
  const b = f.battle,
    t = b.tide
  const shell = f.main.parentElement
  const fresh = !root.querySelector('.tdRestore')
  if (fresh) install(root)
  if (fresh || ((b.result || b.waiting) && root.classList.contains('tdQuiet'))) {
    f.world.view.tideQuiet = false
    shell.classList.remove('tdClean')
    root.classList.remove('tdQuiet')
    root.querySelector('.tdRestore').hidden = true
  }
  const active = !!t && !b.result
  if (fresh || root.classList.contains('tdFight') !== active) {
    if (active && !root.querySelector('.tdScore')) instruments(root)
    shell.classList.remove('tdOpen')
    shell.classList.toggle('tdBattle', active)
    root.classList.toggle('tdFight', active)
    if (active) {
      root
        .querySelector('.fToggles')
        .insertAdjacentHTML(
          'beforeend',
          `<button class="tdMore fGlass" data-f="tideMenu" aria-expanded="false" aria-label="展开导航" title="导航与设置">${glyph('menu')}</button>`,
        )
    } else root.querySelector('.tdMore')?.remove()
    f.world.box = null
  }
  if (!active) return
  const boss = !!t.boss && !t.boss.dead
  if (root.classList.contains('tdGiant') !== boss) {
    root.classList.toggle('tdGiant', boss)
    f.world.box = null
  }
  put(root.querySelector('.tdScore b'), String(t.combo))
  put(root.querySelector('.tdScore strong'), String(b.defeated))
  horn(root, f, t)
  giant(root, t.boss, f.paused)
  if (t.boss?.age < 2.5) setField(root.querySelector('.fSkill[data-id="pulse"]'), 'disabled', true)
  warning(root, b)
}
