/**
 * Consistent section heading with optional eyebrow label, subtitle, hairline divider,
 * and right-aligned action slot.
 */
export function SectionHeader({
  title,
  subtitle,
  eyebrow,
  action,
  size = 'md',
  bordered = false,
  className = '',
}) {
  const titleClass =
    size === 'lg'
      ? 'font-headline text-display-md-mobile lg:text-display-md text-on-surface text-balance'
      : 'font-headline text-headline-md text-on-surface'

  const borderClass = bordered ? 'pb-2 border-b border-outline-variant' : ''

  return (
    <div
      className={`flex flex-col sm:flex-row sm:items-end justify-between gap-4 ${borderClass} ${className}`.trim()}
    >
      <div className="flex flex-col gap-1.5">
        {eyebrow ? (
          <span className="font-label text-label-md text-primary uppercase tracking-widest">
            {eyebrow}
          </span>
        ) : null}
        <h2 className={titleClass}>{title}</h2>
        {subtitle ? (
          <p className="font-body text-body-md text-on-surface-variant max-w-prose">
            {subtitle}
          </p>
        ) : null}
      </div>
      {action ? <div className="shrink-0 self-start sm:self-auto">{action}</div> : null}
    </div>
  )
}

export default SectionHeader
