import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, InputField } from '../../components/ui'

const INITIAL_FORM = {
  fullName: '',
  email: '',
  password: '',
  confirmPassword: '',
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Authentication screen implementing Sign In and Create Account tabs,
 * client-side validation, Forgot Password notice, and Staff Access links.
 */
export function AuthPage() {
  const [activeTab, setActiveTab] = useState('signin')
  const [formValues, setFormValues] = useState(INITIAL_FORM)
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)

  const isSignIn = activeTab === 'signin'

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
    const email = formValues.email.trim()

    if (!isSignIn && !formValues.fullName.trim()) {
      nextErrors.fullName = 'Please enter your full name.'
    }

    if (!email) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = 'Please enter a valid email address.'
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

  const handleSubmit = (event) => {
    event.preventDefault()
    const validationErrors = validate()

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setFeedback(null)
      return
    }

    setErrors({})
    setFeedback({
      tone: 'success',
      message: isSignIn
        ? `Inputs validated for ${formValues.email.trim()}. Backend authentication is not connected yet.`
        : `Account details validated for ${formValues.fullName.trim()}. Backend registration is not connected yet.`,
    })
  }

  const handleForgotPassword = () => {
    setFeedback({
      tone: 'info',
      message:
        'Password reset is not connected to a backend service yet. Use Staff Access below to preview operations.',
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
              : 'bg-info-container border-info/30 text-on-info-container'
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        {!isSignIn ? (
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
        ) : null}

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

        {!isSignIn ? (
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
        ) : null}

        <Button type="submit" variant="primary" size="lg" fullWidth className="mt-2">
          <span>{isSignIn ? 'Sign In to Little Lemon' : 'Create Account'}</span>
        </Button>
      </form>

      <div className="pt-4 border-t border-outline-variant flex flex-col gap-2 text-center">
        <p className="font-label text-label-md text-on-surface-variant">Staff Access</p>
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
