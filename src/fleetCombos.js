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
  {
    name: '坍缩轰炸',
    source: 'void',
    gun: 'orbit',
    boost: 46,
    when: '轨道炮击中引力井压制的目标',
    ready: (e, time) => time < e.voidUntil && e.slow > 0,
  },
  {
    name: '蜂群校射',
    source: 'swarm',
    gun: 'barrage',
    boost: 38,
    when: '火箭巢追击无人机 1.5 秒内标记的目标',
    ready: (e, time) => time < e.swarmUntil,
  },
  {
    name: '熔甲贯穿',
    source: 'plasma',
    gun: 'gauss',
    boost: 45,
    when: '电磁主炮命中 1.5 秒内被等离子击中的敌人',
    ready: (e, time) => time < e.plasmaUntil,
  },
  {
    name: '蚀骨锯链',
    source: 'acid',
    gun: 'saw',
    boost: 42,
    when: '锯刃命中 1.5 秒内被腐蚀云标记的目标',
    ready: (e, time) => time < e.acidUntil,
  },
]

export function pairFor(gun) {
  return combinations.find((p) => p.source === gun || p.gun === gun)
}
export function readyPair(car, pair, cars = [car], disabled) {
  if (!pair || disabled?.has(car.id)) return false
  const has = (c, gun) => c.mounts.some((m) => m.gun === gun && m.op !== null)
  return cars.some(
    (other, i) =>
      Math.abs(i - cars.indexOf(car)) === 1 &&
      !disabled?.has(other.id) &&
      Math.max(car.lv, other.lv) >= 6 &&
      ((has(car, pair.source) && has(other, pair.gun)) || (has(car, pair.gun) && has(other, pair.source))),
  )
}
export function linked(car, gun, cars, disabled) {
  const pair = pairFor(gun)
  return readyPair(car, pair, cars, disabled) ? pair.gun : null
}
export function respond(t, e, time) {
  if (!t.link) return null
  if (t.gun === 'laser') e.litUntil = time + 1.5
  else if (['void', 'swarm', 'plasma', 'acid'].includes(t.gun)) e[t.gun + 'Until'] = time + 1.5
  if (t.gun !== t.link) return null
  const pair = pairFor(t.gun)
  return pair.ready(e, time) ? pair : null
}
