import { fetchOnlinerHtml } from './fetchOnlinerHtml'
import { parseOnlinerHtml, type OnlinerProductParse } from './parseOnlinerHtml'

const ONLINER_HOST_RE = /^https?:\/\/catalog\.onliner\.by\//i

export function isOnlinerCatalogUrl(url: string): boolean {
  const trimmed = url.trim()
  if (!trimmed) return false
  try {
    return ONLINER_HOST_RE.test(new URL(trimmed).href)
  } catch {
    return false
  }
}

/** Сводный объект для UI: цена, картинка, характеристики */
export function toOnlinerProductSnapshot(product: OnlinerProductParse) {
  return {
    url: product.url,
    title: product.title,
    price: product.price,
    imageUrl: product.imageUrl,
    specifications: product.specifications,
  }
}

export async function loadOnlinerProduct(pageUrl: string): Promise<OnlinerProductParse> {
  const html = await fetchOnlinerHtml(pageUrl)
  return parseOnlinerHtml(html)
}