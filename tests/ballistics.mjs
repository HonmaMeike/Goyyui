import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { flight, landShots, launch, supportImpact } from '../src/ballistics.js'
import { Expedition, lock } from '../src/fleetBattle.js'
import { gunIds } from '../src/fleetCatalog.js'
import { newFleet } from '../src/fleetState.js'
import { WeaponFx } from '../src/weaponFx.js'

const near = (x, y) => assert(Math.abs(x - y) < 1e-6, x + ' != ' + y)
function scene(gun, mod = 0, refit = 0) {
  const events = []
  const b = new Expedition(newFleet(), (name, data) => events.push({ name, data }))
  const t = { ...b.kit.turrets[0], gun, mod, refit, hit: 100 }
  const c = { last: -1, streak: 0 }
  const swarm = Array.from({ length: 7 }, (_, i) => ({
    ...b.enemies[0],
    id: i + 1,
    x: i * 1.5,
    z: 6,
    age: 1,
    hp: 10000,
    max: 10000,
  }))
  b.enemies = swarm
  const fire = () => b.fire(t, swarm[0], c)
  const land = () => landShots(b, flight[gun])
  return { b, t, swarm, events, fire, land }
}
for (const gun of gunIds) {
  test(gun + ': damage and status start at impact and have one settlement', () => {
    const { b, swarm, events, fire } = scene(gun)
    fire()
    assert.equal(b.inFlight.length, 1)
    assert.equal(events.at(-1).name, 'fire')
    assert(swarm[0].incoming > 0)
    landShots(b, flight[gun] - 0.001)
    assert(swarm.every((e) => e.max === e.hp && !e.burn && !e.slow && !e.flash))
    landShots(b, 0.001)
    assert.equal(b.inFlight.length, 0)
    assert(swarm[0].hp < swarm[0].max)
    assert(swarm.every((e) => !e.incoming))
    assert.equal(events.at(-1).name, 'volleyHit')
    const hits = events.at(-1).data.cluster
    assert(hits.every((hit) => hit.amount > 0))
    near(
      b.dealt,
      hits.reduce((sum, h) => sum + h.amount, 0),
    )
    const damage = b.dealt
    landShots(b, 10)
    near(b.dealt, damage)
  })
}
test('star traits change actual impacts and stack with ammunition specializations', () => {
  function exercise(gun, mod, bonus) {
    const { fire, land, swarm, events, t } = scene(gun, mod)
    t.bonus = bonus
    if (gun === 'arc')
      swarm.forEach((v, i) => {
        v.x = i * 7
      })
    if (gun === 'flak') swarm[0].kind = 'fly'
    if (gun === 'rail') swarm[0].kind = 'brute'
    const count = gun === 'laser' ? 6 : 1
    for (let i = 0; i < count; i++) {
      fire()
      land()
    }
    const { cluster: hits } = events.at(-1).data
    return { hits: hits.length, power: hits[0].power, slow: swarm[0].slow, burn: swarm[0].burn }
  }
  for (const [gun, key] of [
    ['rocket', 'hits'],
    ['frost', 'slow'],
    ['ember', 'burn'],
    ['flak', 'power'],
    ['rail', 'power'],
    ['laser', 'power'],
    ['arc', 'hits'],
  ]) {
    for (const mod of [0, 1, 2]) {
      const normal = exercise(gun, mod, 0)
      const elite = exercise(gun, mod, 3)
      assert(elite[key] > normal[key], gun + ' mod ' + mod)
    }
  }
  near(exercise('frost', 1, 3).slow, 3.95)
  near(exercise('ember', 1, 3).burn, 4.5)
})
test('blast follows the moving target, checking bystanders only on arrival', () => {
  const { fire, swarm, land } = scene('rocket')
  const [target, left, entered, justOut] = swarm
  left.x = 1
  entered.x = 14
  fire()
  target.x = 13
  justOut.x = 16.8001
  land()
  assert.equal(left.hp, left.max)
  assert.equal(justOut.hp, justOut.max)
  near(entered.max - entered.hp, 75)
  near(target.max - target.hp, 100)
})
test('queued lethal damage redirects the next gun except on manual override, and a dead target scores once', () => {
  const { b, fire, land, swarm } = scene('burst')
  const [target, next] = swarm
  target.hp = 30
  assert.equal(lock(swarm, 'weak'), target)
  fire()
  assert.equal(lock(swarm, 'weak'), next)
  assert.equal(lock(swarm, 'weak', target.id), target)
  fire()
  b.refit()
  assert.equal(b.inFlight.length, 2)
  land()
  assert.equal(b.defeated, 1)
  assert.equal(b.s.kills, 1)
  assert.equal(target.incoming, 0)
  assert.equal(b.dealt, 30)
  b.start()
  assert(!b.inFlight.length)
  b.fire(b.kit.turrets[0], b.enemies[0], { last: -1, streak: 0 })
  assert.equal(b.inFlight.length, 1)
  b.start()
  land()
  assert.equal(b.dealt, 0)
})
test('eight specializations have distinct effects, including additional targets and longer status effects', () => {
  function exercise(gun, mod) {
    const { fire, land, swarm, events } = scene(gun, mod)
    if (gun === 'flak') for (const e of swarm) e.kind = 'fly'
    if (gun === 'laser') {
      fire()
      land()
    }
    fire()
    land()
    const { cluster: hits } = events.at(-1).data
    return { hits, slow: swarm[0].slow, burn: swarm[0].burn, power: hits[0].power }
  }
  for (const [gun, counts] of Object.entries({
    burst: [1, 2],
    rocket: [3, 4],
    rail: [1, 2],
    flak: [2, 3],
    arc: [4, 6],
  })) {
    const [normal, special] = [0, 1].map((m) => exercise(gun, m).hits)
    assert.deepEqual([normal.length, special.length], counts, gun)
    assert.equal(new Set(special.map((h) => h.e.id)).size, special.length)
  }
  for (const [gun, key, values] of [
    ['laser', 'power', [130, 160]],
    ['frost', 'slow', [2, 3.2]],
    ['ember', 'burn', [2.4, 3.6]],
  ]) {
    assert.deepEqual(
      [0, 1].map((m) => exercise(gun, m)[key]),
      values,
    )
  }
})
test('precision applies to focused direct hits and bosses only, armor checks each victim of a blast', () => {
  for (const kind of ['bug', 'fly', 'brute', 'queen', 'titan']) {
    const { b, fire, swarm, land, events } = scene('rocket', 2, 2)
    const [primary, heavy, normal] = swarm
    primary.kind = kind
    heavy.kind = 'brute'
    const armor = ['brute', 'queen', 'titan'].includes(kind) ? 1.2 : 1
    fire()
    near(primary.incoming, 100 * armor * (['queen', 'titan'].includes(kind) ? 1.35 : 1))
    land()
    b.focus = primary.id
    fire()
    near(primary.incoming, 135 * armor)
    land()
    const { cluster } = events.at(-1).data
    near(cluster.find((h) => h.e === heavy).power, 90)
    near(cluster.find((h) => h.e === normal).power, 75)
  }
  const { swarm, fire, land } = scene('ember', 0, 2)
  swarm[1].kind = 'brute'
  fire()
  land()
  near(swarm[0].flame, 160)
  near(swarm[1].flame, 192)
})

test('station guns and the driver resolve at impact, including the last shot of a titan interrupt', () => {
  const titan = { x: 1, z: 2, hp: 100, direct: 3, windup: 0.6 }
  const b = {
    enemies: [titan],
    inFlight: [],
    hits: [],
    interrupts: 0,
    cancelHeavy(e) {
      this.interrupts++
      e.windup = 0
      e.direct = 0
    },
    hit(e, d, manual) {
      this.hits.push({ e, d, manual })
      e.hp -= d
      if (e.hp <= 0) this.enemies.splice(this.enemies.indexOf(e), 1)
    },
  }
  const fire = (gun) =>
    launch(b, { gun, core: gun === 'cannon', manual: gun === 'cannon' }, [{ e: titan, power: 18 }])
  const tick = (dt) => landShots(b, dt, supportImpact)
  fire('cannon')
  tick(flight.cannon / 2)
  assert.equal(titan.hp, 100)
  assert.equal(b.interrupts, 0)
  tick(flight.cannon / 2)
  assert.equal(titan.hp, 82)
  assert.equal(b.interrupts, 1)
  assert(b.hits[0].manual)
  fire('cannon')
  tick(flight.cannon)
  assert.equal(titan.direct, 0, 'a late shell cannot interrupt the next charge')
  const near1 = { x: 0, z: 1, hp: 15 },
    near2 = { x: 4, z: 2, hp: 10 },
    far = { x: 5, z: 2, hp: 30 }
  b.enemies.push(near1, near2, far)
  fire('frost')
  tick(flight.frost)
  assert.deepEqual(b.enemies, [titan, far])
  near(titan.slow, 2.23)
  assert(!far.slow)
  assert.equal(titan.incoming, 0)
  fire('burst')
  tick(flight.burst)
  assert.equal(titan.hp, 28)
})

const camera = new T.PerspectiveCamera()
const start = new T.Vector3(0, 2, 0)
const targets = Array.from({ length: 6 }, (_, i) => new T.Vector3(9, i, 2 * i))
function checkBuffers(fx) {
  for (const batch of fx.batches) {
    for (const buffer of [batch.instanceMatrix, batch.instanceColor]) {
      assert(batch.count <= buffer.count)
      assert(buffer.array.subarray(0, batch.count * buffer.itemSize).every(Number.isFinite))
    }
  }
}
test('3D flight paths have distinct geometry, track moving targets and expire after impact', () => {
  const fx = new WeaponFx(new T.Scene())
  const signatures = new Set()
  for (const gun of gunIds) {
    const points = targets.slice(0, { arc: 4, flak: 2 }[gun] || 1).map((p) => p.clone())
    fx.fire(gun, start, points)
    points[0].x = 10
    fx.advance(flight[gun] * 0.8)
    fx.draw(camera)
    checkBuffers(fx)
    near(fx.shots[0].b.x, 10)
    signatures.add(fx.info().instances.join('-'))
    if (gun === 'burst') assert.equal(fx.shard.count, 6)
    if (gun === 'arc') assert(fx.bolt.count >= 12)
    if (gun === 'flak') assert.equal(fx.body.count, 2)
    if (gun === 'rail') assert(fx.hoop.count >= 3)
    if (gun === 'rocket') {
      const m = new T.Matrix4()
      fx.body.getMatrixAt(fx.body.count - 2, m)
      assert(m.elements[13] > start.y, 'rocket should arc above the launcher')
    }
    fx.advance(flight[gun] * 0.2 + 0.05)
    fx.draw(camera)
    checkBuffers(fx)
    assert(fx.info().instances.some((n) => n > 0))
    fx.advance(1)
    fx.draw(camera)
    assert(fx.info().instances.every((n) => n === 0))
  }
  assert.equal(signatures.size, gunIds.length)
  fx.destroy()
})
test('repeated 62-gun volleys stay within a fixed geometry budget at both detail levels', () => {
  for (const reduced of [false, true]) {
    const world = new T.Scene(),
      fx = new WeaponFx(world, reduced)
    const children = world.children.slice()
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 62; j++) fx.fire(gunIds[i % gunIds.length], start, targets, undefined, 1)
      fx.advance(1 / 24)
      fx.draw(camera)
      assert(fx.shots.length <= 52)
      checkBuffers(fx)
      assert.equal(world.children.length, 5)
      assert(children.every((child, k) => child === world.children[k]))
    }
    assert.equal(
      Object.values(fx.fired).reduce((a, b) => a + b),
      32 * 62,
    )
    fx.clear()
    assert.equal(fx.shots.length, 0)
    assert(fx.info().instances.every((n) => n === 0))
    fx.destroy()
  }
})
