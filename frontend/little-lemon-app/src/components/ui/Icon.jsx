/**
 * Wrapper for Google Material Symbols Outlined icons.
 */
export function Icon({
  name,
  filled = false,
  className = '',
  ariaHidden = true,
  style,
  ...props
}) {
  const mergedStyle = filled
    ? { fontVariationSettings: "'FILL' 1", ...style }
    : style

  return (
    <span
      className={`material-symbols-outlined ${className}`.trim()}
      style={mergedStyle}
      aria-hidden={ariaHidden}
      {...props}
    >
      {name}
    </span>
  )
}

export default Icon
