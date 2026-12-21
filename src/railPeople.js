// Miniature models use the same head shapes and accessories as the new
// portraits. Dark lash lines and a glint keep faces legible from far above.
const dark = 0x262030,
  skin = 0xffce98,
  ivory = 0xfff2d3,
  scarlet = 0xe83534,
  cyan = 0x32d4e4
const sides = [-1, 1]
export function chibiHead(b, id) {
  const hair = { kite: 0x452a24, shield: 0xdddffe, salvo: 0xcb263a, station: 0x432838 }[id]
  const iris = { kite: 0xf28c12, shield: 0x1fbac8, salvo: 0xff6142, station: 0x775037 }[id]
  b.ball(hair, 0, 1.53, -0.147, 0.631, 0.628, 0.55)
  b.ball(skin, 0, 1.44, 0.063, 0.563, 0.509, 0.523)
  b.ball(hair, 0.01, 1.812, -0.035, 0.61, 0.41, 0.517)
  b.ball(hair, -0.235, 1.784, 0.352, 0.328, 0.169, 0.133, 0.49)
  b.ball(hair, 0.203, 1.783, 0.386, 0.261, 0.137, 0.129, -0.38)
  for (const s of sides) {
    b.ball(hair, 0.51 * s, 1.538, 0.075, 0.149, 0.38, 0.211, 0.11 * s)
    b.ball(skin, 0.533 * s, 1.38, 0.157, 0.088, 0.124, 0.092)
    b.ball(dark, 0.218 * s, 1.449, 0.53, 0.105, 0.147, 0.044, 0, s * 0.381)
    b.ball(iris, 0.224 * s, 1.413, 0.547, 0.093, 0.1, 0.047, 0, s * 0.381)
    b.ball(ivory, 0.204 * s, 1.502, 0.58, 0.041, 0.046, 0.026)
    b.ball(0xff906e, 0.317 * s, 1.288, 0.44, 0.072, 0.034, 0.031)
  }
  b.ball(0x9d4240, 0, 1.299, 0.565, 0.059, 0.046, 0.022)
  if (id === 'kite') {
    for (const s of sides) {
      b.ball(hair, s * 0.469, 1.371, -0.086, 0.222, 0.419, 0.377)
      b.ball(dark, s * 0.26, 1.959, 0.389, 0.25, 0.219, 0.087, 0, s * 0.24)
      b.ball(0xffa32d, s * 0.26, 1.97, 0.412, 0.192, 0.172, 0.11, 0, s * 0.24)
      b.ball(ivory, s * 0.25, 2.035, 0.505, 0.06, 0.021, 0.022)
    }
    b.bar(hair, -0.12, 2.131, 0, 0.074, 2.316, 0, 0.065)
    b.bar(hair, 0.074, 2.316, 0, 0.242, 2.288, 0, 0.051)
    for (let i = 0; i < 5; i++)
      b.ball(
        0xffc521,
        0.51 + 0.083 * Math.sin(i * 1.257),
        1.71 + 0.083 * Math.cos(i * 1.257),
        0.312,
        0.064,
        0.071,
        0.06,
      )
    b.ball(ivory, 0.51, 1.71, 0.364, 0.051, 0.056, 0.052)
  } else if (id === 'shield') {
    for (const s of sides) {
      b.ball(hair, s * 0.373, 2, -0.05, 0.14, 0.322, 0.265, -s * 0.75)
      b.bar(cyan, 0.041 * s, 1.589, 0.644, 0.44 * s, 1.589, 0.491, 0.049)
      b.bar(cyan, 0.041 * s, 1.269, 0.644, 0.44 * s, 1.269, 0.491, 0.049)
      b.bar(cyan, 0.44 * s, 1.269, 0.491, 0.44 * s, 1.589, 0.491, 0.054)
      b.bar(cyan, 0.041 * s, 1.269, 0.644, 0.041 * s, 1.589, 0.644, 0.054)
    }
    b.box(cyan, 0, 1.51, 0.64, 0.141, 0.058, 0.06)
  } else if (id === 'salvo') {
    b.ball(0x961e38, -0.351, 1.718, -0.72, 0.448, 0.769, 0.332, 0.56)
    for (const s of sides) {
      b.ball(scarlet, -0.13 + 0.205 * s, 2.142, -0.281, 0.227, 0.209, 0.198, -s * 0.3)
      b.ball(dark, 0.587 * s, 1.507, 0.049, 0.169, 0.303, 0.276)
      b.ball(scarlet, 0.691 * s, 1.535, 0.074, 0.084, 0.162, 0.169)
    }
    b.bar(dark, 0.569, 1.397, 0.189, 0.317, 1.21, 0.483, 0.064)
    b.ball(dark, 0.305, 1.212, 0.499, 0.09, 0.059, 0.078)
  } else {
    b.ball(0xff8a15, 0, 1.943, -0.006, 0.638, 0.31, 0.581)
    b.box(0xff8a15, 0, 1.817, 0.458, 0.879, 0.082, 0.55)
    b.box(ivory, 0, 2.006, 0.552, 0.285, 0.081, 0.071)
  }
  return b
}
