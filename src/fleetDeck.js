import { fits, gunCar, fitLabel } from './loadout.js'
import { carName } from './equipmentArt.js'
import { icon } from './icons.js'
import { chassis, weapons, gunIds, compact, tint } from './fleetCatalog.js'
import { passengers } from './fleetCast.js'
import { portrait } from './fleetCards.js'
import { assign, install, posts, stats, efficiency } from './fleetState.js'
import { slotLevel } from './fleetGear.js'

// A tap on an item followed by a tap on its destination is equivalent to
// dragging. No draft can replace upgrades, crew collection or cargo.
export function deployment(s, m, order) {
  const mode = m.mode || 'cars'
  const tabs = [
    ['cars', 'formation', '车序'],
    ['guns', 'cannon', '装炮'],
    ['crew', 'people', '换岗'],
  ]
  const nav = `<div class="rgSwitch">${tabs.map(([k, g, title]) => `<button data-f="deckMode" data-id="${k}" aria-pressed="${mode === k}">${icon(g, 17)} ${title}</button>`).join('')}</div>`
  if (mode === 'cars') return nav + order(s)
  const guns = mode === 'guns',
    active = m.gun ?? null,
    person = m.worker ?? null
  const available = guns ? gunIds.filter((id) => s.lab[id]) : []
  const head = guns
    ? active
      ? weapons[active].name + ' · 仅限' + chassis[gunCar(active)].name
      : available.length > 3
        ? matchMedia('(pointer:coarse)').matches
          ? '横滑选炮，拖入或点选炮位'
          : '滚轮选炮，拖入或点选炮位'
        : '拖动炮塔到炮位，或依次点选'
    : person !== null
      ? passengers[person].name + ' · 请选择新岗位'
      : '拖动头像换岗，或依次点选两人'
  const list = posts(s)
  const palette = guns
    ? `<div class="rgTools fScroll" aria-label="已拥有的炮塔">${available
        .map((id) => {
          const a = weapons[id]
          return `<button data-f="deckGun" data-id="${id}" data-lift="${a.name}" style="--ink:${tint(a.paint)}" aria-pressed="${active === id}">${icon(a.icon, 20)}<span>${a.name}</span><small>★${s.lab[id]}</small></button>`
        })
        .join('')}</div>`
    : ''
  const rows = s.cars
    .map((c, i) => {
      const a = chassis[c.id],
        positions = guns
          ? c.mounts.map((o, slot) => ({ slot, gun: o.gun }))
          : list.filter((t) => t.car === c.id)
      const cells = positions
        .map((t) => {
          const slot = t.slot,
            label = slot < 0 ? a.role : slot + 1 + ' 号炮',
            gun = weapons[t.gun]
          const target = `data-f="deckDrop" data-id="${slot}" data-car="${c.id}"`
          if (guns)
            return `<button ${target} ${active && !fits(c.id, active) ? 'disabled' : ''} style="--ink:${gun ? tint(gun.paint) : '#96dbe7'}" aria-label="${a.name} · ${label} · ${gun?.name || '空位'}">
      ${icon(gun?.icon || 'plus', 20)}<span>${gun?.name || '空位'}</span><small>${slot + 1} 号 · Lv.${slotLevel(s, c.id, slot)}</small></button>`
          const p = passengers[t.person]
          const desc = slot < 0 ? label : slot + 1 + ' · ' + gun.name
          return `<button ${target} ${p ? 'data-member="' + p.id + '"' : ''} aria-label="${a.name} · ${desc} · ${p?.name || '空岗'}" aria-pressed="${!!p && person === p.id}">
       ${p ? `<i data-lift="${p.name}">${portrait(p.id)}</i>` : icon('plus', 22)}
       <span>${p?.name || '空岗'}</span><small>${desc}</small><em>${efficiency(s, t)}%</em></button>`
        })
        .join('')
      return `<div class="rgLine"><b>${i + 1} · ${carName(s, c.id)}</b><div>${cells || `<small>${fitLabel(c.id)}</small>`}</div></div>`
    })
    .join('')
  return `${nav}<div class="rgDeploy ${guns ? 'rgGuns' : 'rgCrew'}">
    <div class="rgToolsHead"><strong>${head}</strong><button data-f="deckUndo" ${m.undo ? '' : 'disabled'}>${icon('reset', 16)} 撤销</button></div>
    ${palette}
    <div class="rgCars fScroll">${rows}</div>
    <p class="fNote">全列基础秒伤 ${compact(Math.round(stats(s).dps))} · ${guns ? '全列可复用，保留炮手、炮位等级和组件' : '有人的岗位会交换乘客，空岗直接调入'}</p>
  </div>`
}
const copy = (s) => s.cars.map((c) => ({ ...c, mounts: c.mounts.map((t) => ({ ...t })) }))
export function deploy(f, target, source) {
  const { s, modal: m } = f
  if (m?.kind !== 'order' || !['guns', 'crew'].includes(m.mode)) return
  const { car, id, member } = target.dataset,
    slot = Number(id)
  const before = copy(s)
  const dps = stats(s).dps
  let message
  if (m.mode === 'guns') {
    const gun = source?.dataset.id || m.gun
    if (!gun) return f.toast('先点上方炮塔，或将它拖到炮位')
    if (!fits(car, gun)) return f.toast('仅限' + chassis[gunCar(gun)].name)
    if (!install(s, car, slot, gun)) return f.toast('该炮位已装配此炮')
    message = weapons[gun].name + ' · 已安装'
    m.gun = gun
  } else {
    const worker = source ? Number(source.dataset.member) : m.worker
    if (worker === undefined || Number(member) === worker) {
      if (member === undefined) return f.toast('先点选一位乘客')
      m.worker = worker === undefined ? Number(member) : undefined
      return f.drawModal(true)
    }
    if (!assign(s, car, slot, worker)) return
    message =
      passengers[worker].name +
      ' · ' +
      (member === undefined ? '已调岗' : '已与' + passengers[Number(member)].name + '换岗')
    m.worker = undefined
  }
  m.undo = before
  const gain = Math.round(stats(s).dps) - Math.round(dps)
  f.mutated({
    message: message + (gain ? ' · 秒伤 ' + (gain > 0 ? '+' : '') + compact(gain) : ''),
    song: 'load',
  })
}
export function deckCommand(f, button) {
  const m = f.modal
  if (m?.kind !== 'order') return
  const { f: cmd, id } = button.dataset
  if (cmd === 'deckMode') {
    if (m.mode === id) return
    Object.assign(m, { mode: id, worker: undefined, gun: undefined, undo: undefined })
    f.drawModal()
    f.box.scrollTop = 0
    return
  }
  if (cmd === 'deckDrop') return deploy(f, button)
  if (cmd === 'deckGun') {
    m.gun = m.gun === id ? undefined : id
    return f.drawModal(true)
  }
  if (cmd === 'deckUndo' && m.undo) {
    // Changing pages closes the sheet. No background fitting or upgrade
    // can run while this modal is open.
    f.s.cars = m.undo
    m.undo = undefined
    m.worker = undefined
    return f.mutated({ message: '已撤销上次调整' })
  }
}
