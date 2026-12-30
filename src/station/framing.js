import { Vector3, Spherical } from 'three'

import { portraitMark } from './portrait.js'
import { clearance } from '../figure/clearance.js'
// Position, look-at point and vertical FOV. A portrait phone has its own
// composition so a vertical crop never bisects the captain or the barrel.
const wide = [
  null,
  [7.52, 3.66, 5.62, 0.5, 2.42, 0.04, 37.5],
  [5.78, 6.68, 4.42, 0.39, 4.05, 0.07, 35],
  [4.04, 2.21, 8.02, 0.7, 1.51, 3.19, 32.5],
  [-2.38, 4.48, 8.95, -5.76, 2.005, 0.0, 37],
  [...portraitMark.lens, ...portraitMark.target, 35.65],
]
const phone = [
  null,
  [9.58, 4.51, 3.84, 1.23, 2.31, 0.06, 53],
  [7.52, 6.45, 3.01, 0.53, 3.88, 0.1, 49],
  [6.55, 3.01, 10.09, 0.69, 1.61, 3.13, 52],
  [-1.87, 4.22, 10.11, -5.15, 2.05, 0.0, 58],
  [...portraitMark.lens, ...portraitMark.target, 40.5],
]
const polar = new Spherical(),
  target = new Vector3()
const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export function postcard(camera, slot, heading, pitch, zoom, shift, guest) {
  const blend = clamp((1.33 - camera.aspect) / 0.85, 0, 1)
  const value = (i) => wide[slot][i] * (1 - blend) + phone[slot][i] * blend
  target.set(value(3) + shift, value(4), value(5))
  camera.position.set(value(0) + shift, value(1), value(2))
  polar.setFromVector3(camera.position.sub(target))
  if (slot === 5) target.y += Math.min(0.635, Math.max(0, zoom - 1) * 0.68)
  else polar.theta -= heading
  polar.phi = clamp(polar.phi - pitch, 0.51, 1.566)
  camera.position.setFromSpherical(polar).add(target)
  let span = Math.tan((value(6) * Math.PI) / 360) * Math.max(1, 0.46 / camera.aspect)
  if (slot === 5 && clearance[guest]) {
    // Fit once per guest, not per animation frame. The camera stays steady
    // during a wave or turn and releases the extra margin for face zoom.
    const [width, height] = clearance[guest]
    const room = Math.max(width / camera.aspect, height) * 0.001045
    const close = clamp((zoom - 1) / 0.93, 0, 1)
    span += Math.max(0, room - span) * (1 - close * close * (3 - 2 * close))
  }
  camera.fov = (2 * Math.atan(span) * 180) / Math.PI
  camera.zoom = zoom
  camera.lookAt(target)
  camera.updateProjectionMatrix()
}
// Preserve one accelerating shot if the browser would skip from rest
// straight to the track cut. The next frame catches up with wall time.
export function departureTime(rendered, elapsed) {
  return rendered < 0.52 && elapsed > 1.12 ? 1.12 : elapsed
}
