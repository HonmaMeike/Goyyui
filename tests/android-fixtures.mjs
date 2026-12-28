// Build an isolated pair in OS temp storage. No repository files, release signing
// material or permanent keys are used for the emulator's simulated GitHub server.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash, randomBytes } from 'node:crypto'
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export const gameId = 'io.github.honmameike.lasttrain'
export const trialId = gameId + '.updatetest'
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex')
export const port = 19471
export const { version } = JSON.parse(readFileSync(join(root, 'package.json')))
const [major, minor, patch] = version.split('.').map(Number)
export const previous = patch
  ? [major, minor, patch - 1].join('.')
  : minor
    ? [major, minor - 1, 99].join('.')
    : [major - 1, 99, 99].join('.')

export function fixtures() {
  const temp = mkdtempSync(join(tmpdir(), 'last-train-test-'))
  const file = (path) => join(temp, 'app', path)
  const read = (path) => readFileSync(file(path), 'utf8')
  const write = (path, data) => writeFileSync(file(path), data)
  const sdk = process.env.ANDROID_HOME
  const run = (cmd, args) => execFileSync(cmd, args, { cwd: temp })
  const sign = join(sdk, 'build-tools', '36.0.0', 'apksigner')
  const password = join(temp, 'test.pass')
  const key = join(temp, 'test.p12')
  const createKey = (store) => {
    run('keytool', [
      '-genkeypair',
      '-storetype',
      'PKCS12',
      '-alias',
      'fixture',
      '-keystore',
      store,
      '-storepass:file',
      password,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '5',
      '-dname',
      'CN=Temporary emulator fixture',
    ])
    chmodSync(store, 0o600)
  }
  const env = {
    ...process.env,
    ANDROID_SIGNING_STORE: key,
    ANDROID_SIGNING_PASSWORD_FILE: password,
    ANDROID_SIGNING_ALIAS: 'fixture',
  }
  const rejectKey = (overrides, reason) => {
    assert.throws(
      () => execFileSync(process.execPath, [file('scripts/android-key.mjs')], {
        cwd: temp, env: { ...env, ...overrides }, stdio: 'pipe',
      }),
      (error) => reason.test(String(error.stderr)),
    )
  }
  const build = (v) => {
    write('package.json', JSON.stringify({ version: v }))
    execFileSync(process.execPath, [file('scripts/android.mjs'), '--release'], {
      cwd: temp,
      env,
    })
    return file(`dist/Last-Train-${v}-Android.apk`)
  }
  try {
    for (const dir of ['android', 'dist', 'scripts', 'src', 'assets']) mkdirSync(file(dir), { recursive: true })
    for (const path of [
      'android/src',
      'assets/rail-skyport.webp',
      'scripts/android-key.mjs',
      'src/rewardPolicy.json',
      'android/offline',
      'android/AndroidManifest.xml',
      'android/res',
      'scripts/android.mjs',
      'dist/Rail.html',
    ])
      cpSync(join(root, path), file(path), { recursive: true })
    writeFileSync(password, randomBytes(32).toString('hex'), { mode: 0o600 })
    createKey(key)
    write(
      'android/signer.sha256',
      digest(
        run('keytool', ['-exportcert', '-keystore', key, '-storepass:file', password, '-alias', 'fixture']),
      ),
    )
    const manifest = 'android/AndroidManifest.xml'
    const sandbox = read(manifest)
      .replace(`package="${gameId}"`, `package="${trialId}"`)
      .replace(gameId + '.updates', trialId + '.updates')
      .replace('android:label="末日列车"', 'android:label="Rail updater test"')
    write(manifest, sandbox)
    const builder = 'scripts/android.mjs'
    write(builder, read(builder).replace(`const app = '${gameId}'`, `const app = '${trialId}'`))
    const next = build(version)
    const different = join(temp, 'other.p12')
    createKey(different)
    rejectKey({ ANDROID_SIGNING_STORE: different }, /Wrong release certificate/)
    rejectKey({ ANDROID_SIGNING_STORE: file('package.json') }, /outside the checkout/)
    rejectKey({ ANDROID_SIGNING_PASSWORD_FILE: '' }, /absolute path/)
    if (process.platform !== 'win32') {
      // A public, non-secret placeholder exercises the permission check.
      const placeholder = join(temp, 'nothing.txt')
      writeFileSync(placeholder, 'not a credential')
      chmodSync(placeholder, 0o644)
      rejectKey({ ANDROID_SIGNING_PASSWORD_FILE: placeholder }, /private to its owner/)
    }
    const other = file('unrelated.apk')
    run(sign, [
      'sign',
      '--ks',
      different,
      '--ks-key-alias',
      'fixture',
      '--ks-pass',
      'file:' + password,
      '--v4-signing-enabled',
      'false',
      '--out',
      other,
      next,
    ])
    run(sign, ['verify', other])
    // Only the *older, temporary* emulator build maps the network transport
    // to adb reverse on loopback. Keep the metadata, redirect and APK checks.
    const java = 'android/src/UpdateBridge.java'
    const connection = '(HttpURLConnection) url.openConnection()'
    const input = read(java)
    assert(input.includes(connection))
    write(
      java,
      input.replace(
        connection,
        `(HttpURLConnection) new URL("http://127.0.0.1:${port}/" + url.getHost() + url.getPath()).openConnection()`,
      ),
    )
    write(
      manifest,
      sandbox.replace('android:usesCleartextTraffic="false"', 'android:usesCleartextTraffic="true"'),
    )
    const game = read('dist/Rail.html')
    const stamp = JSON.stringify(version)
    assert(game.includes(stamp))
    write('dist/Rail.html', game.replaceAll(stamp, JSON.stringify(previous)))
    const initial = build(previous)
    const files = [initial, next, other].map((path) => readFileSync(path))
    assert.notEqual(digest(files[1]), digest(files[2]))
    return { initial: files[0], update: files[1], other: files[2] }
  } finally {
    rmSync(temp, { recursive: true, force: true })
  }
}
