// An SDK-only build. The release key must be supplied outside this checkout.
// Preview builds have their own package name, label, sandbox and temporary key.
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes, createHash } from 'node:crypto'
import assert from 'node:assert/strict'

const root = fileURLToPath(new URL('../', import.meta.url))
const env = process.env
const sdk = env.ANDROID_HOME || env.ANDROID_SDK_ROOT
if (!sdk) throw Error('Set ANDROID_HOME to an Android SDK with platform 36 and Build Tools 36.0.0')
const build = resolve(sdk, 'build-tools', '36.0.0')
const androidJar = resolve(sdk, 'platforms', 'android-36', 'android.jar')
const tool = (name) => join(build, name)
const java = (name) => (env.JAVA_HOME ? resolve(env.JAVA_HOME, 'bin', name) : name)
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const release = process.argv.includes('--release')
const [major, minor, patch] = version.split('.').map(Number)
assert(/^\d+\.\d+\.\d+$/.test(version) && major < 10000 && minor < 100 && patch < 100)
const code = major * 10000 + minor * 100 + patch
const name = `Last-Train-${version}${release ? '' : '-preview'}.apk`
const app = 'io.github.honmameike.lasttrain' + (release ? '' : '.preview')
const target = join(root, 'dist', name)
const input = join(root, 'dist', 'Rail.html')
const src = join(root, 'android')
const tmp = mkdtempSync(join(tmpdir(), 'rail-android-'))
const key = release ? env.ANDROID_SIGNING_STORE : join(tmp, 'preview.p12')
const pass = release ? env.ANDROID_SIGNING_PASSWORD_FILE : join(tmp, 'preview.pass')
const alias = release ? env.ANDROID_SIGNING_ALIAS || 'lasttrain' : 'preview'
const file = (path) => join(tmp, path)
const command = (exe, args, quiet = false) =>
  execFileSync(exe, args, {
    cwd: tmp,
    encoding: 'utf8',
    stdio: quiet ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  })
try {
  if (release && (!key || !pass || !existsSync(key) || !existsSync(pass)))
    throw Error('Provide ANDROID_SIGNING_STORE and ANDROID_SIGNING_PASSWORD_FILE for the release keystore')
  if (!release) {
    writeFileSync(pass, randomBytes(32).toString('hex'), { mode: 0o600 })
    command(java('keytool'), [
      '-genkeypair',
      '-storetype',
      'PKCS12',
      '-alias',
      alias,
      '-keystore',
      key,
      '-storepass:file',
      pass,
      '-keyalg',
      'RSA',
      '-keysize',
      '2048',
      '-validity',
      '3650',
      '-dname',
      'CN=Last Train Preview',
    ])
  }
  for (const d of ['assets', 'bytecode', 'dex']) mkdirSync(file(d))
  copyFileSync(input, file('assets/Rail.html'))
  let manifest = readFileSync(join(src, 'AndroidManifest.xml'), 'utf8')
  if (!release)
    manifest = manifest
      .replace('package="io.github.honmameike.lasttrain"', 'package="' + app + '"')
      .replace('io.github.honmameike.lasttrain.updates', app + '.updates')
      .replace('android:label="末日列车"', 'android:label="末日列车·预览"')
  writeFileSync(file('AndroidManifest.xml'), manifest)
  command(tool('aapt2'), ['compile', '--dir', join(src, 'res'), '-o', 'res.zip'])
  command(tool('aapt2'), [
    'link',
    '-o',
    'base.apk',
    '-I',
    androidJar,
    '--manifest',
    'AndroidManifest.xml',
    '--version-code',
    String(code),
    '--version-name',
    version,
    '-A',
    'assets',
    'res.zip',
  ])
  command(java('javac'), [
    '-encoding',
    'UTF-8',
    '-source',
    '8',
    '-target',
    '8',
    '-bootclasspath',
    androidJar + ':' + tool('core-lambda-stubs.jar'),
    '-d',
    'bytecode',
    join(src, 'src', 'TrainActivity.java'),
    join(src, 'src', 'GameRelease.java'),
    join(src, 'src', 'UpdateBridge.java'),
    join(src, 'src', 'UpdateProvider.java'),
  ])
  command(java('jar'), ['cf', 'app.jar', '-C', 'bytecode', '.'])
  command(tool('d8'), ['--release', '--min-api', '26', '--lib', androidJar, '--output', 'dex', 'app.jar'])
  command('zip', ['-q', '-X', '-j', 'base.apk', 'dex/classes.dex'])
  command(tool('zipalign'), ['-f', '-P', '16', '4', 'base.apk', 'aligned.apk'])
  command(tool('apksigner'), [
    'sign',
    '--ks',
    resolve(key),
    '--ks-key-alias',
    alias,
    '--ks-pass',
    'file:' + resolve(pass),
    '--v4-signing-enabled',
    'false',
    '--out',
    name,
    'aligned.apk',
  ])
  command(tool('zipalign'), ['-c', '-P', '16', '4', name])
  const verification = command(tool('apksigner'), ['verify', '--verbose', '--print-certs', name], true)
  assert(verification.includes('Verified using v2 scheme (APK Signature Scheme v2): true'))
  const cert = verification.match(/certificate SHA-256 digest: ([0-9a-f]{64})/i)?.[1]
  assert(cert)
  if (release) {
    const pinned = readFileSync(join(src, 'signer.sha256'), 'utf8').trim()
    assert.equal(
      cert,
      pinned,
      'Unexpected signing certificate. A different key cannot update the installed game.',
    )
  }
  const info = command(tool('aapt2'), ['dump', 'badging', name], true)
  assert(
    info.includes("package: name='" + app + "' versionCode='" + code + "' versionName='" + version + "'"),
  )
  assert(info.includes("launchable-activity: name='io.github.honmameike.lasttrain.TrainActivity'"))
  assert(info.includes("minSdkVersion:'26'") && info.includes("targetSdkVersion:'36'"))
  assert(info.includes("uses-gl-es: '0x30000'"))
  assert(!/^application-debuggable/m.test(info))
  assert.deepEqual(Array.from(info.matchAll(/^uses-permission: name='([^']+)'/gm), (m) => m[1]).sort(), [
    'android.permission.INTERNET',
    'android.permission.REQUEST_INSTALL_PACKAGES',
  ])
  const html = execFileSync('unzip', ['-p', file(name), 'assets/Rail.html'], { maxBuffer: 96 * 1024 * 1024 })
  assert(html.equals(readFileSync(input)))
  const digest = createHash('sha256')
    .update(readFileSync(file(name)))
    .digest('hex')
  copyFileSync(file(name), target)
  writeFileSync(target + '.sha256', digest + '  ' + basename(target) + '\n')
  console.log(app, version, code, '· signer SHA-256', cert)
  console.log(target, digest, '· verified signature, alignment, update permissions, identical offline game')
} finally {
  rmSync(tmp, { recursive: true, force: true })
}
