/**
 * Selectable radio milestone card used in delivery status workflows.
 */
export function RadioStepCard({
  name,
  value,
  checked = false,
  completed = false,
  title,
  description,
  meta,
  metaTone = 'muted',
  onChange,
  id,
  className = '',
  ...props
}) {
  const containerStateClass = checked
    ? 'border-2 border-primary bg-surface-container-lowest'
    : completed
      ? 'border border-outline-variant bg-surface-container-low hover:border-primary'
      : 'border border-outline-variant bg-surface-container-lowest hover:border-primary'

  const titleColorClass = checked ? 'text-primary' : 'text-on-surface'
  const metaClass =
    metaTone === 'primary'
      ? 'font-label text-label-md text-primary'
      : 'font-mono text-mono-sm text-on-surface-variant'

  return (
    <label
      htmlFor={id}
      className={`flex items-center justify-between gap-4 p-4 rounded cursor-pointer transition-colors duration-state-change ${containerStateClass} ${className}`.trim()}
    >
      <span className="flex items-center gap-3">
        <input
          id={id}
          type="radio"
          name={name}
          value={value}
          checked={checked}
          onChange={onChange}
          className="w-4 h-4 text-primary focus:ring-1 focus:ring-primary"
          {...props}
        />
        <span>
          <span className={`font-title text-title-md block ${titleColorClass}`}>{title}</span>
          {description ? (
            <span className="font-body text-body-sm text-on-surface-variant block">
              {description}
            </span>
          ) : null}
        </span>
      </span>
      {meta ? <span className={`${metaClass} shrink-0`}>{meta}</span> : null}
    </label>
  )
}

export default RadioStepCard
