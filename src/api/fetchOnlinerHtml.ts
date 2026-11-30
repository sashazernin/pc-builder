import { buildOnlinerProxyRequestUrl } from './onlinerProxyUrl'

export async function fetchOnlinerHtml(targetUrl: string): Promise<string> {
  const cleanUrl = targetUrl.split('#')[0].split('?')[0]
  const proxyUrl = buildOnlinerProxyRequestUrl(cleanUrl)

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 15000)

  try {
    const response = await fetch(proxyUrl, { signal: controller.signal })

    if (!response.ok) {
      throw new Error(`Прокси вернул ${response.status}`)
    }

    const html = await response.text()
    if (!html.includes('catalog-masthead__title')) {
      throw new Error('Страница не похожа на карточку товара Onlíner')
    }

    return html
  } finally {
    clearTimeout(timeoutId)
  }
}