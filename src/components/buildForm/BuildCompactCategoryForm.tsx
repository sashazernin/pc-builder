import { useCallback, useEffect, useRef, useState } from 'react'
import { HiChevronLeft, HiChevronRight } from 'react-icons/hi2'
import { useLocale } from '../../i18n/LocaleProvider'
import type { CategoryId } from '../../i18n/messages'
import { BUILD_FORM_CATEGORIES } from './buildFormConfig'
import { BuildCategorySection } from './BuildCategorySection'
import { CATEGORY_ICONS } from './categoryIcons'
import { useBuildHover } from './BuildHoverContext'
import './BuildCompactCategoryForm.css'

/** Игнорируем субпиксельное «обрезание» (из‑за него был лишний микроскролл). */
const SCROLL_EDGE_EPS_PX = 2
const TRACK_SCROLL_INSET_PX = 8

function getChipSpanInTrack(track: HTMLDivElement, chip: HTMLButtonElement) {
  if (chip.parentElement === track) {
    const left = chip.offsetLeft
    return { left, right: left + chip.offsetWidth }
  }
  const trackRect = track.getBoundingClientRect()
  const chipRect = chip.getBoundingClientRect()
  const left = chipRect.left - trackRect.left + track.scrollLeft
  return { left, right: left + chipRect.width }
}

/** Центрирование активной категории — только внутри трека, без прокрутки страницы. */
function scrollChipToCenterInTrack(track: HTMLDivElement, chip: HTMLButtonElement) {
  const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth)
  const { left, right } = getChipSpanInTrack(track, chip)
  const target = left + (right - left) / 2 - track.clientWidth / 2
  track.scrollTo({ left: Math.max(0, Math.min(target, maxScroll)), behavior: 'smooth' })
}

/**
 * Вправо: среди пересекающих видимую область — с max обрезкой справа;
 * иначе ближайший полностью справа (левый край минимален), не «Диск» в конце списка.
 */
function findChipForScrollNextByRect(
  track: HTMLDivElement,
  chips: HTMLButtonElement[],
): HTMLButtonElement | null {
  const trackRect = track.getBoundingClientRect()
  const limitRight = trackRect.right - TRACK_SCROLL_INSET_PX

  const extending = chips.filter(
    (chip) => chip.getBoundingClientRect().right > limitRight + SCROLL_EDGE_EPS_PX,
  )
  if (extending.length === 0) return null

  const overlappingViewport = extending.filter((chip) => {
    const r = chip.getBoundingClientRect()
    return (
      r.left < trackRect.right - SCROLL_EDGE_EPS_PX &&
      r.right > trackRect.left + SCROLL_EDGE_EPS_PX
    )
  })

  if (overlappingViewport.length > 0) {
    return overlappingViewport.reduce((best, chip) => {
      const clip = chip.getBoundingClientRect().right - limitRight
      const bestClip = best.getBoundingClientRect().right - limitRight
      return clip > bestClip ? chip : best
    })
  }

  return extending.reduce((best, chip) => {
    const left = chip.getBoundingClientRect().left
    const bestLeft = best.getBoundingClientRect().left
    return left < bestLeft ? chip : best
  })
}

/** Влево: сильнее всего обрезан слева среди частично видимых, иначе крайняя скрытая. */
function findChipForScrollPrev(
  track: HTMLDivElement,
  chips: HTMLButtonElement[],
): HTMLButtonElement | null {
  const viewStart = track.scrollLeft

  let bestPartial: { chip: HTMLButtonElement; overflow: number } | null = null

  for (const chip of chips) {
    const { left, right } = getChipSpanInTrack(track, chip)
    if (left >= viewStart - SCROLL_EDGE_EPS_PX) continue
    if (right <= viewStart) continue

    const overflow = viewStart - left
    if (!bestPartial || overflow > bestPartial.overflow) {
      bestPartial = { chip, overflow }
    }
  }
  if (bestPartial) return bestPartial.chip

  for (let i = chips.length - 1; i >= 0; i--) {
    const chip = chips[i]
    const { right } = getChipSpanInTrack(track, chip)
    if (right <= viewStart + SCROLL_EDGE_EPS_PX) return chip
  }
  return null
}

export function BuildCompactCategoryForm() {
  const { t } = useLocale()
  const {
    activeFormCategory,
    selectFormCategory,
    categoryHasMismatch,
    categoryHasWarning,
    categoryHasSuccessfulFill,
  } = useBuildHover()
  const trackRef = useRef<HTMLDivElement>(null)
  const btnRefs = useRef(new Map<CategoryId, HTMLButtonElement>())
  const [canScrollPrev, setCanScrollPrev] = useState(false)
  const [canScrollNext, setCanScrollNext] = useState(false)

  const getOrderedChips = useCallback((): HTMLButtonElement[] => {
    return BUILD_FORM_CATEGORIES.map((c) => btnRefs.current.get(c.id)).filter(
      (el): el is HTMLButtonElement => el != null,
    )
  }, [])

  const updateScrollCaps = useCallback(() => {
    const track = trackRef.current
    if (!track) return
    const maxScroll = track.scrollWidth - track.clientWidth
    setCanScrollPrev(track.scrollLeft > 2)
    setCanScrollNext(track.scrollLeft < maxScroll - 2)
  }, [])

  const scrollTrack = useCallback(
    (direction: 'prev' | 'next') => {
      const track = trackRef.current
      if (!track) return
      const chips = getOrderedChips()
      if (chips.length === 0) return

      if (direction === 'next') {
        const trackRect = track.getBoundingClientRect()
        const limitRight = trackRect.right - TRACK_SCROLL_INSET_PX
        const target = findChipForScrollNextByRect(track, chips)
        if (!target) return

        const delta = target.getBoundingClientRect().right - limitRight
        if (delta <= SCROLL_EDGE_EPS_PX) return

        const maxScroll = Math.max(0, track.scrollWidth - track.clientWidth)
        track.scrollTo({
          left: Math.min(track.scrollLeft + delta, maxScroll),
          behavior: 'smooth',
        })
        return
      }

      const target = findChipForScrollPrev(track, chips)
      if (!target) return
      target.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
        inline: 'start',
      })
    },
    [getOrderedChips],
  )

  useEffect(() => {
    const el = btnRefs.current.get(activeFormCategory)
    const track = trackRef.current
    if (!el || !track) return
    scrollChipToCenterInTrack(track, el)
  }, [activeFormCategory])

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    updateScrollCaps()
    track.addEventListener('scroll', updateScrollCaps, { passive: true })
    const ro = new ResizeObserver(() => updateScrollCaps())
    ro.observe(track)
    return () => {
      track.removeEventListener('scroll', updateScrollCaps)
      ro.disconnect()
    }
  }, [updateScrollCaps])

  return (
    <div className="build-compact-form">
      <div className="build-compact-form__scroller">
        <button
          type="button"
          className="build-compact-form__arrow"
          disabled={!canScrollPrev}
          aria-label={t('compactCategoryPrev')}
          onClick={() => scrollTrack('prev')}
        >
          <HiChevronLeft className="build-compact-form__arrow-icon" aria-hidden />
        </button>
        <div
          ref={trackRef}
          className="build-compact-form__track"
          role="tablist"
          aria-label={t('compactCategoryPickerLabel')}
        >
          {BUILD_FORM_CATEGORIES.map((config) => {
            const Icon = CATEGORY_ICONS[config.id]
            const label = t(`categories.${config.id}`)
            const isActive = activeFormCategory === config.id
            const tabId = `compact-category-tab-${config.id}`
            const panelId = `compact-category-panel-${config.id}`
            const isInvalid = categoryHasMismatch(config.id)
            const isWarning = !isInvalid && categoryHasWarning(config.id)
            const isFilled =
              !isInvalid && !isWarning && categoryHasSuccessfulFill(config.id)

            return (
              <button
                key={config.id}
                id={tabId}
                ref={(node) => {
                  if (node) btnRefs.current.set(config.id, node)
                  else btnRefs.current.delete(config.id)
                  updateScrollCaps()
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                className={[
                  'build-compact-form__chip',
                  isActive ? 'build-compact-form__chip--active' : '',
                  isInvalid ? 'build-compact-form__chip--invalid' : '',
                  isWarning ? 'build-compact-form__chip--warning' : '',
                  isFilled ? 'build-compact-form__chip--filled' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => selectFormCategory(config.id)}
              >
                <Icon className="build-compact-form__chip-icon" aria-hidden />
                <span className="build-compact-form__chip-label">{label}</span>
              </button>
            )
          })}
        </div>
        <button
          type="button"
          className="build-compact-form__arrow"
          disabled={!canScrollNext}
          aria-label={t('compactCategoryNext')}
          onClick={() => scrollTrack('next')}
        >
          <HiChevronRight className="build-compact-form__arrow-icon" aria-hidden />
        </button>
      </div>

      {BUILD_FORM_CATEGORIES.map((config) => {
        const isActive = activeFormCategory === config.id
        const tabId = `compact-category-tab-${config.id}`
        const panelId = `compact-category-panel-${config.id}`

        return (
          <div
            key={config.id}
            id={panelId}
            className={[
              'build-compact-form__panel',
              !isActive ? 'build-compact-form__panel--hidden' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            role="tabpanel"
            aria-labelledby={tabId}
            hidden={!isActive}
          >
            <BuildCategorySection
              config={config}
              variant="compact"
              compactSelected={isActive}
            />
          </div>
        )
      })}
    </div>
  )
}