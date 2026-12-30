// Handle gestures only inside the full exhibit. A cancelled pinch, or
// lifting one of two fingers, must not count as a tap to greet the crew.
export function turntable(view, canvas) {
  const fingers = new Map()
  let base,
    block = false
  const point = (e) => ({ x: e.clientX, y: e.clientY })
  const span = () => {
    const [a, b] = fingers.values()
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
  }
  const start = () => {
    const a = fingers.values().next().value
    base = a && {
      ...a,
      yaw: view.angle,
      zoom: view.zoom,
      offset: view.offset,
      pinch: fingers.size > 1 ? span() : 0,
    }
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (!view.exhibit || e.button !== 0 || fingers.size === 2) return
    if (!fingers.size) block = false
    fingers.set(e.pointerId, point(e))
    if (fingers.size > 1) block = true
    canvas.setPointerCapture(e.pointerId)
    start()
  })
  canvas.addEventListener('pointermove', (e) => {
    if (!fingers.has(e.pointerId)) return
    fingers.set(e.pointerId, point(e))
    if (base.pinch) {
      view.setScale((base.zoom * span()) / base.pinch)
      return
    }
    const dx = e.clientX - base.x,
      dy = e.clientY - base.y
    if (!block && Math.hypot(dx, dy) < 5) return
    block = true
    const h = Math.max(1, canvas.clientHeight)
    view.angle = base.yaw + (dx * 2 * Math.PI) / Math.min(canvas.clientWidth, h * 1.47)
    if (view.zoom > 1) view.offset = base.offset + (dy * (view.camera.top - view.camera.bottom)) / h
    view.compose()
  })
  const end = (e) => {
    if (!fingers.delete(e.pointerId)) return
    if (e.type === 'pointercancel') block = true
    start()
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(event, end)
  canvas.addEventListener('click', (e) => {
    if (!block || !e.detail || !view.exhibit) return
    block = false
    e.preventDefault()
    e.stopPropagation()
  })
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!view.exhibit || e.ctrlKey || e.metaKey || !e.deltaY) return
      e.preventDefault()
      view.setScale(view.zoom * (e.deltaY < 0 ? 1.113 : 0.899))
    },
    { passive: false },
  )
  return () => {
    fingers.clear()
    base = undefined
    block = false
  }
}
