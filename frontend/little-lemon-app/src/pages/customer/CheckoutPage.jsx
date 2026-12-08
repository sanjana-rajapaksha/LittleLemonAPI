import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { OrderSummaryPanel } from '../../components/domain'
import { Badge, Button, Card, Icon, InputField } from '../../components/ui'
import { roundCurrency, useCart, useOrders } from '../../context'
import { DEMO_PROFILES } from '../../data'

const INITIAL_DELIVERY = {
  fullName: DEMO_PROFILES.customer.name,
  phone: DEMO_PROFILES.customer.phone,
  streetAddress: DEMO_PROFILES.customer.address,
  deliveryInstructions: DEMO_PROFILES.customer.deliveryInstructions,
}

/**
 * Customer Checkout page (Phase 4.2.5 UI-First Demo Workflow).
 * Displays current cart summary, demonstration delivery fields with validation,
 * and an explicit notice that delivery & payment APIs are not connected yet.
 */
export function CheckoutPage() {
  const navigate = useNavigate()
  const { addDemoOrder } = useOrders()
  const {
    items,
    itemCount,
    subtotal,
    deliveryFee,
    estimatedTax,
    total,
    clearCart,
  } = useCart()

  const [delivery, setDelivery] = useState(INITIAL_DELIVERY)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const submitTimerRef = useRef(null)

  useEffect(() => {
    return () => {
      if (submitTimerRef.current) {
        clearTimeout(submitTimerRef.current)
      }
    }
  }, [])

  const summaryItems = useMemo(
    () =>
      items.map((item) => {
        const addonsText =
          item.addons && item.addons.length > 0
            ? item.addons.map((addon) => addon.label).join(', ')
            : ''
        const subtitle = [addonsText, item.note].filter(Boolean).join(' · ')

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
      { label: 'Delivery Fee', value: deliveryFee },
      { label: 'Estimated Tax', value: estimatedTax },
    ],
    [itemCount, subtotal, deliveryFee, estimatedTax]
  )

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setDelivery((prev) => ({ ...prev, [field]: value }))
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

  const validate = () => {
    const nextErrors = {}

    if (!delivery.fullName.trim()) {
      nextErrors.fullName = 'Please enter a full name.'
    }

    const digits = delivery.phone.replace(/\D/g, '')
    if (!delivery.phone.trim()) {
      nextErrors.phone = 'Please enter a phone number.'
    } else if (digits.length < 7) {
      nextErrors.phone = 'Please enter a valid phone number.'
    }

    if (!delivery.streetAddress.trim()) {
      nextErrors.streetAddress = 'Please enter a street address.'
    }

    return nextErrors
  }

  const handlePlaceOrder = (event) => {
    event.preventDefault()

    if (items.length === 0 || isSubmitting) {
      return
    }

    const validationErrors = validate()
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setFormError('Please fix the highlighted delivery fields before placing your demo order.')
      return
    }

    setErrors({})
    setFormError('')
    setIsSubmitting(true)

    const orderSnapshot = {
      id: `DEMO-${Math.floor(1000 + Math.random() * 9000)}`,
      isDemo: true,
      date: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      itemCount,
      subtotal,
      deliveryFee,
      estimatedTax,
      total,
      items: items.map((item) => ({
        id: item.cartItemId,
        menuItemId: item.menuItemId,
        title: item.title,
        quantity: item.quantity,
        unitPrice: item.price,
        lineTotal: roundCurrency(item.price * item.quantity),
        addons: item.addons || [],
        note: item.note || '',
      })),
      delivery: {
        fullName: delivery.fullName.trim(),
        phone: delivery.phone.trim(),
        streetAddress: delivery.streetAddress.trim(),
        deliveryInstructions: delivery.deliveryInstructions.trim(),
      },
    }

    submitTimerRef.current = setTimeout(() => {
      addDemoOrder(orderSnapshot)
      clearCart()
      setIsSubmitting(false)
      navigate(`/orders/confirmation/${orderSnapshot.id}`, {
        state: { order: orderSnapshot },
        replace: true,
      })
    }, 300)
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
      {/* Frontend Demo Notice */}
      <div
        role="status"
        className="rounded bg-info-container border border-info/30 px-4 py-3 flex items-start gap-3 text-on-info-container"
      >
        <Icon name="info" className="text-title-md shrink-0 mt-0.5" />
        <p className="font-body text-body-sm">
          Frontend checkout preview: delivery fields are for demonstration only, and
          online payment and Django order creation will be connected in Phase 5.
        </p>
      </div>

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
              <Badge variant="neutral" isStatus={false}>
                Demo Only
              </Badge>
            </div>

            {formError ? (
              <div
                role="alert"
                className="rounded bg-error-container border border-error/30 px-3.5 py-2.5 font-body text-body-sm text-on-error-container"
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
                value={delivery.fullName}
                onChange={handleFieldChange('fullName')}
                error={errors.fullName}
              />
              <InputField
                id="checkout-phone"
                label="Phone number"
                type="tel"
                autoComplete="tel"
                value={delivery.phone}
                onChange={handleFieldChange('phone')}
                error={errors.phone}
              />
            </div>

            <InputField
              id="checkout-address"
              label="Street address"
              type="text"
              autoComplete="street-address"
              value={delivery.streetAddress}
              onChange={handleFieldChange('streetAddress')}
              error={errors.streetAddress}
            />

            <InputField
              id="checkout-instructions"
              label="Delivery instructions"
              type="text"
              value={delivery.deliveryInstructions}
              onChange={handleFieldChange('deliveryInstructions')}
              helperText="Demonstration fields only — delivery information is not saved to Django yet."
            />
          </Card>

          <Card as="section" radius="md" padding="md" className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-headline text-headline-md text-on-surface">
                Payment Method
              </h2>
              <Badge variant="neutral" isStatus={false}>
                Not Connected
              </Badge>
            </div>

            <div className="rounded bg-surface-container-low border border-outline-variant p-4 flex items-start gap-3">
              <Icon
                name="credit_card_off"
                className="text-title-lg text-on-surface-variant shrink-0 mt-0.5"
              />
              <div className="flex flex-col gap-1">
                <p className="font-title text-body-md font-semibold text-on-surface">
                  Online card processing is not enabled yet
                </p>
                <p className="font-body text-body-sm text-on-surface-variant">
                  No payment card details are collected or charged in this preview. Placing
                  an order creates a local demonstration confirmation only.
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
            totalLabel="Total"
            totalAmount={total}
            footerNote="Demo order only · No payment is processed and no backend order is created."
            action={
              <Button
                type="submit"
                variant="primary"
                size="lg"
                fullWidth
                disabled={isSubmitting}
              >
                <span>
                  {isSubmitting
                    ? 'Placing Demo Order...'
                    : `Place Demo Order · $${total.toFixed(2)}`}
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
