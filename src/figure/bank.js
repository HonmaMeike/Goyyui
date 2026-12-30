import { cuts } from './cuts.js'
import { outfits } from './outfits.js'
import { gear } from './gear.js'
import { gripsA } from './gripsA.js'
import { gripsB } from './gripsB.js'
import { gripsC } from './gripsC.js'
import { trim } from './trim.js'

export const dyeKeys = [
  '',
  'hair',
  'coat',
  'accent',
  'skin',
  'boot',
  'glove',
  'pants',
  'scarf',
  'hat',
  'badge',
  'optic',
  'beard',
  'metal',
  'prop',
  'lining',
]
export function wardrobeFor(id) {
  if (id === 12) return ['sailor']
  return [
    'face',
    'cut-' + cuts[id],
    'gear-' + gear[id],
    'dress-' + outfits[id],
    'sig-' + id,
    ...trim[id]
      .split(' ')
      .filter(Boolean)
      .map((key) => 'trim-' + key),
  ]
}

// Targets are measured at the centre of the palm, in body coordinates.
export const handles = {
  ...gripsA,
  ...gripsB,
  ...gripsC,
  0: [-0.183, -0.025, 0, 0.183, -0.025, 0, 0, -0.005, -0.01],
  2: [-0.15, -0.055, 0, 0.065, -0.142, 0, 0.038, 0.055, 0.001],
}
const mementos = { 0: 'drone', 2: 'rocket' }
for (const [id, grip] of Object.entries(handles)) {
  if (grip && ![0, 1, 2].includes(Number(id))) mementos[id] = 'item' + id
}
const tools = { read: 'book', fix: 'hammer', eat: 'spoon', serve: 'tray' }
export function propFor(id, action) {
  return action === 'hello' ? mementos[id] : tools[action]
}
export const wardrobeKeys = [
  ...new Set(Array.from({ length: 80 }, (_, i) => wardrobeFor(i)).flat()),
  ...[...Object.values(tools), ...Object.values(mementos)].map((key) => 'prop-' + key),
]
