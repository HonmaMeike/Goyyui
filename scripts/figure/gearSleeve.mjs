import { joint, loft, oval, cord } from './limbsClay.mjs'
import {
  chalk,
  linen,
  brass,
  ice,
  gunmetal,
  dye,
  panel,
  feather,
  filigree,
  star,
  binding,
} from './gearTrim.mjs'

function glove(parent, s, id, code) {
  const dress = ['officer', 'royal', 'winter'].includes(code)
  const kind = dress ? 'cloth' : 'leather'
  const stitch = 0xd8d0db
  // Palm, then the opposing thumb, so tools can be placed in the cradle.
  dye(
    loft(
      parent,
      chalk,
      kind,
      [
        [-0.113, 0.006, 0.008],
        [-0.109, 0.042, 0.023],
        [-0.1, 0.06, 0.032],
        [-0.08, 0.069, 0.041],
        [-0.063, 0.068, 0.045],
        [-0.045, 0.062, 0.046],
        [-0.024, 0.053, 0.044],
        [-0.003, 0.052, 0.044],
        [0.017, 0.053, 0.042],
        [0.033, 0.045, 0.036],
        [0.041, 0.027, 0.018],
        [0.043, 0.008, 0.006],
      ],
      18,
    ),
    'glove',
  )
  function digit(p, path, r) {
    const cap = (t) => Math.sqrt(1 - Math.max(0, 1 - t / 0.155) ** 2)
    const width = (t) =>
      r * (0.04 + 0.96 * cap(t) * cap(1 - t)) * (1 - 0.12 * t + 0.035 * Math.cos(4 * Math.PI * t))
    dye(cord(p, chalk, kind, path, width, 20, 10), 'glove')
  }
  digit(
    parent,
    [
      [-s * 0.031, -0.036, 0.008],
      [-s * 0.06, -0.057, 0.021],
      [-s * 0.075, -0.074, 0.039],
      [-s * 0.08, -0.095, 0.055],
      [-s * 0.074, -0.119, 0.067],
      [-s * 0.058, -0.13, 0.076],
    ],
    0.0225,
  )
  const grip = joint(parent, 'grip' + id, 0, -0.087, 0)
  for (let i = 0; i < 4; i++) {
    const x = s * (i - 1.5) * 0.0305,
      l = [0.102, 0.106, 0.093, 0.074][i]
    const curl = [0.036, 0.045, 0.048, 0.045][i]
    digit(
      grip,
      [
        [x * 0.9, 0.023, 0],
        [x, 0.003, 0.002],
        [x * 1.04, -l * 0.28, 0.005],
        [x * 1.11, -l * 0.58, curl * 0.28],
        [x * 1.13, -l * 0.8, curl * 0.68],
        [x * 1.09, -l * 0.88, curl],
      ],
      [0.0195, 0.019, 0.018, 0.0165][i],
    )
  }
  binding(parent, 'glove', kind, 0.054, -0.012, 0.014, stitch, 0.003, 16).scale.z = 0.885
  if (!dress) {
    const tab = joint(parent, '', s * 0.058, -0.069, 0.004)
    tab.rotation.y = s * 1.45
    panel(tab, 'glove', 'leather', 0.029, 0.032, 0.006, 0.004, 0.01, 0xb1a4a1, 0.59)
    panel(tab, 'accent', 'enamel', 0.009, 0.023, 0.003, 0.011, 0.002)
    for (const x of [-0.017, 0.017]) {
      dye(
        cord(
          parent,
          stitch,
          'leather',
          [
            [x * 0.72, -0.04, -0.044],
            [x, -0.059, -0.045],
            [x, -0.079, -0.041],
          ],
          0.002,
          7,
          5,
        ),
        'glove',
      )
    }
  } else {
    for (const x of [-0.023, 0, 0.023]) {
      dye(
        cord(
          parent,
          stitch,
          'cloth',
          [
            [x * 0.7, -0.037, -0.042],
            [x, -0.065, -0.045 + x * x * 4],
            [x, -0.086, -0.039 + x * x * 4],
          ],
          0.0018,
          6,
          6,
        ),
        'glove',
      )
    }
  }
}

// The upper sleeve and forearm are cut separately. Keep the elbow returns
// rounded and put compression wrinkles where the two parts pivot.
function cloth(upper, fore, code, s) {
  const padded = code === 'tech' || code === 'winter'
  const loose = code === 'royal'
  const width = padded ? 1.19 : loose ? 1.11 : code === 'utility' ? 1.08 : 1.03
  const kind = loose || code === 'officer' ? 'velvet' : 'cloth'
  const folds = (v, t, a) => {
    const [x, y, z] = v
    const d = t + 0.012 * Math.cos(3 * a) + s * 0.006 * Math.sin(a)
    const k = width * (1 + 0.026 * Math.sin(d * 136) * Math.exp(-((d - 0.022) ** 2) / 0.0018))
    return [x * k, y, z * k]
  }
  dye(
    loft(
      upper,
      chalk,
      kind,
      [
        [-0.285, 0.005],
        [-0.281, 0.027],
        [-0.266, 0.052],
        [-0.249, 0.07],
        [-0.232, 0.081],
        [-0.214, 0.084],
        [-0.202, 0.087],
        [-0.191, 0.086],
        [-0.178, 0.084],
        [-0.165, 0.088],
        [-0.148, 0.089],
        [-0.121, 0.089],
        [-0.103, 0.09],
        [-0.076, 0.092],
        [-0.045, 0.093],
        [-0.015, 0.092],
        [0.012, 0.088],
        [0.034, 0.081],
        [0.053, 0.065],
        [0.069, 0.04],
        [0.074, 0.004],
      ],
      22,
      ([x, y, z], a) => folds([x, s < 0 && y < -0.214 ? -0.214 + 0.76 * (y + 0.214) : y, z], y + 0.214, a),
    ),
    'coat',
  )
  dye(
    loft(
      fore,
      chalk,
      kind,
      [
        [-0.174, 0.051],
        [-0.158, 0.068],
        [-0.135, 0.077],
        [-0.113, loose ? 0.112 : 0.083],
        [-0.097, loose ? 0.111 : 0.086],
        [-0.083, loose ? 0.108 : 0.089],
        [-0.064, loose ? 0.102 : 0.088],
        [-0.055, 0.089],
        [-0.041, 0.089],
        [-0.03, 0.087],
        [-0.017, 0.086],
        [-0.004, 0.084],
        [0.011, 0.082],
        [0.026, 0.078],
        [0.045, 0.069],
        [0.06, 0.052],
        [0.071, 0.03],
        [0.076, 0.005],
      ],
      22,
      ([x, y, z], a) => folds([x, s < 0 && y > 0 ? 0.76 * y : y, z], -y, a),
    ),
    'coat',
  )
}

function insignia(upper, code, s) {
  // Pins and patches face outwards and slightly forward on both arms.
  const plaque = joint(upper, '', 0, -0.093, 0)
  plaque.rotation.y = s * 0.94
  if (code === 'tech') {
    // Articulated pauldron, rolled lower edge and enamel lens.
    const pad = joint(upper, '', s * 0.01, -0.018, 0)
    pad.rotation.z = s * 0.125
    loft(
      pad,
      gunmetal,
      'leather',
      [
        [-0.087, 0.099],
        [-0.094, 0.116],
        [-0.09, 0.124],
        [-0.079, 0.127],
        [-0.07, 0.114],
      ],
      22,
    )
    loft(
      pad,
      ice,
      'pearl',
      [
        [-0.082, 0.121],
        [-0.078, 0.129],
        [-0.069, 0.13],
        [-0.035, 0.122],
        [-0.005, 0.116],
        [0.022, 0.108],
        [0.047, 0.091],
        [0.061, 0.07],
        [0.068, 0.04],
        [0.069, 0.005],
      ],
      24,
    )
    const mount = joint(pad, '', 0, -0.027, 0)
    mount.rotation.set(-0.235, s * 1.02, 0, 'YXZ')
    panel(mount, null, 'leather', 0.052, 0.043, 0.009, 0.117, 0.011, gunmetal, 0.92)
    panel(mount, 'accent', 'pearl', 0.044, 0.035, 0.007, 0.126, 0.009, chalk, 0.96)
    panel(mount, null, 'pearl', 0.026, 0.007, 0.002, 0.134, 0.006, 0xd2fbff, 0.9).position.y = 0.016
    const badge = joint(pad, '', 0, -0.055, 0)
    badge.rotation.y = s * 0.312
    panel(badge, null, 'leather', 0.022, 0.021, 0.006, 0.126, 0.003, gunmetal, 0.78)
    panel(badge, 'accent', 'pearl', 0.015, 0.014, 0.004, 0.132, 0.002, chalk, 0.74)
  } else if (code === 'radio') {
    binding(upper, null, 'cloth', 0.097, -0.063, 0.021, linen)
    panel(plaque, null, 'leather', 0.057, 0.058, 0.008, 0.095, 0.016, linen)
    panel(plaque, 'accent', 'leather', 0.05, 0.051, 0.008, 0.103, 0.012)
    star(plaque, 0.11, 0.039)
  } else if (code === 'utility') {
    for (const y of [-0.087, -0.063]) {
      binding(upper, null, 'cloth', 0.103, y, 0.014, linen, 0.003, 24)
    }
  } else if (code === 'work') {
    const pocket = joint(upper, '', 0, -0.105, 0)
    pocket.rotation.y = s * 0.92
    panel(pocket, 'coat', 'cloth', 0.044, 0.049, 0.009, 0.094, 0.009, 0xcac2b9)
    panel(pocket, 'coat', 'cloth', 0.041, 0.037, 0.009, 0.1, 0.01).position.y = -0.008
    panel(pocket, 'glove', 'leather', 0.046, 0.013, 0.006, 0.107, 0.01).position.y = 0.028
    oval(pocket, brass, 'gold', 0, 0.026, 0.113, 0.008, 0.008, 0.004, 8)
  } else if (code === 'officer') {
    for (const y of [-0.092, -0.071]) binding(upper, null, 'gold', 0.096, y, 0.008, brass)
  } else if (code === 'winter') {
    panel(plaque, 'coat', 'cloth', 0.046, 0.045, 0.007, 0.108, 0.01, 0xd7cad1, 0.94)
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3
      cord(
        plaque,
        linen,
        'cloth',
        [
          [-0.03 * Math.cos(a), -0.03 * Math.sin(a), 0.111],
          [0, 0, 0.116],
          [0.03 * Math.cos(a), 0.03 * Math.sin(a), 0.111],
        ],
        0.0038,
        6,
        6,
      )
    }
    oval(plaque, brass, 'gold', 0, 0, 0.119, 0.008, 0.008, 0.005, 8)
  }
}

function cuff(g, code, s) {
  // Knit inner cuff settles around the glove, even while the forearm extends.
  dye(
    loft(
      g,
      0xe4d9d6,
      'cloth',
      [
        [-0.197, 0.045],
        [-0.196, 0.054],
        [-0.191, 0.061],
        [-0.178, 0.067],
        [-0.148, 0.069],
        [-0.12, 0.07],
      ],
      18,
    ),
    'coat',
  )
  if (code === 'winter') {
    feather(g, -0.138, 0.112, 0.087)
    binding(g, 'glove', 'leather', 0.092, -0.177, 0.019)
  } else if (code === 'tech') {
    binding(g, 'coat', 'cloth', 0.106, -0.121, 0.084, chalk, 0.016)
    binding(g, 'glove', 'leather', 0.093, -0.163, 0.049, chalk, 0.009)
    binding(g, null, 'leather', 0.094, -0.151, 0.009, gunmetal)
    const tab = joint(g, '', 0, -0.162, 0)
    tab.rotation.y = 0.75 * s
    panel(tab, 'accent', 'pearl', 0.042, 0.011, 0.005, 0.094, 0.01)
  } else if (code === 'officer' || code === 'royal') {
    const court = code === 'royal',
      r = court ? 0.133 : 0.1
    binding(g, 'coat', 'velvet', r, -0.13, 0.103, 0xcfc6d4, 0.008, 26)
    for (const y of [-0.177, -0.089]) binding(g, null, 'gold', r + 0.002, y, 0.009, brass)
    if (court) {
      filigree(g, r + 0.0008, -0.134, 0.022, 10)
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5
        oval(g, brass, 'gold', r * Math.sin(a), -0.131, r * Math.cos(a), 0.005, 0.009, 0.005, 7)
      }
    } else {
      binding(g, null, 'gold', r + 0.002, -0.154, 0.012, brass)
      const tab = joint(g, '', 0, -0.119, 0)
      tab.rotation.y = s * 0.76
      star(tab, r, 0.023)
    }
  } else if (code === 'work') {
    for (const [y, r] of [
      [-0.095, 0.102],
      [-0.124, 0.101],
      [-0.151, 0.098],
    ]) {
      const roll = binding(g, null, 'cloth', r, y, 0.043, linen, 0.013)
      roll.rotation.z = s * (y + 0.22) * 0.92
    }
    binding(g, 'glove', 'leather', 0.081, -0.17, 0.029)
    oval(g, brass, 'gold', 0.066 * s, -0.125, 0.078, 0.011, 0.012, 0.009, 9)
  } else if (code === 'utility') {
    binding(g, null, 'leather', 0.094, -0.145, 0.076, linen, 0.011)
    binding(g, 'glove', 'leather', 0.077, -0.183, 0.016)
    const tab = joint(g, '', 0, -0.146, 0)
    tab.rotation.y = s * 1.16
    panel(tab, 'glove', 'leather', 0.021, 0.013, 0.005, 0.094, 0.003)
    oval(tab, brass, 'gold', 0, 0, 0.1, 0.007, 0.007, 0.005, 8)
  } else {
    binding(g, 'coat', 'leather', 0.09, -0.15, 0.069, 0xbcb4b1, 0.01)
    const tab = joint(g, '', 0, -0.151, 0)
    tab.rotation.y = s * 0.74
    panel(tab, null, 'cloth', 0.035, 0.02, 0.005, 0.091, 0.007, linen)
    panel(tab, 'accent', 'enamel', 0.015, 0.014, 0.004, 0.096, 0.002)
  }
}

export function sleeve(body, code, s, id) {
  const arm = joint(body, 'arm' + id, s * 0.255, 1.392, 0)
  const elbow = joint(arm, 'elbow' + id, 0, -0.214, 0)
  const hand = joint(elbow, 'hand' + id, 0, -0.184, 0)
  const upper = joint(arm, 'sleeve' + id)
  cloth(upper, joint(elbow, 'fore' + id), code, s)
  insignia(upper, code, s)
  cuff(joint(elbow, 'cuff' + id), code, s)
  glove(hand, s, id, code)
}
