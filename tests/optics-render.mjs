import { readFigures } from '../scripts/figure/archive.mjs'
// Run the production stock, material, wet platform and post-processing passes
// on a small WebGL2 canvas. No bundled page, native bridge or hardware GPU required.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { build } from 'esbuild'
import { play } from './play.mjs'

const js = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export * as T from 'three'
      export { passengerModel } from './src/fleetDolls.js'
      export { locomotive } from './src/arena/models.js'
      export { updateStock, releaseStock, detachStock } from './src/foundry.js'
      export { Finish } from './src/optics/finish.js'
      export { gradeFor } from './src/optics/grades.js'`,
  },
  format: 'iife',
  globalName: 'Optics',
  bundle: true,
  write: false,
})
const archive = {}
for (const id of ['head-0.far', 'head-0.near'])
  archive[id] = (await readFile('assets/foundry/' + id + '.gz')).toString('base64')

const { browser, p, errors } = await play()
try {
  await p.setContent('<script type="application/octet-stream" id="foundry"></script>')
  await p.evaluate((raw) => {
    document.querySelector('#foundry').textContent = raw
  }, JSON.stringify(archive))
  await p.evaluate(
    (data) => {
      const el = document.createElement('script')
      el.type = 'application/octet-stream'
      el.id = 'rail-figure'
      el.textContent = data
      document.body.append(el)
    },
    await readFigures([12]),
  )
  await p.addScriptTag({ content: js.outputFiles[0].text })
  const report = await p.evaluate(async () => {
    const { T, locomotive, Finish, gradeFor, updateStock, detachStock, releaseStock } = window.Optics
    const check = (ok, msg) => {
      if (!ok) throw Error(msg)
    }
    const renderer = new T.WebGLRenderer()
    const canvas = renderer.domElement
    document.body.append(canvas)
    const gl = renderer.getContext()
    const scene = new T.Scene()
    const camera = new T.PerspectiveCamera(43, 1, 0.1, 90)
    function resize(w, h) {
      renderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize(288, 180)
    camera.position.set(6.4, 4.4, 7.2)
    camera.lookAt(0, 1.7, 0)
    scene.background = new T.Color(0x211c35)
    const sun = new T.DirectionalLight(0xffdaba, 2.2)
    sun.position.set(8, 9, 7)
    const floor = new T.MeshPhongMaterial({ color: 0x745348 })
    const deck = new T.Mesh(new T.PlaneGeometry(25, 22), floor)
    deck.rotation.x = -Math.PI / 2
    scene.add(deck, sun, new T.HemisphereLight(0xbadcff, 0x8c5528, 1.2))
    const { rig } = locomotive(scene, 0)
    const finish = new Finish(renderer, 'yard', [deck])

    // Count live handles too: renderer.info doesn't include framebuffers,
    // multisample attachments, vertex arrays or transient shader programs.
    const live = {}
    for (const kind of ['Texture', 'Framebuffer', 'Renderbuffer', 'Buffer', 'VertexArray', 'Program']) {
      const handles = new Set()
      live[kind] = handles
      const create = gl['create' + kind].bind(gl),
        free = gl['delete' + kind].bind(gl)
      gl['create' + kind] = () => {
        const item = create()
        if (item) handles.add(item)
        return item
      }
      gl['delete' + kind] = (item) => {
        handles.delete(item)
        free(item)
      }
    }
    function usage() {
      const stats = { ...renderer.info.memory, programs: renderer.info.programs.length }
      for (const [kind, items] of Object.entries(live)) stats[kind] = items.size
      return stats
    }
    function pixels() {
      const w = canvas.width,
        h = canvas.height
      const bytes = new Uint8Array(w * h * 4)
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes)
      let bright = 0,
        dark = 0
      for (let i = 0; i < bytes.length; i += 4) {
        const light = (bytes[i] + 2 * bytes[i + 1] + bytes[i + 2]) / 4
        if (light > 130) bright++
        if (light < 85) dark++
      }
      check(
        bright > w * h * 0.012 && dark > w * h * 0.08,
        'blank frame ' + JSON.stringify({ bright, dark, grade: finish.info() }),
      )
      return bytes
    }
    function frame(id, { clock = 0, still = true, moving = false } = {}) {
      const coat = finish.begin(gradeFor(id))
      updateStock(scene, camera, canvas.height, 0, 0, id, false, coat)
      finish.draw(scene, camera, { visible: true, clock, still, moving })
      const info = finish.info()
      check(
        info.finish === id && renderer.getRenderTarget() === null && renderer.info.autoReset,
        'leaked render state ' + id,
      )
      check(
        deck.visible && (deck.material !== floor) === info.mirror,
        'deck material or visibility leak ' + id,
      )
      check(rig.close === (id !== 'lite'), 'unexpected train LOD ' + id)
      check(!gl.isContextLost() && gl.getError() === gl.NO_ERROR, 'GL error ' + id)
      return info
    }
    const ids = ['lite', 'sharp', 'ultra', 'cinema']
    const surfaces = ['enamel', 'polished', 'pbr', 'pbr']
    let last
    for (const [i, id] of ids.entries()) {
      const info = frame(id)
      check(
        info.surface === surfaces[i] &&
          info.hdr === ['ultra', 'cinema'].includes(id) &&
          info.mirror === (i === 3),
        JSON.stringify(info),
      )
      const image = pixels()
      if (last) {
        let diff = 0
        for (let j = 0; j < image.length; j += 4) diff += Math.abs(last[j] - image[j])
        check(diff / (image.length / 4) > 1, 'unchanged output: ' + id)
      }
      last = image
    }
    const film = () => frame('cinema').reflected
    check(finish.info().reflected > 0 && film() === 0, 'still mirror did not cache')
    camera.position.x += 0.35
    check(film() > 0 && film() === 0, 'mirror did not follow camera')
    camera.zoom = 1.08
    camera.updateProjectionMatrix()
    check(film() > 0 && film() === 0, 'mirror did not follow zoom')
    resize(320, 200)
    check(film() > 0 && film() === 0, 'mirror did not follow drawing buffer')
    check(frame('cinema', { still: false, clock: 0.6 }).reflected > 0, 'stale animated mirror')
    check(frame('cinema', { moving: true, clock: 0.61 }).reflected > 0, 'stale departing mirror')
    resize(288, 180)
    film()

    // Compare like-for-like after warming both LOD meshes and the shared sprite map.
    frame('lite')
    const base = usage()
    for (let pass = 1; pass <= 2; pass++) {
      for (const id of ['sharp', 'ultra', 'cinema', 'lite']) frame(id)
      const now = usage()
      for (const k in base)
        check(now[k] === base[k], 'resource drift on pass ' + pass + ' ' + JSON.stringify({ base, now }))
    }
    // Hide only float colour attachments. Use the original driver for the
    // fallback shaders, texture sampling and framebuffer.
    const extension = gl.getExtension.bind(gl)
    gl.getExtension = (name) =>
      ['EXT_color_buffer_float', 'EXT_color_buffer_half_float'].includes(name) ? null : extension(name)
    for (const id of ['ultra', 'cinema']) {
      const info = frame(id)
      check(
        !info.hdr && !info.mirror && info.surface === 'polished' && rig.mat.isMeshStandardMaterial,
        'bad HDR fallback',
      )
      pixels()
    }
    gl.getExtension = extension
    // A crew member exercises sampler uniforms that use an actor-owned atlas.
    const crew = window.Optics.passengerModel(scene, 12, 'hello')
    crew.root.position.set(1, 0, 2.4)
    crew.root.rotation.y = 1
    frame('lite')
    check(film() > 0, 'HDR recovery')
    const restored = gl.getExtension('WEBGL_lose_context')
    if (restored) {
      const old = finish.coat
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error('WebGL restoration timeout')), 15000)
        canvas.addEventListener(
          'webglcontextlost',
          (e) => {
            e.preventDefault()
            // The driver reports CONTEXT_LOST_WEBGL once. Future GL errors
            // must belong to actual restore or cleanup operations.
            const error = gl.getError()
            if (error !== gl.CONTEXT_LOST_WEBGL && error !== gl.NO_ERROR)
              reject(Error('unexpected error during loss ' + error))
            if (finish.begin(gradeFor('cinema')) || finish.info().hdr || deck.material !== floor)
              reject(Error('lost context retained GPU resources'))
            setTimeout(() => restored.restoreContext(), 100)
          },
          { once: true },
        )
        canvas.addEventListener(
          'webglcontextrestored',
          () => {
            clearTimeout(timeout)
            resolve()
          },
          { once: true },
        )
        restored.loseContext()
      })
      check(film() > 0 && finish.coat !== old && finish.info().hdr, 'stale environment on context restore')
      pixels()
    }
    finish.destroy()
    check(deck.material === floor && !finish.info().hdr && !finish.info().mirror, 'unfinished cleanup')
    crew.dispose()
    floor.dispose()
    detachStock(scene)
    releaseStock(scene)
    renderer.dispose()
    check(gl.getError() === gl.NO_ERROR, 'stale handles after cleanup')
    return { base, restored: !!restored }
  })
  assert.deepEqual(errors, [])
  console.log('PASS WebGL optics, stock LOD, mirror caching, grade disposal, HDR fallback', report)
} finally {
  if (errors.length) console.log(errors.slice(0, 2))
  await browser.close()
}
