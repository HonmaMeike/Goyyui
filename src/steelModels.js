// Loadout-specific accessories are layered on the common Blender rig.
import { PI } from './scene.js'
const black = 0x172432,
  steel = 0x475975,
  white = 0xe6e3cb,
  bronze = 0xf3a548
const sides = [-1, 1]
export function fittedTrim(b, l, rig, id) {
  if (!rig) return
  const { route, parts } = rig
  const light = [white, 0xffb534, 0x68dafa, 0xff5746][route]
  for (const j of sides) {
    if (route) {
      b.box(black, -0.17, 0.01, j * 0.703, 0.95, 0.52, 0.17, -0.14)
      l.box(light, -0.14, 0.14, j * 0.8, 0.72, 0.12, 0.05, -0.14)
    }
    if (parts & 1) b.cyl(bronze, -0.63, -0.08, j * 0.65, 0.22, 0.22, 0.53, 8, 0, 0, PI / 2)
    if (parts & 2) b.box(white, 0.62, -0.13, j * 0.34, 0.53, 0.09, 0.21)
    if (parts & 4) l.box(0x9efeac, -0.11, 0.61, j * 0.34, 0.45, 0.11, 0.14)
    if (parts & 8) l.cyl(0xc391ff, -0.73, 0.19, j * 0.36, 0.13, 0.13, 0.72)
  }
  if (id === 'burst' && route === 1) {
    for (let i = 0; i < 6; i++) {
      const y = Math.sin((i * PI) / 3) * 0.51,
        z = Math.cos((i * PI) / 3) * 0.51
      b.tube(black, 1.06, y, z, 2.29, y, z, 0.105, 0.113)
      l.tube(light, 2.26, y, z, 2.33, y, z, 0.082, 0.085)
    }
  } else if (id === 'burst' && route === 2) {
    b.tube(steel, 1.6, 0, 0, 2.62, 0, 0, 0.36, 0.21)
    l.tube(light, 2.54, 0, 0, 2.64, 0, 0, 0.25, 0.25)
  } else if (id === 'burst' && route === 3) {
    for (const j of sides) b.box(light, 1.03, 0, j * 0.57, 1.03, 0.46, 0.33)
  }
}
