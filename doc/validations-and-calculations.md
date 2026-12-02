# Валидации комплектующих и расчётные формулы

Документ описывает логику совместимости и расчётов в приложении «Сборка ПК». Источник правды — код в `src/build/` и контексты `src/components/buildForm/Build*CompatibilityContext.tsx`.

## Общие принципы

### Когда проверка выполняется

- В расчёт попадают **только строки с успешно загруженным товаром Onliner** (карточка с характеристиками), без ошибки категории и без «битой» ссылки.
- **Внешние URL** (не `catalog.onliner.by`): сохраняются в сборке, **не участвуют** в совместимости, потреблении и цене.
- Парные проверки (CPU + матплата, корпус + GPU и т.д.) **не срабатывают**, пока не известны **обе** стороны пары (или не выполняются условия из раздела, например «матплата в сборке» для ARGB).
- Для агрегатов с несколькими строками одной категории (несколько GPU, несколько наборов RAM, несколько дисков) берётся **последний отчёт по матплате/корпусу** (`pickLast`) и **сумма/перебор** по строкам RAM/GPU/дисков — см. соответствующие контексты.

### Уровни сообщений

| Уровень | На схеме | Примеры |
|--------|----------|---------|
| **Ошибка** (красный) | Подсветка детали как неверной | Сокет, форм-фактор, нехватка слотов PCIe/RAM/M.2/SATA, БП \< потребление, кулер \< TDP CPU |
| **Предупреждение** (оранжевый) | Предупреждение на категории | БП ниже рекомендуемого +30 %, кулер между TDP и 1.25×TDP, частота RAM \> платформы, PCIe gen/lanes, подсветка |
| **Информация** (синий) | — | Неуправляемая RGB (`rgb_static`) |

### Ссылки

- **Onliner:** `https://catalog.onliner.by/...` — загрузка, валидация.
- **Неверный URL:** ошибка «Неверная ссылка».
- **Onliner, товар не найден:** после таймаута/прокси — «Товар не найден».
- **Категория:** `matchProductCategory` — ключевые слова в названии и пути URL (`src/build/matchProductCategory.ts`).

---

## 1. Сокет CPU и материнской платы

**Файлы:** `BuildSocketCompatibilityContext.tsx`, `extractSocketFromSpecifications.ts`

**Условие ошибки:** заданы сокеты CPU и матплаты, строки не совпадают (нормализованное сравнение).

\[
\text{ошибка} \Leftrightarrow S_{\text{cpu}} \neq S_{\text{mb}},\quad S_{\text{cpu}}, S_{\text{mb}} \neq \varnothing
\]

---

## 2. Сокет кулера

**Файлы:** `BuildCoolerSocketCompatibilityContext.tsx`, `coolerSupportsCpuSocket`

- **CPU:** сокет кулера должен включать сокет выбранного процессора.
- **Матплата:** список поддерживаемых сокетов кулера должен включать сокет матплаты.

Ошибка, если кулер в сборке и целевой сокет известен, но список поддержки **не содержит** этот сокет.

---

## 3. Форм-фактор блока питания и корпуса

**Файлы:** `BuildPsuFormFactorCompatibilityContext.tsx`, `extractPsuFormFactorFromSpecifications.ts`, `psuFormFactor.ts`

- **БП:** характеристика «Форм-фактор» → канон (ATX, SFX, SFX-L, TFX, Flex ATX, …).
- **Корпус:** «Форм-фактор блока питания» (или поиск по названию характеристики).

**Условие ошибки:** оба известны, форм-фактор БП **не входит** в список, указанный для корпуса. Если у корпуса список пуст — проверка не выполняется.

---

## 4. Встроенная графика без видеокарты

**Файлы:** `BuildIntegratedGraphicsCompatibilityContext.tsx`, `extractIntegratedGraphicsFromSpecifications.ts`

- **CPU:** «Встроенная графика» (`да` / название iGPU / `нет`).
- **Матплата:** «Поддержка встроенной графики».
- **Видеокарта в сборке** — любая успешно загруженная строка GPU снимает проверку.

**Условие ошибки:** матплата и CPU в сборке, **нет** видеокарты, и хотя бы у одного из пары **явно нет** поддержки (`нет`), при этом оба сразу с поддержкой (`да` + `да`) — единственный OK без дискретной GPU.

Сообщения: только CPU / только матплата / оба. Подсветка на схеме: CPU и матплата.

---

## 5. Форм-фактор матплаты и корпуса

**Файлы:** `BuildFormFactorCompatibilityContext.tsx`, `motherboardFormFactor.ts`, `caseSupportsMotherboardFormFactor`

**Условие ошибки:** известны поддерживаемые корпусом форм-факторы и форм-фактор матплаты; матплата **не входит** в список корпуса.

---

## 6. Оперативная память

**Файлы:** `BuildRamCompatibilityContext.tsx`, `extractMemoryFromSpecifications.ts`

### 6.1 Тип памяти (ошибка)

Совместимость: одинаковые `DDR` (3/4/5) и форм-фактор модуля (`DIMM` / `SO-DIMM`).

\[
\text{OK} \Leftrightarrow \text{ddr}_{\text{ram}} = \text{ddr}_{\text{mb}} \land \text{FF}_{\text{ram}} = \text{FF}_{\text{mb}}
\]

### 6.2 Число модулей (ошибка)

\[
\sum_i N_{\text{modules},i} > N_{\text{slots,mb}} \Rightarrow \text{ошибка на строках, участвующих в превышении}
\]

Учитывается порядок строк RAM в форме (кумулятивный лимит).

### 6.3 Объём (ошибка)

\[
\sum_i V_i^{\text{(ГБ)}} > V_{\max}^{\text{mb}} \Rightarrow \text{ошибка}
\]

### 6.4 Частота (предупреждение)

Если частота набора RAM **выше** максимальной для матплаты — предупреждение (память будет работать на пониженной частоте платформы).

---

## 7. PCI Express (видеокарты)

**Файлы:** `BuildPcieCompatibilityContext.tsx`, `extractPcieFromSpecifications.ts`

### 7.1 Недостаточно слотов x16 (ошибка)

\[
N_{\text{gpu}} > N_{\text{x16,mb}} \Rightarrow \text{ошибка}
\]

### 7.2 Производительность (предупреждения)

Для каждой видеокарты по порядку в форме назначается слот матплаты (`assignMotherboardSlotToGpu`), сравнение `compareGpuToAssignedSlot`:

- **Поколение:** PCIe на плате **ниже**, чем у GPU.
- **Линии:** GPU требует больше линий, чем даёт назначенный слот.
- Комбинированное предупреждение, если оба фактора.

Недостаточный слот не даёт предупреждений по gen/lanes для этой строки.

---

## 8. Длина видеокарты и корпус

**Файлы:** `BuildGpuLengthCompatibilityContext.tsx`

\[
L_{\text{gpu}} > L_{\max,\text{case}} \Rightarrow \text{ошибка}
\]

(мм из характеристик.)

---

## 9. Высота кулера и корпус

**Файлы:** `BuildCoolerHeightCompatibilityContext.tsx`

\[
H_{\text{cooler}} > H_{\max,\text{case}} \Rightarrow \text{ошибка}
\]

---

## 10. Тепловой баланс CPU ↔ кулер

**Файлы:** `BuildCpuCoolerThermalCompatibilityContext.tsx`, `enrichCpuCalculatedTdpInSpecifications.ts`, `enrichCoolerCalculatedTdpInSpecifications.ts`

Обозначения:

- \(Q_{\text{cpu}}\) — расчётное тепловыделение CPU (Вт), «расчётная тепловая мощность».
- \(Q_{\text{cooler}}\) — расчётная рассеиваемая мощность кулера (Вт).

### 10.1 Расчёт \(Q_{\text{cpu}}\) (приоритет)

1. **Макс. TDP из каталога** (характеристика «макс. расчётная тепловая мощность»), если есть.
2. **AMD:** базовая TDP × **1.35** (модельный ряд AMD).
3. **Формула по ядрам/частоте/техпроцессу:**

Эффективное число ядер:

\[
N_{\text{eff}} = \begin{cases}
P + 0.4 \cdot E & \text{если указаны P- и E-ядра} \\
N_{\text{total}} & \text{иначе}
\end{cases}
\]

Коэффициент техпроцесса \(K_{\text{нм}}\):

| нм | \(K_{\text{нм}}\) |
|----|-------------------|
| 3–5 | 2.2 |
| 6–7 | 2.6 |
| 10 | 3.2 |
| 12–14 | 3.8 |

\[
Q_{\text{cpu}} = \mathrm{round}\bigl(N_{\text{eff}} \cdot f_{\text{boost,ГГц}} \cdot K_{\text{нм}} + 15\bigr)
\]

(+15 Вт — «постоянная» SoC/платформа в коде.)

### 10.2 Расчёт \(Q_{\text{cooler}}\)

**Воздушный:**

\[
Q_{\text{air}} = 60 + 25 \cdot N_{\text{трубок}} + 10 \cdot N_{\text{вентиляторов}} + K_{\text{диам}}
\]

\(K_{\text{диам}}\): ≤92 мм → 0; 93–139 мм → 10; ≥140 мм → 20.

**Жидкостной (СЖО):** по длине радиатора \(L_{\text{рад}}\) (мм):

- \(L \le 120\) → 130 Вт  
- \(120 < L \le 240\) → \(\mathrm{round}(0.95 \cdot L)\) (140 мм → ~133 Вт, 240 мм → ~228 Вт)  
- \(240 < L < 360\) → \(\mathrm{round}(0.9 \cdot L)\) (280 мм → ~252 Вт)  
- \(L \ge 360\) → \(\mathrm{round}(0.85 \cdot L)\) (360 мм → 306 Вт, 420 мм → 357 Вт)

(Длина из типоразмера СЖО или диаметр × число вентиляторов.)

### 10.3 Правила совместимости

\[
Q_{\text{recommended}} = \lceil 1.25 \cdot Q_{\text{cpu}} \rceil
\]

| Условие | Результат |
|---------|-----------|
| \(Q_{\text{cooler}} < Q_{\text{cpu}}\) | **Ошибка** |
| \(Q_{\text{cpu}} \le Q_{\text{cooler}} < Q_{\text{recommended}}\) | **Предупреждение** (шум/температура) |
| \(Q_{\text{cooler}} \ge Q_{\text{recommended}}\) | OK |

---

## 11. Жидкостное охлаждение и корпус

**Файлы:** `BuildCaseLiquidCoolingCompatibilityContext.tsx`

- **Ошибка:** в сборке СЖО, корпус **не поддерживает** жидкостное охлаждение.
- **Ошибка:** типоразмер радиатора СЖО (мм) **не входит** в список поддерживаемых корпусом.
- Слоты корпуса: СЖО может **занимать** вентиляторные места (`extractLiquidCoolerCaseFanOccupancy`) — уменьшает `effectiveEmptySlots`.

---

## 12. Вентиляторы корпуса

**Файлы:** `BuildCaseFanSlotsContext.tsx`, `parseCaseFanLayoutFromSpecText.ts`, `buildCaseFanLayoutSlots.ts`, `extractCaseFanSlotsFromSpecifications.ts`

### 12.1 Слоты

- `totalSlots` — из «общего количества мест» или сумма мест из «Расположение вентиляторов».
- `installedCount` — штатные вентиляторы (число или блок «установлены» в раскладке).
- `emptySlots = max(0, totalSlots - installedCount)`.
- Минус слоты, занятые радиатором СЖО → `effectiveEmptySlots`.

### 12.2 Зоны «3×120 или 2×140»

- Каждое место имеет `allowedSizesMm` (оба варианта из «или»).
- Вентилятор подходит, если диаметр ∈ `allowedSizesMm`.
- Если в зоне выбран размер из **альтернативы** (например 140 мм при 3×120 или 2×140), **totalSlots** зоны уменьшается до альтернативного числа мест (`computeTotalSlotsWithFanPlacements`).
- Индексы слотов: штатные вентиляторы занимают места по **зонам** из описания; доп. вентиляторы смещаются на следующие свободные глобальные индексы.

### 12.3 Ошибка размера

Для строки вентилятора: для каждого из `quantity` слотов подряд — несовпадение с `allowedSizesMm` → **ошибка** на поле.

---

## 13. Накопители и SATA

**Файлы:** `BuildStorageCompatibilityContext.tsx`, `extractStorageFromSpecifications.ts`

Подсчёт занятости:

\[
N_{\text{M.2}} = \#\text{дисков M.2},\quad
N_{\text{SATA}} = \#\text{дисков SATA} + \#\text{оптических с SATA}
\]

**Ошибки:**

\[
N_{\text{M.2}} > N_{\text{слотов M.2,mb}},\quad
N_{\text{SATA}} > N_{\text{портов SATA,mb}}
\]

---

## 14. Оптический привод

**Файлы:** `BuildOpticalBayCompatibilityContext.tsx`, IDE / USB‑C

### 14.1 Отсек 5.25" (ошибка)

Внутренний привод для ПК при `отсеков 5.25" = 0` в корпусе.

### 14.2 IDE (ошибка)

Привод с IDE при выбранной матплате (современные платы IDE не поддерживают).

### 14.3 USB‑C (предупреждение)

Оптический с USB‑C без разъёма USB‑C на корпусе и/или матплате — предупреждение о переходнике.

---

## 15. Подсветка (ARGB / RGB)

**Файлы:** `evaluateLightingCompatibility.ts`, `extractLightingFromSpecifications.ts`

Участвуют виды: `argb`, `rgb` (управляемая); `rgb_static` — только **инфо**; `none` — без проверок.

### 15.1 Поле контроллера/разветвителя

«Контроллер в корпусе» — явный контроллер подсветки **или** «Управление оборотами комплектных вентиляторов (PWM)» = да (встроенный PWM-хаб).

Показывается, если: корпус известен, **нет** встроенного контроллера, в сборке есть ARGB или RGB.

### 15.2 Предупреждения (оранжевые)

- **Нет контроллера в корпусе** и нет ссылки на аксессуар — мягкое напоминание (на корпусе и в блоке поля).
- **ARGB при 0 разъёмов ARGB на плате** (только если **матплата в сборке**), нет контроллера в корпусе, нет ссылки на аксессуар — жёсткое сообщение.
- Аналогично для **RGB 12 В**.
- **ARGB + RGB одновременно** при нехватке соответствующих разъёмов на плате (если плата в сборке).
- **Комплектные вентиляторы корпуса** ARGB/RGB **≠** тип доп. вентилятора — ошибка/предупреждение на корпусе.

Ссылка на контроллер/разветвитель (валидный URL) снимает предупреждения с **схемы**; проверки по разъёмам плату не трогают, пока плата **не выбрана** (`motherboardInBuild === false`).

---

## 16. Блок питания

**Файлы:** `BuildBuildPowerContext.tsx`, `calculateRowBuildPowerWatts.ts`, `extractPsuRatedWattageFromSpecifications.ts`

### 16.1 Суммарное потребление сборки

Суммируются вклады **всех строк** с рассчитанной мощностью (Вт), округление в контексте:

| Категория | Формула вклада (Вт) |
|-----------|---------------------|
| **CPU** | \(Q_{\text{cpu}}\) (см. §10.1) |
| **Кулер** | СЖО: по таблице/размеру (`liquidCoolerPowerWByRadiatorSizeMm`); воздух: \(5 \times N_{\text{вент}}\) |
| **Матплата** | По форм-фактору: Thin Mini-ITX 15, mini-ITX 25, micro-ATX 30, ATX 40, E-ATX 55, CEB / SSI EEB 70 |
| **RAM** | \(5 \times N_{\text{модулей в наборе}}\) |
| **GPU** | TDP из базы `gpu.json` по чипу (если найден) |
| **Диск** | SSD M.2: 10; SSD 2.5": 5; HDD 3.5": 10; HDD 2.5": 5 |
| **Оптический** | SATA: по характеристикам; USB — 0 в расчёте SATA |
| **Вентилятор корпуса** (доп. ссылка в форме) | \(5 \times \text{quantity}\) |
| **Корпус** | \(5 \times N_{\text{штатных}}\) — `installedCount` из характеристик / раскладки |
| **БП** | не учитывается |

Константы в коде: `BUILD_POWER_RAM_W_PER_MODULE = 5`, `BUILD_POWER_CASE_FAN_W = 5`, `BUILD_POWER_PSU_HEADROOM_FACTOR = 1.3`.

### 16.2 Рекомендуемая мощность БП

\[
W_{\text{rec}} = \lceil 1.3 \cdot W_{\text{build}} \rceil
\]

### 16.3 Правила для выбранного БП

Пусть \(W_{\text{psu}}\) — номинал из характеристик.

| Условие | Результат |
|---------|-----------|
| \(W_{\text{psu}} < W_{\text{build}}\) | **Ошибка** |
| \(W_{\text{build}} \le W_{\text{psu}} < W_{\text{rec}}\) | **Предупреждение** |
| \(W_{\text{psu}} \ge W_{\text{rec}}\) | OK |

Проверки БП не активны, пока нет суммарного потребления или не задан БП.

---

## 17. Потребление кулера (СЖО) — справочник Вт

Таблица `AIO_POWER_W_BY_SIZE` (мм → Вт): 120→10, 240→15, 280→18, 360→20, 420→25; для промежуточных — ближайший меньший стандартный размер.

---

## 18. Цена сборки

**Файлы:** `BuildProductPriceContext.tsx`

- Учитываются цены строк Onliner с распознанной суммой в BYN.
- Недоступная цена — предупреждение на поле.
- Вентиляторы корпуса: цена × `quantity`.

---

## 19. Карта модулей кода

| Область | Модуль |
|---------|--------|
| Ссылки | `validateBuildLink.ts` |
| Категория товара | `matchProductCategory.ts` |
| Сокет | `extractSocketFromSpecifications.ts`, `BuildSocketCompatibilityContext` |
| Кулер / сокет | `BuildCoolerSocketCompatibilityContext` |
| Форм-фактор МП | `BuildFormFactorCompatibilityContext`, `motherboardFormFactor.ts` |
| Форм-фактор БП | `BuildPsuFormFactorCompatibilityContext`, `psuFormFactor.ts` |
| iGPU без GPU | `BuildIntegratedGraphicsCompatibilityContext`, `extractIntegratedGraphicsFromSpecifications.ts` |
| RAM | `BuildRamCompatibilityContext`, `extractRamSlotsFromSpecifications.ts` |
| PCIe | `BuildPcieCompatibilityContext`, `extractPcieFromSpecifications.ts` |
| GPU длина | `BuildGpuLengthCompatibilityContext` |
| Кулер высота | `BuildCoolerHeightCompatibilityContext` |
| CPU↔кулер TDP | `BuildCpuCoolerThermalCompatibilityContext`, `enrich*CalculatedTdp*` |
| СЖО↔корпус | `BuildCaseLiquidCoolingCompatibilityContext` |
| Вентиляторы корпуса | `BuildCaseFanSlotsContext`, `buildCaseFanLayoutSlots.ts` |
| Диски / SATA | `BuildStorageCompatibilityContext` |
| Оптика | `BuildOpticalBayCompatibilityContext`, `BuildOpticalUsbCWarningContext` |
| Подсветка | `evaluateLightingCompatibility.ts`, `BuildLightingCompatibilityContext` |
| Питание | `calculateRowBuildPowerWatts.ts`, `BuildBuildPowerContext` |
| Состояние URL | `buildUrlState.ts` |

---

*Документ сгенерирован по состоянию репозитория; при изменении логики обновляйте этот файл вместе с кодом.*