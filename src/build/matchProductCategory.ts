import type { CategoryId } from '../i18n/messages'

/** Подстроки в названии или пути catalog.onliner.by */
const CATEGORY_KEYWORDS: Record<CategoryId, readonly string[]> = {
  gpu: [
    'видеокарт',
    'video card',
    'graphics card',
    'geforce',
    'nvidia',
    'radeon',
    'rtx ',
    'gtx ',
    'quadro',
    'arc a',
    'intel arc',
    '/videocard/',
    'videocard',
  ],
  cpu: [
    'процессор',
    'processor',
    'ryzen',
    'core i3',
    'core i5',
    'core i7',
    'core i9',
    'core ultra',
    'xeon',
    'pentium',
    'celeron',
    'athlon',
    'threadripper',
    'epyc',
    '/processor/',
    'processor',
  ],
  ram: [
    'оперативн',
    'озу',
    'ddr3',
    'ddr4',
    'ddr5',
    'dimm',
    'sodimm',
    'so-dimm',
    'memory module',
    'память ddr',
    '/ram/',
  ],
  psu: ['блок питания', 'блок питан', 'power supply', ' psu', 'psu ', '/powersupply/', 'powersupply'],
  motherboard: [
    'материнск',
    'motherboard',
    'mainboard',
    'матплат',
    '/motherboard/',
    'motherboard',
  ],
  case: ['корпус', 'chassis', 'mid-tower', 'full-tower', 'pc case', 'корпус для', '/chassis/', 'chassis'],
  caseFan: [
    'вентилятор',
    'fan',
    'кулер корпуса',
    'case fan',
    'системный вентилятор',
    '/fan/',
    'cooling fan',
  ],
  optical: [
    'dvd',
    'blu-ray',
    'bd-r',
    'bd-re',
    'оптическ',
    'dvd-rom',
    'dvd-rw',
    'привод dvd',
    '/dvd',
    'dvdrom',
  ],
  cooler: [
    'кулер',
    'cooler',
    'охлажден',
    'радиатор',
    'liquid cooling',
    'водян',
    'сжо',
    'aio',
    'tower cooler',
    '/cooler/',
    'cooler',
  ],
  disk: [
    'ssd',
    'nvme',
    'твердотел',
    'solid state',
    'm.2 nvme',
    '/ssd/',
    'hdd',
    'жестк',
    'жёстк',
    'винчест',
    'hard disk',
    'hard drive',
    '3.5"',
    '2.5" hdd',
    '/hdd/',
    'накопител',
    'storage',
  ],
}

function normalizeMatchText(value: string): string {
  return value.toLowerCase().replaceAll('ё', 'е')
}

function textForCategoryMatch(title: string | null, pageUrl: string): string {
  let path = ''
  try {
    path = new URL(pageUrl.trim()).pathname
  } catch {
    /* ignore */
  }
  return normalizeMatchText([title ?? '', path].join(' '))
}

/** true — категория совпадает или проверить нечего */
export function isProductMatchingCategory(
  categoryId: CategoryId,
  title: string | null,
  pageUrl: string,
): boolean {
  const text = textForCategoryMatch(title, pageUrl)
  if (!text.trim()) return true

  const keywords = CATEGORY_KEYWORDS[categoryId]
  return keywords.some((keyword) => text.includes(keyword))
}