import { manifest } from '../infinity/dispatch.js'
import { audio } from '../audio.js'
import { stats } from '../fleetState.js'
import { difficulty } from '../fleetBattle.js'
import { compact } from '../fleetCatalog.js'
import { icon } from '../icons.js'
import { arrivalLabel } from '../line.js'
import {
  threats,
  tideScale,
  hornRates,
  unlocked,
  swarms,
  breeds,
  traits,
  mutations,
  partLabels,
  partBenefits,
} from './catalog.js'

const btn = (id, body, cl = '', props = '') =>
  `<button class="${cl}" data-ui="st-${id}" ${props}>${body}</button>`
const pressed = (v) => 'aria-pressed="' + !!v + '"'
const tabs = ['出击', '怪物图鉴', '巨神攻略', '战报', '万怪无尽']
const passives = [
  '生命越低，攻击越快。优先补上最后一击。',
  '普通弹药威力减弱，用穿甲或主炮击破。',
  '持续恢复生命，燃烧可中断再生。',
  '倒下时分裂成两只幼体，留意身后的车厢。',
  '为其他怪物减伤。先击破护卫，再集中火力。',
  '周期性干扰装填并解除锁定，注意重新瞄准。',
  '周围怪物攻击更频繁，伤害也更高。',
]
export const tidePin = () =>
  btn(
    'tide',
    '<i class="tdPainting"></i><span>末日狂潮<small>万怪无尽</small></span>' + icon('arrow', 16),
    'tdPin',
    'aria-keyshortcuts="V" title="末日狂潮 · V"',
  )
export function syncTidePin(d) {
  const level = d.s.tide.level
  const pin = d.el.querySelector('.tdPin')
  pin.classList.toggle('tdArmed', !!level)
  pin.querySelector('small').textContent = level
    ? '已接令 · ' + threats[level - 1].rank
    : d.s.infinity.run
      ? '无尽 · 续战'
      : '万怪无尽'
}

const illustration = (i) =>
  `<i class="tdPlate" aria-hidden="true" style="background-position:${(i % 5) * 25}% ${i < 5 ? 0 : 100}%"></i>`
const portrait = (img, body) =>
  `<aside class="tdPoster ${img ? 'tdPaper' : 'tdPainting'}">${img}<section>${body}</section></aside>`
function order(d) {
  const { s, dispatchOrder: o } = d
  const lvl = o.level,
    spec = threats[lvl - 1]
  const clears = s.tide.clears[lvl - 1],
    dps = stats(s).dps
  const cap = s.line.auto ? o.limit : 0
  const scale = tideScale(lvl, difficulty(s.stage))
  const goal = Math.ceil(spec.dps * (1 + cap * 0.18) * (1 + 0.18 * (scale - 1)))
  const tracked = s.tempest.quarry >= 0
  const reward = clears
    ? '已通关 ' + clears + ' 次' + (lvl >= 3 ? ' · 合金 ×1' : '')
    : '首胜 · 星晶 ×' + 30 * lvl + '　强化合金 ×' + 2 * lvl
  const manual = !s.line.auto || (s.pilot.on && !s.pilot.pulse)
  const cta = tracked
    ? btn('storm', '管理巨兽追踪 ' + icon('arrow'), 'tdGo')
    : btn('tideGo', '迎战巨神 ' + icon('depart', 26), 'tdGo')
  const highRisk = dps < goal * 0.8
  const risk = tracked
    ? '正在追踪巨兽，请先取消追踪'
    : (highRisk ? '高危 · ' : '') + '本车秒伤 ' + compact(Math.floor(dps)) + '　建议 ' + compact(goal)
  const auto = cap
    ? '预计引来 ' + cap * spec.burst + ' 只 · 额外 +' + hornRates[cap] + '%'
    : '每次引来 ' + spec.burst + ' 只 · 最多 +75%'
  return (
    portrait(
      '',
      `<small>06:03　/　${arrivalLabel(s)}</small><h2>末日<span>狂潮</span></h2><p>掩护居民撤离，突破包围。<br>击碎巨神装甲，用主炮终结核心。</p>`,
    ) +
    `<article class="tdBrief">
   <section class="tdRanks" aria-label="选择威胁等级">${threats.map((v, i) => btn('tideLevel' + (i + 1), `<b>${v.rank}</b><small>${s.tide.clears[i] ? '已突破' : i === 0 ? '入门' : '威胁'}</small>`, '', pressed(i === lvl - 1) + ' aria-label="威胁 ' + v.rank + ' · ' + v.name + '"')).join('')}</section>
   <div class="tdThreat"><strong>${spec.name}</strong><b>增援 ${spec.count.toLocaleString('zh-CN')} 只</b></div>
   <div class="tdQuota"><b>胜利铆币 +${spec.coins + hornRates[cap]}%</b><span>${reward}</span></div>
   <section class="tdSettings"><div><b>自动鸣笛</b><small>${s.line.auto ? auto : '已选手动驾驶 · 战中可自行鸣笛'}</small></div>
   <div class="tdHorns">${hornRates.map((rate, i) => btn('tideAuto' + i, i ? i + ' 次' : '关', '', pressed(i === cap) + ' title="鸣笛加成 +' + rate + '%"' + (!s.line.auto && i ? ' disabled' : ''))).join('')}</div></section>
   <div class="tdOptions">${btn('tideLoop', '<i>' + icon('check', 14) + '</i>胜后连续迎战', 'tdRepeat', pressed(o.repeat))}
   ${s.tide.level ? btn('tideCancel', '撤销接令', 'tdCancel') : btn('tideTab2', '如何终结 ' + icon('arrow', 13), 'tdCancel')}</div>
   <div class="tdRating${tracked || highRisk ? ' tdRisk' : ''}">${risk}</div>${cta}
   ${o.repeat || manual ? '<small class="tdExplain">' + (manual ? '手动终结 · 核心暴走时请亲自开炮。离线期间仅积累巡航收益。' : '离线值守只迎战当前一程，随后普通行驶。胜利后上线继续迎战。') + '</small>' : ''}
  </article>`
  )
}
function fieldGuide(o) {
  const i = o.foe,
    mob = swarms[breeds[i]]
  const tags = mutations.map((v, j) => btn('tideTrait' + j, traits[v], '', pressed(j === o.trait))).join('')
  return (
    portrait(
      illustration(i),
      `<small>荒原档案　/　${String(i + 1).padStart(2, '0')} · 10</small><h2>${mob.name}</h2><p>${mob.tip}</p>`,
    ) +
    `<article class="tdBrief tdGuide"><h3>感染群落 <small>点击查看弱点</small></h3>
   <section class="tdAlbum">${breeds.map((k, j) => btn('tideFoe' + j, illustration(j) + '<span>' + swarms[k].name + '</span>', '', pressed(i === j))).join('')}</section>
   <h3>精英特性 <small>高危地区可同时出现三种</small></h3>
   <section class="tdTraits">${tags}</section>
   <p class="tdExplain">${passives[o.trait]}</p></article>`
  )
}
function bossGuide(s) {
  return (
    portrait(
      '',
      `<small>轨道封锁　/　首领</small><h2>断轨巨神</h2><p>触碰巨神或部件条即可集火。<br>瞄准胸甲，或先拆掉最危险的武器。</p>`,
    ) +
    `<article class="tdBrief tdTactics">
   <h3>部件破坏 <small>标记曾经击破的部件</small></h3>
   <ol>${partLabels.map((label, i) => `<li><i>${s.tide.parts & (1 << i) ? icon('check', 16) : '0' + (i + 1)}</i><b>${label}</b><span>${partBenefits[i]}</span></li>`).join('')}</ol>
   <h3>终结时机</h3>
   <p class="tdExplain">巨神蓄力时开主炮，可以打断攻击。车尾被抓住后，5 秒内击破机械臂即可脱困。</p>
   <p class="tdExplain"><b>反应堆暴走</b>时主炮立即充能。在 12 秒内向核心开炮！自动驾驶开启主炮时会代为终结。</p>
   ${btn('tideTab0', '返回出击 ' + icon('arrow'), 'tdGo')}</article>`
  )
}
function logbook(s) {
  const t = s.tide,
    r = t.last
  const record = r
    ? [`击破 ${r.kills} 只`, `精英 ${r.elite} 只`, `最高 ${r.best} 连杀`, `鸣笛 ${r.horns} 次`]
    : []
  return (
    portrait(
      '',
      `<small>行动记录　/　历史最高</small><h2>${t.best}<span> 连杀</span></h2><p>成功撤离 ${t.clears.reduce((a, b) => a + b, 0)} 次　·　部件收集 ${partLabels.filter((_, i) => t.parts & (1 << i)).length}/5</p>`,
    ) +
    `<article class="tdBrief tdLog"><h3>最近一程</h3>
   ${
     r
       ? `<strong>${threats[r.level - 1].name} · ${r.win ? '突破' : '撤退'}</strong><div>${record.map((v) => '<b>' + v + '</b>').join('')}</div>
   <p class="tdExplain">${r.win ? '狂潮额外奖励　铆币 +' + r.coins + (r.stars ? ' · 星晶 +' + r.stars : '') + (r.alloy ? ' · 合金 +' + r.alloy : '') : '本次未取得狂潮加成。降低难度或减少鸣笛再试试。'}</p>`
       : '<p class="tdExplain">还没有行动记录。首次迎战建议从威胁 I 开始，熟悉火力后再鸣笛引怪。</p>'
   }
   <h3>突破次数</h3><ol>${threats.map((v, i) => `<li><i>${v.rank}</i><b>${v.name}</b><span>${t.clears[i]} 次</span></li>`).join('')}</ol>
   ${btn('tideTab0', '选择威胁 ' + icon('arrow'), 'tdGo')}</article>`
  )
}
export function tidePanel(d) {
  if (d.sheet !== 'tide') return ''
  const o = d.dispatchOrder
  return `<nav class="tdTabs" aria-label="末日狂潮">${btn('close', icon('back', 22), 'tdBack', 'aria-label="返回整备站"')}
    ${[0, 4, 1, 2, 3].map((i) => btn('tideTab' + i, tabs[i], i === 4 ? 'ixTab' : '', pressed(o.page === i))).join('')}</nav>
    <section class="ct-body tdBoard" data-log="${o.page}">${[() => order(d), () => fieldGuide(o), () => bossGuide(d.s), () => logbook(d.s), () => manifest(d.s)][o.page]()}</section>`
}
export function tideAction(d, id) {
  if (!id.startsWith('tide')) return false
  const { s } = d
  if (id === 'tide') {
    if (d.settleForEdit()) return true
    const t = s.tide
    d.dispatchOrder = {
      level: t.level || t.last?.level || 1,
      limit: t.limit,
      repeat: t.repeat,
      page: 0,
      foe: 0,
      trait: 0,
    }
    d.sheet = 'tide'
    d.refresh()
    d.drawer.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true })
    return true
  }
  if (d.sheet !== 'tide') return true
  const o = d.dispatchOrder,
    i = Number(id.slice(-1))
  const current = d.drawer.querySelector('.tdBoard')
  if (id === 'tideEndless') {
    if (o.page === 4 && !d.settleForEdit()) d.depart('infinity')
    return true
  }
  if (/^tideTab[0-4]$/.test(id)) {
    o.page = i
    current.scrollTop = 0
  } else if (/^tideLevel[1-5]$/.test(id)) o.level = i
  else if (/^tideAuto[0-3]$/.test(id) && s.line.auto) o.limit = i
  else if (/^tideFoe[0-9]$/.test(id)) o.foe = i
  else if (/^tideTrait[0-6]$/.test(id)) o.trait = i
  else if (id === 'tideLoop') o.repeat = !o.repeat
  else if (id === 'tideCancel') {
    if (d.settleForEdit()) return true
    s.tide.level = 0
    d.persist('已恢复普通行程')
    return true
  } else if (id === 'tideGo') {
    if (!unlocked(s, o.level) || s.tempest.quarry >= 0 || d.settleForEdit()) return true
    const { level, limit, repeat } = o
    Object.assign(s.tide, { level, limit, repeat })
    d.persist('已接令 · ' + threats[level - 1].name)
    if (d.s === s && !d.slot.message) d.depart()
    return true
  } else return true
  audio.fx('lock', { gap: 0.1 })
  d.refresh()
  d.drawer.querySelector('[data-ui="st-' + id + '"]')?.focus({ preventScroll: true })
  return true
}
