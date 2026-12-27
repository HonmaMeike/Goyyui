// Render the actual rolling stock. The two sight nodes follow the same
// articulated hierarchy that the train aims at on the third and fifth leg.
import * as T from 'three'
import { fitStock, updateStock, detachStock, releaseStock } from '../../src/foundry.js'
import { giants } from '../../src/cataclysm/catalog.js'
import { poseGiant } from '../../src/cataclysm/motion.js'

const { PI, max, min, sin, cos } = Math
const clamp = (x, low, high) => max(low, min(high, x))
const yaw0 = [0.38, 0.49, 0.2, 0.37, 0.42, 0.28]
const elevation = [0.29, 0.25, 0.31, 0.28, 0.31, 0.21]
const v = (x, y, z) => new T.Vector3(x, y, z)
const position = (yaw, pitch) => v(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch))
const marks = [...document.querySelectorAll('.spot')]
const wires = [...document.querySelectorAll('#wires path')]

// Separate the targets when the orbit brings the wing and jaw into
// alignment. The line ends at the mesh even if the badge has to move.
function project(pair, width, height) {
  const pad = width < 440 ? 25 : 32
  // Keep the full hit areas clear of the hull plate, tools and roar key,
  // even at the high and low ends of the drag orbit.
  const margin = height < 380 ? 79 : 88
  const xy = pair.map(({ x, y }) => [clamp(x, pad, width - pad), clamp(y, margin, height - margin)])
  if (Math.hypot(xy[0][0] - xy[1][0], xy[0][1] - xy[1][1]) < 58) {
    const middle = clamp((xy[0][0] + xy[1][0]) * 0.5, pad + 33, width - pad - 33)
    const swap = xy[0][0] > xy[1][0] ? -1 : 1
    xy[0][0] = middle - 33 * swap
    xy[1][0] = middle + 33 * swap
  }
  for (const [i, [x, y]] of xy.entries()) {
    marks[i].style.left = x.toFixed(1) + 'px'
    marks[i].style.top = y.toFixed(1) + 'px'
    const tip = pair[i]
    const line = Math.hypot(tip.x - x, tip.y - y) > 23
    wires[i].setAttribute('d', line ? 'M' + x + ' ' + y + 'L' + tip.x + ' ' + tip.y : '')
  }
}

export function fallback(scene) {
  const image = scene.querySelector('img')
  scene.querySelector('canvas').hidden = true
  document.getElementById('tools').hidden = true
  document.getElementById('prompt').hidden = true
  image.hidden = false
  const layout = () => {
    const w = scene.clientWidth,
      h = scene.clientHeight
    project(
      [
        { x: w * 0.25, y: h * 0.41 },
        { x: w * 0.76, y: h * 0.58 },
      ],
      w,
      h,
    )
  }
  new ResizeObserver(layout).observe(scene)
  return {
    display: layout,
    recenter: layout,
    strike: () => {},
    cut: (i) => (image.style.opacity = i < 0 ? 1 : 0.72),
  }
}

export function model(el, controls, lost) {
  const canvas = el.querySelector('canvas')
  if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return fallback(el)
  const render = new T.WebGLRenderer({ canvas, alpha: true, antialias: true })
  render.setPixelRatio(min(window.devicePixelRatio, 2))
  const camera = new T.PerspectiveCamera(29, 1, 0.2, 190)
  const scene = new T.Scene()
  scene.add(new T.HemisphereLight(0xfff2d6, 0xc5bacf, 1.58))
  const lamp = (color, level, x, y, z) => {
    const l = new T.DirectionalLight(color, level)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  lamp(0xffecd2, 2.7, 4, 6, 3)
  lamp(0xcbd9ff, 1.81, -5, 2, 2)
  const rim = lamp(0xffcf92, 4.28, 1, 4, -6)
  lamp(0xff9a5c, 1.18, 2, -2, 4)
  const arc = new T.PointLight(0xff9d55, 0, 13, 2)
  scene.add(arc)
  const sprays = Array.from({ length: 32 }, (_, i) => {
    const geometry = new T.OctahedronGeometry(0.08 + 0.065 * sin(134 * i), 0)
    const material = new T.MeshBasicMaterial({
      color: i % 3 === 0 ? 0xffe8b1 : i % 3 === 1 ? 0xf76531 : 0xe4c6ff,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.visible = false
    scene.add(mesh)
    return { mesh, velocity: v() }
  })
  let width = 0,
    height = 0,
    rig = null,
    id = -1,
    scar = 0,
    t = 0,
    yaw,
    pitch,
    spin = 0,
    charge = -1,
    attack = 0,
    fire = -1,
    extent,
    at
  let frame = 0,
    prev = 0,
    home = 0,
    offline = false
  const radius = v()
  const origin = v()
  function size() {
    width = max(el.clientWidth, 1)
    height = max(el.clientHeight, 1)
    render.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    request()
  }
  function display(k) {
    if (offline) return
    if (rig) {
      detachStock(rig.frame)
      scene.remove(rig.frame)
    }
    id = k
    rig = fitStock(scene, 'giant-' + giants[k].id, 13)
    rim.color.set(giants[k].glow)
    scar = 0
    charge = fire = -1
    t = 0.75
    yaw = yaw0[k]
    pitch = elevation[k]
    spin = 0
    poseGiant(rig.joints, k, t, { scar }, 1, 0, 0, 0)
    camera.position.set(1, 6, 24)
    camera.lookAt(0, 0, 0)
    updateStock(scene, camera, 600, t, 0, 'sharp')
    rig.frame.updateMatrixWorld(true)
    const bounds = new T.Box3()
    rig.frame.traverseVisible((o) => {
      if (o.isMesh) bounds.union(new T.Box3().setFromObject(o, true))
    })
    const center = bounds.getCenter(v())
    at = center
    const points = []
    // Sample the vertices once per selection. Camera fitting stays stable
    // during the gait, an attack and a simulated detachment.
    rig.frame.traverseVisible((o) => {
      if (!o.isMesh) return
      const a = o.geometry.getAttribute('position')
      for (let i = 0; i < a.count; i += 3) {
        points.push(v().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).sub(center))
      }
    })
    const q = new T.Quaternion().setFromEuler(new T.Euler(-pitch, yaw, 0, 'YXZ')).invert()
    const plane = new T.Box3()
    for (const point of points) plane.expandByPoint(point.applyQuaternion(q))
    extent = plane.getSize(v())
    const offset = plane.getCenter(v())
    center.add(offset.applyQuaternion(q.invert()))
    radius.copy(bounds.getSize(v()))
    home = controls.still ? 0 : 0.45
    request()
  }
  function recenter() {
    yaw = yaw0[id]
    pitch = elevation[id]
    spin = 0
    request()
  }
  function cut(part) {
    const value = part < 0 ? 0 : 1 << part
    if (rig && value && scar !== value && !controls.still) {
      const sight = part ? rig.joints.SightB : rig.joints.SightA
      sight.getWorldPosition(origin)
      arc.position.copy(origin)
      for (const [i, p] of sprays.entries()) {
        const speed = 1.3 + ((i * 71) % 27) * 0.28
        p.velocity.set(cos(i * 2.4) * speed, sin(i * 2.4) * speed + 3.25, 1.1 + ((i * 29) % 51) * 0.077)
      }
      fire = 0
    } else fire = -1
    scar = value
    charge = -1
    request()
  }
  function strike(index) {
    if (controls.still) return
    attack = index
    charge = 0
    request()
  }
  const finger = { id: null, x: 0, y: 0 }
  const stop = (e) => {
    if (finger.id === e.pointerId) finger.id = null
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (finger.id !== null || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    finger.id = e.pointerId
    finger.x = e.clientX
    finger.y = e.clientY
    spin = 0
  })
  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerId !== finger.id) return
    spin = clamp(((finger.x - e.clientX) * 4) / width, -0.23, 0.23)
    yaw += spin
    pitch = clamp(pitch + ((e.clientY - finger.y) * 3) / height, -1.05, 1.32)
    finger.x = e.clientX
    finger.y = e.clientY
    request()
  })
  for (const event of ['lostpointercapture', 'pointerup', 'pointercancel'])
    canvas.addEventListener(event, stop)
  canvas.addEventListener('keydown', (e) => {
    const dirs = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }
    if (e.key === ' ') {
      e.preventDefault()
      document.getElementById('pauseView').click()
      return
    }
    if (!Object.hasOwn(dirs, e.key)) return
    e.preventDefault()
    const [dx, dy] = dirs[e.key]
    yaw += 0.22 * dx
    pitch = clamp(pitch + 0.15 * dy, -1.05, 1.32)
    spin = 0
    request()
  })
  function request() {
    if (!frame && !document.hidden && !offline) frame = requestAnimationFrame(paint)
  }
  const opts = new ResizeObserver(size)
  opts.observe(el)
  function paint(now) {
    frame = 0
    if (!rig || offline || document.hidden) return
    const dt = controls.still ? 0 : min((now - (prev || now)) / 1000, 0.06)
    if (now - prev < 32 && !controls.still && finger.id === null) {
      request()
      return
    }
    prev = now
    t += dt
    if (controls.still) {
      charge = fire = -1
      home = spin = 0
    }
    if (!!dt && finger.id === null) {
      yaw += spin * dt * 5
      spin *= Math.exp(-8 * dt)
    }
    if (charge >= 0) charge = charge + dt < 1.57 ? charge + dt : -1
    if (fire >= 0) fire = fire + dt < 0.88 ? fire + dt : -1
    home = max(0, home - dt)
    const power = charge < 0 ? 0 : sin((charge * PI) / 1.57)
    const hit = fire < 0 ? 0 : max(0, 1 - fire / 0.25)
    const hurt = fire < 0 ? 0 : max(0, 0.85 - fire)
    const state = { scar, attack, e: { mark: charge >= 0 }, phase: 1, stun: hurt, stance: 0.85 }
    poseGiant(rig.joints, id, t, state, 1, power, 0, hit)
    rig.pressure = 0.24 + 0.66 * power + hit * 0.85
    const hover = id === 1 || id === 5
    rig.frame.position.y = (hover ? 0.19 : 0.045) * sin(t * 1.78)
    const f = (0.5 * height) / Math.tan((29 * PI) / 360)
    const space = max(1, height - 108)
    const correction =
      1 +
      min(
        0.27,
        Math.abs(sin(yaw - yaw0[id])) * max(0, radius.z / extent.x - 1) * 0.53 +
          Math.abs(sin(pitch - elevation[id])) * 0.24,
      )
    const d = max(extent.x / (width * 0.85), extent.y / (space * 0.95)) * f * correction + extent.z * 0.24
    const r = position(yaw + home * home * 0.65, pitch).multiplyScalar(max(14, d) * (1 + home * home * 0.36))
    camera.position.copy(at).add(r)
    camera.lookAt(at)
    arc.intensity = hit * 103
    for (const { mesh, velocity } of sprays) {
      mesh.visible = fire >= 0
      if (!mesh.visible) continue
      mesh.position.copy(origin).addScaledVector(velocity, fire)
      mesh.position.y -= 5.2 * fire * fire
      mesh.scale.setScalar(1 - (fire / 0.88) ** 2)
      mesh.rotation.x = t * 13 + velocity.x
    }
    updateStock(scene, camera, height, t, t * 2, 'sharp')
    render.render(scene, camera)
    const sights = [rig.joints.SightA, rig.joints.SightB].map((node) => {
      const p = node.getWorldPosition(v()).project(camera)
      return { x: (width * (1 + p.x)) / 2, y: (height * (1 - p.y)) / 2 }
    })
    project(sights, width, height)
    if (!controls.still) request()
  }
  canvas.addEventListener('webglcontextlost', () => {
    offline = true
    cancelAnimationFrame(frame)
    opts.disconnect()
    if (rig) detachStock(rig.frame)
    releaseStock(scene)
    lost(fallback(el))
  })
  document.addEventListener('visibilitychange', () => {
    prev = 0
    request()
  })
  size()
  return { display, recenter, strike, cut, request }
}
