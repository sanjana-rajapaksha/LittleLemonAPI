const BADGE_VARIANTS = {
  success: {
    pill: 'bg-success-container text-on-success-container',
    dot: 'bg-success',
  },
  warning: {
    pill: 'bg-warning-container text-on-warning-container',
    dot: 'bg-warning',
  },
  info: {
    pill: 'bg-info-container text-on-info-container',
    dot: 'bg-info',
  },
  error: {
    pill: 'bg-error-container text-on-error-container',
    dot: 'bg-error',
  },
  primary: {
    pill: 'bg-primary text-on-primary',
    dot: 'bg-on-primary',
  },
  secondary: {
    pill: 'bg-secondary-container text-on-secondary-container',
    dot: 'bg-primary',
  },
  neutral: {
    pill: 'bg-surface-container-low border border-outline-variant text-on-surface-variant',
    dot: 'bg-outline',
  },
  muted: {
    pill: 'bg-surface-container text-on-surface-variant',
    dot: 'bg-outline',
  },
}

const BADGE_SIZES = {
  sm: 'px-2.5 py-0.5 text-label-md',
  md: 'px-3 py-1 text-label-md',
  lg: 'px-4 py-2 text-label-lg',
}

/**
 * Status pill badge with semantic color variants and optional indicator dot.
 */
export function Badge({
  children,
  variant = 'neutral',
  size = 'md',
  dot = false,
  isStatus = true,
  className = '',
  ...props
}) {
  const styles = BADGE_VARIANTS[variant] || BADGE_VARIANTS.neutral
  const sizeClass = BADGE_SIZES[size] || BADGE_SIZES.md
  const dotSizeClass = size === 'lg' ? 'w-2 h-2' : 'w-1.5 h-1.5'

  return (
    <span
      role={isStatus ? 'status' : undefined}
      className={`inline-flex items-center gap-1.5 rounded-full font-label shrink-0 ${styles.pill} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {dot ? (
        <span className={`${dotSizeClass} rounded-full ${styles.dot}`} aria-hidden="true" />
      ) : null}
      <span>{children}</span>
    </span>
  )
}

/**
 * Compact numeric pill badge (used for cart counts and inline counters).
 */
export function NumericBadge({ count, className = '', ariaHidden = true, ...props }) {
  return (
    <span
      aria-hidden={ariaHidden}
      className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-secondary-container text-on-secondary-container font-mono text-mono-sm tabular-nums ${className}`.trim()}
      {...props}
    >
      {count}
    </span>
  )
}

export default Badge
