import { gear } from './gear.js'
// Head, glove and boot volumes are measured against the original sailor.
// The lower joint remains the point of contact for a walking foot, even
// for the shorter silhouettes with a heavier boot or longer coat.
const sizing = {
  //   jacket width, trunk height, head circumference, inseam, neck
  utility: [1.132, 1.095, 1.266, 0.68, -0.045],
  tech: [1.148, 1.093, 1.251, 0.71, -0.042],
  work: [1.146, 1.077, 1.229, 0.702, -0.036],
  radio: [1.139, 1.081, 1.217, 0.693, -0.04],
  winter: [1.12, 1.08, 1.192, 0.747, -0.037],
  royal: [1.091, 1.052, 1.158, 0.809, -0.029],
  officer: [1.109, 1.073, 1.191, 0.766, -0.043],
}
const individual = {
  0: [1.177, 1.08, 1.277, 0.645, -0.05],
  1: [1.191, 1.087, 1.291, 0.671, -0.052],
  2: [1.119, 1.063, 1.212, 0.717, -0.048],
  5: [1.111, 1.081, 1.174, 0.764, -0.049],
}
export function tailoring(id, j) {
  if (id === 12 || j.hem) return null
  const [width, height, head, leg, neck] = individual[id] || sizing[gear[id]]
  j.body.scale.set(width, height, width)
  j.neck.scale.set(head / width, head / height, head / width)
  for (const side of ['L', 'R']) {
    j['thigh' + side].scale.y = leg
    j['knee' + side].scale.y = 1.063
    j['boot' + side].scale.y = 0.918 / leg / 1.063
  }
  const sole = 0.295 * leg + 0.345 * leg * 1.063 + 0.315 * 0.918
  return { neck, drop: (0.955 - sole) * height }
}
