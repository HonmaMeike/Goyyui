// Negative checks only. No production IDs, signing credentials, SDK requests
// or commercial APKs. Run test:ads:ledger first to populate Gradle's cache.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const android = fileURLToPath(new URL('../android/', import.meta.url))
const gradle = join(android, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')
const example = join(android, 'ads.example.json')
const template = JSON.parse(readFileSync(example, 'utf8'))
const env = Object.fromEntries(
  Object.entries(process.env).filter(
    ([name]) => !/^(ANDROID_SIGNING_|GH_|GITHUB_|RAIL_ADMOB_CONFIG|NPM_TOKEN)/.test(name),
  ),
)
const args = ['--offline', '--console=plain', '-PadMode=reviewed', '-Pofficial=true', 'help']
const directory = mkdtempSync(join(tmpdir(), 'train-config-'))
try {
  function reject(label, config, message) {
    const result = spawnSync(gradle, args, {
      cwd: android,
      env: { ...env, RAIL_ADMOB_CONFIG: config },
      encoding: 'utf8',
    })
    assert.ifError(result.error)
    assert.notEqual(result.status, 0, label)
    assert((result.stdout + result.stderr).includes(message), label + ' failed for a different reason')
  }

  const { appId, rewardedId, rewardedIds, ...flags } = template
  assert.equal(appId, '')
  assert.equal(rewardedId, '')
  assert.deepEqual(rewardedIds, {})
  assert.equal(Object.keys(flags).length, 7)
  assert(Object.values(flags).every((value) => value === false))
  const file = join(directory, 'input.json')
  reject('missing file', '', 'An external reviewed configuration')
  reject('repository file', example, 'An external reviewed configuration')
  writeFileSync(file, JSON.stringify(template))
  reject('disabled', file, 'missing review or invalid application')
  writeFileSync(file, '{"enabled":')
  reject('malformed', file, 'Could not read the external ad configuration')

  // Even with every review box checked a Google sample publisher must fail.
  const sample = {
    ...Object.fromEntries(Object.keys(flags).map((key) => [key, true])),
    appId: 'ca-app-pub-3940256099942544~3347511713',
    rewardedId: 'ca-app-pub-3940256099942544/5224354917',
  }
  writeFileSync(file, JSON.stringify(sample))
  reject('sample in reviewed mode', file, 'missing review or invalid application')

  for (const extra of [[], ['--release', '--ads-test']]) {
    const script = join(android, '..', 'scripts', 'android.mjs')
    const result = spawnSync(process.execPath, [script, '--ads-reviewed', ...extra], { env, encoding: 'utf8' })
    assert.ifError(result.error)
    assert.notEqual(result.status, 0)
    assert.match(result.stderr, /requires a signed release and cannot use test mode/)
  }
  console.log('PASS empty template, external-only config, disabled, malformed, test publisher and mode guards')
} finally {
  rmSync(directory, { recursive: true, force: true })
}
