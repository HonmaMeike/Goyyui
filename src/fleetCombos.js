import { airborne } from './fleetRoutes.js'

// Derived from the current formation, never purchased or saved separately.
// Each weapon has exactly one partner. Multiple copies of the same pair on
// a single carriage do not stack a bonus on the same projectile.
export const combinations = [
  {
    name: '碎冰',
    source: 'frost',
    gun: 'rail',
    boost: 50,
    when: '磁轨命中减速目标',
    ready: (e) => e.slow > 0,
  },
  {
    name: '引爆',
    source: 'ember',
    gun: 'rocket',
    boost: 35,
    when: '火箭命中燃烧目标，含溅射',
    ready: (e) => e.burn > 0 || e.embers?.some((b) => b.time > 0),
  },
  { name: '防空电网', source: 'flak', gun: 'arc', boost: 60, when: '电弧跳至空中目标', ready: airborne },
  {
    name: '激光指引',
    source: 'laser',
    gun: 'burst',
    boost: 40,
    when: '机炮追击激光在 1.5 秒内照射过的目标',
    ready: (e, time) => time < e.litUntil,
  },
]

export function pairFor(gun) {
  return combinations.find((p) => p.source === gun || p.gun === gun)
}
export function readyPair(car, pair) {
  return (
    car.lv >= 6 &&
    [pair.source, pair.gun].every((gun) => car.mounts.some((m) => m.gun === gun && m.op !== null))
  )
}
export function linked(car, gun) {
  if (car.lv < 6) return null
  const pair = pairFor(gun)
  return readyPair(car, pair) ? pair.gun : null
}
export function respond(t, e, time) {
  if (!t.link) return null
  if (t.gun === 'laser') e.litUntil = time + 1.5
  if (t.gun !== t.link) return null
  const pair = pairFor(t.gun)
  return pair.ready(e, time) ? pair : null
}
