import type { ResolvedLocale } from './localeStorage'

export type CategoryId =
  | 'case'
  | 'caseFan'
  | 'motherboard'
  | 'cpu'
  | 'gpu'
  | 'ram'
  | 'psu'
  | 'optical'
  | 'cooler'
  | 'disk'

export type PartId =
  | 'case'
  | 'motherboard'
  | 'cpu'
  | 'ram'
  | 'psu'
  | 'cooler'
  | 'ssd'
  | 'hdd'
  | 'gpu'
  | 'optical'

type Messages = {
  appTitle: string
  linkPlaceholder: string
  addLink: string
  removeLink: string
  clearField: string
  productLoading: string
  productLoadFailed: string
  productCategoryMismatch: string
  socketMismatch: string
  coolerCpuSocketMismatch: string
  coolerMotherboardSocketMismatch: string
  caseMotherboardFormFactorMismatch: string
  casePsuFormFactorMismatch: string
  integratedGraphicsRequiredCpu: string
  integratedGraphicsRequiredMotherboard: string
  integratedGraphicsRequiredBoth: string
  ramMemoryMismatch: string
  ramSlotsInsufficientError: string
  ramCapacityExceededError: string
  ramFrequencyAboveMotherboardWarning: string
  gpuPcieGenPerformanceWarning: string
  gpuPcieGenAndLanesPerformanceWarning: string
  gpuPcieLanesPerformanceWarning: string
  gpuSlotsInsufficientError: string
  gpuLengthExceedsCaseMaxError: string
  coolerHeightExceedsCaseMaxError: string
  cpuCoolerInsufficientDissipationError: string
  cpuCoolerMarginalDissipationWarning: string
  storageM2SlotsInsufficientError: string
  storageSataPortsInsufficientError: string
  opticalInternalNo525BayError: string
  opticalIdeUnsupportedError: string
  opticalUsbCAdapterWarningCase: string
  opticalUsbCAdapterWarningMotherboard: string
  opticalUsbCAdapterWarningBoth: string
  invalidProductLink: string
  productNotFound: string
  productSpecYes: string
  productSpecNo: string
  productSpecEmpty: string
  productDetails: string
  productDetailsOpen: string
  productModalClose: string
  productOpenOnSite: string
  themeToLight: string
  themeToDark: string
  themeLightTitle: string
  themeDarkTitle: string
  languageLabel: string
  languageLabelShort: string
  languageSystem: string
  languageRu: string
  languageEn: string
  languageSystemShort: string
  languageRuShort: string
  languageEnShort: string
  sceneLabel: string
  buildCompleteBadge: string
  compactCategoryPickerLabel: string
  compactCategoryPrev: string
  compactCategoryNext: string
  buildTotalLabel: string
  buildTotalEmpty: string
  buildPowerConsumptionLabel: string
  buildRecommendedPsuLabel: string
  buildPowerWattsValue: string
  buildPowerEmpty: string
  buildReset: string
  buildShare: string
  buildShareCopied: string
  buildResetConfirmTitle: string
  buildResetConfirmText: string
  buildResetConfirmYes: string
  buildResetConfirmCancel: string
  buildAboutText: string
  buildAboutTextPre: string
  buildAboutTextPost: string
  psuWattageInsufficientError: string
  psuWattageBelowRecommendedWarning: string
  caseFanSlotsSectionTitle: string
  caseFanAvailableFansTitle: string
  caseFanInstalledFromLayoutTitle: string
  caseFanSlotsSummary: string
  caseFanSlotLinkLabel: string
  caseFanSlotLinkLabelNumbered: string
  caseFanSizeMismatchError: string
  caseLiquidCoolingUnsupportedError: string
  caseLiquidCoolingSizeMismatchError: string
  addCaseFan: string
  lightingControllerLinkLabel: string
  lightingControllerNeededArgb: string
  lightingControllerNeededRgb: string
  lightingCaseNoControllerWarning: string
  caseFanQuantityDecrease: string
  caseFanQuantityIncrease: string
  categories: Record<CategoryId, string>
  parts: Record<PartId, string>
}

export const messages: Record<ResolvedLocale, Messages> = {
  ru: {
    appTitle: 'Сборка ПК',
    linkPlaceholder: 'Ссылка',
    addLink: 'Добавить ссылку: {title}',
    removeLink: 'Удалить ссылку',
    clearField: 'Очистить поле',
    productLoading: 'Загрузка товара…',
    productLoadFailed: 'Не удалось загрузить товар',
    productCategoryMismatch:
      'Похоже, это не «{category}»: в названии товара нет ключевых слов для этой категории.',
    socketMismatch:
      'Сокет процессора ({cpuSocket}) несовместим с сокетом материнской платы ({motherboardSocket}).',
    coolerCpuSocketMismatch:
      'Сокет процессора ({cpuSocket}) не поддерживается кулером (поддержка: {coolerSockets}).',
    coolerMotherboardSocketMismatch:
      'Сокет материнской платы ({motherboardSocket}) не поддерживается кулером (поддержка: {coolerSockets}).',
    caseMotherboardFormFactorMismatch:
      'Форм-фактор материнской платы ({motherboardFormFactor}) не поддерживается корпусом ({caseFormFactors}).',
    casePsuFormFactorMismatch:
      'Форм-фактор блока питания ({psuFormFactor}) не поддерживается корпусом (допустимо: {casePsuFormFactors}).',
    integratedGraphicsRequiredCpu:
      'У процессора нет встроенной графики — без видеокарты ПК не выведет изображение.',
    integratedGraphicsRequiredMotherboard:
      'Материнская плата не поддерживает встроенную графику — без видеокарты ПК не выведет изображение.',
    integratedGraphicsRequiredBoth:
      'У процессора и материнской платы нет поддержки встроенной графики — необходима видеокарта.',
    ramMemoryMismatch:
      'Оперативная память {ramMemory} не совместима с поддержкой матплаты {motherboardMemory}.',
    ramSlotsInsufficientError:
      'Суммарное число модулей в наборах оперативной памяти ({moduleCount}) превышает число слотов на материнской плате ({slotCount}).',
    ramCapacityExceededError:
      'Суммарный объём оперативной памяти ({totalGb} ГБ) превышает максимальный объём на материнской плате ({maxGb} ГБ).',
    ramFrequencyAboveMotherboardWarning:
      'Частота оперативной памяти ({ramFrequency} МГц) выше максимальной для материнской платы ({motherboardFrequency} МГц). Память будет работать на пониженной частоте ({motherboardFrequency} МГц).',
    gpuPcieGenPerformanceWarning:
      'Возможна потеря производительности видеокарты: поколение шины на матплате ({motherboardLink}) ниже, чем у видеокарты ({gpuLink}).',
    gpuPcieGenAndLanesPerformanceWarning:
      'Возможна потеря производительности видеокарты: поколение шины и пропускная способность на матплате ({motherboardLink}) ниже, чем у видеокарты ({gpuLink}).',
    gpuPcieLanesPerformanceWarning:
      'Возможна потеря производительности видеокарты: видеокарта {gpuLink} (x{gpuLanes}), на матплате для видеокарты доступно до x{boardLanes}.',
    gpuSlotsInsufficientError:
      'Недостаточно слотов PCI Express на материнской плате: видеокарт ({gpuCount}), слотов ({slotCount}).',
    gpuLengthExceedsCaseMaxError:
      'Длина видеокарты ({gpuLengthMm} мм) превышает максимальную для корпуса ({caseMaxLengthMm} мм).',
    coolerHeightExceedsCaseMaxError:
      'Высота кулера ({coolerHeightMm} мм) превышает максимальную для корпуса ({caseMaxHeightMm} мм).',
    cpuCoolerInsufficientDissipationError:
      'Для выбранного процессора необходимо охлаждение мощностью {minRequiredW} Вт и более, текущая мощность {coolerW} Вт.',
    cpuCoolerMarginalDissipationWarning:
      'Возможен сильный шум и чрезмерное повышение температуры процессора при пиковой нагрузке. Рекомендован кулер мощностью {recommendedW} Вт и более, текущий {coolerW} Вт.',
    storageM2SlotsInsufficientError:
      'Превышено число слотов M.2: выбрано {usedCount}, на материнской плате {slotCount}.',
    storageSataPortsInsufficientError:
      'Превышено число портов SATA: занято {usedCount} (диски и SATA-дисковод), на материнской плате {portCount}.',
    opticalInternalNo525BayError:
      'Внутренний оптический привод требует отсек 5.25", в корпусе такого отсека нет.',
    opticalIdeUnsupportedError:
      'Интерфейс IDE устарел: современные материнские платы такой тип подключения не поддерживают.',
    opticalUsbCAdapterWarningCase:
      'Оптический привод с USB-C: на корпусе нет разъёма USB-C — понадобится переходник USB-C — USB.',
    opticalUsbCAdapterWarningMotherboard:
      'Оптический привод с USB-C: на материнской плате нет разъёма USB-C — понадобится переходник USB-C — USB.',
    opticalUsbCAdapterWarningBoth:
      'Оптический привод с USB-C: на корпусе и материнской плате нет разъёма USB-C — понадобится переходник USB-C — USB.',
    invalidProductLink:
      'Неверная ссылка: она должна начинаться с http:// или https://',
    productNotFound: 'Товар не найден',
    productSpecYes: 'да',
    productSpecNo: 'нет',
    productSpecEmpty: '—',
    productDetails: 'Информация о товаре',
    productDetailsOpen: 'Подробнее',
    productModalClose: 'Закрыть',
    productOpenOnSite: 'Перейти на сайт',
    themeToLight: 'Включить светлую тему',
    themeToDark: 'Включить тёмную тему',
    themeLightTitle: 'Светлая тема',
    themeDarkTitle: 'Тёмная тема',
    languageLabel: 'Язык',
    languageLabelShort: 'Язык',
    languageSystem: 'Системный',
    languageRu: 'Русский',
    languageEn: 'English',
    languageSystemShort: 'Сис',
    languageRuShort: 'Рус',
    languageEnShort: 'Eng',
    sceneLabel: 'Сборка ПК',
    buildCompleteBadge: 'Сборка завершена: все комплектующие подобраны',
    compactCategoryPickerLabel: 'Комплектующие',
    compactCategoryPrev: 'Прокрутить список категорий влево',
    compactCategoryNext: 'Прокрутить список категорий вправо',
    buildTotalLabel: 'Итого за сборку',
    buildTotalEmpty: '—',
    buildPowerConsumptionLabel: 'Потребление сборки',
    buildRecommendedPsuLabel: 'Рек. мощность БП',
    buildPowerWattsValue: '{watts} Вт',
    buildPowerEmpty: '—',
    buildReset: 'Сбросить',
    buildShare: 'Поделиться',
    buildShareCopied: 'Ссылка скопирована',
    buildResetConfirmTitle: 'Сбросить сборку?',
    buildResetConfirmText: 'Все ссылки на комплектующие будут удалены.',
    buildResetConfirmYes: 'Сбросить',
    buildResetConfirmCancel: 'Отмена',
    buildAboutText:
      'Приложение предназначено для отображения актуальной цены и проверки совместимости комплектующих. Работает в первую очередь со ссылками на https://catalog.onliner.by, но также поддерживает вставку иных ссылок — без проверки совместимости и без учёта цены.',
    buildAboutTextPre:
      'Приложение предназначено для отображения актуальной цены и проверки совместимости комплектующих. Работает в первую очередь со ссылками на',
    buildAboutTextPost:
      'но также поддерживает вставку иных ссылок — без проверки совместимости и без учёта цены.',
    psuWattageInsufficientError:
      'Мощность блока питания ({psuW} Вт) ниже расчётного потребления сборки ({buildW} Вт).',
    psuWattageBelowRecommendedWarning:
      'Мощность блока питания ({psuW} Вт) ниже рекомендуемой ({recommendedW} Вт, расчёт + 30%).',
    caseFanSlotsSectionTitle: 'Вентиляторы корпуса',
    caseFanAvailableFansTitle: 'Доступные вентиляторы',
    caseFanInstalledFromLayoutTitle: 'Установлены (из описания)',
    caseFanSlotsSummary: 'Доступно: {available} · Установлено: {installed}',
    caseFanSlotLinkLabel: 'Доп. вентилятор (слот)',
    caseFanSlotLinkLabelNumbered: 'Вентилятор, слот {index}',
    caseFanSizeMismatchError:
      'Размер вентилятора ({fanSizeMm} мм) не подходит для этого слота корпуса ({slotSizeMm} мм).',
    caseLiquidCoolingUnsupportedError: 'Корпус не поддерживает жидкостное охлаждение.',
    caseLiquidCoolingSizeMismatchError:
      'Типоразмер СЖО ({coolerSizeMm} мм) не входит в поддерживаемые корпусом ({caseSizesMm} мм).',
    addCaseFan: 'Добавить',
    lightingControllerLinkLabel: 'Контроллер или разветвитель подсветки',
    lightingControllerNeededArgb:
      'На материнской плате нет разъёмов ARGB 5 В (0 или не указано), в корпусе нет встроенного контроллера подсветки — для подсветки кулера и/или вентиляторов корпуса (ARGB) нужен отдельный контроллер или разветвитель.',
    lightingControllerNeededRgb:
      'На материнской плате нет разъёмов RGB 12 В (0 или не указано), в корпусе нет встроенного контроллера подсветки — для подсветки кулера и/или вентиляторов корпуса (RGB) нужен отдельный контроллер или разветвитель.',
    lightingCaseNoControllerWarning:
      'В корпусе нет встроенного контроллера подсветки — для подключения подсветки вентиляторов и кулера может понадобиться отдельный контроллер или разветвитель.',
    caseFanQuantityDecrease: 'Уменьшить количество вентиляторов',
    caseFanQuantityIncrease: 'Увеличить количество вентиляторов',
    categories: {
      case: 'Корпус',
      caseFan: 'Вентилятор корпуса',
      motherboard: 'Материнская плата',
      cpu: 'Процессор',
      gpu: 'Видеокарта',
      ram: 'Оперативная память',
      psu: 'Блок питания',
      optical: 'Оптический привод',
      cooler: 'Охлаждение',
      disk: 'Диск',
    },
    parts: {
      case: 'Корпус',
      motherboard: 'Материнская плата',
      cpu: 'Процессор',
      ram: 'Оперативная память',
      psu: 'Блок питания',
      cooler: 'Кулер',
      ssd: 'SSD',
      hdd: 'HDD',
      gpu: 'Видеокарта',
      optical: 'Дисковод',
    },
  },
  en: {
    appTitle: 'PC Build',
    linkPlaceholder: 'Link',
    addLink: 'Add link: {title}',
    removeLink: 'Remove link',
    clearField: 'Clear field',
    productLoading: 'Loading product…',
    productLoadFailed: 'Could not load product',
    productCategoryMismatch:
      'This does not look like «{category}»: the product title has no keywords for this part.',
    socketMismatch:
      'CPU socket ({cpuSocket}) is incompatible with the motherboard socket ({motherboardSocket}).',
    coolerCpuSocketMismatch:
      'CPU socket ({cpuSocket}) is not supported by the cooler (supported: {coolerSockets}).',
    coolerMotherboardSocketMismatch:
      'Motherboard socket ({motherboardSocket}) is not supported by the cooler (supported: {coolerSockets}).',
    caseMotherboardFormFactorMismatch:
      'Motherboard form factor ({motherboardFormFactor}) is not supported by the case ({caseFormFactors}).',
    casePsuFormFactorMismatch:
      'PSU form factor ({psuFormFactor}) is not supported by the case (allowed: {casePsuFormFactors}).',
    integratedGraphicsRequiredCpu:
      'The CPU has no integrated graphics — you need a graphics card for display output.',
    integratedGraphicsRequiredMotherboard:
      'The motherboard does not support integrated graphics — you need a graphics card for display output.',
    integratedGraphicsRequiredBoth:
      'The CPU and motherboard do not support integrated graphics — a graphics card is required.',
    ramMemoryMismatch:
      'RAM {ramMemory} is not compatible with motherboard support {motherboardMemory}.',
    ramSlotsInsufficientError:
      'Total RAM modules in kits ({moduleCount}) exceed motherboard memory slots ({slotCount}).',
    ramCapacityExceededError:
      'Total RAM capacity ({totalGb} GB) exceeds the motherboard maximum ({maxGb} GB).',
    ramFrequencyAboveMotherboardWarning:
      'RAM frequency ({ramFrequency} MHz) is above the motherboard maximum ({motherboardFrequency} MHz). The memory will run at the reduced frequency ({motherboardFrequency} MHz).',
    gpuPcieGenPerformanceWarning:
      'The graphics card may not reach full performance: motherboard bus ({motherboardLink}) is lower than the card ({gpuLink}).',
    gpuPcieGenAndLanesPerformanceWarning:
      'The graphics card may not reach full performance: motherboard bus generation and bandwidth ({motherboardLink}) are lower than the card ({gpuLink}).',
    gpuPcieLanesPerformanceWarning:
      'The graphics card may not reach full performance: card {gpuLink} (x{gpuLanes}), motherboard GPU lanes up to x{boardLanes}.',
    gpuSlotsInsufficientError:
      'Not enough PCI Express slots on the motherboard: {gpuCount} graphics cards, {slotCount} slots.',
    gpuLengthExceedsCaseMaxError:
      'Graphics card length ({gpuLengthMm} mm) exceeds the case maximum ({caseMaxLengthMm} mm).',
    coolerHeightExceedsCaseMaxError:
      'CPU cooler height ({coolerHeightMm} mm) exceeds the case maximum ({caseMaxHeightMm} mm).',
    cpuCoolerInsufficientDissipationError:
      'The selected CPU requires cooling rated at {minRequiredW} W or higher; the current cooler is {coolerW} W.',
    cpuCoolerMarginalDissipationWarning:
      'Expect loud fan noise and high CPU temperatures under peak load. A cooler rated at {recommendedW} W or higher is recommended; yours is {coolerW} W.',
    storageM2SlotsInsufficientError:
      'Too many M.2 drives selected: {usedCount} used, but the motherboard has {slotCount} M.2 slots.',
    storageSataPortsInsufficientError:
      'Too many SATA devices: {usedCount} in use (drives and SATA optical drive), but the motherboard has {portCount} SATA ports.',
    opticalInternalNo525BayError:
      'An internal optical drive needs a 5.25" bay, but the case has none.',
    opticalIdeUnsupportedError:
      'IDE is obsolete: modern motherboards do not support this connection type.',
    opticalUsbCAdapterWarningCase:
      'USB-C optical drive: the case has no USB-C port — you will need a USB-C to USB adapter.',
    opticalUsbCAdapterWarningMotherboard:
      'USB-C optical drive: the motherboard has no USB-C port — you will need a USB-C to USB adapter.',
    opticalUsbCAdapterWarningBoth:
      'USB-C optical drive: neither the case nor the motherboard has USB-C — you will need a USB-C to USB adapter.',
    invalidProductLink:
      'Invalid link — it must start with http:// or https://',
    productNotFound: 'Product not found',
    productSpecYes: 'yes',
    productSpecNo: 'no',
    productSpecEmpty: '—',
    productDetails: 'Product details',
    productDetailsOpen: 'Details',
    productModalClose: 'Close',
    productOpenOnSite: 'Open product page',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    themeLightTitle: 'Light theme',
    themeDarkTitle: 'Dark theme',
    languageLabel: 'Lang',
    languageLabelShort: 'Lang',
    languageSystem: 'System',
    languageRu: 'Русский',
    languageEn: 'English',
    languageSystemShort: 'Sys',
    languageRuShort: 'Рус',
    languageEnShort: 'Eng',
    sceneLabel: 'PC build',
    buildCompleteBadge: 'Build complete: all components are matched',
    compactCategoryPickerLabel: 'Components',
    compactCategoryPrev: 'Scroll categories left',
    compactCategoryNext: 'Scroll categories right',
    buildTotalLabel: 'Build total',
    buildTotalEmpty: '—',
    buildPowerConsumptionLabel: 'Build power',
    buildRecommendedPsuLabel: 'PSU (rec.)',
    buildPowerWattsValue: '{watts} W',
    buildPowerEmpty: '—',
    buildReset: 'Reset',
    buildShare: 'Share',
    buildShareCopied: 'Link copied',
    buildResetConfirmTitle: 'Reset the build?',
    buildResetConfirmText: 'All component links will be removed.',
    buildResetConfirmYes: 'Reset',
    buildResetConfirmCancel: 'Cancel',
    buildAboutText:
      'This app shows up-to-date prices and checks component compatibility. It works best with https://catalog.onliner.by links, but also accepts links from other sources — without compatibility checks and without price calculation.',
    buildAboutTextPre:
      'This app shows up-to-date prices and checks component compatibility. It works best with',
    buildAboutTextPost:
      'links, but also accepts links from other sources — without compatibility checks and without price calculation.',
    psuWattageInsufficientError:
      'PSU wattage ({psuW} W) is below the estimated build power draw ({buildW} W).',
    psuWattageBelowRecommendedWarning:
      'PSU wattage ({psuW} W) is below the recommended {recommendedW} W (estimate + 30%).',
    caseFanSlotsSectionTitle: 'Case fans',
    caseFanAvailableFansTitle: 'Available fan slots',
    caseFanInstalledFromLayoutTitle: 'Pre-installed (from spec)',
    caseFanSlotsSummary: 'Available: {available} · Installed: {installed}',
    caseFanSlotLinkLabel: 'Extra case fan (slot)',
    caseFanSlotLinkLabelNumbered: 'Case fan, slot {index}',
    caseFanSizeMismatchError:
      'Fan size ({fanSizeMm} mm) does not fit this case slot ({slotSizeMm} mm).',
    caseLiquidCoolingUnsupportedError: 'This case does not support liquid cooling.',
    caseLiquidCoolingSizeMismatchError:
      'AIO size ({coolerSizeMm} mm) is not among sizes supported by the case ({caseSizesMm} mm).',
    addCaseFan: 'Add',
    lightingControllerLinkLabel: 'Lighting controller or splitter',
    lightingControllerNeededArgb:
      'The motherboard has no ARGB 5 V headers (0 or not specified) and the case has no built-in lighting controller — an ARGB controller or splitter may be required for the CPU cooler and/or case fans.',
    lightingControllerNeededRgb:
      'The motherboard has no RGB 12 V headers (0 or not specified) and the case has no built-in lighting controller — an RGB controller or splitter may be required for the CPU cooler and/or case fans.',
    lightingCaseNoControllerWarning:
      'This case has no built-in lighting controller — you may need a separate controller or splitter to connect fan and cooler lighting.',
    caseFanQuantityDecrease: 'Decrease fan quantity',
    caseFanQuantityIncrease: 'Increase fan quantity',
    categories: {
      case: 'Case',
      caseFan: 'Case fan',
      motherboard: 'Motherboard',
      cpu: 'CPU',
      gpu: 'Graphics card',
      ram: 'RAM',
      psu: 'Power supply',
      optical: 'Optical drive',
      cooler: 'Cooling',
      disk: 'Disk',
    },
    parts: {
      case: 'Case',
      motherboard: 'Motherboard',
      cpu: 'CPU',
      ram: 'RAM',
      psu: 'Power supply',
      cooler: 'Cooler',
      ssd: 'SSD',
      hdd: 'HDD',
      gpu: 'Graphics card',
      optical: 'Optical drive',
    },
  },
}

export function formatMessage(template: string, params?: Record<string, string>) {
  if (!params) return template
  return Object.entries(params).reduce(
    (result, [key, value]) => result.replaceAll(`{${key}}`, value),
    template,
  )
}