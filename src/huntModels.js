import { group } from './scene.js'
import { fitStock } from './foundry.js'

const schemes = {
  raider: [0x943124, 0xe57934, 0x331f26],
  bastion: [0x485561, 0xcb8d34, 0x2a343b],
  hive: [0x15605e, 0x8db561, 0x1e363d],
  ghost: [0xc4e4eb, 0x4498bd, 0x344c6d],
  apocalypse: [0x593266, 0xc357a8, 0x30293c],
  ark: [0x361f37, 0xc5244c, 0x211c34],
}
export function rivalCar(parent, d, type, x = 0, z = 0) {
  const root = group(parent, x, 0, z)
  const lead = type === 'drive'
  const [paint, accent] = schemes[d.id]
  const rig = fitStock(root, 'enemy-' + (lead ? d.id : type), lead ? 5.9 : 4.52, [paint, accent, d.accent])
  const { Hull: hull, Traverse: yaw, Slide: slide, Muzzle: muzzle } = rig.joints
  const weapon = yaw ? { yaw, slide, muzzle } : null
  return { root, hull, weapon }
}

export function interceptor(parent, fly) {
  return fitStock(parent, fly ? 'enemy-drone' : 'enemy-bug', 2.7).frame
}
