import { Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  AuthLayout,
  CheckoutLayout,
  CustomerLayout,
  SidebarLayout,
} from '../components/layout'
import { useAuth, useCart } from '../context'
import { AUTH_PORTALS, AuthPage, getAuthPortalConfig } from '../pages/auth'
import {
  ManagerAddMenuItemPage,
  ManagerAssignCrewPage,
  ManagerCategoriesPage,
  ManagerDashboardPage,
  ManagerEditMenuItemPage,
  ManagerMenuPage,
  ManagerOrdersPage,
  ManagerUsersPage,
} from '../pages/manager'
import {
  DeliveryAssignedOrdersPage,
  DeliveryDashboardPage,
  DeliveryOrderDetailsPage,
  DeliveryStatusPage,
} from '../pages/delivery'
import {
  CheckoutPage,
  CustomerHomePage,
  CustomerMenuPage,
  CustomerProfilePage,
  FoodItemDetailsPage,
  OrderConfirmationPage,
  OrderDetailsPage,
  OrderHistoryPage,
  ShoppingCartPage,
} from '../pages/customer'
import { PlaceholderPage } from '../pages/PlaceholderPage'
import { ProtectedRoute } from './ProtectedRoute'

const MANAGER_NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: 'dashboard', to: '/manager' },
  { key: 'menu', label: 'Menu Items', icon: 'restaurant_menu', to: '/manager/menu' },
  { key: 'categories', label: 'Categories', icon: 'category', to: '/manager/categories' },
  { key: 'orders', label: 'All Orders', icon: 'receipt_long', to: '/manager/orders' },
  {
    key: 'assign-crew',
    label: 'Assign Crew',
    icon: 'delivery_dining',
    to: '/manager/assign-crew',
  },
  { key: 'users', label: 'User Groups', icon: 'group', to: '/manager/users' },
]

const DELIVERY_NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', icon: 'dashboard', to: '/delivery' },
  {
    key: 'orders',
    label: 'Assigned Orders',
    icon: 'local_shipping',
    to: '/delivery/orders',
  },
]

function AuthRouteShell() {
  const { search } = useLocation()
  const portal = getAuthPortalConfig(search)

  return (
    <AuthLayout
      title={portal.title}
      subtitle={portal.subtitle}
      brandIcon={portal.brandIcon}
      badgeLabel={portal.badgeLabel}
      badgeIcon={portal.badgeIcon}
      tone={portal.tone}
    >
      <Outlet />
    </AuthLayout>
  )
}

function CustomerRouteShell({
  activeNav,
  footerVariant = 'compact',
  fullBleedMain = false,
  maxWidth = '7xl',
}) {
  const { itemCount } = useCart()
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const userTo = isAuthenticated
    ? user?.isManager
      ? '/manager'
      : user?.isDeliveryCrew
        ? '/delivery'
        : '/profile'
    : '/login'

  const navItems = isAuthenticated
    ? [
        { key: 'home', label: 'Home', to: '/' },
        { key: 'menu', label: 'Menu', to: '/menu' },
        { key: 'orders', label: 'Orders', to: '/orders' },
        { key: 'profile', label: 'My Profile', to: '/profile' },
      ]
    : [
        { key: 'home', label: 'Home', to: '/' },
        { key: 'menu', label: 'Menu', to: '/menu' },
        { key: 'orders', label: 'Orders', to: '/orders' },
      ]

  return (
    <CustomerLayout
      activeNav={activeNav}
      navItems={navItems}
      cartCount={itemCount}
      userLabel={isAuthenticated ? user?.displayName || user?.username : 'Sign In'}
      userTo={userTo}
      onSignOut={isAuthenticated ? handleSignOut : undefined}
      footerVariant={footerVariant}
      fullBleedMain={fullBleedMain}
      maxWidth={maxWidth}
    >
      <Outlet />
    </CustomerLayout>
  )
}

function CheckoutRouteShell({
  backTo = '/cart',
  backLabel = 'Back to Cart',
  statusLabel = 'Secure Checkout',
}) {
  return (
    <CheckoutLayout
      backTo={backTo}
      backLabel={backLabel}
      statusLabel={statusLabel}
    >
      <Outlet />
    </CheckoutLayout>
  )
}

function ManagerRouteShell() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logout()
    navigate(AUTH_PORTALS.manager.loginPath, { replace: true })
  }

  let activeKey = 'overview'
  if (pathname.startsWith('/manager/menu')) activeKey = 'menu'
  else if (pathname.startsWith('/manager/categories')) activeKey = 'categories'
  else if (pathname.startsWith('/manager/orders')) activeKey = 'orders'
  else if (pathname.startsWith('/manager/assign-crew')) activeKey = 'assign-crew'
  else if (pathname.startsWith('/manager/users')) activeKey = 'users'

  const maxWidth =
    pathname === '/manager/menu/new' || pathname.endsWith('/edit') ? '5xl' : 'wide'

  return (
    <SidebarLayout
      portalLabel="Manager Portal"
      brandTo="/manager"
      navLabel="Manager navigation"
      navItems={MANAGER_NAV_ITEMS}
      activeKey={activeKey}
      userName={user?.displayName || user?.username || 'Manager'}
      userSubtitle={user?.roleLabel || 'Restaurant Manager'}
      onSignOut={handleSignOut}
      maxWidth={maxWidth}
    >
      <Outlet />
    </SidebarLayout>
  )
}

function DeliveryRouteShell() {
  const { pathname } = useLocation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await logout()
    navigate(AUTH_PORTALS.delivery.loginPath, { replace: true })
  }

  let activeKey = 'dashboard'
  if (pathname.startsWith('/delivery/orders') || pathname.startsWith('/delivery/status')) {
    activeKey = 'orders'
  }

  let maxWidth = 'wide'
  if (pathname.startsWith('/delivery/orders/') || pathname.startsWith('/delivery/status')) {
    maxWidth = '5xl'
  }

  return (
    <SidebarLayout
      portalLabel="Delivery Dispatch"
      brandTo="/delivery"
      navLabel="Delivery navigation"
      navItems={DELIVERY_NAV_ITEMS}
      activeKey={activeKey}
      userName={user?.displayName || user?.username || 'Delivery Crew'}
      userSubtitle={user?.roleLabel || 'Delivery Crew'}
      userSubtitleTone="success"
      onSignOut={handleSignOut}
      maxWidth={maxWidth}
    >
      <Outlet />
    </SidebarLayout>
  )
}

/**
 * Central application router mapping all 18 screens across
 * Authentication, Customer, Manager, and Delivery Crew sections.
 */
export function AppRouter() {
  return (
    <Routes>
      {/* Authentication */}
      <Route element={<AuthRouteShell />}>
        <Route path="/login" element={<AuthPage />} />
      </Route>

      {/* Public Customer Routes */}
      <Route
        element={
          <CustomerRouteShell activeNav="home" footerVariant="full" fullBleedMain />
        }
      >
        <Route path="/" element={<CustomerHomePage />} />
      </Route>

      <Route
        element={
          <CustomerRouteShell activeNav="menu" footerVariant="full" maxWidth="wide" />
        }
      >
        <Route path="/menu" element={<CustomerMenuPage />} />
      </Route>

      <Route element={<CustomerRouteShell activeNav="menu" footerVariant="compact" />}>
        <Route path="/menu/:id" element={<FoodItemDetailsPage />} />
      </Route>

      <Route element={<CustomerRouteShell activeNav="cart" footerVariant="compact" />}>
        <Route path="/cart" element={<ShoppingCartPage />} />
      </Route>

      {/* Protected Customer Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<CheckoutRouteShell />}>
          <Route path="/checkout" element={<CheckoutPage />} />
        </Route>

        <Route
          element={
            <CheckoutRouteShell
              backTo="/menu"
              backLabel="Back to Menu"
              statusLabel="Order Confirmed"
            />
          }
        >
          <Route
            path="/orders/confirmation/:id"
            element={<OrderConfirmationPage />}
          />
        </Route>

        <Route element={<CustomerRouteShell activeNav="profile" footerVariant="compact" />}>
          <Route path="/profile" element={<CustomerProfilePage />} />
        </Route>

        <Route element={<CustomerRouteShell activeNav="orders" footerVariant="compact" />}>
          <Route path="/orders" element={<OrderHistoryPage />} />
        </Route>

        <Route
          element={
            <CustomerRouteShell
              activeNav="orders"
              footerVariant="none"
              maxWidth="5xl"
            />
          }
        >
          <Route path="/orders/:id" element={<OrderDetailsPage />} />
        </Route>
      </Route>

      {/* Protected Manager Routes */}
      <Route element={<ProtectedRoute allowedRoles={['manager']} />}>
        <Route element={<ManagerRouteShell />}>
          <Route path="/manager" element={<ManagerDashboardPage />} />
          <Route path="/manager/menu" element={<ManagerMenuPage />} />
          <Route path="/manager/categories" element={<ManagerCategoriesPage />} />
          <Route path="/manager/menu/new" element={<ManagerAddMenuItemPage />} />
          <Route path="/manager/menu/:id/edit" element={<ManagerEditMenuItemPage />} />
          <Route path="/manager/orders" element={<ManagerOrdersPage />} />
          <Route path="/manager/assign-crew" element={<ManagerAssignCrewPage />} />
          <Route path="/manager/users" element={<ManagerUsersPage />} />
        </Route>
      </Route>

      {/* Protected Delivery Crew Routes */}
      <Route element={<ProtectedRoute allowedRoles={['delivery_crew']} />}>
        <Route element={<DeliveryRouteShell />}>
          <Route path="/delivery" element={<DeliveryDashboardPage />} />
          <Route path="/delivery/orders" element={<DeliveryAssignedOrdersPage />} />
          <Route path="/delivery/orders/:id" element={<DeliveryOrderDetailsPage />} />
          <Route path="/delivery/status/:id" element={<DeliveryStatusPage />} />
        </Route>
      </Route>

      {/* Fallback */}
      <Route element={<CustomerRouteShell footerVariant="compact" />}>
        <Route
          path="*"
          element={
            <PlaceholderPage
              title="Page Not Found"
              section="Navigation"
              routePattern="*"
              description="The requested route does not match a Little Lemon screen."
              quickLinks={[
                { label: 'Customer Home', to: '/' },
                { label: 'Menu', to: '/menu' },
                { label: 'Sign In', to: '/login' },
              ]}
            />
          }
        />
      </Route>
    </Routes>
  )
}

export default AppRouter
