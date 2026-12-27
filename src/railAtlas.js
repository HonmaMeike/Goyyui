import { icon } from './icons.js'
import { points, railPath } from './atlasLayout.js'
import {
  allTracks,
  tracks,
  stations,
  explored,
  hasBit,
  accessible,
  shortestPaths,
  expressNames,
  isExpress,
  lineId,
  traversed,
} from './railNetwork.js'
import { realms } from './meridian.js'
import { tripDistance } from './meridianUI.js'

// Place signs between the station captions, leaving all pin hit targets intact.
const atlasSigns = [
  [43.6, 38.3],
  [22.3, 26.5],
  [68.3, 24.8],
  [80.6, 61.8],
  [63.7, 84.1],
]
const regionSigns = [
  [66.4, 30.3],
  [36.3, 35.1],
  [41.6, 33.3],
  [38.2, 37.7],
  [38.1, 36.9],
]
export function expressSign(n, realm, world = false) {
  const id = tracks.length + realm,
    [x, y] = (world ? atlasSigns : regionSigns)[realm],
    open = accessible(n.lines, id, n.bridges),
    known = traversed(n, id),
    label = expressNames[realm]
  return `<span class="expressSign ${open ? 'ready' : ''}" style="left:${x}%;top:${y}%" role="img" aria-label="${label}专线，${!open ? '待修复' : known ? '已通行' : '已修复'}">${icon(!open ? 'lock' : known ? 'check' : 'route', 13)}<b>${label}</b></span>`
}
const buttons = [
  ['plus', '放大全线图'],
  ['minus', '缩小全线图'],
  ['train', '回到列车位置'],
]
export function atlasView(s, m) {
  const n = s.network,
    seen = explored(n.lines)
  return `<div class="raBody"><nav class="raJump" aria-label="全线图地区">${realms.map((r, i) => `<button data-ra="jump" data-id="${i}" style="--ink:${r.color}">${icon(r.glyph, 17)} ${r.name}</button>`).join('')}</nav>
 <section class="raStage" aria-label="全线图，可拖动或双指缩放">
  <div class="raCanvas mdImage">
   <svg class="raRails" viewBox="0 0 1600 960" aria-hidden="true" preserveAspectRatio="none">
   ${allTracks
     .map((_, i) => {
       const d = railPath(i)
       return `<g class="${isExpress(i) ? 'expressRail ' : ''}${!accessible(n.lines, i, n.bridges) ? 'closed' : traversed(n, i) ? 'known' : 'open'}"><path d="${d}"/><path d="${d}"/><path d="${d}"/></g>`
     })
     .join('')}
   </svg>
   ${expressNames.map((_, i) => expressSign(n, i, true)).join('')}
   ${stations
     .map((a, i) => {
       const [x, y] = points[i]
       return `<button class="raPin ${n.at === i ? 'here' : hasBit(seen, i) ? 'seen' : ''}" style="left:${x}%;top:${y}%;--ink:${realms[a.realm].color}" data-ra="pin" data-id="${i}" aria-label="${a.name}${n.at === i ? '，列车所在站' : ''}" aria-pressed="${m.id === i}"><i>${icon(n.at === i ? 'train' : a.icon, 17)}</i><b>${a.name}</b></button>`
     })
     .join('')}
  </div>
 </section>
 <div class="raTools">${buttons.map(([id, name]) => `<button aria-label="${name}" data-ra="${id}">${icon(id, 20)}</button>`).join('')}</div>
 <footer class="raReadout"><div aria-live="polite"><b></b><small></small></div>
 <span>拖动看沿线 · 点站名</span><button class="mdGold" data-f="netPlot">规划到此 ${icon('arrow', 18)}</button></footer></div>`
}

// Only the chart moves. Choosing a stop never alters an active itinerary.
// Handlers live on the chart itself, so closing the dialog also releases them.
export function mountAtlas(f, m) {
  const box = f.box.querySelector('.raBody')
  const stage = box.querySelector('.raStage'),
    paper = box.querySelector('.raCanvas')
  const pins = [...paper.querySelectorAll('.raPin')],
    lines = paper.querySelectorAll('.raRails g')
  const readout = box.querySelector('.raReadout'),
    action = readout.querySelector('button')
  const n = f.s.network,
    paths = shortestPaths(n.lines, n.at, n.bridges)
  const fixed = n.plan?.path.slice(n.plan.index - 1) ?? (m.draft?.edit ? m.draft.path : null)
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  let dx = 0,
    dy = 0,
    scale = 1,
    w = 0,
    h = 0
  let moved = false
  const touches = new Map()
  function place() {
    const rect = stage.getBoundingClientRect()
    w = rect.width
    h = rect.height
    const width = scale * 1600,
      height = scale * 960
    dx = width < w ? (w - width) / 2 : clamp(dx, w - width, 0)
    dy = height < h ? (h - height) / 2 : clamp(dy, h - height, 0)
    paper.style.transform = `translate3d(${dx}px,${dy}px,0) scale(${scale})`
    paper.style.setProperty('--unit', Math.min(1.43, 1 / scale))
    paper.classList.toggle('raFar', scale < 0.66)
    box.querySelector('[data-ra=plus]').disabled = scale >= 2
    box.querySelector('[data-ra=minus]').disabled = scale <= 0.42
  }
  function zoom(mult, fx = w / 2, fy = h / 2) {
    const prev = scale
    scale = clamp(scale * mult, 0.42, 2)
    dx = fx - ((fx - dx) * scale) / prev
    dy = fy - ((fy - dy) * scale) / prev
    place()
  }
  function jump(x, y) {
    dx = w / 2 - x * 16 * scale
    dy = h / 2 - y * 9.6 * scale
    place()
  }
  function highlight(id, center = false) {
    const a = stations[id],
      path = fixed ?? paths[id],
      region = realms[a.realm]
    m.id = id
    const focus = path.length > 1 && !fixed && id !== n.at
    const route = path.length - 1
    const express = path
      .slice(1)
      .map((to, i) => lineId(path[i], to))
      .filter(isExpress)
    const via =
      express.length > 1
        ? `含${express.length}条专线`
        : (expressNames[express[0] - tracks.length] ?? region.name)
    const name = readout.querySelector('b')
    name.textContent =
      (id === n.at
        ? '所在站 · '
        : n.at !== id && !fixed
          ? stations[n.at].short + ' → '
          : region.name + ' · ') + a.name
    readout.querySelector('small').textContent = fixed
      ? n.plan
        ? '行驶中 · 返回行程查看预报'
        : '手动编排中 · 返回路网选站'
      : focus
        ? via + ' · ' + route + ' 段 · ' + tripDistance(n, path) + ' km'
        : region.name + ' · ' + a.landmark
    action.innerHTML = (fixed ? '返回行程' : focus ? '规划到此' : '查看路网') + ' ' + icon('arrow', 17)
    for (const [i, pin] of pins.entries()) {
      pin.setAttribute('aria-pressed', String(id === i))
      pin.classList.toggle('lit', path.includes(i))
    }
    for (const [k, [u, v]] of allTracks.entries()) {
      const i = path.indexOf(u)
      lines[k].classList.toggle('lit', i >= 0 && (path[i + 1] === v || path[i - 1] === v))
    }
    for (const [k, b] of box.querySelectorAll('[data-ra=jump]').entries())
      b.setAttribute('aria-pressed', String(k === a.realm))
    if (center) jump(...points[id])
  }
  function resize() {
    place()
    jump(...points[m.id])
  }
  f.fitAtlas = resize
  scale = stage.clientWidth < 600 ? 0.89 : Math.max(0.83, Math.min(1.15, stage.clientWidth / 1260))
  place()
  highlight(m.id, true)
  box.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ra]')
    if (!btn) return
    const id = Number(btn.dataset.id)
    switch (btn.dataset.ra) {
      case 'plus':
        return zoom(1.28)
      case 'minus':
        return zoom(1 / 1.28)
      case 'train':
        scale = 1
        return highlight(n.at, true)
      case 'pin':
        return highlight(id)
      case 'jump': {
        const middle = id === 0 ? 0 : id * 8 + 4
        scale = Math.min(1.2, Math.max(0.8, stage.clientWidth / 880))
        highlight(middle, true)
        return
      }
    }
  })
  stage.addEventListener(
    'click',
    (e) => {
      if (moved && e.detail !== 0) {
        e.stopPropagation()
        e.preventDefault()
      }
    },
    { capture: true },
  )
  stage.addEventListener('focusin', (e) => {
    if (e.target.matches('.raPin:focus-visible') && !touches.size)
      jump(...points[Number(e.target.dataset.id)])
  })
  stage.addEventListener(
    'wheel',
    (e) => {
      const r = stage.getBoundingClientRect()
      e.preventDefault()
      zoom(Math.exp(clamp(-e.deltaY * 0.002, -0.5, 0.5)), e.clientX - r.left, e.clientY - r.top)
    },
    { passive: false },
  )
  function coords(e) {
    const r = stage.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  function pair() {
    const [a, b] = touches.values()
    return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) } : a
  }
  stage.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || touches.size >= 2) return
    if (!touches.size) moved = false
    touches.set(e.pointerId, coords(e))
    if (touches.size > 1) moved = true
    e.target.setPointerCapture?.(e.pointerId)
  })
  stage.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return
    const p = pair(),
      now = coords(e)
    if (!moved && Math.hypot(now.x - p.x, now.y - p.y) < 5) return
    moved = true
    touches.set(e.pointerId, now)
    const q = pair()
    dx += q.x - p.x
    dy += q.y - p.y
    if (p.d > 1) zoom(q.d / p.d, q.x, q.y)
    else place()
  })
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    stage.addEventListener(event, (e) => touches.delete(e.pointerId))
}
