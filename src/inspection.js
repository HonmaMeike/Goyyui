import { audio } from './audio.js'
import { icon } from './icons.js'
import { art } from './fleetGearUI.js'
import { chassis, weapons, gunIds } from './fleetCatalog.js'
import { heads, combat, support, types } from './arena/catalog.js'
import { rivals, targetTypes } from './huntData.js'
import { awakenings, giants } from './cataclysm/catalog.js'
import { Showroom } from './showroom.js'

const number = (n) => String(n).padStart(2, '0')
const tint = (n) => '#' + n.toString(16).padStart(6, '0')
const catalog = [
  heads.map((h, i) => ({
    kind: 'head',
    key: 'head-' + i,
    k: i,
    name: h.name,
    color: types[i].beam,
    skin: i,
    label: types[i].name,
    detail: types[i].tip,
  })),
  [...combat, ...support].map((c, i) => {
    const gun = c.allowed?.[0]
    return {
      kind: 'car',
      id: c.id,
      key: 'car-' + c.id,
      name: c.name,
      skin: i + 8,
      color: c.color || chassis[c.body].paint,
      mount: gun ? c : null,
      gun,
      label: gun ? '战斗车厢 · ' + c.special : '辅助车厢 · ' + c.module,
      detail: gun ? '适配 ' + c.allowed.map((g) => weapons[g].name).join('、') : c.desc,
    }
  }),
  gunIds.map((id) => ({
    kind: 'gun',
    id,
    key: 'gun-' + id,
    name: weapons[id].name,
    gun: id,
    color: weapons[id].paint,
    label: combat.find((c) => c.allowed.includes(id))?.name || '车载武器',
    detail: weapons[id].text,
  })),
  [
    ...rivals.map((r, i) => ({
      id: r.id,
      name: r.name,
      label: r.subtitle,
      detail: r.counter,
      color: r.accent,
      chief: true,
    })),
    ...Object.entries(targetTypes)
      .filter(([id]) => id !== 'drive')
      .map(([id, [name, , hint]]) => ({
        id,
        name,
        label: ['drone', 'bug'].includes(id) ? '机群单位' : '敌方车厢',
        detail: hint,
        color: 0xff9f60,
        gun: id === 'battery' ? 'flak' : id === 'railgun' ? 'gauss' : null,
      })),
  ].map((x, i) => ({ ...x, kind: 'enemy', key: 'enemy-' + x.id, index: i })),
  giants.map((g, k) => ({
    id: g.id,
    k,
    name: g.name,
    kind: 'giant',
    key: 'giant-' + g.id,
    color: g.color,
    label: g.class,
    detail: g.parts[0] + ' · ' + g.effect[0] + '。' + g.parts[1] + ' · ' + g.effect[1] + '。',
  })),
]
const tabs = ['车头', '车厢', '炮塔', '敌车', '巨兽']
const effects = {
  head: [
    ['salvo', '试射主炮', 'cannon'],
    ['horn', '鸣笛', 'bell'],
    ['motion', '行车', 'speed'],
    ['brake', '制动', 'switch'],
  ],
  car: [
    ['motion', '行车', 'speed'],
    ['fit', '装配', 'gear'],
    ['repair', '抢修', 'pulse'],
    ['brake', '制动', 'switch'],
  ],
  gun: [
    ['shot', '试射', 'shot'],
    ['reload', '装填', 'cog'],
    ['impact', '命中', 'pulse'],
    ['fit', '装配', 'tune'],
  ],
  enemy: [
    ['warning0', '预警', 'bell'],
    ['guard', '护盾', 'shield'],
    ['hurt', '受击', 'shot'],
    ['destroy', '击破', 'flame'],
  ],
}
function options(item) {
  if (item.kind === 'giant')
    return [
      ...giants[item.k].skills.map((skill, i) => ['warning' + i, skill, ['shot', 'orbit', 'flame'][i]]),
      ['destroy', '部件破坏', 'gear'],
    ]
  if (item.kind === 'enemy' && item.gun) return [effects.gun[0], ...effects.enemy.slice(1)]
  if (item.kind === 'car' && item.gun) return [effects.gun[0], ...effects.car.slice(0, 3)]
  return effects[item.kind]
}
function image(i) {
  if (i.kind === 'giant') return '<i class="ct-beast ct-' + i.id + '"></i>'
  if (i.kind === 'enemy')
    return `<i class="in-threat" style="background-position:${(i.index % 5) * 25}% ${(Math.floor(i.index / 5) * 100) / 3}%"></i>`
  if (i.kind === 'gun') return art('gun', i.id)
  return `<i class="ar-unit" data-skin="${i.skin}"></i>`
}
function tool(id, label, sym) {
  return `<button data-look="${id}" title="${label}" aria-label="${label}">${icon(sym, 17)}</button>`
}
export function inspectionMarkup() {
  return `<div class="in-room">
  <header><div class="in-title">${icon('hex', 25)}<b>列车检阅</b></div>
  <nav aria-label="模型类别">${tabs.map((name, i) => `<button data-look="tab${i}">${name}</button>`).join('')}</nav>
  <button data-ui="unview" title="返回" aria-label="返回">${icon('close', 19)}</button></header>
  <section class="in-display" aria-label="模型展示区">
    <span class="in-serial"></span>
    <canvas aria-label="拖动旋转，滚轮或双指缩放"></canvas>
    <button class="in-emergency" data-look="cueawaken" data-sample="awaken" hidden></button>
    <div class="in-move">${tool('prev', '上一款', 'back')}${tool('next', '下一款', 'arrow')}</div>
    <div class="in-tip">拖动旋转　·　双指或滚轮缩放</div>
    <div class="in-tools">${tool('out', '缩小', 'minus')}${tool('reset', '回正', 'reset')}${tool('in', '放大', 'plus')}</div>
  </section>
  <div class="in-panel">
    <div class="in-copy" aria-live="polite"></div>
    <div class="in-actions"></div>
    <div class="in-meter">
       <button data-ui="sound" aria-label="切换声音"></button>
       <input data-mix="effects" type="range" min="0" max="100" aria-label="音效音量" value="${audio.mix.effects}"><output>${audio.mix.effects}%</output>
       <span role="status"></span>
    </div>
  </div>
  <div class="in-list" role="group" aria-label="选择模型"></div>
  </div>`
}
export class Inspection {
  constructor(el, car, head, beast = null) {
    this.root = el
    this.list = el.querySelector('.in-list')
    this.canvas = el.querySelector('canvas')
    this.note = el.querySelector('[role=status]')
    this.clock = 0
    try {
      this.view = new Showroom(this.canvas)
    } catch {
      this.canvas.hidden = true
      el.querySelector('.in-tools').hidden = true
      el.querySelector('.in-tip').textContent = '当前设备使用静态预览'
    }
    this.draws = 0
    this.refresh()
    this.positions = [head || 0, 0, 0, 0, beast ?? 0]
    const index = catalog[1].findIndex((x) => x.id === car)
    if (index >= 0) this.positions[1] = index
    this.category(beast !== null ? 4 : index < 0 ? 0 : 1)
    el.onclick = (e) => {
      const button = e.target.closest('[data-look]')
      if (!button) return
      this.press(button.dataset.look)
    }
    // The sheet's common mixer applies the new value as the event bubbles.
    el.addEventListener('input', () =>
      queueMicrotask(() => {
        if (!audio.mix.effects) this.interrupt()
        this.refresh()
      }),
    )
  }
  refresh() {
    this.root.querySelector('[data-ui=sound]').innerHTML = icon(
      audio.on && audio.mix.effects ? 'sound' : 'mute',
      19,
    )
    this.note.textContent = !audio.on ? '已静音' : !audio.mix.effects ? '音量为零' : '仅预览 · 不消耗资源'
  }
  interrupt() {
    if (!this.playing) return
    this.cancel()
    this.refresh()
  }
  cancel() {
    this.generation = (this.generation || 0) + 1
    this.playing = ''
    this.waiting = false
    this.clock = 0
    audio.stopSamples()
    this.view?.stop()
    this.root.querySelectorAll('[data-sample]').forEach((b) => b.setAttribute('aria-pressed', false))
  }
  category(tab) {
    this.tab = tab
    this.root.querySelectorAll('nav button').forEach((b, i) => b.setAttribute('aria-pressed', tab === i))
    this.list.innerHTML = catalog[tab]
      .map(
        (item, i) =>
          `<button data-look="pick${i}" aria-label="${item.name}">${image(item)}<span>${item.name}</span></button>`,
      )
      .join('')
    this.choose(this.positions[tab])
  }
  choose(index) {
    this.cancel()
    const list = catalog[this.tab]
    this.index = (index + list.length) % list.length
    this.positions[this.tab] = this.index
    const item = (this.item = list[this.index])
    const cast = this.root.querySelector('.in-emergency')
    cast.hidden = item.kind !== 'head' && item.kind !== 'giant'
    if (item.kind === 'giant') {
      cast.dataset.sample = 'roar'
      cast.dataset.look = 'cueroar'
      cast.innerHTML = icon('sound', 16) + '巨兽鸣吼'
      cast.title = '试听' + item.name + '的出场声'
    } else if (!cast.hidden) {
      cast.dataset.sample = 'awaken'
      cast.dataset.look = 'cueawaken'
      cast.innerHTML = icon('star', 16) + awakenings[item.k][0]
      cast.title = '试放觉醒 · ' + awakenings[item.k][1]
    }
    this.root.style.setProperty('--lamp', tint(item.color))
    this.root.querySelector('.in-serial').textContent = number(this.index + 1) + '  /  ' + number(list.length)
    this.root.querySelector('.in-copy').innerHTML =
      `<small>${item.label}</small><h3>${item.name}</h3><p>${item.detail}</p>`
    this.root.querySelector('.in-actions').innerHTML = options(item)
      .map(
        ([id, name, sym]) =>
          `<button data-look="cue${id}" data-sample="${id}" aria-pressed="false">${icon(sym, 18)}${name}</button>`,
      )
      .join('')
    Array.from(this.list.children).forEach((b, i) => b.setAttribute('aria-pressed', i === this.index))
    this.reveal()
    this.refresh()
    if (this.view) this.view.select(item)
    else {
      this.root.querySelector('.in-fallback')?.remove()
      this.canvas.insertAdjacentHTML('afterend', `<div class="in-fallback">${image(item)}</div>`)
    }
  }
  reveal() {
    const b = this.list.children[this.index]
    if (b) this.list.scrollLeft = b.offsetLeft + (b.clientWidth - this.list.clientWidth) / 2
  }
  press(id) {
    if (id.startsWith('cue')) return this.listen(id.slice(3))
    if (id.startsWith('tab')) this.category(Number(id.slice(3)))
    else if (id.startsWith('pick')) this.choose(Number(id.slice(4)))
    else if (id === 'prev' || id === 'next') this.choose(this.index + (id === 'next' ? 1 : -1))
    else if (id === 'reset') this.view?.reset()
    else this.view?.magnify(id === 'in' ? 1.193 : 0.838)
    if (!this.playing) audio.fx('select')
  }
  async listen(action) {
    const stop = this.playing === action
    this.cancel()
    this.refresh()
    if (stop) return
    const gen = this.generation,
      k = this.item.k
    const key =
      action === 'roar'
        ? 'roar' + k
        : action === 'shot'
          ? 'gun-' + this.item.gun
          : action === 'motion'
            ? 'rail'
            : action
    const names =
      action === 'awaken' || action === 'salvo'
        ? ['wind' + k, k ? 'strike' + k : 'impact0']
        : [key === 'impact' ? 'impact0' : key]
    if (action === 'awaken') names.push('surge' + k)
    if (this.item.kind === 'giant' && action.startsWith('warning')) names.push('siege' + k + action.at(-1))
    const button = this.root.querySelector('[data-sample="' + action + '"]')
    this.playing = action
    this.waiting = true
    button.setAttribute('aria-pressed', true)
    audio.unlock()
    if (audio.audible()) this.note.textContent = '准备试听…'
    const loaded = await audio.prepare(names)
    if (this.generation !== gen) return
    this.waiting = false
    this.refresh()
    if (loaded.some((data) => !data)) this.note.textContent = '音频解码失败'
    else if (audio.audible()) this.note.textContent = '再点一次停止'
    this.view?.animate(action)
    if (action === 'awaken') {
      audio.fx('surge' + k, { audition: true })
      audio.cannon('wind', k, { audition: true, pitch: 0.74 })
    } else if (action === 'salvo') audio.cannon('wind', k, { audition: true })
    else if (action === 'motion') audio.motion(12)
    else if (action !== 'shot' || !this.view?.muzzle) audio.fx(key, { audition: true })
  }
  frame(dt) {
    if (document.hidden) return
    if (this.playing && !this.waiting) {
      this.clock += dt
      if (this.playing === 'motion') audio.motion(12)
      if (this.playing === 'awaken') {
        if (this.clock >= 0.45 && this.clock - dt < 0.45)
          audio.cannon('launch', this.item.k, { audition: true, pitch: 0.88 })
        if (this.clock >= 0.86 && this.clock - dt < 0.86)
          audio.cannon('impact', this.item.k, { audition: true })
      }
      if (
        this.item.kind === 'giant' &&
        this.playing.startsWith('warning') &&
        this.clock >= 1 &&
        this.clock - dt < 1
      )
        audio.fx('siege' + this.item.k + this.playing.at(-1), { audition: true })
      if (this.playing === 'salvo' && !this.view) {
        const p = types[this.item.k]
        if (this.clock >= p.wind && this.clock - dt < p.wind) audio.cannon('launch', this.item.k)
        if (this.clock >= p.wind + p.travel && this.clock - dt < p.wind + p.travel)
          audio.cannon('impact', this.item.k)
      }
      if (this.clock > (this.playing === 'motion' ? 6 : 3.6)) {
        this.cancel()
        this.refresh()
      }
    }
    if (this.view) {
      if (this.lastWidth !== this.root.clientWidth) {
        this.lastWidth = this.root.clientWidth
        this.reveal()
      }
      this.view.draw(dt)
      this.draws++
    }
  }
  key(key) {
    if (key === 'ArrowLeft' || key === 'ArrowRight') this.press(key === 'ArrowLeft' ? 'prev' : 'next')
    else if (key === 'KeyZ') this.view?.reset()
    else if (key === 'ArrowUp' || key === 'ArrowDown') this.view?.orbit(0, key === 'ArrowUp' ? 0.094 : -0.094)
    else if (key === 'Equal' || key === 'Minus') this.press(key === 'Equal' ? 'in' : 'out')
    else if (key === 'Space') this.listen(options(this.item)[0][0])
    else return false
    return true
  }
  snapshot() {
    const v = this.view
    return {
      key: this.item.key,
      shot: this.playing,
      elapsed: this.clock,
      waiting: this.waiting,
      lights: v?.ordnance.info().lightField,
      draws: this.draws,
      turn: v?.turn,
      tilt: v?.tilt,
      distance: v?.distance,
      zoom: v?.zoom,
      detail: v?.rig.close,
      ...v?.finish.info(),
      triangles: v?.renderer.info.render.triangles,
    }
  }
  destroy() {
    this.cancel()
    this.view?.destroy()
  }
}
