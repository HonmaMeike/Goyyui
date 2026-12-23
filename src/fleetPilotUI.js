import { icon } from './icons.js'
import { passengers } from './fleetCast.js'
import { portrait } from './fleetCards.js'
import { compact } from './fleetCatalog.js'
import { regionAt } from './fleetRoutes.js'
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
const labels = ['关闭', '均衡', '车头', '铁壁', '炮位']
const choices = { repair: repairLevels, priority: priorities, reserve: reserves, jobs: [0, 1, 2, 3] }

export function pilotSummary(o) {
  if (!o.on) return '智能值守已关闭'
  return `值守已开 · 离线作战${o.offline ? '开' : '关'} · 升级${labels[priorities.indexOf(o.priority)]}${o.priority === 'off' ? '' : '（留 ' + reserveTitle(o.reserve) + ' 铆币）'} · 自动外勤${o.jobs ? o.jobs + '人' : '关闭'}`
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
 ${light(o, 'pulse', '主炮脉冲', 'pulse', '清理聚集的敌人，首领蓄力时优先打断。')}
 ${selectRow(o, 'repair', '紧急抢修', ['关闭', '40%', '60%', '75%'], '耐久降至此值时触发')}
 ${light(o, 'retry', '整备后再战', 'reset', '推进失败后先退回巡航，连胜 3 场再挑战前线。')}
 ${light(o, 'offline', '离线作战', 'moon', '每 5 分钟结算 1 场，单次最多 12 小时。未满 5 分钟的时间可累积。')}
 <p class="pNote">换队保留你的三套编组，可在「编组」撤回。自动升级与外勤需在「整备」单独开启。</p>`
}

function supply(s) {
  const o = s.pilot,
    buy = nextPurchase(s)
  const required = buy && requiredBalance(o.reserve, buy.price)
  const budget = buy && s.coins >= required
  const target = buy && purchaseTitle(buy)
  return `${selectRow(o, 'priority', '自动升级', labels, '每胜一场最多升 1 级')}
 ${selectRow(o, 'reserve', '保留铆币', reserves.map(reserveTitle), '持有 ' + compact(s.coins))}
 <div class="pBudget">${
   buy
     ? `<b>${budget ? (buy.traction ? '先补动力' : '下次升级') : '暂缓升级'} · ${target}</b> ${currency('coins', buy.price)}
 <small>${budget ? '预计剩余 ' + compact(s.coins - buy.price) + ' 铆币' : '再获得 ' + compact(required - s.coins) + ' 铆币后可升级'}</small>`
     : o.priority === 'off'
       ? '关闭时不会自动花费铆币。'
       : '当前目标已达上限。提升工程阶段或更换升级策略。'
 }
 </div>
 <p class="pNote">${o.priority === 'guard' ? '只升铁壁战车上已装炮的炮位，动力不足先升车头。' : o.priority === 'even' ? '均衡升级车头和已装炮的炮位。' : o.priority === 'engine' ? '只升级车头，提高全列伤害、车厢星级与炮位等级上限。' : o.priority === 'gun' ? '优先强化全列已装炮的炮位，动力不足先升车头。' : '自动升级只花铆币，不会抽卡或升星。'}${typeof o.reserve === 'string' ? '每次结算以升级前余额为准，至少留下 ' + o.reserve + '。' : '不会花掉保留的铆币。'}同名卡留给你手动升星。</p>
 ${selectRow(o, 'jobs', '自动外勤', ['关闭', '1 人', '2 人', '3 人'], '在途 ' + s.trips.length + ' / 3')}
 <p class="pNote">自动接站，优先派还没写过信的待命乘客。跳过在岗、做客、已存编组与撤回编组的成员。减少人数不会召回在途乘客。</p>
 ${light(o, 'eco', '省电模式', 'lamp', '远征画面最高 30 帧，降低渲染分辨率和阴影。独立生效，不改变战斗速度。')}`
}

function counters(r) {
  return `<div class="pCounters">
 ${infoRow('胜 / 负', compact(r.wins) + ' / ' + compact(r.losses))}${infoRow('脉冲 / 抢修', compact(r.pulses) + ' / ' + compact(r.repairs))}${infoRow('换队 / 升级', compact(r.swaps) + ' / ' + compact(r.upgrades))}
 </div>`
}
const net = (r) => {
  const amount = r.coins - r.spent
  return `铆币净变动 ${amount < 0 ? '−' : '+'}${compact(Math.abs(amount))}`
}
export function awayCard(r, brief = false) {
  const { coins, stars, tickets, medals } = r
  return `<section class="pLog">
 <div class="pHeading">${icon('moon', 18)}<b>${brief ? '离线战报' : '最近离线战报'}</b><small>${duration(r.elapsed)}</small></div>
 <strong>${r.to === r.from ? '最高通关 ' + r.to : '最高通关 ' + r.from + ' → ' + r.to} <i>${r.wins} 胜 · ${r.losses} 负</i></strong>
 <div class="pPay">${money({ coins, stars, tickets, medals }) || '本次无额外奖励'}</div>
 <small>战斗与接站奖励已到账 · 升级花费 ${compact(r.spent)}<br>${net(r)} · 巡航收益另领</small>
 ${brief ? '' : counters(r) + `<small>外勤派出 ${r.started} 人 · 接站 ${r.returned} 人 · 收信 ${r.letters} 封</small>`}
 </section>`
}

export function lossTip(l) {
  const region = regionAt(l.stage)
  if (l.timeout) return ['输出不足', '时间耗尽。优先升级已装炮塔，空炮位记得装炮。']
  const other = Math.max(0, l.damage - l.air - l.heavy - l.boss)
  const main = Math.max(1, l.air, l.heavy, l.boss, other)
  if (l.boss === main) return [region.boss + '重击', '首领蓄力时用脉冲打断，试试首领队。' + region.trick]
  if (l.air === main) return ['飞行敌人突破', '猎空双联优先拦截飞翼。试试防空队，或把索敌调到防空优先。']
  if (l.heavy === main) return ['重甲敌人压制', '磁轨穿甲，激光持续锁定。试试首领队，或把索敌调到重甲优先。']
  return ['近敌包围', '升级铁壁战车，提升全列耐久。' + region.advice]
}

function analysis(l) {
  if (!l) return `<p class="pNote">暂无失利记录。挑战失败后，这里会给出敌情分析和配装建议。</p>`
  const [title, tip] = lossTip(l)
  const sources = [
    ['首领', l.boss, '#ffb180'],
    ['飞翼', l.air, '#8bdfff'],
    ['重甲', l.heavy, '#d7acf6'],
    ['其他', l.damage - l.air - l.heavy - l.boss, '#99e3cd'],
  ].filter(([, n]) => n)
  return `<section class="pLoss">
 <div class="pHeading">${icon('shot', 19)}<b>最近失利 · 第 ${l.stage} 关</b><small>击败 ${l.defeated} / ${l.count}</small></div>
 <b>${title}</b><p>${tip}</p><small>受到 ${l.hits} 次攻击 · 损失 ${compact(l.damage)} 耐久</small>
 ${
   sources.length
     ? `<div class="pDamage" aria-hidden="true">${sources.map(([, n, ink]) => `<i style="flex:${n};background:${ink}"></i>`).join('')}</div>
 <div class="pKey">${sources.map(([k, n, ink]) => `<small style="color:${ink}">${k} ${compact(n)}</small>`).join('')}</div>`
     : ''
 }
 <div class="pLinks">${action('review', '演练该关', 'formation', 'fSmall fMint')}${action('toGarage', '车库整备', 'gear', 'fSmall')}</div></section>`
}

function buttonsForLoss() {
  return `<div class="pLinks">${action('supply', '战后补给', 'chest', 'fSmall', code('defeat'))}</div>`
}
function report(o, freight) {
  const r = o.stats
  return `${o.away ? awayCard(o.away) : '<p class="pNote">还没有离线战报。开启值守与离线作战后，离开远征 5 分钟再回来看看。</p>'}
 ${analysis(o.loss)}
 ${o.loss && freight.defeat && !freight.story ? buttonsForLoss() : ''}
 <section class="pTotals"><b>累计值守记录</b>${counters(r)}
 <small>升级花费 ${compact(r.spent)} 铆币 · 派出 ${compact(r.started)} 人 · 接站 ${compact(r.returned)} 人 · 收信 ${r.letters} 封${o.used >= 0 ? ' · 最近换至' + doctrines[o.used].name : ''}</small></section>
 <div class="pLinks">${action('trips', '外勤委托', 'route', 'fSmall')}${action('mail', '乘客来信', 'journal', 'fSmall')}</div>`
}

export function pilotPanel(s, m) {
  const o = s.pilot,
    lead = s.cars[0].work
  const status = !o.on
    ? '手动指挥'
    : o.retryIn
      ? '再胜 ' + o.retryIn + ' 场挑战前线'
      : s.auto
        ? '自动推进中'
        : '本关巡航中'
  return `<div class="pDesk">
 <div class="pLeader ${o.on ? 'running' : ''}">
 ${lead === null ? icon('pilot', 41) : portrait(lead)}
 <div><small>${lead === null ? '车载助手' : passengers[lead].name + ' · 列车长'}</small><strong>${status}</strong></div>
 ${action('order', o.on ? '关闭值守' : '开启值守', o.on ? 'pause' : 'play', o.on ? '' : 'fGold', code('on') + ` aria-pressed="${o.on}"`)}
 </div>
 <div class="pTabs" role="group" aria-label="值守面板">${tabs.map(([id, text, sym]) => `<button data-f="pilotTab" ${code(id)} aria-pressed="${m.tab === id}">${icon(sym, 18)}${text}</button>`).join('')}</div>
 ${m.tab === 'report' ? report(o, s.freight) : `<p class="pHint">${o.on ? pilotSummary(o) : '以下设置会保留，开启值守后生效。'}</p>` + (m.tab === 'supply' ? supply(s) : tactics(o))}
 <p class="pFoot">${m.tab === 'report' ? '演练不消耗资源，按不使用主动技能的结果比较。' : '设置自动保存。换队、升级和派遣仅在战场无弹窗或离线作战时执行。'}</p>
 <div class="pLinks">${action(m.dispatcher ? 'back' : 'close', m.dispatcher ? '返回铁路图' : '完成', 'check', 'fGold')}</div></div>`
}

function save(f) {
  const o = f.s.pilot
  if (!o.on || !o.retry) o.retryIn = 0
  f.jobPoll = 0
  f.world.economize()
  f.savePoint()
  f.refresh()
  f.drawModal(true)
}
export const pilotCommands = {
  pilot: (f, key) =>
    f.open('pilot', {
      dispatcher: f.modal?.kind === 'netMap',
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
    if (f.modal?.kind !== 'pilot' || !orderSwitches.includes(id)) return
    f.s.pilot[id] = !f.s.pilot[id]
    save(f)
  },
  policy: (f, id) => {
    if (f.modal?.kind !== 'pilot') return
    const [key, i] = id.split('-')
    if (!Object.hasOwn(choices, key) || !choices[key].includes(choices[key][i])) return
    f.s.pilot[key] = choices[key][i]
    save(f)
  },
  review: (f) => {
    const stage = f.s.pilot.loss?.stage
    if (stage) f.open('formations', { stage, scores: comparePlans(f.s, stage) })
  },
}
