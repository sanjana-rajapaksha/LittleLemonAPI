import { Outlet, Route, Routes, useLocation } from 'react-router-dom'
import {
  AuthLayout,
  CheckoutLayout,
  CustomerLayout,
  SidebarLayout,
} from '../components/layout'
import { useCart } from '../context'
import { DEMO_PROFILES } from '../data'
import { AuthPage } from '../pages/auth'
import {
  ManagerAddMenuItemPage,
  ManagerAssignCrewPage,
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
  FoodItemDetailsPage,
  OrderConfirmationPage,
  OrderDetailsPage,
  OrderHistoryPage,
  ShoppingCartPage,
} from '../pages/customer'
import { PlaceholderPage } from '../pages/PlaceholderPage'

const MANAGER_NAV_ITEMS = [
  { key: 'overview', label: 'Overview', icon: 'dashboard', to: '/manager' },
  { key: 'menu', label: 'Menu Items', icon: 'restaurant_menu', to: '/manager/menu' },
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
  {
    key: 'status',
    label: 'Status Updates',
    icon: 'task_alt',
    to: '/delivery/status/LL-4821',
  },
]

function AuthRouteShell() {
  return (
    <AuthLayout>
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

  return (
    <CustomerLayout
      activeNav={activeNav}
      cartCount={itemCount}
      userLabel={DEMO_PROFILES.customer.shortName}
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

  let activeKey = 'overview'
  if (pathname.startsWith('/manager/menu')) activeKey = 'menu'
  else if (pathname.startsWith('/manager/orders')) activeKey = 'orders'
  else if (pathname.startsWith('/manager/assign-crew')) activeKey = 'assign-crew'
  else if (pathname.startsWith('/manager/users')) activeKey = 'users'

  const maxWidth =
    pathname === '/manager/menu/new' || pathname.endsWith('/edit') ? '4xl' : '6xl'

  return (
    <SidebarLayout
      portalLabel={DEMO_PROFILES.manager.portalLabel}
      brandTo="/manager"
      navLabel="Manager navigation"
      navItems={MANAGER_NAV_ITEMS}
      activeKey={activeKey}
      userName={DEMO_PROFILES.manager.name}
      userSubtitle={DEMO_PROFILES.manager.roleTitle}
      maxWidth={maxWidth}
    >
      <Outlet />
    </SidebarLayout>
  )
}

function DeliveryRouteShell() {
  const { pathname } = useLocation()

  let activeKey = 'dashboard'
  if (pathname.startsWith('/delivery/orders')) activeKey = 'orders'
  else if (pathname.startsWith('/delivery/status')) activeKey = 'status'

  let maxWidth = '6xl'
  if (pathname.startsWith('/delivery/orders/')) maxWidth = '5xl'
  else if (pathname.startsWith('/delivery/status')) maxWidth = '4xl'

  return (
    <SidebarLayout
      portalLabel={DEMO_PROFILES.delivery.portalLabel}
      brandTo="/delivery"
      navLabel="Delivery navigation"
      navItems={DELIVERY_NAV_ITEMS}
      activeKey={activeKey}
      userName={DEMO_PROFILES.delivery.name}
      userSubtitle={DEMO_PROFILES.delivery.statusText}
      userSubtitleTone="success"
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

      {/* Customer Routes */}
      <Route
        element={
          <CustomerRouteShell activeNav="home" footerVariant="full" fullBleedMain />
        }
      >
        <Route path="/" element={<CustomerHomePage />} />
      </Route>

      <Route element={<CustomerRouteShell activeNav="menu" footerVariant="full" />}>
        <Route path="/menu" element={<CustomerMenuPage />} />
      </Route>

      <Route element={<CustomerRouteShell activeNav="menu" footerVariant="compact" />}>
        <Route path="/menu/:id" element={<FoodItemDetailsPage />} />
      </Route>

      <Route element={<CustomerRouteShell activeNav="cart" footerVariant="compact" />}>
        <Route path="/cart" element={<ShoppingCartPage />} />
      </Route>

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

      {/* Manager Routes */}
      <Route element={<ManagerRouteShell />}>
        <Route path="/manager" element={<ManagerDashboardPage />} />
        <Route path="/manager/menu" element={<ManagerMenuPage />} />
        <Route path="/manager/menu/new" element={<ManagerAddMenuItemPage />} />
        <Route path="/manager/menu/:id/edit" element={<ManagerEditMenuItemPage />} />
        <Route path="/manager/orders" element={<ManagerOrdersPage />} />
        <Route path="/manager/assign-crew" element={<ManagerAssignCrewPage />} />
        <Route path="/manager/users" element={<ManagerUsersPage />} />
      </Route>

      {/* Delivery Crew Routes */}
      <Route element={<DeliveryRouteShell />}>
        <Route path="/delivery" element={<DeliveryDashboardPage />} />
        <Route path="/delivery/orders" element={<DeliveryAssignedOrdersPage />} />
        <Route path="/delivery/orders/:id" element={<DeliveryOrderDetailsPage />} />
        <Route path="/delivery/status/:id" element={<DeliveryStatusPage />} />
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
