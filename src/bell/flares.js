import { audio } from '../audio.js'
import { vec } from '../scene.js'
import { chime } from './chimes.js'

const colors = [0xffa035, 0x9af3ff, 0xba8dff, 0x95eaff, 0xff6131, 0xffe578, 0xfff3ba, 0xff81be]
const types = [null, null, 'arc', 'frost', 'ember', 'swarm', null, 'orbit']
export function bellFlare(world, key, data) {
  const { view: v, still, battle: b } = world
  const quiet = still || v.preferences?.cinema === false
  const from = vec(world.cars[0].root.position.x, 2.9, 0)
  if (key === 'bellWarn') chime(data.type === 'echo' ? 'echo' : 'alarm')
  if (key === 'bellLeave' || key === 'bellRequest') chime('horn')
  if (key === 'bellBoard') chime('boarding')
  if (key === 'bellChoice' || key === 'bellPhase') chime('call')
  if (key === 'bellWrong') chime('mist')
  if (key === 'bellDash') audio.fx('dodge')
  if (key === 'bellStrike') {
    chime(data.guard === 2 ? 'clear' : 'break')
    if (!quiet && data.guard !== 2) v.kick(0.21)
  }
  if (key === 'bellSink') chime('break')
  if (key === 'bellForm') {
    if (quiet) return
    const { k, targets } = data
    const gold = colors[k]
    const pts = targets
      .slice(0, v.eco ? 1 : k === 5 ? 6 : 3)
      .map((e) => (e.bellHeart ? world.leviathan.point() : vec(e.x, e.y, e.z)))
    if (pts.length) {
      if (k === 4) for (const target of pts) v.streak(from, target, gold, 0.21, 0.33)
      else v.ordnance.fire(types[k], from, pts)
    } else {
      for (const car of world.cars) {
        const x = car.root.position.x
        v.wave(x, 1.1, 0, gold, 3.3, 0.47, 0.07, 0.55)
        if (!v.eco) v.burst(x, 2.3, 0, gold, 4, 0.53)
      }
    }
  }
  if (key === 'bellShore') {
    chime(data.gun ? 'shore' : 'clear')
    const { e } = data
    const p = e.bellHeart ? world.leviathan.point() : vec(e.x, e.y, e.z)
    if (!quiet) {
      if (data.gun) {
        v.wave(p.x, p.y, p.z, 0xffab44, 7, 0.72)
        v.burst(p.x, p.y, p.z, 0xffb453, v.eco ? 10 : 24, 1.21)
      } else {
        v.wave(0, 0.42, 0, 0xffe293, 22, 1.1, 0.1, 0.66)
        for (const enemy of data.targets.slice(0, v.eco ? 3 : 10))
          v.burst(enemy.x, enemy.y, enemy.z, 0xffecaf, 3, 0.55)
      }
    }
    if (v.preferences?.numbers)
      v.number(p.x, p.y + 0.5, p.z, data.gun ? '岸炮齐射' : '灯塔照明', '#ffefa4', true)
  }
  if (key === 'bellResult') {
    if (!data.win) return audio.fx('lose')
    if (b.bell.leg === 5) chime('home')
    else audio.fx('inRange')
  }
}
