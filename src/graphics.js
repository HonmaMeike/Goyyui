// Graphics belongs to the device, never to an imported campaign.
const key = 'goyyui.rail.graphics'
const modes = { auto: '自动', sharp: '高清', lite: '流畅' }
export function deviceDetail() {
  try {
    const detail = localStorage.getItem(key)
    if (Object.hasOwn(modes, detail)) return detail
  } catch {
    /* Storage may be disabled in an offline file viewer. */
  }
  return 'auto'
}
export function changeDetail(view, detail) {
  if (!Object.hasOwn(modes, detail)) return false
  view?.setDetail(detail)
  try {
    localStorage.setItem(key, detail)
    return true
  } catch {
    return false
  }
}
export function pictureSettings(view) {
  const help = view.powerSave
    ? '值守省电优先，巡航及追猎限制为 30 帧'
    : {
        auto: '按设备帧率动态降低分辨率',
        sharp: '提高分辨率上限，保留弹道与粒子',
        lite: '降低分辨率，关闭阴影并减少粒子',
      }[view.detail]
  return `<section class="rigGraphics" role="group" aria-label="画质">
  <span>画质</span>${Object.entries(modes)
    .map(
      ([v, label]) =>
        `<button class="fBtn fSmall" data-f="picture" data-id="${v}" aria-pressed="${view.detail === v}">${label}</button>`,
    )
    .join('')}
  <small>${help}</small></section>`
}
