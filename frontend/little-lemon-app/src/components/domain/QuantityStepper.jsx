import { Icon } from '../ui'

/**
 * Accessible quantity stepper shared between Food Item Details and Shopping Cart.
 */
export function QuantityStepper({
  value = 1,
  onIncrement,
  onDecrement,
  min = 1,
  max,
  disabled = false,
  size = 'sm',
  itemName = 'item',
  className = '',
}) {
  const isAtMin = value <= min
  const isAtMax = max !== undefined && value >= max

  const containerClass =
    size === 'md'
      ? 'justify-between px-3 py-2 sm:w-36'
      : 'px-2 py-1 gap-3'

  const buttonSizeClass = size === 'md' ? 'w-8 h-8' : 'w-7 h-7'
  const countClass =
    size === 'md' ? 'font-mono text-title-md text-on-surface' : 'font-mono text-mono-md text-on-surface'

  return (
    <div
      className={`inline-flex items-center border border-outline-variant bg-surface-container-lowest rounded ${containerClass} ${className}`.trim()}
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={disabled || isAtMin}
        aria-label={`Decrease quantity of ${itemName}`}
        className={`${buttonSizeClass} flex items-center justify-center rounded hover:bg-surface-container-low text-on-surface disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors duration-state-change`}
      >
        <Icon name="remove" className="text-title-md" />
      </button>
      <span className={`${countClass} tabular-nums`} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        onClick={onIncrement}
        disabled={disabled || isAtMax}
        aria-label={`Increase quantity of ${itemName}`}
        className={`${buttonSizeClass} flex items-center justify-center rounded hover:bg-surface-container-low text-on-surface disabled:opacity-40 disabled:pointer-events-none cursor-pointer transition-colors duration-state-change`}
      >
        <Icon name="add" className="text-title-md" />
      </button>
    </div>
  )
}

export default QuantityStepper
