import { passengers } from './fleetCast.js'
import { saveImage } from './device.js'
import { talents, talentCooldown, milestones } from './fleetTalents.js'
import {
  lines,
  chassis,
  weapons,
  grades,
  idLabel,
  links,
  lineIndex,
  tint,
  personBonus,
  affinity,
} from './fleetCatalog.js'
import { icon } from './icons.js'

// Sheets 0–3 are triptychs, sheet 4 is four sailors and sheets 5–12 are 4 by 2.
// Crop the whole 1:2 print inside a second viewport, even for tiny face icons.
export function artFrame(id) {
  const sheet = id < 12 ? Math.floor(id / 3) : id < 16 ? 4 : 5 + Math.floor((id - 16) / 8)
  const nx = sheet < 4 ? 3 : 4,
    ny = sheet > 4 ? 2 : 1,
    x = id % nx,
    y = ny === 1 ? 0 : Number(id % 8 >= 4)
  return { sheet, nx, ny, x, y }
}
export function portrait(id, style = '') {
  const { sheet, nx, ny, x, y } = artFrame(id)
  return `<span class="fArt ${style}" aria-hidden="true"><i class="fPrint ${sheet ? '' : 'radioFace'}" data-sheet="${sheet}" style="background-size:${nx * 100}% ${ny * 100}%;background-position:${(x * 100) / (nx - 1)}% ${y * 100}%"></i></span>`
}
export function tile(p, label = '', action = 'person', extras = '', score = 0) {
  const strength = score ? '本车最高岗位效能 ' + score + '%' : ''
  return `<button type="button" class="fTile ${extras}" data-f="${action}" data-id="${p.id}" data-rank="${p.rank}" aria-label="${p.name} · ${p.grade} · ${p.job} ${label}${strength ? ' · ' + strength : ''}">
  ${portrait(p.id)}<i class="fTag">${p.grade}</i>${score ? `<b class="cpScore" title="${strength}">${score}%</b>` : ''}<span class="fLegend">${label ? `<small>${label}</small>` : ''}<strong>${p.name}</strong><span>${p.job}</span></span></button>`
}
export function shortButton(cmd, sym, label, disabled = false) {
  return `<button class="fCircle" data-f="${cmd}" title="${label}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${icon(sym)}</button>`
}
export function talentCard(p, unlocked = false, copies = 0, quick = 0) {
  const next = milestones.find((n) => n > copies)
  return `<div class="fSpec fAbility ${unlocked ? 'known' : ''}">
 <b>${icon(unlocked ? 'star' : 'journal', 17)} ${p.talent}<small>${unlocked ? '已觉醒' : '首次外勤后觉醒'} · ${Number((talentCooldown(copies) - quick).toFixed(1))} 秒冷却</small></b>
 <span>${talents[p.id].detail}</span>
 ${copies ? `<div class="fBond"><span>${milestones.map((n) => `<i class="${copies >= n ? 'lit' : ''}"></i>`).join('')}</span>${next ? '默契 ' + next + ' 时冷却降至 ' + Number((talentCooldown(next) - quick).toFixed(1)) + ' 秒' : '默契已达最高减冷却效果'}</div>` : ''}</div>`
}
export function profile(p, copies = 0, active = null, unlocked = false, growth = {}) {
  const link = links[lineIndex(p.id)],
    bonus = personBonus(p, copies) + (growth.base || 0)
  return `<div class="fRecord" data-rank="${p.rank}">
 <button class="fPaper" data-f="zoom" aria-label="放大或缩小${p.name}的立绘，左右键切换乘客" aria-pressed="false">${portrait(p.id)}<i>NO. ${idLabel(p.id)}<span> · ${p.name}</span></i><b>${icon('search', 15)}</b></button>
 <div class="fBio"><div class="fByline"><span class="fTag">${p.grade}</span>${p.line} · ${p.job}</div>
 <h2>${p.name}${copies ? `<small>默契 ${copies}</small>` : ''}</h2>
 <p class="fQuote">「${p.quote}」</p>
 <div class="fSpec">
 <b>${icon('gear', 17)} 岗位专长</b>
 ${growth.rating || ''}
 <span>任意岗位效能 +${bonus}% · 以下专长再 +${affinity + (growth.special || 0)}%</span>
 <div class="fCert">${[chassis[p.car], weapons[p.gun]].map((it) => `<span style="color:${tint(it.paint)}">${icon(it.icon, 16)}${it.name}</span>`).join('')}</div>
 </div>
 ${talentCard(p, unlocked, copies, growth.quick)}
 <div class="fSpec"><b>${icon('people', 17)} ${link.name}${active == null ? '' : `<small>同乡在岗 ${active} / 8</small>`}</b>
 <span>每 2 位同乡在岗，全列${link.stat.replace('全列', '')} +${link.buff}%。</span></div></div></div>`
}
export function matchesPerson(p, filters) {
  const { rank, line, q } = filters
  return (
    (!rank || rank === p.grade) &&
    (!line || line === p.line) &&
    (!q ||
      [
        p.name,
        p.job,
        p.line,
        p.talent,
        talents[p.id].detail,
        chassis[p.car].name,
        chassis[p.car].role,
        weapons[p.gun].name,
        idLabel(p.id),
      ].some((t) => t.includes(q.trim())))
  )
}
export function options(items, label, value = '') {
  return (
    `<option value="">${label}</option>` +
    items.map((v) => `<option${value === v ? ' selected' : ''}>${v}</option>`).join('')
  )
}
export function filters(f = {}, extra = '') {
  // The search value is always set via the DOM, never interpolated into markup.
  return `<div class="fFilters"><label class="fSearch">${icon('search', 17)}<input type="search" aria-label="搜索乘客" maxlength="24" autocomplete="off" placeholder="姓名、职业、车厢或炮塔"></label>
 <select aria-label="按地区" data-by="line">${options(lines, '全部地区', f.line)}</select>
 <select aria-label="按稀有度" data-by="rank">${options(grades, '稀有度', f.rank)}</select>${extra}</div>`
}
export function stepPerson(id, group, delta) {
  const from = group.findIndex((p) => p.id === id)
  if (from === -1 || !group.length) return passengers[(id + delta + passengers.length) % passengers.length].id
  return group[(from + delta + group.length) % group.length].id
}
export function enlarge(root, expanded) {
  root.classList.toggle('fExpanded', expanded)
  root.querySelector('.fPaper')?.setAttribute('aria-pressed', String(expanded))
  root.scrollTop = 0
}
export function exportPrint(id, root) {
  const image = new Image(),
    { nx, ny, x, y } = artFrame(id)
  const url = getComputedStyle(root.querySelector('.fPaper .fPrint')).backgroundImage
  image.onload = () => {
    const canvas = document.createElement('canvas'),
      w = image.width / nx,
      h = image.height / ny
    // Leave a two-pixel bleed to exclude the adjoining print.
    const sx = Math.ceil(x * w) + 2,
      sy = Math.ceil(y * h) + 2
    canvas.width = Math.floor((x + 1) * w) - sx - 2
    canvas.height = Math.floor((y + 1) * h) - sy - 2
    canvas.getContext('2d').drawImage(image, -sx, -sy)
    saveImage(`末日列车-${idLabel(id)}-${passengers[id].name}.png`, canvas.toDataURL())
  }
  image.src = url.replace(/^url\(["']?|["']?\)$/g, '')
}
