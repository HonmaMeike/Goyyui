import { audio } from './audio.js'
import { tracks } from './soundtrack.js'
import { icon } from './icons.js'

function slider(group, label) {
  const v = audio.mix[group]
  return `<label>${label}<input type="range" min="0" max="100" step="1" data-mix="${group}" value="${v}" aria-label="${label}音量"><output>${v}%</output></label>`
}
export function musicDesk() {
  return `<div class="mixDesk">
 <div class="mixLevels">${slider('music', '音乐')}${slider('effects', '音效')}</div>
 <div class="mixList">${tracks
   .map(
     ([id, title, scene, sym]) => `<button data-ui="track-${id}" aria-pressed="false">
 ${icon(sym, 20)}<strong>${title}</strong><small>${scene}</small><i>${icon('play', 15)}</i></button>`,
   )
   .join('')}</div>
 <div class="mixNow"><span role="status"></span><button data-ui="sound" aria-label="切换全部声音"></button></div>
 </div>`
}
export function reflectMusic() {
  const root = document.querySelector('.mixDesk')
  if (!root) return
  const quiet = !audio.on || audio.mix.music === 0
  root.querySelector('.mixNow span').textContent = !audio.on
    ? '已静音'
    : !audio.mix.music
      ? '音乐音量为零'
      : audio.preview
        ? '正在试听　' + tracks.find((t) => t[0] === audio.preview)[1]
        : '选择一首曲目试听'
  const mute = root.querySelector('[data-ui="sound"]')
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
    e.target.nextElementSibling.textContent = level + '%'
    reflectMusic()
  })
  sheet.addEventListener('change', (e) => {
    if (e.target.dataset.mix === 'effects') audio.fx('ding')
  })
}
