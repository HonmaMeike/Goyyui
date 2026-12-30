import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { pipeline } from 'node:stream'
import { once } from 'node:events'

// The game's embedded assets exceed Chromium's 100 MiB limit on the base64
// DevTools response. Stream exactly one file over loopback instead. The
// fixed origin still works with reloads, shared tabs and a reopened profile.
export async function offlinePage(page, path, errors) {
  return offlineDocuments(page, new Map([['/?inspect', path]]), errors)
}

// The ZIP contains several self-contained pages that link to each other.
// Only the exact paths supplied by the test are routable.
export async function offlineDocuments(page, files, errors) {
  const documents = new Map()
  for (const [url, path] of files) documents.set(url, { path, size: (await stat(path)).size })
  const server = createServer((req, res) => {
    const item = documents.get(req.url)
    if (req.method !== 'GET' || !item) return res.writeHead(404).end()
    const { path, size } = item
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': size,
      'Cache-Control': 'no-store',
    })
    pipeline(createReadStream(path), res, (err) => {
      if (err && err.code !== 'ERR_STREAM_PREMATURE_CLOSE') errors.push(err.message)
    })
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  server.unref()
  page.once('close', () => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  // Permit only the main document through the interceptor. Block network
  // requests, including secondary assets, throughout loading and play.
  await page.route('**/*', (route) => {
    const r = route.request()
    const url = new URL(r.url())
    const id = url.pathname + url.search
    if (
      url.origin !== 'http://127.0.0.1' ||
      !documents.has(id) ||
      r.method() !== 'GET' ||
      !r.isNavigationRequest() ||
      r.frame() !== page.mainFrame()
    ) {
      errors.push('unexpected resource ' + r.url().slice(0, 100))
      return route.abort()
    }
    return route.continue({ url: base + id })
  })
}
