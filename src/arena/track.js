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
