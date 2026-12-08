import { Link } from 'react-router-dom'
import { Icon } from '../ui'

/**
 * Centered single-column authentication layout with Little Lemon emblem and card container.
 */
export function AuthLayout({
  children,
  title = 'Little Lemon',
  subtitle = 'Sign in to order, track deliveries, or manage operations.',
  brandTo = '/',
}) {
  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            to={brandTo}
            aria-label="Little Lemon home"
            className="w-12 h-12 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center hover:opacity-90 transition-opacity duration-state-change"
          >
            <Icon name="eco" filled className="text-headline-md" />
          </Link>
          <h1 className="font-headline text-display-md-mobile text-primary">{title}</h1>
          {subtitle ? (
            <p className="font-body text-body-md text-on-surface-variant">{subtitle}</p>
          ) : null}
        </div>

        <main className="rounded-lg bg-surface-container-lowest border border-outline-variant p-6 sm:p-8 flex flex-col gap-6">
          {children}
        </main>
      </div>
    </div>
  )
}

export default AuthLayout
