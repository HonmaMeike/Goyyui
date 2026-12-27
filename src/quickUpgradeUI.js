import { icon } from './icons.js'
import { weapons, compact } from './fleetCatalog.js'
import { passengers } from './fleetCast.js'
import { classes, aboard, readyToTrain, recordOf, training } from './companions.js'
import { portrait } from './fleetCards.js'
import { art, carArt, carName } from './equipmentArt.js'
import { ceiling, ranks, rankOf } from './fleetProgress.js'
import { quoteUpgrade, quickReserve, commitUpgrade } from './quickUpgrade.js'

const groups = {
  all: ['全列', 'formation', '均衡升级车头和已装炮位，用同名卡升星，余款优先突破在岗乘客。'],
  engine: ['车头', 'train', '只升机车等级。车厢和炮位的上限跟随车头，换车头会继承等级。'],
  cars: ['车厢', 'metal', '只用各车厢的同名卡升星，开出新炮位后可免费整备。'],
  guns: ['炮塔', 'cannon', '只用各炮塔的同名卡升星，同型炮塔共享星级。'],
  slots: ['炮位', 'shot', '只升已安装武器的炮位。低等级优先，更换武器保留炮位等级。'],
  crew: ['乘务', 'people', '只突破经验达标的乘客。在岗优先，外勤归来才可突破。'],
}
const summary = [
  ['主炮', 'cannon', 2],
  ['秒伤', 'pulse', 0],
  ['耐久', 'shield', 1],
]
const label = {
  car: ['本节升星', 'metal', '只用该车厢的同名卡升星，受牵引和工程阶段限制。'],
  gun: ['本炮升星', 'cannon', '同型号炮塔共享星级，已选进化和组件保留。'],
  slot: ['此炮位', 'shot', '只升级这个炮位，更换武器后保留炮位等级。'],
  rack: ['本车炮位', 'shot', '只升本车已装炮位，空位保留铆币。'],
  member: ['个人突破', 'people', '只突破该乘客已达到的培养阶段。'],
}
const reserveChoices = (s) => [
  ...new Set([0, ...(s.pilot.reserve ? [s.pilot.reserve] : []), '25%', '50%', '75%']),
]
const exact = (v) => v.toLocaleString('zh-CN')
export function upgradeLink(scope = 'all', text = '一键升级', id = '', index = '') {
  return `<button type="button" data-f="rapid" data-scope="${scope}" data-key="${id}" data-pos="${index}" class="quLink">${icon('power', 15)}${text}</button>`
}
export function upgradePage(s, scope = 'all', key = '', pos = '') {
  const id = scope === 'member' ? Number(key) : key || null
  const index = pos === '' ? null : Number(pos)
  const request = { scope, id, index, reserve: quickReserve(s) }
  return { target: label[scope] ? scope : null, request, order: quoteUpgrade(s, request) }
}
function artFor(s, kind, id, i) {
  if (kind === 'member') return portrait(id)
  if (kind === 'slot') {
    const gun = s.cars.find((c) => c.id === id)?.mounts[i]?.gun
    if (gun) return art('gun', gun)
  }
  return kind === 'gun' ? art('gun', id) : carArt(s, id)
}
function nameOf(s, kind, id, i) {
  if (kind === 'member') return passengers[id].name
  if (kind === 'gun') return weapons[id].name
  const car = carName(s, id)
  return kind === 'slot' ? car + ' · ' + (i + 1) + ' 号位' : car
}
function detail(s, { kind, id, index, before, after, coins, parts }) {
  const rank = (n) => (kind === 'member' ? classes[n] : (parts ? '★' : 'Lv.') + exact(n))
  return `<li><div class="quArt">${artFor(s, kind, id, index)}</div>
  <div><b>${nameOf(s, kind, id, index)}</b><span>${rank(before)} ${icon('arrow', 11)} <em>${rank(after)}</em></span></div>
  <small>${parts ? exact(parts) + ' 张同名卡' : exact(coins) + ' 铆币'}</small></li>`
}
function emptyReason(s, m) {
  const { scope, reserve } = m.request
  const lv = s.cars[0].lv
  if (scope === 'guns' || scope === 'gun') return '同名卡不足或已达工程上限。可在招募的炮塔补给里查看卡数。'
  if (scope === 'cars' || scope === 'car')
    return '车头可牵引到 ★' + exact(lv) + '。查看车厢同名卡和工程阶段，或先升级车头。'
  if (scope === 'member' || scope === 'crew') {
    const ready = [...s.copies.keys()].filter(
      (i) => s.copies[i] && (scope === 'crew' || i === m.request.id) && readyToTrain(s, i),
    )
    if (!ready.length) return '乘客随车获得经验，在 5、15、25 级用铆币突破。'
    const onTrain = ready.filter((i) => aboard(s, i))
    if (!onTrain.length) return '经验达标的乘客正在外勤，归队后即可使用铆币突破。'
    const fee = Math.min(...onTrain.map((i) => training[recordOf(s, i).tier][2]))
    return `突破至少需 ${exact(fee)} 铆币，本次可用 ${exact(s.coins - m.order.floor)}。`
  }
  if (['slots', 'slot', 'rack'].includes(scope))
    return '炮位可升至 Lv.' + exact(lv) + '。检查铆币和已装炮位，或先提升车头。'
  if (scope === 'engine' && lv >= ceiling(s, 'car', lv))
    return '工程 ' + ranks[rankOf(s)].name + ' 已达上限。沿途战斗和追猎可增加工程经验。'
  if (reserve) return '预留后的铆币不足。可以调整本次预留，或先出发赚取铆币。'
  return '暂无可升级项目。沿途赚取铆币和工程经验，重复装备可用于升星。'
}
function forecast(q, scope) {
  const heading = {
    all: '全列整备',
    engine: '车头升级',
    cars: '车厢升星',
    guns: '炮塔升星',
    slots: '炮位强化',
    crew: '乘务突破',
  }
  const rows = summary.map(([name, i, j]) => {
    const before = q.before[j],
      after = q.after[j]
    // Use the unrounded values for the change and for the accessible label.
    const detail = name + ' ' + exact(before) + ' → ' + exact(after)
    return `<div class="${after > before ? 'quGain' : ''}" title="${detail}" role="group" aria-label="${detail}">
      <small>${icon(i, 15)}${name}</small><b>${compact(before)} ${icon('arrow', 12)} <em>${compact(after)}</em></b>
    </div>`
  })
  return `<section class="quForecast" aria-label="沿途战斗预估">
    <span>沿途战斗预估</span><strong>${heading[scope] || label[scope][0]}</strong>
    ${rows.join('')}
  </section>`
}
function funds(s, q, budget, attr) {
  if (['car', 'cars', 'gun', 'guns'].includes(q.request.scope)) return ''
  return `<div class="quFunds">
    <div class="quBalance"><span>${icon('lock', 14)} 本次预留 <b>${exact(q.floor)}</b></span><span>持有 ${exact(s.coins)} 铆币</span></div>
    <div class="quReserve" role="group" aria-label="本次预留">${budget.map((n, i) => `<button ${attr('bank' + i)} aria-pressed="${q.request.reserve === n}">${n || '不留'}</button>`).join('')}</div>
  </div>`
}
export function upgradeMarkup(s, m, station = false) {
  const { scope, id, index } = m.request
  const q = m.order,
    count = q.items.length
  const attr = (cmd) => (station ? `data-ui="rapid-${cmd}"` : `data-f="rapid" data-id="${cmd}"`)
  const pick = (k, t, i) =>
    `<button type="button" ${attr(k)} aria-pressed="${k === scope}">${icon(i, 18)}${t}</button>`
  const budget = reserveChoices(s)
  const context = m.target
    ? `<div class="quLocal">${pick(m.target, ...label[m.target])}<span>${nameOf(s, m.target, id, index)}</span></div>`
    : ''
  const note = m.changed
    ? '资源或装备已变化，已重新计算。请核对后再升级。'
    : (groups[scope] || label[scope])[2]
  return `<div class="quBody">
  ${station ? `<header><strong id="quTitle">一键升级</strong><button ${attr('cancel')} aria-label="关闭">${icon('close', 19)}</button></header>` : ''}
  <nav class="quScope" aria-label="升级范围">${Object.entries(groups)
    .map(([k, [t, i]]) => pick(k, t, i))
    .join('')}</nav>
  <div class="quWork" role="region" tabindex="0" aria-label="升级方案">
    <div class="quOverview">
      ${forecast(q, scope)}
      ${context}
      <p class="quHelp${m.changed ? ' quChanged' : ''}" role="status">${note}</p>
    </div>
    <div class="quInvoice">
      ${funds(s, q, budget, attr)}
      <div class="quCaption"><strong>${count ? '升级明细 · ' + count + ' 项' : '暂时不能升级'}</strong>${q.sockets ? `<span>新增 ${q.sockets} 个炮位</span>` : ''}</div>
      ${count ? `<ul class="quList">${q.items.map((item) => detail(s, item)).join('')}</ul>` : `<div class="quNone">${icon('lock', 18)}${emptyReason(s, m)}</div>`}
      <div class="quNote">${icon('shield', 14)}<span>保留合金、抽卡券和星晶。${s.arena.pending ? '对局中的编组保持原样。' : ''}</span></div>
    </div>
  </div>
  <div class="quBuy">
    <div aria-live="polite"><b>消耗 ${exact(q.coins)} 铆币${q.cards ? ' <span>+ ' + exact(q.cards) + ' 张同名卡</span>' : ''}</b><small>升级后剩余 ${exact(q.balance)} 铆币</small></div>
    <button ${attr('apply')} ${count ? '' : 'disabled'}>${icon('power', 17)} ${count ? (['car', 'cars', 'guns', 'gun'].includes(scope) ? '一键升星' : ['member', 'crew'].includes(scope) ? '一键突破' : '一键升级') : '暂无可升'}</button>
  </div></div>`
}
export function editUpgrade(s, m, cmd) {
  if (cmd === 'apply' && commitUpgrade(s, m.order)) return true
  if (cmd.startsWith('bank')) {
    const values = reserveChoices(s)
    m.request.reserve = values[Number(cmd.slice(4))] ?? m.request.reserve
  } else if (Object.hasOwn(groups, cmd) || cmd === m.target) m.request.scope = cmd
  m.changed = cmd === 'apply'
  m.order = quoteUpgrade(s, m.request)
  return false
}
export const upgradedText = (q) =>
  '已升级 ' +
  q.items.length +
  ' 项' +
  (q.sockets ? ' · 新开 ' + q.sockets + ' 个炮位' : '') +
  ' · 剩余 ' +
  compact(q.balance) +
  ' 铆币'

export function quickCommand(f, button) {
  const { scope, key, pos, id } = button.dataset
  if (scope) return f.open('rapid', upgradePage(f.s, scope, key, pos))
  const page = f.modal
  if (page?.kind !== 'rapid' || !id) return
  if (!editUpgrade(f.s, page, id)) return f.drawModal()
  f.look = false
  f.mutated({ message: upgradedText(page.order), song: 'level', action: 'back' })
  if (f.page === 'garage') f.world.animateBuild()
}
