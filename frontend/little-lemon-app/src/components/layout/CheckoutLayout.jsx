import { Link } from 'react-router-dom'
import { Icon } from '../ui'

/**
 * Focused task-flow layout for Checkout and Order Confirmation.
 */
export function CheckoutLayout({
  children,
  backTo = '/cart',
  backLabel = 'Back to Cart',
  statusLabel = 'Secure Checkout',
  mainClassName = '',
}) {
  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
      <header className="bg-surface border-b border-outline-variant">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link
            to={backTo}
            className="inline-flex items-center gap-2 font-label text-label-lg text-primary hover:underline"
          >
            <Icon name="arrow_back" className="text-title-md" />
            <span>{backLabel}</span>
          </Link>
          <Link to="/" className="font-headline text-headline-md text-primary">
            Little Lemon
          </Link>
          <span className="font-label text-label-md text-on-surface-variant">
            {statusLabel}
          </span>
        </div>
      </header>

      <main
        className={`flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-10 ${mainClassName}`.trim()}
      >
        {children}
      </main>
    </div>
  )
}

export default CheckoutLayout
