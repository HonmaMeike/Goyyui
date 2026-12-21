import { passengers } from './fleetCast.js'
import { lines, idLabel } from './fleetCatalog.js'
import { icon } from './icons.js'
import {
  tile,
  profile,
  portrait,
  filters,
  matchesPerson,
  shortButton,
  stepPerson,
  exportPrint,
  enlarge,
} from './fleetCards.js'
const $ = (q) => document.querySelector(q),
  sheet = $('dialog')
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
function controls() {
  $('#select').innerHTML = filters(
    filter,
    '<button class="fBtn fSmall" data-f="reset">' + icon('reset', 16) + ' 重置</button>',
  )
}
function render() {
  visible = passengers.filter((p) => matchesPerson(p, filter))
  $('#total').textContent = visible.length + ' 位'
  $('#pages').innerHTML =
    lines
      .map((l, i) => {
        const list = visible.filter((p) => p.line === l)
        return list.length
          ? `<section><h2><i>${idLabel(i)}</i>${l}<span></span></h2><div class="fGrid">${list.map((p) => tile(p)).join('')}</div></section>`
          : ''
      })
      .join('') ||
    '<p class="fNothing">没找到符合条件的乘客。<button data-f="reset" class="fBtn">显示全部</button></p>'
}
function inspect(id) {
  selected = id
  sheet.innerHTML = `<div class="fDialogTop"><strong>乘务档案</strong>${shortButton('close', 'close', '关闭')}</div>${profile(passengers[id])}
 <div class="fActions">${shortButton('prev', 'back', '上一位')}
 <button class="fBtn fGold" data-f="export">${icon('exportFile', 18)} 保存立绘</button>${shortButton('next', 'arrow', '下一位')}</div>`
  enlarge(sheet, sheet.open && sheet.classList.contains('fExpanded'))
  if (!sheet.open) sheet.showModal()
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-f]')
  if (!button) return
  const { f, id } = button.dataset
  if (f === 'person') inspect(+id)
  if (f === 'zoom') enlarge(sheet, !sheet.classList.contains('fExpanded'))
  if (f === 'prev' || f === 'next') inspect(stepPerson(selected, visible, f === 'prev' ? -1 : 1))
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
    inspect(stepPerson(selected, visible, e.code === 'ArrowLeft' ? -1 : 1))
  }
})
controls()
render()
