import { audio } from './audio.js'
import { tracks } from './soundtrack.js'
import { icon } from './icons.js'

function slider(group, label) {
  const v = audio.mix[group]
  return `<label>${icon(group === 'music' ? 'note' : 'sound', 19)}${label}<input type="range" min="0" max="100" step="1" data-mix="${group}" value="${v}" style="--level:${v}%" aria-label="${label}音量"><output>${v}%</output></label>`
}
export function musicDesk() {
  return `<div class="mixDesk">
 <section class="mixControls">
 <header class="cxHero"><small>${icon('note', 18)} 列车电台</small><strong></strong><span></span></header>
 <div class="mixLevels">${slider('music', '音乐')}${slider('effects', '音效')}</div>
 <div class="mixNow"><span role="status"></span><button data-ui="sound" aria-label="切换全部声音"></button></div></section>
 <div class="mixList">${tracks
   .map(
     ([id, title, scene, sym], i) => `<button data-ui="track-${id}" aria-pressed="false">
 <em>${String(i + 1).padStart(2, '0')}</em>${icon(sym, 20)}<strong>${title}</strong><small>${scene}</small><i>${icon('play', 15)}</i></button>`,
   )
   .join('')}</div>
 </div>`
}
export function reflectMusic() {
  const root = document.querySelector('.mixDesk')
  if (!root) return
  const selected = tracks.find((t) => t[0] === audio.preview)
  root.querySelector('.cxHero strong').textContent = selected?.[1] || '随车收听'
  root.querySelector('.cxHero span').textContent = selected?.[2] || '自动切换场景音乐'
  const quiet = !audio.on || audio.mix.music === 0
  root.querySelector('.mixNow span').textContent = !audio.on
    ? '已静音'
    : !audio.mix.music
      ? '音乐音量为零'
      : audio.preview
        ? '正在试听 · ' + tracks.length + ' 首曲目'
        : '选择一首曲目试听'
  const mute = root.querySelector('[data-ui="sound"]')
  mute.setAttribute('aria-pressed', String(!audio.on))
  mute.innerHTML = icon(audio.on ? 'sound' : 'mute', 18) + (audio.on ? '静音' : '打开声音')
  for (const b of root.querySelectorAll('.mixList button')) {
    const playing = !quiet && b.dataset.ui === 'track-' + audio.preview
    b.setAttribute('aria-pressed', playing)
    b.querySelector('i').innerHTML = playing ? '<i class="mixEqualizer"></i>' : icon('play', 15)
  }
}
export function playTrack(id) {
  if (!tracks.some((t) => t[0] === id)) return
  audio.preview = id
  reflectMusic()
}
export function wireMixer(sheet) {
  sheet.addEventListener('input', (e) => {
    const k = e.target.dataset.mix
    if (!k) return
    audio.unlock()
    const level = e.target.valueAsNumber
    audio.setLevel(k, level)
    e.target.style.setProperty('--level', level + '%')
    e.target.nextElementSibling.textContent = level + '%'
    reflectMusic()
  })
  sheet.addEventListener('change', (e) => {
    if (e.target.dataset.mix === 'effects') audio.fx('ding')
  })
}
