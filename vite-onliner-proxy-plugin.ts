import type { Plugin } from 'vite'

const ONLINER_CATALOG_HOST = 'catalog.onliner.by'

function isAllowedOnlinerProxyTarget(urlString: string): boolean {
  if (!urlString) return false
  try {
    const u = new URL(urlString.trim())
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
    return u.hostname.toLowerCase() === ONLINER_CATALOG_HOST
  } catch {
    return false
  }
}

const ONLINER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept-Language': 'ru-RU,ru;q=0.9',
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

/** Локальный прокси в dev: тот же контракт `?url=`, что у Cloudflare Worker. */
export function onlinerProxyDevPlugin(): Plugin {
  return {
    name: 'onliner-proxy-dev',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const rawUrl = req.url ?? ''
        const pathOnly = rawUrl.split('?')[0]
        if (pathOnly !== '/onliner-proxy') {
          next()
          return
        }

        if (req.method === 'OPTIONS') {
          res.writeHead(204, CORS_HEADERS)
          res.end()
          return
        }

        if (req.method !== 'GET') {
          res.writeHead(405, { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Method Not Allowed')
          return
        }

        const target = new URL(rawUrl, 'http://localhost').searchParams.get('url')
        if (!target) {
          res.writeHead(400, { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Укажите параметр ?url=')
          return
        }

        if (!isAllowedOnlinerProxyTarget(target)) {
          res.writeHead(403, { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Разрешены только ссылки на catalog.onliner.by')
          return
        }

        try {
          const upstream = await fetch(target, { headers: ONLINER_HEADERS })
          const html = await upstream.text()
          const status = upstream.status
          res.writeHead(status, {
            ...CORS_HEADERS,
            'Content-Type': 'text/html; charset=utf-8',
          })
          res.end(html)
        } catch (error) {
          console.error('[onliner-proxy]', error)
          res.writeHead(502, { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' })
          res.end('Не удалось загрузить страницу')
        }
      })
    },
  }
}