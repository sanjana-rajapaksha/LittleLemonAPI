/**
 * Standardized select dropdown matching the Little Lemon hairline border and focus ring.
 */
export function SelectField({
  label,
  srOnlyLabel = false,
  options = [],
  error,
  id,
  className = '',
  selectClassName = '',
  children,
  ...props
}) {
  const borderClass = error
    ? 'border-error focus:border-error focus:ring-error'
    : 'border-outline-variant focus:border-primary focus:ring-primary'

  return (
    <label htmlFor={id} className={`flex flex-col gap-1.5 ${className}`.trim()}>
      {label ? (
        <span
          className={
            srOnlyLabel ? 'sr-only' : 'font-label text-label-md text-on-surface'
          }
        >
          {label}
        </span>
      ) : null}

      <select
        id={id}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full rounded border bg-surface-container-lowest px-3.5 py-2 font-body text-body-md text-on-surface focus:ring-1 focus:outline-none transition-colors duration-state-change ${borderClass} ${selectClassName}`.trim()}
        {...props}
      >
        {children ||
          options.map((option) => {
            const value = typeof option === 'string' ? option : option.value
            const text = typeof option === 'string' ? option : option.label
            return (
              <option key={value} value={value}>
                {text}
              </option>
            )
          })}
      </select>

      {error ? <span className="font-body text-body-sm text-error">{error}</span> : null}
    </label>
  )
}

export default SelectField
