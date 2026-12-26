// Keep the three combat ranges in world units. Every rail, hazard and
// ground wave follows the same circle as the formation.
export const radius = 31.8
export const nose = 7.73
export const cruise = 8.27 / radius
export const sprint = 12.83 / radius

export function framing(width, height, top, bottom, pitch, zoom, wind = 0, overview = 0) {
  const reach = radius + 2.28
  const distance = radius * 2.33
  const s = Math.sin(pitch),
    c = Math.cos(pitch)
  const roof = 16.85 + 4.93 * wind
  const near = (-reach * s) / (distance - reach * c)
  const far = Math.max((reach * s + 1.2) / (distance + reach * c), (roof * c) / (distance + roof * s - 1.58))
  const widest = reach / Math.sqrt(distance ** 2 - (reach * c) ** 2)
  // In portrait the unused sky and foreground would otherwise swallow the
  // boss and crew. The tracking lens follows the near arc. The overhead
  // lens always fits the complete circle, with margin for the warning HUD.
  const portrait = Math.min(1, Math.max(0, (height / width - 1.18) / 0.81))
  const arc = 1 - portrait * (1 - overview) * (0.351 - 0.057 * wind)
  const span = Math.max(
    ((far - near) * 0.527 * height) / Math.max(0.41 * height, height - top - bottom),
    ((widest * 1.028 * height) / width) * arc,
  )
  return { distance, span: span * zoom, offset: (top - bottom) / height + (far + near) / 2 / (span * zoom) }
}

// Fit a real train, including both running boards, into the playable
// viewport. A portrait phone looks down the bridge so long trains use the
// available vertical space. Keep a little room for the sway of the AI cab.
export function parallelFrame(length, w, h, top, bottom, angle, pitch) {
  const x0 = length * 2.35 + 1.6,
    z0 = 10.2
  const s = Math.sin(angle),
    c = Math.cos(angle),
    sp = Math.sin(pitch),
    cp = Math.cos(pitch)
  const distance = Math.max(38, 2.36 * x0 + 10)
  let widest = 0,
    low = 0,
    high = 0
  for (const x of [-x0, x0])
    for (const z of [-z0, z0])
      for (const y of [-2.3, 2.8]) {
        const forward = s * x + c * z
        const depth = distance - forward * cp - y * sp
        widest = Math.max(widest, Math.abs(x * c - z * s) / depth)
        const at = (cp * y - sp * forward) / depth
        low = Math.min(at, low)
        high = Math.max(at, high)
      }
  const fraction = Math.max(0.25, (h - top - bottom) / h)
  const span = Math.max(0.16, (high - low) / 2 / fraction, (widest * h) / w) * 1.035
  return { span, distance, offset: (top - bottom) / h + (high + low) / 2 / span }
}
