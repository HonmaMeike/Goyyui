// The lead boot, the tilt of the head and the way the passenger offers
// an object all come from one pose. A mirrored stance has the same sole
// contact and the same balance as the original. Measurements in radians.
const looks = {
  //                  yaw   tilt   thigh (x,z)  knee(x,z)   boot(x,y)   roll  offset
  skip: [0.232, 0.085, -0.31, 0.25, 0.931, -0.455, -0.242, 0.18, -0.1, 0.048],
  march: [0.302, 0.032, -0.34, -0.07, 0.17, 0.031, 0.145, -0.17, 0.02, 0.042],
  atEase: [0.187, -0.039, -0.16, -0.18, 0.24, 0.033, -0.057, -0.22, 0.02, -0.061],
  offer: [0.237, -0.087, -0.22, 0.09, 0.4, -0.136, -0.122, -0.07, -0.03, 0.042],
  pivot: [0.314, 0.078, -0.073, 0.13, 0.42, -0.32, -0.205, 0.23, 0.08, -0.081],
  guard: [0.102, -0.024, -0.09, -0.127, 0.14, 0.034, -0.047, -0.24, 0.0, 0.003],
  dancing: [0.271, 0.107, -0.46, 0.152, 1.18, -0.51, -0.191, 0.15, 0.14, 0.053],
  formal: [0.124, 0.034, -0.11, 0.021, 0.13, -0.037, -0.012, -0.14, 0.0, 0.011],
}
// Signed, one per portrait. Positive means the leg at the viewer's left.
const positions = [
  1, -8, -3, 4, -5, 8, -4, -1, 2, -2, 7, -5, 0, -3, 1, -8, -7, 6, 4, -2, 1, -4, 5, 2, -3, 6, -6, -8, 4, 3, -7,
  -3, 4, -5, 7, -4, 1, -2, 5, 4, -1, 2, 3, -8, 4, -1, 5, -5, 7, -2, 3, -4, -5, 6, 7, -2, 5, -8, -7, 4, -7, 4,
  -8, 5, 1, -3, -4, 2, -4, 8, -2, 5, 4, -5, 1, -8, 2, -7, -5, 5,
]
const entries = Object.values(looks)
export const stances = positions.map((index) => {
  if (!index) return null
  const mirror = Math.sign(index)
  const [yaw, tilt, thigh, splay, knee, fold, ankle, pivot, roll, slide] = entries[Math.abs(index) - 1]
  return {
    mirror,
    yaw: yaw * mirror,
    tilt: tilt * mirror,
    thigh,
    splay,
    knee,
    fold,
    ankle,
    pivot,
    roll: roll * mirror,
    slide: slide * mirror,
  }
})

export function plant(j, pose, t) {
  const { mirror, thigh, splay, knee, fold, ankle, pivot } = pose
  for (const dir of [-1, 1]) {
    const side = dir === -1 ? 'L' : 'R'
    const lead = dir === -mirror
    const s = mirror * t
    // The support leg stays long, bent a little toward the centre of mass.
    j['thigh' + side].rotation.set(lead ? thigh * t : 0.067 * t, 0, lead ? splay * s : -0.071 * s)
    j['knee' + side].rotation.set(lead ? knee * t : 0, 0, lead ? fold * s : 0.012 * s)
    j['boot' + side].rotation.set(
      lead ? ankle * t : -0.067 * t,
      lead ? pivot * s : 0.146 * s,
      lead ? -(splay + fold) * s : 0.059 * s,
    )
  }
}
