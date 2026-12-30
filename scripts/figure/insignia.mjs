import {
  mantlePattern,
  bambooCape,
  officerCape,
  guardCape,
  skirtPattern,
  stageSkirt,
} from './outfitCeremony.mjs'
import { seam, bead, steps, sides, tau } from './outfitTailor.mjs'
import { gilt, pearl, honey, rouge } from './finery.mjs'

// Embroider continuous paths on the actual pleated surfaces. The patterns
// are described in millimetres on a paper template, then conformed to the
// changing circumference. Raised couching follows the fabric around bends.
function embroider(g, id, skirt) {
  const guard = id === 22 || id === 71
  const cut = id === 73 ? bambooCape : guard ? guardCape : officerCape
  const fn = skirt ? skirtPattern(stageSkirt) : mantlePattern(cut)
  function at(x, y, lift = 1.26) {
    const t = skirt ? 0.39 + y / 109 : 0.457 + y / ((1.49 - cut.base) * 300)
    const width = skirt
      ? tau * (131 - 60 * t)
      : (tau - 2 * (cut.from ?? 1.988)) * (cut.width * 300 - (cut.width - 0.177) * 300 * t ** 1.457)
    return fn(0.5 + x / width, t, lift / 300)
  }
  function path(fn, r = 2, c = gilt, n = 23, loop = false) {
    const pts = steps(n + (loop ? 0 : 1), (t) => at(...fn(loop ? (t * (n - 1)) / n : t)))
    seam(g, c, pts, r / 300, n, c === gilt || c === honey ? 'gold' : 'pearl', loop, 6)
  }
  function line(x, y, X, Y, r = 2, c = gilt) {
    path(
      (t) => [x + (X - x) * t, y + (Y - y) * t],
      r,
      c,
      Math.max(4, Math.ceil(Math.hypot(x - X, y - Y) / 6)),
    )
  }
  function oval(x, y, a, b = a, c = gilt, w = 2.05) {
    path(
      (t) => [x + a * Math.cos(t * tau), y + b * Math.sin(t * tau)],
      w,
      c,
      Math.max(17, Math.round((a + b) * 0.52)),
      true,
    )
  }
  function jewel(x, y, r = 3, c = pearl) {
    bead(g, c, at(x, y, 1), r / 300, r / 300, r / 300, c === gilt ? 'gold' : 'pearl', 8, 4)
  }
  function sparkle(x, y, s, c = gilt) {
    line(x, y - s, x, y + s, 1.77, c)
    line(x - s * 0.72, y, x + s * 0.72, y, 1.77, c)
    jewel(x, y, s * 0.34, c)
  }
  return { path, line, oval, jewel, sparkle }
}
function cape(body, id) {
  const { path, line, oval, jewel, sparkle } = embroider(body, id, false)
  const silk = 0xffedab,
    frost = 0x8fdcf2
  if (id === 73) {
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const x = s * (50 - j * 7),
          y = -64 + j * 29
        line(x, y, x - 6 * s, y + 27, 2.3, honey)
        line(x - 3 * s, y, x + 3 * s, y, 1.5, pearl)
        line(x - 4 * s, y + 19, x - 23 * s, y + 32, 2.4, honey)
        line(x - 4 * s, y + 19, x + 12 * s, y + 39, 1.8, 0xc1d981)
      }
    }
    oval(0, 14, 20, 20, gilt)
    sparkle(0, 14, 10, pearl)
  } else if (id === 5) {
    // Night watch lantern and its beams.
    oval(0, 30, 13, 14)
    for (const s of sides) {
      line(0, 23, s * 31, 10, 3.5)
      line(s * 23, 8, s * 17, -28, 3)
      line(s * 24, -28, 0, -32, 3)
      line(s * 33, 0, s * 54, 6, 1.4, silk)
      line(s * 33, -13, s * 51, -22, 1.4, silk)
      sparkle(s * 47, 31, 9)
    }
    sparkle(0, -8, 15, silk)
    jewel(0, -45, 4)
  } else if (id === 15) {
    oval(0, 0, 47, 47, gilt, 1.8)
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12,
        x = Math.cos(a),
        y = Math.sin(a)
      line(x * 41, y * 41, x * 49, y * 49, 1.71, silk)
    }
    for (const s of sides) {
      line(s * 11, -s * 4, -s * 20, -s * 37, 2.3)
      line(s * 11, -s * 4, s * 20, s * 37, 2.3)
      sparkle(s * 69, 0, 10)
    }
    line(-15, -28, 15, 28, 2, frost)
    jewel(0, 0, 6)
  } else if (id === 27) {
    // A toothed boiler regulator with a red index embroidered on the face.
    oval(0, 4, 39, 39, honey, 3.76)
    oval(0, 4, 28, 28, pearl, 1.8)
    for (let k = 0; k < 12; k++) {
      const a = (k * tau) / 12,
        x = Math.cos(a),
        y = Math.sin(a)
      line(x * 39, y * 39 + 4, x * 47, y * 47 + 4, 3.8)
    }
    line(-5, -2, 14, 21, 3.2, 0xff684b)
    jewel(0, 4, 6, gilt)
    for (const s of sides) line(s * 26, -51, 0, -64, 2.3)
  } else if (id === 57) {
    const red = 0x8a322c
    for (const s of sides) {
      line(-s * 14, -31, s * 28, 35, 3.5, red)
      jewel(s * 28, 35, 6.5, red)
      for (const y of [-27, -43]) line(0, y - 13, s * 61, y + 17, 3.8, red)
      sparkle(s * 45, 11, 8, pearl)
    }
    oval(0, 4, 38, 39, red, 1.84)
  } else if (id === 59) {
    // The five stave lines taper into the folds. No notes or melody.
    for (let j = -2; j <= 2; j++)
      path((t) => [(t - 0.5) * 165, 11 * Math.sin((t - 0.5) * 4.9) + j * 10], 1.13, 0xd1d7f1, 34)
    path(
      (t) => {
        const a = 1.46 + t * 2.51 * Math.PI,
          r = 7 + t * 25
        return [4 + Math.cos(a) * r, -8 + Math.sin(a) * r]
      },
      3.26,
      gilt,
      38,
    )
    path((t) => [-23 + 34 * Math.sin(2.2 * t), 12 + 46 * t], 3, gilt, 18)
    line(5, 57, 6, -49, 2.6, honey)
    oval(-4, -48, 10, 8)
    jewel(-13, -46, 4, gilt)
    sparkle(-39, 39, 10)
    sparkle(51, -37, 8)
  } else if (id === 62) {
    for (const s of sides) {
      line(0, -26, s * 32, 39, 2.7)
      line(0, -26, -s * 11, -47, 2.2, honey)
      jewel(s * 32, 39, 4)
      path((t) => [s * (12 + 43 * Math.sin(t * 1.75)), -54 + 84 * t], 1.7, honey)
      for (let j = 0; j < 6; j++) {
        const t = 0.2 + j * 0.14,
          x = s * (12 + 43 * Math.sin(t * 1.75)),
          y = -54 + 84 * t
        line(x, y, x + 12 * s, y + 11, 3.08)
      }
    }
    sparkle(0, 28, 12, pearl)
  } else if (id === 22) {
    for (let k = 0; k < 6; k++) {
      const a = (k * tau) / 6,
        x = Math.sin(a),
        y = Math.cos(a)
      line(0, -13, 52 * x, 52 * y - 13, 2.6, frost)
      for (const s of sides) line(32 * x, 32 * y - 13, 42 * x + 14 * s * y, 42 * y - 14 * s * x - 13, 2, gilt)
    }
    oval(0, -13, 18, 18, gilt)
  } else if (id === 71) {
    oval(0, -19, 26, 26, gilt, 2.4)
    sparkle(0, -19, 19, 0x67bbda)
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const y = -24 - j * 9
        path((t) => [s * (32 + t * (55 - j * 7)), y + 24 * t * t], 2.33, gilt, 16)
      }
      jewel(61 * s, -67, 4, 0x67bbda)
    }
  }
}
function border(body, id) {
  const { path, line, oval, jewel, sparkle } = embroider(body, id, true)
  for (const s of sides) {
    path((t) => [s * t * 157, -17 - 8 * Math.sin(t * 2 * Math.PI)], 1.36, gilt, 37)
    for (let i = 0; i < 3; i++) {
      const x = s * (30 + 54 * i),
        y = i % 2 ? 11 : 0
      if (id === 56) {
        path(
          (t) => [x + Math.cos(t * tau * 2) * (3 + t * 12), y + Math.sin(t * tau * 2) * (3 + t * 12)],
          1.93,
          0xffb287,
          31,
        )
        line(x, y - 11, x + s * 15, y - 21, 1.8)
        jewel(x, y, 4, rouge)
      } else if (id === 61) {
        const r = i % 2 ? 9 : 11
        for (const d of sides) {
          line(x, y + 1.4 * r, x + r * d, y, 1.67, i % 2 ? pearl : gilt)
          line(x, y - 1.4 * r, x + r * d, y, 1.67, i % 2 ? pearl : gilt)
        }
        jewel(x, y, 4)
      } else if (id === 63) {
        if (i % 2) {
          path((t) => [x + Math.cos(t * 4.62 + 0.82) * 16, y + Math.sin(t * 4.62 + 0.82) * 16], 2, pearl)
          path((t) => [x + 10 - Math.sin(t * 3.14) * 12, y + 12 - 24 * t], 2, pearl)
        } else sparkle(x, y, 11, pearl)
      } else if (id === 58) {
        sparkle(x, y, 10)
        oval(x, y, 12, 13, pearl, 1.34)
      } else {
        line(x - 13, y - 12, x, y + 12)
        line(x + 13, y - 12, x, y + 12)
        oval(x, y, 12, 12, pearl, 1.4)
      }
    }
  }
}
export function livery(body, id) {
  if ([5, 15, 22, 27, 57, 59, 62, 71, 73].includes(id)) cape(body, id)
  if ([56, 58, 60, 61, 63].includes(id)) border(body, id)
}
