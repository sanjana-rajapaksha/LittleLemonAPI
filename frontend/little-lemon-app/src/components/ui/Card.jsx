const RADIUS_CLASSES = {
  sm: 'rounded-sm',
  DEFAULT: 'rounded',
  md: 'rounded-md',
  lg: 'rounded-lg',
}

const PADDING_CLASSES = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
}

/**
 * Flat architectural surface container with 1px hairline border.
 */
export function Card({
  children,
  as: Component = 'div',
  radius = 'md',
  padding = 'md',
  highlighted = false,
  className = '',
  ...props
}) {
  const radiusClass = RADIUS_CLASSES[radius] || RADIUS_CLASSES.md
  const paddingClass = PADDING_CLASSES[padding] ?? PADDING_CLASSES.md
  const borderClass = highlighted ? 'border-primary' : 'border-outline-variant'

  return (
    <Component
      className={`bg-surface-container-lowest border ${borderClass} ${radiusClass} ${paddingClass} ${className}`.trim()}
      {...props}
    >
      {children}
    </Component>
  )
}

export default Card
