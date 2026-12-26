import { giants, relics, tone } from '../../src/cataclysm/catalog.js'
import { names } from './english.js'
import { model, fallback } from './model.js'

const node = (s) => document.querySelector(s)
const many = (s) => [...document.querySelectorAll(s)]
const glyph = (name) => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'
const { cards, banks, samples, rate } = JSON.parse(node('#library').textContent)
node('#library').remove()
const short = ['重装', '龙皇', '吞轨', '母皇', '要塞', '审判']
const page = location.hash.slice(1)
let current = Math.max(
  0,
  giants.findIndex((g) => g.id === page),
)
let part = -1
let english = new URLSearchParams(location.search).get('lang') === 'en'
const local = (a, b) => (english ? b : a)
const description = () => (english ? names[current] : giants[current])
const numbers = (k) => String(k + 1).padStart(2, '0')
const label = (b, t) => {
  b.title = t
  b.setAttribute('aria-label', t)
}
const state = (b, value) => b.setAttribute('aria-pressed', String(value))
const controls = { still: matchMedia('(prefers-reduced-motion: reduce)').matches }
const deck = node('#scene')
const translated = many('[data-en]').map((e) => [e, e.textContent, e.dataset.en])
const labels = many('[data-label]').map((e) => [e, e.getAttribute('aria-label'), e.dataset.label])
let view
const fail = (replacement) => {
  view = replacement
  view.cut(part)
  update()
}
try {
  view = model(deck, controls, fail)
} catch {
  view = fallback(deck)
}

// Decode only the requested two-giant bank on a real gesture. Changing
// models, returning to the page or double-tapping cannot overlap sounds.
let bus,
  playing,
  token = 0,
  active
const buffers = new Map()
function silence() {
  token++
  if (playing) {
    playing.stop()
    playing.disconnect()
    playing = null
  }
  if (active) state(active, false)
  active = null
}
async function sound(el, action) {
  const stop = active === el
  silence()
  if (stop) return
  const request = token
  active = el
  state(active, true)
  const sample = action < 0 ? 'roar' + current : 'siege' + current + action
  const [name, begin, n] = samples[sample]
  try {
    bus ??= new AudioContext()
    await bus.resume()
    if (!buffers.has(name)) {
      const bytes = Uint8Array.from(atob(banks[name]), (x) => x.charCodeAt(0))
      buffers.set(name, bus.decodeAudioData(bytes.buffer))
    }
    const data = await buffers.get(name)
    if (request !== token) return
    const source = bus.createBufferSource()
    playing = source
    source.buffer = data
    const gain = bus.createGain()
    gain.gain.value = 0.74
    source.connect(gain)
    gain.connect(bus.destination)
    source.onended = () => {
      gain.disconnect()
      if (request === token) silence()
    }
    source.start(0, begin / rate, n / rate)
    view.strike(action)
  } catch {
    buffers.delete(name)
    if (request !== token) return
    silence()
    node('#message').textContent = local(
      '声音未能播放。仍可旋转查看部件。',
      'Audio is unavailable. You can still inspect the model.',
    )
  }
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) silence()
})
window.addEventListener('pagehide', silence)

const tabs = giants.map((g, i) => {
  const b = document.createElement('button')
  b.style.setProperty('--tone', tone(g.color))
  b.innerHTML =
    '<img alt=""><span><small>' + numbers(i) + '</small><b class="label"></b><b class="short"></b></span>'
  b.querySelector('img').src = cards['giant-' + g.id]
  b.addEventListener('click', () => select(i))
  node('#targets').append(b)
  return b
})
const rows = [0, 1].map((i) => {
  const b = document.createElement('button')
  b.dataset.part = i
  b.innerHTML = '<span class="sign"></span><span><strong></strong><small></small></span>' + glyph('cross')
  node('#parts').append(b)
  return b
})
const attacks = [0, 1, 2].map((i) => {
  const b = document.createElement('button')
  b.innerHTML = glyph('sound') + '<span></span>'
  b.addEventListener('click', () => sound(b, i))
  state(b, false)
  node('#audio').append(b)
  return b
})
state(node('#roar'), false)
node('#roar').addEventListener('click', (e) => sound(e.currentTarget, -1))
node('#repair').addEventListener('click', () => change(-1))
node('#centerView').addEventListener('click', () => view.recenter())
node('#pauseView').addEventListener('click', () => {
  controls.still = !controls.still
  motionLabel()
  view.request?.()
})
function motionLabel() {
  const button = node('#pauseView')
  button.innerHTML = glyph(controls.still ? 'play' : 'hold')
  label(button, controls.still ? local('继续动作', 'Resume motion') : local('暂停动作', 'Pause motion'))
}
for (const e of many('button[data-part]')) {
  e.addEventListener('click', () => change(Number(e.dataset.part)))
}
function change(k) {
  silence()
  part = k === part ? -1 : k
  view.cut(part)
  update()
}
function select(i) {
  silence()
  part = -1
  current = i
  try {
    view.display(i)
    view.cut(-1)
  } catch {
    view = fallback(deck)
  }
  update()
}
function update() {
  const g = description()
  const def = giants[current]
  const damaged = part >= 0
  const staticImage = node('canvas').hidden
  document.body.classList.toggle('broken', damaged)
  document.documentElement.style.setProperty('--signal', tone(def.color))
  node('#poster').src = cards['giant-' + def.id]
  node('#poster').alt = g.name
  for (const [i, b] of tabs.entries()) {
    const title = local(giants[i].name, names[i].name)
    state(b, i === current)
    label(b, title)
    b.querySelector('.label').textContent = title
    b.querySelector('.short').textContent = local(short[i], names[i].short)
  }
  node('#code').textContent = 'NO. ' + numbers(current) + ' / 06'
  node('#family').textContent = g.class
  node('#name').textContent = g.name
  node('#message').textContent = damaged ? g.break[part] : g.sight
  node('#leg').textContent = damaged
    ? local('第 5 程 · 决战', 'LEG 5 · REMATCH')
    : local('第 3 程 · 拆甲', 'LEG 3 · AMBUSH')
  node('#hp').textContent = damaged ? '80%' : '100%'
  node('#repair').disabled = !damaged
  for (const [i, b] of rows.entries()) {
    const sign = part === i ? '×' : i ? 'B' : 'A'
    b.querySelector('.sign').textContent = sign
    b.querySelector('strong').textContent = g.parts[i]
    b.querySelector('small').textContent =
      part === i ? local('已毁 · ', 'Disabled · ') + g.skills[i] : g.effect[i]
    const dot = node('.spot[data-part="' + i + '"]')
    dot.querySelector('i').textContent = sign
    state(dot, i === part)
    state(b, i === part)
    label(dot, (part === i ? local('恢复', 'Restore ') : local('试拆', 'Break ')) + g.parts[i])
  }
  for (const [i, b] of attacks.entries()) {
    const disabled = part === i
    b.disabled = disabled
    b.querySelector('span').textContent = g.skills[i]
    label(b, (disabled ? local('已封锁', 'Disabled • ') : local('试听', 'Play ')) + g.skills[i])
  }
  const [name, buff] = english ? names[current].relic : relics[current]
  node('#loot b').textContent = name
  node('#loot img').src = cards['relic-' + relics[current][2]]
  node('#loot p').textContent = buff
  node('#prompt').hidden = false
  node('#prompt span').textContent = staticImage
    ? local('静态图 · 点部件查看', 'Still · Pick a part')
    : local('拖动旋转 · 点 A 或 B 试拆', 'Drag to turn · Choose A or B')
  node('#prompt svg').style.display = staticImage ? 'none' : ''
  motionLabel()
}
function languages() {
  document.documentElement.lang = local('zh-CN', 'en')
  document.title = local('机械天灾 · 巨兽拆解图鉴 | 末日列车', 'Giant Field Guide | Last Train')
  for (const [e, zh, en] of translated) e.textContent = local(zh, en)
  for (const [e, zh, en] of labels) label(e, local(zh, en))
  label(node('#language'), local('English', '简体中文'))
  node('#language span').textContent = local('EN', '中文')
  node('.go').title = local('在线试玩《末日列车》', 'Play Last Train in Chinese')
}
node('#language').addEventListener('click', () => {
  english = !english
  languages()
  update()
})
window.addEventListener('hashchange', () => {
  const i = giants.findIndex((g) => g.id === location.hash.slice(1))
  if (i >= 0) select(i)
})
languages()
select(current)
