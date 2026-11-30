import { HiInformationCircle } from 'react-icons/hi2'

type OnlinerProductDetailsButtonProps = {
  label: string
  onClick: () => void
}

export function OnlinerProductDetailsButton({ label, onClick }: OnlinerProductDetailsButtonProps) {
  return (
    <button
      type="button"
      className="onliner-product-preview__icon-btn"
      onClick={onClick}
      aria-label={label}
    >
      <HiInformationCircle aria-hidden className="onliner-product-preview__icon-btn-glyph" size={22} />
    </button>
  )
}