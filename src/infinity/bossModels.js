import { BossRig, sides, turn, steel, iron, ink, bronze, gold, ivory, pearl } from './bossRig.js'

const { sin, cos, PI, min, max } = Math
const red = 0xe33121,
  rust = 0x7d1e22,
  fire = 0x1ff3613,
  sun = 0x1ffad29
const frost = 0x1acffff,
  tide = 0x114caa,
  sky = 0x59d9ff
const goldLight = 0x1ffdc39,
  violet = 0x5849c7,
  lilac = 0x1d876ff

// A walking blast furnace. The hinges carry the entire gun, including
// its three armoured fingers, so recoiling never separates the barrel.
function furnace(b) {
  b.motion = (n, { t, folded, open }) => {
    n.position.y += 0.09 * sin(t * 3) + 4.2 * folded
    n.position.z -= 8 * folded
    n.rotation.x -= open * 0.085
  }
  b.plate(iron, 0, 0, -0.7, 5.7, 5.4, 3.4)
  b.plate(rust, 0, 0.55, 0.4, 5.2, 4.6, 2.2)
  b.hub(0, -0.7, 1.38, 2.05, bronze, gold, sun, 12)
  b.disk(fire, 0, -0.7, 2.54, 0.88, 0.12)
  b.disk(pearl, 0, -0.7, 2.61, 0.58, 0.09)
  b.target(0, -0.7, 2.77)
  for (const s of sides) {
    b.on(b.body)
    b.cut(s, ink, 1.82, 1.6, 0, 0.8, 0, 2.95, 1.2, 2.91, 2.15, 1.66, 1.8, 0.54)
    b.cut(s, red, 2.1, 0.85, 0, 1.97, 0, 3.23, 1.29, 2.96, 2.39, 2.23, 1.06, 1.78)
    b.cut(s, gold, 2.37, 0.34, 0, 1.74, 0, 2.23, 2.64, 2.98, 1.57, 2.05)
    b.cut(s, sun, 2.49, 0.16, 0.31, 1.58, 1.71, 1.97, 1.17, 1.33, 0.52, 1.23)
    b.blade(pearl, 0.81 * s, 1.59, 2.59, 1.04 * s, 1.43, 2.56, 0.064)
    b.cut(s, bronze, 1.11, 0.53, 2.17, -0.56, 2.84, -0.16, 2.58, -1.99, 1.77, -2.71)
    b.cut(s, red, 1.47, 0.36, 2.17, -0.81, 2.76, -0.34, 2.51, -1.88, 1.77, -2.71)
    b.tube(bronze, 1.54 * s, 1.96, 1.36, s * 2.67, 2.52, 1.61, 0.59, 0.41)
    b.blade(gold, 2.44 * s, 2.46, 1.61, 3.21 * s, 4.19, 1.17, 0.41)
    // Fuel lines, stacked exhaust collars and a hot ceramic liner.
    for (let j = 0; j < 2; j++) {
      const x = s * (2.2 + j * 1.35),
        h = 4.36 - j * 0.93
      b.tube(iron, x * 0.83, -1.17, -1.39, x, h, -1.64, 0.44, 0.45)
      b.tube(bronze, x, h - 0.81, -1.64, x, h - 0.39, -1.64, 0.54)
      b.tube(fire, x, h - 0.39, -1.64, x, h - 0.19, -1.64, 0.51)
      b.tube(ink, x, h - 0.2, -1.64, x, h, -1.64, 0.57)
      b.tube(sun, x, h, -1.64, x, h + 0.02, -1.64, 0.38)
    }
    b.joint(0, -0.7, 2.68, (n, { open, rage }) => {
      n.position.x += s * (0.49 * open + 0.32 * rage)
      n.rotation.z = s * open * 0.15
    })
    for (let i = 0; i < 3; i++) {
      const h = 1.2 - 0.21 * i
      b.box(ink, s * (0.17 + i * 0.32), 0, 0, 0.16, 2 * h, 0.2)
      b.box(bronze, s * (0.17 + i * 0.32), -0.09, 0.09, 0.08, 1.76 * h, 0.09)
    }
    b.blade(bronze, s * 1.64, -2.32, -0.14, s * 1.3, -3.97, -0.43, 0.74)
    const arm = b.joint(s * 3.66, 0.66, -0.21, (n, { t, open, folded, rage }) => {
      n.rotation.z = s * (0.04 * sin(t * 2 + s) + 0.12 * rage + open * 0.25)
      n.rotation.y = s * (folded * 1.24 - 0.17 * open)
    })
    b.tube(iron, -s * 1.46, 0, 0, s * 2.14, -1.41, 0.82, 0.87, 1.06)
    b.cut(s, rust, 0.67, 2.16, -1.31, 0.51, -0.78, 1.71, 1.19, 2.02, 2.87, 0.77, 2.51, -0.83, -0.87, -0.55)
    b.cut(s, red, 0.93, 1.04, -1.13, 0.3, -0.44, 1.63, 1.31, 1.91, 2.85, 0.81, 1.19, -0.4)
    b.cut(s, gold, 1.33, 0.25, -0.49, 1.57, 1.42, 2.11, 2.97, 0.82, 1.27, 1.41)
    for (let i = 0; i < 3; i++) {
      b.box(ink, s * (i * 0.39 + 0.12), 0.67, 1.31, 0.27, 0.87, 0.17, s * 0.48)
      b.box(sun, s * (i * 0.39 + 0.12), 0.67, 1.42, 0.093, 0.67, 0.11, s * 0.48)
    }
    b.box(ink, 1.71 * s, 0.56, 1.36, 0.63, 0.24, 0.11, 0.46 * s)
    b.box(gold, 1.71 * s, 0.56, 1.43, 0.41, 0.14, 0.11, 0.46 * s)
    if (!b.lite) {
      for (let i = 0; i < 3; i++) b.disk(bronze, (0.18 + 0.38 * i) * s, 1.28 + 0.1 * i, 1.39, 0.089, 0.08, 6)
      b.tube(gold, -0.46 * s, 0, 0.98, 1.36 * s, -1.77, 1.11, 0.23)
    }
    b.joint(
      1.33 * s,
      -2.11,
      1.24,
      (n, { t, open, recoil }) => {
        n.position.z += open * 0.78 - recoil * 1.38
        n.position.y += 0.12 * sin(t * 3 + s)
        n.rotation.z = s * (0.23 + open * 0.63)
      },
      arm,
    )
    b.disk(iron, 0, 0, 0.06, 1.57, 2.46)
    b.hub(0, 0, 1.29, 1.51, red, gold, fire)
    b.disk(sun, 0, 0, 2.14, 0.44, 0.13)
    for (let j = 0; j < 4; j++) {
      const a = (j * PI) / 2
      b.plate(bronze, 1.58 * cos(a), 1.58 * sin(a), 0.34, 0.71, 1.14, 1.95, a)
      b.box(ink, 1.61 * cos(a), 1.61 * sin(a), 1.31, 0.54, 0.76, 0.13, a)
      b.box(sun, 1.61 * cos(a), 1.61 * sin(a), 1.41, 0.22, 0.58, 0.09, a)
    }
    b.port(0, 0, 2.31)
  }
}

// A tightly coiled sea dragon. The spine undulates from the neck to a
// forked tail. Its side fins uncurl while the lower jaw opens for breath.
function leviathan(b) {
  b.motion = (n, { t, folded, open }) => {
    n.position.y += 0.35 * sin(t * 2.1) - folded * 8
    n.rotation.z += 0.08 * sin(t * 2.3) - folded * 0.7
    n.rotation.x += folded * 1.41 - 0.13 * open
  }
  const deep = 0x0c214f
  for (let j = 0; j < 13; j++) {
    const u = j / 12,
      x = 5.82 * sin(u * PI * 1.54 + 0.41)
    const y = -2.48 + 2.15 * cos(u * turn + 0.31)
    b.joint(x, y, -2.3 + 2.39 * sin(u * turn - 1.85), (n, { t, rage }) => {
      n.position.y += 0.45 * sin(t * 2.8 - u * 4.8)
      n.position.x += 0.28 * cos(t * 2.21 - u * 5.7)
      n.rotation.z = 0.28 * sin(u * turn + t) + 0.1 * rage
      n.scale.setScalar(1 - u * 0.57)
    })
    b.shard(deep, 0, 0, 0, 1.93, 1.64, 1.89)
    b.shard(tide, 0, 0.28, 0, 1.89, 1.41, 1.91)
    b.blade(sky, -0.59, 1, 0, 1.32, 3.42, -0.13, 0.67)
    b.blade(frost, -0.29, 1, 0.37, 1.32, 3.42, -0.13, 0.17)
    b.blade(0x7db3e9, 0, -1.23, 0.72, -0.48, 0.21, 2, 0.94)
    if (!b.lite) b.blade(frost, -0.68, 0.46, 1.62, 0.37, -0.51, 1.54, 0.11)
    if (j === 12) {
      b.blade(sky, 0.09, 0.07, 0, -4.41, 2.68, 0, 1.62)
      b.blade(tide, 0.31, 0.14, 0.32, -3.49, -1.91, 0, 1.27)
    }
  }
  b.on(b.body)
  b.shard(deep, 0, 0.58, -0.29, 3.01, 2.65, 2.54)
  b.shard(tide, 0, 1.02, 0.4, 2.43, 2.41, 2.43)
  b.shard(ink, 0, -0.31, 1.23, 2.18, 1.94, 1.94)
  b.shard(frost, 0, -0.47, 2.17, 1.04, 1.32, 1.46)
  b.target(0, -0.46, 3.62)
  for (const s of sides) {
    b.on(b.body)
    b.cut(s, 0xc8f5ff, 2.43, 1.09, 0, 1.55, 0, 2.67, 1.71, 2.62, 2.9, 3.17, 1.62, 1.68, 0.46, 1.05)
    b.cut(s, sky, 2.79, 0.6, 0, 1.26, 0, 2.21, 1.77, 2.31, 2.38, 2.61, 1.63, 1.87)
    b.cut(s, deep, 2.76, 0.71, 0.41, 0.87, 2.58, 2.24, 2.25, 0.68, 1.17, -0.23)
    b.cut(s, frost, 3.03, 0.24, 0.56, 0.89, 2.17, 1.75, 1.59, 0.72, 0.92, 0.48)
    b.blade(ink, s * 1.31, 1.13, 3.14, s * 1.23, 0.65, 3.16, 0.081)
    b.blade(ivory, s * 1.41, 0.17, 2.78, s * 1.57, -1.81, 3, 0.39)
    b.blade(0xc3edff, s * 0.91, 1.54, 0, s * 2.34, 4.72, -1.41, 0.77)
    b.blade(sky, s * 0.98, 1.49, 0.62, s * 2.34, 4.72, -1.41, 0.39)
    b.plate(steel, s * 0.58, 0.49, 3, 1.1, 0.58, 0.84, s * 0.23)
    b.shard(ink, s * 0.56, 0.49, 3.43, 0.29, 0.16, 0.12)
    b.joint(s * 1.61, 0.47, 0.84, (n, { t, open, folded, rage }) => {
      n.rotation.y = s * (0.12 + folded * 1.1 - open * 0.31)
      n.rotation.z = s * (0.08 * sin(t * 3) + open * 0.15 + 0.14 * rage)
    })
    for (let j = 0; j < 5; j++) {
      const x = s * (4.76 - Math.abs(j - 2) * 0.84),
        y = 3.24 - j * 1.37
      b.blade(j % 2 ? tide : sky, 0, 0.3 - j * 0.41, -0.39, x, y, -0.91, 0.82)
      b.blade(j % 2 ? sky : frost, 0, 0.5 - j * 0.41, 0.1, x, y, -0.91, 0.28)
    }
    b.hub(s * 0.81, -0.14, 0.48, 0.84, tide, sky, frost)
    b.port(s * 0.81, -0.14, 1.01)
    const length = b.lite ? 6 : 10
    for (let j = 0; j < length; j++) {
      const a = j / length,
        c = (j + 1) / length
      b.tube(
        frost,
        s * (0.28 + a * 4.4),
        -0.57 - 0.84 * sin(6 * a),
        1.78,
        s * (0.28 + c * 4.4),
        -0.57 - 0.84 * sin(6 * c),
        1.78,
        0.11 - a * 0.087,
        0.11 - c * 0.087,
        6,
      )
    }
  }
  // The same ice floe that splinters at the entrance can reform between
  // the train and the dragon. Hide it as soon as the simulation melts it.
  for (let j = -3; j <= 3; j++) {
    b.joint(
      j * 1.71,
      -5.6,
      3.7,
      (n, { g, folded }) => {
        const crack = min(1, g.age * 0.82)
        const rising = folded && g.age < 1.21
        if (g.dead || (!g.wall && !rising)) {
          n.scale.setScalar(0.001)
          n.position.y = -16
          return
        }
        if (rising) {
          n.position.x += j * crack * 1.16
          n.position.y += 3.2 * sin(crack * PI)
          n.position.z = -0.37 + crack * 4.08
          n.rotation.z = crack * j
          n.scale.setScalar(1 - crack)
        } else {
          n.scale.y = max(0.001, min(1, (4.5 - (g.thaw - g.age)) * 3)) * (0.68 + (0.32 * g.wall) / g.wallMax)
          n.rotation.z = -j * 0.09
        }
      },
      b.root,
    )
    const h = 5.46 - 0.41 * Math.abs(j) + 0.46 * (j % 2)
    b.blade(tide, 0, -0.37, 0, 0, h, 0, 1.53, 0.98)
    b.blade(sky, 0.32, -0.23, 0.4, 0, h, 0, 1.01)
    b.blade(frost, -0.21, 0.16, 0.91, 0, h, 0.11, 0.18)
  }
  b.joint(0, -1.44, 1.27, (n, { open, t }) => {
    n.rotation.x = 0.48 * open + 0.07 * sin(t * 3)
    n.position.y -= 0.38 * open
  })
  b.plate(deep, 0, -0.38, 1.03, 3.6, 1.24, 2.36)
  for (const s of sides) {
    b.cut(s, sky, 2.19, 0.84, 0, -0.3, 1.76, 0.34, 1.52, -0.61, 0, -1.51)
    for (let j = 0; j < 3; j++)
      b.blade(ivory, s * (0.23 + j * 0.42), -0.29, 2.14, s * (0.39 + j * 0.42), 0.41 + 0.13 * j, 2.29, 0.21)
  }
}

// A raptor with alternating induction vanes. The live terminals sit at
// the elbows. The talons trail below both of them on their own pivots.
function thunder(b) {
  b.motion = (n, { t, folded, open }) => {
    n.position.y += 0.27 * sin(t * 3.1) + folded * 6.42
    n.position.z -= folded * 11.2
    n.rotation.x += 0.08 * sin(t * 3.1) - open * 0.19
  }
  b.shard(iron, 0, 0, -0.4, 2.37, 2.44, 2.01)
  b.shard(violet, 0, 0.65, 0.71, 1.88, 1.96, 1.71)
  b.blade(gold, 0, 0.36, 1.72, 0, -1.68, 3.06, 0.73, 0.97)
  b.blade(ink, 0, -0.17, 1.71, 0, -1.67, 3.03, 0.71)
  b.blade(goldLight, 0, 1.51, 1.01, 0, 4.16, -0.81, 0.46)
  b.hub(0, -1.47, 1.48, 1.14, violet, gold, goldLight)
  b.target(0, -1.42, 2.31)
  for (const s of sides) {
    b.on(b.body)
    b.cut(s, ink, 2.01, 1.92, 0, 0.54, 1.89, 1.64, 1.74, 0.32, 0.81, -0.62)
    b.cut(s, goldLight, 2.67, 0.16, 0.39, 0.41, 1.93, 1.12, 1.25, 0.18, 0.83, 0.09)
    b.cut(s, ivory, 2.31, 0.53, 0, 0.68, 0.33, 1.63, 2.54, 2.56, 1.72, 1.42)
    b.cut(s, gold, 2.47, 0.31, 0, 0.61, 0.37, 1.12, 2.51, 2.41, 1.91, 1.36)
    b.blade(violet, s * 0.51, 0.92, 0.69, s * 1.81, 3.73, -0.52, 0.72)
    b.blade(goldLight, s * 0.55, 1.11, 1.14, s * 1.81, 3.73, -0.52, 0.23)
    b.blade(iron, s * 0.24, -1.28, -0.69, s * 1.94, -4.98, -1.71, 0.81)
    b.blade(gold, s * 0.17, -1.41, -0.32, s * 1.94, -4.98, -1.71, 0.27)
    b.joint(1.64 * s, -1.26, 0.14, (n, { t, open }) => {
      n.rotation.x = 0.19 * sin(t * 2.8) - 0.66 * open
      n.rotation.z = s * open * 0.41
    })
    b.tube(steel, 0, 0, 0, s * 0.74, -1.16, 0.23, 0.51, 0.38)
    for (let j = -1; j <= 1; j++) {
      b.tube(bronze, 0.74 * s, -1.13, 0.23, (0.81 + 0.58 * j) * s, -1.66, 1.14, 0.23)
      b.blade(gold, (0.81 + 0.58 * j) * s, -1.66, 1.13, (0.56 + 0.71 * j) * s, -2.62, 1.16, 0.24)
    }
    const arm = b.joint(s * 1.22, 0.41, -0.71, (n, { t, open, folded }) => {
      n.rotation.y = s * (0.21 + 1.2 * folded - open * 0.28)
      n.rotation.z = s * (0.14 * sin(3.1 * t + 0.81) + open * 0.21 - folded * 0.31)
    })
    b.cut(s, violet, 0.19, 1.46, 0, 0, 1.24, 1.21, 3.97, 1.05, 3.72, -1.09, 1.34, -1.73)
    b.hub(2.5 * s, 0.16, 0.67, 1.37, violet, ivory, goldLight)
    b.port(2.5 * s, 0.16, 1.61)
    b.joint(
      2.5 * s,
      0.16,
      1.34,
      (n, { t, open }) => {
        n.rotation.z = s * (t * 0.72 + 4.3 * open)
      },
      arm,
    )
    for (let j = 0; j < 8; j++) {
      const a = (j * turn) / 8
      b.box(goldLight, 1.38 * cos(a), 1.38 * sin(a), 0, 0.28, 0.29, 0.25, a)
    }
    for (let j = 0; j < 5; j++) {
      const z = -0.31 - j * 0.16
      const L = 4.82 - j * 0.19
      b.joint(
        2.14 * s,
        -0.12,
        z,
        (n, { t, open, rage, folded }) => {
          const fan = (0.73 - j * 0.39) * (1 - 0.74 * folded + 0.22 * rage)
          n.rotation.z = s * (fan + 0.061 * sin(t * 3 - 0.68 * j))
          n.rotation.y = s * 0.21 * (1 - open)
        },
        arm,
      )
      b.cut(s, iron, 0, 0.52, 0, 0.19, 1.58, 0.93, L, 0.73, L - 1.81, -0.71, 0.38, -0.69)
      b.cut(s, violet, 0.18, 0.22, 0.64, 0, 1.72, 0.81, L, 0.73, 2.07, -0.36)
      b.cut(s, j % 2 ? ivory : gold, 0.28, 0.21, 1.08, 0.62, 1.96, 0.98, L + 0.32, 0.84, 2.51, 0.23)
      b.cut(s, goldLight, 0.43, 0.09, 1.06, -0.32, 2.06, 0.18, L, 0.76, 2.12, -0.09)
      if (!b.lite) b.box(lilac, s * 1.52, -0.26, 0.41, 0.36, 0.1, 0.11, s * 0.41)
      if (j === 4) {
        b.cut(s, gold, 0.37, 0.13, 2.12, 0.19, 2.41, -0.34, L, 0.13, 2.89, 0.49)
        b.cut(s, goldLight, 0.47, 0.12, L - 0.56, 0.16, L, 0.14, L + 0.65, -1.13)
      }
    }
  }
}

// The mouth is an iris of interlocking cones. In the second phase its
// petals turn inside out, exposing the rows of teeth and luminous sacs.
function decay(b) {
  const pine = 0x123d49,
    lime = 0x1b4ff36,
    green = 0x49a555
  const plum = 0x611e57,
    pink = 0xff4082
  b.motion = (n, { t, folded, open }) => {
    n.position.y += 0.16 * sin(2.8 * t) - 6 * folded
    n.rotation.z += 0.12 * sin(1.83 * t) - 1.57 * folded
    n.position.z += open * 0.6
  }
  b.shard(pine, 0, 0, -0.66, 3.61, 3.31, 2.54)
  b.disk(plum, 0, 0, 0.73, 2.81, 1.12, 20)
  b.disk(ink, 0, 0, 1.32, 2.25, 0.47, 20)
  b.target(0, 0, 2.62)
  b.joint(0, 0, 1.72, (n, { t, open }) => {
    n.rotation.z = -t * 0.74 - open * 1.42
  })
  for (let j = 0; j < 18; j++) {
    const a = (j * turn) / 18,
      x = cos(a),
      y = sin(a)
    b.blade(
      j % 2 ? pink : ivory,
      2.2 * x,
      2.2 * y,
      0.16,
      1.24 * x - 0.43 * y,
      1.24 * y + 0.43 * x,
      0.61,
      0.28,
    )
  }
  b.joint(0, 0, 1.86, (n, { open, t }) => {
    n.scale.setScalar(1 + 0.06 * sin(t * 3.45) - open * 0.29)
    n.rotation.z = 0.19 * sin(t * 2.8)
  })
  b.shard(lime, 0, 0, 0, 1.24, 1.24, 0.84)
  b.shard(ink, 0, 0, 0.56, 0.56, 1.08, 0.52)
  b.shard(0x1ff2366, 0, 0, 1.02, 0.16, 0.61, 0.16)
  for (let j = 0; j < 8; j++) {
    const a = (j * turn) / 8 + PI / 8
    b.joint(0, 0, -0.34, (n, { t, folded, rage, open }) => {
      n.rotation.order = 'ZXY'
      n.rotation.z = a + 0.112 * sin(t * 1.64 + j * 1.53) + 0.29 * open
      n.rotation.y = -0.18 - 1.02 * folded - 0.16 * open + 0.32 * rage
      n.scale.setScalar(1 + 0.064 * rage)
    })
    b.cut(1, pine, 0.39, 1.21, 1.46, 0.09, 2.32, -1.21, 3.86, -1.13, 5.12, 0.54, 3.48, 1.13, 2.11, 0.99)
    b.cut(1, green, 0.69, 0.71, 1.86, -0.21, 2.74, -1.12, 4.03, -0.57, 5.21, 0.63, 2.88, 0.74)
    b.cut(1, plum, 0.91, 0.31, 2.57, -0.31, 2.99, -0.79, 4.66, 0.29, 3.04, 0.53)
    b.blade(lime, 3.31, -0.12, 1.11, 5.19, 0.59, 0.73, 0.18)
    b.shard(pink, 2.97, -0.18, 1, 0.53, 0.52, 0.87)
    b.shard(lime, 2.97, -0.18, 1.56, 0.21, 0.29, 0.41)
    b.blade(ivory, 2.64, -0.51, 1.52, 1.86, 0.09, 3.37, 0.36)
    if (!b.lite)
      for (let i = 0; i < 3; i++) b.shard(lime, 3.41 + i * 0.27, -0.68 + i * 0.26, 1.09, 0.11, 0.12, 0.1)
  }
  for (const s of sides) {
    for (const j of [-1, 1]) {
      const stem = b.joint(2.31 * s, j * 0.56, -1.31, (n, { t, open, folded }) => {
        n.rotation.z = s * j * (0.21 * sin(t * 2.21 + j * s) + 0.18 * open + 0.74 * folded)
        n.rotation.y = s * (0.16 - 0.23 * open)
      })
      b.tube(pine, 0, 0, 0, 2.69 * s, 1.58 * j, 0.08, 0.86, 0.54)
      b.tube(green, 0, j * 0.28, 0.37, 2.69 * s, 1.89 * j, 0.22, 0.24, 0.21)
      b.joint(
        2.69 * s,
        1.58 * j,
        0,
        (n, { t, open }) => {
          n.rotation.z = 0.39 * sin(t * 1.92 + 0.87 + j * s)
          n.rotation.y = -s * open * 0.68
        },
        stem,
      )
      b.shard(pine, 0, 0, 0, 0.91, 0.89, 0.94)
      b.shard(lime, 0, 0, 0.69, 0.46, 0.46, 0.54)
      b.tube(pine, 0, 0, 0, 1.64 * s, 1.43 * j, 0.44, 0.52, 0.33)
      b.blade(green, 1.44 * s, 1.26 * j, 0.41, 2.63 * s, 0.66 * j, 0.8, 0.53)
      b.blade(ivory, 2.19 * s, 1.01 * j, 0.67, 2.38 * s, -0.39 * j, 1.38, 0.22)
      if (j === 1) b.port(0, 0, 1.23)
    }
  }
}

// A side-on silhouette with a continuous lofted hull, baleen grooves,
// a separate pectoral flipper and a hinge at the base of each tail fluke.
function whale(b) {
  const abyss = 0x1e2159,
    teal = 0x0c899d,
    cyan = 0x137ffed
  b.motion = (n, { t, folded, open }) => {
    n.position.y += 0.31 * sin(t * 1.7) - folded * 1.51
    n.position.x += 0.36 * sin(t * 1.39) + 10 * folded
    n.position.z -= folded * 8
    n.rotation.z += 0.081 * sin(t * 2) - 0.14 * open
    n.rotation.y -= 0.14
  }
  const points = [
    [-6.81, 0.16, 0.53],
    [-6.31, 0.14, 1.61],
    [-4.38, 0.19, 2.46],
    [-1.86, 0.1, 2.84],
    [0.81, -0.18, 2.18],
    [3.54, -0.47, 1.04],
    [4.38, -0.31, 0.78],
  ]
  const count = b.lite ? 10 : 16
  b.loft(
    abyss,
    points.map(([x, y, r]) =>
      Array.from({ length: count }, (_, j) => {
        const a = (j * turn) / count
        return { x, y: y + sin(a) * r, z: -cos(a) * r * 0.81 }
      }),
    ),
    0,
    0,
    0,
  )
  b.blade(abyss, -1.46, 1.68, -0.36, 1.57, 3.68, -0.71, 1.23)
  b.blade(cyan, -1.49, 2.24, -0.22, 1.57, 3.68, -0.71, 0.17)
  b.cut(1, teal, 1.37, 1.42, -6.61, 0.49, -5.93, 1.94, -2.68, 2.94, -0.49, 2.64, -3.16, 1.13)
  b.cut(1, violet, 2.19, 1.52, -6.41, 0.61, -4.39, 1.92, -1.41, 2.39, 0.71, 1.51, -0.19, -0.2, -4.16, -0.41)
  b.cut(1, abyss, 2.61, 0.69, -5.82, 0.55, -3.76, 1.58, -0.48, 1.69, 0.01, -0.18, -2.46, -0.84)
  b.cut(1, cyan, 2.76, 0.3, -6.54, 0.52, -2.38, 1.47, 0.18, 1.81, -2.56, 1.17)
  b.cut(1, ink, 1.85, 1.62, -6.98, -0.04, -2.69, -0.28, -0.73, -0.93, -4.38, -1.62, -6.81, -0.87)
  b.cut(1, lilac, 2.69, 0.28, -7.01, -0.14, -2.61, -0.38, -1.74, -0.65, -6.86, -0.39)
  // Photophores lie in staggered rows along the brow.
  for (let j = 0; j < 6; j++) {
    const x = -5.29 + j * 0.63
    b.shard(cyan, x, 0.76 + j * 0.15, 2.94, 0.08, 0.07, 0.081)
    if (!b.lite) b.shard(lilac, x + 0.14, 0.88 + j * 0.15, 2.88, 0.056, 0.046, 0.067)
  }
  b.hub(-2.16, 0.31, 2.73, 1.17, teal, gold, cyan)
  b.shard(ink, -2.16, 0.31, 3.42, 0.19, 0.51, 0.16, -0.34)
  b.target(-2.16, 0.31, 3.6)
  b.port(-6.81, -0.35, 1.52)
  b.joint(-2.31, -0.52, 0, (n, { t, open }) => {
    n.rotation.z = 0.038 * sin(t * 2.34) + 0.21 * open
  })
  b.cut(
    1,
    0xbfe8ff,
    1.61,
    2.93,
    -4.58,
    -0.06,
    -0.22,
    -0.09,
    2.45,
    -0.49,
    0.63,
    -2.14,
    -2.08,
    -1.83,
    -4.37,
    -0.95,
  )
  for (let j = 0; j < 9; j++) {
    const x = -4 + j * 0.54
    b.blade(steel, x, -0.51, 2.69, x + 0.91, -1.26 - j * 0.073, 2.68, 0.106)
  }
  b.joint(0, -0.33, 1.44, (n, { t, open }) => {
    n.rotation.x = 0.21 * sin(t * 2.34)
    n.rotation.z = 0.19 * cos(t * 2.34) + 0.25 * open
  })
  b.cut(1, abyss, 0.98, 1.46, -0.84, -0.19, 0.24, 0.64, 2.13, -0.76, 4.37, -3.41, 0.88, -2.24)
  b.cut(1, violet, 1.52, 0.73, -0.53, -0.23, 1.04, -0.49, 4.38, -3.43, 1.01, -1.79)
  b.cut(1, cyan, 1.79, 0.21, -0.19, -0.36, 0.47, -0.52, 4.12, -3.31, 1.31, -1.72)
  b.hub(0.11, -0.37, 1.35, 0.79, violet, gold, lilac)
  b.on(b.body)
  for (let j = 0; j < 4; j++) {
    const x = 0.21 + j * 0.78,
      h = 1.32 - 0.34 * j
    b.blade(violet, x, -h * 0.98, h + 0.31, x + 0.46, h * 1.31, h + 0.24, 0.62)
    b.blade(cyan, x, -h, h + 0.65, x + 0.43, h * 1.46, h + 0.31, 0.091)
  }
  const spine = b.joint(3.42, -0.31, 0, (n, { t, open }) => {
    n.rotation.z = 0.29 * sin(t * 2.34 - 1.51) + 0.17 * open
  })
  b.tube(abyss, -0.04, 0, 0, 2.04, 0.68, 0, 1.01, 0.61, 12)
  b.hub(1.81, 0.68, 0.58, 0.89, teal, gold, lilac)
  b.port(1.81, 0.68, 1.17)
  for (const s of sides) {
    b.joint(
      1.91,
      0.71,
      -0.07,
      (n, { t, open, rage }) => {
        n.rotation.y = 0.27 * sin(t * 2.34 - 2.16)
        n.rotation.z = 0.19 * sin(t * 2.34 - 1.83) + s * (0.31 * open + 0.13 * rage)
      },
      spine,
    )
    b.blade(abyss, -0.21, 0, 0, 2.38, s * 3.12, -0.39, 1.28)
    b.blade(violet, 0.28, s * 0.42, 0.48, 2.38, s * 3.12, -0.39, 0.82)
    b.blade(cyan, 0.12, s * 0.61, 0.84, 2.38, s * 3.12, -0.39, 0.17)
  }
}

// Three silhouettes: a sealed monarch with crossed regalia, an open
// carapace and raised blades, and a six-winged crown in front of a dark sun.
function night(b) {
  const plum = 0x451244,
    wine = 0xab1446,
    ruby = 0x1ff173e
  b.motion = (n, { t, folded, last }) => {
    n.position.y += 0.17 * sin(t * 2) + 0.11 * last
    n.rotation.y += 1.39 * folded
    n.position.z -= 13 * folded
  }
  b.plate(ink, 0, -0.76, 0, 4.41, 4.45, 2.83)
  b.shard(iron, 0, 0.96, 0.82, 1.84, 2.24, 1.58)
  b.hub(0, -1.24, 1.49, 1.21, wine, gold, ruby)
  b.shard(pearl, 0, -1.24, 2.29, 0.19, 0.61, 0.16)
  b.target(0, -1.24, 2.41)
  b.joint(0, 0.37, -2.75, (n, { t, rage, last }) => {
    n.scale.setScalar(0.61 + 0.22 * rage + 0.17 * last)
    n.rotation.z = t * 0.16
  })
  b.disk(0x080319, 0, 0, 0, 3.98, 0.27, 36)
  b.hoop(ruby, 4.01, 0, 0.15)
  b.hoop(gold, 4.24, 0, 0.11)
  for (let i = 0; i < 16; i++) {
    const a = (i * turn) / 16
    b.blade(
      i % 2 ? wine : gold,
      3.83 * cos(a),
      3.83 * sin(a),
      0.14,
      5.21 * cos(a),
      5.21 * sin(a),
      -0.12,
      0.24,
    )
  }
  b.joint(0, 2.14, 1.46, (n, { t, rage, last }) => {
    n.position.y += 0.07 * sin(t * 2.51) + 0.17 * rage + 0.36 * last
    n.scale.setScalar(1 + 0.14 * last)
  })
  b.blade(gold, 0, -0.41, 0.46, 0, 2.35, 0.09, 0.46)
  for (const s of sides) {
    b.cut(s, gold, 0.28, 0.46, 0, -0.11, 0.46, 0.54, 1.97, 1.77, 1.46, 0.31)
    b.blade(gold, s * 0.74, 0.41, 0, s * 0.78, 1.81, -0.21, 0.23)
    b.blade(ruby, s * 0.42, 0.29, 0.57, s * 1.94, 1.79, 0.34, 0.12)
  }
  b.shard(ruby, 0, 0.39, 0.79, 0.37, 0.53, 0.23)
  for (const s of sides) {
    b.joint(0, 0.7, 2.04, (n, { rage, last, open }) => {
      n.position.x += s * (0.25 * rage + 0.21 * last)
      n.rotation.z = s * (0.14 * rage + 0.17 * open)
    })
    b.cut(s, ink, 0, 0.68, 0, 1.76, 1.81, 1.24, 1.28, -0.49, 0.12, -1.26)
    b.cut(s, steel, 0.19, 0.39, 0.08, 1.62, 1.86, 1.41, 0.14, 0.19)
    b.cut(s, gold, 0.36, 0.21, 0, 0.14, 1.89, 1.61, 1.58, 1, 0, -0.14)
    b.cut(s, ruby, 0.33, 0.19, 0.18, -0.13, 1.32, 0.61, 0.98, -0.02, 0.51, -0.31)
    b.blade(gold, s * 1.12, -0.12, 0.19, s * 0.29, -1.38, 0.06, 0.14)
    for (let j = 0; j < 3; j++) {
      b.joint(1.64 * s, 0.46 - j * 0.81, -1.4 - j * 0.36, (n, { t, folded, open, rage, last }) => {
        n.rotation.y = s * (0.43 + 0.83 * folded - 0.33 * last)
        n.rotation.z =
          s *
          (-1.04 + (1.22 - j * 0.3) * rage + (0.42 - 0.12 * j) * last + 0.19 * open + 0.06 * sin(t * 2 - j))
        n.scale.setScalar(0.72 + 0.13 * rage + 0.16 * last)
      })
      b.cut(s, plum, 0, 0.61, 0, 0.34, 3.56, 0.93, 6.55, 0.6, 4.23, -0.84, 2.57, -1.11)
      b.cut(s, wine, 0.29, 0.52, 0.21, 0.26, 3.12, 0.88, 6.59, 0.69, 3.79, -0.33)
      b.cut(s, ruby, 0.51, 0.21, 0.21, 0.26, 2.86, 0.56, 6.59, 0.69, 3.79, 0.19)
      b.cut(s, gold, 0.36, 0.22, 1.32, -0.39, 2.46, -0.76, 5.61, 0.14, 2.61, -1.14)
    }
    b.joint(2.57 * s, 0.43, 0.04, (n, { t, open, rage }) => {
      n.rotation.z = s * (0.04 * sin(t * 2.1) + 0.13 * open)
      n.position.x += s * 0.34 * rage
    })
    b.tube(iron, 0, 0, 0, 2.17 * s, -1.47, 1.97, 0.96, 0.77)
    b.cut(s, steel, 0.88, 1.79, -1.09, 0.01, -0.58, 1.01, 1.43, 1.69, 2.02, -0.71, 0.48, -1.32)
    b.cut(s, ink, 1.38, 0.82, -0.98, 0.21, 1.28, 1.41, 1.81, -0.49, 0.46, -1.33)
    b.cut(s, gold, 1.67, 0.34, -1.02, 0.14, 1.63, 1.95, 1.42, 1.03, -0.68, -0.31)
    b.hub(0.64 * s, -0.04, 1.54, 0.96, wine, gold, ruby)
    for (let j = 0; j < 4; j++) {
      const x = 1.17 + 0.36 * j
      b.shard(gold, x * s, -0.68 - 0.19 * j, 1.91, 0.22, 0.28, 0.16)
      if (!b.lite) b.shard(ink, x * s, -0.68 - 0.19 * j, 2.03, 0.071, 0.14, 0.076)
    }
    b.joint(4.58 * s, -0.94, 2.19, (n, { t, open, last, rage, recoil, folded }) => {
      n.rotation.z = s * (0.66 - 1.13 * rage + 0.51 * last + 0.07 * sin(t * 2) - 0.19 * open + 1.26 * recoil)
      n.rotation.x = folded * 1.37
      n.position.x += s * (0.37 * rage + 0.26 * open)
    })
    b.hub(0, 0, 0, 0.98, bronze, gold, ruby)
    b.port(0, 0, 0.71)
    b.tube(gold, 0, 0.73, 0, 0, -2.64, 0, 0.17)
    b.shard(ruby, 0, -2.49, 0, 0.37, 0.58, 0.37)
    b.plate(gold, 0, 0.98, 0, 2.74, 0.41, 0.47)
    b.blade(gold, 0, 0.86, 0, 0, 5.42, 0, 0.79)
    b.blade(ink, 0, 0.81, 0.29, 0, 5.41, 0, 0.56)
    b.blade(ruby, 0, 0.81, 0.51, 0, 5.39, 0, 0.24)
  }
}

const models = { furnace, leviathan, thunder, decay, whale, night }
export function forgeBoss(parent, lite, id) {
  const rig = new BossRig(parent, lite)
  models[id](rig)
  return rig.finish()
}
