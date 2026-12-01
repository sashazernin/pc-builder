import { enrichCoolerCalculatedTdpInSpecifications } from '../build/enrichCoolerCalculatedTdpInSpecifications'
import { enrichCoolerCalculatedPowerInSpecifications } from '../build/enrichCoolerCalculatedPowerInSpecifications'
import { enrichDiskCalculatedPowerInSpecifications } from '../build/enrichDiskCalculatedPowerInSpecifications'
import { enrichCpuCalculatedTdpInSpecifications } from '../build/enrichCpuCalculatedTdpInSpecifications'
import { enrichMotherboardCalculatedPowerInSpecifications } from '../build/enrichMotherboardCalculatedPowerInSpecifications'
import { enrichOpticalCalculatedPowerInSpecifications } from '../build/enrichOpticalCalculatedPowerInSpecifications'
import { normalizeFormFactorInSpecifications } from '../build/extractFormFactorFromSpecifications'
import { normalizePsuFormFactorInSpecifications } from '../build/extractPsuFormFactorFromSpecifications'
import {
  getOnlinerPriceUnavailableLabel,
  parseOnlinerPriceAmount,
} from '../build/parseOnlinerPrice'

/** Группа → { название характеристики → значение } */
export type OnlinerSpecifications = Record<
  string,
  Record<string, string | boolean | null>
>

export type OnlinerProductParse = {
  url: string | null
  title: string | null
  price: string | null
  imageUrl: string | null
  specifications: OnlinerSpecifications
}

type JsonLdNode = {
  '@type'?: string
  name?: string
  url?: string
  image?: Array<{ url?: string } | string> | { url?: string }
  offers?: {
    lowPrice?: string | number
    priceCurrency?: string
  }
}

function isOnlinerProductNode(node: unknown): node is JsonLdNode {
  return (
    typeof node === 'object' &&
    node !== null &&
    (node as JsonLdNode)['@type'] === 'Product'
  )
}

function collectJsonLdNodes(doc: Document): JsonLdNode[] {
  const nodes: JsonLdNode[] = []
  for (const script of doc.querySelectorAll('script[type="application/ld+json"]')) {
    const raw = script.textContent?.trim()
    if (!raw) continue
    try {
      const parsed: unknown = JSON.parse(raw)
      const list = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of list) {
        if (isOnlinerProductNode(item)) nodes.push(item)
        if (typeof item === 'object' && item !== null && '@graph' in item) {
          const graph = (item as { '@graph'?: unknown[] })['@graph']
          if (Array.isArray(graph)) {
            for (const g of graph) {
              if (isOnlinerProductNode(g)) nodes.push(g)
            }
          }
        }
      }
    } catch {
      continue
    }
  }
  return nodes
}

function formatLowPrice(value: string | number): string {
  const n = typeof value === 'number' ? value : Number.parseFloat(value)
  if (Number.isNaN(n)) return String(value)
  const [int, frac = '00'] = n.toFixed(2).split('.')
  return `${int},${frac}`
}

function formatCurrencyLabel(currency?: string): string {
  if (!currency || currency === 'BYN') return 'BYN'
  return currency
}

/** Onlíner в DOM: «р.», «ƃ» и т.п. → BYN */
function normalizePriceLabel(price: string | null): string | null {
  if (!price) return null
  const normalized = price.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
  return normalized.replace(
    /(\d[\d\s,]*)\s*(р\.?|ƃ|br|byn)\s*$/iu,
    '$1 BYN',
  )
}

function imageFromJsonLd(product: JsonLdNode): string | null {
  const img = product.image
  if (!img) return null
  if (Array.isArray(img)) {
    const first = img[0]
    if (typeof first === 'string') return first
    return first?.url ?? null
  }
  if (typeof img === 'object' && img !== null && 'url' in img) {
    return img.url ?? null
  }
  return null
}

function whitespaceNorm(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function priceFromPriceLink(doc: Document): string | null {
  const link = doc.querySelector('a.js-description-price-link')
  const text = whitespaceNorm(link?.textContent ?? '')
  return text || null
}

function readAsideOfferText(doc: Document): string | null {
  const el =
    doc.querySelector('.product-aside__description-offer') ??
    doc.querySelector('.product-aside__description-offer-soft') ??
    doc.querySelector('.product-aside__description .product-aside__description-offer')
  const text = whitespaceNorm(el?.textContent ?? '')
  return text || null
}

const PRICE_STATUS_IN_ASIDE =
  /(снят\s+с\s+продажи|нет\s+в\s+(?:продаж[еи]|наличии)|цена\s+по\s+запросу)/iu

function findPriceStatusPhraseInAside(doc: Document): string | null {
  const root =
    doc.querySelector('.product-aside__description') ?? doc.querySelector('.product-aside')
  if (!root) return null
  const text = whitespaceNorm(root.textContent ?? '')
  const match = text.match(PRICE_STATUS_IN_ASIDE)
  if (!match) return null
  const phrase = match[1]
  if (/^снят/i.test(phrase)) return 'Снят с продажи'
  if (/цена\s+по\s+запросу/i.test(phrase)) return 'Цена по запросу'
  return phrase.charAt(0).toUpperCase() + phrase.slice(1).toLowerCase()
}

/** Цена, статус («Снят с продажи») или null */
function resolveProductPrice(doc: Document, productLd: JsonLdNode | null): string | null {
  const asideStatus = findPriceStatusPhraseInAside(doc)
  if (asideStatus) return asideStatus

  const offerText = readAsideOfferText(doc)
  if (offerText) {
    const normalized = normalizePriceLabel(offerText) ?? offerText
    if (getOnlinerPriceUnavailableLabel(normalized)) return normalized
    if (parseOnlinerPriceAmount(normalized) !== null) return normalized
  }

  const linkText = priceFromPriceLink(doc)
  if (linkText) {
    return normalizePriceLabel(linkText) ?? linkText
  }

  if (offerText) {
    return normalizePriceLabel(offerText) ?? offerText
  }

  return productLd ? priceFromJsonLd(productLd) : null
}

function priceFromJsonLd(product: JsonLdNode): string | null {
  const low = product.offers?.lowPrice
  if (low == null) return null
  const formatted = formatLowPrice(low)
  const currency = formatCurrencyLabel(product.offers?.priceCurrency)
  return `от ${formatted} ${currency}`
}

function imageFromDom(doc: Document): string | null {
  const hiRes =
    doc.querySelector<HTMLImageElement>('img[fetchpriority="high"][src*="imgproxy.onliner.by"]')
      ?.src ??
    doc.querySelector<HTMLImageElement>('img[src*="imgproxy.onliner.by"][src*="/w:700/"]')?.src
  if (hiRes) return hiRes

  return (
    doc.querySelector<HTMLMetaElement>('meta[property="og:image"]')?.content ??
    doc.querySelector<HTMLLinkElement>('link[rel="preload"][as="image"]')?.href ??
    null
  )
}

function normalizeCellText(text: string): string {
  return text.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim()
}

function parseSpecValueCell(cell: Element): string | boolean | null {
  const textEl = cell.querySelector('.value__text')
  if (textEl?.textContent?.trim()) {
    return normalizeCellText(textEl.textContent)
  }
  if (cell.querySelector('.i-tip')) return true
  if (cell.querySelector('.i-x')) return false
  const fallback = normalizeCellText(cell.textContent ?? '')
  return fallback || null
}

function parseSpecifications(doc: Document): OnlinerSpecifications {
  const specifications: OnlinerSpecifications = {}
  let currentGroup = ''

  for (const table of doc.querySelectorAll('.product-specs__table')) {
    for (const row of table.querySelectorAll('tr')) {
      if (row.classList.contains('product-specs__table-title')) {
        currentGroup =
          row.querySelector('.product-specs__table-title-inner')?.textContent?.trim() ?? ''
        if (currentGroup && specifications[currentGroup] === undefined) {
          specifications[currentGroup] = {}
        }
        continue
      }

      const cells = row.querySelectorAll('td')
      if (cells.length < 2 || !currentGroup) continue

      const name = normalizeCellText(cells[0].textContent ?? '')
      if (!name) continue

      specifications[currentGroup][name] = parseSpecValueCell(cells[1])
    }
  }

  return specifications
}

export function parseOnlinerHtml(html: string): OnlinerProductParse {
  const doc = new DOMParser().parseFromString(html, 'text/html')

  const jsonProducts = collectJsonLdNodes(doc)
  const productLd = jsonProducts[0] ?? null

  const title =
    doc.querySelector('.catalog-masthead__title')?.textContent?.trim() ??
    productLd?.name?.trim() ??
    null

  const canonical =
    doc.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href ?? productLd?.url ?? null

  const price = resolveProductPrice(doc, productLd)

  const imageUrl = (productLd ? imageFromJsonLd(productLd) : null) ?? imageFromDom(doc)

  const parsedSpecs = normalizePsuFormFactorInSpecifications(
    normalizeFormFactorInSpecifications(parseSpecifications(doc)),
  )
  const enrichHints = { url: canonical, title }
  const specifications = enrichOpticalCalculatedPowerInSpecifications(
    enrichDiskCalculatedPowerInSpecifications(
      enrichMotherboardCalculatedPowerInSpecifications(
        enrichCoolerCalculatedPowerInSpecifications(
          enrichCoolerCalculatedTdpInSpecifications(
            enrichCpuCalculatedTdpInSpecifications(parsedSpecs, enrichHints),
            enrichHints,
          ),
          enrichHints,
        ),
        enrichHints,
      ),
      enrichHints,
    ),
    enrichHints,
  )

  return {
    url: canonical,
    title,
    price,
    imageUrl,
    specifications,
  }
}