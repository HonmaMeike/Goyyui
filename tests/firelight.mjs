import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { WeaponFx } from '../src/weaponFx.js'
import { blast, flight } from '../src/ballistics.js'
import { gunIds } from '../src/fleetCatalog.js'

const camera = new T.PerspectiveCamera(42, 0.5, 0.1, 200)
camera.position.set(2, 10, 18)
camera.lookAt(0, 2, 0)
const muzzle = new T.Vector3(-4, 3, 0)
const armor = new T.Vector3(6, 2, 1)
const plates = (fx) => {
  const { array, stride } = fx.field.data
  return Array.from({ length: fx.info().lightField.visible }, (_, i) =>
    array.slice(i * stride, (i + 1) * stride),
  )
}
const idle = (fx) => {
  assert.deepEqual(fx.fireColor.toArray(), [0, 0, 0])
  assert.deepEqual(fx.firePosition.toArray(), [0, 0, 0, 0])
}

test('the strongest local pulse follows the firing socket and hit, then clears in place', () => {
  const scene = new T.Scene()
  const fx = new WeaponFx(scene)
  const { fireColor, firePosition } = fx
  idle(fx)
  fx.fire('rocket', muzzle, [armor], 0xff6000)
  fx.fire('burst', armor, [muzzle])
  fx.draw(camera)
  assert.deepEqual(firePosition.toArray().slice(0, 3), muzzle.toArray())
  assert(firePosition.w > 0 && fireColor.r > fireColor.g && fireColor.b === 0)
  fx.advance(flight.rocket * 0.6)
  fx.draw(camera)
  idle(fx)
  assert(plates(fx).some((p) => p[3] === 10))
  fx.advance(flight.rocket * 0.4 + 0.11)
  fx.draw(camera)
  assert.deepEqual(firePosition.toArray().slice(0, 3), armor.toArray())
  const layers = plates(fx)
  assert(layers.some((p) => p[3] === 9))
  const wave = layers.filter((p) => p[3] === 2)
  assert.equal(wave.length, 1)
  const radius = blast(fx.shots[0]).radius * (1 - 0.8 ** 3)
  assert(Math.abs(wave[0][4] * 0.815 - radius) < 1e-5)
  const pulse = fireColor.clone()
  fx.advance(0)
  fx.draw(camera)
  assert.deepEqual(plates(fx), layers)
  assert(pulse.equals(fireColor))
  assert(fx.shard.count > 0)
  fx.sparksEnabled = false
  fx.draw(camera)
  assert.equal(fx.shard.count, 0)
  assert(plates(fx).some((p) => p[3] === 9))
  fx.reduced = true
  fx.draw(camera)
  idle(fx)
  assert.deepEqual(plates(fx), [])
  fx.reduced = false
  fx.draw(camera)
  assert(firePosition.w > 0)
  fx.clear()
  idle(fx)
  assert.equal(fx.firePosition, firePosition)
  assert.equal(fx.fireColor, fireColor)
  fx.destroy()
  assert.equal(scene.children.length, 0)
})

test('staggered volleys for every turret share the existing batches and leave no light after expiry', () => {
  const scene = new T.Scene()
  const fx = new WeaponFx(scene)
  const children = scene.children.slice()
  for (const gun of gunIds) {
    fx.clear()
    for (let i = 0; i < 16; i++) {
      fx.advance(0.016)
      fx.fire(gun, muzzle, [armor, armor, armor, armor])
    }
    for (let i = 0; i < 40; i++) {
      fx.draw(camera)
      const { visible, overflow } = fx.info().lightField
      assert(visible <= 64, gun)
      assert.equal(overflow, 0)
      assert(fx.field.data.array.every(Number.isFinite))
      assert(fx.fireColor.toArray().every(Number.isFinite))
      assert(fx.firePosition.toArray().every(Number.isFinite))
      fx.advance(1 / 24)
    }
    fx.draw(camera)
    idle(fx)
    assert.equal(fx.info().lightField.visible, 0)
  }
  assert.equal(children.length, 7)
  assert(children.every((mesh, i) => mesh === scene.children[i]))
  fx.destroy()
})

test('a main gun submitted before the turret pass can illuminate its socket and its target', () => {
  const fx = new WeaponFx(new T.Scene())
  const g = { beam: 0x43deff, wind: 0.34, travel: 0.29 }
  const u = new T.Vector3(0, 1, 0)
  const v = new T.Vector3(0, 0, 1)
  const submit = (age) => {
    fx.field.cannon({ k: 0, age }, g, muzzle, armor, u, v, muzzle, [])
    fx.draw(camera)
    return fx.firePosition.toArray().slice(0, 3)
  }
  fx.fire('burst', armor, [muzzle])
  assert.deepEqual(submit(g.wind), muzzle.toArray())
  fx.advance(g.travel + 0.05)
  assert.deepEqual(submit(g.wind + g.travel + 0.05), armor.toArray())
  fx.advance(1)
  fx.draw(camera)
  idle(fx)
  fx.destroy()
})
