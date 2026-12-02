const ONLINER_CATALOG_HOST = 'catalog.onliner.by'

const ONLINER_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  'Accept-Language': 'ru-RU,ru;q=0.9',
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

function isAllowedOnlinerProxyTarget(urlString) {
  if (!urlString || typeof urlString !== 'string') return false
  try {
    const u = new URL(urlString.trim())
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false
    return u.hostname.toLowerCase() === ONLINER_CATALOG_HOST
  } catch {
    return false
  }
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders })
    }

    if (request.method !== 'GET') {
      return new Response('Method Not Allowed', {
        status: 405,
        headers: corsHeaders,
      })
    }

    const url = new URL(request.url).searchParams.get('url')
    if (!url) {
      return new Response('Укажите параметр ?url=', {
        status: 400,
        headers: corsHeaders,
      })
    }

    if (!isAllowedOnlinerProxyTarget(url)) {
      return new Response('Разрешены только ссылки на catalog.onliner.by', {
        status: 403,
        headers: corsHeaders,
      })
    }

    const response = await fetch(url, {
      headers: ONLINER_HEADERS,
    })

    const html = await response.text()

    return new Response(html, {
      status: response.status,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/html; charset=utf-8',
      },
    })
  },
}