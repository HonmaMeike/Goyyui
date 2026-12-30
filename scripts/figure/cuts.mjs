import { court, heron, camellia } from './cutsFestival.mjs'
import { longStyles } from './cutsLength.mjs'
import { styles } from './cutsStyles.mjs'
import * as T from 'three'
import { hairstyle } from './hair.mjs'
import { mechanic, pilot, comet } from './cutsExpress.mjs'
import { fitCap } from './cutsShape.mjs'
const recipes = {
  court,
  heron,
  camellia,
  ...longStyles,
  ...styles,
  mechanic,
  pilot,
  comet,
  sailor: hairstyle,
}
const capped = new Set(['fleece', 'waves', 'bonnet', 'braids', 'wild', 'rustic', 'weathered', 'blunt'])
export function haircut(head, code) {
  if (!Object.hasOwn(recipes, code)) throw Error('Unknown haircut ' + code)
  const hair = new T.Group()
  recipes[code](hair)
  if (capped.has(code)) fitCap(hair)
  head.add(hair)
}
