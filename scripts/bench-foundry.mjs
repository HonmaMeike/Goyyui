// Isolate train rendering from combat simulation, world scenery and the DOM.
// Run from this checkout. An optional path may point at another trusted build
// (e.g. 1.0.1) with its own installed dependencies and matching dist/Rail.html.
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { chromium } from 'playwright'
import { build } from 'esbuild'

const dir = resolve(process.argv[2] || '.')
const current = existsSync(resolve(dir, 'src/foundry.js'))
const game = readFileSync(resolve(dir, 'dist/Rail.html'), 'utf8')
const archive = game.match(/<script id="foundry"[^>]*>[^<]*<\/script>/)?.[0]
assert.equal(!!archive, current, 'Build this checkout first')
const { outputFiles } = await build({
  stdin: {
    resolveDir: dir,
    contents: `
      export * as T from 'three'
      export { fleetModel } from './src/arena/convoy.js'
      export { carIds, gunIds } from './src/fleetCatalog.js'
      export { newFleet } from './src/fleetState.js'
      export { carX } from './src/fleetBattle.js'
      ${current ? "export { updateStock } from './src/foundry.js'" : 'export function updateStock(){}'}
    `,
  },
  format: 'iife',
  globalName: 'StockBench',
  bundle: true,
  write: false,
  minify: true,
})

function measure() {
  const { T, newFleet, carIds, gunIds, fleetModel, carX, updateStock } = window.StockBench
  const renderer = new T.WebGLRenderer({
    canvas: document.querySelector('canvas'),
    antialias: false,
    alpha: false,
    preserveDrawingBuffer: true,
  })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1.8, 0.15, 222)
  const width = 540,
    height = 300
  scene.background = new T.Color(0x282f47)
  const sun = new T.DirectionalLight(0xffdda1, 2.6)
  sun.position.set(2, 4, 5)
  scene.add(new T.HemisphereLight(0xfff7ee, 0x8fa3cb, 1.43), sun)
  const fleet = newFleet()
  // Synthetic stress fixture. Equipping four guns per body is not a rule
  // change and the proposed loadout is never saved.
  const cars = carIds.slice(0, 15).map((id, i) =>
    fleetModel(
      scene,
      fleet,
      {
        id,
        lv: 10,
        mounts: Array.from({ length: 4 }, (_, j) => ({ op: i + j, gun: gunIds[(4 * i + j) % 16] })),
      },
      carX(15, i),
    ),
  )
  const gl = renderer.getContext(),
    pixel = new Uint8Array(4)
  const samples = []
  for (const count of [15, 6, 1]) {
    renderer.setSize(width, height)
    cars.forEach((car, i) => (car.root.visible = i < count))
    const x = carX(15, 0) - (count - 1) * 2.325
    camera.position.set(
      x + (count === 1 ? 10 : 5.4),
      count === 1 ? 5.2 : count * 1.27 + 2,
      count === 1 ? 10 : 4.62 * count,
    )
    camera.lookAt(x, 1.9, 0)
    camera.updateMatrixWorld()
    const timings = []
    for (let j = 0; j < 12; j++) {
      const start = performance.now()
      for (const [i, car] of cars.entries())
        if (i < count) for (const gun of car.towers.values()) gun.yaw.rotation.y += 0.015
      updateStock(scene, camera, height, j / 30, j * 0.3)
      renderer.render(scene, camera)
      // Include the cost of waiting for the GPU. These are not in-game FPS.
      gl.readPixels(width >> 1, height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
      if (j >= 3) timings.push(performance.now() - start)
    }
    const { calls, triangles } = renderer.info.render
    if (gl.getError() !== gl.NO_ERROR || !calls || !triangles) throw Error('Missing train geometry')
    samples.push({ count, calls, triangles, ms: timings.sort((a, b) => a - b)[4] })
  }
  renderer.dispose()
  renderer.forceContextLoss()
  return samples
}

const executablePath =
  process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
const browser = await chromium.launch({ executablePath, args: ['--enable-unsafe-swiftshader'] })
try {
  const trials = []
  for (let i = 0; i < 3; i++) {
    const page = await browser.newPage({ offline: true })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.setContent('<canvas></canvas>' + (archive || ''))
    await page.addScriptTag({ content: outputFiles[0].text })
    trials.push(await page.evaluate(measure))
    assert.deepEqual(errors, [])
    await page.close()
  }
  console.log('Chromium', browser.version(), '· 540 × 300, median of three nine-frame runs after warm-up')
  console.table(
    trials[0].map(({ count, calls, triangles }, i) => {
      assert(trials.every((trial) => trial[i].calls === calls && trial[i].triangles === triangles))
      return {
        count,
        calls,
        triangles,
        ms: +trials
          .map((trial) => trial[i].ms)
          .sort((a, b) => a - b)[1]
          .toFixed(2),
      }
    }),
  )
} finally {
  await browser.close()
}
