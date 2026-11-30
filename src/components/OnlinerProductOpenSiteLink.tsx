import { FaExternalLinkAlt } from 'react-icons/fa'

type OnlinerProductOpenSiteLinkProps = {
  href: string
  label: string
}

export function OnlinerProductOpenSiteLink({ href, label }: OnlinerProductOpenSiteLinkProps) {
  return (
    <a
      className="onliner-product-preview__icon-btn"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
    >
      <FaExternalLinkAlt aria-hidden className="onliner-product-preview__icon-btn-glyph" size={16} />
    </a>
  )
}