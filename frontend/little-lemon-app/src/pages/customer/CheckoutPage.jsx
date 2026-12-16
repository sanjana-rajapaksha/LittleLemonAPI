import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { OrderSummaryPanel } from '../../components/domain'
import { Badge, Button, Card, Icon, InputField } from '../../components/ui'
import { roundCurrency, useAuth, useCart, useOrders } from '../../context'
import { getCustomerProfile, hasSavedDeliveryAddress } from '../../services'
import { formatLKR } from '../../utils/currency'

const PHONE_PATTERN = /^[+\d\s().-]+$/
const POSTAL_PATTERN = /^[A-Za-z0-9\s-]{3,20}$/

/**
 * Customer Checkout page connected to Django CustomerProfile, Cart, and Order APIs.
 * Auto-populates saved customer details, supports choosing between the saved default
 * address or a one-time delivery address without modifying the saved profile,
 * and stores an immutable delivery snapshot on the created Django order.
 */
export function CheckoutPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { placeOrder } = useOrders()
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    total,
    isLoading: isCartLoading,
    refreshCart,
    clearCart,
  } = useCart()

  const [savedProfile, setSavedProfile] = useState(null)
  const [isProfileLoading, setIsProfileLoading] = useState(true)
  const [addressMode, setAddressMode] = useState('custom') // 'saved' | 'custom'

  const [contact, setContact] = useState(() => ({
    fullName: user?.displayName || user?.username || '',
    email: user?.email || '',
    phone: '',
    deliveryInstructions: '',
  }))

  const [customAddress, setCustomAddress] = useState({
    addressLine1: '',
    addressLine2: '',
    city: '',
    postalCode: '',
  })

  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submittingRef = useRef(false)

  useEffect(() => {
    refreshCart()
  }, [refreshCart])

  useEffect(() => {
    let isMounted = true

    const loadProfile = async () => {
      setIsProfileLoading(true)
      try {
        const profile = await getCustomerProfile()
        if (!isMounted) return

        setSavedProfile(profile)

        const profileFullName =
          [profile.firstName, profile.lastName].filter(Boolean).join(' ') ||
          user?.displayName ||
          user?.username ||
          ''

        setContact((prev) => ({
          ...prev,
          fullName: prev.fullName || profileFullName,
          email: profile.email || user?.email || prev.email,
          phone: prev.phone || profile.phoneNumber || '',
        }))

        if (hasSavedDeliveryAddress(profile)) {
          setAddressMode('saved')
        } else {
          setAddressMode('custom')
        }
      } catch (err) {
        if (!isMounted) return
        console.error('Error loading profile for checkout:', err)
        setAddressMode('custom')
      } finally {
        if (isMounted) {
          setIsProfileLoading(false)
        }
      }
    }

    loadProfile()
    return () => {
      isMounted = false
    }
  }, [user?.displayName, user?.email, user?.username])

  const hasSavedAddress = hasSavedDeliveryAddress(savedProfile)
  const usingSavedAddress = hasSavedAddress && addressMode === 'saved'
  const unavailableItems = useMemo(
    () => items.filter((item) => item.available === false),
    [items]
  )
  const hasUnavailableItems = unavailableItems.length > 0

  const summaryItems = useMemo(
    () =>
      items.map((item) => {
        const addonsText =
          item.addons && item.addons.length > 0
            ? item.addons.map((addon) => addon.label).join(', ')
            : ''
        const unavailableText =
          item.available === false ? 'Currently unavailable — remove from cart' : ''
        const subtitle = [unavailableText, addonsText, item.note]
          .filter(Boolean)
          .join(' · ')

        return {
          id: item.cartItemId,
          title: `${item.quantity}x ${item.title}`,
          subtitle: subtitle || undefined,
          price: roundCurrency(item.price * item.quantity),
        }
      }),
    [items]
  )

  const summaryBreakdown = useMemo(
    () => [
      {
        label: `Subtotal (${itemCount} ${itemCount === 1 ? 'item' : 'items'})`,
        value: subtotal,
      },
      { label: 'Delivery Fee (Est.)', value: deliveryFee },
    ],
    [itemCount, subtotal, deliveryFee]
  )

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev }
        delete next[field]
        return next
      })
    }
    if (formError) {
      setFormError('')
    }
  }

  const handleContactChange = (field) => (event) => {
    const value = event.target.value
    setContact((prev) => ({ ...prev, [field]: value }))
    clearFieldError(field)
  }

  const handleCustomAddressChange = (field) => (event) => {
    const value = event.target.value
    setCustomAddress((prev) => ({ ...prev, [field]: value }))
    clearFieldError(field)
  }

  const handleAddressModeChange = (mode) => {
    setAddressMode(mode)
    setErrors((prev) => {
      const next = { ...prev }
      delete next.addressLine1
      delete next.addressLine2
      delete next.city
      delete next.postalCode
      return next
    })
    if (formError) {
      setFormError('')
    }
  }

  const getActiveAddress = () => {
    if (usingSavedAddress && savedProfile) {
      return {
        addressLine1: savedProfile.addressLine1.trim(),
        addressLine2: savedProfile.addressLine2.trim(),
        city: savedProfile.city.trim(),
        postalCode: savedProfile.postalCode.trim(),
      }
    }
    return {
      addressLine1: customAddress.addressLine1.trim(),
      addressLine2: customAddress.addressLine2.trim(),
      city: customAddress.city.trim(),
      postalCode: customAddress.postalCode.trim(),
    }
  }

  const validate = () => {
    const nextErrors = {}
    const phone = contact.phone.trim()
    const activeAddress = getActiveAddress()

    if (!contact.fullName.trim()) {
      nextErrors.fullName = 'Please enter a full name.'
    }

    const digits = phone.replace(/\D/g, '')
    if (!phone) {
      nextErrors.phone = 'Please enter a phone number.'
    } else if (!PHONE_PATTERN.test(phone) || digits.length < 7 || digits.length > 15) {
      nextErrors.phone = 'Please enter a valid phone number (7–15 digits).'
    }

    if (!activeAddress.addressLine1) {
      nextErrors.addressLine1 = 'Please enter a delivery street address.'
    } else if (activeAddress.addressLine1.length < 3) {
      nextErrors.addressLine1 = 'Street address must be at least 3 characters.'
    }

    if (!usingSavedAddress) {
      if (!activeAddress.city) {
        nextErrors.city = 'Please enter a city.'
      }
      if (activeAddress.postalCode && !POSTAL_PATTERN.test(activeAddress.postalCode)) {
        nextErrors.postalCode = 'Please enter a valid postal code.'
      }
    }

    return nextErrors
  }

  const handlePlaceOrder = async (event) => {
    event.preventDefault()

    if (items.length === 0 || isSubmitting || submittingRef.current) {
      return
    }

    if (hasUnavailableItems) {
      setFormError(
        `Please remove unavailable item(s) from your cart before checking out: ${unavailableItems
          .map((item) => item.title)
          .join(', ')}.`
      )
      return
    }

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setFormError(
        'Please fix the highlighted delivery fields before placing your order.'
      )
      return
    }

    setErrors({})
    setFormError('')
    setIsSubmitting(true)
    submittingRef.current = true

    const activeAddress = getActiveAddress()

    try {
      const createdOrder = await placeOrder({
        fullName: contact.fullName.trim(),
        phone: contact.phone.trim(),
        addressLine1: activeAddress.addressLine1,
        addressLine2: activeAddress.addressLine2,
        city: activeAddress.city,
        postalCode: activeAddress.postalCode,
        deliveryInstructions: contact.deliveryInstructions.trim(),
      })
      await clearCart({ skipBackend: true })
      await refreshCart()

      navigate(`/orders/confirmation/${createdOrder.id}`, {
        state: {
          order: createdOrder,
        },
        replace: true,
      })
    } catch (err) {
      const responseData = err?.response?.data
      const fieldErrors = {}
      if (responseData && typeof responseData === 'object') {
        if (responseData.delivery_phone?.[0]) fieldErrors.phone = responseData.delivery_phone[0]
        if (responseData.delivery_address_line_1?.[0]) {
          fieldErrors.addressLine1 = responseData.delivery_address_line_1[0]
        }
        if (responseData.delivery_postal_code?.[0]) {
          fieldErrors.postalCode = responseData.delivery_postal_code[0]
        }
      }
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors)
      }

      const message =
        responseData?.message ||
        responseData?.detail ||
        Object.values(fieldErrors)[0] ||
        'Unable to submit your order right now. Please try again.'
      setFormError(message)
      if (Array.isArray(responseData?.unavailable_items) && responseData.unavailable_items.length > 0) {
        await refreshCart()
      }
      setIsSubmitting(false)
      submittingRef.current = false
    }
  }

  if (isCartLoading && items.length === 0) {
    return (
      <Card
        padding="lg"
        className="flex flex-col items-center text-center gap-3 py-12 max-w-xl mx-auto w-full"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">
          Loading checkout…
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Retrieving your current cart from Little Lemon.
        </p>
      </Card>
    )
  }

  if (items.length === 0) {
    return (
      <Card
        padding="lg"
        className="flex flex-col items-center text-center gap-5 py-12 max-w-xl mx-auto w-full"
      >
        <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center">
          <Icon name="shopping_bag" className="text-headline-md" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Your cart is empty
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Add dishes from our menu before proceeding to checkout.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button
            to="/menu"
            variant="primary"
            size="lg"
            rightIcon="arrow_forward"
          >
            <span>Browse the Menu</span>
          </Button>
          <Button to="/cart" variant="secondary" size="lg">
            <span>Back to Cart</span>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {hasUnavailableItems ? (
        <div
          role="alert"
          className="rounded bg-error-container border border-error/30 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-error"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <Icon name="warning" className="text-title-md shrink-0 mt-0.5" />
            <div className="font-body text-body-sm">
              <p className="font-semibold">
                Checkout is blocked because your cart contains unavailable item(s):
              </p>
              <p className="mt-0.5">
                {unavailableItems.map((item) => item.title).join(', ')}. Please return
                to your cart and remove them before placing your order.
              </p>
            </div>
          </div>
          <Button to="/cart" variant="outline" size="sm">
            <span>Review Cart</span>
          </Button>
        </div>
      ) : null}

      <form
        onSubmit={handlePlaceOrder}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        {/* Left: Delivery Details & Payment Status */}
        <div className="lg:col-span-7 flex flex-col gap-8">
          <Card as="section" radius="md" padding="md" className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <h1 className="font-headline text-headline-lg text-on-surface">
                Delivery Details
              </h1>
              <Link
                to="/profile"
                className="font-label text-label-md text-primary hover:underline shrink-0"
              >
                Manage Profile
              </Link>
            </div>

            {formError ? (
              <div
                role="alert"
                className="rounded bg-error-container border border-error/30 px-3.5 py-2.5 font-body text-body-sm text-error"
              >
                {formError}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                id="checkout-full-name"
                label="Full name"
                type="text"
                autoComplete="name"
                placeholder="Elena Papadopoulos"
                value={contact.fullName}
                onChange={handleContactChange('fullName')}
                error={errors.fullName}
              />
              <InputField
                id="checkout-email"
                label="Email address"
                type="email"
                value={contact.email}
                disabled
                readOnly
              />
            </div>

            <InputField
              id="checkout-phone"
              label="Phone number"
              type="tel"
              autoComplete="tel"
              placeholder="(312) 555-0194"
              value={contact.phone}
              onChange={handleContactChange('phone')}
              error={errors.phone}
            />

            {/* Delivery Address Mode Selection */}
            {!isProfileLoading && hasSavedAddress ? (
              <div className="flex flex-col gap-3 pt-1">
                <span className="font-label text-label-md text-on-surface-variant">
                  Delivery address
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => handleAddressModeChange('saved')}
                    aria-pressed={usingSavedAddress}
                    className={`text-left rounded border p-3.5 transition-colors duration-state-change cursor-pointer ${
                      usingSavedAddress
                        ? 'border-primary bg-surface-container-low'
                        : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-body-md font-semibold text-on-surface">
                        Saved default address
                      </span>
                      <Icon
                        name={
                          usingSavedAddress
                            ? 'radio_button_checked'
                            : 'radio_button_unchecked'
                        }
                        className={`text-title-md ${
                          usingSavedAddress ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      />
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      {[
                        savedProfile.addressLine1,
                        savedProfile.addressLine2,
                        [savedProfile.city, savedProfile.postalCode]
                          .filter(Boolean)
                          .join(' '),
                      ]
                        .filter(Boolean)
                        .join(', ')}
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleAddressModeChange('custom')}
                    aria-pressed={!usingSavedAddress}
                    className={`text-left rounded border p-3.5 transition-colors duration-state-change cursor-pointer ${
                      !usingSavedAddress
                        ? 'border-primary bg-surface-container-low'
                        : 'border-outline-variant bg-surface-container-lowest hover:bg-surface-container-low'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-title text-body-md font-semibold text-on-surface">
                        Use a different address
                      </span>
                      <Icon
                        name={
                          !usingSavedAddress
                            ? 'radio_button_checked'
                            : 'radio_button_unchecked'
                        }
                        className={`text-title-md ${
                          !usingSavedAddress ? 'text-primary' : 'text-on-surface-variant'
                        }`}
                      />
                    </div>
                    <p className="font-body text-body-sm text-on-surface-variant mt-1">
                      One-time address for this order only (keeps your saved default
                      unchanged).
                    </p>
                  </button>
                </div>
              </div>
            ) : null}

            {!usingSavedAddress ? (
              <div className="flex flex-col gap-4">
                <InputField
                  id="checkout-address-line-1"
                  label="Address line 1"
                  type="text"
                  autoComplete="address-line1"
                  placeholder="842 W Randolph St"
                  value={customAddress.addressLine1}
                  onChange={handleCustomAddressChange('addressLine1')}
                  error={errors.addressLine1}
                />

                <InputField
                  id="checkout-address-line-2"
                  label="Address line 2 (optional)"
                  type="text"
                  autoComplete="address-line2"
                  placeholder="Apt, suite, or floor"
                  value={customAddress.addressLine2}
                  onChange={handleCustomAddressChange('addressLine2')}
                  error={errors.addressLine2}
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <InputField
                    id="checkout-city"
                    label="City"
                    type="text"
                    autoComplete="address-level2"
                    placeholder="Chicago"
                    value={customAddress.city}
                    onChange={handleCustomAddressChange('city')}
                    error={errors.city}
                  />
                  <InputField
                    id="checkout-postal-code"
                    label="Postal code"
                    type="text"
                    autoComplete="postal-code"
                    placeholder="60607"
                    value={customAddress.postalCode}
                    onChange={handleCustomAddressChange('postalCode')}
                    error={errors.postalCode}
                  />
                </div>

                {hasSavedAddress ? (
                  <p className="font-body text-body-sm text-on-surface-variant">
                    This address will only be saved on this order and will not replace
                    your default address in My Profile.
                  </p>
                ) : null}
              </div>
            ) : null}

            <InputField
              id="checkout-instructions"
              label="Delivery instructions (optional)"
              type="text"
              placeholder="Ring buzzer or leave at front desk"
              value={contact.deliveryInstructions}
              onChange={handleContactChange('deliveryInstructions')}
            />
          </Card>

          <Card as="section" radius="md" padding="md" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline text-headline-md text-on-surface">
                Payment Method
              </h2>
              <Badge variant="neutral" isStatus={false}>
                Pay on Delivery
              </Badge>
            </div>

            <div className="rounded bg-surface-container-low border border-outline-variant p-4 flex items-start gap-3">
              <Icon
                name="payments"
                className="text-title-lg text-on-surface-variant shrink-0 mt-0.5"
              />
              <div className="flex flex-col gap-1">
                <p className="font-title text-body-md font-semibold text-on-surface">
                  Online card processing is not enabled yet
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  No card details are collected here. Placing your order submits your
                  cart and delivery details directly to Little Lemon and records your
                  final order total ({formatLKR(total)}, including delivery fee).
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5">
          <OrderSummaryPanel
            title="Order Summary"
            radius="md"
            items={summaryItems}
            breakdown={summaryBreakdown}
            totalLabel="Estimated Total"
            totalAmount={total}
            footerNote={`Final order total including delivery fee: ${formatLKR(total)}.`}
            action={
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting || hasUnavailableItems}
              >
                <span>
                  {isSubmitting
                    ? 'Placing Order...'
                    : hasUnavailableItems
                      ? 'Remove Unavailable Items to Order'
                      : `Place Order · ${formatLKR(total)}`}
                </span>
              </Button>
            }
          />
        </div>
      </form>
    </div>
  )
}

export default CheckoutPage
