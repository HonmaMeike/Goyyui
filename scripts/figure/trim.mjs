import { dynasty } from './dynasty.mjs'
import { ornaments } from './ornaments.mjs'
import { mascots } from './mascots.mjs'
import { routeHat } from './routes.mjs'
import { optics } from './opticians.mjs'
import { millinery } from './millinery.mjs'
import { set, petals, gilt } from './jewels.mjs'

export function headwear(head, key) {
  if (
    dynasty(head, key) ||
    optics(head, key) ||
    millinery(head, key) ||
    ornaments(head, key) ||
    mascots(head, key) ||
    routeHat(head, key)
  )
    return
  if (key === 'hatgoggles') return optics(set(head, 0, 12, 45), 'goggles')
  if (key === 'snowgoggles') return optics(set(head, 0, 13, 42), 'sunglasses')
  if (key === 'daisy') return petals(set(head, 80, 43, 88, 0.14, 0.51), 'badge', 21, gilt, 'enamel', 5)
  throw Error('Unknown crew trim ' + key)
}
