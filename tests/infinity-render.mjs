// Render the real endurance controller and WebGL scene without packaging the
// game. Jump to seeded wave checkpoints and skip the wait for a full pack.
// Gate fixtures use the first two bosses so the starter hull survives a hit.
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { build } from 'esbuild'
import { play } from './play.mjs'

const js = await build({
  stdin: {
    contents: `export { Endurance } from './src/infinity/controller.js'
      export { newFleet } from './src/fleetState.js'
      export { TrainCamera } from './src/trainCamera.js'
      export { beginRun, wavePlan } from './src/infinity/run.js'
      export { spawnPacks } from './src/tide/raid.js'
      export { arrive } from './src/infinity/eclipse.js'`,
    resolveDir: process.cwd(),
  },
  format: 'iife',
  globalName: 'Game',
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
  await p.setViewportSize({ width: 640, height: 400 })
  await p.setContent(`<style>*{margin:0}.fFocus{position:absolute;inset:12% 0 22%}</style>
    <div id="stage"></div><div id="marks"></div><div id="numbers"></div>
    <div id="harm"></div><div id="hud"></div><script id="foundry" type="application/octet-stream"></script>`)
  await p.evaluate((text) => {
    document.getElementById('foundry').textContent = text
  }, JSON.stringify(archive))
  await p.addScriptTag({ content: js.outputFiles[0].text })
  const result = await p.evaluate(async () => {
    const { Endurance, TrainCamera, newFleet, beginRun, wavePlan, spawnPacks, arrive } = Game
    function check(ok, text) {
      if (!ok) throw Error(text)
    }

    // Count buffer storage requested from WebGL. This excludes driver
    // overhead and textures; Three reports texture counts separately.
    const proto = WebGL2RenderingContext.prototype
    const sizes = new WeakMap(),
      bound = new Map()
    let bytes = 0
    const { bindBuffer, bufferData, deleteBuffer } = proto
    proto.bindBuffer = function (target, buf) {
      bound.set(target, buf)
      return bindBuffer.apply(this, arguments)
    }
    proto.bufferData = function (target, data) {
      const buf = bound.get(target)
      const size = typeof data === 'number' ? data : data.byteLength
      bytes += size - (sizes.get(buf) || 0)
      sizes.set(buf, size)
      return bufferData.apply(this, arguments)
    }
    proto.deleteBuffer = function (buf) {
      bytes -= sizes.get(buf) || 0
      sizes.delete(buf)
      return deleteBuffer.apply(this, arguments)
    }
    const camera = new TrainCamera(document.body, () => null)
    const host = { camera, resumeClock() {} }
    const cycles = [],
      exits = []
    const regions = new Set()
    let peakCalls = 0,
      peakTriangles = 0,
      peakBuffers = 0,
      peakGeometries = 0,
      peakTextures = 0,
      peakPrograms = 0
    let advancingShots = 0
    let totalFrames = 0,
      maxVisible = 0,
      peakCrowdCalls = 0,
      peakBossCalls = 0
    for (let session = 0; session < 3; session++) {
      camera.reset()
      bound.clear()
      bytes = 0
      const s = newFleet()
      const r = beginRun(s)
      r.seed = 1234
      r.picks.fill(3, 0, 5)
      const c = new Endurance({ snapshot: () => s, persist: () => true }, host)
      const w = c.world,
        v = c.view,
        gl = v.renderer.getContext()
      const crowd = w.tideStage.crowd,
        stage = w.infinityStage
      const events = new Set()
      const send = c.event.bind(c)
      c.event = (key, data) => {
        events.add(key)
        send(key, data)
      }
      function render(dt = 1 / 30) {
        c.draw(dt)
        const { render, memory, programs } = v.renderer.info
        peakGeometries = Math.max(peakGeometries, memory.geometries)
        peakTextures = Math.max(peakTextures, memory.textures)
        peakPrograms = Math.max(peakPrograms, programs.length)
        peakBuffers = Math.max(peakBuffers, bytes)
        peakTriangles = Math.max(peakTriangles, render.triangles)
        peakCalls = Math.max(peakCalls, render.calls)
        if (c.battle.eclipse) peakBossCalls = Math.max(peakBossCalls, render.calls)
        else if (c.battle.enemies.length) {
          peakCrowdCalls = Math.max(peakCrowdCalls, render.calls)
          maxVisible = Math.max(maxVisible, w.targetScreen.size)
        }
        if (v.ordnance.shots.some((shot) => shot.age > 0)) advancingShots++
        totalFrames++
        check(render.calls > 0 && !gl.isContextLost(), 'lost renderer')
      }
      function advance(n) {
        for (let i = 0; i < n; i++) c.update(1 / 30)
      }
      function flush() {
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
        check(gl.getError() === gl.NO_ERROR, 'WebGL error')
      }
      render()
      for (let pass = 0; pass < (session ? 1 : 3); pass++) {
        const started = performance.now()
        const frames = totalFrames
        for (const wave of session ? [29, 5] : [26, 27, 28, 29, 5, 31, 32, 33, 34, 10, 36, 37]) {
          r.cleared = wave - 1
          r.picks.fill(wave <= 10 ? 0 : 3, 0, 3)
          const plan = wavePlan(r)
          regions.add(plan.region)
          events.clear()
          camera.reset()
          c.enter()
          const b = c.battle
          check(b.plan.wave === wave && b.region === plan.region, 'wave plan')
          check(events.has('infWave') && events.has('infAegis') && events.has('infBoost'), 'opening effects')
          check(!w.round && !w.targetScreen.size && !v.ordnance.shots.length, 'old wave target')
          b.assist = false
          if (plan.gate) {
            check(b.region === 'city', 'gate setting')
            arrive(b)
            advance(20)
            render()
            const g = b.eclipse,
              id = g.e.id
            check(!w.targetScreen.has(id) && stage.eclipse.model, 'entrance')
            advance(24)
            render()
            const pt = w.targetScreen.get(id)
            check(pt && w.pick(pt.x, pt.y) === id && !w.active.size, 'core target')
            for (let frame = 0; frame < 210 && !events.has('eclipseFire'); frame++) advance(1)
            render()
            check(
              events.has('eclipseFire') && stage.eclipse.release,
              'boss fire ' + JSON.stringify([wave, g.age, g.attack, Array.from(events)]),
            )
            for (let frame = 0; frame < 155 && !g.attack; frame++) advance(1)
            check(
              b.use('pulse') && events.has('eclipseStop'),
              'main cannon interrupt ' + JSON.stringify([wave, g.age, g.attack, b.result, b.hp, b.cool]),
            )
            render()
            check(w.round.target.equals(stage.eclipse.core), 'cannon tracking')
            b.hurt(g.e, g.e.max * 2, 'pulse')
            advance(15)
            render()
            check(!w.targetScreen.has(id) && events.has('eclipseDeath'), 'boss death')
          } else {
            camera.set({ yaw: 0, tilt: 0, zoom: 1.58 })
            render()
            check(!stage.eclipse.model, 'retained boss')
            b.time = b.plan.span + 1
            spawnPacks(b)
            check(b.enemies.length === 220, 'pack cap')
            render()
            let rendered = 0
            for (const mesh of crowd.root.children) if (mesh !== crowd.fx.mesh) rendered += mesh.count
            check(rendered === 220 && w.targetScreen.size === 220, 'crowd projection')
            check(!w.active.size && !document.querySelector('.fEnemy'), 'individual enemy models')
            check(crowd.root.children.length <= 21, 'unbounded instance batches')
            for (let i = 0; i < 5; i++) {
              advance(2)
              render(2 / 30)
            }
            check(
              ['infArc', 'infFrost', 'infMeteor'].every((k) => events.has(k)),
              'tactics',
            )
            check(stage.resonance.batch.mesh.visible, 'missing resonance')
            c.show('pause')
            const age = stage.resonance.active[0].age
            render()
            check(stage.resonance.active[0].age === age, 'pause')
            c.show('run')
          }
          check(
            w.biome === b.region && w.tideStage.crowd === crowd && w.infinityStage === stage,
            'scene ownership',
          )
        }
        flush()
        const info = v.renderer.info
        cycles.push({
          session,
          pass,
          msPerFrame: +((performance.now() - started) / (totalFrames - frames)).toFixed(2),
          buffersKiB: Math.round(bytes / 1024),
          ...info.memory,
          programs: info.programs.length,
          children: w.rail.children.length,
        })
      }
      c.destroy()
      await new Promise((resolve) => setTimeout(resolve, 20))
      check(!document.querySelector('#stage canvas') && gl.isContextLost(), 'context teardown')
      check(
        !crowd.root.parent && !stage.resonance.batch.mesh.parent && !stage.eclipse.model,
        'stage teardown',
      )
      exits.push({ buffersKiB: Math.round(bytes / 1024), ...v.renderer.info.memory })
    }
    return {
      cycles,
      exits,
      totalFrames,
      advancingShots,
      regions: [...regions],
      maxVisible,
      peakCalls,
      peakCrowdCalls,
      peakBossCalls,
      peakTriangles,
      peakGeometries,
      peakTextures,
      peakPrograms,
      peakBuffersKiB: Math.round(peakBuffers / 1024),
    }
  })
  console.log('Endurance render', result)
  assert.deepEqual(errors, [])
  assert.equal(result.maxVisible, 220)
  assert.equal(result.regions.length, 7)
  assert.ok(result.advancingShots > 0, 'frozen turret fire')
  assert.ok(result.peakCalls < 130)
  assert.ok(result.peakBuffersKiB > 0)
  for (const exit of result.exits) assert.deepEqual(exit, { buffersKiB: 0, geometries: 0, textures: 0 })
  const [warm, , final] = result.cycles
  for (const key of ['geometries', 'textures', 'programs', 'children'])
    assert.ok(final[key] <= warm[key] + 2, key + ' growth')
  assert.ok(final.buffersKiB <= warm.buffersKiB + 256, 'buffer growth')
} finally {
  await browser.close()
}
