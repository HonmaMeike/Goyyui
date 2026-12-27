// Isolated WebGL exercise. Use production meshes, real cameras and both
// directions without touching player storage or building the offline HTML.
import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { play } from './play.mjs'

const src = fileURLToPath(new URL('../src', import.meta.url))
const assets = new URL('../assets/foundry/', import.meta.url)
const stock = {}
for (const f of await readdir(assets))
  if (f.endsWith('.gz')) stock[f.slice(0, -3)] = (await readFile(new URL(f, assets))).toString('base64')
const bundle = await build({
  stdin: {
    resolveDir: src,
    contents: `
      export {FleetWorld} from './fleetWorld.js'
      export {Expedition} from './fleetBattle.js'
      export {TrainCamera} from './trainCamera.js'
      export {newFleet} from './fleetState.js'
      export {createCar} from './fleetGear.js'
      export {carIds} from './fleetCatalog.js'
      export {startFreighter,stepFreighter,guardTrain} from './freightRun.js'
      export {prepareRide} from './lineBattle.js'
      export {forecastLeg} from './railNetwork.js'`,
  },
  bundle: true,
  format: 'iife',
  globalName: 'Probe',
  minify: true,
  write: false,
})
const { browser, p, dir, errors, touch } = await play()
try {
  await p.setContent(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;overflow:hidden}canvas{display:block;width:100vw;height:100vh}</style>
    <div id="stage"></div><div id="marks"></div><div id="numbers"></div>
    <script type="application/octet-stream" id="foundry">${JSON.stringify(stock)}</script>`)
  await p.addScriptTag({ content: bundle.outputFiles[0].text })
  await p.evaluate(() => {
    const { FleetWorld, Expedition, TrainCamera, newFleet } = Probe
    const state = newFleet(1738000000000)
    const b = new Expedition(state)
    const world = new FleetWorld(b, new TrainCamera(document.body, () => null))
    window.world = world
    world.display('fight')
    b.time = 3.68
    b.advanceWave()
  })
  const endpoints = [
    [1, 5],
    [8, 15],
    [16, 23],
    [24, 31],
    [32, 39],
  ]
  for (const lite of [false, true])
    for (const [id, ends] of endpoints.entries()) {
      const report = await p.evaluate(
        ({ id, ends, lite }) => {
          const w = window.world,
            b = w.battle,
            v = w.view
          if (v.eco !== lite) v.setDetail(lite ? 'lite' : 'auto')
          const [from, to] = lite ? [...ends].reverse() : ends
          b.time = 3.68
          b.leg = { ...Probe.forecastLeg(b.s.network, from, to, false), sky: 'clear', pick: -2 }
          // The crew only accepts shield commands in an active journey.
          // Match the new route with its real ride just as Expedition.start does.
          b.s.line.active = true
          b.ride = Probe.prepareRide(b)
          b.freighter = Probe.startFreighter(b.leg)
          b.region = b.leg.region
          b.departWins = [0, 2, 5, 4, 1][id]
          w.still = lite
          w.scroll = 3.5
          const before = w.bridge
          let freed = 0,
            expected = 0
          before?.root.traverse((m) => {
            if (!m.geometry) return
            expected++
            m.geometry.addEventListener('dispose', () => freed++)
          })
          if (before)
            for (const m of [
              before.air,
              before.freight.shield,
              before.freight.burst,
              before.freight.shell.trail,
            ]) {
              if (!m) continue
              expected++
              m.material.addEventListener('dispose', () => freed++)
            }
          w.draw(0.025, false)
          const bridge = w.bridge
          const x = bridge.deck.position.x
          w.draw(0.025, true)
          if (bridge !== w.bridge || x !== bridge.deck.position.x) throw Error('paused bridge changed')
          w.draw(0.025, false)
          if (!(bridge.deck.position.x < x)) throw Error('deck stationary')
          let tris = 0,
            calls = 0
          bridge.root.traverseVisible((m) => {
            if (!m.geometry) return
            calls++
            for (const a of Object.values(m.geometry.attributes)) {
              if (!a.array.every(Number.isFinite)) throw Error('bad bridge mesh')
            }
            tris += m.geometry.attributes.position.count / 3
          })
          return {
            line: bridge.line,
            calls,
            tris,
            expected,
            freed,
            frame: v.info().tris,
            draws: v.info().draws,
          }
        },
        { id, ends, lite },
      )
      console.log(report)
      assert.equal(report.line, 52 + id)
      assert.equal(report.expected, report.freed)
      assert(report.calls <= 7)
      assert(report.tris < (lite ? 18000 : 26000))
      await p.screenshot({
        path: dir + '/span-' + report.line + (touch ? '-touch' : '') + (lite ? '-lite' : '') + '.jpg',
        quality: 91,
      })
    }
  await p.evaluate(() => {
    const w = window.world
    w.still = false
    w.view.setDetail('auto')
    w.battle.enemies = []
    const ride = w.battle.ride
    w.battle.ride = { storm: { id: 0 }, chapter: 2 }
    w.theme()
    if (!w.bridge || w.biome !== 'storm') throw Error('giant replaced express bridge')
    w.battle.ride = ride
  })
  for (const t of [25, 28.21, 28.63, 28.91, 29.04, 31.65, 33.6, 34.1, 36]) {
    const result = await p.evaluate((t) => {
      const w = window.world,
        b = w.battle
      b.time = t
      if (t === 28.63 && !Probe.guardTrain(b)) throw Error('escort command was not accepted')
      if (t === 29.04) Probe.stepFreighter(b)
      if (t === 31.65) {
        // A manual pass without input loses the middle package.
        Probe.stepFreighter({
          time: t,
          freighter: b.freighter,
          ride: {},
          s: { line: { auto: false }, pilot: { on: false } },
          notify() {},
        })
      }
      if (t === 34.1) Probe.stepFreighter(b)
      w.draw(0.016, false)
      let f = w.bridge.freight
      if (
        t === 31.65 &&
        f.crates.geometry.drawRange.count !== (f.crates.geometry.attributes.position.count * 2) / 3
      )
        throw Error('wrong number of crates')
      if (t === 28.63) {
        const a = f.axles[0].rotation.z,
          p = f.shell.head.position.clone()
        w.draw(0.1, true)
        if (f.axles[0].rotation.z !== a || !p.equals(f.shell.head.position))
          throw Error('escort advanced while paused')
        w.view.setDetail('lite')
        w.still = true
        w.draw(0.016, true)
        const lite = w.bridge.freight
        if (!lite.shield.visible || !lite.shell.head.visible || lite.shell.trail.visible || w.bridge.air)
          throw Error('reduced motion lost a combat cue')
        w.view.setDetail('auto')
        w.still = false
        w.draw(0.016, true)
        f = w.bridge.freight
        if (!f.shield.visible) throw Error('shield lost on quality change')
      }
      let calls = 0,
        tris = 0
      f.root.traverseVisible((m) => {
        if (!m.geometry) return
        calls++
        tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3
      })
      return {
        calls,
        tris,
        live: f.root.visible,
        shot: f.shell.head.visible,
        guard: f.shield.visible,
        burst: f.burst.visible,
      }
    }, t)
    console.log(t, result)
    assert.equal(result.live, t < 36)
    assert(result.calls <= 11 && result.tris < 3500)
    if ([28.21, 28.63, 33.6].includes(t)) assert(result.shot)
    if ([28.63, 28.91, 29.04].includes(t)) assert(result.guard)
    if ([28.91, 29.04, 31.65].includes(t)) assert(result.burst)
    if (t !== 25 && t !== 36)
      await p.screenshot({ path: dir + '/cart-' + t + (touch ? '-touch' : '') + '.jpg', quality: 91 })
  }
  await p.evaluate(() => {
    const w = window.world
    w.state.cars = Probe.carIds.map((id) => Probe.createCar(id))
    w.rebuild()
    w.draw(0.025, true)
    for (const car of w.cars) {
      const { x, y, visible } = w.view.project(car.root.position.x, 1.5, 0)
      if (!visible || x < 0 || y < 0 || x > w.view.w || y > w.view.h)
        throw Error('car outside default framing')
    }
  })
  await p.screenshot({ path: dir + '/span-long' + (touch ? '-touch' : '') + '.jpg', quality: 91 })
  await p.evaluate(() => {
    const w = window.world
    w.orbit.pose.yaw = Math.PI
    w.draw(0.025, true)
    if (w.bridge.towers.visible) throw Error('reverse camera obstructed')
    const old = w.bridge
    w.battle.leg.line = 2
    w.draw(0.025, true)
    if (w.bridge || old.root.parent || w.tiles.length !== 7) throw Error('ordinary corridor not restored')
    w.battle.leg.line = 56
    w.draw(0.025, true)
    const bridge = w.bridge
    let disposed = false
    bridge.freight.shield.material.addEventListener('dispose', () => (disposed = true))
    w.destroy()
    if (bridge.root.parent || !disposed) throw Error('bridge survived teardown')
  })
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
