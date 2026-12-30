import { album } from './figure/album.js'
import { passengers } from './fleetCast.js'
import { lines, idLabel } from './fleetCatalog.js'
import { memories } from './personalLines.js'
import { gifts } from './companions.js'
import { styles, moveText } from './crewSupport.js'
import { icon } from './icons.js'
import {
  tile,
  profile,
  portrait,
  filters,
  options,
  matchesPerson,
  shortButton,
  stepPerson,
  exportPrint,
  enlarge,
} from './fleetCards.js'
const $ = (q) => document.querySelector(q),
  sheet = $('dialog')
const viewer = album(sheet, () => inspect(selected))
let selected = 0,
  visible = passengers,
  filter = {}
const crew = [47, 79, 64, 5, 8]
$('#lineup').innerHTML = crew
  .map(
    (id, i) =>
      `<button aria-label="${passengers[id].name}" data-f="person" data-id="${id}" style="--i:${i - 2}">${portrait(id)}</button>`,
  )
  .join('')
const favourites = gifts.map(([name]) => name)
const families = styles.map(([name]) => name)
function controls() {
  $('#select').innerHTML = filters(
    filter,
    `<select aria-label="按喜爱礼物" data-by="gift">${options(favourites, '喜爱礼物', filter.gift)}</select>
    <select aria-label="按支援类型" data-by="style">${options(families, '支援类型', filter.style)}</select>
    <button class="fBtn fSmall" data-f="reset">${icon('reset', 16)} 重置</button>`,
  )
  $('#select input').placeholder = '姓名、装备、故事或支援'
}
function matches(p) {
  const m = memories[p.id]
  if (filter.gift && favourites[m.likes] !== filter.gift) return false
  if (filter.style && families[m.style] !== filter.style) return false
  const term = filter.q?.trim()
  const inJournal =
    term &&
    [m.title, m.call, m.item, favourites[m.likes], families[m.style], moveText(p.id)].some((value) =>
      value.includes(term),
    )
  return matchesPerson(p, inJournal ? { ...filter, q: '' } : filter)
}
// The index contains the title and ways to meet the passenger. Leave the
// actual choices, letters and outcomes for the player to discover on board.
function journal(id) {
  const m = memories[id]
  const [family] = styles[m.style]
  return `<div class="fSpec crewEntry">
   <b>${icon('gift', 17)} ${favourites[m.likes]}<small>最爱 · 好感 +8</small></b>
   <span>《${m.title}》 · ${m.item}</span>
   <b>${icon('star', 17)} ${m.call}<small>${family}</small></b>
   <span>${moveText(id)}</span>
  </div>`
}
function render() {
  visible = passengers.filter(matches)
  $('#total').textContent = visible.length + ' 位'
  $('#pages').innerHTML =
    lines
      .map((l, i) => {
        const list = visible.filter((p) => p.line === l)
        return list.length
          ? `<section><h2><i>${idLabel(i)}</i>${l}<span></span><small>${list.length} 位</small></h2><div class="fGrid">${list.map((p) => tile(p)).join('')}</div></section>`
          : ''
      })
      .join('') ||
    '<p class="fNothing">没找到符合条件的乘客。<button data-f="reset" class="fBtn">显示全部</button></p>'
}
function inspect(id) {
  viewer.exit()
  selected = id
  sheet.innerHTML = `<div class="fDialogTop"><strong>乘务档案</strong><button class="fBtn fModel" data-f="model">手办展台</button>${shortButton('close', 'close', '关闭')}</div>${profile(passengers[id])}
 <div class="fActions">${shortButton('prev', 'back', '上一位')}
 <button class="fBtn fGold" data-f="export">${icon('exportFile', 18)} 保存立绘</button>${shortButton('next', 'arrow', '下一位')}</div>`
  sheet.querySelector('.fQuote').insertAdjacentHTML('afterend', journal(id))
  enlarge(sheet, sheet.open && sheet.classList.contains('fExpanded'))
  if (!sheet.open) sheet.showModal()
}
function cycle(direction) {
  const id = stepPerson(selected, visible, direction)
  if (viewer.active()) {
    selected = id
    viewer.show(passengers[id])
  } else inspect(id)
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-f]')
  if (!button) return
  const { f, id } = button.dataset
  if (f === 'model') return viewer.show(passengers[selected])
  if (f === 'albumBack') return inspect(selected)
  if (f === 'cmStep') return cycle(+id)
  if (f.startsWith('cm')) return viewer.interact(f, id)
  if (f === 'person') inspect(+id)
  if (f === 'zoom') enlarge(sheet, !sheet.classList.contains('fExpanded'))
  if (f === 'prev' || f === 'next') cycle(f === 'prev' ? -1 : 1)
  if (f === 'close') sheet.close()
  if (f === 'export') exportPrint(selected, sheet)
  if (f === 'reset') {
    filter = {}
    controls()
    render()
    scrollTo(0, 0)
  }
  if (f === 'up')
    scrollTo({
      top: 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
})
$('#select').addEventListener('input', (e) => {
  if (e.target.matches('input,select')) {
    filter[e.target.dataset.by || 'q'] = e.target.value
    render()
  }
})
document.addEventListener('keydown', (e) => {
  if (sheet.open && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
    e.preventDefault()
    cycle(e.code === 'ArrowLeft' ? -1 : 1)
  } else if (viewer.active() && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const controls = {
      KeyC: 'compare',
      KeyA: 'left',
      KeyD: 'right',
      KeyR: 'reset',
      Equal: 'in',
      Minus: 'out',
      NumpadAdd: 'in',
      NumpadSubtract: 'out',
    }
    if (Object.hasOwn(controls, e.code)) {
      e.preventDefault()
      viewer.interact('cmTurn', controls[e.code])
    }
  }
})
controls()
render()

// Public links follow the numbers printed in the album (01–80). A shared
// comparison opens the same offline viewer and never reads a campaign.
function sharedFigure() {
  const match = /^#(figure|compare)-(\d{1,2})$/.exec(location.hash)
  if (!match) return
  const person = passengers[Number(match[2]) - 1]
  if (!person) return
  if (!visible.includes(person)) {
    filter = {}
    controls()
    render()
  }
  inspect(person.id)
  viewer.show(person)
  if (match[1] === 'compare') viewer.interact('cmTurn', 'compare')
}
window.addEventListener('hashchange', sharedFigure)
sharedFigure()
