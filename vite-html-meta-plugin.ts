import type { Plugin } from 'vite'

function trimTrailingSlash(url: string) {
  return url.replace(/\/$/, '')
}

function joinSiteAsset(siteUrl: string, basePath: string, assetPath: string) {
  const base = basePath.trim() || '/'
  const baseSegment = base === '/' ? '' : trimTrailingSlash(base.startsWith('/') ? base : `/${base}`)
  const asset = assetPath.startsWith('/') ? assetPath : `/${assetPath}`
  return `${trimTrailingSlash(siteUrl)}${baseSegment}${asset}`
}

/** Подставляет абсолютные og:url и og:image для Telegram / Open Graph при сборке. */
export function htmlMetaSiteUrlPlugin(): Plugin {
  return {
    name: 'html-meta-site-url',
    transformIndexHtml: {
      order: 'pre',
      handler(html) {
        const siteUrl = (process.env.VITE_SITE_URL ?? '').trim()
        const basePath = (process.env.VITE_BASE_PATH ?? '/').trim() || '/'

        const ogImage = siteUrl
          ? joinSiteAsset(siteUrl, basePath, '/og-card.png')
          : 'og-card.png'
        const ogUrl = siteUrl ? `${joinSiteAsset(siteUrl, basePath, '/')}`.replace(/\/$/, '') + '/' : ''

        let out = html.replaceAll('__OG_IMAGE__', ogImage)
        if (ogUrl) {
          out = out.replaceAll('__OG_URL__', ogUrl)
        } else {
          out = out.replace(/\s*<meta property="og:url" content="__OG_URL__" \/>\n?/, '\n')
        }
        return out
      },
    },
  }
}