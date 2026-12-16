import { Link } from 'react-router-dom'
import { Icon } from '../ui'

const TONE_STYLES = {
  customer: {
    emblem: 'bg-secondary-container text-on-secondary-container',
    badge: '',
    cardAccent: '',
  },
  manager: {
    emblem: 'bg-primary text-on-primary',
    badge: 'bg-primary text-on-primary border border-primary',
    cardAccent: 'border-t-4 border-t-primary',
  },
  delivery: {
    emblem: 'bg-success text-on-success',
    badge: 'bg-success-container text-on-success-container border border-success/25',
    cardAccent: 'border-t-4 border-t-success',
  },
}

/**
 * Centered single-column authentication layout with Little Lemon emblem,
 * optional staff portal indicator, and card container.
 */
export function AuthLayout({
  children,
  title = 'Welcome to Little Lemon',
  subtitle = 'Sign in to order food, manage your profile and track your orders.',
  brandTo = '/',
  brandIcon = 'eco',
  badgeLabel = '',
  badgeIcon = '',
  tone = 'customer',
}) {
  const styles = TONE_STYLES[tone] || TONE_STYLES.customer

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col justify-center items-center p-4 sm:p-8">
      <div className="w-full max-w-md flex flex-col gap-6">
        <div className="flex flex-col items-center gap-2.5 text-center">
          <Link
            to={brandTo}
            aria-label="Little Lemon home"
            className={`w-12 h-12 rounded-full flex items-center justify-center hover:opacity-90 transition-opacity duration-state-change ${styles.emblem}`}
          >
            <Icon name={brandIcon} filled className="text-headline-md" />
          </Link>

          {badgeLabel ? (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-label text-label-sm uppercase tracking-wider ${styles.badge}`}
            >
              {badgeIcon ? <Icon name={badgeIcon} className="text-body-md" /> : null}
              <span>{badgeLabel}</span>
            </span>
          ) : null}

          <div className="space-y-1">
            {badgeLabel ? (
              <p className="font-label text-label-md text-on-surface-variant">
                Little Lemon
              </p>
            ) : null}
            <h1 className="font-headline text-display-md-mobile text-primary">{title}</h1>
          </div>

          {subtitle ? (
            <p className="font-body text-body-md text-on-surface-variant max-w-sm">
              {subtitle}
            </p>
          ) : null}
        </div>

        <main
          className={`rounded-lg bg-surface-container-lowest border border-outline-variant p-6 sm:p-8 flex flex-col gap-6 ${styles.cardAccent}`}
        >
          {children}
        </main>
      </div>
    </div>
  )
}

export default AuthLayout
