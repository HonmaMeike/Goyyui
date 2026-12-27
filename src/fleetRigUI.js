import { upgradeLink } from './quickUpgradeUI.js'
import { deploy, deployment } from './fleetDeck.js'
import { icon } from './icons.js'
import { chassis, weapons, compact, tint } from './fleetCatalog.js'
import { art, carArt, carName } from './equipmentArt.js'
import { types } from './arena/catalog.js'
import { stats, carOf } from './fleetState.js'
import { slotLevel } from './fleetGear.js'
import { beaten, recovered } from './huntData.js'
import {
  evolve,
  togglePart,
  rigAt,
  unlockedTier,
  routeGates,
  routeNames,
  routeName,
  routeEffect,
  routeIcons,
  components,
  partLimit,
  partUsed,
  freeParts,
  componentCount,
} from './fleetArsenal.js'
import { reorder } from './fleetFormations.js'

const number = (i) => String(i + 1).padStart(2, '0')
function composition(s) {
  const { cover } = stats(s)
  return `<div class="rhSequence rrDispatch"><b>车头固定 · 车厢随行</b>
  <span>拖把手或点箭头换位，乘客和装备跟车移动。</span></div>
  <div class="rigConvoy">
  ${s.cars
    .map((c, i) => {
      const a = chassis[c.id],
        guided = cover.includes(c.id)
      const weapon = !i
        ? types[s.arena.owned.head].name
        : c.mounts.length
          ? c.mounts.filter((m) => m.gun).length + ' / ' + c.mounts.length + ' 门炮'
          : '辅助车'
      const control = (up, disabled) =>
        `<button data-f="rigMove" data-car="${c.id}" data-id="${up ? -1 : 1}" aria-label="${a.name}向${up ? '前' : '后'}移动" ${disabled ? 'disabled' : ''}>${icon('arrow', 21)}</button>`
      return `<div data-unit="${c.id}" class="rigUnit ${guided ? 'guarded' : ''}" style="--ink:${tint(a.paint)}">
      ${i ? `<div class="rigHandle" aria-hidden="true"><b>${number(i)}</b><i></i></div>` : `<span>${icon('lock', 18)}</span>`}
      ${carArt(s, c.id)}
      <div><b>${carName(s, c.id)}</b>${guided ? icon('shield', 16) : ''}<small>${i ? '★' : 'Lv.'}${c.lv} · ${weapon} · ${Number(c.work !== null) + c.mounts.filter((m) => m.op !== null).length} 人</small></div>
      ${i ? control(true, i === 1) + control(false, i === s.cars.length - 1) : '<strong>车头</strong>'}
      </div>`
    })
    .join('')}</div>
  <p class="fNote rigHint">${icon('shield', 18)}${cover.length ? '已标记护盾覆盖的车厢。将护盾车放在两节关键车厢之间。' : '护盾车保护自身和前后相邻车厢。编排完成后可在「编组」中保存阵型。'}</p>`
}
const shortcut = (f, txt, glyph) =>
  `<button data-f="${f}" class="fBtn fSmall">${icon(glyph, 16)}${txt}</button>`
function evolution(f, { car, id }) {
  const s = f.s,
    c = carOf(s, car),
    gun = c.mounts[id].gun,
    rig = rigAt(s, car, id),
    lv = slotLevel(s, car, id),
    tier = gun ? unlockedTier(s, gun) : 0,
    next = routeGates[tier],
    count = beaten(s),
    limit = partLimit(lv),
    used = partUsed(rig.parts),
    t = stats(s).turrets.find((t) => t.car === car && t.slot === id),
    collected = recovered(s)
  const paths = gun
    ? [1, 2, 3]
        .map((r) => {
          const active = rig.route === r
          return `<button data-f="rigPath" data-id="${r}" aria-pressed="${active}" ${!tier ? 'disabled' : ''}>
      <strong>${icon(routeIcons[r], 18)} ${routeNames[r]}${active ? icon('check', 16) : ''}</strong>
      <span class="rigNodes">${routeGates.map((gate, i) => `<span class="${i < tier ? 'unlocked' : ''}">${i < tier ? icon('check', 13) : icon('lock', 13)}${routeName(gun, r, i + 1)}</span>`).join('')}</span>
      <small>${routeEffect(r, tier || 1)}</small>
      </button>`
        })
        .join('')
    : ''
  const fittings = components
    .map((p, i) => {
      const active = !!(rig.parts & (1 << i)),
        left = freeParts(s, i),
        owned = componentCount(s, i)
      const reason = !gun ? '先装炮' : !owned ? '待缴获' : !left ? '已用完' : used >= limit ? '已满' : ''
      return `<button data-f="rigPart" data-id="${i}" aria-pressed="${active}" ${!active && reason ? 'disabled' : ''}>
      ${icon(p.icon, 22)}<span><b>${p.name}</b> · ${left} / ${owned}<small>${p.text}</small></span><em>${active ? '拆下' : reason || '安装'}</em></button>`
    })
    .join('')
  return `<div class="rigSheet">
   <div class="rigSlots">
   <b>${chassis[car].name}</b>
   ${c.mounts.map((m, i) => `<button data-f="rigSelect" data-id="${i}" aria-pressed="${id === i}">${i + 1} 号${m.gun ? '' : '空'}</button>`).join('')}</div>
   <div class="rigGun" style="--ink:${gun ? tint(weapons[gun].paint) : '#c0d0e5'}">
     ${t ? art('gun', gun) : icon('plus', 30)}
     <div>${
       t
         ? `<span>${weapons[gun].name} ★${s.lab[gun]} · 炮位 Lv.${lv}</span>
     <b>${rig.route ? routeName(gun, rig.route, tier) : '标准弹道'}</b>
     <small>单发 ${compact(Math.round(t.hit))} · 间隔 ${t.cd.toFixed(2)} 秒 · 对重甲 +${Math.round(100 * (t.pierce - 1))}%</small>`
         : `<b>空炮位 · Lv.${lv}</b><small>安装炮塔后可选进化路线</small>`
     }</div>
     ${shortcut('rigGun', gun ? '换炮' : '装炮', 'switch')}
   </div>
   <div class="quTray">${upgradeLink('slot', '炮位升满', car, id)}${gun ? upgradeLink('gun', '炮塔升星', gun) : ''}${upgradeLink()}</div>
   ${
     gun
       ? `<div class="rigHeading"><strong>进化路线</strong><small>${tier} / 3 阶</small>
   ${rig.route ? shortcut('rigStandard', '恢复标准', 'reset') : ''}</div>
   <div class="rigPaths">${paths}</div>
   <div class="rigTip"><span>${next ? `${tier ? '下阶' : '解锁'}需击败 ${next} 列不同敌车（已击败 ${count} 列）且本炮达到 ★${next}。` : '已解锁终阶。'}路线免费切换。</span>
   ${next && count < next && !f.fromStation ? shortcut('htBoard', '去追猎', 'shot') : ''}</div>`
       : ''
   }
   <div class="rigHeading"><strong>武器组件</strong><small>${used} / ${limit} · ${limit === 4 ? '槽位全开' : '炮位 Lv.' + [3, 6, 10][limit - 1] + ' 增开一槽'}</small></div>
   <div class="rigParts">${fittings}</div>
   <p class="fNote">${collected < 240 ? '追猎中保住物资车，下次缴获' + components[collected % 4].name + '。' : ''}数量显示闲置 / 总数。每件仅限一个炮位，拆下后可复用。换炮保留路线和组件，进化阶段依新炮星级调整。</p>
  </div>`
}
export function rigDialog(f, m) {
  return m.kind === 'order'
    ? ['车厢编排 · ' + f.s.cars.length + ' 节', deployment(f.s, m, composition)]
    : ['武器进化与组件', evolution(f, m)]
}
function relocate(f, from, to) {
  if (f.modal?.kind !== 'order' || !reorder(f.s, from, to)) return
  f.mutated({
    message: chassis[from].name + ' 移至第 ' + (f.s.cars.findIndex((c) => c.id === from) + 1) + ' 节',
    song: 'load',
  })
  f.box.querySelector('[data-unit="' + from + '"]')?.scrollIntoView({ block: 'nearest' })
}
export function rigCommand(f, button) {
  const { s, modal: m } = f,
    { f: cmd, id, car } = button.dataset,
    n = Number(id)
  if (cmd === 'rigOrder') return f.open('order')
  if (cmd === 'rigMove') {
    const idx = s.cars.findIndex((c) => c.id === car)
    return relocate(f, car, s.cars[idx + n]?.id)
  }
  if (cmd === 'rigOpen' && carOf(s, car)?.mounts[n]) return f.open('rigs', { car, id: n })
  if (m?.kind !== 'rigs') return
  const c = carOf(s, m.car)
  if (cmd === 'rigSelect' && c.mounts[n]) {
    m.id = n
    return f.drawModal(true)
  }
  if (cmd === 'rigGun') {
    if (f.stack.at(-2)?.kind === 'gun' && f.stack.at(-2).index === m.id) return f.back()
    return f.open('gun', { index: m.id, car: m.car }, true)
  }
  if (cmd === 'rigPath' || cmd === 'rigStandard') {
    const r = cmd === 'rigStandard' ? 0 : n
    if (!evolve(s, m.car, m.id, r)) return
    const gun = c.mounts[m.id].gun
    return f.mutated({ message: '进化路线 · ' + routeName(gun, r, unlockedTier(s, gun)), song: 'load' })
  }
  if (cmd === 'rigPart' && togglePart(s, m.car, m.id, n)) {
    const fitted = rigAt(s, m.car, m.id).parts & (1 << n)
    f.mutated({ message: components[n].name + (fitted ? ' · 已安装' : ' · 已拆下'), song: 'load' })
  }
}

// Use the numbered grip, weapon token, or portrait as a handle. A movement
// threshold keeps the tap-to-select and keyboard paths independent.
export class OrderDrag {
  constructor(f) {
    this.f = f
    // A quick drag can start a native fling that eats the next tap in
    // Chromium. Own only the handle gesture, leaving shelf swipes alone.
    f.box.addEventListener(
      'touchmove',
      (e) => {
        const d = this.drag
        if (!d || !e.cancelable || e.touches.length !== 1 || !d.handle.contains(e.target)) return
        if (d.handle.closest('.rgTools')) {
          const t = e.touches[0]
          if (Math.abs(t.clientX - d.startX) >= Math.abs(t.clientY - d.startY)) return
        }
        e.preventDefault()
      },
      { passive: false, signal: f.events.signal },
    )
  }
  start(e) {
    const handle = e.target.closest('.rigHandle,[data-lift]')
    if (!handle || !e.isPrimary || e.button !== 0 || this.f.modal?.kind !== 'order') return
    this.cancel()
    const deployMode = handle.hasAttribute('data-lift')
    const source = handle.closest(deployMode ? 'button' : '[data-unit]')
    this.drag = {
      source,
      handle,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      deployMode,
    }
    handle.setPointerCapture(e.pointerId)
    if (!deployMode) e.preventDefault()
  }
  move(e) {
    const d = this.drag
    if (d?.id !== e.pointerId) return
    if (!d.ghost && Math.hypot(d.x - e.clientX, d.y - e.clientY) < 6) return
    this.f.pressed = null
    d.source.classList.add('lifting')
    d.x = e.clientX
    d.y = e.clientY
    this.track()
  }
  track() {
    const d = this.drag
    if (!d) return
    cancelAnimationFrame(d.frame)
    const el = d.deployMode ? this.f.box.querySelector('.rgCars') : this.f.box
    const b = el.getBoundingClientRect()
    const x = d.x,
      y = d.y
    const edge = b.top + (el.querySelector('.fDialogTop')?.offsetHeight || 0)
    const dy = y > b.bottom - 36 ? 9 : y < edge + 36 ? -9 : 0
    const old = el.scrollTop
    if (dy && x >= b.left && x <= b.right) {
      el.scrollTop += dy
      if (el.scrollTop !== old) d.frame = requestAnimationFrame(() => this.track())
    }
    const node = document.elementFromPoint(x, y)?.closest(d.deployMode ? '[data-f=deckDrop]' : '[data-unit]')
    d.to?.classList.remove('landing')
    d.to = node && node !== d.source && node.dataset.unit !== 'engine' ? node : null
    d.to?.classList.add('landing')
    if (!d.ghost) {
      d.ghost = document.createElement('span')
      d.ghost.className = 'rigFloat'
      d.ghost.textContent = d.deployMode ? d.handle.dataset.lift : chassis[d.source.dataset.unit].name
      this.f.box.appendChild(d.ghost)
    }
    d.ghost.style.transform = `translate(${Math.min(innerWidth - 134, Math.max(4, x + 8))}px,${Math.max(0, y - 48)}px)`
  }
  end(e) {
    const d = this.drag
    if (e.pointerId !== d?.id) return
    this.move(e)
    this.cancel()
    if (d.to && d.deployMode) return deploy(this.f, d.to, d.source)
    if (d.to) relocate(this.f, d.source.dataset.unit, d.to.dataset.unit)
  }
  cancel() {
    const d = this.drag
    if (!d) return
    this.drag = null
    cancelAnimationFrame(d.frame)
    d.source.classList.remove('lifting')
    d.to?.classList.remove('landing')
    if (d.handle.hasPointerCapture(d.id)) d.handle.releasePointerCapture(d.id)
    d.ghost?.remove()
  }
}
