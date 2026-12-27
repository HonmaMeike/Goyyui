import { advanceCar, unlock } from './gear-fixture.mjs'
import test from 'node:test'
import { landShots } from '../src/ballistics.js'
import assert from 'node:assert/strict'
import { talents, talentDelay } from '../src/fleetTalents.js'
import { passengers } from '../src/fleetCast.js'
import { newFleet, stats, assign, upgrade, install, sendTrip, accrue, endTrip } from '../src/fleetState.js'
import { Expedition } from '../src/fleetBattle.js'
import { validFleet } from '../src/fleetSave.js'

function encounter() {
  const s = newFleet(100)
  const b = new Expedition(s)
  const e = b.enemies[0]
  b.enemies = [e]
  b.time = 9
  Object.assign(e, { kind: 'bug', side: 1, z: 7, hp: 6000, max: 10000 })
  return { s, b, e, t: b.kit.turrets[0] }
}

const fixtures = {
  heavy(b, e) {
    e.kind = 'brute'
  },
  swarm(b, e) {
    b.enemies.push({ ...e, id: 2 }, { ...e, id: 3 })
  },
  air(b, e) {
    e.kind = 'fly'
  },
  critical(b) {
    b.hp = b.kit.hp * 0.69
  },
  first(b) {
    b.time = 7
  },
  late(b) {
    b.time = 13
  },
  lock(b, e) {
    b.target(e.id)
  },
  fresh(b, e) {
    e.hp = e.max
  },
  close(b, e) {
    e.z = 3
  },
  finish(b, e) {
    e.hp = e.max * 0.41
  },
}
test('all 80 first letters unlock unique playable skills. Every trigger, effect and cooldown is exercised', () => {
  assert.equal(talents.length, 80)
  assert.deepEqual(
    talents.map((t) => t.id),
    passengers.map((p) => p.id),
  )
  assert.equal(new Set(talents.map((t) => t.detail)).size, 80)
  assert.equal(new Set(talents.map((t) => t.effect)).size, 8)
  for (const talent of talents) {
    const { id, trigger, effect } = talent
    const { s, b, e } = encounter()
    s.copies[id] = 1
    for (const slot of [-1, 0])
      if ((slot < 0 ? s.cars[1].work : s.cars[1].mounts[0].op) !== id) {
        assert(assign(s, 'guard', slot, id))
        break
      }
    assert(!stats(s).turrets[0].talents.includes(id))
    s.mail = [id]
    assert(validFleet(s))
    b.refit()
    const t = b.kit.turrets[0],
      c = b.cannons.get(t.key)
    assert.deepEqual(t.talents, [id])
    assert(!talent.ready(b, e))
    b.fire(t, e, c)
    assert.equal(b.lastTalent, null)
    fixtures[trigger](b, e)
    assert(talent.ready(b, e), trigger)
    let detail
    b.notify = (action, data) => {
      if (action === 'fire') detail = data
    }
    const before = e.z
    const reload = b.fire(t, e, c)
    landShots(b, 1)
    assert.deepEqual(detail.talents, [id])
    assert.equal(b.lastTalent.id, id)
    assert.equal(b.nextTalent.get(id), b.time + talentDelay)
    const base = t.hit * (trigger === 'heavy' ? 0.81 : trigger === 'lock' ? 1.22 : 1)
    switch (effect) {
      case 'power':
        assert(Math.abs(detail.cluster[0].amount - base * 1.65) < 1e-6)
        break
      case 'push':
        assert.equal(e.z, before + 1.6)
        assert(!e.mark)
        assert(e.wait >= 1.8)
        break
      case 'ice':
        assert.equal(e.slow, 2)
        break
      case 'fire': {
        const hp = e.hp
        assert.equal(e.embers.length, 1)
        b.move(e, 0.1)
        assert(e.hp < hp)
        break
      }
      case 'spot':
        assert.equal(e.exposed, 3)
        assert(Math.abs(detail.cluster[0].amount - base * 1.18) < 1e-6)
        break
      case 'echo':
        assert.equal(detail.cluster.length, 2)
        break
      case 'shield':
        assert.equal(b.shield, b.kit.hp * 0.02)
        break
      case 'rush':
        assert.equal(reload, 0.55)
        break
      default:
        assert.fail('unverified talent ' + id)
    }
    b.fire(t, e, c)
    assert.equal(detail.talents, undefined, 'must not trigger again before cooldown')
  }
})

test('the bench covers all guns on one car, turret operators cover one gun, changing duty cannot reset the timer', () => {
  const { s, b, e } = encounter()
  assert(upgrade(s, 'engine', 2))
  assert(advanceCar(s, 'guard', 2))
  assert(assign(s, 'guard', -1, 12))
  assert(unlock(s, 'car', 'sprayer'))
  assert(install(s, 'guard', 1, 'burst'))
  s.mail = [12, 4]
  assert(validFleet(s))
  b.refit()
  const [a, d, other] = b.kit.turrets
  assert.deepEqual(a.talents, [12, 4])
  assert.deepEqual(d.talents, [12])
  assert.deepEqual(other.talents, [])
  b.time = 2
  b.focus = e.id
  const shots = []
  b.notify = (action, data) => {
    if (action === 'fire') shots.push(data.talents)
  }
  b.fire(a, e, b.cannons.get(a.key))
  assert.deepEqual(shots.pop(), [12, 4])
  b.fire(d, e, b.cannons.get(d.key))
  assert.equal(shots.pop(), undefined)
  assert(assign(s, 'guard', 1, 12))
  b.refit()
  b.time += talentDelay - 0.1
  b.fire(b.kit.turrets[1], e, b.cannons.get(d.key))
  assert.equal(shots.pop(), undefined)
  b.time += 0.2
  b.fire(b.kit.turrets[1], e, b.cannons.get(d.key))
  assert.deepEqual(shots.pop(), [12])
})
test('shield cap, absorption and full reset between stages', () => {
  const { s, b, e } = encounter()
  s.copies[44] = 1
  s.mail = [44]
  assert(assign(s, 'guard', 0, 44))
  b.refit()
  const t = b.kit.turrets[0]
  for (let i = 0; i < 8; i++) {
    e.hp = e.max
    b.fire(t, e, b.cannons.get(t.key))
    b.time += 4.5
  }
  assert.equal(b.shield, b.kit.hp * 0.12)
  const old = b.shield
  e.wait = 0
  e.z = 2
  b.move(e, 0.01)
  assert.equal(b.hp, b.kit.hp)
  assert.equal(b.shield, old - 14)
  b.shield = 5
  e.wait = 0
  b.move(e, 0.01)
  assert.equal(b.hp, b.kit.hp - 9)
  assert.equal(b.shield, 0)
  b.start()
  assert.equal(b.lastTalent, null)
  assert.equal(b.nextTalent.size, 0)
})
test('the first field trip, letter and return to duty connect to the automatic battle', () => {
  const s = newFleet(100)
  assert(assign(s, 'engine', -1, null))
  assert(sendTrip(s, 0, 12))
  accrue(s, 60101)
  assert(endTrip(s, 12).fresh)
  assert(assign(s, 'guard', -1, 12))
  const b = new Expedition(s)
  for (let i = 0; i < 61; i++) b.tick(1 / 60)
  assert.equal(b.lastTalent.id, 12)
  assert(validFleet(s))
})
