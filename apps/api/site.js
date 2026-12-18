import { createHash } from 'node:crypto'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
}

export function representation(body, type, cache) {
  const hash = createHash('sha256').update(body).digest('base64url')
  return { body, type, cache, gzip: gzipSync(body), etag: 'W/"' + hash + '"' }
}

// Snapshot the small build at startup. No request path reaches the filesystem.
export function loadSite(dist, previousDist) {
  const files = new Map()
  const immutable = 'public, max-age=31536000, immutable'
  function collect(root, folder, pattern, cache = 'no-cache') {
    const directory = resolve(root, folder)
    if (!lstatSync(directory).isDirectory()) throw new Error('Expected a build directory: ' + directory)
    // OneDrive can report regular synced files as links in directory
    // listings. lstat checks the file itself without following symlinks.
    for (const name of readdirSync(directory)) {
      if (!pattern.test(name)) continue
      const path = '/' + folder + name
      const file = join(directory, name)
      if (files.has(path) || !lstatSync(file).isFile()) continue
      const body = readFileSync(file)
      files.set(path, representation(body, types[extname(name)], cache))
    }
  }
  const asset = /^[\w-]+-[\w-]{8}\.(js|css)$/
  collect(dist, '', /^(?:index\.html|appearance\.(js|css))$/)
  collect(dist, 'assets/', asset, immutable)
  collect(dist, 'compendium/', /^(?:[\w-]+\.html|manual\.(js|css))$/)
  collect(dist, 'compendium/art/', /^[\w-]+\.svg$/)
  if (previousDist) collect(previousDist, 'assets/', asset, immutable)
  for (const path of ['/', '/compendium/']) {
    const index = files.get(path + 'index.html')
    if (!index) throw new Error('Missing ' + path + 'index.html in ' + dist + '. Run npm run build first.')
    files.set(path, index)
  }
  return files
}

function encoding(header = '') {
  const quality = new Map()
  for (const part of header.toLowerCase().split(',')) {
    const [name, q = '1'] = part.trim().split(/\s*;\s*q\s*=\s*/)
    quality.set(name, Number(q))
  }
  const gzip = quality.get('gzip') ?? quality.get('*') ?? 0
  const identity = quality.get('identity') ?? (quality.get('*') === 0 ? 0 : 1)
  if (gzip > 0 && gzip >= identity) return 'gzip'
  if (identity > 0) return 'identity'
}

export function serve(request, response, file) {
  response.setHeader('Vary', 'Accept-Encoding')
  const format = encoding(request.headers['accept-encoding'])
  if (!format) {
    response.writeHead(406)
    return response.end()
  }
  response.setHeader('Cache-Control', file.cache)
  response.setHeader('Content-Type', file.type)
  response.setHeader('ETag', file.etag)
  const tags = request.headers['if-none-match']?.split(',') ?? []
  if (tags.some(tag => tag.trim() === '*' || tag.trim().replace(/^W\//, '') === file.etag.slice(2))) {
    response.writeHead(304)
    return response.end()
  }
  if (format === 'gzip') response.setHeader('Content-Encoding', 'gzip')
  const body = format === 'gzip' ? file.gzip : file.body
  response.setHeader('Content-Length', body.length)
  response.end(body)
}
