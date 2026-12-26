// Offline comparison of the two releases that introduced the new models.
// Never label assets from the working tree as a historical version.
import { build } from 'esbuild'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { readFileSync, writeFileSync } from 'node:fs'
import { posix, resolve, dirname, relative, sep } from 'node:path'

const root = fileURLToPath(new URL('../../', import.meta.url))
const read = (p) => readFileSync(resolve(root, p), 'utf8')
const git = (...args) =>
  execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
const earlier = '0f7fae05eb6b827975bfd368f6ef7a80932e9766' // v1.0.1
const pinned = JSON.parse(git('show', earlier + ':package.json'))
assert.equal(pinned.version, '1.0.1')
const foundry = '84f331ff07e701b7bf65a3e54aff4c11b3dc2038' // v1.1.0
const current = JSON.parse(git('show', foundry + ':package.json'))
assert.equal(current.version, '1.1.0')
assert.equal(pinned.dependencies.three, current.dependencies.three)
assert.equal(current.dependencies.three, JSON.parse(read('package.json')).dependencies.three)

const previous = {
  name: 'previous-game',
  setup(ctx) {
    ctx.onResolve({ filter: /^rail-then\// }, ({ path }) => ({
      path: path.replace(/^rail-then\//, 'src/'),
      namespace: 'v101',
    }))
    ctx.onResolve({ filter: /^\./, namespace: 'v101' }, ({ importer, path }) => ({
      path: posix.join(posix.dirname(importer), path),
      namespace: 'v101',
    }))
    ctx.onLoad({ filter: /.*/, namespace: 'file' }, ({ path }) => {
      if (path === resolve(root, 'assets/effects/cues.json')) {
        return { contents: git('show', foundry + ':assets/effects/cues.json'), loader: 'json' }
      }
      if (!path.startsWith(resolve(root, 'src') + sep)) return
      const source = relative(root, path).split(sep).join('/')
      assert(/^src\/[\w/-]+\.(js|json)$/.test(source), source)
      return {
        contents: git('show', foundry + ':' + source),
        loader: source.endsWith('.json') ? 'json' : 'js',
        resolveDir: dirname(path),
      }
    })
    ctx.onLoad({ filter: /.*/, namespace: 'v101' }, ({ path }) => {
      assert(/^src\/[\w/-]+\.js$/.test(path), path)
      return { contents: git('show', earlier + ':' + path), resolveDir: root, loader: 'js' }
    })
  },
}

const { outputFiles } = await build({
  absWorkingDir: root,
  entryPoints: ['scripts/compare/view.js'],
  alias: { 'rail-now': resolve(root, 'src') },
  plugins: [previous],
  format: 'iife',
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
  legalComments: 'inline',
})
const game = git('show', foundry + ':dist/Rail.html')
const models = game.match(/<script id="foundry"[^>]*>[^<]*<\/script>/)?.[0]
const audio = game.match(/<script id="fx-[^"]+"[^>]*>[^<]*<\/script>/g)
assert(models && audio?.length === 10, 'Missing 1.1.0 model or sound bank.')
const licenses = ['node_modules/three/LICENSE', 'assets/fflate-license.txt'].map(read).join('\n\n')
const code = outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
const html = read('scripts/compare/layout.html')
  .replace('<!-- packet -->', () => [models, ...audio].join('\n'))
  .replace('<!-- license -->', () => licenses)
  .replace('<!-- code -->', () => '<script>' + code + '</script>')
const output = resolve(root, 'dist/Rail-Compare.html')
writeFileSync(output, html)
console.log(output, Buffer.byteLength(html), 'bytes')
