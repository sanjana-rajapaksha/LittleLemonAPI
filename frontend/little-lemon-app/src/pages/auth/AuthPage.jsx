import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, Icon, InputField } from '../../components/ui'
import { useAuth } from '../../context'
import { getDefaultRouteForUser } from '../../services'
import {
  AUTH_PORTALS,
  getAuthPortalConfig,
  hasPortalAccess,
} from './authPortals'

const INITIAL_FORM = {
  fullName: '',
  username: '',
  email: '',
  password: '',
  confirmPassword: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const USERNAME_PATTERN = /^[\w.@+-]+$/

function canAccessPath(user, path) {
  if (!path || path.startsWith('/login')) return false
  if (path.startsWith('/manager')) return Boolean(user?.isManager)
  if (path.startsWith('/delivery')) return Boolean(user?.isDeliveryCrew)
  return true
}

function splitFullName(fullName) {
  const parts = String(fullName || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return { firstName: '', lastName: '' }
  if (parts.length === 1) return { firstName: parts[0], lastName: '' }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  }
}

function resolvePostLoginTarget(authenticatedUser, portalConfig, requestedFrom) {
  if (portalConfig.isStaff) {
    if (
      requestedFrom &&
      requestedFrom.startsWith(portalConfig.targetRoute) &&
      canAccessPath(authenticatedUser, requestedFrom)
    ) {
      return requestedFrom
    }
    return portalConfig.targetRoute
  }

  return canAccessPath(authenticatedUser, requestedFrom)
    ? requestedFrom
    : getDefaultRouteForUser(authenticatedUser)
}

function PortalSwitchFooter({ portalKey }) {
  if (portalKey === 'customer') {
    return (
      <div className="pt-4 border-t border-outline-variant flex flex-col gap-2 text-center">
        <p className="font-label text-label-md text-on-surface-variant">
          Staff Access
        </p>

        <div className="flex items-center justify-center gap-4 font-label text-label-md text-primary">
          <Link to={AUTH_PORTALS.manager.loginPath} className="hover:underline">
            Manager Portal
          </Link>

          <span className="text-outline-variant" aria-hidden="true">
            ·
          </span>

          <Link to={AUTH_PORTALS.delivery.loginPath} className="hover:underline">
            Delivery Dispatch
          </Link>
        </div>
      </div>
    )
  }

  const alternateStaffPortal =
    portalKey === 'manager' ? AUTH_PORTALS.delivery : AUTH_PORTALS.manager
  const alternateStaffLabel =
    portalKey === 'manager' ? 'Delivery Dispatch' : 'Manager Portal'

  return (
    <div className="pt-4 border-t border-outline-variant flex flex-col gap-2 text-center">
      <p className="font-label text-label-md text-on-surface-variant">
        Looking for another portal?
      </p>

      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-label text-label-md text-primary">
        <Link to={AUTH_PORTALS.customer.loginPath} className="hover:underline">
          Back to Customer Login
        </Link>

        <span className="text-outline-variant" aria-hidden="true">
          ·
        </span>

        <Link to={alternateStaffPortal.loginPath} className="hover:underline">
          {alternateStaffLabel}
        </Link>
      </div>
    </div>
  )
}

function AuthPortalForm({ portalConfig, requestedFrom }) {
  const { login, logout, register, isAuthenticated, user, isInitializing } = useAuth()
  const navigate = useNavigate()

  const [activeTab, setActiveTab] = useState('signin')
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false)

  const isSignIn = !portalConfig.allowRegistration || activeTab === 'signin'
  const isSignedInWithoutPortalRole =
    !isInitializing &&
    isAuthenticated &&
    user &&
    !isSubmitting &&
    portalConfig.isStaff &&
    !hasPortalAccess(user, portalConfig.key)

  useEffect(() => {
    if (isInitializing || !isAuthenticated || !user || isSubmitting) {
      return
    }

    if (portalConfig.isStaff && !hasPortalAccess(user, portalConfig.key)) {
      return
    }

    const target = resolvePostLoginTarget(user, portalConfig, requestedFrom)
    navigate(target, { replace: true })
  }, [
    isInitializing,
    isAuthenticated,
    user,
    isSubmitting,
    portalConfig,
    requestedFrom,
    navigate,
  ])

  const handleTabChange = (tab) => {
    if (!portalConfig.allowRegistration && tab === 'register') {
      return
    }
    setActiveTab(tab)
    setErrors({})
    setFeedback(null)
  }

  const handleChange = (field) => (event) => {
    const value = event.target.value

    setFormValues((prev) => ({ ...prev, [field]: value }))

    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }

    if (feedback) {
      setFeedback(null)
    }
  }

  const validate = () => {
    const nextErrors = {}
    const username = formValues.username.trim()
    const email = formValues.email.trim()

    if (isSignIn) {
      if (!username) {
        nextErrors.username = 'Please enter your username.'
      }
    } else {
      if (!formValues.fullName.trim()) {
        nextErrors.fullName = 'Please enter your full name.'
      }

      if (!username) {
        nextErrors.username = 'Please choose a username.'
      } else if (!USERNAME_PATTERN.test(username)) {
        nextErrors.username =
          'Username may contain only letters, digits, and @/./+/-/_ characters.'
      }

      if (!email) {
        nextErrors.email = 'Please enter your email address.'
      } else if (!EMAIL_PATTERN.test(email)) {
        nextErrors.email = 'Please enter a valid email address.'
      }
    }

    if (!formValues.password) {
      nextErrors.password = 'Please enter your password.'
    } else if (!isSignIn && formValues.password.length < 8) {
      nextErrors.password = 'Password must be at least 8 characters.'
    }

    if (!isSignIn) {
      if (!formValues.confirmPassword) {
        nextErrors.confirmPassword = 'Please confirm your password.'
      } else if (formValues.confirmPassword !== formValues.password) {
        nextErrors.confirmPassword = 'Passwords do not match.'
      }
    }

    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    const validationErrors = validate()

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setFeedback(null)
      return
    }

    setErrors({})
    setFeedback(null)
    setIsSubmitting(true)

    try {
      let authenticatedUser = null

      if (isSignIn) {
        authenticatedUser = await login(
          formValues.username.trim(),
          formValues.password
        )
      } else {
        const { firstName, lastName } = splitFullName(formValues.fullName)
        authenticatedUser = await register({
          username: formValues.username.trim(),
          email: formValues.email.trim(),
          password: formValues.password,
          firstName,
          lastName,
        })
      }

      // Enforce backend-verified role membership for staff login portals
      if (portalConfig.isStaff && !hasPortalAccess(authenticatedUser, portalConfig.key)) {
        await logout()
        setFeedback({
          tone: 'error',
          message: portalConfig.accessDeniedMessage,
        })
        return
      }

      const target = resolvePostLoginTarget(
        authenticatedUser,
        portalConfig,
        requestedFrom
      )

      navigate(target, { replace: true })
    } catch (error) {
      const responseData = error?.response?.data

      if (responseData && typeof responseData === 'object') {
        const fieldErrors = {}
        if (responseData.username?.[0]) {
          fieldErrors.username = responseData.username[0]
        }
        if (responseData.email?.[0]) {
          fieldErrors.email = responseData.email[0]
        }
        if (responseData.password?.[0]) {
          fieldErrors.password = responseData.password[0]
        }
        if (responseData.first_name?.[0] || responseData.last_name?.[0]) {
          fieldErrors.fullName =
            responseData.first_name?.[0] || responseData.last_name?.[0]
        }

        if (Object.keys(fieldErrors).length > 0) {
          setErrors(fieldErrors)
        }

        const summaryMessage =
          responseData.non_field_errors?.[0] ||
          responseData.detail ||
          Object.values(fieldErrors)[0] ||
          (isSignIn
            ? 'Login failed. Please check your username and password.'
            : 'Registration failed. Please review your details and try again.')

        setFeedback({
          tone: 'error',
          message: summaryMessage,
        })
      } else {
        setFeedback({
          tone: 'error',
          message: isSignIn
            ? 'Unable to sign in right now. Please try again.'
            : 'Unable to create your account right now. Please try again.',
        })
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleForgotPassword = () => {
    setFeedback({
      tone: 'info',
      message:
        'Password reset is not connected to a backend service yet.',
    })
  }

  const handleSignOutToSwitch = async () => {
    setIsSwitchingAccount(true)
    try {
      await logout()
      setFeedback(null)
    } finally {
      setIsSwitchingAccount(false)
    }
  }

  if (isSignedInWithoutPortalRole) {
    return (
      <>
        <div
          role="alert"
          className="rounded border border-error/30 bg-error-container px-4 py-3.5 text-error flex items-start gap-3"
        >
          <Icon name="gpp_bad" className="text-title-lg shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-title text-title-md text-on-error-container">
              Access Denied
            </p>
            <p className="font-body text-body-sm text-on-error-container">
              You are currently signed in as{' '}
              <span className="font-semibold">{user.username}</span>, which does not
              have permission to enter the {portalConfig.title}.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            disabled={isSwitchingAccount}
            onClick={handleSignOutToSwitch}
          >
            {isSwitchingAccount ? 'Signing Out...' : 'Sign Out & Switch Account'}
          </Button>
          <Button
            to={getDefaultRouteForUser(user)}
            variant="outline"
            size="md"
            fullWidth
          >
            Go to Your Portal
          </Button>
        </div>

        <PortalSwitchFooter portalKey={portalConfig.key} />
      </>
    )
  }

  const staffBannerAccent =
    portalConfig.tone === 'delivery'
      ? 'bg-success-container/60 border-success/25 text-on-success-container'
      : 'bg-surface-container-low border-outline-variant text-on-surface'

  const staffIconAccent =
    portalConfig.tone === 'delivery'
      ? 'bg-success text-on-success'
      : 'bg-primary text-on-primary'

  return (
    <>
      {portalConfig.allowRegistration ? (
        <div
          className="grid grid-cols-2 rounded bg-surface-container-low p-1"
          role="tablist"
          aria-label="Authentication mode"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isSignIn}
            onClick={() => handleTabChange('signin')}
            className={`py-2 rounded font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
              isSignIn
                ? 'bg-surface-container-lowest text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Sign In
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isSignIn}
            onClick={() => handleTabChange('register')}
            className={`py-2 rounded font-label text-label-lg transition-colors duration-state-change cursor-pointer ${
              !isSignIn
                ? 'bg-surface-container-lowest text-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            Create Account
          </button>
        </div>
      ) : (
        <div
          className={`rounded border px-4 py-3 flex items-center gap-3 ${staffBannerAccent}`}
        >
          <span
            className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 ${staffIconAccent}`}
          >
            <Icon name={portalConfig.badgeIcon} className="text-title-lg" />
          </span>
          <div className="min-w-0">
            <p className="font-title text-title-md leading-tight">
              {portalConfig.formHeading}
            </p>
            <p className="font-body text-body-sm opacity-85 mt-0.5">
              {portalConfig.formDescription}
            </p>
          </div>
        </div>
      )}

      {feedback ? (
        <div
          role={feedback.tone === 'error' ? 'alert' : 'status'}
          className={`rounded border px-3.5 py-2.5 font-body text-body-sm ${
            feedback.tone === 'success'
              ? 'bg-success-container border-success/30 text-on-success-container'
              : feedback.tone === 'error'
                ? 'bg-error-container border-error/30 text-error'
                : 'bg-info-container border-info/30 text-on-info-container'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {!isSignIn && (
          <InputField
            id="auth-full-name"
            label="Full name"
            icon="person"
            type="text"
            autoComplete="name"
            placeholder="Elena Papadopoulos"
            value={formValues.fullName}
            onChange={handleChange('fullName')}
            error={errors.fullName}
          />
        )}

        <InputField
          id="auth-username"
          label="Username"
          icon="badge"
          type="text"
          autoComplete="username"
          placeholder={
            isSignIn ? 'Enter your username' : 'Choose a username'
          }
          value={formValues.username}
          onChange={handleChange('username')}
          error={errors.username}
        />

        {!isSignIn && (
          <InputField
            id="auth-email"
            label="Email address"
            icon="mail"
            type="email"
            autoComplete="email"
            placeholder="elena@example.com"
            value={formValues.email}
            onChange={handleChange('email')}
            error={errors.email}
          />
        )}

        <InputField
          id="auth-password"
          label="Password"
          type="password"
          autoComplete={isSignIn ? 'current-password' : 'new-password'}
          placeholder={
            isSignIn
              ? 'Enter your password'
              : 'Create a password (min. 8 characters)'
          }
          value={formValues.password}
          onChange={handleChange('password')}
          error={errors.password}
          labelAction={
            isSignIn ? (
              <button
                type="button"
                onClick={handleForgotPassword}
                className="font-label text-label-md text-primary hover:underline cursor-pointer"
              >
                Forgot password?
              </button>
            ) : null
          }
        />

        {!isSignIn && (
          <InputField
            id="auth-confirm-password"
            label="Confirm password"
            type="password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            value={formValues.confirmPassword}
            onChange={handleChange('confirmPassword')}
            error={errors.confirmPassword}
          />
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="mt-2"
          disabled={isSubmitting}
        >
          <span>
            {isSubmitting
              ? isSignIn
                ? 'Signing In...'
                : 'Creating Account...'
              : isSignIn
                ? portalConfig.submitLabel
                : 'Create Account'}
          </span>
        </Button>
      </form>

      <PortalSwitchFooter portalKey={portalConfig.key} />
    </>
  )
}

/**
 * Portal-aware authentication screen supporting Customer (`/login`),
 * Manager (`/login?portal=manager`), and Delivery Crew (`/login?portal=delivery`)
 * modes backed by the shared Django Token / Djoser authentication flow.
 */
export function AuthPage() {
  const location = useLocation()
  const portalConfig = getAuthPortalConfig(location.search)
  const requestedFrom = location.state?.from

  return (
    <AuthPortalForm
      key={portalConfig.key}
      portalConfig={portalConfig}
      requestedFrom={requestedFrom}
    />
  )
}

export default AuthPage
