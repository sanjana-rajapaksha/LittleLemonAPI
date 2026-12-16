import { formatLKR } from '../../utils/currency'

const formatCurrency = (amount) => {
  if (typeof amount === 'number') {
    return formatLKR(amount)
  }
  return amount
}

/**
 * Reusable order summary card used in Menu live sidebar, Shopping Cart, and Checkout.
 */
export function OrderSummaryPanel({
  title = 'Order Summary',
  items = [],
  breakdown = [],
  totalLabel = 'Total',
  totalAmount,
  action,
  footerNote,
  sticky = false,
  radius = 'md',
  className = '',
}) {
  const radiusClass = radius === 'DEFAULT' ? 'rounded' : 'rounded-md'
  const stickyClass = sticky ? 'lg:sticky lg:top-24' : ''

  return (
    <aside
      className={`${radiusClass} bg-surface-container-lowest border border-outline-variant p-6 flex flex-col gap-5 ${stickyClass} ${className}`.trim()}
    >
      <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>

      {items.length > 0 ? (
        <ul className="divide-y divide-outline-variant text-body-md border-t border-outline-variant">
          {items.map((item, idx) => (
            <li
              key={item.id ?? idx}
              className="py-3 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-title text-body-md font-semibold text-on-surface truncate">
                  {item.title}
                </p>
                {item.subtitle ? (
                  <p className="font-body text-body-sm text-on-surface-variant truncate">
                    {item.subtitle}
                  </p>
                ) : null}
              </div>
              <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                {formatCurrency(item.price)}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {breakdown.length > 0 ? (
        <div
          className={`flex flex-col gap-2.5 text-body-md border-b border-outline-variant pb-4 ${
            items.length > 0 ? 'border-t pt-4' : ''
          }`.trim()}
        >
          {breakdown.map((row) => (
            <div key={row.label} className="flex justify-between gap-3">
              <span className="text-on-surface-variant">{row.label}</span>
              <span className="font-mono tabular-nums text-on-surface">
                {formatCurrency(row.value)}
              </span>
            </div>
          ))}
        </div>
      ) : null}

      {totalAmount !== undefined ? (
        <div className="flex justify-between items-baseline">
          <span className="font-title text-title-lg text-on-surface">{totalLabel}</span>
          <span className="font-headline text-headline-md text-primary tabular-nums">
            {formatCurrency(totalAmount)}
          </span>
        </div>
      ) : null}

      {action || null}

      {footerNote ? (
        <p className="font-body text-body-sm text-on-surface-variant text-center">
          {footerNote}
        </p>
      ) : null}
    </aside>
  )
}

export default OrderSummaryPanel
