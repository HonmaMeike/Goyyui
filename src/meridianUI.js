import { icon } from './icons.js'
import { realms, epilogue } from './meridian.js'
import {
  stations,
  visited,
  explored,
  stampsFor,
  countBits,
  hasBit,
  completed,
  tracks,
  forecastLeg,
} from './railNetwork.js'
import { railDistance } from './voyage.js'

const current = (net, id) => stations[id ?? net.at].realm
const score = (net, i) => countBits(stampsFor(net.lines, i))
export function tripDistance(net, path) {
  return path.slice(1).reduce((n, to, i) => n + railDistance(forecastLeg(net, path[i], to, false, i)), 0)
}
// Engraved compass rose and cancellation mark stay crisp at phone sizes.
const compass = `<svg class="mdCompass" aria-hidden="true" viewBox="-40 -48 80 88">
 <circle r="31" fill="#442519" stroke="#f5be59" stroke-width="2"/>
 <circle r="27" fill="none" stroke="#ffe2a4" stroke-width="4" stroke-dasharray="1 3.24"/>
 <circle r="22" fill="#17625c" stroke="#fff1bd"/>
 ${[0, 90, 180, 270]
   .map(
     (a) => `<g transform="rotate(${a})">
 <path d="M0 0 L12 -19 L6 -5" fill="#e2ab5a" transform="rotate(12)"/>
 <path d="M-7 -7 0 -36 7 -7 0 0Z" fill="#fff3c5" stroke="#532816" stroke-width="1"/>
 <path d="M0 -35 6 -7 0 0" fill="${a ? '#d88f32' : '#e64230'}"/></g>`,
   )
   .join('')}
 <circle r="5" fill="#ffc443" stroke="#642819" stroke-width="2"/>
 <text y="-37" fill="#fff2cc" text-anchor="middle" font-size="13" font-weight="bold">N</text></svg>`

function postmark(no) {
  return `<svg aria-hidden="true" viewBox="0 0 112 68" class="mdPostmark" fill="none" stroke="currentColor" stroke-width="1.7">
 ${[23, 30, 37, 44].map((y) => `<path d="M2 ${y} q8 -5 16 0 t16 0 t16 0"/>`).join('')}
 <circle cx="77" cy="34" r="31"/><circle cx="77" cy="34" r="27.5" stroke-dasharray="1 2"/>
 <path d="M51 25 H103 M51 43 H103"/>
 <path d="M66 22 H88 L85 18 H80 V14 H75 V18 H71 V11 H66 V18 M70 13 H65 M62 20 H57 M64 16 H60 M74 22 V18" stroke-width="2.5"/>
 <path d="M72 50 H82 M74 54 H80" stroke-width="2"/>
 <text x="77" y="39" text-anchor="middle" fill="currentColor" stroke="none" letter-spacing="1" font-size="14" font-family="monospace" font-weight="900">Nº ${String(no).padStart(2, '0')}</text></svg>`
}
export function worldPanel(s, m) {
  const net = s.network,
    selected = m.realm ?? current(net),
    r = realms[selected],
    home = current(net)
  const here = net.at,
    seen = explored(net.lines)
  return `<section class="mdWorld" style="--tone:${r.color}">
 <div class="mdWorldMap mdImage">
 ${compass}
 <button class="rvWorld" data-f="rrOpen" data-id="${selected}" aria-label="铁道复兴 · ${r.name}">${icon('lamp', 18)} 铁道复兴</button>
 <button class="mdOpenAll" data-f="netAtlas">${icon('chart', 16)} 全线图</button>
 ${realms
   .map(
     (
       land,
       i,
     ) => `<button class="mdPin" style="left:${land.x}%;top:${land.y}%;--tone:${land.color}" data-f="netLand" data-id="${i}" aria-label="${land.name}，${score(net, i)} / 8 站${i === home ? '，列车所在地区' : ''}" aria-pressed="${selected === i}">
 <i>${icon(i === home ? 'train' : land.glyph, 23)}</i>
 <strong>${land.name}</strong><small>${i === home ? '所在 · ' : ''}${score(net, i)} / 8</small>
 </button>`,
   )
   .join('')}
 <div class="mdStatus">${icon('flag', 15)} ${visited(s)}/40 站 <span></span> ${icon('route', 16)} ${countBits(net.lines)}/${tracks.length} 线${net.bridges ? ' · 专线 ' + countBits(net.bridges) + '/5' : ''}</div></div>
 <aside class="mdWorldCopy"><div class="mdCopyScroll fScroll">
 <div class="postArt mdPortrait" data-land="${r.key}"><span>${r.faction} · ${r.host}</span>
 <h2>${r.name}</h2></div>
 <div class="mdBlurb">${postmark(selected + 1)}<small><b>${score(net, selected)} / 8 封来信</b></small>
 <h3>${r.title}</h3>
 <p>${r.intro}</p>
 <div class="mdBeads">${stations
   .slice(selected * 8, selected * 8 + 8)
   .map((a, i) => {
     const id = selected * 8 + i,
       known = hasBit(seen, id)
     return `<button data-f="netLocate" data-id="${id}" class="${known ? 'lit' : ''}" aria-label="在地图上查看${a.name}"><i>${icon(id === here ? 'train' : a.icon, 15)}</i>${a.short}</button>`
   })
   .join('')}</div>
 <div class="mdBenefit">${icon(completed(net.lines, selected) ? 'check' : 'gift', 16)} ${completed(net.lines, selected) ? '已启用' : '集齐 8 封'} · ${r.bonus}</div></div>
 </div>
 <button class="mdGold" data-f="netRealm" data-id="${selected}">查看路网 ${icon('arrow', 20)}</button>
 </aside>
 </section>`
}
export function journalHead(s, m) {
  const net = s.network,
    seen = explored(net.lines)
  const id = m.id ?? net.at,
    chapter = m.realm ?? current(net, id)
  const r = realms[chapter],
    a = stations[id],
    known = hasBit(seen, id)
  return `<div class="mdJournal" style="--tone:${r.color}"><div class="mdChapters">${realms.map((v, i) => `<button data-f="netChapter" data-id="${i}" aria-pressed="${chapter === i}">${v.name}<small>${score(net, i)}/8</small></button>`).join('')}</div>
 <header class="postArt mdPortrait" data-land="${r.key}"><span>${r.faction} · ${r.host}</span><h2>${r.chapter}</h2></header>
 <p class="mdPlot">${r.intro}</p>
 <nav aria-label="车站印记">${stations
   .slice(8 * chapter, 8 * chapter + 8)
   .map((v, i) => {
     const k = chapter * 8 + i,
       open = hasBit(seen, k)
     return `<button data-f="netPage" data-id="${k}" aria-pressed="${k === id}" class="${open ? 'lit' : 'sealed'}">${icon(open ? v.icon : 'flag', 16)}${v.short}</button>`
   })
   .join('')}</nav>
 <article class="nwLetter">${known ? postmark(id + 1) : ''}<small>${known ? '站台来信' : '尚未抵达'} · ${a.name}</small><p>${known ? a.letter : '沿线地标 · ' + a.landmark + '。首次到站后在此收信。'}</p></article>
 <button class="mdLocate" data-f="netLocate" data-id="${id}">${icon('chart', 17)} 在地图上查看 ${icon('arrow', 16)}</button>
 <section class="mdReply"><b>${icon(completed(net.lines, chapter) ? 'check' : 'journal', 16)} ${r.host}的回信 · ${r.bonus}</b><p>${completed(net.lines, chapter) ? r.reply : '再收集 ' + (8 - score(net, chapter)) + ' 封本境来信，收取回信与铁路增益。'}</p></section>
 ${visited(s) === stations.length ? `<section class="mdEnding"><h3>${epilogue.title}</h3><p>${epilogue.text}</p></section>` : ''}</div>`
}
