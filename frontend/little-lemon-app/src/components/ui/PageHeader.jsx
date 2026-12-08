import { Link } from 'react-router-dom'
import { Icon } from './Icon'

/**
 * Page-level header with optional back navigation, status badge, subtitle, and right-aligned actions.
 */
export function PageHeader({
  title,
  subtitle,
  titleMono = false,
  badge,
  backLink,
  actions,
  className = '',
}) {
  const titleFontClass = titleMono
    ? 'font-mono text-display-md-mobile lg:text-display-md text-on-surface tabular-nums'
    : 'font-headline text-display-md-mobile lg:text-display-md text-on-surface'

  const renderBackLink = () => {
    if (!backLink) return null
    const linkClass =
      'inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline self-start'
    const inner = (
      <>
        <Icon name="arrow_back" className="text-title-md" />
        <span>{backLink.label}</span>
      </>
    )

    if (backLink.to) {
      return (
        <Link to={backLink.to} className={linkClass}>
          {inner}
        </Link>
      )
    }
    if (backLink.href) {
      return (
        <a href={backLink.href} className={linkClass}>
          {inner}
        </a>
      )
    }
    return (
      <button type="button" onClick={backLink.onClick} className={`${linkClass} cursor-pointer`}>
        {inner}
      </button>
    )
  }

  return (
    <header
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${className}`.trim()}
    >
      <div className="flex flex-col gap-2">
        {renderBackLink()}
        <div className="flex flex-wrap items-center gap-3">
          <h1 className={titleFontClass}>{title}</h1>
          {badge || null}
        </div>
        {subtitle ? (
          <p className="font-body text-body-md text-on-surface-variant">{subtitle}</p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto shrink-0">
          {actions}
        </div>
      ) : null}
    </header>
  )
}

export default PageHeader
