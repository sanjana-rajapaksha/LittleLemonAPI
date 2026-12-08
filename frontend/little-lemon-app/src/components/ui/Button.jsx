import { Link } from 'react-router-dom'
import { Icon } from './Icon'

const VARIANT_CLASSES = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-container border border-transparent',
  secondary:
    'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low',
  outline:
    'border border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-low',
  ghost:
    'border border-transparent bg-transparent text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface',
  success:
    'bg-success text-on-success hover:opacity-90 border border-transparent',
}

const SIZE_CLASSES = {
  sm: 'px-3 py-1.5 text-label-md gap-1.5',
  md: 'px-4 py-2 text-label-lg gap-2',
  lg: 'px-6 py-3 text-label-lg gap-2',
}

/**
 * Editorial button supporting primary, secondary, outline, ghost, and success variants.
 * Renders as a React Router Link when `to` is provided, an anchor when `href` is provided,
 * or a native button otherwise.
 */
export function Button({
  children,
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  fullWidth = false,
  to,
  href,
  type = 'button',
  disabled = false,
  className = '',
  ...props
}) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md
  const widthClass = fullWidth ? 'w-full' : ''
  const disabledClass = disabled
    ? 'opacity-50 pointer-events-none cursor-not-allowed'
    : 'cursor-pointer'

  const classes = [
    'inline-flex items-center justify-center rounded font-label transition-colors duration-state-change focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
    variantClass,
    sizeClass,
    widthClass,
    disabledClass,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {leftIcon ? <Icon name={leftIcon} className="text-title-md shrink-0" /> : null}
      {children}
      {rightIcon ? <Icon name={rightIcon} className="text-title-md shrink-0" /> : null}
    </>
  )

  if (to) {
    return (
      <Link to={to} className={classes} aria-disabled={disabled || undefined} {...props}>
        {content}
      </Link>
    )
  }

  if (href) {
    return (
      <a href={href} className={classes} aria-disabled={disabled || undefined} {...props}>
        {content}
      </a>
    )
  }

  return (
    <button type={type} disabled={disabled} className={classes} {...props}>
      {content}
    </button>
  )
}

export default Button
