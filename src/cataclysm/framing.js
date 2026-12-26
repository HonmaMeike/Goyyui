import { Vector3 } from 'three'

// CSS stacks the sight above the fight in portrait and docks it to the
// left in landscape. The drift control can share that left column.
export function sightWindow(rect, aim, drift, width, height) {
  if (!aim?.width) return null
  const portrait = width <= height
  const left = portrait ? rect.left : aim.right
  const top = portrait ? aim.bottom : rect.top
  const right = rect.left + rect.width - (portrait ? 0 : 46)
  const bottom = drift?.width && (portrait || drift.right > left) ? drift.top : rect.top + rect.height
  const pad = Math.min(12, (bottom - top) * 0.13, (right - left) * 0.13)
  if (pad < 2) return null
  return {
    left: left + pad,
    right: right - pad,
    top: top + pad,
    bottom: bottom - pad,
    cx: rect.left + rect.width / 2,
    cy: rect.top + rect.height / 2,
    height,
  }
}

const eye = new Vector3()
// Each projected point bounds how far we can truck/pedestal the actual
// camera. At different depths the same world shift moves a different
// number of pixels. Dolly back only if the allowed intervals don't meet.
// The lens stays parallel, including when the view offset isn't centered.
export function frameSight(camera, sight, points, projected) {
  const { left, right, top, bottom, cx, cy, height } = sight
  if (projected.every(({ x, y }) => x >= left && x <= right && y >= top && y <= bottom)) return false
  let x0 = -Infinity,
    x1 = Infinity,
    y0 = -Infinity,
    y1 = Infinity
  for (const [i, { x, y }] of projected.entries()) {
    const d = -eye.copy(points[i]).applyMatrix4(camera.matrixWorldInverse).z
    if (d <= 0) return false
    x0 = Math.max(x0, (left - x) * d)
    x1 = Math.min(x1, (right - x) * d)
    y0 = Math.max(y0, (top - y) * d)
    y1 = Math.min(y1, (bottom - y) * d)
  }
  const dz = Math.max(0, (x0 - x1) / (right - left), (y0 - y1) / (bottom - top))
  const f = (height * camera.projectionMatrix.elements[5]) / 2
  const dx = Math.max(x0 + dz * (left - cx), Math.min(0, x1 + dz * (right - cx)))
  const dy = Math.max(y0 + dz * (top - cy), Math.min(0, y1 + dz * (bottom - cy)))
  camera.translateX(-dx / f)
  camera.translateY(dy / f)
  camera.translateZ(dz)
  camera.updateMatrixWorld()
  return true
}
