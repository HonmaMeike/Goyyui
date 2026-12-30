import { LiveCompanion } from '../liveCompanion.js'
import { shortButton } from '../fleetCards.js'
import { exhibit, compareSwitch } from './exhibit.js'

// The standalone album has no campaign, game timer or entitlement checks.
// It shares the game's model, poses, camera controls and document exporter.
export function album(dialog, leave) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let viewer,
    current,
    animation = 0,
    last = 0,
    talk = 0
  const button = (act, html, id = '', klass = '', _disabled = false, extra = '') =>
    `<button type="button" class="cmBtn ${klass}" data-f="cm${act}" data-id="${id}" ${extra}>${html}</button>`
  const active = () => dialog.open && dialog.classList.contains('atlasDisplay')
  function play(time) {
    if (!active()) return
    if (last) viewer.draw(Math.min(0.1, (time - last) / 1000))
    last = time
    animation = requestAnimationFrame(play)
  }
  const exit = () => {
    cancelAnimationFrame(animation)
    animation = last = 0
    dialog.classList.remove('atlasDisplay')
    if (viewer) viewer.paired = false
    viewer?.clear()
  }
  dialog.addEventListener('close', () => {
    if (dialog.open) return
    exit()
    viewer?.destroy()
    viewer = null
  })
  dialog.addEventListener('cancel', (e) => {
    if (!active()) return
    e.preventDefault()
    leave()
  })
  window.addEventListener('resize', () => {
    if (active()) viewer?.resize()
  })
  function show(person) {
    current = person
    talk = 0
    dialog.classList.remove('fExpanded')
    dialog.classList.add('atlasDisplay')
    const [name, stage] = exhibit({}, person, button)
    dialog.innerHTML = `<div class="fDialogTop">${shortButton('albumBack', 'back', '返回档案')}<strong>${name}</strong>${compareSwitch()}${shortButton('close', 'close', '关闭')}</div>${stage}`
    try {
      viewer ??= new LiveCompanion(reduced)
      viewer.attach(dialog.querySelector('.cmActor'), person.id, false, true)
      dialog.querySelector('[data-f=albumBack]').focus({ preventScroll: true })
      if (!animation) animation = requestAnimationFrame(play)
    } catch {
      viewer?.destroy()
      viewer = null
      leave()
      dialog.querySelector('[data-f=model]').replaceWith('请使用支持 WebGL 2 的浏览器查看手办')
    }
  }
  function interact(f, value) {
    if (!active()) return
    const line = dialog.querySelector('.cmChat')
    if (f === 'cmTurn') viewer.adjust(value)
    if (f === 'cmGreet') {
      line.textContent = current.quote
      viewer.greet(['wave', 'joy', 'surprise'][talk++ % 3])
    }
    if (f === 'cmSnapshot') {
      try {
        if (viewer.photograph(current.name)) return
      } catch {}
      line.textContent = '图片未生成，请稍后重试'
    }
  }
  return { active, show, interact, exit }
}
