/**
 * Standardized multiline textarea field with optional helper text and error state.
 */
export function TextareaField({
  label,
  rows = 3,
  error,
  helperText,
  id,
  className = '',
  textareaClassName = '',
  ...props
}) {
  const borderClass = error
    ? 'border-error focus:border-error focus:ring-error'
    : 'border-outline-variant focus:border-primary focus:ring-primary'

  return (
    <label htmlFor={id} className={`flex flex-col gap-1.5 ${className}`.trim()}>
      {label ? (
        <span className="font-label text-label-md text-on-surface">{label}</span>
      ) : null}

      <textarea
        id={id}
        rows={rows}
        aria-invalid={error ? 'true' : undefined}
        className={`w-full rounded border bg-surface-container-lowest px-3.5 py-2.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:ring-1 focus:outline-none transition-colors duration-state-change ${borderClass} ${textareaClassName}`.trim()}
        {...props}
      />

      {error ? (
        <span className="font-body text-body-sm text-error">{error}</span>
      ) : helperText ? (
        <span className="font-body text-body-sm text-on-surface-variant">{helperText}</span>
      ) : null}
    </label>
  )
}

export default TextareaField
