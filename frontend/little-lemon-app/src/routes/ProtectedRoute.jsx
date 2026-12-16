import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context'
import { getPortalLoginPath } from '../pages/auth'
import { getDefaultRouteForUser } from '../services'

/**
 * Guards routes requiring authentication and optional role membership.
 * Preserves the requested URL in router state when redirecting to the matching login portal.
 */
export function ProtectedRoute({ allowedRoles, children }) {
  const { user, isAuthenticated, isInitializing, hasRole } = useAuth()
  const location = useLocation()

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-surface text-on-surface-variant flex items-center justify-center p-6">
        <p className="font-label text-label-lg">Verifying your session…</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    const requestedPath = `${location.pathname}${location.search}${location.hash}`
    const loginPath = getPortalLoginPath({
      allowedRoles,
      pathname: location.pathname,
    })

    return (
      <Navigate
        to={loginPath}
        replace
        state={{ from: requestedPath }}
      />
    )
  }

  if (allowedRoles && allowedRoles.length > 0 && !hasRole(allowedRoles)) {
    return (
      <Navigate
        to={getDefaultRouteForUser(user)}
        replace
        state={{ unauthorizedFrom: location.pathname }}
      />
    )
  }

  return children ?? <Outlet />
}

export default ProtectedRoute
