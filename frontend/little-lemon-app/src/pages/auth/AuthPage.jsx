import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Button, InputField } from '../../components/ui'
import { useAuth } from '../../context'
import { getDefaultRouteForUser } from '../../services'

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
  if (!path || path === '/login') return false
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

/**
 * Authentication screen implementing Sign In and Create Account tabs,
 * client-side validation, and Django Token / Djoser integration.
 */
export function AuthPage() {
  const { login, register, isAuthenticated, user, isInitializing } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [activeTab, setActiveTab] = useState('signin')
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const isSignIn = activeTab === 'signin'
  const requestedFrom = location.state?.from

  useEffect(() => {
    if (!isInitializing && isAuthenticated && user && !isSubmitting) {
      const target = canAccessPath(user, requestedFrom)
        ? requestedFrom
        : getDefaultRouteForUser(user)
      navigate(target, { replace: true })
    }
  }, [isInitializing, isAuthenticated, user, isSubmitting, requestedFrom, navigate])

  const handleTabChange = (tab) => {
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

      const target = canAccessPath(authenticatedUser, requestedFrom)
        ? requestedFrom
        : getDefaultRouteForUser(authenticatedUser)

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

  return (
    <>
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

      {feedback ? (
        <div
          role="status"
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
                ? 'Sign In to Little Lemon'
                : 'Create Account'}
          </span>
        </Button>
      </form>

      <div className="pt-4 border-t border-outline-variant flex flex-col gap-2 text-center">
        <p className="font-label text-label-md text-on-surface-variant">
          Staff Access
        </p>

        <div className="flex items-center justify-center gap-4 font-label text-label-md text-primary">
          <Link to="/manager" className="hover:underline">
            Manager Portal
          </Link>

          <span className="text-outline-variant" aria-hidden="true">
            ·
          </span>

          <Link to="/delivery" className="hover:underline">
            Delivery Dispatch
          </Link>
        </div>
      </div>
    </>
  )
}

export default AuthPage
