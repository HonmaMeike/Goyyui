import { ceremony, silkDress } from './robe.mjs'
import { marshal, gown, regalia, hanfu, festival } from './outfitCeremony.mjs'
import { mechanic, apron, scholar, explorer, frost, scout } from './outfitTrades.mjs'
import { base } from './outfitTailor.mjs'
import { courier, relay, radio, medic } from './outfitUtility.mjs'
import { wardrobe } from './wardrobe.mjs'

const patterns = {
  ceremony,
  silkDress,
  hanfu,
  festival,
  marshal,
  gown,
  regalia,
  forgeApron: (g) => mechanic(g, 0x462c3b),
  mechanic,
  apron,
  scholar,
  explorer,
  frost,
  scout,
  courier,
  relay,
  radio,
  medic,
}
export function costume(body, code) {
  if (code === 'sailor') return wardrobe(body)
  const tailor = patterns[code]
  if (!tailor) throw Error('Unknown clothing cut ' + code)
  base(body)
  tailor(body)
}
