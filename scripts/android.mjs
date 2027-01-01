// SDK-only by default. Optional Google dependencies are resolved by Gradle. The release key must be supplied outside this checkout.
// Preview builds have their own package name, label, sandbox and temporary key.
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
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
import { releaseSigner } from './android-key.mjs'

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
const play = process.argv.includes('--play')
const testing = process.argv.includes('--ads-test')
const reviewed = process.argv.includes('--ads-reviewed')
if (reviewed && (!release || testing))
  throw Error('A reviewed ad build requires a signed release and cannot use test mode')
const mode = testing ? 'test' : reviewed ? 'reviewed' : 'off'
const useGradle = mode !== 'off' || play || process.argv.includes('--gradle')
// Public previews use ephemeral keys. Give each preview version a new
// sandbox so installing a later build never requires removing an older one.
// Keep .preview as the last segment for UpdateBridge's production guard.
const parallel = process.argv.includes('--parallel-preview')
if (parallel && (release || useGradle)) throw Error('Parallel builds require the offline preview mode')
// Legacy installations request Last-Train-V.apk and have a different signing
// certificate. Never offer them an APK that the system installer must reject.
const channelSuffix = release && !testing && !play ? '-Android' : ''
const name = `Last-Train-${version}${testing ? '-AdTest' : ''}${play ? '-PlayStore' : ''}${release ? channelSuffix : '-preview'}.apk`
const app = 'io.github.honmameike.lasttrain' + (parallel ? `.v${code}.preview` : release ? '' : '.preview')
const target = join(root, 'dist', name)
const input = join(root, 'dist', 'Rail.html')
const src = join(root, 'android')
const signer = release ? releaseSigner() : null
const tmp = mkdtempSync(join(tmpdir(), 'rail-android-'))
const key = signer?.key ?? join(tmp, 'preview.p12')
const pass = signer?.pass ?? join(tmp, 'preview.pass')
const alias = signer?.alias ?? 'preview'
const file = (path) => join(tmp, path)
const command = (exe, args, quiet = false) =>
  execFileSync(exe, args, {
    cwd: tmp,
    encoding: 'utf8',
    stdio: quiet ? ['ignore', 'pipe', 'inherit'] : 'inherit',
  })
try {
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
  if (useGradle) {
    const channel = play ? 'Play' : 'Github'
    const gradleEnv = Object.fromEntries(
      Object.entries(env).filter(
        ([k]) => !k.startsWith('ANDROID_SIGNING_') && !/^(GH_|GITHUB_|NPM_TOKEN)/.test(k),
      ),
    )
    if (!reviewed) delete gradleEnv.RAIL_ADMOB_CONFIG
    execFileSync(
      join(src, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew'),
      ['--console=plain', `-PadMode=${mode}`, `-Pofficial=${release}`, `:assemble${channel}Release`],
      { cwd: src, env: gradleEnv, stdio: 'inherit' },
    )
    const variant = channel.toLowerCase()
    const out = join(src, 'build/outputs/apk', variant, 'release')
    const manifest = JSON.parse(readFileSync(join(out, 'output-metadata.json'), 'utf8'))
    assert.equal(manifest.applicationId, app)
    assert.equal(manifest.elements.length, 1)
    const apk = manifest.elements[0].outputFile
    assert(apk === basename(apk) && apk.endsWith('-unsigned.apk'))
    copyFileSync(join(out, apk), file('base.apk'))
  } else {
    for (const d of ['assets', 'bytecode', 'dex']) mkdirSync(file(d))
    copyFileSync(input, file('assets/Rail.html'))
    copyFileSync(join(root, 'assets/rail-skyport.webp'), file('assets/rail-skyport.webp'))
    copyFileSync(join(root, 'src/rewardPolicy.json'), file('assets/rewardPolicy.json'))
    let manifest = readFileSync(join(src, 'AndroidManifest.xml'), 'utf8')
      .replace('<manifest ', `<manifest package="${app}" `)
      .replace('${applicationId}', app)
    if (!release)
      manifest = manifest.replace(
        'android:label="末日列车"',
        parallel ? `android:label="末日列车 ${version} 预览"` : 'android:label="末日列车·预览"',
      )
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
      '--min-sdk-version',
      '26',
      '--target-sdk-version',
      '36',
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
      join(src, 'offline', 'RewardPort.java'),
      join(src, 'src', 'RewardBook.java'),
      join(src, 'src', 'DeviceLedger.java'),
      join(src, 'src', 'GameRelease.java'),
      join(src, 'src', 'UpdateBridge.java'),
      join(src, 'src', 'UpdateProvider.java'),
    ])
    command(java('jar'), ['cf', 'app.jar', '-C', 'bytecode', '.'])
    command(tool('d8'), ['--release', '--min-api', '26', '--lib', androidJar, '--output', 'dex', 'app.jar'])
    command('zip', ['-q', '-X', '-j', 'base.apk', 'dex/classes.dex'])
  }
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
    const pinned = signer.fingerprint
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
  const permissions = Array.from(info.matchAll(/^uses-permission: name='([^']+)'/gm), (m) => m[1]).sort()
  const policy = execFileSync('unzip', ['-p', file(name), 'assets/rewardPolicy.json'])
  assert(policy.equals(readFileSync(join(root, 'src/rewardPolicy.json'))))
  const skyport = execFileSync('unzip', ['-p', file(name), 'assets/rail-skyport.webp'])
  assert(skyport.equals(readFileSync(join(root, 'assets/rail-skyport.webp'))))
  const expected = ['android.permission.INTERNET']
  if (!play) expected.push('android.permission.REQUEST_INSTALL_PACKAGES')
  if (mode !== 'off') {
    expected.push(
      'android.permission.ACCESS_NETWORK_STATE',
      'android.permission.WAKE_LOCK',
      'android.permission.FOREGROUND_SERVICE',
      app + '.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION',
    )
    for (const notice of ['runtime.txt', 'Apache-2.0.txt', 'Checker-Framework-MIT.txt', 'PRIVACY.md']) {
      const actual = execFileSync('unzip', ['-p', file(name), 'assets/notices/' + notice])
      const origin = notice === 'PRIVACY.md' ? join(root, 'docs') : join(src, 'ads/notices')
      assert(actual.equals(readFileSync(join(origin, notice))))
    }
  }
  assert.deepEqual(permissions, expected.sort())
  const xml = command(tool('aapt2'), ['dump', 'xmltree', name, '--file', 'AndroidManifest.xml'], true)
  assert.equal(xml.includes('lasttrain.UpdateProvider'), !play)
  assert.equal(xml.includes('com.google.android.gms.ads.APPLICATION_ID'), mode !== 'off')
  assert.equal(xml.includes('ca-app-pub-3940256099942544~3347511713'), testing)
  if (parallel) {
    assert(app.endsWith('.preview'))
    assert(info.includes(`末日列车 ${version} 预览`))
  }
  // Verify the actual packaged code in addition to the merged manifest. A
  // Gradle source-set change must not reintroduce a store installer or put
  // production IDs into a test package.
  const dex = execFileSync('unzip', ['-p', file(name), 'classes*.dex'], { maxBuffer: 128 * 1024 * 1024 })
  for (const type of ['GameRelease', 'UpdateProvider']) {
    assert.equal(dex.includes('Lio/github/honmameike/lasttrain/' + type + ';'), !play)
  }
  for (const type of ['gms/ads/rewarded/RewardedAd', 'ump/UserMessagingPlatform']) {
    assert.equal(dex.includes('Lcom/google/android/' + type + ';'), mode !== 'off')
  }
  const adIds = new Set(dex.toString('latin1').match(/ca-app-pub-\d+\/\d+/g) || [])
  const testUnit = 'ca-app-pub-3940256099942544/5224354917'
  const expectedUnits = new Map()
  if (mode !== 'off') {
    let config = { rewardedId: testUnit }
    if (reviewed) {
      try {
        config = JSON.parse(readFileSync(env.RAIL_ADMOB_CONFIG, 'utf8'))
      } catch {
        throw new Error('Cannot verify external ad configuration')
      }
    }
    if (reviewed) assert(xml.includes(config.appId), 'Unexpected AdMob application')
    // Gradle serializes the native allowlist in canonical order even when
    // designers have rearranged the keys of the reward policy.
    const spots = ['offline', 'daily', 'workshop', 'defeat', 'cabin']
    assert.deepEqual(new Set(Object.keys(JSON.parse(policy).placements)), new Set(spots))
    for (const spot of spots) {
      const unit = config.rewardedIds?.[spot] ?? config.rewardedId
      if (unit) expectedUnits.set(spot, unit)
    }
    assert(expectedUnits.size > 0)
    const units = [...expectedUnits].map(([key, value]) => '"' + key + '":"' + value + '"')
    assert(dex.includes('{' + units.join(',') + '}'), 'Wrong placement to unit mapping')
  }
  const uniqueUnits = new Set(expectedUnits.values())
  assert.equal(adIds.size, uniqueUnits.size)
  for (const id of uniqueUnits) assert(adIds.has(id), 'Missing rewarded unit')
  assert.equal(adIds.has(testUnit), testing)
  for (const type of ['RewardedAds', 'RewardedProvider', 'AdMobProvider', 'AdRevenue']) {
    assert.equal(dex.includes('Lio/github/honmameike/lasttrain/' + type + ';'), mode !== 'off')
  }
  // Bound decompression by this build's known asset size. New offline
  // releases can exceed the old constant even with every byte intact.
  const expectedGame = readFileSync(input)
  const html = execFileSync('unzip', ['-p', file(name), 'assets/Rail.html'], {
    maxBuffer: expectedGame.byteLength + 1,
  })
  assert(html.equals(expectedGame), 'The packaged offline game differs from dist/Rail.html')
  assert(!html.includes('ca-app-pub-') && !html.includes('com.google.android.gms.ads'))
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
