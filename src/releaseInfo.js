// Public, stable releases only. Never render remote HTML or follow links from the notes.
export const repo = 'HonmaMeike/Goyyui'
export const releasesPage = `https://github.com/${repo}/releases/latest`
export const latestAPI = `https://api.github.com/repos/${repo}/releases/latest`
export const day = 86400000
export function versionCode(version) {
  if (typeof version !== 'string' || !/^(?:0|[1-9]\d{0,3})(?:\.(?:0|[1-9]\d?)){2}$/.test(version)) return -1
  const [major, minor, patch] = version.split('.').map(Number)
  return major * 10000 + minor * 100 + patch
}

export function webRelease(data, local) {
  const version = typeof data?.tag_name === 'string' ? data.tag_name.slice(1) : ''
  if (
    data?.draft !== false ||
    data.prerelease !== false ||
    data.tag_name !== 'v' + version ||
    versionCode(version) < 0 ||
    versionCode(local) < 0
  )
    throw Error('invalid')
  const name = `Last-Train-${version}-Play.zip`
  const url = `https://github.com/${repo}/releases/download/v${version}/${name}`
  const summary = { version, notes: typeof data.body === 'string' ? data.body.slice(0, 16000) : '' }
  if (versionCode(version) <= versionCode(local)) return { ...summary, state: 'current' }
  const matches = Array.isArray(data.assets) ? data.assets.filter((asset) => asset?.name === name) : []
  const [a] = matches
  if (
    matches.length !== 1 ||
    a.state !== 'uploaded' ||
    a.browser_download_url !== url ||
    !Number.isSafeInteger(a.size) ||
    a.size < 1 ||
    a.size > 256 * 1024 * 1024
  )
    return { ...summary, state: 'missing' }
  return { ...summary, state: 'available', size: a.size, url }
}

export function releaseSummary(raw) {
  if (typeof raw !== 'string') return []
  const lines = raw
    .slice(0, 16000)
    .split(/\r?\n/)
    .map((line) => line.trim())
  const bullets = lines.filter((line) => /^[-*] /.test(line))
  const notes = bullets.length ? bullets : lines.filter((line) => line && !/^[#|![<]/.test(line))
  return notes
    .slice(0, 6)
    .map((line) =>
      line
        .slice(0, 480)
        .replace(/^[-*] /, '')
        .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/[*`]/g, '')
        .replace(/https?:\/\/\S+/g, '')
        .trim()
        .slice(0, 180),
    )
    .filter(Boolean)
}

const preference = 'goyyui.rail.updates'
export function preferences(storage) {
  try {
    const value = JSON.parse(storage?.getItem(preference))
    return {
      enabled: value?.enabled === true,
      checked: Number.isSafeInteger(value?.checked) ? value.checked : 0,
      latest: versionCode(value?.latest) >= 0 ? value.latest : '',
    }
  } catch {
    return { enabled: false, checked: 0, latest: '' }
  }
}
export function savePreferences(storage, settings) {
  try {
    storage.setItem(preference, JSON.stringify(settings))
    return true
  } catch {
    return false
  }
}
export function shouldCheck(pref, now) {
  return pref.enabled && (!pref.checked || pref.checked > now || now - pref.checked >= day)
}
