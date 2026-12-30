import * as T from 'three'

// Reuse CPU data across the yard, inspection window and battle. GPU objects
// live and die with their own WebGL renderer. No image downloads or probes.
let skyPixels, steelPixels
function windows(w, h) {
  if (skyPixels) return skyPixels
  // Prefilter the shed's long windows, skylights, gantry apertures and brass-toned floor.
  const d = new Uint16Array(w * h * 4),
    f = T.DataUtils.toHalfFloat
  const sat = (x) => Math.min(1, Math.max(0, x))
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const az = ((i + 0.5) / w - 0.5) * Math.PI * 2,
        el = ((j + 0.5) / h - 0.5) * Math.PI
      const x = Math.cos(az) * Math.cos(el),
        y = Math.sin(el),
        z = Math.sin(az) * Math.cos(el)
      const rgb = [0.022, 0.027, 0.057]
      const add = (c, t) => {
        for (let k = 0; k < 3; k++) rgb[k] += c[k] * t
      }
      const vault = [0.52, 0.76, 1.38],
        dusk = [1, 0.37, 0.105],
        lamp = [1, 0.69, 0.33]
      const slit = (v, s, f = 0.018) => sat((s - Math.abs(v)) / f + 0.5)
      add(vault, 0.125 * sat(y * 2 + 0.4))
      add(dusk, 0.062 * (1 - sat((y + 0.2) * 3)))
      const a = x / Math.max(Math.abs(z), 0.01),
        p = y / Math.max(Math.abs(z), 0.01)
      const band = Math.abs(((a + 120) % 0.32) - 0.16) > 0.019
      if (z < 0) {
        add(dusk, slit(p - 0.27, 0.29) * slit(a + 0.23, 2.95) * (0.42 + (band ? 1 : 0)) * 2)
        add(lamp, slit(p - 0.25, 0.032) * slit(a - 0.2, 2.58) * 5.1)
        add(vault, slit(p - 1.21, 0.234) * slit(a + 0.4, 3.42) * 3.7)
      } else {
        add(vault, slit(p - 0.6, 0.198) * slit(a + 0.48, 1.81) * (0.18 + (band ? 1 : 0)) * 2.2)
        add(dusk, slit(p + 0.16, 0.054) * slit(a + 0.56, 3.65) * 2.18)
        add(lamp, slit(p - 0.19, 0.067) * slit(a - 0.12, 0.52) * 7.3)
      }
      if (y > 0.05) {
        const w = z / y,
          v = x / y
        add(vault, slit(w - 0.2, 0.26) * slit(v + 0.42, 2.48) * 3.7)
        add(lamp, slit(w + 0.62, 0.064) * slit(v - 0.18, 2.2) * 6.8)
      }
      if (x > 0.3) {
        add(vault, slit(z / x - 0.38, 0.132) * slit(y / x - 0.43, 0.66) * 1.62)
        add(lamp, slit(z / x + 0.43, 0.172) * slit(y / x - 0.42, 0.42) * 2.15)
      } else if (x < -0.32) {
        add(dusk, slit(z / x - 0.28, 0.62) * slit(y + 0.025, 0.115) * 5.67)
      }
      const k = (j * w + i) * 4
      for (let q = 0; q < 3; q++) d[k + q] = f(rgb[q])
      d[k + 3] = f(1)
    }
  skyPixels = d
  return d
}
export function studio(renderer) {
  const w = 512,
    h = 256
  const tex = new T.DataTexture(windows(w, h), w, h, T.RGBAFormat, T.HalfFloatType)
  tex.mapping = T.EquirectangularReflectionMapping
  tex.colorSpace = T.LinearSRGBColorSpace
  tex.needsUpdate = true
  const pm = new T.PMREMGenerator(renderer)
  try {
    return pm.fromEquirectangular(tex)
  } finally {
    tex.dispose()
    pm.dispose()
  }
}
// R is broad panel variation, G is fine brushed grain, B is scratches.
function grain(w) {
  if (steelPixels) return steelPixels
  const data = new Uint8ClampedArray(w * w * 4)
  let state = 953
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  function fbm(k, spread) {
    const a = Float32Array.from({ length: k * k }, () => random() * 2 - 1)
    const v = (x, y) => a[(x % k) + (y % k) * k]
    for (let y = 0; y < w; y++)
      for (let x = 0; x < w; x++) {
        const u = (x * k) / w,
          z = (y * k) / w,
          i = Math.floor(u),
          j = Math.floor(z)
        let sx = u - i,
          sy = z - j
        sx = sx * sx * (3 - 2 * sx)
        sy = sy * sy * (3 - 2 * sy)
        data[(x + y * w) * 4] +=
          spread *
          ((v(i, j) * (1 - sx) + v(i + 1, j) * sx) * (1 - sy) +
            (v(i, j + 1) * (1 - sx) + v(i + 1, j + 1) * sx) * sy)
      }
  }
  for (let i = 0; i < data.length; i += 4) {
    data[i] = 117 + random() * 22
    data[i + 1] = random() * 255
    data[i + 3] = 255
  }
  for (let j = 2; j <= 128; j *= 2) fbm(j, 43 * Math.pow(2 / j, 0.31))
  for (let i = 0; i < 1750; i++) {
    const x = random() * w,
      y = random() * w
    const a = (random() - 0.5) * (random() < 0.72 ? 0.23 : 3.14)
    const len = 1 + Math.pow(random(), 3) * 28
    for (let k = 0; k < len; k++) {
      const h = (Math.round(x + k * Math.cos(a)) % w) + (Math.round(y + k * Math.sin(a)) % w) * w
      data[h * 4 + 2] = Math.sin((Math.PI * k) / len) * 200 * random()
    }
  }
  steelPixels = new Uint8Array(data.buffer)
  return steelPixels
}
export function brushed() {
  const w = 512
  const t = new T.DataTexture(grain(w), w, w)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
