import { cameraTools } from '../trainCamera.js'
import { setField, setAttr } from '../ui.js'
import { icon } from '../icons.js'
import { leadOf } from '../companions.js'
import { portrait } from '../fleetCards.js'
import { compact } from '../fleetCatalog.js'
import { formAge } from './fortress.js'
import { perfectWindow, sealedHeart, strikes } from './heart.js'
import { passage, stages, shapes, channels, seas } from './catalog.js'

export const button = (cmd, label, style = '', props = '') =>
  `<button data-br="${cmd}" class="${style}" ${props}>${label}</button>`
const skill = (id, label, symbol, code) =>
  button(
    id,
    `<i>${icon(symbol, 36)}<small></small></i><span>${label}</span><kbd>${code}</kbd>`,
    'brSkill',
    'aria-label="' + label + '" title="' + label + ' · ' + code + '"',
  )
const toggle = (id, text, key) => button(id, text, 'brControl', 'title="' + text + ' · ' + key + '"')
const track = (id) => `<em class="brMeter"><i data-el="${id}"></i></em>`
const tag = (key, kind = 'span') => `<${kind} data-el="${key}"></${kind}>`
const text = (el, label) => setField(el, 'textContent', String(label))
const hidden = (el, value) => setField(el, 'hidden', !!value)
const attr = (el, key, value) => setAttr(el, key, String(value))
const meter = (el, ratio) =>
  setField(el.style, 'width', Math.min(100, Math.max(0, ratio * 100)).toFixed(2) + '%')
export function mountHUD(container, b) {
  const { leg, route } = b.bell
  const lead = leadOf(b.s)
  container.innerHTML = `<div class="brBoard" data-leg="${leg}">
    <div class="fSceneInput"></div><div class="fFocus"></div>
    <header class="brTop">
      <div class="brWay">
        <div class="brNum">0${leg}<small>/ 05</small></div>
        <div><small>${seas[b.checkpoint.level - 1].name} · 鸣钟归航</small><b>${leg === 5 ? '噬钟者' : passage[leg - 1][0]}</b></div>
      </div>
      <div class="brObjective"><div>${tag('objective', 'b')}${tag('remain')}</div>${track('progress')}</div>
      <div class="brTools">
        ${toggle('assist', '自动', 'A')}${toggle('speed', '1×', 'T')}
        ${button('pause', icon('pause', 21), 'brControl', 'aria-label="暂停" title="暂停 · P"')}
      </div>
    </header>
    <div class="brStrip">
      <div class="brChain">${icon('shot', 18)} ${tag('kills', 'b')} ${tag('combo', 'small')}</div>
      <div class="brCargo" data-el="passengers">${icon('people', 19)}${tag('boarded', 'b')}${tag('route', 'small')}</div>
    </div>
    <aside class="brLens">${cameraTools()}</aside>
    <div class="brRadio" data-el="radio" role="status" hidden>${portrait(12)} ${tag('line', 'b')}</div>
    <div class="brPrompt" data-el="choice" hidden>
      <small>${tag('cable')}</small>
      <div>${button('light', icon('lamp', 30) + '<b>重启灯塔<small>减速 · 真核显形</small></b><kbd>1</kbd>')}
        ${button('gun', icon('turret', 30) + '<b>修好岸炮<small>齐射 · 远程破甲</small></b><kbd>2</kbd>')}</div>
    </div>
    <div class="brPrompt" data-el="dock" hidden>
      <small>${tag('duty')}</small>
      <div>${button('leave', icon('depart', 25) + tag('leaveText', 'b') + '<kbd>R</kbd>', 'brSafe')}
        ${button('horn', icon('bell', 25) + '<b>鸣笛再接 20 人</b><kbd>V</kbd>')}</div>
    </div>
    <div class="brPrompt brAlert" data-el="alert" hidden>
      <small>${tag('attack')}</small>
      ${button('drift', icon('speed', 25) + tag('dash', 'b') + '<kbd>D</kbd>')}
      ${button('counter', icon('pulse', 25) + tag('counterText', 'b') + '<kbd>Q</kbd>')}
      <div data-el="mirrors">${[0, 1, 2].map((i) => button('echo' + i, i + 1 + ' 号', 'brEcho')).join('')}</div>
    </div>
    <div class="brPop" data-el="power" hidden>${icon('wing', 20)}${tag('form')}</div>
    <footer class="brFoot">
      <div class="brHP" data-el="status">
        <div>${icon('shield', 23)}${tag('hp', 'b')}${tag('shield')}</div>
        ${track('health')}<small>${tag('info')}</small>
      </div>
      <div class="brArms">
        ${lead ? skill('support', '支援', 'people', 'F') : ''}
        ${skill('repair', '抢修', 'heart', 'E')}
        ${skill('awaken', '觉醒', 'power', 'S')}
        ${skill('pulse', '主炮', 'pulse', 'Q')}
      </div>
    </footer>
    <div class="brSail" data-el="sail" hidden>${tag('intro', 'small')}<b>${passage[leg - 1][0]}</b></div>
  </div>`
  const board = container.firstElementChild
  const hud = { board, lead, cmd: {} }
  for (const el of board.querySelectorAll('[data-el]')) hud[el.dataset.el] = el
  for (const el of board.querySelectorAll('[data-br]')) {
    hud.cmd[el.dataset.br] = el
    if (el.matches('.brSkill')) el.amount = el.querySelector('small')
  }
  text(hud.intro, '旧港线　·　0' + leg + ' / 05')
  text(hud.route, route ? channels[route][0] : '')
  return hud
}
function availability(key, disabled, label) {
  if (!key) return
  setField(key, 'disabled', !!disabled)
  text(key.amount, label)
  hidden(key.amount, !label)
}
function controls(b, h) {
  const g = b.bell,
    a = g.boss?.attack,
    r = b.drive
  const age = formAge(b)
  const sealed = sealedHeart(g.boss)
  const reloading = b.cool.pulse > 0 || b.mainRound
  const active = b.enemies.length > 0
  const jam = sealed && a?.type !== 'toll'
  availability(
    h.cmd.pulse,
    reloading || !active || jam,
    b.cool.pulse ? Math.ceil(b.cool.pulse) : jam ? '封锁' : '',
  )
  availability(
    h.cmd.awaken,
    age >= 0 || r.charge < 100 || r.cast || sealed || !active,
    age >= 0 ? Math.ceil(10 - age) + 's' : r.charge < 100 ? Math.floor(r.charge) + '%' : '',
  )
  availability(
    h.cmd.repair,
    b.cool.repair || (b.hp >= b.kit.hp && !b.tide.acid && !b.tide.blocked),
    b.cool.repair ? Math.ceil(b.cool.repair) : '',
  )
  if (h.cmd.support)
    availability(
      h.cmd.support,
      b.usedSupport || b.time < h.lead.ready || sealed,
      b.usedSupport ? '已用' : b.time < h.lead.ready ? Math.ceil(h.lead.ready - b.time) : '',
    )
  hidden(h.power, age < 0)
  if (age >= 0) text(h.form, shapes[b.s.arena.owned.head][0] + ' · ' + Math.ceil(10 - age) + ' 秒')
  attr(h.cmd.assist, 'aria-pressed', b.assist)
  text(h.cmd.assist, b.assist ? '自动' : '手动')
  text(h.cmd.speed, b.pace + '×')
}
export function dial(b, h) {
  const g = b.bell,
    boss = g.boss,
    a = boss?.attack
  const choice = b.canChoose
  hidden(h.choice, !choice)
  hidden(h.dock, !b.canLeave)
  hidden(h.alert, !a)
  if (choice) {
    const sec = Math.max(1, Math.ceil((b.assist ? 10 : 19) - b.time))
    text(h.cable, '只够接通一条线路　·　' + sec + ' 秒后' + channels[b.s.bell.route][0])
  }
  if (b.canLeave) {
    hidden(h.cmd.horn, !b.canHorn)
    text(h.leaveText, '带 ' + g.boarded + ' 人撤离')
    const call = b.rescueOrder === 60
    text(
      h.duty,
      g.alarm
        ? '强敌增援抵达，掩护最后一批'
        : g.boarded < 40
          ? '继续驻防可再接 ' + (40 - g.boarded) + ' 人'
          : '还有 20 人等车　·　' +
            Math.max(1, Math.ceil((b.assist ? 3.5 : 8) - g.decision)) +
            ' 秒后' +
            (call ? '鸣笛' : '撤离'),
    )
  }
  if (!a) return
  const mask = a.type === 'echo',
    toll = a.type === 'toll'
  const window = a.left <= perfectWindow(b)
  const timer = (Math.ceil(10 * Math.max(0, a.left)) / 10).toFixed(1) + 's'
  const msg = mask
    ? boss.wrong !== -1
      ? '是倒影！再试一次'
      : boss.revealed
        ? '点金色真核'
        : '点泛起金色涟漪的真核'
    : strikes[a.type][0]
  text(h.attack, msg + '　·　' + timer)
  hidden(h.mirrors, !mask)
  hidden(h.cmd.counter, !toll)
  hidden(h.cmd.drift, mask || toll)
  if (mask) {
    for (let i = 0; i < 3; i++) {
      const el = h.cmd['echo' + i]
      attr(el, 'data-known', boss.truth === i && boss.revealed)
      attr(el, 'data-wrong', boss.wrong === i)
      setField(el, 'disabled', boss.miss > 0)
      text(
        el,
        boss.wrong === i ? '倒影' : boss.truth === i && boss.revealed ? i + 1 + ' · 真核' : i + 1 + ' 号',
      )
    }
  } else if (toll) {
    const reload = b.cool.pulse || b.mainRound
    text(h.counterText, reload ? '主炮装填中' : '主炮打断')
    setField(h.cmd.counter, 'disabled', !!reload)
  } else {
    setField(h.cmd.drift, 'disabled', !!a.dodge)
    attr(h.cmd.drift, 'data-lit', window)
    text(
      h.dash,
      a.dodge ? (a.dodge === 2 ? '完美闪避' : '提前变速 · 减伤 65%') : window ? '现在变速！' : '亮金时变速',
    )
  }
}
export function refresh(c) {
  const { battle: b, hud: h } = c
  const g = b.bell,
    t = b.tide,
    boss = g.boss,
    r = b.checkpoint
  const boarding = g.leg === 3
  let info = passage[g.leg - 1][1],
    target = passage[g.leg - 1][0]
  let remain = '余 ' + Math.ceil(Math.max(0, b.limit - b.time)) + ' 秒'
  let progress = b.voyage.progress
  if (boss) {
    target = stages[boss.phase - 1]
    remain = boss.dead ? '钟声已停' : Math.ceil((100 * boss.hp) / boss.max) + '%'
    progress = boss.hp / boss.max
    info = boss.mask
      ? '找出真核，解开封锁'
      : sealedHeart(boss)
        ? '钟壳闭合 · 留好技能'
        : b.focus === boss.e.id
          ? '已集火 · 伤害 +22%'
          : '点击巨钟可集火'
  } else if (boarding) {
    target = g.leaving
      ? '收起支架'
      : g.anchor < 1
        ? '制动驻防'
        : g.boarded < 40
          ? '掩护登车'
          : g.alarm
            ? '接应最后一批'
            : '鸣笛或撤离'
    remain = g.boarded + ' / 60 人'
    info = g.leaving
      ? '下一程 · 穿浪撤离'
      : g.anchor < 1
        ? '即将停靠旧港站'
        : b.assist && g.boarded < 20
          ? '预计接 ' + b.rescueOrder + ' 人 · 可接手'
          : '驻防 · 全车装填加快'
  } else {
    if (g.leg === 1) target = '穿过第一波怪潮'
    if (g.leg === 2) target = g.route ? channels[g.route][0] : '靠近电站'
    if (g.leg === 4) target = channels[g.route][1]
    if (g.route) info = channels[g.route][0] + ' · ' + channels[g.route][1]
    else info = b.focus !== -1 ? '手动集火 · 伤害 +22%' : '点选怪物集火'
  }
  text(h.objective, target)
  text(h.remain, remain)
  meter(h.progress, progress)
  text(h.kills, r.log.kills + b.defeated)
  text(h.combo, t.combo > 2 ? '×' + t.combo : '')
  hidden(h.passengers, g.leg < 3)
  text(h.boarded, g.boarded + ' 人')
  text(h.hp, Math.ceil(b.hp) + ' / ' + b.kit.hp)
  const guard = Math.round(b.shield + b.field)
  text(h.shield, guard ? '盾 +' + compact(guard) : '')
  meter(h.health, b.hp / b.kit.hp)
  attr(h.status, 'data-low', b.hp / b.kit.hp < 0.35)
  text(h.info, info)
  controls(b, h)
  dial(b, h)
  hidden(h.radio, c.msgFor <= 0 || b.canChoose || boss?.attack || c.intro > 0)
  if (c.msgFor > 0) text(h.line, c.message)
  hidden(h.sail, c.intro <= 0)
}
