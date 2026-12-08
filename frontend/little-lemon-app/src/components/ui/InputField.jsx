import { Icon } from './Icon'

/**
 * Standardized text/search/password input field with optional leading icon,
 * label action slot, and validation error state.
 */
export function InputField({
  label,
  srOnlyLabel = false,
  labelAction,
  icon,
  mono = false,
  error,
  helperText,
  id,
  className = '',
  inputClassName = '',
  ...props
}) {
  const paddingClass = icon ? 'pl-10 pr-3.5' : 'px-3.5'
  const textStyleClass = mono ? 'font-mono text-mono-md' : 'font-body text-body-md'
  const borderClass = error
    ? 'border-error focus:border-error focus:ring-error'
    : 'border-outline-variant focus:border-primary focus:ring-primary'

  return (
    <label htmlFor={id} className={`flex flex-col gap-1.5 ${className}`.trim()}>
      {label ? (
        srOnlyLabel ? (
          <span className="sr-only">{label}</span>
        ) : (
          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface">{label}</span>
            {labelAction || null}
          </div>
        )
      ) : null}

      <div className="relative flex items-center">
        {icon ? (
          <Icon
            name={icon}
            className="absolute left-3 text-on-surface-variant text-title-md pointer-events-none"
          />
        ) : null}
        <input
          id={id}
          aria-invalid={error ? 'true' : undefined}
          className={`w-full rounded border bg-surface-container-lowest ${paddingClass} py-2.5 ${textStyleClass} text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:outline-none transition-colors duration-state-change ${borderClass} ${inputClassName}`.trim()}
          {...props}
        />
      </div>

      {error ? (
        <span className="font-body text-body-sm text-error">{error}</span>
      ) : helperText ? (
        <span className="font-body text-body-sm text-on-surface-variant">{helperText}</span>
      ) : null}
    </label>
  )
}

export default InputField
