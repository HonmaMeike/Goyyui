import { passengers } from './fleetCast.js'
import { portrait } from './fleetCards.js'
import { memberBonus } from './companions.js'
import { affinity, chassis, compact, grades, links, personBonus } from './fleetCatalog.js'
import { icon } from './icons.js'
import { applyCrewPlan, canUndoCrewPlan, crewPlan, crewRating, undoCrewPlan } from './crewPlan.js'

const postName = (row) => chassis[row.car].name + ' · ' + row.name
const name = (id) => (id === null ? '空岗' : passengers[id].name)
const gradeKey = grades
  .map((grade, rank) => `<b data-grade="${rank}">${grade} +${personBonus({ rank })}%</b>`)
  .join('')

export function crewPlanEntry(s, f) {
  const faces = passengers.filter((p) => s.copies[p.id]).slice(0, 3)
  return `<div class="cpEntry">
    <button data-f="crewPlan" aria-haspopup="dialog"><span class="cpFaces">${faces.map((p) => portrait(p.id)).join('')}</span>
      <span>强度推荐<small>卡面为最高效能</small></span><b>一键上阵 ${icon('arrow', 15)}</b>
    </button>
    <button data-f="crewSort" aria-pressed="${!!f.strength}" title="按本车最高岗位效能排序">按强度 ↓</button>
  </div>`
}

export function ratingDetails(s, p) {
  const { base, copies, growth, special, best, score } = crewRating(s, p.id)
  return `<div class="cpRating">
    <div class="cpGrades">${gradeKey}</div>
    <strong>${s.copies[p.id] ? '本车最高' : '首张预估'} ${score}%</strong> · ${special ? postName(best) : '暂无专长岗'}
    <div>基础 100% · ${p.grade} +${base}%${copies ? ' · 默契 +' + copies + '%' : ''}${growth ? ' · 培养 +' + growth + '%' : ''}${special ? ' · 专长 +' + special + '%' : ''}</div>
  </div>`
}

function numbers({ before, after }) {
  const number = (n) => (n >= 100000 ? compact(n) : String(Number(n.toFixed(2))))
  return `<div class="cpStats">${[
    ['dps', '预计秒伤'],
    ['hp', '耐久'],
    ['perMin', '铆币 / 分'],
  ]
    .map(([key, label]) => {
      const a = before[key],
        b = after[key]
      const gain = Number(((b / a - 1) * 100).toFixed(2))
      return `<div><span>${label}</span><strong>${number(b)}</strong><small>${a === b ? '持平' : `原 ${number(a)} · ${gain ? '+' + gain : '&lt;0.01'}%`}</small></div>`
    })
    .join('')}</div>`
}

function pairs({ before, after }) {
  return links
    .map(({ line, stat, buff }, i) => {
      const a = Math.floor(before.counts[i] / 2),
        b = Math.floor(after.counts[i] / 2)
      return a === b ? '' : `<div>${line} · ${stat} +${a * buff}% → +${b * buff}%</div>`
    })
    .join('')
}

function line(s, row) {
  const { from, to, oldEff, eff, matched, changed } = row
  const p = passengers[to]
  const details = []
  if (p) {
    const base = personBonus(p)
    const copies = personBonus(p, s.copies[to]) - base
    const growth = memberBonus(s, to, matched)
    details.push(p.job, '品阶 +' + base + '%')
    if (copies) details.push('默契 +' + copies + '%')
    if (growth) details.push('培养 +' + growth + '%')
    if (matched) details.push('专长 +' + affinity + '%')
  }
  return `<div class="cpPost ${changed ? 'cpChange' : ''}">
    ${p ? portrait(to) : `<span>${icon('user', 22)}</span>`}
    <div><span>${postName(row)}</span>
    <strong>${changed ? `<s>${name(from)}</s> → ` : ''}${name(to)}</strong>
    ${p ? `<b data-grade="${p.rank}">${p.grade}</b> ${matched ? '<em>专长</em>' : ''}` : ''}
    <small>${p ? details.join(' · ') : '暂无可用乘客'}</small>
    </div>
    <div class="cpEff">${changed ? `<small>原 ${oldEff}%</small>` : ''}<strong>${eff}%</strong></div>
  </div>`
}

export function crewPlanSheet(s, m) {
  const { plan, applied } = m
  const { before, after, rows, changes, away } = plan
  const undo = canUndoCrewPlan(s, m.previous)
  const changeText = changes ? `${applied ? '已调整' : '建议调整'} ${changes} 岗` : '暂无更优搭配'
  const title = applied ? '上阵完成' : '强度推荐'
  const summary = pairs(plan)
  return [
    title,
    `<section class="cpBody fScroll">
    ${numbers(plan)}
    <div class="cpCaption"><strong>${changeText}</strong><span>专长 ${after.matched} / ${after.filled} · 同乡 ${before.pairs} → ${after.pairs} 对</span></div>
    ${summary ? `<div class="cpPairs">${summary}</div>` : ''}
    <div class="cpList">${[...rows]
      .sort((a, b) => Number(b.changed) - Number(a.changed))
      .map((row) => line(s, row))
      .join('')}</div>
    <p>优先提升全列火力，兼顾耐久和收益。同乡配对可弥补单岗效能的下降。${away ? '外勤 ' + away + ' 人不调动。' : ''}</p>
    <div class="cpGrades">品阶加成 ${gradeKey}</div>
  </section>
  <div class="cpActions">
    <button class="fBtn" data-f="toCrew">手动排班</button>
    ${undo ? '<button class="fBtn fMint" data-f="crewUndo">撤销上阵</button>' : ''}
    ${!applied && changes ? `<button class="fBtn fGold" data-f="crewDeploy">${icon('check', 17)} 一键上阵</button>` : !undo ? '<button class="fBtn fGold" data-f="close">完成</button>' : ''}
  </div>`,
  ]
}

export function crewPlanCommand(f, cmd) {
  const { s, modal } = f
  if (cmd === 'crewSort') {
    f.filters.strength = !f.filters.strength
    f.render(false, false)
    f.main.querySelector('[data-f="crewSort"]').focus({ preventScroll: true })
    return f.toast(f.filters.strength ? '已按本车最高岗位效能排序' : '已恢复图鉴顺序')
  }
  if (cmd === 'crewPlan') {
    if (f.page !== 'crew') {
      f.filters = { status: '已招募' }
      f.go('crew')
    }
    return f.open('crewPlan', { plan: crewPlan(s), previous: f.crewChange })
  }
  if (modal?.kind !== 'crewPlan') return
  const install = cmd === 'crewDeploy'
  const ok = install ? applyCrewPlan(s, modal.plan) : undoCrewPlan(s, modal.previous)
  if (!ok) {
    f.open('crewPlan', { plan: crewPlan(s) }, true)
    return f.toast('排班已变，推荐已刷新')
  }
  f.crewChange = install ? modal.plan : null
  modal.previous = f.crewChange
  modal.applied = install
  if (!install) modal.plan = crewPlan(s)
  f.mutated({ song: install ? 'fit' : 'ding', message: install ? '' : '已恢复上阵前的岗位' })
  f.box.querySelector('.cpBody').scrollTop = 0
}
