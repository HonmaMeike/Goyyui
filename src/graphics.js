import { gradeFor } from './optics/grades.js'

// Graphics belongs to the device, never to an imported campaign.
const key = 'goyyui.rail.graphics'
const modes = {
  lite: {
    label: '流畅',
    help: '减少阴影和粒子，优先保持流畅',
    path: 'M4 8h9a3 3 0 1 0-3-3M2 12h17a2 2 0 1 0-2-2M5 16h8a3 3 0 1 1-3 3',
  },
  sharp: {
    label: '高清',
    help: '细化车身材质，自动调节分辨率',
    path: 'M3 4h18v16H3zM3 17l6-7 5 6 3-3 4 5M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  },
  ultra: {
    label: '极致',
    help: '增强光照与辉光，突出明暗层次',
    path: 'M10 4Q11 12 18 13Q11 14 10 22Q9 14 2 13Q9 12 10 4ZM18 2v7M14.5 5.5h7',
  },
  cinema: {
    label: '电影',
    help: '精细阴影、光束与车站倒影',
    path: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4M7 12h10',
  },
}
// Keep a failed write for the lifetime of this page, including scene changes.
export const pictureOptions = Object.entries(modes).map(([key, item]) => [key, item.label])
let temporary

export function deviceDetail() {
  if (temporary) return temporary
  let saved
  try {
    saved = localStorage.getItem(key)
  } catch {
    // Offline file viewers can deny even read access.
  }
  return gradeFor(saved).id
}

export function changeDetail(view, detail) {
  if (detail !== 'auto' && !Object.hasOwn(modes, detail)) return false
  detail = gradeFor(detail).id
  view?.setDetail(detail)
  try {
    localStorage.setItem(key, detail)
    temporary = undefined
    return true
  } catch {
    temporary = detail
    return false
  }
}

const description = (detail) => (temporary ? '仅本次生效 · ' : '') + modes[detail].help

export function pictureSettings(view, arena = false) {
  const detail = gradeFor(view.detail).id
  return `<section class="rigGraphics" role="group" aria-label="画质">
  <div>画质<small role="status">${description(detail)}</small></div>
  ${Object.entries(modes)
    .map(
      ([id, { label, path, help }]) =>
        `<button type="button" ${arena ? `data-ar="quality:${id}"` : 'data-f="picture"'} data-id="${id}" aria-pressed="${detail === id}" title="${help}">
        <svg width="21" height="21" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="${path}"/></svg>${label}</button>`,
    )
    .join('')}
  ${view.powerSave ? '<small>省电优先，巡航与追猎最高 30 帧</small>' : ''}</section>`
}

// Keep keyboard focus, expanded battle reports and the current scroll position.
export function selectPicture(root, view, id) {
  if (!Object.hasOwn(modes, id)) return
  changeDetail(view, id)
  const row = root.querySelector('.rigGraphics')
  if (!row) return
  for (const b of row.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === id))
  row.querySelector('[role="status"]').textContent = description(id)
}
