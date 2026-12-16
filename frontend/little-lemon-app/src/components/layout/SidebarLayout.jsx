import { Link } from 'react-router-dom'
import { Icon } from '../ui'

const MAX_WIDTH_CLASSES = {
  '4xl': 'max-w-4xl',
  '5xl': 'max-w-5xl',
  '6xl': 'max-w-6xl',
  '7xl': 'max-w-7xl',
  wide: 'max-w-[1600px]',
  full: 'max-w-none',
}

/**
 * Shared operational sidebar layout for Manager Portal and Delivery Dispatch interfaces.
 * Renders a persistent left sidebar on desktop and a horizontal scroll bar on mobile.
 */
export function SidebarLayout({
  children,
  portalLabel = 'Manager Portal',
  brandTo = '/',
  navLabel = 'Portal navigation',
  navItems = [],
  activeKey,
  userName,
  userSubtitle,
  userSubtitleTone = 'default',
  signOutTo = '/login',
  onSignOut,
  maxWidth = '6xl',
  mainClassName = '',
}) {
  const maxWidthClass = MAX_WIDTH_CLASSES[maxWidth] || MAX_WIDTH_CLASSES['6xl']
  const subtitleColorClass =
    userSubtitleTone === 'success' ? 'text-success' : 'text-on-surface-variant'

  const renderSignOut = (label = 'Sign out') => {
    const iconEl = <Icon name="logout" className="text-title-md" />
    const btnClass =
      'p-2 rounded hover:bg-surface-container text-on-surface-variant transition-colors duration-state-change'

    if (onSignOut) {
      return (
        <button
          type="button"
          onClick={onSignOut}
          aria-label={label}
          className={`${btnClass} cursor-pointer`}
        >
          {iconEl}
        </button>
      )
    }

    return (
      <Link to={signOutTo} aria-label={label} className={btnClass}>
        {iconEl}
      </Link>
    )
  }

  return (
    <div className="min-h-screen bg-surface text-on-surface font-body flex flex-col lg:flex-row">
      <aside className="w-full lg:w-64 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-surface-container-low border-b lg:border-b-0 lg:border-r border-outline-variant p-4 sm:p-5 lg:p-6 flex flex-col justify-between gap-5 lg:gap-6 shrink-0">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between gap-4">
            <Link to={brandTo} className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <Icon name="eco" filled className="text-title-lg" />
              </span>
              <div>
                <span className="font-headline text-title-lg text-primary block leading-tight">
                  Little Lemon
                </span>
                <span className="font-label text-label-sm text-on-surface-variant">
                  {portalLabel}
                </span>
              </div>
            </Link>
            <div className="lg:hidden">{renderSignOut('Sign out')}</div>
          </div>

          <nav aria-label={navLabel} className="flex lg:flex-col gap-1.5 overflow-x-auto">
            {navItems.map((item) => {
              const isActive = item.active ?? activeKey === item.key
              const linkClass = isActive
                ? 'inline-flex items-center gap-3 px-3.5 py-2.5 rounded bg-primary text-on-primary font-label text-label-lg shrink-0'
                : 'inline-flex items-center gap-3 px-3.5 py-2.5 rounded text-on-surface-variant hover:bg-surface-container font-label text-label-lg transition-colors duration-state-change shrink-0'

              return (
                <Link key={item.key} to={item.to} className={linkClass}>
                  {item.icon ? <Icon name={item.icon} className="text-title-md" /> : null}
                  <span>{item.label}</span>
                </Link>
              )
            })}
          </nav>
        </div>

        {userName ? (
          <div className="hidden lg:flex items-center justify-between pt-4 border-t border-outline-variant gap-3">
            <div className="min-w-0">
              <p className="font-title text-body-md font-semibold text-on-surface truncate">
                {userName}
              </p>
              {userSubtitle ? (
                <p className={`font-label text-label-md truncate ${subtitleColorClass}`}>
                  {userSubtitle}
                </p>
              ) : null}
            </div>
            {renderSignOut('Sign out')}
          </div>
        ) : null}
      </aside>

      <main
        className={`flex-1 min-w-0 w-full px-4 py-6 sm:px-6 lg:px-8 lg:py-8 xl:px-10 xl:py-10 ${mainClassName}`.trim()}
      >
        <div className={`${maxWidthClass} w-full mx-auto flex flex-col gap-8`}>
          {children}
        </div>
      </main>
    </div>
  )
}

export default SidebarLayout
