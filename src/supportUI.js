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
          : style !== 2 && !b.enemies.some((e) => e.hp > 0 && e.section !== 'cargo')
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
export function castFlash(v, { id, style, targets, heal, shield }, quiet = false) {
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
  const center = vec(0, 3, 0)
  v.wave(0, 0.35, 0, ink, style === 7 ? 16 : 6, 0.72, 0.07)
  if (heal || shield) v.number(0, 4, 0.2, heal ? '维修 +' + heal : '护盾 +' + shield, color, true)
  if ([1, 2, 5].includes(style)) {
    for (let i = -1; i <= 1; i++) {
      const x = i * 4.4
      if (style === 5) {
        for (const z of [-1, 1]) v.streak(vec(x - 2, 2, z), vec(x + 2, 2.4, z), ink, 0.11, 0.44)
      } else if (style === 1) {
        for (let a = 0; a < 8; a++) {
          const t = (a * Math.PI) / 4,
            u = ((a + 1) * Math.PI) / 4
          v.streak(
            vec(x + Math.sin(t) * 2, 2 + Math.cos(t) * 2, 1.2),
            vec(x + Math.sin(u) * 2, 2 + Math.cos(u) * 2, 1.2),
            ink,
            0.09,
            0.63,
          )
        }
      } else {
        for (let k = 0; k < 8; k++)
          v.particle(x + Math.sin(k), 1, Math.cos(k), 0, 3 + k * 0.25, 0, ink, 0.2, 0.9)
        v.wave(x, 1, 0, ink, 3, 0.6)
      }
    }
  }
  let source = center
  for (const [j, e] of targets.slice(0, 10).entries()) {
    const p = vec(e.x, e.y, e.z)
    if (style === 0) {
      const offset = vec((j - 1) * 3, 6, 0.1)
      v.streak(center, offset, ink, 0.09, 0.3)
      v.streak(offset, p, ink, 0.15, 0.46)
    }
    if (style === 3) {
      for (const d of [-1, 0, 1]) v.streak(p, vec(e.x + d, e.y + 2.6 - Math.abs(d), e.z + d), ink, 0.22, 0.52)
    }
    if (style === 4) {
      const mid = source.clone().lerp(p, 0.48)
      mid.y += 1.3
      v.streak(source, mid, ink, 0.15, 0.48)
      v.streak(mid, p, 0xfaf5ff, 0.09, 0.51)
      source = p
    }
    if (style === 6) {
      v.streak(p, vec(e.x, e.y + 20, e.z), ink, 0.41, 0.42)
      v.wave(e.x, e.y, e.z, ink, 2.5, 0.51)
    }
    if (style === 7) v.wave(e.x, e.y, e.z, ink, 3, 0.48)
    v.burst(e.x, e.y, e.z, ink, 10)
  }
}
