// An explicit, external PKCS#12 store is the only input accepted for production.
// There is deliberately no fallback to a debug key or automatic key generation.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, realpathSync, statSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(import.meta.url)
const root = realpathSync(resolve(dirname(script), '..'))

export function releaseSigner(env = process.env) {
  const external = (setting) => {
    const input = env[setting]
    if (!input || !isAbsolute(input)) throw Error('Set ' + setting + ' to an absolute path outside the checkout')
    const file = realpathSync(input)
    const local = relative(root, file)
    if (!isAbsolute(local) && !local.startsWith('..' + sep)) throw Error(setting + ' must stay outside the checkout')
    const stats = statSync(file)
    if (!stats.isFile()) throw Error(setting + ' must be a regular file')
    if (process.platform !== 'win32' && (stats.mode & 0o077))
      throw Error(setting + ' must be private to its owner (chmod 600)')
    return file
  }
  const key = external('ANDROID_SIGNING_STORE')
  const pass = external('ANDROID_SIGNING_PASSWORD_FILE')
  assert.notEqual(key, pass)
  const alias = env.ANDROID_SIGNING_ALIAS || 'lasttrain'
  const pinned = readFileSync(join(root, 'android/signer.sha256'), 'utf8').trim()
  assert.match(pinned, /^[0-9a-f]{64}$/)
  let certificate
  try {
    certificate = execFileSync(
      env.JAVA_HOME ? join(env.JAVA_HOME, 'bin', 'keytool') : 'keytool',
      ['-exportcert', '-storetype', 'PKCS12', '-keystore', key, '-storepass:file', pass, '-alias', alias],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    )
  } catch {
    throw Error('Cannot read release certificate. Check the Java installation, store, alias and password file.')
  }
  const fingerprint = createHash('sha256').update(certificate).digest('hex')
  assert.equal(fingerprint, pinned, 'Wrong release certificate. Restore the original key for this update channel.')
  return { key, pass, alias, fingerprint }
}

if (process.argv[1] && resolve(process.argv[1]) === script)
  console.log('Release certificate SHA-256', releaseSigner().fingerprint)
