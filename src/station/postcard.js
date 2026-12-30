import { changeDetail, deviceDetail, pictureOptions } from '../graphics.js'
import { passengers } from '../fleetCast.js'
import { icon } from '../icons.js'
import { saveImage } from '../device.js'

const shots = ['全景', '车头', '主炮', '乘务', '车厢', '人像']
export function photoBar() {
  return `<div class="st-guest" role="group" aria-label="人像预览" hidden>
    <button data-ui="st-previous" aria-label="上一位乘客">${icon('back', 18)}</button>
    <label><select aria-label="选择拍照乘客">${passengers.map(({ name }, i) => `<option value="${i}">${String(i + 1).padStart(2, '0')} · ${name}</option>`).join('')}</select>${icon('arrow', 13)}</label>
    <button data-ui="st-next" aria-label="下一位乘客">${icon('arrow', 18)}</button>
  </div><div class="st-minimal" hidden>
    <section class="st-optics" id="st-optics" hidden>
      <div role="group" aria-label="观景机位">${shots.map((label, i) => `<button data-ui="st-shot${i}">${label}</button>`).join('')}</div>
      <div role="group" aria-label="游戏画质">${pictureOptions.map(([id, label]) => `<button data-ui="st-light${id}">${label}</button>`).join('')}</div>
      <small>左右拖动旋转 · 双指或滚轮缩放</small>
    </section>
    <button class="st-switch" data-ui="st-optics" aria-controls="st-optics" aria-expanded="false"><span></span>${icon('arrow', 14)}</button>
    <button data-ui="st-reset" aria-label="回正镜头" title="回正 · Z">${icon('reset', 19)}</button>
    <button data-ui="st-expose" aria-label="保存无界面照片" title="保存无界面照片">${icon('photo', 23)}拍照</button>
    <button data-ui="st-camera" aria-label="返回车站" title="返回 · X">返回</button>
  </div>`
}

function refresh(d) {
  const guest = d.el.querySelector('.st-guest')
  guest.hidden = !d.photo || d.shot !== 5
  if (!guest.hidden) guest.querySelector('select').value = String(d.world?.snapshot().subject ?? 0)
  const quality = deviceDetail()
  const label = pictureOptions.find(([k]) => k === quality)[1]
  const row = d.el.querySelector('.st-minimal')
  row.querySelector('.st-switch span').textContent = shots[d.shot] + ' · ' + label
  for (const option of row.querySelectorAll('.st-optics button')) {
    option.setAttribute(
      'aria-pressed',
      String(['st-shot' + d.shot, 'st-light' + quality].includes(option.dataset.ui)),
    )
  }
}

export function toggleTools(d, open) {
  const tools = d.el.querySelector('.st-optics')
  const control = d.el.querySelector('.st-switch')
  open = open ?? tools.hidden
  tools.hidden = !open
  control.setAttribute('aria-expanded', String(open))
  if (open) {
    const view = d.world?.snapshot()
    tools.querySelector('small').textContent =
      view && !view.hdr && ['ultra', 'cinema'].includes(view.finish)
        ? '设备不支持 HDR，已保留车身材质'
        : d.shot === 5
          ? '拖动旋转角色 · 双指或滚轮看细节'
          : '左右拖动旋转 · 双指或滚轮缩放'
  }
  if (!open && tools.contains(document.activeElement)) control.focus({ preventScroll: true })
}

export function viewfinder(d) {
  d.shot = 0
  d.world?.preset(0)
  toggleTools(d, false)
  if (d.photo) {
    refresh(d)
    d.el.querySelector('.st-switch').focus({ preventScroll: true })
  } else d.el.querySelector('.st-tools [data-ui="st-camera"]').focus({ preventScroll: true })
}

export function photoAction(d, id) {
  if (id === 'optics') return toggleTools(d)
  if (d.shot === 5 && ['previous', 'next', 'guest'].includes(id)) {
    const select = d.el.querySelector('.st-guest select')
    const n = passengers.length
    const next = (Number(select.value) + n + (id === 'guest' ? 0 : id === 'previous' ? -1 : 1)) % n
    toggleTools(d, false)
    d.world?.guest(next)
    refresh(d)
    d.invalidate()
    return
  }
  if (id === 'expose') {
    toggleTools(d, false)
    try {
      // Capture synchronously, while the default framebuffer is alive.
      // No preserveDrawingBuffer cost, HUD, account data or progress data.
      if (!d.world) throw Error()
      d.world.draw(0)
      const file = d.canvas.toDataURL('image/webp', 0.97)
      const type = file.match(/^data:image\/(webp|png);base64,/)
      if (!type || file.length > 8 * 1024 * 1024 || file === 'data:,') throw Error()
      const stamp = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')
      const subject = d.shot === 5 ? passengers[d.world.snapshot().subject].name + '-' : ''
      saveImage(`末日列车-${shots[d.shot]}-${subject}${stamp}.${type[1]}`, file)
    } catch {
      d.notify('照片未生成，请稍后重试')
    }
    return
  }
  if (/^shot[0-5]$/.test(id)) {
    d.shot = Number(id.slice(-1))
    d.world?.preset(d.shot)
  } else if (pictureOptions.some(([key]) => id === 'light' + key)) {
    if (!changeDetail(d.world, id.slice(5))) d.notify('画质仅本次生效')
  } else return
  refresh(d)
  toggleTools(d, false)
  d.invalidate()
}
