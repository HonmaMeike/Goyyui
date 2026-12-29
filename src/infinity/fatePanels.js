import { icon } from '../icons.js'
import { portrait } from '../fleetCards.js'
import { passengers } from '../fleetCast.js'
import { chassis, weapons } from '../fleetCatalog.js'
import { types } from '../arena/catalog.js'
import { count } from './dispatch.js'
import { perks } from './catalog.js'
import { fusions, mergeDamage } from './fusion.js'
import { levels, fusionCount, destinations, bestSide, encounter, bestAnswer } from './signals.js'
import { extraAlloy, policies, upgrades, routes } from './routes.js'
import { bossTitle } from './bosses.js'

export const emblem = (i) =>
  `<i aria-hidden="true" class="ixEmblem" style="--x:${((i % 4) * 100) / 3}%;--y:${Math.floor(i / 4) * 100}%"></i>`
const scene = (i) =>
  `<div class="ixSceneArt" aria-hidden="true"><i style="--x:${(i % 3) * 50}%;--y:${Math.floor(i / 3) * 50}%"></i></div>`
export const reportLink = `<button data-ix="report" class="ixGhost">${icon('journal', 19)}战报</button>`
const top = `<button data-ix="station">${icon('home', 19)}保存回站</button>`
const end = `<button data-ix="retreat">${icon('chest', 19)}撤离结算</button>`
const modIndex = (k) => 4 + Object.keys(upgrades).indexOf(k)
export const preference = (a) => `<label class="ixPolicy" title="${policies[a.policy][1]}">
  <select aria-label="自动选路偏好" data-ix-policy>${Object.entries(policies)
    .map(([k, p]) => `<option value="${k}" ${a.policy === k ? 'selected' : ''}>${p[0]}</option>`)
    .join('')}</select>
  <i aria-hidden="true"></i></label>`
const footer = (a) => `<div class="ixPilot">${preference(a)}
  <button data-ix="auto" aria-pressed="${a.auto}">自动续战 <b>${a.auto ? '开' : '关'}</b></button>
  <span id="ixAutoTime" aria-live="off"></span></div>`
const health = (r) => '耐久 ' + Math.ceil(r.hull / 100) + '%'
export function junctionPanel(c) {
  const r = c.a.run
  const next = destinations(r)
  const best = bestSide(r, c.a.policy)
  const hidden = next.find((x) => x.id === 'abyss')
  const subtitle = hidden
    ? hidden.boss === 'night'
      ? '永夜信号已锁定 · 深渊出现第三种形态'
      : !r.fate.wins.whale
        ? '击破巨鲸，携两种融合重返深渊'
        : '集齐两种融合再来深渊，唤醒永夜'
    : '沿线增益持续 5 波'
  const card = (
    item,
  ) => `<button class="ixRoute" style="--tint:${item.tone}" data-ix="${item.side === -1 ? 'left' : 'right'}" aria-label="${item.side === -1 ? '左' : '右'}线 · ${item.name} · ${item.danger} · ${item.benefit} · ${bossTitle(item.boss)}">
    ${scene(item.art)}
    <span class="ixFlank"><b>${icon(item.side === -1 ? 'back' : 'arrow', 19)} ${item.side === -1 ? '左' : '右'}线</b>
    ${item.side === best ? '<strong>推荐</strong>' : ''}</span>
    <span class="ixRouteText">
      <strong>${item.name}</strong>
      <b>${item.danger}</b>
      <span>${item.benefit}</span>
      <small>${bossTitle(item.boss)} ${icon('arrow', 15)}</small>
    </span></button>`
  return `<section class="ixFork">
    <header>${top}<div><h2>命运岔道</h2><p>第 ${r.cleared + 2} 波首领　/　${health(r)}</p></div>${end}</header>
    <div class="ixRails">
      <div class="ixBearings">${next.map(card).join('')}</div>
      <div class="ixForkTail"><p>${subtitle}</p>${footer(c.a)}</div>
    </div>
  </section>`
}
export function switchPanel(c) {
  const z = routes[c.a.run.fate.route]
  return `<section class="ixPassing" style="--tint:${z.tone}">
     <div><small>${c.a.run.fate.side === -1 ? '左' : '右'}线　/　第 ${c.a.run.cleared + 1} 波</small><h2>${z.name}</h2>
     <p>${c.a.run.fate.boss === 'night' ? '永夜君王 · 额外掉落 3 合金' : z.benefit}</p></div>
     <button data-ix="skip">跳过 ${icon('arrow', 17)}</button>
   </section>`
}
export function incidentPanel(c) {
  const r = c.a.run,
    event = encounter(r),
    choice = bestAnswer(r, c.a.policy)
  const option = (
    o,
    i,
  ) => `<button data-ix="answer${i + 1}" ${o.disabled ? 'disabled' : ''}>${o.mod ? emblem(modIndex(o.mod)) : icon(i ? 'heart' : event.id === 'rescue' ? 'people' : 'power', 40)}
    <span><b>${o.title} ${choice === i + 1 ? '<small>推荐</small>' : ''}</b>
    <span>${o.disabled ? '耐久不足，无法交换' : o.text}</span></span>${icon('arrow', 18)}</button>`
  return `<section class="ixStop">
    <div class="ixStopCanvas">${scene(event.art)}
      <div><small>${routes[r.fate.route].name}　 /　沿途信号</small>
        <h2>${event.title}</h2><p>${event.quote}</p></div>
    </div><div class="ixStopChoices">
       <p>第 ${r.cleared} 波通过 · ${health(r)} · 觉醒 ${r.charge}%</p>
       ${event.options.map(option).join('')}
       ${footer(c.a)}
    </div><nav>${top}${end}</nav>
  </section>`
}

export function bondFor(r, i) {
  const key = perks[i].id
  const index = fusions.findIndex((f) => f.pair.includes(key))
  if (index < 0) return null
  const f = fusions[index]
  const mate = perks.findIndex((other) => other.id !== key && f.pair.includes(other.id))
  const level = Math.min(r.picks[i] + 1, r.picks[mate])
  return { ...f, index, level, mate: perks[mate].name, gain: level > r.picks[i] }
}
export function activeMods(f) {
  const entries = Object.entries(f.mods).filter(([, v]) => v)
  if (!entries.length) return ''
  return `<div class="ixMods">${entries.map(([k, v]) => `<span>${emblem(modIndex(k))}${upgrades[k][0]} ×${v}</span>`).join('')}</div>`
}
export const bondPopup = (bond) => `<div class="ixEvolve" role="status">${emblem(bond.index)}
  <div><small>${bond.level === 1 ? '战术融合' : '融合进阶'}　 / 　Lv.${bond.level}</small><b>${bond.name}</b></div></div>`

function manual(r) {
  const powers = levels(r)
  return `<div class="ixBlueprint">
  <p>两张战术各持一张即可融合，等级取两者的较低值。</p>
  ${fusions
    .map(
      (f, i) => `<div data-ready="${!!powers[f.id]}">${emblem(i)}
      <div><b>${f.name} <small>${powers[f.id] ? 'Lv.' + powers[f.id] : '未激活'}</small></b>
      <strong>${f.pair
        .map((k) => {
          const j = perks.findIndex((p) => p.id === k)
          return perks[j].name + (r.picks[j] ? ' ×' + r.picks[j] : '')
        })
        .join(' ＋ ')}</strong>
      <p>${f.text}</p></div></div>`,
    )
    .join('')}
  <p>${r.fate.wins.whale ? '巨鲸已击破' : '在深渊击破虚空巨鲸'} · 携两种融合再入深渊，挑战永夜君王。</p>
  ${Object.entries(upgrades)
    .map(
      ([k, [name, note]]) =>
        `<div data-ready="${!!r.fate.mods[k]}">${emblem(modIndex(k))}<div><b>${name} <small>${r.fate.mods[k]} / 3</small></b><p>每级${note}，本局有效。</p></div></div>`,
    )
    .join('')}
  </div>`
}
function rowDetails(view, id) {
  if (id === 'other') return ['其他火力', '战术、觉醒与支援', icon('power', 30)]
  if (view === 'crew') {
    const p = passengers[Number(id)]
    return [p.name, p.job + ' · ' + p.grade, portrait(p.id)]
  }
  if (view === 'cars')
    return [
      id === 'engine' ? '车头' : chassis[id].name,
      id === 'engine' ? '专属主炮' : '该车各炮位合计',
      icon(chassis[id].icon, 30),
    ]
  const [car, slot, key] = id.split('-')
  if (slot === 'main') return [types[Number(key)].name, '车头 · 主炮', icon('pulse', 30)]
  const gun = weapons[key]
  return [
    gun.name,
    chassis[car].name + ' · ' + (slot === 'aux' ? '内置' : Number(slot) + 1 + ' 号炮位'),
    icon(gun.icon || 'target', 30),
  ]
}
function rows(d, view) {
  const grouped = { ...d[view] }
  if (view !== 'crew' && d.other) grouped.other = d.other
  const values = Object.entries(grouped)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
  const note =
    view === 'crew'
      ? '炮手与列车长的武器输出、乘客支援及个人灼烧。与武器统计有重叠。'
      : '按命中时的车厢和炮位累计。伤害按实际扣除的生命计算。'
  const list = values
    .map(([id, n]) => {
      const [name, detail, art] = rowDetails(view, id)
      const percent = (100 * n) / d.total
      return `<li><span class="ixRankArt">${art}</span><div><b>${name}</b><small>${detail}</small></div><div><b>${count(n)}</b><small>${percent < 0.1 ? '＜0.1' : percent.toFixed(1)}%</small></div>
      <i style="--part:${percent}%"></i></li>`
    })
    .join('')
  return `<p>${note}</p><ol>${list || '<li class="ixNothing">暂时没有可统计的伤害。</li>'}</ol>`
}
export function reportPanel(c) {
  const r = c.a.run || c.finished
  const state = c.a.run || c.a.last
  const live = c.returnTo === 'pause'
  const f = state.fate,
    d = live ? mergeDamage(f.damage, c.battle.damage) : f.damage
  const labels = { cars: '车厢', guns: '炮塔', crew: '乘客', ...(r && { tactics: '战术' }) }
  const view = c.reportTab
  const fallen = Object.entries(f.wins)
    .filter(([, n]) => n)
    .map(([k, n]) => bossTitle(k) + ' ×' + n)
    .join('　')
  return `<section class="ixMenu ixReport">
    <header><button data-ix="back" aria-label="返回">${icon('back', 24)}</button>
      <div><small>${live ? '本局实时' : '本局累计'}　 /　${live ? '第 ' + c.battle.plan.wave + ' 波' : '通过 ' + state.cleared + ' 波'}</small><h2>战斗报告</h2></div>
      <div><small>总伤害</small><b>${count(d.total)}</b></div></header>
    <div class="ixReportTabs">${Object.entries(labels)
      .map(([k, name]) => `<button aria-pressed="${view === k}" data-ix="log-${k}">${name}</button>`)
      .join('')}</div>
    <div class="ixReportBody" tabindex="0">${view === 'tactics' ? manual(r) : rows(d, view)}
      ${f.origin ? '<p>伤害从版本更新后的第 ' + (f.origin + 1) + ' 波开始记录。</p>' : ''}
      <div class="ixHistory">${fallen ? '<p>' + fallen + '</p>' : ''}
       <p>救援 ${f.saved} 次　·　额外合金 +${extraAlloy(f)}${r ? '　·　融合 ' + fusionCount(r) + ' / 4' : ''}</p>
      </div>
    </div>
  </section>`
}
