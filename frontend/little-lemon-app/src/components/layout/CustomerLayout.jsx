import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon, NumericBadge } from '../ui'

const DEFAULT_NAV_ITEMS = [
  { key: 'home', label: 'Home', to: '/' },
  { key: 'menu', label: 'Menu', to: '/menu' },
  { key: 'orders', label: 'Orders', to: '/orders' },
]

/**
 * Shared Customer shell with sticky editorial header, cart count badge,
 * responsive mobile navigation drawer, and configurable footer.
 */
export function CustomerLayout({
  children,
  activeNav,
  cartCount = 0,
  userLabel = 'Sign In',
  userTo = '/login',
  onSignOut,
  cartTo = '/cart',
  navItems = DEFAULT_NAV_ITEMS,
  footerVariant = 'compact',
  fullBleedMain = false,
  maxWidth = '7xl',
  mainClassName = '',
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const maxWidthClass = maxWidth === '5xl' ? 'max-w-5xl' : 'max-w-7xl'
  const isCartActive = activeNav === 'cart'

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col">
      <header className="sticky top-0 z-30 bg-surface border-b border-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
              <Icon name="eco" filled className="text-title-lg" />
            </span>
            <span className="font-headline text-headline-md text-primary tracking-tight">
              Little Lemon
            </span>
          </Link>

          <nav aria-label="Customer navigation" className="hidden md:flex items-center gap-8">
            {navItems.map((item) => {
              const isActive = activeNav === item.key
              const linkClass = isActive
                ? 'font-label text-label-lg text-primary border-b-2 border-primary py-1'
                : 'font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors duration-state-change py-1'

              return (
                <Link key={item.key} to={item.to} className={linkClass}>
                  {item.label}
                </Link>
              )
            })}
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to={cartTo}
              aria-label={`Shopping cart with ${cartCount} items`}
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded border transition-colors duration-state-change ${
                isCartActive
                  ? 'border-primary bg-surface-container-low text-primary'
                  : 'border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low'
              }`}
            >
              <Icon
                name="shopping_bag"
                className={`text-title-md ${isCartActive ? 'text-primary' : 'text-primary'}`}
              />
              <span className="hidden sm:inline font-label text-label-lg">Cart</span>
              <NumericBadge count={cartCount} />
            </Link>

            <Link
              to={userTo}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container transition-colors duration-state-change"
            >
              <Icon name="person" className="text-title-md" />
              <span>{userLabel}</span>
            </Link>

            {onSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                aria-label="Sign out"
                title="Sign out"
                className="hidden sm:inline-flex items-center justify-center p-2 rounded border border-outline-variant bg-surface-container-lowest text-on-surface-variant hover:bg-surface-container-low hover:text-primary transition-colors duration-state-change cursor-pointer"
              >
                <Icon name="logout" className="text-title-md" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low cursor-pointer"
            >
              <Icon name={mobileMenuOpen ? 'close' : 'menu'} className="text-title-lg" />
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <div className="md:hidden border-t border-outline-variant bg-surface-container-low px-4 py-4 flex flex-col gap-2">
            <nav aria-label="Mobile customer navigation" className="flex flex-col gap-1">
              {navItems.map((item) => {
                const isActive = activeNav === item.key
                return (
                  <Link
                    key={item.key}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`px-3.5 py-2.5 rounded font-label text-label-lg ${
                      isActive
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>
            <div className="pt-2 border-t border-outline-variant flex flex-col gap-2">
              <Link
                to={userTo}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg hover:bg-primary-container"
              >
                <Icon name="person" className="text-title-md" />
                <span>{userLabel}</span>
              </Link>
              {onSignOut ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false)
                    onSignOut()
                  }}
                  className="inline-flex w-full items-center justify-center gap-2 px-4 py-2.5 rounded border border-outline-variant bg-surface-container-lowest text-on-surface font-label text-label-lg hover:bg-surface-container cursor-pointer"
                >
                  <Icon name="logout" className="text-title-md" />
                  <span>Sign Out</span>
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {fullBleedMain ? (
        <main className={`flex-1 ${mainClassName}`.trim()}>{children}</main>
      ) : (
        <main
          className={`flex-1 ${maxWidthClass} w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 flex flex-col gap-8 ${mainClassName}`.trim()}
        >
          {children}
        </main>
      )}

      {footerVariant === 'full' ? (
        <footer className="bg-primary text-on-primary border-t border-primary-container">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col gap-2">
              <span className="font-headline text-headline-md text-secondary-container">
                Little Lemon
              </span>
              <p className="font-body text-body-sm text-on-primary/80 max-w-xs">
                842 W Randolph St, Chicago, IL 60607 · Modern Mediterranean Dining &amp; Delivery.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-lg text-on-primary">Hours</span>
              <p className="font-body text-body-sm text-on-primary/80">
                Tue – Sun: 11:30 AM – 10:30 PM
              </p>
              <p className="font-body text-body-sm text-on-primary/80">
                Monday: Closed for prep
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-lg text-on-primary">Quick Links</span>
              <div className="flex flex-wrap gap-4 font-body text-body-sm text-on-primary/80">
                <Link to="/menu" className="hover:text-secondary-container">
                  Menu
                </Link>
                <Link to="/orders" className="hover:text-secondary-container">
                  Order History
                </Link>
                <Link to="/cart" className="hover:text-secondary-container">
                  Cart
                </Link>
              </div>
            </div>
          </div>
        </footer>
      ) : footerVariant === 'compact' ? (
        <footer className="bg-primary text-on-primary border-t border-primary-container">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
            <span className="font-headline text-headline-md text-secondary-container">
              Little Lemon
            </span>
            <p className="font-body text-body-sm text-on-primary/80">
              842 W Randolph St, Chicago · Tue–Sun 11:30 AM – 10:30 PM
            </p>
          </div>
        </footer>
      ) : null}
    </div>
  )
}

export default CustomerLayout
