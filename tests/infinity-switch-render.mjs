// Exercise the controller, real train joints and WebGL without writing dist.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { play } from './play.mjs'

const js = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { Endurance } from './src/infinity/controller.js'
      export { newFleet } from './src/fleetState.js'
      export { TrainCamera } from './src/trainCamera.js'
      export { beginRun, choices } from './src/infinity/run.js'
      export { path, length, span, frame } from './src/infinity/switchPoints.js'
      export { bank } from './src/infinity/switchTerrain.js'
      export { spawnPacks } from './src/tide/raid.js'
      export { crowdModel } from './src/tide/crowdModels.js'`,
  },
  format: 'iife',
  globalName: 'Test',
  bundle: true,
  write: false,
})
const archive = {}
for (const file of await readdir('assets/foundry')) {
  if (/^(car|gun|head)-.*\.gz$/.test(file))
    archive[file.slice(0, -3)] = (await readFile('assets/foundry/' + file)).toString('base64')
}
const { browser, p, errors } = await play()
try {
  await p.setViewportSize({ width: 720, height: 444 })
  await p.setContent(`<meta name="viewport" content="width=device-width,initial-scale=1">
    <style>*{margin:0}.fFocus{position:absolute;inset:12% 0 22%}</style>
    <div id="stage"></div><div id="marks"></div><div id="numbers"></div>
    <div id="harm"></div><div id="hud"></div><script id="foundry" type="application/octet-stream"></script>`)
  await p.evaluate((text) => (document.getElementById('foundry').textContent = text), JSON.stringify(archive))
  await p.addScriptTag({ content: js.outputFiles[0].text })
  await p.evaluate(() => {
    const { path, length, span, bank, crowdModel } = Test
    const check = (window.check = (ok, msg) => {
      if (!ok) throw Error(msg)
    })
    for (const sign of [-1, 1]) {
      let previous = path(-1, sign)
      for (let d = -0.99; d < length + 1; d += 0.01) {
        const pt = path(d, sign)
        const step = Math.hypot(pt.x - previous.x, pt.z - previous.z)
        check(
          Math.abs(step - 0.01) < 1e-7 && Math.abs(pt.angle - previous.angle) < 0.001,
          'uneven point spacing',
        )
        previous = pt
      }
      const end = path(length, sign)
      check(
        Math.abs(end.x - span) < 1e-7 && Math.abs(end.z - sign * bank) < 1e-7 && !end.angle,
        'bad tangent',
      )
    }
    for (const kind of ['ironhide', 'wingbeast'])
      for (const near of [true, false]) {
        const mesh = crowdModel(kind, near, true),
          plain = crowdModel(kind, near)
        check(
          mesh.attributes.position.array.some((v, i) => v !== plain.attributes.position.array[i]),
          'missing mechanical variant',
        )
        for (const a of Object.values(mesh.attributes))
          check(a.array.every(Number.isFinite), 'invalid vertex')
        mesh.dispose()
        plain.dispose()
      }
  })
  const report = []
  for (const side of [-1, 1]) {
    if (side === 1) await p.setViewportSize({ width: 390, height: 844 })
    report.push(
      await p.evaluate((side) => {
        const { Endurance, TrainCamera, newFleet, beginRun, choices } = Test
        const s = newFleet()
        s.infinity.auto = false
        s.pilot.eco = side === 1
        const run = beginRun(s)
        run.seed = 1473
        const camera = new TrainCamera(document.body, () => null)
        const c = new Endurance({ snapshot: () => s, persist: () => true }, { camera, resumeClock() {} })
        const w = c.world,
          v = c.view,
          gl = v.renderer.getContext(),
          line = w.infinityStage.line
        const base = w.cars.map(({ root }) => root.position.x)
        let peak = 0,
          triangles = 0
        function render(dt = 0) {
          c.update(dt)
          c.draw(1 / 30)
          const { render, memory } = v.renderer.info
          check(!gl.isContextLost() && render.calls > 0, 'renderer lost')
          peak = Math.max(peak, render.calls)
          triangles = Math.max(triangles, render.triangles)
          return { ...memory }
        }
        function straight() {
          for (const [i, { root }] of w.cars.entries()) {
            check(root.position.x === base[i] && !root.position.z && !root.rotation.y, 'car left off track')
          }
        }
        render()
        // A lens nearly opposite the points used to wrap through a second
        // orbit as the cab straightened and the shot blended back to combat.
        const yaw = Math.PI / 2 - 0.02 * side
        let orientation
        for (let i = 0; i < 101; i++) {
          v.aim(0, 1, 0, Math.sin(yaw) * 19, 15, Math.cos(yaw) * 19)
          Test.frame(w, 0.8, side, 0.59 + i * 0.001, base[0], true)
          if (orientation) check(orientation.angleTo(v.camera.quaternion) < 0.02, 'camera reversed mid-turn')
          orientation = v.camera.quaternion.clone()
        }
        w.box = null
        const routes = []
        let lastMesh = null
        for (const wave of [3, 8, 13]) {
          const r = c.a.run
          r.cleared = wave
          r.draft = true
          r.fate.mods = { coil: (wave + 2) / 5, armor: (wave + 2) / 5, drive: (wave + 2) / 5 }
          c.enter(true)
          check(c.phase === 'junction', 'checkpoint not held')
          render(1.1)
          straight()
          const fork = line.points
          check(
            fork.lights.every((l) => l.lit.visible),
            'signal off',
          )
          for (const [n, l] of fork.lights.entries()) {
            const pos = l.halo.getWorldPosition(l.halo.position.clone())
            const pt = v.project(pos.x, pos.y, pos.z)
            check(
              pt.visible && pt.x > v.w * 0.07 && pt.x < v.w * 0.93 && pt.x < v.w / 2 === (n === 0),
              'signal side',
            )
            check(pt.y > v.h * 0.18 && pt.y < v.h * 0.43, 'signal cropped')
          }
          const route = c.battle.junction.routes[side < 0 ? 0 : 1]
          routes.push(route)
          c.travel(side)
          check(c.phase === 'switching' && c.battle.plan.route === route, 'bad switch selection')
          const seconds = c.battle.junction.duration
          render(seconds * 0.406)
          check(!c.battle.time && !w.targetScreen.size, 'simulation advanced while switching')
          check(line.points === fork && fork.lights.filter((l) => l.lit.visible).length === 1, 'signal reset')
          check(w.cars[0].root.rotation.y * side < -0.82, 'cab failed to turn')
          check(w.cars.at(-1).root.position.z * side < -3, 'formation failed to follow the arc')
          for (let i = 1; i < w.cars.length; i++) {
            const dist = w.cars[i].root.position.distanceTo(w.cars[i - 1].root.position)
            check(Math.abs(base[i - 1] - base[i] - dist) < 0.052, 'broken coupling')
          }
          render(seconds * 0.316)
          straight()
          const mem = render(seconds * 0.3)
          check(
            c.phase === 'draft' && !line.points && !fork.root.parent && line.road.id === route,
            'orphan junction',
          )
          check(!lastMesh?.parent, 'orphan mod')
          lastMesh = line.rig.mounts[0]
          check(lastMesh?.parent === w.cars[0].main.slide && line.rig.flame, 'missing retrofit')
          const road = line.road
          c.pick(choices(c.a.run)[0])
          render(0.04)
          check(c.phase === 'run' && line.road === road && !w.tiles.length, 'road replaced at wave start')
          check(
            road.slabs.some((s) => s.visible && s.children[0].visible),
            'missing combat lane',
          )
          check(mem.geometries < 128 && mem.textures <= 3, 'unbounded road buffers')
          const front = w.frontier
          if (route === 'ice' || route === 'storm') check(front.squall.visible, 'missing weather')
          else check(line.air.dots.visible, 'missing ambient particles')
          if (route === 'storm') {
            v.clock = 2.8
            render()
            check(front.bolt.visible, 'no lightning')
          }
          v.preferences.sparks = false
          render(0.03)
          check(
            !line.air.dots.visible && !front.squall.visible && !line.rig.flame.visible && !front.bolt.visible,
            'particle toggle',
          )
          v.preferences.sparks = true
          // Draw both the electrical variants and their regular counterparts
          // in the same renderer. Enemy IDs and targeting stay wave-local.
          const b = c.battle
          b.time = 8
          Test.spawnPacks(b)
          render()
          const crowd = w.tideStage.crowd
          for (const kind of ['wingbeast', 'ironhide']) {
            const machines = kind + '-storm'
            const visible = (key) => [crowd.near, crowd.far].some((rows) => rows.get(key)?.visible)
            const present = b.enemies.some((e) => e.kind === kind && w.targetScreen.has(e.id))
            if (route === 'storm') check(present && visible(machines) && !visible(kind), 'missing machine')
            else check(!visible(machines) && (!present || visible(kind)), 'machine outside canyon')
          }
        }
        // Retain a moved lens through an early skip and through the reduced cut.
        camera.set({ yaw: -0.61, tilt: 0.23, zoom: 1.1 })
        const pose = JSON.stringify(camera.pose)
        for (const mode of ['skip', 'still', 'cinema']) {
          c.a.run.cleared += 5
          c.a.run.draft = true
          w.still = mode === 'still'
          v.preferences.cinema = mode !== 'cinema'
          c.enter(true)
          render(0.18)
          c.travel(-side)
          render(c.battle.junction.duration * 0.41)
          if (mode !== 'skip') straight()
          c.arrive()
          render()
          straight()
          check(!line.points && pose === JSON.stringify(camera.pose), 'lens overwritten')
        }
        check(gl.getError() === gl.NO_ERROR, 'WebGL error')
        const mounts = line.rig.mounts.slice()
        c.destroy()
        check(
          !document.querySelector('canvas') && mounts.every((m) => !m.parent) && !line.road.root.parent,
          'stage teardown',
        )
        check(
          v.renderer.info.memory.geometries === 0 && v.renderer.info.memory.textures === 0,
          'retained GPU resources',
        )
        return { side, routes, peak, triangles }
      }, side),
    )
  }
  assert.deepEqual(errors, [])
  assert.equal(new Set(report.flatMap((s) => s.routes)).size, 6)
  assert.ok(report.every((s) => s.peak < 120))
  console.log('Endurance points', report)
} finally {
  await browser.close()
}
