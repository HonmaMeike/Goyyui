import { Batch, group, PI } from './scene.js'

// Small enamel reliefs. Local +Z faces the viewer, with the cord attached
// above the disk. The same geometry hangs inside and on both engine flanks.
const gold = 0xffc15d,
  light = 0xffefb7,
  white = 0xfffdf1
const hue = [0x94442c, 0x236389, 0x146e78, 0x24427d, 0x2a7084, 0x694e97, 0x934032, 0x763451]
function flower(b, n, spread, color, w) {
  for (let i = 0; i < n; i++) {
    const t = (i * PI * 2) / n
    b.ball(color, Math.sin(t) * spread, Math.cos(t) * spread, 0.13, w, 0.38, 0.09, -t)
  }
}
function star(b) {
  for (let i = 0; i < 5; i++) {
    const t = i * PI * 0.4
    b.tube(light, 0, 0, 0.138, Math.sin(t) * 0.67, Math.cos(t) * 0.67, 0.139, 0.337, 0)
  }
}
export function souvenir(parent, id, x, y, z, scale, rot = 0) {
  if (id === null) return
  const root = group(parent, x, y, z, scale),
    rim = new Batch(),
    mark = new Batch()
  root.rotation.y = rot
  rim.cyl(gold, 0, 0, 0, 0.925, 0.934, 0.131, 26, 0, 0, PI / 2)
  mark.cyl(hue[id >> 1], 0, 0, 0.079, 0.812, 0.818, 0.081, 28, 0, 0, PI / 2)
  rim.cyl(0xae5a2c, 0, 0.978, 0, 0.122, 0.122, 0.287, 10)
  rim.ball(light, 0, 1.08, 0, 0.191, 0.157, 0.133)
  for (const s of [-1, 1]) mark.ball(white, s * 0.702, 0, 0.13, 0.048, 0.048, 0.04)
  switch (id) {
    case 0:
      mark.cyl(white, 0, -0.077, 0.153, 0.47, 0.235, 0.46, 15)
      mark.cyl(gold, 0, -0.275, 0.153, 0.26, 0.26, 0.11, 15)
      for (const s of [-1, 1]) mark.tube(light, 0.126 * s, 0.26, 0.15, 0.076 * s, 0.484, 0.15, 0.038, 0.019)
      break
    case 1:
    case 15:
      mark.ball(id === 1 ? 0xffdda2 : 0xff8354, 0, 0.048, 0.169, 0.385, 0.436, 0.198)
      for (const s of [-1, 1]) mark.box(gold, 0, s * 0.369, 0.203, 0.556, 0.112, 0.163)
      mark.box(light, 0, 0, 0.367, 0.115, 0.545, 0.04)
      mark.box(gold, 0, -0.481, 0.22, 0.134, 0.198, 0.1)
      break
    case 2:
      for (let j = 0; j < 2; j++)
        for (let i = 0; i < 10; i++)
          mark.bar(
            j ? 0x8febff : white,
            -0.545 + i * 0.108,
            -0.065 - j * 0.23 + Math.sin(i * 0.68) * 0.136,
            0.16,
            -0.545 + (i + 1) * 0.108,
            -0.065 - j * 0.23 + Math.sin((i + 1) * 0.68) * 0.136,
            0.16,
            0.069,
          )
      mark.ball(light, 0.185, 0.261, 0.181, 0.207, 0.207, 0.084)
      break
    case 3:
      mark.tri(light, [-0.549, 0.212, 0.17], [0.521, 0.482, 0.17], [-0.229, -0.091, 0.191])
      mark.tri(white, [-0.181, -0.122, 0.18], [0.521, 0.482, 0.17], [0.141, -0.523, 0.17])
      mark.tri(0xff9a5c, [-0.219, -0.087, 0.165], [0.404, 0.379, 0.165], [-0.233, -0.42, 0.152])
      break
    case 4:
      mark.box(gold, -0.3, 0, 0.151, 0.078, 1.061, 0.07)
      mark.box(0x69daff, 0.06, 0.22, 0.152, 0.716, 0.438, 0.08)
      mark.box(0xff7861, 0.06, 0.107, 0.186, 0.716, 0.224, 0.08)
      break
    case 5:
    case 11:
      mark.ball(light, 0, 0.14, 0.15, 0.342, 0.342, 0.196)
      mark.cyl(gold, 0, -0.04, 0.156, 0.293, 0.476, 0.488, 12)
      mark.ball(white, 0, -0.395, 0.184, 0.128, 0.145, 0.092)
      break
    case 6:
      mark.ball(light, 0, -0.183, 0.156, 0.333, 0.244, 0.09)
      for (let i = 0; i < 4; i++)
        mark.ball(light, (i - 1.5) * 0.227, 0.464 - Math.abs(i - 1.5) * 0.148, 0.154, 0.097, 0.142, 0.08)
      break
    case 7:
      for (let n = 0; n < 4; n++) mark.box(gold, 0, 0, 0.143, 0.18, 1.128, 0.104, (n * PI) / 4)
      mark.cyl(light, 0, 0, 0.19, 0.427, 0.427, 0.081, 12, 0, 0, PI / 2)
      mark.cyl(0x654954, 0, 0, 0.25, 0.207, 0.207, 0.064, 12, 0, 0, PI / 2)
      break
    case 10:
      for (let i = -1; i <= 1; i++)
        mark.ball(white, i * 0.28, -Math.abs(i) * 0.138, 0.147, 0.292, 0.336, 0.13)
      break
    case 8:
      flower(mark, 6, 0.232, light, 0.166)
      mark.ball(gold, 0, 0, 0.224, 0.201, 0.201, 0.111)
      break
    case 9:
      mark.cyl(gold, 0, 0, 0.16, 0.55, 0.55, 0.121, 6, 0, 0, PI / 2)
      mark.cyl(light, 0, 0, 0.223, 0.348, 0.348, 0.09, 6, 0, 0, PI / 2)
      break
    case 12:
      mark.box(light, 0.157, 0.08, 0.157, 0.1, 0.699, 0.07)
      mark.box(light, 0.308, 0.389, 0.15, 0.368, 0.104, 0.073, 0.209)
      mark.ball(white, -0.073, -0.264, 0.162, 0.291, 0.221, 0.103, 0.33)
      break
    case 13:
      mark.cyl(0xe3564c, 0, -0.113, 0.22, 0.429, 0.43, 0.522, 12)
      for (const s of [-1, 1]) {
        mark.cyl(light, 0, -0.112 + s * 0.252, 0.221, 0.444, 0.444, 0.081, 13)
        mark.bar(gold, s * 0.36, 0.53, 0.19, -s * 0.13, 0.141, 0.201, 0.057)
      }
      break
    default:
      star(mark)
  }
  root.add(rim.build(), mark.build('light'))
  return root
}
