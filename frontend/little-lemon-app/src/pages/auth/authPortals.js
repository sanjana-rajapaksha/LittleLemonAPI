/**
 * Portal-specific presentation and navigation metadata for `/login`.
 * The URL `?portal=` parameter is strictly a UI/navigation preference;
 * actual access is always verified against Django user groups and superuser status.
 */

export const AUTH_PORTALS = {
  customer: {
    key: 'customer',
    loginPath: '/login',
    title: 'Welcome to Little Lemon',
    subtitle: 'Sign in to order food, manage your profile and track your orders.',
    badgeLabel: '',
    badgeIcon: '',
    brandIcon: 'eco',
    tone: 'customer',
    isStaff: false,
    allowRegistration: true,
    formHeading: '',
    formDescription: '',
    submitLabel: 'Sign In to Little Lemon',
    targetRoute: '/',
    accessDeniedMessage: '',
  },
  manager: {
    key: 'manager',
    loginPath: '/login?portal=manager',
    title: 'Manager Portal',
    subtitle: 'Sign in to manage restaurant operations, menu items, orders and staff.',
    badgeLabel: 'Staff Access',
    badgeIcon: 'admin_panel_settings',
    brandIcon: 'eco',
    tone: 'manager',
    isStaff: true,
    allowRegistration: false,
    formHeading: 'Manager Sign In',
    formDescription: 'Authorized restaurant managers and administrators only.',
    submitLabel: 'Sign In to Manager Portal',
    targetRoute: '/manager',
    accessDeniedMessage:
      'Access denied. This account does not have Manager Portal permissions. Please sign in with an authorized manager account or return to Customer Login.',
  },
  delivery: {
    key: 'delivery',
    loginPath: '/login?portal=delivery',
    title: 'Delivery Crew Portal',
    subtitle: 'Sign in to access your assigned deliveries and manage delivery status.',
    badgeLabel: 'Staff Access',
    badgeIcon: 'local_shipping',
    brandIcon: 'local_shipping',
    tone: 'delivery',
    isStaff: true,
    allowRegistration: false,
    formHeading: 'Delivery Crew Sign In',
    formDescription: 'Authorized delivery crew members only.',
    submitLabel: 'Sign In to Delivery Portal',
    targetRoute: '/delivery',
    accessDeniedMessage:
      'Access denied. This account does not belong to the Delivery Crew group. Please sign in with an authorized delivery account or return to Customer Login.',
  },
}

/**
 * Resolves the active login portal key from a URL search string (e.g. `?portal=manager`).
 */
export function resolveAuthPortal(search = '') {
  const params = new URLSearchParams(search)
  const raw = String(params.get('portal') || '').trim().toLowerCase()

  if (raw === 'manager') return 'manager'
  if (raw === 'delivery') return 'delivery'
  return 'customer'
}

/**
 * Returns the configuration object for the given portal key or URL search string.
 */
export function getAuthPortalConfig(searchOrKey = '') {
  const key =
    searchOrKey in AUTH_PORTALS ? searchOrKey : resolveAuthPortal(searchOrKey)
  return AUTH_PORTALS[key] || AUTH_PORTALS.customer
}

/**
 * Verifies whether an authenticated user satisfies the backend role required
 * for the selected login portal.
 */
export function hasPortalAccess(user, portalKey) {
  if (!user) return false
  if (portalKey === 'manager') return Boolean(user.isManager)
  if (portalKey === 'delivery') return Boolean(user.isDeliveryCrew)
  return true
}

/**
 * Maps protected route metadata to the matching portal-specific login URL.
 */
export function getPortalLoginPath({ allowedRoles = [], pathname = '' } = {}) {
  if (allowedRoles.includes('manager') || pathname.startsWith('/manager')) {
    return AUTH_PORTALS.manager.loginPath
  }
  if (allowedRoles.includes('delivery_crew') || pathname.startsWith('/delivery')) {
    return AUTH_PORTALS.delivery.loginPath
  }
  return AUTH_PORTALS.customer.loginPath
}
