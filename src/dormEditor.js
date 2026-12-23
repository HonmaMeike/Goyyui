import { icon } from './icons.js'
import { audio } from './audio.js'
import { lootIcon } from './companionUI.js'
import { DormPlan, berths, finishedNotes, finishes, furnishings, openItem } from './dormPlan.js'

const toolIcon = (id) => (id === 0 ? icon('minus', 17) : id < 0 ? icon('switch', 17) : lootIcon(5 + id))
const location = (i) => (i < 9 ? '窗台' : '地毯') + ' ' + ((i % 9) + 1)
const ctl = (action, body, id = '', attr = '') =>
  `<button data-f="dm${action}" data-id="${id}" ${attr}>${body}</button>`
const state = (bool) => `aria-pressed="${!!bool}"`
function cell(p, index, isModel) {
  const item = p.room.slots[index],
    label = location(index) + ' · ' + (item ? furnishings[item][0] : '空位')
  return ctl(
    isModel ? 'Spot' : 'Cell',
    isModel ? '' : item ? toolIcon(item) : icon('plus', 14),
    index,
    `aria-label="${label}" title="${label}" ${state(p.origin === index)} ${isModel ? 'tabindex="-1" aria-hidden="true"' : ''} data-full="${!!item}"`,
  )
}
export function dormDialog(s, p) {
  const name = p.tool < 0 ? '搬动' : furnishings[p.tool][0]
  const guide =
    p.origin != null
      ? location(p.origin) + ' → 点另一格交换'
      : p.tool < 0
        ? '依次点两个位置交换，或直接拖动'
        : p.tool === 0
          ? '点已摆放的家具收起'
          : '已选 ' + name + ' · 点空位摆放，点已有家具替换'
  const count = finishedNotes(s)
  return `<div class="dmTop">
   <strong id="fTitle">${icon('moon', 20)}宿舍布置</strong>
   <div>${ctl('Undo', icon('back', 17) + '<span>撤销</span>', '', 'aria-label="撤销" ' + (p.past.length ? '' : 'disabled'))}
   ${ctl('Redo', icon('arrow', 17) + '<span>重做</span>', '', 'aria-label="重做" ' + (p.future.length ? '' : 'disabled'))}</div>
   ${ctl('Cancel', '取消')}${ctl('Save', icon('check', 17) + '保存')}
  </div>
  <div class="dmWorkspace">
  <div class="dmStudio">
   <div class="dmActions">${ctl('People', icon('people', 16) + (p.people ? '隐藏乘客' : '显示乘客'), '', state(p.people))}
    ${ctl('Reset', icon('reset', 16) + '恢复默认')}</div>
   <div class="dmStage">${p.room.slots.map((_, i) => cell(p, i, true)).join('')}</div>
   <div class="dmBase">
    <strong role="status">${guide}</strong>
    ${[0, 1].map((row) => `<div><span>${row ? '地毯' : '窗台'}</span>${Array.from({ length: 9 }, (_, i) => cell(p, row * 9 + i, false)).join('')}</div>`).join('')}
   </div>
  </div>
  <div class="dmShop fScroll">
    <div class="dmLine"><b>车厢配色</b><span>${finishes[p.room.finish][0]}</span></div>
    <div class="dmTints">${finishes.map(([name, color], i) => ctl('Tint', `<i style="background:${color}">${p.room.finish === i ? icon('check', 16) : ''}</i><span>${name}</span>`, i, state(p.room.finish === i))).join('')}</div>
    <div class="dmLine">
     <b>家具 <small>${furnishings.filter((_, i) => i && openItem(s, i)).length} / 12</small></b>
     ${ctl('Tool', toolIcon(-1) + '搬动', -1, state(p.tool === -1))}
     ${ctl('Tool', toolIcon(0) + '收起', 0, state(p.tool === 0))}
    </div>
    <div class="dmTray">${furnishings
      .map(([label, , tone, need], id) => {
        if (!id) return ''
        const locked = !openItem(s, id)
        return ctl(
          'Tool',
          `${toolIcon(id)}<span>${label}</span>${locked ? `<small>${icon('lock', 13)} 珍藏 ${need} 篇</small>` : ''}`,
          id,
          `style="--tone:${tone}" ${state(p.tool === id)} ${locked ? 'disabled' : ''}`,
        )
      })
      .join('')}</div>
    <small>家具可重复使用，拖到车里或下方格子都能摆放。读完个人故事后续解锁更多家具。已珍藏 ${count} 篇。</small>
  </div></div>
  <div class="fToast" role="status" hidden></div>`
}
export function showDesign(f, plan) {
  if (!plan && !f.world.dorm) return
  f.world.dorm = plan
  f.hud.classList.toggle('dmEdit', !!plan)
  f.world.display(f.page, null, false, f.room)
}
function change(f, work) {
  if (work) audio.fx('cog')
  f.drawModal(true)
}
export function dormCommand(f, cmd, value) {
  if (cmd === 'dmOpen') {
    if (f.room !== 1 || f.page !== 'cabin') {
      f.room = 1
      f.guest = null
      f.go('cabin')
    }
    return f.open('dmEdit', { plan: new DormPlan(f.s) })
  }
  const p = f.modal?.plan,
    n = Number(value)
  if (!p || f.modal.kind !== 'dmEdit') return
  switch (cmd) {
    case 'dmSave':
      if (!p.commit(f.s)) return f.toast('布置无效，未保存')
      f.close()
      f.savePoint()
      audio.fx('ding')
      return f.toast('宿舍布置已保存')
    case 'dmCancel':
      return f.close()
    case 'dmTool':
      if (n !== -1 && !openItem(f.s, n)) return
      p.tool = n
      p.origin = null
      return change(f, false)
    case 'dmCell':
    case 'dmSpot':
      if (p.tool === -1 && p.origin === null) {
        if (!p.room.slots[n]) return f.toast('先选一件已经摆好的家具')
        p.origin = n
        return change(f, false)
      }
      return change(f, p.arrange(f.s, n))
    case 'dmTint':
      return change(f, p.tint(n))
    case 'dmReset':
      p.origin = null
      return change(f, p.change(berths()))
    case 'dmUndo':
    case 'dmRedo':
      return change(f, p.step(cmd === 'dmRedo'))
    case 'dmPeople':
      p.people = !p.people
      return change(f, false)
  }
}
function targetAt(e) {
  const under = document.elementFromPoint(e.clientX, e.clientY)
  return under?.closest('[data-f="dmCell"],[data-f="dmSpot"],[data-f="dmTool"][data-id="0"]')
}
export class DecorDrag {
  constructor(f) {
    this.f = f
    // Claim only drags initiated on an item handle. Otherwise a final native
    // fling in Android WebView can swallow the next save or colour tap.
    f.box.addEventListener(
      'touchmove',
      (e) => {
        const d = this.drag
        if (!d || !e.cancelable || e.touches.length !== 1 || !d.el.contains(e.target)) return
        if (d.from === null && !e.target.closest('.cmLoot')) return
        const t = e.touches[0]
        if (Math.hypot(t.clientX - d.x, t.clientY - d.y) >= 7) e.preventDefault()
      },
      { passive: false, signal: f.events.signal },
    )
  }
  start(e) {
    if (!e.isPrimary || e.button !== 0 || this.f.modal?.kind !== 'dmEdit') return
    const el = e.target.closest('[data-f="dmCell"],[data-f="dmSpot"],[data-f="dmTool"]')
    if (!el || el.disabled) return
    const { plan } = this.f.modal,
      from = el.dataset.f === 'dmTool' ? null : Number(el.dataset.id),
      id = from === null ? Number(el.dataset.id) : plan.room.slots[from]
    if (!(id > 0) || !openItem(this.f.s, id)) return
    this.cancel()
    this.drag = { el, plan, id, from, pointer: e.pointerId, x: e.clientX, y: e.clientY }
    el.setPointerCapture(e.pointerId)
  }
  move(e) {
    const d = this.drag
    if (!d || e.pointerId !== d.pointer) return
    if (!d.ghost) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return
      this.f.pressed = null
      const ghost = document.createElement('span')
      ghost.className = 'dmCarry'
      ghost.innerHTML = toolIcon(d.id)
      this.f.box.appendChild(ghost)
      d.ghost = ghost
      this.f.box.classList.add('carrying')
    }
    d.ghost.style.left = e.clientX + 'px'
    d.ghost.style.top = e.clientY + 'px'
    const next = targetAt(e)
    if (next !== d.last) {
      d.last?.classList.remove('dmHover')
      d.last = next
      next?.classList.add('dmHover')
    }
  }
  end(e) {
    const d = this.drag
    if (!d || e.pointerId !== d.pointer) return
    const dest = targetAt(e)
    this.cancel()
    if (!d.ghost || !dest || d.plan !== this.f.modal?.plan) return
    if (dest.dataset.f === 'dmTool') {
      if (d.from !== null) change(this.f, d.plan.arrange(this.f.s, d.from, 0, null))
      return
    }
    change(this.f, d.plan.arrange(this.f.s, Number(dest.dataset.id), d.id, d.from))
  }
  cancel() {
    const d = this.drag
    if (!d) return
    this.drag = null
    d.ghost?.remove()
    d.last?.classList.remove('dmHover')
    this.f.box.classList.remove('carrying')
    if (d.el.hasPointerCapture(d.pointer)) d.el.releasePointerCapture(d.pointer)
  }
}
