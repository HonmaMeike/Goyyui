import { toggleStep } from './cataclysm/duty.js'
import { fieldReport, upgradeList, autoOptions, preferenceCommands } from './cataclysm/preferences.js'
import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { portrait } from './fleetCards.js'
import { compact } from './fleetCatalog.js'
import { nextLeg } from './line.js'
import { doctrines, comparePlans } from './fleetFormations.js'
import { action, code, duration, money, currency, infoRow } from './fleetPanels.js'
import { nextPurchase, purchaseTitle } from './fleetPilot.js'
import { repairLevels, reserves, priorities, orderSwitches, requiredBalance } from './fleetOrders.js'

const tabs = [
  ['tactics', '战术', 'shot'],
  ['supply', '整备', 'gear'],
  ['report', '战报', 'journal'],
]
const reserveTitle = (v) => (typeof v === 'number' ? compact(v) : v)
const labels = ['关闭', '均衡', '车头', '铁壁', '炮位', '战败']
const choices = { repair: repairLevels, priority: priorities, reserve: reserves, jobs: [0, 1, 2, 3] }

export function pilotSummary(o, order = []) {
  const recovery = !order.length && o.priority === 'recovery'
  const reserve = '留 ' + reserveTitle(o.reserve) + ' 铆币'
  const retry = !o.retry ? '不自动再战' : recovery ? '战败整备再战 · ' + reserve : '战败后再战'
  if (!o.on) return '未开启值守 · ' + retry
  const upgrade = order.length ? '自定义' : labels[priorities.indexOf(o.priority)]
  const policy = recovery ? retry : '升级' + upgrade + (upgrade === '关闭' ? '' : '（' + reserve + '）')
  return `值守已开 · 离线作战${o.offline ? '开' : '关'} · ${policy} · 自动外勤${o.jobs ? o.jobs + '人' : '关闭'}`
}
const light = (o, k, title, symbol, body) =>
  `<button type="button" class="pSwitch" data-f="order" ${code(k)} aria-pressed="${o[k]}">
  ${icon(symbol, 21)}<span><b>${title}</b><small>${body}</small></span><i aria-hidden="true"></i></button>`

function selectRow(o, k, title, options, aside = '') {
  return `<section class="pSelect"><div><b>${title}</b><small>${aside}</small></div>
  <div class="pOptions${k === 'reserve' ? ' pReserves' : ''}" role="group" aria-label="${title}">${choices[k]
    .map(
      (v, i) =>
        `<button data-f="policy" ${code(k + '-' + i)} aria-pressed="${o[k] === v}">${options[i]}</button>`,
    )
    .join('')}</div></section>`
}

function tactics(o) {
  return `${light(o, 'team', '自动换队', 'formation', '开战前先试打。当前队打不过，才换能赢的编组。')}
 ${light(o, 'pulse', '自动主炮', 'pulse', '清理聚集的敌人，首领蓄力时优先打断。')}
 ${light(o, 'retry', '整备后再战', 'reset', '推进失败后巡航，连胜 3 场再挑战前线。无需开启值守，手动固定难度会取消重试。')}
 ${light(o, 'offline', '离线作战', 'moon', '需开启值守。每 5 分钟结算 1 场，单次最多 12 小时，余时累积。')}
 <p class="pNote">换队可在「编组」撤回。选择「整备 → 自动升级 → 战败」可在重试前用铆币强化。</p>`
}

function supply(s) {
  const o = s.pilot,
    buy = nextPurchase(s)
  const required = buy && requiredBalance(o.reserve, buy.price)
  const budget = buy && (buy.parts || s.coins >= required)
  const custom = !!s.tempest.order.length
  const target = buy && purchaseTitle(buy)
  const recovery = !custom && o.priority === 'recovery'
  return `<div class="pGroups"><section>${selectRow(custom ? { ...o, priority: '' } : o, 'priority', '自动升级', labels, '每胜一场最多升级一次')}
 ${upgradeList(s)}
 </section><section>${selectRow(o, 'reserve', '保留铆币', reserves.map(reserveTitle), '持有 ' + compact(s.coins))}
 <div class="pBudget">${
   buy
     ? `<b>${budget ? (buy.traction ? '先补动力' : '下次升级') : '暂缓升级'} · ${target}</b> ${buy.parts ? buy.parts + ' 张同名卡' : currency('coins', buy.price)}
 <small>${buy.parts ? '只消耗已持有的装备同名卡' : budget ? '预计剩余 ' + compact(s.coins - buy.price) + ' 铆币' : '再获得 ' + compact(required - s.coins) + ' 铆币后可升级'}</small>`
     : custom
       ? '当前没有符合条件的目标。炮位受车头等级限制，升星需要同名卡。'
       : recovery && (!o.retry || !o.retryIn)
         ? o.retry
           ? '仅在推进失利后的巡航胜利时升级。'
           : '请在「战术」开启「整备后再战」。'
         : o.priority === 'off'
           ? '关闭时不会自动花费铆币。'
           : '当前目标已达上限。提升工程阶段或更换升级策略。'
 }
 </div>
 <p class="pNote">${custom ? '只执行已选项目，不抽卡。' : recovery ? '战败整备无需开启值守。仅在等待再战时强化已装炮的炮位，动力不足先升车头。' : o.priority === 'guard' ? '只升铁壁战车上已装炮的炮位，动力不足先升车头。' : o.priority === 'even' ? '均衡升级车头和已装炮的炮位。' : o.priority === 'engine' ? '只升级车头，提高全列伤害、车厢星级与炮位等级上限。' : o.priority === 'gun' ? '优先强化全列已装炮的炮位，动力不足先升车头。' : '自动升级只花铆币，不会抽卡或升星。'}${typeof o.reserve === 'string' ? '每次结算以升级前余额为准，至少留下 ' + o.reserve + '。' : '不会花掉保留的铆币。'}${s.tempest.order.includes('star') ? '你已允许消耗同名卡，请留意顺序。' : '同名卡留给你手动升星。'}</p>
 ${selectRow(o, 'jobs', '自动外勤', ['关闭', '1 人', '2 人', '3 人'], '在途 ' + s.trips.length + ' / 3')}
 <p class="pNote">自动接站，优先派还没写过信的待命乘客。跳过在岗、做客、已存编组与撤回编组的成员。减少人数不会召回在途乘客。</p>
 ${light(o, 'eco', '省电模式', 'lamp', '远征画面最高 30 帧，降低渲染分辨率和阴影。独立生效，不改变战斗速度。')}</section></div>`
}

function counters(r) {
  return `<div class="pCounters">
 ${infoRow('胜 / 负', compact(r.wins) + ' / ' + compact(r.losses))}${infoRow('主炮 / 抢修', compact(r.pulses) + ' / ' + compact(r.repairs))}${infoRow('换队 / 升级', compact(r.swaps) + ' / ' + compact(r.upgrades))}
 </div>`
}
const net = (r) => {
  const amount = r.coins - r.spent
  return `铆币净变动 ${amount < 0 ? '−' : '+'}${compact(Math.abs(amount))}`
}
export function awayCard(r, brief = false) {
  const { coins, stars, tickets, medals } = r
  return `<section class="pLog rrLog${r.losses > r.wins ? ' rrRain' : ''}">
 <div class="pHeading">${icon('moon', 18)}<b>${brief ? '离线战报' : '最近离线战报'}</b><small>${duration(r.elapsed)}</small></div>
 <strong>${r.to === r.from ? '最高通关 ' + r.to : '最高通关 ' + r.from + ' → ' + r.to} <i>${r.wins} 胜 · ${r.losses} 负</i></strong>
 <div class="pPay">${money({ coins, stars, tickets, medals }) || '本次无额外奖励'}</div>
 <small>战斗与接站奖励已到账 · 升级花费 ${compact(r.spent)}<br>${net(r)} · 巡航收益另领</small>
 ${brief ? '' : counters(r) + `<small>外勤派出 ${r.started} 人 · 接站 ${r.returned} 人 · 收信 ${r.letters} 封</small>`}
 </section>`
}

export function lossTip(l) {
  if (l.timeout) return ['输出不足', '时间耗尽。优先强化已用炮位，空炮位记得装炮。']
  const other = Math.max(0, l.damage - l.air - l.heavy - l.boss)
  const main = Math.max(1, l.air, l.heavy, l.boss, other)
  if (l.boss === main) return ['首领重击', '等首领蓄力再发射主炮，试试集火首领的编组。']
  if (l.air === main) return ['飞行敌人突破', '猎空双联优先拦截飞翼。试试防空队，或把索敌调到防空优先。']
  if (l.heavy === main) return ['重甲敌人压制', '磁轨穿甲，激光持续锁定。试试首领队，或把索敌调到重甲优先。']
  return ['近敌包围', '升级铁壁战车，提升全列耐久。火箭适合清理成群近敌。']
}

function analysis(l, station) {
  if (!l) return `<p class="pNote">暂无失利记录。挑战失败后，这里会给出敌情分析和配装建议。</p>`
  const [title, tip] = lossTip(l)
  const sources = [
    ['首领', l.boss, '#ffb180'],
    ['飞翼', l.air, '#8bdfff'],
    ['重甲', l.heavy, '#d7acf6'],
    ['其他', l.damage - l.air - l.heavy - l.boss, '#99e3cd'],
  ].filter(([, n]) => n)
  return `<section class="pLoss">
 <div class="pHeading">${icon('shot', 19)}<b>最近失利 · 难度 ${l.stage}</b><small>击败 ${l.defeated} / ${l.count}</small></div>
 <b>${title}</b><p>${tip}</p><small>受到 ${l.hits} 次攻击 · 损失 ${compact(l.damage)} 耐久</small>
 ${
   sources.length
     ? `<div class="pDamage" aria-hidden="true">${sources.map(([, n, ink]) => `<i style="flex:${n};background:${ink}"></i>`).join('')}</div>
 <div class="pKey">${sources.map(([k, n, ink]) => `<small style="color:${ink}">${k} ${compact(n)}</small>`).join('')}</div>`
     : ''
 }
 ${station ? '' : `<div class="pLinks">${action('review', '演练该关', 'formation', 'fSmall fMint')}${action('toGarage', '车库整备', 'gear', 'fSmall')}</div>`}</section>`
}

function buttonsForLoss() {
  return `<div class="pLinks">${action('supply', '战后补给', 'chest', 'fSmall', code('defeat'))}</div>`
}
function report(s, station) {
  const o = s.pilot,
    freight = s.freight
  const r = o.stats
  return `${o.away ? awayCard(o.away) : '<p class="pNote">还没有离线战报。开启值守与离线作战后，离开远征 5 分钟再回来看看。</p>'}
 ${fieldReport(s)}
 ${analysis(o.loss, station)}
 ${!station && o.loss && freight.defeat && !freight.story ? buttonsForLoss() : ''}
 <section class="pTotals"><b>累计值守记录</b>${counters(r)}
 <small>升级花费 ${compact(r.spent)} 铆币 · 派出 ${compact(r.started)} 人 · 接站 ${compact(r.returned)} 人 · 收信 ${r.letters} 封${o.used >= 0 ? ' · 最近换至' + doctrines[o.used].name : ''}</small></section>
 ${station ? '' : `<div class="pLinks">${action('trips', '外勤委托', 'route', 'fSmall')}${action('mail', '乘客来信', 'journal', 'fSmall')}</div>`}`
}

export function pilotPanel(s, m) {
  const o = s.pilot,
    lead = s.cars[0].work
  const status = o.retryIn
    ? '再胜 ' + o.retryIn + ' 场挑战前线'
    : !o.on
      ? '未开启值守'
      : s.auto
        ? '胜利后提升难度'
        : '固定难度巡航'
  return `<div class="pDesk">
 <div class="pLeader ${o.on ? 'running' : ''}">
 ${lead === null ? icon('pilot', 41) : portrait(lead)}
 <div><small>${lead === null ? '车载助手' : passengers[lead].name + ' · 列车长'}</small><strong>${status}</strong></div>
 ${action('order', o.on ? '关闭值守' : '开启值守', o.on ? 'pause' : 'play', o.on ? '' : 'fGold', code('on') + ` aria-pressed="${o.on}"`)}
 </div>
 <div class="pTabs" role="group" aria-label="值守面板">${tabs.map(([id, text, sym]) => `<button data-f="pilotTab" ${code(id)} aria-pressed="${m.tab === id}">${icon(sym, 18)}${text}</button>`).join('')}</div>
 <div class="pBody fScroll">
 ${m.tab === 'report' ? report(s, m.station) : `<p class="pHint">${pilotSummary(o, s.tempest.order)}</p>` + (m.tab === 'supply' ? supply(s) : `<div class="pGroups"><section>${autoOptions(s)}${selectRow(o, 'repair', '紧急抢修', ['关闭', '40%', '60%', '75%'], '耐久降至此值时触发')}</section><section>${tactics(o)}</section></div>`)}
 <p class="pFoot">${m.tab === 'report' ? (m.station ? '进入巡航的作战分析可演练最近失利的关卡。' : '演练不消耗资源，按不使用主动技能的结果比较。') : '战败整备可独立生效，其他升级需开启值守。升级仅在战场无弹窗或离线作战时执行。'}</p>
 <div class="pLinks">${action(m.dispatcher || m.settings ? 'back' : 'close', m.dispatcher ? '返回铁路图' : '完成', 'check', 'fGold')}</div></div></div>`
}

// Each host settles its own clock, then persists the same edits.
export function editPilot(s, tab, command, id) {
  const o = s.pilot
  if (command === 'autoCast' && /^[012]$/.test(id)) s.tempest.auto = Number(id)
  else if (command === 'taskOrder') return tab === 'supply' && toggleStep(s, id)
  else if (command === 'order' && orderSwitches.includes(id)) o[id] = !o[id]
  else if (command === 'policy') {
    const [key, i] = id.split('-')
    if (!Object.hasOwn(choices, key) || !choices[key].includes(choices[key][i])) return false
    if (key === 'priority') s.tempest.order = []
    o[key] = choices[key][i]
  } else return false
  if (!o.retry) o.retryIn = 0
  return true
}
function save(f) {
  f.jobPoll = 0
  f.world.economize()
  f.savePoint()
  f.refresh()
  f.drawModal(true)
}
export const pilotCommands = {
  ...preferenceCommands,
  pilot: (f, key) =>
    f.open('pilot', {
      dispatcher: f.modal?.kind === 'netMap',
      settings: f.modal?.kind === 'settings',
      tab: tabs.some(([t]) => t === key) ? key : 'tactics',
    }),
  pilotTab: (f, id) => {
    if (f.modal?.kind !== 'pilot' || !tabs.some(([t]) => t === id)) return
    f.modal.tab = id
    delete f.modal.at
    f.drawModal()
    f.box.querySelector('[data-f="pilotTab"][aria-pressed=true]')?.focus({ preventScroll: true })
  },
  order: (f, id) => {
    if (f.modal?.kind === 'pilot' && editPilot(f.s, f.modal.tab, 'order', id)) save(f)
  },
  policy: (f, id) => {
    if (f.modal?.kind === 'pilot' && editPilot(f.s, f.modal.tab, 'policy', id)) save(f)
  },
  review: (f) => {
    const stage = f.s.pilot.loss?.stage
    if (stage) {
      const leg = nextLeg(f.s)
      f.open('formations', { stage, leg, scores: comparePlans(f.s, stage, leg) })
    }
  },
}
