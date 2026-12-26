import { fireLine } from './cataclysm/catalog.js'
import { audio } from './audio.js'
import { vec } from './scene.js'
import { portrait } from './fleetCards.js'
import { memories } from './personalLines.js'
import { readyLead, styles } from './crewSupport.js'

export const supportButton = (story = false) =>
  `<button type="button" class="cmAssist" ${story ? 'data-act' : 'data-f'}="callCrew" hidden></button>`

export function updateSupport(b, disabled = false) {
  const button = document.querySelector('#hud .cmAssist')
  if (!button) return
  const lead = readyLead(b)
  button.hidden = !lead
  if (!lead) return
  const { id, style, ready } = lead
  const m = memories[id]
  if (button.dataset.who !== String(id)) {
    button.dataset.who = id
    button.style.setProperty('--beam', styles[style][2])
    button.innerHTML = portrait(id) + '<strong></strong><kbd>G</kbd>'
  }
  const time = Math.ceil(ready - b.time)
  const status = b.usedSupport
    ? '已援'
    : time > 0
      ? time + 's'
      : style === 2 && (b.hull ? !b.hull.some((c) => c.hp && (c.hp < c.max || c.freeze)) : b.hp >= b.kit.hp)
        ? '待修'
        : style === 1 && b.shield >= b.kit.hp * 0.12
          ? '满盾'
          : style !== 2 && !fireLine(b).some((e) => e.hp > 0 && e.section !== 'cargo')
            ? '待敌'
            : '支援'
  const label = m.name + ' · ' + m.call + ' · ' + (b.s.home.auto ? '自动' : '手动') + ' · ' + status + ' (G)'
  if (button.title !== label) {
    button.title = label
    button.setAttribute('aria-label', label)
    button.querySelector('strong').textContent = status
    button.classList.toggle('used', !!b.usedSupport)
  }
  button.disabled = !!(disabled || status !== '支援' || b.waiting || b.result)
}
// A brief cast strip is mounted inside this fight's HUD, never over menus.
// Animation and particle settings affect presentation only.
export function castFlash(v, { id, style, targets, heal, shield }, quiet = false, cars = null, roster = []) {
  const root = document.querySelector('#hud .cmAssist')?.parentElement?.parentElement
  if (!root) return
  const reduced =
    quiet || v.eco || v.ordnance.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches
  const m = memories[id],
    [action, , color] = styles[style]
  const chip = document.createElement('div')
  chip.className = 'cmCut' + (reduced ? ' simple' : '')
  chip.setAttribute('role', 'status')
  chip.style.setProperty('--beam', color)
  chip.innerHTML = `${reduced ? '' : portrait(id)}<div><small>${m.name} ✦ ${action}</small><b>${m.call}</b></div>`
  const stage = document.querySelector('#hud')
  stage.querySelector('.cmCut')?.remove()
  stage.appendChild(chip)
  const done = () => chip.remove()
  chip.addEventListener('animationend', (e) => {
    if (e.target === chip && e.animationName === 'cm-arrive') done()
  })
  setTimeout(done, 2100)
  audio.fx(heal || shield ? 'ding' : 'pulse')
  if (reduced) return
  const ink = parseInt(color.slice(1), 16)
  const centers =
    cars?.map((c) => c.root.localToWorld(vec(0, 1.82, 0))) ?? [-4.4, 0, 4.4].map((x) => vec(x, 1.82, 0))
  const origin = Math.max(
    0,
    roster.findIndex((c) => c.work === id || c.mounts.some((m) => m.op === id)),
  )
  v.ordnance.field?.cast(style, id, ink, targets, centers, origin)
  const point = centers[origin] || vec(0, 2, 0)
  if (heal || shield)
    v.number(point.x, point.y + 2.2, point.z, heal ? '维修 +' + heal : '护盾 +' + shield, color, true)
}
