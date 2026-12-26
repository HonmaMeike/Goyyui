import { manifest, hardpoints, expeditionGrowth } from './manifest.js'
import { chassis } from '../fleetCatalog.js'
import { art } from '../equipmentArt.js'
import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'
import { passengers } from '../fleetCast.js'
import { heads, types, combat, support } from './catalog.js'
import {
  modes,
  titles,
  freeRolls,
  tierAt,
  daysLeft,
  supportFor,
  coachFor,
  nameOf,
  rankOfHead,
  goalForHead,
  honors,
  bossHit,
  bossPay,
} from './league.js'
import { strength, coreBonus, boostWindow } from './match.js'
import { rival } from './opponent.js'

export const count = (n) => Math.round(n).toLocaleString('zh-CN')
export const plus = (n) => (n === 0 ? '0' : (n > 0 ? '+' : '') + count(n))
export const outcomeName = { time: '完成', draw: '平局', retreat: '撤离', win: '胜利', loss: '落败' }
export const primary = (key, text, sym = 'arrow', disabled = false) =>
  `<button class="ar-go" data-ar="${key}" ${disabled ? 'disabled' : ''}>${text} ${icon(sym, 22)}</button>`
export const btn = (key, label, sym, attrs = '') =>
  `<button class="ar-btn" data-ar="${key}" ${attrs}>${sym ? icon(sym, 18) : ''}${label ? `<span>${label}</span>` : ''}</button>`
export const tool = (key, label, sym) => btn(key, '', sym, `aria-label="${label}" title="${label}"`)
export const visual = (id) => `<i class="ar-unit" data-skin="${id}" aria-hidden="true"></i>`
export const stripTitle = (label, hint = '') =>
  `<div class="ar-strip"><strong>${label}</strong><span>${hint}</span></div>`
const flags = { fair: 'award', peak: 'star', boss: 'flame' }
const gradeLabel = (a, id) => (a.engines[id] ? `进阶 ${rankOfHead(a.engines[id])}` : '未获得')
const arms = (id) => `<strong>${heads[id].name}</strong><span>${types[id].name}</span>`
export function coachSlot(c) {
  if (c.actual) return chassis[c.id]
  const data = c.gun ? coachFor(c.gun) : supportFor(c.id)
  return {
    ...data,
    skin: c.gun ? combat.indexOf(data) + 8 : support.indexOf(data) + 16,
    label: c.gun ? nameOf(c.gun) : data.module,
  }
}
// An illustrated departure list. A tap edits the actual depot, with
// passenger posts, side guns and auxiliary launchers in their real order.
function roster(v, guns, locked) {
  return v.cars
    .map((c, i) => {
      const title = i ? chassis[c.id].name : heads[v.head].name
      const face = c.work == null ? '' : portrait(c.work)
      const weapons = guns.filter((g) => g.index === i).map((g) => nameOf(g.gun))
      const label = i
        ? (weapons[0] || '辅助岗位') + (weapons.length > 1 ? ' +' + (weapons.length - 1) : '')
        : types[v.head].name
      const work = passengers[c.work]?.name || '待分配'
      const desc = [title, work, ...(i ? [] : [label]), ...weapons].join(' · ')
      return `<button type="button" class="ar-car" data-ar="garage:${c.id}" title="${desc}" aria-label="${desc}" ${locked ? 'disabled' : ''}>
     <span class="ac-lead">${face}${work}</span><i class="ac-number">${String(i + 1).padStart(2, '0')}</i>
     ${i ? art('car', c.id) : visual(v.head)}
     <strong>${title}</strong><span>${label}</span>
     </button>`
    })
    .join('')
}
function medal(a, mode) {
  const { score, win, loss, draw } = a[mode],
    level = tierAt(score)
  return `<div class="ar-rank" data-grade="${level}">${icon('award', 52)}<div><small>${mode === 'fair' ? '本赛季' : '本周'} · ${daysLeft(a, mode)} 天后重置</small>
 <h2>${titles[level]}</h2></div></div>
 <div class="ar-bar"><i style="width:${level < 5 ? score % 100 : 100}%"></i></div>
 <p class="ar-score"><b>${score}${level < 5 ? ' / ' + (level + 1) * 100 : ''} 分</b> ${win} 胜　${loss} 负　${draw} 平</p>`
}
function metrics(a) {
  return `<div class="ar-rank"><div><small>第七铸区　/　环形战场</small><h2>熔炉巨像</h2></div></div><div class="ar-records"><div><small>今日最高伤害</small><b>${count(a.daily)}</b></div><div><small>历史最高伤害</small><b>${count(a.best)}</b></div></div>`
}
const modeLabels = { fair: '车站编组 · 数值统一', boss: '60 秒 · 无限耐久', peak: '自有编组 · 养成生效' }
export function lobby({ s, a, mode, issue }) {
  const fair = mode === 'fair',
    boss = mode === 'boss',
    pending = a.pending,
    rolls = freeRolls(a)
  const legacy = pending && !pending.convoy
  const v = pending?.convoy || manifest(s)
  const guns = hardpoints(v, fair)
  const scale = !fair && (pending || expeditionGrowth(s, v, rankOfHead(v.count)))
  const power = fair ? 1 : strength(pending || { ...scale, mode, convoy: v })[0]
  const tip = boss ? '躲开红区，趁炉心敞开时反击。' : '先拆战斗车厢，再击毁对方车头。'
  const start = pending ? '继续对局' : boss ? '挑战巨像' : '匹配 AI'
  return `<div class="ar-lobby ar-${mode}">
 <div class="ar-shot"></div>
 <div class="ar-head">
 ${tool('home', '返回主菜单', 'back')}
 <nav aria-label="竞技场玩法">${(boss ? ['boss'] : ['fair', 'peak']).map((k) => `<button data-ar="mode:${k}" aria-pressed="${mode === k}" ${pending && k !== mode ? 'disabled' : ''}>${icon(flags[k], 19)}${modes[k]}</button>`).join('')}</nav>
 <div>${btn('history', '战绩', 'journal', 'aria-label="战绩与荣誉"')}${tool('rules', '玩法说明', 'help')}</div></div>
 <div class="ar-feature">
 <aside>
 <div class="ar-chip">${icon(boss ? 'timer' : 'pilot', 16)}${boss ? '单人挑战' : '本地 AI'} · ${modeLabels[mode]}</div>
 ${boss ? metrics(a) : medal(a, mode)}
 <p class="ar-tip">${pending ? `剩余 ${Math.ceil(60 - pending.tick / 30)} 秒 · 阵容已锁定` : tip}</p>
 </aside></div>
 <div class="ar-deck">
 ${issue ? `<p class="ar-issue" role="alert">${issue}</p>` : ''}
 <div class="ar-row"><div class="ar-title"><b>${legacy ? '旧版续战' : v.cars.length + ' 节 · ' + (guns.length + 1) + ' 门'}</b><span>${fair ? '公平数值' : `Lv.${scale.level}　火力 +${Math.round(100 * (power - 1))}%`}</span></div>
 <div class="ar-group">
 ${btn('garage:engine', '改装', 'formation', `aria-label="前往车库调整编组" ${pending ? 'disabled' : ''}`)}
 ${btn('hangar', `车头库${rolls ? `<em>${rolls}</em>` : ''}`, 'ticket', pending ? 'disabled' : '')}
 </div></div>
 <div class="ar-roster">
 ${legacy ? '<p>保留原阵容和进度，完赛后自动使用车站编组。</p>' : `<div class="ar-consist" aria-label="出战列车" style="--visible:${Math.min(5, v.cars.length)}">${roster(v, guns, !!pending)}</div>`}
 <div class="ar-action">${primary('start', start, boss ? 'flame' : 'play')}<small>${pending ? '已保留进度' : boss ? '刷新日纪录可领铆币' : '单场 60 秒 · 离线可玩'}</small></div>
 </div></div></div>`
}
export const panel = (
  title,
  body,
  foot = '',
  kind = '',
  close = 'close',
) => `<div class="ar-mask"><section class="ar-pane ${kind}" role="dialog" aria-modal="true" aria-labelledby="ar-title">
<header><h2 id="ar-title">${title}</h2>${close ? tool(close, '关闭', 'close') : ''}</header>
<div class="ar-scroll">${body}</div>${foot ? `<footer>${foot}</footer>` : ''}</section></div>`
const grid = (body, cls = '') => `<div class="ar-grid ${cls}">${body}</div>`
export function hangar({ a }, card) {
  const full = a.target < 0
  const pulls = freeRolls(a)
  let text = full
    ? '八款车头均已进阶完毕。'
    : `目标　${heads[a.target].name}　·　最多再抽 ${5 - a.miss} 次必得`
  const choiceList = heads
    .map((h, i) => {
      const n = a.engines[i]
      return `<button class="ar-choice" data-ar="focus:${i}" aria-pressed="${a.target === i}" ${n === 8 ? 'disabled' : ''}>
  ${visual(i)}${arms(i)}<em>${a.target === i ? '★ ' : ''}${gradeLabel(a, i)}　${n === 8 ? '满阶' : n + '/' + goalForHead(n)}</em></button>`
    })
    .join('')
  const receipt = card
    ? `<div class="ar-new" role="status">${visual(card.id)}<div><small>${card.first ? '新车头入库' : card.promoted ? '车头进阶成功' : '图纸 +1'}</small>
 <h3>${heads[card.id].name} · ${types[card.id].name}</h3><span>${types[card.id].tip}</span>
 ${card.id === a.owned.head ? '<strong>已在车站装配</strong>' : btn('fit:' + card.id, '装到我的列车', 'formation')}</div></div>`
    : ''
  return panel(
    '车头库',
    `${receipt}<p>点击车头指定保底目标。未满阶车型等概率出现，累计 1 / 2 / 4 / 8 张图纸自动解锁和进阶。更换车头后，铁路、竞技场与世界 BOSS 会同时换装。</p>
 ${grid(choiceList)}
 <p>最初两场各赠一次，此后每周前 3 场各赠一次，任意模式完赛即可。撤离不计入场次。每周额度已领 ${a.weekly} / 3。</p>`,
    `<p>${text}</p>${primary('recruit', '免费抽取 · ' + pulls, 'ticket', !pulls || full)}`,
    'ar-wide',
  )
}
const settlement = (r) => (r.mode === 'boss' ? plus(r.coins) + ' 铆币' : plus(r.delta) + ' 分')
export function history({ a }) {
  const medals = honors.map(
    (x, i) =>
      `<p>${icon(tierAt(a.record) > i ? 'award' : 'lock', 16)} ${(i + 1) * 100} 分 · ${titles[i + 1]} <b>${x}</b></p>`,
  )
  const rows = a.logs.map(
    (x) => `<div class="ar-entry">
 <span>${outcomeName[x.outcome]}</span><span>${modes[x.mode]}<small>${x.mode === 'boss' ? '熔炉巨像' : 'AI · ' + rival(x.seed).name}</small></span>
 <span>${count(x.damage)} 伤害</span><b>${settlement(x)}</b></div>`,
  )
  return panel(
    '战绩与荣誉',
    `${stripTitle('永久荣誉', '历史最高 ' + count(a.record) + ' 分')}
 <div class="ar-medals">${medals.join('')}</div>
 ${stripTitle('最近对局', '仅本机 · 最多 12 场')}${rows.join('') || '<p>完成一场对局后会在这里留下记录。</p>'}`,
    btn('decor', a.decor ? '已展示荣誉' : '展示荣誉', 'award', `aria-pressed="${a.decor}"`) +
      btn('close', '完成', 'check'),
  )
}
export function rules({ mode, s }) {
  const fair = mode === 'fair',
    boss = mode === 'boss'
  const level = s.cars[0].lv
  const tips = boss
    ? [
        ['timer', '60 秒无限耐久', '熔炉巨像会不断出招，击中炉心就能累积伤害。没有击杀门槛。'],
        [
          'speed',
          '抓住闪避时机',
          `红区倒计时进入最后 ${boostWindow} 秒时点加速。躲开攻势还会缩短装填。追踪弹雨、重锤震荡和熔炉射线轮番来袭。`,
        ],
        [
          'flame',
          '留一发主炮',
          `巨像出招后炉心会敞开约 2.7 秒，命中造成 ${coreBonus} 倍伤害。车头耐久耗尽会停火抢修 3 秒，计时仍继续。`,
        ],
        [
          'shield',
          '巨像随列车成长',
          `当前 Lv.${level}，三种攻击分别造成 ${[0, 1, 2].map((x) => bossHit(level, x)).join('、')} 点伤害。车头等级越高，攻击和报酬越高。`,
        ],
        [
          'metal',
          '每日最高报酬',
          `当前每 1000 点伤害约得 ${bossPay(1000, level)} 铆币。同日重赛只补超过已领报酬的部分，次日零点重置。中途撤离没有奖励。`,
        ],
      ]
    : [
        [
          'shot',
          '先打炮塔，再打车头',
          '点击敌车或上方目标栏锁定集火。武装车厢共同提供 70% 车头减伤，随击毁比例降低。击毁车头立即获胜。',
        ],
        [
          'timer',
          '超时怎么算',
          '60 秒到时，先比车头剩余耐久比例，再比存活车厢比例，都相同则平局。双方同时失去车头也是平局。',
        ],
        [
          'pilot',
          '模拟车长',
          '对手由本机生成，不连接真人或全球排行榜。段位越高，AI 越会判断护盾、残血与联动威胁。',
        ],
        [
          'award',
          fair ? '公平赛季 · 28 天' : '巅峰赛 · 每周',
          fair
            ? '保留车站的装备和岗位，统一等级、总耐久与基础炮塔火力。'
            : '使用自己的车头进阶、车厢等级、武器与乘客培养。AI 根据我方等级匹配相近强度。',
        ],
        [
          'star',
          '晋级与荣誉',
          '获胜 +30，落败或撤离扣 12 至 22 分，最低 0 分。平局不变。每 100 分晋级，赛季与每周积分独立，解锁的荣誉永久保留。',
        ],
      ]
  return panel(
    modes[mode] + ' · 玩法说明',
    `<div class="ar-tips">${tips.map(([ic, h, b]) => `<div>${icon(ic, 24)}<div><b>${h}</b><p>${b}</p></div></div>`).join('')}
 <div>${icon('formation', 24)}<div><b>车站编组</b><p>全列出战。炮位独立开火，岗位专精和相邻炮塔联动生效。点车厢可回车库改装。抢修每 16 秒修复一节受损最重的在役车辆。${boss ? '环轨需要手动抢修。' : '自动模式下，耐久低于 35% 时列车长会抢修。'}</p></div></div>
 <div>${icon('pad', 24)}<div><b>镜头和键盘</b><p>拖动战场转向，双指或滚轮缩放。H 或 C 切换全景，Z 回正，Q 或空格开炮，E 抢修，A 切换自动，${boss ? 'W 或 F 加速' : '数字 1 至 9 或滑动目标栏选敌'}，Esc 暂停。所有重置均按北京时间计算。</p></div></div></div>`,
    primary('close', '知道了', 'check'),
  )
}
