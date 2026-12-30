// Assembled offline. The game gets seven indexed sets of limbs; uniform
// dye colours, helmet choices and character animation remain independent.
import { gear } from '../../src/figure/gear.js'
import { poseLimbs } from '../../src/figure/pose.js'
import { joint, loft, oval, cord } from './limbsClay.mjs'
import { chalk, linen, brass, ice, dye, panel } from './gearTrim.mjs'
import { sleeve } from './gearSleeve.mjs'
import { footwear } from './gearBoot.mjs'
import { limbs } from './limbs.mjs'

function leg(body, s, id, code) {
  const thigh = joint(body, 'thigh' + id, s * 0.115, 0.955, 0)
  const knee = joint(thigh, 'knee' + id, s * 0.003, -0.295, 0.022)
  const foot = joint(knee, 'boot' + id, s * 0.024, -0.345, -0.024)
  const bare = code === 'utility' || code === 'radio',
    padded = code === 'tech'
  const work = code === 'work',
    formal = code === 'officer' || code === 'royal'
  const r = bare ? 0.09 : padded ? 0.109 : formal ? 0.095 : 0.102
  const arc = Array.from({ length: 9 }, (_, i) => {
    const a = (8 - i) * 0.193
    return [-r * Math.sin(a), r * Math.cos(a)]
  })
  const thighForm = ([x, y, z]) => [
    x + 0.003 * s,
    y - 0.295,
    z + 0.022 - 0.038 * Math.max(0, y / 0.3) ** 1.45,
  ]
  const calfForm = ([x, y, z]) => {
    const t = Math.max(0, -y / 0.34)
    const b = t * t * (3 - 2 * t)
    const inside = code === 'officer' ? Math.min(1, Math.max(0, (-y - 0.07) / 0.07)) : 0
    return [
      x * (1 - 0.094 * inside) + s * (0.024 * b + 0.005 * Math.sin(Math.PI * b)),
      y,
      z * (1 - 0.11 * inside) - 0.026 * b - 0.019 * Math.sin(Math.PI * b),
    ]
  }
  const base = bare ? 0xffdbca : chalk
  const dyeKey = bare ? null : 'pants',
    finish = bare ? 'skin' : 'cloth'
  // Rounded knee caps cover the hinge throughout the walking arc.
  dye(
    loft(
      thigh,
      base,
      finish,
      [
        ...arc,
        [0.022, r, r + 0.004],
        [0.052, r + 0.001, r + 0.011],
        [0.084, r + 0.004, r + 0.017],
        [0.121, r + 0.008, r + 0.023],
        [0.155, r + 0.011, r + 0.03],
        [0.184, r + 0.012, r + 0.033],
        [0.216, r + 0.013, r + 0.034],
        [0.273, r + 0.012, r + 0.033],
        [0.334, r - 0.006, r + 0.023],
      ],
      22,
      thighForm,
    ),
    dyeKey,
  )
  dye(
    loft(
      knee,
      base,
      finish,
      [
        [-0.32, 0.069, 0.074],
        [-0.274, 0.078, 0.085],
        [-0.229, 0.086, 0.095],
        [-0.189, r * 0.99, r + 0.011],
        [-0.15, r * 1.026, r + 0.015],
        [-0.119, r * 1.025, r + 0.016],
        [-0.093, r * 1.01, r + 0.012],
        [-0.064, r * 0.995, r + 0.008],
        [-0.032, r, r + 0.004],
        ...arc.map(([y, w]) => [-y, w]).reverse(),
      ],
      22,
      calfForm,
    ),
    dyeKey,
  )
  if (bare) {
    dye(
      loft(
        thigh,
        chalk,
        'cloth',
        [
          [0.015, 0.084, 0.089],
          [0.012, 0.097, 0.105],
          [0.018, 0.104, 0.112],
          [0.027, 0.108, 0.118],
          [0.046, 0.109, 0.121],
          [0.057, 0.106, 0.119],
          [0.065, 0.108, 0.121],
          [0.088, 0.113, 0.13],
          [0.122, 0.117, 0.143],
          [0.159, 0.119, 0.15],
          [0.193, 0.119, 0.149],
          [0.228, 0.119, 0.15],
          [0.285, 0.117, 0.15],
          [0.341, 0.105, 0.128],
        ],
        22,
        thighForm,
      ),
      'pants',
    )
    dye(
      loft(
        thigh,
        0xd9d1d2,
        'cloth',
        [
          [0.027, 0.106, 0.116],
          [0.028, 0.11, 0.119],
          [0.046, 0.11, 0.122],
          [0.049, 0.107, 0.119],
        ],
        22,
        thighForm,
      ),
      'pants',
    )
    // Set-in outside seam and two rows of turned stitching on the shorts.
    const side = [
      [0.046, 0.109],
      [0.057, 0.106],
      [0.065, 0.108],
      [0.088, 0.113],
      [0.122, 0.117],
      [0.159, 0.119],
      [0.193, 0.119],
      [0.228, 0.119],
    ]
    dye(
      cord(
        thigh,
        0xbba1a4,
        'cloth',
        side.map(([y, w]) => thighForm([s * w, y, 0])),
        0.0033,
        16,
        6,
      ),
      'pants',
    )
    for (let i = 0; i < 13; i++) {
      const a = i * 0.222 - 1.33
      const upper = (a) => thighForm([Math.sin(a) * 0.109, 0.039, Math.cos(a) * 0.121])
      dye(cord(thigh, 0xffefd2, 'cloth', [upper(a - 0.073), upper(a + 0.073)], 0.00185, 2, 5), 'pants')
    }
    loft(
      knee,
      linen,
      'cloth',
      [
        [-0.304, 0.067, 0.08],
        [-0.242, 0.09, 0.1],
        [-0.201, 0.092, 0.107],
        [-0.187, 0.094, 0.108],
        [-0.181, 0.094, 0.109],
        [-0.176, 0.09, 0.104],
        [-0.182, 0.086, 0.099],
      ],
      22,
      calfForm,
    )
    for (const [y, col] of [
      [-0.198, 0xfff9eb],
      [-0.21, 0xf4d2b6],
    ]) {
      loft(
        knee,
        col,
        'cloth',
        [
          [y - 0.005, 0.091, 0.103],
          [y - 0.004, 0.094, 0.109],
          [y + 0.004, 0.094, 0.109],
          [y + 0.005, 0.091, 0.103],
        ],
        20,
        calfForm,
      )
    }
  } else if (!formal) {
    // Loose trouser knees with compression folds tucked under the boot.
    dye(
      loft(
        knee,
        chalk,
        'cloth',
        [
          [-0.303, 0.079, 0.087],
          [-0.261, 0.095, 0.101],
          [-0.239, 0.098, 0.106],
          [-0.222, 0.103, 0.112],
          [-0.203, 0.106, 0.117],
          [-0.19, 0.103, 0.113],
          [-0.178, 0.106, 0.117],
          [-0.157, 0.109, 0.122],
          [-0.139, 0.108, 0.121],
          [-0.114, 0.104, 0.116],
          [-0.097, 0.104, 0.114],
          [-0.083, 0.102, 0.112],
          [-0.064, 0.098, 0.105],
        ],
        22,
        ([x, y, z], a) => {
          const d = y + 0.015 * Math.sin(a * 2) + 0.021 * s * Math.cos(a)
          const k = (padded ? 1.06 : 1) + 0.021 * Math.cos(d * 115)
          return calfForm([x * k, y, z * k])
        },
      ),
      'pants',
    )
    if (padded) {
      const armor = joint(knee, '', s * 0.004, -0.04, 0.1)
      armor.rotation.y = s * 0.095
      panel(armor, 'pants', 'leather', 0.098, 0.11, 0.018, 0.011, 0.041, 0xb3afbb, 0.59)
      panel(armor, 'pants', 'cloth', 0.087, 0.091, 0.016, 0.026, 0.034, chalk, 0.65)
      panel(armor, null, 'pearl', 0.052, 0.008, 0.005, 0.04, 0.011, ice).position.y = 0.045
      for (const d of [-1, 1]) {
        oval(armor, ice, 'pearl', 0.064 * d, -0.051, 0.027, 0.005, 0.005, 0.005, 8)
      }
      const rail = joint(knee, '', s * 0.114, -0.062, -0.022)
      rail.rotation.y = s * 1.47
      panel(rail, 'boot', 'leather', 0.065, 0.074, 0.012, 0.002, 0.02)
      panel(rail, 'accent', 'enamel', 0.013, 0.042, 0.005, 0.016, 0.002)
    } else if (work) {
      const pocket = joint(thigh, '', s * 0.11, -0.164, 0.011)
      pocket.rotation.y = s * 1.36
      panel(pocket, 'pants', 'cloth', 0.072, 0.073, 0.015, 0.003, 0.018, 0xd5cbd2)
      panel(pocket, 'pants', 'cloth', 0.065, 0.058, 0.013, 0.014, 0.016)
      panel(pocket, 'boot', 'leather', 0.066, 0.018, 0.009, 0.025, 0.014).position.y = 0.041
      oval(pocket, brass, 'gold', 0, 0.038, 0.034, 0.009, 0.009, 0.004, 8)
    }
  } else {
    const piping = [
      [0.067, 0.002],
      [0.084, 0.004],
      [0.121, 0.008],
      [0.155, 0.011],
      [0.184, 0.012],
      [0.216, 0.013],
      [0.273, 0.012],
    ].map(([y, w]) => thighForm([s * (r + w), y, 0.004]))
    cord(thigh, brass, 'gold', piping, 0.004, 12, 6)
  }
  footwear(foot, s, code)
}

export function uniformLimbs(body, code) {
  if (code === 'sailor') return limbs(body)
  if (!gear.includes(code)) throw new Error('Unknown crew uniform ' + code)
  for (const s of [-1, 1]) {
    const id = s < 0 ? 'L' : 'R'
    sleeve(body, code, s, id)
    leg(body, s, id, code)
  }
  poseLimbs(body, 0)
}
