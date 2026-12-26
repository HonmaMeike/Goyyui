import * as T from 'three'
import * as old from 'rail-then/arena/models.js'
import * as now from 'rail-now/arena/models.js'
import { armament as oldGun } from 'rail-then/fleetModels.js'
import { armament as newGun } from 'rail-now/fleetModels.js'
import { rivalCar as oldRival, interceptor as oldSmall } from 'rail-then/huntModels.js'
import { rivalCar as newRival, interceptor as newSmall } from 'rail-now/huntModels.js'
import { heads, types, combat, support } from 'rail-now/arena/catalog.js'
import { types as prevTypes, combat as prevCombat, support as prevSupport } from 'rail-then/arena/catalog.js'
import { gunIds, weapons } from 'rail-now/fleetCatalog.js'
import { rivals, targetTypes } from 'rail-now/huntData.js'
import { rivals as prevRivals } from 'rail-then/huntData.js'
import { soundOf, frequency, voiceKey } from 'rail-then/arena/pcm.js'
import { EffectDeck, createMaster } from 'rail-now/effectDeck.js'
import { updateStock, detachStock, releaseStock } from 'rail-now/foundry.js'
import cues from '../../assets/effects/cues.json' with { type: 'json' }
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s))
const controls = $$('.listen')
const num = (i) => ('0' + i).slice(-2)
const currentCars = [...combat, ...support]
const oldCars = [...prevCombat, ...prevSupport]
const groups = [
  heads.map((h, k) => ({ name: h.name, subtitle: types[k].name, k })),
  currentCars.map((c) => ({
    name: c.name,
    subtitle: c.allowed ? weapons[c.allowed[0]].name : c.module,
    gun: c.allowed?.[0],
    id: c.id,
  })),
  gunIds.map((gun) => ({
    name: weapons[gun].name,
    subtitle: combat.find((c) => c.allowed.includes(gun))?.name || '车载武器',
    gun,
  })),
  [
    ...rivals.map((r, j) => ({ name: r.name, subtitle: r.subtitle, j, id: r.id })),
    ...Object.entries(targetTypes)
      .filter(([k]) => k !== 'drive')
      .map(([id, [name]]) => ({
        name,
        subtitle: ['drone', 'bug'].includes(id) ? '机群单位' : '功能车厢',
        id,
      })),
  ],
]
const tabs = ['车头', '车厢', '炮塔', '敌方']
const stage = $('#stage'),
  canvas = $('canvas'),
  frames = $$('.frame')
const mini = matchMedia('(max-width:700px) and (orientation:portrait), (max-width:447px)')
// Both views share a renderer and one world-space scale. Only the art assets differ.
let renderer,
  pairs = [],
  dirty = true,
  scheduled = false,
  stamp = 0,
  elapsed = 0,
  miles = 0,
  tour = false,
  sel = [0, 0, 0, 0],
  tab = 0,
  item,
  ratio = 1,
  aim = 0.54,
  tilt = 0.305,
  layout = [],
  pane = [0, 0],
  generation = 0,
  active = -1,
  sequence = false,
  ctx,
  master,
  deck,
  bus,
  started = 0,
  length = 0,
  sources = [],
  wind = -1,
  phase = 'full',
  phaseButton = $('#phase')
let stopTimer = null,
  lost = false
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const access = [$('#prev'), $('#next')]
function request() {
  if (!scheduled && !document.hidden && !lost) {
    scheduled = true
    requestAnimationFrame(draw)
  }
}
function layoutNow() {
  stage.classList.toggle('mini', mini.matches)
  const b = stage.getBoundingClientRect()
  pane = [Math.round(b.width), Math.round(b.height)]
  renderer.setPixelRatio(Math.min(devicePixelRatio * 1.15, 2.25, 2100 / b.width, 2000 / b.height))
  renderer.setSize(...pane, false)
  layout = frames.map((el) => {
    const r = el.getBoundingClientRect()
    return [r.left - b.left, b.bottom - r.bottom, r.width, r.height].map(Math.round)
  })
  dirty = true
  request()
}
function make(n) {
  const scene = new T.Scene(),
    root = new T.Group()
  const camera = new T.OrthographicCamera(-5, 5, 5, -5, 0.15, 180)
  const lights = [
    [0xffe7c6, 2.32, [6, 9, 5]],
    [0x98dcff, 3.18, [-4, 7, -6]],
    [0xffb579, 1.72, [-6, 3, 5]],
  ]
  for (const [color, power, xyz] of lights) {
    let light = new T.DirectionalLight(color, power)
    light.position.set(...xyz)
    scene.add(light)
  }
  scene.add(new T.HemisphereLight(0xfffaff, 0x869dc3, 1.43), root)
  const library = n ? now : old
  let head, gun, foe
  if (!tab) {
    head = library.locomotive(root, item.k)
    head.index = item.k
    head.pivot.rotation.z = 0.07
    head.yaw.rotation.y = -0.076
  } else if (tab === 1) {
    let car = (n ? currentCars : oldCars).find((c) => c.id === item.id)
    if (!car) throw Error('Missing model ' + item.id)
    gun = library.carriage(root, car, item.gun)
  } else if (tab === 2) {
    gun = (n ? newGun : oldGun)(root, item.gun, 0, 0, 0, 1, 1, 0, 1)
  } else if (item.id === 'drone' || item.id === 'bug') {
    ;(n ? newSmall : oldSmall)(root, item.id === 'drone')
  } else {
    foe = (n ? newRival : oldRival)(
      root,
      (n ? rivals : prevRivals)[item.j ?? 0],
      item.j == null ? item.id : 'drive',
    )
    if (foe.weapon?.yaw) foe.weapon.yaw.rotation.y = -0.15
  }
  if (gun) {
    gun.yaw.rotation.y = 0
    gun.pitch.rotation.z = 0.075
  }
  camera.position.set(11, 6, 21)
  camera.lookAt(0, 1, 0)
  camera.updateMatrixWorld()
  root.updateMatrixWorld(true)
  if (n) updateStock(scene, camera, 32000, elapsed, miles, 'sharp')
  root.updateMatrixWorld(true)
  const xyz = [],
    pt = new T.Vector3()
  root.traverseVisible((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return
    const pos = o.geometry.attributes.position
    for (let j = 0; j < pos.count; j++) {
      pt.fromBufferAttribute(pos, j).applyMatrix4(o.matrixWorld)
      xyz.push(pt.x, pt.y, pt.z)
    }
  })
  if (!xyz.length) throw Error('Missing geometry for ' + item.name)
  return { scene, root, camera, library, head, gun, n, points: new Float32Array(xyz) }
}
// Fit visible vertices from both versions to the same units per pixel.
function fit() {
  let span = 0
  for (let p of pairs) {
    const cam = p.camera,
      c = Math.cos(tilt),
      s = Math.sin(tilt)
    cam.position.set(32 * Math.sin(aim) * c, 32 * s, 32 * Math.cos(aim) * c)
    cam.lookAt(0, 0, 0)
    cam.updateMatrixWorld()
    const m = cam.matrixWorldInverse.elements,
      q = p.points
    let x1 = Infinity,
      y1 = Infinity,
      x2 = -Infinity,
      y2 = -Infinity
    for (let i = 0; i < q.length; i += 3) {
      const x = q[i] * m[0] + q[i + 1] * m[4] + q[i + 2] * m[8],
        y = q[i] * m[1] + q[i + 1] * m[5] + q[i + 2] * m[9]
      x1 = Math.min(x, x1)
      x2 = Math.max(x, x2)
      y1 = Math.min(y, y1)
      y2 = Math.max(y, y2)
    }
    p.center = [(x2 + x1) / 2, (y2 + y1) / 2]
    const [, , w, h] = layout[p.n]
    span = Math.max(span, (x2 - x1) / Math.max(1, w), (y2 - y1) / Math.max(1, h))
  }
  for (let p of pairs) {
    const [cx, cy] = p.center
    const [, , w, h] = layout[p.n]
    const unit = (0.56 * span) / ratio
    const cam = p.camera
    cam.left = cx - unit * w
    cam.right = cx + unit * w
    cam.top = cy + unit * h
    cam.bottom = cy - unit * h
    cam.updateProjectionMatrix()
  }
  dirty = false
}
function pose(p, age) {
  const armed = active === p.n && age >= 0
  const fired = armed && wind >= 0 ? age - wind : -100
  const kick = fired >= 0 ? Math.max(0, 1 - fired / 0.28) : 0
  const charge = armed && wind >= 0 ? Math.max(0, Math.min(1, age * 5, (1.2 - fired) * 2.2)) : 0
  if (p.head) p.library.flexMain(p.head, elapsed, charge, kick * 0.428)
  if (p.gun) p.gun.kick.position.x = -kick * 0.26
  if (p.n) updateStock(p.scene, p.camera, 32000, elapsed, miles, 'sharp')
}
function draw(time) {
  scheduled = false
  if (!layout.length || !pairs.length || document.hidden || lost) return
  if ((tour || active !== -1) && !dirty && time - stamp < 25) {
    request()
    return
  }
  const dt = clamp((time - stamp) / 1000, 0, 0.08)
  stamp = time
  if (dirty) fit()
  const age = active < 0 ? -1 : ctx.currentTime - started
  if (tour || active >= 0) {
    elapsed += dt
    if (tour && tab === 2) {
      aim += dt * 0.58
      dirty = true
    }
    if (tour || (!item.gun && tab === 1)) miles += dt * 3.6
    if (active >= 0) controls[active].style.setProperty('--frac', clamp(age / length, 0, 1))
  }
  renderer.setScissorTest(false)
  renderer.clear(true, true, true)
  renderer.setScissorTest(true)
  for (const p of pairs) {
    pose(p, age)
    renderer.setViewport(...layout[p.n])
    renderer.setScissor(...layout[p.n])
    renderer.render(p.scene, p.camera)
  }
  if (tour || active >= 0) request()
}
function unload() {
  for (const p of pairs) {
    p.root.removeFromParent()
    detachStock(p.root)
    releaseStock(p.scene)
  }
  pairs = []
}
function label() {
  return !tab
    ? { full: '主炮', wind: '蓄力', launch: '开火', impact: '命中' }[phase]
    : item.gun
      ? '试射'
      : tab === 1
        ? '轮轨'
        : '击破'
}
function labels() {
  for (const [i, button] of controls.entries()) {
    const hot = i === active
    button.querySelector('span').textContent = hot ? '停止试听' : (i ? '新版' : '旧版') + label()
    button.classList.toggle('playing', hot)
    if (!hot) button.style.removeProperty('--frac')
  }
  $('#sequence span').textContent = sequence ? '停止对照' : '依次试听'
  $('#sequence').classList.toggle('playing', sequence)
  $('#sequence').setAttribute('aria-label', sequence ? '停止对照' : '依次试听两个版本')
}
function pick(i) {
  stop()
  unload()
  miles = 0
  elapsed = 1.11
  const k = (i + groups[tab].length) % groups[tab].length
  sel[tab] = k
  item = groups[tab][k]
  $('#items').selectedIndex = k
  $('#model').textContent = item.name
  $('#section').textContent = item.subtitle
  phaseButton.hidden = !!tab
  phaseButton.style.display = tab ? 'none' : 'inline-flex'
  $('#counter').textContent = num(k + 1) + ' / ' + num(groups[tab].length)
  $('#run').textContent = tab === 2 ? '转动' : '行驶'
  for (const [j, but] of $$('#strip button').entries()) but.setAttribute('aria-pressed', j === k)
  const ctrl = $$('#strip button')[k]
  const bar = $('#strip')
  bar.scrollLeft = ctrl.offsetLeft - bar.offsetLeft + ctrl.offsetWidth / 2 - bar.clientWidth / 2
  pairs = [make(0), make(1)]
  labels()
  dirty = true
  request()
}
function tabTo(n) {
  tab = n
  for (const [i, b] of $$('#tabs button').entries()) b.setAttribute('aria-pressed', i === n)
  $('#items').innerHTML = groups[tab]
    .map((it, i) => '<option value="' + i + '">' + num(i + 1) + '　' + it.name + '</option>')
    .join('')
  $('#strip').innerHTML = groups[tab]
    .map(
      (it, i) =>
        '<button type="button" data-sel="' +
        i +
        '"><small>' +
        num(i + 1) +
        '</small>' +
        it.name +
        '</button>',
    )
    .join('')
  pick(sel[n])
}

function oldNote(key, at, level = 1) {
  const data = soundOf(...key)
  const src = ctx.createBufferSource()
  const sample = ctx.createBuffer(1, data.length, frequency)
  sample.getChannelData(0).set(data)
  src.buffer = sample
  const v = ctx.createGain()
  v.gain.value = level
  src.connect(v).connect(bus)
  src.onended = () => {
    src.disconnect()
    v.disconnect()
    sources = sources.filter((s) => s !== src)
  }
  sources.push(src)
  src.start(started + at)
  length = Math.max(length, at + sample.duration)
}
function stop() {
  generation++
  sequence = false
  active = -1
  clearTimeout(stopTimer)
  for (const src of sources)
    try {
      src.stop()
    } catch {}
  sources = []
  deck?.stop()
  labels()
  request()
}
async function trigger(n, auto = false) {
  const prior = active
  stop()
  if (n === prior && !auto) return
  const token = generation
  try {
    if (!ctx) {
      ctx = new AudioContext()
      master = createMaster(ctx)
      bus = ctx.createGain()
      bus.connect(master)
      deck = new EffectDeck(ctx, bus)
      adjust()
    }
    await ctx.resume()
    if (token !== generation) return
    const shot = !!item.gun
    const k = item.k
    const loop = tab === 1 && !shot
    const stages = !tab
      ? phase === 'full'
        ? ['wind', 'launch', 'impact']
        : [phase]
      : shot
        ? ['turret']
        : loop
          ? ['rail']
          : ['destroy']
    const match = {
      wind: 'wind' + k,
      launch: 'launch' + k,
      impact: k ? 'strike' + k : 'impact0',
      turret: 'gun-' + item.gun,
      rail: 'rail',
      destroy: 'destroy',
    }
    const profile = (n ? types : prevTypes)[k ?? 0]
    const timing =
      phase === 'full' ? { wind: 0, launch: profile.wind, impact: profile.wind + profile.travel } : {}
    const keys = stages.map((s) => match[s])
    if (n || auto) {
      await deck.prepare(keys)
      if (token !== generation) return
      if (keys.some((key) => !deck.buffers.has(cues.timings[key][0])))
        throw Error('无法解码 MP3，请换用新版浏览器。')
    }
    active = n
    sequence = auto
    length = 0
    wind =
      tab === 0
        ? phase === 'full'
          ? profile.wind
          : phase === 'launch'
            ? 0
            : phase === 'wind'
              ? profile.wind + 0.8
              : -1
        : shot
          ? 0
          : -1
    started = ctx.currentTime + 0.021
    for (const cue of stages) {
      const t = timing[cue] ?? 0
      const id = match[cue]
      if (!n) {
        const key = loop ? ['rail', 0] : voiceKey(cue, k ?? 0, 0, item.gun || '')
        oldNote(key, t)
      } else if (loop) {
        deck.drive(17)
        length = 4
      } else {
        if (!deck.play(id, { pitch: 1, delay: t + 0.021, audition: true })) throw Error('缺少音效 ' + id)
        length = Math.max(length, t + cues.timings[id][2] / cues.rate)
      }
    }
    labels()
    request()
    stopTimer = setTimeout(
      () => {
        if (token !== generation) return
        if (!n && auto) {
          stop()
          trigger(1, true)
        } else stop()
      },
      length * 1000 + (auto && !n ? 300 : 85),
    )
  } catch (e) {
    stop()
    console.error(e)
    alert('试听失败。' + e.message)
  }
}
function adjust() {
  if (bus) bus.gain.setTargetAtTime(Number($('#volume').value) / 100, ctx.currentTime, 0.012)
}
function rotate(x, y) {
  aim = x
  tilt = clamp(y, -0.18, 1.23)
  dirty = true
  request()
}
function zoom(value) {
  ratio = clamp(value, 0.65, 2.5)
  dirty = true
  request()
}
function change() {
  pick(Number($('#items').value))
}
function bind() {
  for (const [i, label] of tabs.entries()) {
    const b = document.createElement('button')
    b.innerHTML = label + '<small>' + num(groups[i].length) + '</small>'
    b.onclick = () => tabTo(i)
    $('#tabs').appendChild(b)
  }
  $('#strip').onclick = (e) => {
    const b = e.target.closest('button')
    if (b) pick(Number(b.dataset.sel))
  }
  $('#items').onchange = change
  $('#prev').onclick = () => pick(sel[tab] - 1)
  $('#next').onclick = () => pick(sel[tab] + 1)
  $('#volume').oninput = adjust
  phaseButton.onchange = () => {
    phase = phaseButton.value
    stop()
  }
  controls.forEach((b, i) => (b.onclick = () => trigger(i)))
  $('#sequence').onclick = () => (sequence ? stop() : trigger(0, true))
  $('#run').onclick = () => {
    tour = !tour
    $('#run').setAttribute('aria-pressed', String(tour))
    request()
  }
  $('#reset').onclick = () => {
    ratio = 1
    rotate(0.54, 0.305)
  }
  $('#side').onclick = () => {
    ratio = 1
    rotate(0, 0.065)
  }
  $('#zoomIn').onclick = () => zoom(ratio * 1.16)
  $('#zoomOut').onclick = () => zoom(ratio / 1.16)
  $('#info').onclick = () => {
    stop()
    $('#about').showModal()
  }
  $('#done').onclick = () => $('#about').close()
  addEventListener('keydown', (e) => {
    if (
      $('#about').open ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      e.repeat ||
      ['INPUT', 'SELECT'].includes(e.target.tagName)
    )
      return
    const actions = {
      a: controls[0],
      b: controls[1],
      arrowleft: access[0],
      arrowright: access[1],
      ' ': $('#sequence'),
      z: $('#reset'),
    }
    if (e.key === 'Escape') {
      stop()
      return
    }
    if (e.key === ' ' && e.target.localName === 'button') return
    const el = actions[e.key.toLowerCase()]
    if (el) {
      e.preventDefault()
      el.click()
    }
  })
  const pointers = new Map()
  const gap = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, [e.clientX, e.clientY])
  }
  canvas.onpointermove = (e) => {
    const p = pointers.get(e.pointerId)
    if (!p) return
    const g = pointers.size === 2 ? gap() : 0
    pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (g > 4) zoom((ratio * gap()) / g)
    else if (pointers.size === 1) rotate(aim - (e.clientX - p[0]) * 0.011, tilt + (e.clientY - p[1]) * 0.008)
  }
  canvas.onpointercancel =
    canvas.onpointerup =
    canvas.onlostpointercapture =
      (e) => pointers.delete(e.pointerId)
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault()
      zoom(ratio * Math.exp(-e.deltaY * 0.001))
    },
    { passive: false },
  )
  canvas.addEventListener('webglcontextlost', (e) => {
    lost = true
    e.preventDefault()
    stop()
    $('#failure').hidden = false
  })
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false
    $('#failure').hidden = true
    layoutNow()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop()
      pointers.clear()
    } else {
      layoutNow()
      request()
    }
  })
  addEventListener('blur', stop)
  addEventListener('pagehide', stop)
  addEventListener('resize', layoutNow)
  new ResizeObserver(layoutNow).observe(stage)
}
try {
  renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true })
  renderer.autoClear = false
  renderer.setClearColor(0, 0)
  bind()
  tabTo(0)
  layoutNow()
} catch (e) {
  console.error(e)
  $('#failure').hidden = false
}
