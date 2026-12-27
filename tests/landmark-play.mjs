// Validate every moving strip in isolation, then drive the actual offline
// release to one landmark in each district using ordinary portable saves.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import { play } from './play.mjs'
import { archiveFleet } from './journey-fixture.mjs'
import { arrive } from './network-fixture.mjs'
import { newFleet, travel, upgrade, upgradeSlot } from '../src/fleetState.js'
import { pathsBetween, setItinerary, currentLeg, stations } from '../src/railNetwork.js'
import { validFleet } from '../src/fleetSave.js'

const start = Date.UTC(2026, 11, 21, 12)
function departure(to) {
  const s = newFleet(start)
  const [path] = pathsBetween(s.network.lines, 0, to)
  assert(path)
  assert(travel(s, 1))
  const fit = () => {
    upgrade(s, 'engine')
    for (const car of s.cars) if (car.mounts.length) upgradeSlot(s, car.id, 0)
  }
  // Keep the very first departure at dawn. Reach the other backdrops
  // in daylight by earning enough wins on patrol before changing tracks.
  if (to !== 1) {
    const extra = (2 - ((path.length - 2) % 8) + 8) % 8
    for (let i = 0; i < extra; i++) arrive(s)
    fit()
  }
  assert(setItinerary(s, path, false, true))
  for (let i = 2; i < path.length; i++) {
    arrive(s)
    fit()
  }
  assert.equal(currentLeg(s).to, to)
  assert(validFleet(s))
  return archiveFleet(s)
}

async function checkGeometry(p) {
  // This script runs only on about:blank, before loading the game. No
  // WebGL context or replacement game loop is needed to check the meshes.
  const probe = await build({
    stdin: {
      contents: "export { LineLandmarks } from './lineLandmarks.js'; export { T } from './scene.js'",
      resolveDir: fileURLToPath(new URL('../src', import.meta.url)),
    },
    bundle: true,
    write: false,
    minify: true,
    format: 'iife',
    globalName: 'RailProbe',
  })
  await p.addScriptTag({ content: probe.outputFiles[0].text })
  const report = await p.evaluate((count) => {
    const { LineLandmarks, T } = window.RailProbe
    const parent = new T.Group(),
      band = new LineLandmarks(parent)
    const view = { camera: new T.PerspectiveCamera(), eco: false }
    view.camera.position.z = 18
    let live = 0,
      checked = 0,
      peak = 0
    for (const still of [false, true]) {
      view.eco = still
      for (let to = 0; to < count; to++) {
        const battle = { time: 0, leg: { to }, voyage: { sector: 0 } }
        band.update({ battle, scroll: 0, view, still })
        if (live || parent.children.length !== 1) throw Error('stale buffers ' + to)
        parent.traverse((m) => {
          if (!m.geometry) return
          live++
          m.geometry.addEventListener('dispose', () => live--)
          for (const { array } of Object.values(m.geometry.attributes))
            if (!array.every(Number.isFinite)) throw Error('invalid vertex ' + to)
        })
        const { blocks, lamps, scenery } = band.band
        const first = blocks[0].root,
          x = first.position.x
        const n = lamps.geometry.drawRange.count
        const size = live
        peak = Math.max(peak, size)
        for (const sector of [1, 2]) {
          battle.voyage.sector = sector
          battle.time = sector * 21
          band.update({ battle, scroll: battle.time * 9, view, still })
          if (lamps.geometry.drawRange.count !== n * (1 + sector) || first.position.x === x || live !== size)
            throw Error('stalled sector ' + to)
          parent.updateMatrixWorld()
          parent.traverse((m) => {
            if (!m.matrixWorld.elements.every(Number.isFinite)) throw Error('invalid transform ' + to)
          })
        }
        view.camera.position.z = -24
        battle.voyage.sector = 0
        band.update({ battle, scroll: 410, view, still })
        if (scenery.visible || !lamps.parent.visible || lamps.geometry.drawRange.count !== n)
          throw Error('reverse view ' + to)
        view.camera.position.z = 18
        band.update({ battle, scroll: 412, view, still })
        if (!scenery.visible || live !== size) throw Error('camera reset ' + to)
        checked++
      }
    }
    band.update({ battle: { time: 0 }, scroll: 0, view })
    return { peak, checked, live, children: parent.children.length }
  }, stations.length)
  assert.equal(report.checked, 80)
  assert.equal(report.live, 0)
  assert.equal(report.children, 0)
  assert(report.peak > 0 && report.peak <= 28)
  console.log('PASS', report, 'all destinations, regular and reduced motion, live sector lamps and disposal')
}
const stops = [1, 14, 23, 31, 39]
const saves = stops.map(departure)
const { p, browser, dir, state, errors, touch } = await play()
const device = touch ? 'phone' : 'desk'
try {
  await checkGeometry(p)
  await p.clock.install({ time: new Date(start - 10000) })
  await p.clock.pauseAt(new Date(start))
  await p.addInitScript((saves) => {
    const index = Number(sessionStorage.getItem('case') || 0)
    localStorage.setItem('goyyui.rail.fleet.progress', saves[index])
    sessionStorage.setItem('case', String(index + 1))
  }, saves)
  const advance = async (ready) => {
    for (let i = 0; i < 60; i++) {
      await p.clock.fastForward(123)
      const s = await state()
      assert.deepEqual(errors, [])
      if (ready(s)) return s
    }
    assert.fail('Timed out at ' + String(ready))
  }
  for (const to of stops) {
    await p.goto('http://127.0.0.1/?inspect', { timeout: 95000 })
    await p.evaluate(() => document.fonts.ready)
    await advance((s) => s.depot?.view?.draws > 0)
    const rect = await p.locator('[data-ui="fleet"]:visible').first().boundingBox()
    const x = rect.x + rect.width / 2,
      y = rect.y + rect.height / 2
    if (touch) await p.touchscreen.tap(x, y)
    else await p.mouse.click(x, y)
    const s = await advance((s) => s.fleet && s.time > 0.28)
    assert.equal(s.leg.to, to)
    assert(!s.storage && !s.warning)
    assert(s.graphics.tris > 12000 && s.graphics.draws > 0)
    assert.equal(s.graphics.weapons.lightField.overflow, 0)
    await p.screenshot({ path: dir + '/landmark-' + device + '-' + to + '.jpg', quality: 96, timeout: 60000 })
    console.log(
      'PASS',
      device,
      stations[to].name,
      stations[to].landmark,
      s.graphics.draws,
      s.graphics.tris,
      s.resources,
    )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
