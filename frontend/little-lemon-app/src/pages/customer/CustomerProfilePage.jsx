import { useEffect, useMemo, useState } from 'react'
import { Badge, Button, Card, Icon, InputField, PageHeader } from '../../components/ui'
import { useAuth } from '../../context'
import { getCustomerProfile, updateCustomerProfile } from '../../services'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+\d\s().-]+$/
const POSTAL_PATTERN = /^[A-Za-z0-9\s-]{3,20}$/

const EMPTY_FORM = {
  firstName: '',
  lastName: '',
  email: '',
  username: '',
  phoneNumber: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  postalCode: '',
}

function formatUpdatedAt(isoString) {
  if (!isoString) return ''
  const parsed = new Date(isoString)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

/**
 * Customer My Profile page connected to GET/PATCH /api/customer/profile/
 * and PATCH /api/users/me/.
 */
export function CustomerProfilePage() {
  const { user, updateUser } = useAuth()

  const [formValues, setFormValues] = useState(EMPTY_FORM)
  const [savedSnapshot, setSavedSnapshot] = useState(EMPTY_FORM)
  const [updatedAt, setUpdatedAt] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    let isMounted = true

    const loadProfile = async () => {
      setIsLoading(true)
      setLoadError('')
      try {
        const profile = await getCustomerProfile()
        if (!isMounted) return

        const hydrated = {
          firstName: profile.firstName || user?.firstName || '',
          lastName: profile.lastName || user?.lastName || '',
          email: profile.email || user?.email || '',
          username: profile.username || user?.username || '',
          phoneNumber: profile.phoneNumber || '',
          addressLine1: profile.addressLine1 || '',
          addressLine2: profile.addressLine2 || '',
          city: profile.city || '',
          postalCode: profile.postalCode || '',
        }

        setFormValues(hydrated)
        setSavedSnapshot(hydrated)
        setUpdatedAt(profile.updatedAt)
      } catch (err) {
        if (!isMounted) return
        console.error('Error loading customer profile:', err)
        setLoadError('Unable to load your profile right now. Please try again.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadProfile()

    return () => {
      isMounted = false
    }
  }, [user?.username]) // eslint-disable-line react-hooks/exhaustive-deps

  const hasUserChanges = useMemo(
    () =>
      formValues.firstName.trim() !== savedSnapshot.firstName ||
      formValues.lastName.trim() !== savedSnapshot.lastName ||
      formValues.email.trim() !== savedSnapshot.email,
    [formValues, savedSnapshot]
  )

  const hasProfileChanges = useMemo(
    () =>
      formValues.phoneNumber.trim() !== savedSnapshot.phoneNumber ||
      formValues.addressLine1.trim() !== savedSnapshot.addressLine1 ||
      formValues.addressLine2.trim() !== savedSnapshot.addressLine2 ||
      formValues.city.trim() !== savedSnapshot.city ||
      formValues.postalCode.trim() !== savedSnapshot.postalCode,
    [formValues, savedSnapshot]
  )

  const hasChanges = hasUserChanges || hasProfileChanges

  const handleFieldChange = (field) => (event) => {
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

  const handleReset = () => {
    setFormValues(savedSnapshot)
    setErrors({})
    setFeedback(null)
  }

  const validate = () => {
    const nextErrors = {}
    const email = formValues.email.trim()
    const phone = formValues.phoneNumber.trim()
    const line1 = formValues.addressLine1.trim()
    const line2 = formValues.addressLine2.trim()
    const postal = formValues.postalCode.trim()

    if (!email) {
      nextErrors.email = 'Please enter your email address.'
    } else if (!EMAIL_PATTERN.test(email)) {
      nextErrors.email = 'Please enter a valid email address.'
    }

    if (phone) {
      const digits = phone.replace(/\D/g, '')
      if (!PHONE_PATTERN.test(phone) || digits.length < 7 || digits.length > 15) {
        nextErrors.phoneNumber = 'Please enter a valid phone number (7–15 digits).'
      }
    }

    if (line1 && line1.length < 3) {
      nextErrors.addressLine1 = 'Address line 1 must be at least 3 characters.'
    }

    if (line2 && !line1) {
      nextErrors.addressLine1 = 'Address line 1 is required when providing address line 2.'
    }

    if (postal && !POSTAL_PATTERN.test(postal)) {
      nextErrors.postalCode = 'Postal code must be 3 to 20 letters, digits, spaces, or hyphens.'
    }

    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()

    if (isSaving || !hasChanges) {
      return
    }

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setFeedback({
        tone: 'error',
        message: 'Please fix the highlighted fields before saving.',
      })
      return
    }

    setErrors({})
    setFeedback(null)
    setIsSaving(true)

    try {
      let nextSnapshot = { ...savedSnapshot }

      if (hasUserChanges) {
        const updatedUser = await updateUser({
          firstName: formValues.firstName.trim(),
          lastName: formValues.lastName.trim(),
          email: formValues.email.trim(),
        })
        nextSnapshot = {
          ...nextSnapshot,
          firstName: updatedUser.firstName,
          lastName: updatedUser.lastName,
          email: updatedUser.email,
          username: updatedUser.username,
        }
      }

      if (hasProfileChanges) {
        const updatedProfile = await updateCustomerProfile({
          phoneNumber: formValues.phoneNumber.trim(),
          addressLine1: formValues.addressLine1.trim(),
          addressLine2: formValues.addressLine2.trim(),
          city: formValues.city.trim(),
          postalCode: formValues.postalCode.trim(),
        })
        nextSnapshot = {
          ...nextSnapshot,
          phoneNumber: updatedProfile.phoneNumber,
          addressLine1: updatedProfile.addressLine1,
          addressLine2: updatedProfile.addressLine2,
          city: updatedProfile.city,
          postalCode: updatedProfile.postalCode,
        }
        setUpdatedAt(updatedProfile.updatedAt)
      }

      setFormValues(nextSnapshot)
      setSavedSnapshot(nextSnapshot)
      setFeedback({
        tone: 'success',
        message: 'Your profile has been updated.',
      })
    } catch (err) {
      const responseData = err?.response?.data
      const fieldErrors = {}

      if (responseData && typeof responseData === 'object') {
        if (responseData.first_name?.[0]) fieldErrors.firstName = responseData.first_name[0]
        if (responseData.last_name?.[0]) fieldErrors.lastName = responseData.last_name[0]
        if (responseData.email?.[0]) fieldErrors.email = responseData.email[0]
        if (responseData.phone_number?.[0]) fieldErrors.phoneNumber = responseData.phone_number[0]
        if (responseData.address_line_1?.[0]) fieldErrors.addressLine1 = responseData.address_line_1[0]
        if (responseData.address_line_2?.[0]) fieldErrors.addressLine2 = responseData.address_line_2[0]
        if (responseData.city?.[0]) fieldErrors.city = responseData.city[0]
        if (responseData.postal_code?.[0]) fieldErrors.postalCode = responseData.postal_code[0]
      }

      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors)
      }

      const message =
        responseData?.detail ||
        responseData?.non_field_errors?.[0] ||
        Object.values(fieldErrors)[0] ||
        'Unable to save your profile changes right now. Please try again.'

      setFeedback({
        tone: 'error',
        message,
      })
    } finally {
      setIsSaving(false)
    }
  }

  const formattedUpdatedAt = formatUpdatedAt(updatedAt)

  return (
    <>
      <PageHeader
        title="My Profile"
        subtitle="Manage your personal details, contact number, and default delivery address for faster checkout."
        badge={
          user?.roleLabel ? (
            <Badge variant="neutral" isStatus={false}>
              {user.roleLabel}
            </Badge>
          ) : null
        }
      />

      {isLoading ? (
        <Card padding="lg" className="flex flex-col items-start gap-2 max-w-2xl">
          <h2 className="font-headline text-headline-md text-on-surface">
            Loading your profile…
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Fetching your saved personal and delivery details from Little Lemon.
          </p>
        </Card>
      ) : loadError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4 max-w-2xl">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              Could not load profile
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {loadError}
            </p>
          </div>
          <Button
            variant="secondary"
            size="md"
            onClick={() => window.location.reload()}
          >
            <span>Retry</span>
          </Button>
        </Card>
      ) : (
        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
        >
          <div className="lg:col-span-8 flex flex-col gap-6">
            {feedback ? (
              <div
                role={feedback.tone === 'error' ? 'alert' : 'status'}
                className={`rounded border px-4 py-3 flex items-center gap-3 font-body text-body-sm ${
                  feedback.tone === 'success'
                    ? 'bg-success-container border-success/30 text-on-success-container'
                    : 'bg-error-container border-error/30 text-error'
                }`}
              >
                <Icon
                  name={feedback.tone === 'success' ? 'check_circle' : 'error'}
                  className="text-title-md shrink-0"
                />
                <span>{feedback.message}</span>
              </div>
            ) : null}

            {/* Personal Information */}
            <Card as="section" radius="md" padding="md" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Personal Information
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Your account name and email used for order updates.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  id="profile-first-name"
                  label="First name"
                  icon="person"
                  type="text"
                  autoComplete="given-name"
                  placeholder="Elena"
                  value={formValues.firstName}
                  onChange={handleFieldChange('firstName')}
                  error={errors.firstName}
                />
                <InputField
                  id="profile-last-name"
                  label="Last name"
                  icon="person"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Papadopoulos"
                  value={formValues.lastName}
                  onChange={handleFieldChange('lastName')}
                  error={errors.lastName}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  id="profile-email"
                  label="Email address"
                  icon="mail"
                  type="email"
                  autoComplete="email"
                  placeholder="elena@example.com"
                  value={formValues.email}
                  onChange={handleFieldChange('email')}
                  error={errors.email}
                />
                <InputField
                  id="profile-username"
                  label="Username"
                  icon="badge"
                  type="text"
                  value={formValues.username}
                  disabled
                  readOnly
                  helperText="Username cannot be changed."
                />
              </div>
            </Card>

            {/* Contact Information */}
            <Card as="section" radius="md" padding="md" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Contact Information
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Used by our delivery crew if they need to reach you upon arrival.
                </p>
              </div>

              <InputField
                id="profile-phone"
                label="Phone number"
                icon="call"
                type="tel"
                autoComplete="tel"
                placeholder="(312) 555-0194"
                value={formValues.phoneNumber}
                onChange={handleFieldChange('phoneNumber')}
                error={errors.phoneNumber}
              />
            </Card>

            {/* Delivery Information */}
            <Card as="section" radius="md" padding="md" className="flex flex-col gap-5">
              <div className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-md text-on-surface">
                  Default Delivery Address
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Automatically prefilled at checkout. You can still enter a different
                  one-time address per order.
                </p>
              </div>

              <InputField
                id="profile-address-line-1"
                label="Address line 1"
                icon="home"
                type="text"
                autoComplete="address-line1"
                placeholder="842 W Randolph St"
                value={formValues.addressLine1}
                onChange={handleFieldChange('addressLine1')}
                error={errors.addressLine1}
              />

              <InputField
                id="profile-address-line-2"
                label="Address line 2 (optional)"
                type="text"
                autoComplete="address-line2"
                placeholder="Apt, suite, floor, or buzzer code"
                value={formValues.addressLine2}
                onChange={handleFieldChange('addressLine2')}
                error={errors.addressLine2}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <InputField
                  id="profile-city"
                  label="City"
                  icon="location_city"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="Chicago"
                  value={formValues.city}
                  onChange={handleFieldChange('city')}
                  error={errors.city}
                />
                <InputField
                  id="profile-postal-code"
                  label="Postal code"
                  type="text"
                  autoComplete="postal-code"
                  placeholder="60607"
                  value={formValues.postalCode}
                  onChange={handleFieldChange('postalCode')}
                  error={errors.postalCode}
                />
              </div>
            </Card>

            <div className="flex flex-wrap items-center justify-end gap-3">
              {hasChanges ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="md"
                  disabled={isSaving}
                  onClick={handleReset}
                >
                  <span>Discard Changes</span>
                </Button>
              ) : null}
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isSaving || !hasChanges}
              >
                <span>{isSaving ? 'Saving Changes...' : 'Save Profile'}</span>
              </Button>
            </div>
          </div>

          {/* Right Summary Card */}
          <Card
            as="aside"
            radius="md"
            padding="md"
            className="lg:col-span-4 flex flex-col gap-4"
          >
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                <Icon name="person" className="text-title-lg" />
              </span>
              <div className="min-w-0">
                <h3 className="font-title text-title-md text-on-surface truncate">
                  {[savedSnapshot.firstName, savedSnapshot.lastName]
                    .filter(Boolean)
                    .join(' ') || savedSnapshot.username}
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant truncate">
                  @{savedSnapshot.username}
                </p>
              </div>
            </div>

            <div className="border-t border-outline-variant pt-4 flex flex-col gap-2.5 text-body-sm">
              <div className="flex items-start gap-2.5 text-on-surface-variant">
                <Icon name="mail" className="text-title-sm shrink-0 mt-0.5" />
                <span className="truncate">{savedSnapshot.email || 'No email saved'}</span>
              </div>
              <div className="flex items-start gap-2.5 text-on-surface-variant">
                <Icon name="call" className="text-title-sm shrink-0 mt-0.5" />
                <span>{savedSnapshot.phoneNumber || 'No phone number saved'}</span>
              </div>
              <div className="flex items-start gap-2.5 text-on-surface-variant">
                <Icon name="location_on" className="text-title-sm shrink-0 mt-0.5" />
                <span>
                  {savedSnapshot.addressLine1
                    ? [
                        savedSnapshot.addressLine1,
                        savedSnapshot.addressLine2,
                        [savedSnapshot.city, savedSnapshot.postalCode]
                          .filter(Boolean)
                          .join(' '),
                      ]
                        .filter(Boolean)
                        .join(', ')
                    : 'No default delivery address saved'}
                </span>
              </div>
            </div>

            {formattedUpdatedAt ? (
              <p className="font-label text-label-sm text-on-surface-variant pt-3 border-t border-outline-variant">
                Last updated: {formattedUpdatedAt}
              </p>
            ) : null}

            <div className="pt-2 flex flex-col gap-2">
              <Button to="/orders" variant="secondary" size="md" fullWidth>
                <span>View Order History</span>
              </Button>
              <Button to="/menu" variant="outline" size="md" fullWidth>
                <span>Browse Menu</span>
              </Button>
            </div>
          </Card>
        </form>
      )}
    </>
  )
}

export default CustomerProfilePage
