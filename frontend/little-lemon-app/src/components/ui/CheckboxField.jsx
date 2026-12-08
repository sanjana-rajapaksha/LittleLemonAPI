/**
 * Checkbox control supporting both compact inline toggles and card-style add-on rows.
 */
export function CheckboxField({
  label,
  description,
  trailing,
  variant = 'inline',
  id,
  className = '',
  ...props
}) {
  if (variant === 'card') {
    return (
      <label
        htmlFor={id}
        className={`flex items-center justify-between gap-3 p-3.5 rounded border border-outline-variant bg-surface-container-lowest cursor-pointer hover:border-primary transition-colors duration-state-change ${className}`.trim()}
      >
        <span className="flex items-center gap-3">
          <input
            id={id}
            type="checkbox"
            className="w-4 h-4 rounded border-outline text-primary focus:ring-1 focus:ring-primary"
            {...props}
          />
          <span className="flex flex-col">
            <span className="font-body text-body-md text-on-surface">{label}</span>
            {description ? (
              <span className="font-body text-body-sm text-on-surface-variant">
                {description}
              </span>
            ) : null}
          </span>
        </span>
        {trailing ? (
          <span className="font-mono text-mono-md text-on-surface-variant tabular-nums shrink-0">
            {trailing}
          </span>
        ) : null}
      </label>
    )
  }

  return (
    <label
      htmlFor={id}
      className={`inline-flex items-center gap-2.5 cursor-pointer ${className}`.trim()}
    >
      <input
        id={id}
        type="checkbox"
        className="w-4 h-4 rounded border-outline text-primary focus:ring-1 focus:ring-primary"
        {...props}
      />
      <span className="font-body text-body-md text-on-surface">{label}</span>
    </label>
  )
}

export default CheckboxField
