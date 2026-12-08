/**
 * Accessible horizontal pill filter bar (role="tablist") with optional counts.
 */
export function FilterPills({
  options = [],
  value,
  onChange,
  ariaLabel = 'Filter options',
  className = '',
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={`flex flex-wrap items-center gap-2 ${className}`.trim()}
    >
      {options.map((option) => {
        const optionValue = typeof option === 'string' ? option : option.value
        const optionLabel = typeof option === 'string' ? option : option.label
        const count = typeof option === 'object' ? option.count : undefined
        const isSelected = value === optionValue

        const stateClass = isSelected
          ? 'bg-primary text-on-primary border border-transparent'
          : 'bg-surface-container-low border border-outline-variant text-on-surface-variant hover:bg-surface-container'

        return (
          <button
            key={optionValue}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onChange?.(optionValue)}
            className={`px-4 py-2 rounded-full font-label text-label-lg transition-colors duration-state-change cursor-pointer ${stateClass}`.trim()}
          >
            {count !== undefined ? `${optionLabel} (${count})` : optionLabel}
          </button>
        )
      })}
    </div>
  )
}

export default FilterPills
