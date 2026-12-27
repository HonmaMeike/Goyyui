import { enamel } from './enamel.js'

// Keep small directional and arithmetic controls legible on any button.
const paths = {
  plus: 'M4 12h16M12 4v16',
  minus: 'M4 12h16',
  close: 'M6 6l12 12m0-12L6 18',
  check: 'M4 12l5 5L20 6',
  arrow: 'M3 12h17m-6-6 6 6-6 6',
  back: 'M21 12H4m6-6-6 6 6 6',
  reset: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
}
export function icon(name, size = 20, label) {
  if (!Object.hasOwn(paths, name)) return enamel(name, size, label) || enamel('star', size, label)
  return `<svg width="${size}" height="${size}" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`
}
