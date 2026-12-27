// Produce an offline release with local links. Only public, named game
// assets enter the package, even when dist/ contains older builds or APKs.
import assert from 'node:assert/strict'
import { fieldManual } from './field-manual.mjs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root, 'dist')
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
assert(/^\d+\.\d+\.\d+$/.test(version))
const name = `Last-Train-${version}-Play.zip`
const game = ['Rail.html', 'Crew-80.html', 'Crew-80.csv']
const guide = '试玩说明'
const source = readFileSync(join(root, guide + '.md'), 'utf8')
  .replaceAll('dist/', '')
  .replaceAll('docs/preview/meridian-rails.pdf', 'Railway.pdf')
  .replaceAll('https://honmameike.github.io/trials/giants/', 'Giants.html')
assert(source.split('\n')[0].includes(version), 'Please update the guide for this version')
const body = execFileSync('pandoc', ['-f', 'gfm', '-t', 'html5', '--wrap=none'], {
  input: source,
  encoding: 'utf8',
})
const html = fieldManual(version, body)
const folder = mkdtempSync(join(tmpdir(), 'last-train-web-'))
try {
  for (const file of game) copyFileSync(join(dist, file), join(folder, file))
  // Bundle the viewer separately so opening the game never loads the
  // guide's second 3D context. The Play link must stay on the local disk.
  const viewer = 'Giants.html'
  execFileSync(process.execPath, [join(root, 'scripts/giant-guide/build.mjs'), '--offline-game'], {
    env: { ...process.env, GUIDE_OUTPUT: join(folder, viewer) },
  })
  const viewerText = readFileSync(join(folder, viewer), 'utf8')
  assert(viewerText.includes('class="go" href="Rail.html"'))
  assert(!viewerText.includes('https://honmameike.github.io/play/'))
  copyFileSync(join(root, 'docs/preview/meridian-rails.pdf'), join(folder, 'Railway.pdf'))
  const files = [...game, viewer, 'Railway.pdf', guide + '.md', guide + '.html']
  writeFileSync(join(folder, guide + '.md'), source)
  writeFileSync(join(folder, guide + '.html'), html)
  // Create from scratch so a previously released file can never linger.
  const archive = join(folder, name)
  execFileSync('zip', ['-q', '-9', archive, ...files], { cwd: folder })
  execFileSync('unzip', ['-t', archive])
  for (const file of game) {
    const data = execFileSync('unzip', ['-p', archive, file], { maxBuffer: 96 * 1024 * 1024 })
    assert(data.equals(readFileSync(join(dist, file))), file + ' differs from the original build')
  }
  copyFileSync(archive, join(dist, name))
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
  writeFileSync(join(dist, name + '.sha256'), digest + '  ' + name + '\n')
  console.log(name, digest)
} finally {
  rmSync(folder, { recursive: true, force: true })
}
