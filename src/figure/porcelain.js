import { CanvasTexture, Color, SRGBColorSpace } from 'three'
import { looks } from '../fleetLooks.js'

// A single facial transfer sits on the continuous cheek mesh. Pack the
// alternate eyelids and painted lips in the margins once, then address
// them by uniform while blinking, speaking and receiving a gift.
export function faceMap(id, colors) {
  const plain = id === undefined
  const n = id ?? 12
  const c = document.createElement('canvas')
  c.width = c.height = plain ? 768 : 1024
  const ctx = c.getContext('2d')
  const deep = looks[n].flags.includes('deep')
  const tone = [24, 45, 59].includes(n) ? '#f1ad89' : deep ? '#bf7354' : '#ffdfcf'
  ctx.fillStyle = tone
  ctx.fillRect(0, 0, c.width, c.height)
  ctx.save()
  ctx.scale(3.84, 3.84)
  paint(ctx, n, colors, deep)
  ctx.restore()
  if (!plain) {
    for (let i = 0; i < 2; i++) {
      ctx.save()
      ctx.translate(768, 256 * i)
      ctx.scale(2.56, 2.56)
      ctx.translate(0, 42)
      airbrush(ctx, 55, 33, 32, 18, deep ? '#e95343' : '#ff7b79')
      draw(
        ctx,
        i
          ? 'M16 18 Q40 -23 65 6 Q72 9 78 3 Q76 15 65 13 Q39 -10 16 18'
          : 'M16 3 Q43 27 67 3 Q72 5 77 1 Q76 8 69 10 Q39 32 16 3',
        '#372032',
      )
      if (n === 25 || n === 53) coalDust(ctx, n)
      if (i) draw(ctx, 'M60 6 Q67 3 70 -4 Q72 3 66 9', '#30192c')
      else draw(ctx, 'M59 9 Q71 14 75 18 L61 15', '#35203a')
      ctx.restore()
    }
    for (let i = 0; i < 4; i++) {
      ctx.save()
      ctx.translate(i * 256, 768)
      ctx.scale(2.56, 2.56)
      ctx.translate(50, 6)
      mouth(ctx, ['open', 'o', 'quiet', 'grin'][i])
      ctx.restore()
    }
  }
  const map = new CanvasTexture(c)
  map.colorSpace = SRGBColorSpace
  return map
}

function mouth(c, type) {
  const ink = '#943443'
  if (type === 'reed') {
    oval(c, 0, 43, 6.3, 3.8, '#884349')
    oval(c, 0.1, 42.6, 3.9, 1.8, '#4e2632')
    oval(c, -1, 46.1, 1.77, 0.74, '#ffb195')
  } else if (type === 'laugh') {
    draw(
      c,
      'M-19 36 C-19 29 -7 31 0 31 C9 31 20 29 19 36 C17 48 10 55 0 56 C-10 55 -17 49 -19 36',
      gradient(c.createLinearGradient(0, 31, 0, 56), '#712136', '#e56366'),
    )
    draw(c, 'M-13 48 Q0 39 13 48 Q0 61 -13 48', '#ff9a89')
    draw(c, 'M-16 33 Q0 30 16 33 Q16 37 13 38 Q-1 39 -14 38 Q-16 37 -16 33', '#fff9ed')
  } else if (type === 'cat') {
    draw(c, 'M-17 39 Q-9 50 -1 41 Q0 39 1 41 Q10 50 17 39 Q16 53 0 43 Q-14 53 -17 39', ink)
  } else if (type === 'grin') {
    draw(c, 'M-19 39 Q-2 35 18 38 C16 59 -14 59 -19 39', ink)
    draw(c, 'M-17 40 Q-2 38 16 39 Q0 63 -17 40', '#fffaf0')
  } else if (type === 'open') {
    draw(
      c,
      'M-15 37 C-16 33 10 32 15 36 C17 53 4 60 -4 57 Q-16 51 -15 37',
      gradient(c.createLinearGradient(0, 35, 0, 57), '#7b263d', '#d6525c', '#f98580'),
    )
    draw(c, 'M-11 49 Q-2 41 11 48 Q1 65 -11 49', '#ff9795')
    draw(c, 'M-11 35 Q-6 40 -1 35', '#fff7e8')
  } else if (type === 'o') {
    oval(c, 0, 44, 6.6, 8.1, ink)
    oval(c, 0, 48, 4.6, 3.1, '#ff8e85')
  } else if (type === 'quiet') {
    draw(c, 'M-6 45 Q0 42 6 45 Q0 44 -6 46', '#994737')
  } else {
    draw(c, 'M-14 43 Q-4 51 13 43 C13 49 -7 52 -14 43', '#aa4742')
    draw(c, 'M-11 46 Q-1 51 10 46 Q2 53 -11 46', '#f48873')
    oval(c, -1.5, 50, 5.25, 1.86, '#fff1dd9f')
  }
}
function resting(id) {
  if ([2, 11, 73].includes(id)) return 'cat'
  if (id === 59 || id === 73) return 'reed'
  if ([13, 17, 25, 43, 49, 53, 67, 69, 75].includes(id)) return 'laugh'
  if (id === 9) return 'open'
  if ([8, 19, 31, 51, 76].includes(id)) return 'grin'
  if (
    [
      0, 1, 3, 4, 6, 7, 10, 13, 14, 15, 16, 17, 18, 20, 21, 22, 23, 24, 26, 28, 29, 30, 32, 33, 34, 35, 36,
      37, 38, 40, 41, 42, 44, 45, 46, 47, 48, 49, 50, 52, 53, 54, 56, 57, 58, 60, 61, 63, 64, 65, 66, 68, 70,
      71, 72, 74, 77, 78, 79,
    ].includes(id)
  )
    return 'open'
  return 'smile'
}
function oval(c, x, y, rx, ry, color, rotation = 0) {
  c.fillStyle = color
  c.beginPath()
  c.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2)
  c.fill()
}
function gradient(g, ...stops) {
  for (let i = 0; i < stops.length; i++) g.addColorStop(i / (stops.length - 1), stops[i])
  return g
}
function draw(c, curve, color) {
  c.fillStyle = color
  c.fill(new Path2D(curve))
}
function airbrush(c, x, y, w, h, color) {
  c.save()
  c.translate(x, y)
  c.scale(w, h)
  c.fillStyle = gradient(c.createRadialGradient(0, 0, 0, 0, 0, 1), color + '8e', color + '56', color + '00')
  c.fillRect(-1, -1, 2, 2)
  c.restore()
}
function ocean(c, s, id) {
  const hsl = new Color(looks[id].iris).getHSL({}, SRGBColorSpace)
  const h = hsl.h,
    turn = h > 0.47 && h < 0.67 ? -0.052 : h > 0.8 || h < 0.19 ? 0.057 : 0.029
  const hue = (u, l, sat) => '#' + new Color().setHSL(h + u * turn, sat, l, SRGBColorSpace).getHexString()
  const palette =
    id === 12
      ? ['#191631', '#313576', '#3745a1', '#416ed0', '#73dafa']
      : [
          '#211728',
          hue(-0.48, 0.265, 0.56),
          hue(-0.22, 0.359, 0.78),
          hue(0.2, 0.508, 0.9),
          hue(0.9, 0.722, 0.97),
        ]

  c.save()
  c.translate(41.55, 9.3)
  c.scale(s, 1)
  oval(
    c,
    0,
    0,
    17.65,
    20.75,
    gradient(c.createLinearGradient(0, -17, 0, 19), '#251736', palette[1], palette[2], palette[3]),
  )
  oval(c, 0, 0.8, 16.42, 19.4, gradient(c.createLinearGradient(0, -15, 0, 20), ...palette))
  oval(c, 0, 0.6, 6.6, 8.46, gradient(c.createLinearGradient(0, -9, 0, 8), '#211326', palette[1], palette[2]))
  draw(c, 'M-16 1 C-13 -22 13 -25 16 1 Q8 -11 -16 1', '#16143396')
  c.save()
  c.beginPath()
  c.ellipse(0, 0.8, 16.3, 19.31, 0, 0, Math.PI * 2)
  c.clip()
  for (let i = -6; i <= 6; i++) {
    c.save()
    c.rotate(0.22 * i)
    draw(
      c,
      'M-1 19 L-.6 ' + (10 + Math.sin(i * 4) * 1.8) + ' L2 20 Z',
      i % 2 ? palette[4] + '6a' : hue(0.55, 0.92, 0.89) + '4b',
    )
    c.restore()
  }
  airbrush(c, 0.5, 14.5, 15.3, 9.5, palette[4])
  oval(c, 0.2, 15.8, 10.6, 6.7, hue(0.92, 0.77, 0.94))
  oval(c, -0.4, 17.6, 7.2, 5.7, hue(1, 0.88, 0.97))
  c.restore()
  // A large soft reflection from the studio window, and the pinpoints in
  // the actual enamel. The highlights remain on the same side in both eyes.
  airbrush(c, -4.5, -8.7, 8.6, 7.7, '#a1bbfa')
  for (let i = 0; i < 10; i++) {
    const a = -1.18 + i * 0.24
    const r = 11.7 + Math.cos(i * 3) * 1.38
    oval(
      c,
      Math.sin(a) * r,
      Math.cos(a) * r,
      0.32 + (i % 3) * 0.166,
      0.52 + 0.8 * (i % 2),
      palette[4] + 'a6',
      -a,
    )
  }
  oval(c, -4.75, -9.38, 4.36, 4.38, '#eff4ff')
  oval(c, -5.54, -10.6, 2.68, 2.24, '#ffffff')
  oval(c, 1.44, -9.7, 1.49, 1.53, '#fffbea')
  oval(c, 9.58, -5.25, 2.34, 2.4, '#bacbff94')
  oval(c, -11.3, 1.3, 2.1, 2.67, '#7dd8ff43', -0.27)
  oval(c, -13, -1.09, 1.24, 1.16, '#ecfaff')
  oval(c, -10.5, 11.4, 1.93, 1.97, '#fffbf1')
  oval(c, 10.8, 6.2, 1.64, 1.57, '#fff')
  oval(c, 8.35, 4.5, 0.74, 0.79, '#fff')
  oval(c, 3.2, 14.4, 2.62, 1.47, '#fff5eac7', -0.33)
  draw(c, 'M8 9 Q11 8.7 11 5.9 Q11 8.6 14 9 Q11 9 11 12 Q11 9 8 9', '#fffef7')
  c.restore()
}

function coalDust(c, id) {
  const scale = id === 25 ? 1 : 0.74
  for (let j = 0; j < 20; j++) {
    const x = 51 + scale * (15 * Math.sin(j * 6.74) + 5 * Math.cos(j * 1.631))
    const y = 31 + scale * (9 * Math.cos(j * 4.58) - 0.532 * (x - 51))
    if (y < 54)
      oval(
        c,
        x,
        y,
        scale * (1 + (j % 4) * 0.48),
        scale * (1 + (j % 7) * 0.27),
        j % 3 ? '#73412d9e' : '#352632cd',
        j * 3.85,
      )
  }
}
function portraitEye(c, side, id, colors, deep) {
  c.save()
  c.scale(side, 1)
  airbrush(c, 55, 33, 32, 18, deep ? '#ed5f45' : '#ff7b79')
  airbrush(c, 52, 9, 34, 22, '#dd5546')
  airbrush(c, 40, -9, 35, 18, '#da8b83')
  for (let i = 0; i < 4; i++) oval(c, 50 + i * 4.12, 34.5 + Math.cos(i * 1.2), 0.81, 4.22, '#e76c6955', -0.4)
  const strong =
    looks[id].flags.includes('beard') ||
    [1, 4, 8, 17, 19, 21, 25, 29, 31, 35, 41, 43, 45, 49, 53, 65, 67, 70].includes(id)
  if (id === 2 || id === 35 || id === 51) {
    for (const [x, y] of [
      [12, 25],
      [21, 32],
      [18, 19],
      [26, 26],
    ])
      oval(c, x, y, 0.94, 0.86, '#9e5144')
  }
  if (strong) {
    c.save()
    c.translate(0, 9)
    c.rotate(-0.128)
    draw(
      c,
      'M21 -43 Q34 -62 58 -44 Q40 -48 22 -37Z',
      '#' + new Color(colors?.hair ?? looks[id].hair).lerp(new Color(0x281635), 0.47).getHexString(),
    )
    c.restore()
  }
  const brow = 'M24 -45 C30 -55 47 -54 57 -45 Q47 -50 28 -44 Q21 -42 24 -45'
  if (!strong)
    draw(c, brow, gradient(c.createLinearGradient(0, -55, 0, -43), '#2e1f43', '#725590', '#442e58'))
  c.translate(42, 8)
  const angle = strong ? -0.095 : ((id % 7) - 3) * 0.016
  c.rotate(angle)
  c.scale(strong ? 0.981 : 1, strong ? 0.912 : id === 12 ? 1 : 1 + ((id % 5) - 2) * 0.031)
  c.translate(-42, -8)
  draw(c, 'M20 -14 Q32 -33 57 -22 Q35 -30 20 -14', '#b7756b')
  const white = 'M19 7 C20 -15 54 -21 66 1 Q70 22 51 27 Q21 34 19 7Z'
  draw(c, white, gradient(c.createLinearGradient(0, -12, 0, 24), '#887082', '#e4ced7', '#f8e8ea', '#fffdfa'))
  c.save()
  c.clip(new Path2D(white))
  ocean(c, side, id)
  c.restore()
  draw(
    c,
    'M16 4 Q20 -14 41 -16 Q56 -18 65 -9 Q67 -7 73 -9 Q72 -4 69 -3 Q66 -1 76 3 C67 7 70 15 59 23 C67 6 58 -9 47 -10 C34 -15 22 -6 16 4',
    '#29162d',
  )
  draw(
    c,
    'M19 -5 C29 -17 46 -19 60 -12 Q50 -24 53 -22 Q61 -18 64 -11 Q60 -12 70 -18 Q69 -14 65 -10 L64 -8 C50 -13 41 -19 19 -5',
    '#41243a',
  )
  draw(c, 'M22 -7 Q35 -20 54 -13 Q34 -17 22 -7', '#846175')
  draw(c, 'M58 24 L65 19 Q63 22 58 24', '#954752')
  c.restore()
}

function paint(c, id, colors, deep) {
  c.save()
  c.translate(100, 100)
  if (id === 4) {
    draw(c, 'M35 41 Q39 34 55 32 L50 38 L66 32 L60 37 Q66 37 49 43 L51 45 L43 46 L44 43 L35 46', '#6e462eab')
    for (let j = -4; j <= 4; j++) oval(c, 7.23 * j, 61 - Math.abs(j), 0.85, 2.63, '#6444309d', j * 0.057)
  }
  if (id === 25 || id === 53) {
    c.save()
    c.scale(-1, 1)
    coalDust(c, id)
    c.restore()
  }
  if (id === 31) draw(c, 'M-64 36 L-31 46 L-58 24 L-48 53 L-45 20 L-54 42Z', '#edba5f')
  if (id === 79) {
    for (const s of [-1, 1]) {
      oval(c, s * 7.1, -41, 1.74, 4.9, '#ba1a35', s * 0.855)
      oval(c, s * 12, -36, 1.51, 2.01, '#d05134')
    }
    draw(c, 'M0 -53 Q-7 -44 0 -37 Q7 -44 0 -53 M0 -36 Q-5 -29 0 -26 Q5 -29 0 -36', '#c11828')
    oval(c, -1, -45, 1.14, 1.16, '#fff4de')
  }
  portraitEye(c, 1, id, colors, deep)
  portraitEye(c, -1, id, colors, deep)
  airbrush(c, 0, 24, 7, 5, deep ? '#d86053' : '#ff9782')
  oval(c, -0.77, 21.41, 0.99, 1.04, '#fff7ed')
  mouth(c, resting(id))
  c.restore()
}
