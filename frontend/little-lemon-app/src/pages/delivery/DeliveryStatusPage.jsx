import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  Icon,
  PageHeader,
  RadioStepCard,
} from '../../components/ui'
import { useDelivery } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

function DeliveryStatusForm({ order, onMarkDelivered }) {
  const isDelivered = Boolean(order.rawStatus)
  const [selectedStatus, setSelectedStatus] = useState(
    isDelivered ? 'delivered' : 'out_for_delivery'
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const submittingRef = useRef(false)

  const canSubmit = !isDelivered && selectedStatus === 'delivered' && !isSubmitting

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (!canSubmit || submittingRef.current) {
      return
    }

    setIsSubmitting(true)
    submittingRef.current = true
    setFeedback(null)

    try {
      await onMarkDelivered(order.id)
      setSelectedStatus('delivered')
      setFeedback({
        type: 'success',
        message: `Order ${order.orderCode} has been marked as Delivered.`,
      })
    } catch (err) {
      const responseData = err?.response?.data
      const message =
        responseData?.detail ||
        responseData?.message ||
        responseData?.status?.[0] ||
        `Unable to update status for ${order.orderCode}. Please try again.`
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setIsSubmitting(false)
      submittingRef.current = false
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
        title="Delivery Status Management"
        subtitle={
          <span>
            Confirm delivery completion for order{' '}
            <span className="font-mono text-on-surface">{order.orderCode}</span>.
          </span>
        }
      />

      {feedback?.message ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error-container text-error'
              : 'border-success/20 bg-success-container text-on-success-container'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              name={feedback.type === 'error' ? 'error' : 'check_circle'}
              className={`text-title-md shrink-0 ${
                feedback.type === 'error' ? 'text-error' : 'text-success'
              }`}
            />
            <span className="font-body text-body-md">{feedback.message}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {feedback.type === 'success' ? (
              <Link
                to={`/delivery/orders/${order.id}`}
                className="font-label text-label-md text-on-success-container underline hover:opacity-80"
              >
                View Order Details
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-surface-container-lowest/60 transition-colors cursor-pointer"
            >
              <Icon name="close" className="text-title-md" />
            </button>
          </div>
        </div>
      ) : null}

      <Card as="form" padding="lg" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Order Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
          <div className="min-w-0">
            <h2 className="font-title text-title-lg text-on-surface">
              {order.deliveryAddress?.recipient || order.customerName}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {order.address || 'No delivery address recorded'}
            </p>
            <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
              {order.date} · {formatCurrency(order.total)}
            </p>
          </div>
          <Badge variant={order.statusVariant || 'info'} size="md" dot={false} isStatus>
            {order.status}
          </Badge>
        </div>

        {order.deliveryAddress?.note ? (
          <div className="rounded bg-surface-container-low border border-outline-variant px-4 py-3">
            <p className="font-label text-label-md text-on-surface-variant">
              Customer Delivery Instructions
            </p>
            <p className="font-body text-body-sm text-on-surface mt-0.5">
              {order.deliveryAddress.note}
            </p>
          </div>
        ) : null}

        {isDelivered ? (
          <div className="rounded bg-success-container border border-success/20 px-4 py-3 flex items-center gap-2.5 text-on-success-container">
            <Icon name="check_circle" className="text-title-md text-success shrink-0" />
            <span className="font-body text-body-sm">
              This order has been marked as Delivered and can no longer be changed back to active.
            </span>
          </div>
        ) : null}

        {/* Backend-Supported Status Steps */}
        <fieldset className="flex flex-col gap-3">
          <legend className="font-label text-label-lg text-on-surface mb-2">
            Delivery Status
          </legend>

          <RadioStepCard
            id={`status-${order.id}-active`}
            name="delivery-status"
            value="out_for_delivery"
            checked={!isDelivered && selectedStatus === 'out_for_delivery'}
            completed={isDelivered}
            disabled={isDelivered || isSubmitting}
            title="Out for Delivery"
            description="Assigned to your account and currently active"
            meta={isDelivered ? 'Completed' : 'Current'}
            metaTone={isDelivered ? 'muted' : 'primary'}
            onChange={() => {
              if (!isDelivered) {
                setSelectedStatus('out_for_delivery')
              }
            }}
            className={isDelivered ? 'opacity-60 cursor-not-allowed' : ''}
          />

          <RadioStepCard
            id={`status-${order.id}-delivered`}
            name="delivery-status"
            value="delivered"
            checked={isDelivered || selectedStatus === 'delivered'}
            completed={isDelivered}
            disabled={isDelivered || isSubmitting}
            title="Delivered"
            description="Order handed off to the customer and completed"
            meta={isDelivered ? 'Completed' : 'Select to complete'}
            metaTone={isDelivered ? 'primary' : 'muted'}
            onChange={() => {
              if (!isDelivered) {
                setSelectedStatus('delivered')
              }
            }}
          />
        </fieldset>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button to="/delivery/orders" variant="outline" size="md">
            Back to Orders
          </Button>
          {!isDelivered ? (
            <Button type="submit" variant="primary" size="md" disabled={!canSubmit}>
              {isSubmitting ? 'Marking Delivered...' : 'Mark as Delivered'}
            </Button>
          ) : null}
        </div>
      </Card>
    </div>
  )
}

/**
 * Delivery Status Management page at `/delivery/status/:id`.
 * Loads the assigned order from DeliveryContext or GET /api/orders/:id and
 * lets delivery crew mark an active order as delivered via PATCH /api/orders/:id.
 */
export function DeliveryStatusPage() {
  const { id } = useParams()
  const { getDeliveryOrderById, fetchDeliveryOrderById, markOrderDelivered } = useDelivery()

  const cachedOrder = getDeliveryOrderById(id)
  const [fetchState, setFetchState] = useState({
    orderId: null,
    order: null,
    error: '',
    done: false,
  })

  useEffect(() => {
    if (cachedOrder) {
      return
    }

    let isMounted = true

    const loadOrder = async () => {
      try {
        const orderData = await fetchDeliveryOrderById(id)
        if (!isMounted) return
        setFetchState({
          orderId: String(id),
          order: orderData,
          error: '',
          done: true,
        })
      } catch (err) {
        if (!isMounted) return
        setFetchState({
          orderId: String(id),
          order: null,
          error:
            err?.response?.status === 404
              ? ''
              : 'Unable to load delivery order right now. Please try again.',
          done: true,
        })
      }
    }

    loadOrder()

    return () => {
      isMounted = false
    }
  }, [id, cachedOrder, fetchDeliveryOrderById])

  const matchesCurrentId = fetchState.orderId === String(id)
  const order = cachedOrder || (matchesCurrentId ? fetchState.order : null)
  const error = matchesCurrentId ? fetchState.error : ''
  const showLoading = !cachedOrder && (!matchesCurrentId || !fetchState.done)

  const handleMarkDelivered = async (orderId) => {
    const updated = await markOrderDelivered(orderId)
    if (updated) {
      setFetchState({
        orderId: String(orderId),
        order: updated,
        error: '',
        done: true,
      })
    }
    return updated
  }

  if (showLoading) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
          title="Delivery Status Management"
        />

        <Card padding="lg" className="flex flex-col items-start gap-2">
          <h2 className="font-title text-title-md text-on-surface">
            Loading delivery order…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching details for order #{id}.
          </p>
        </Card>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
          title="Delivery Status Management"
        />

        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-4 py-12"
        >
          <Icon name="local_shipping" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">
              {error ? 'Could not load delivery order' : 'Delivery order not found'}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {error ||
                `No assigned delivery matching "#${id}" was found for your account.`}
            </p>
          </div>
          <Button to="/delivery/orders" variant="primary" size="md">
            Back to Assigned Orders
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <DeliveryStatusForm
      key={order.id}
      order={order}
      onMarkDelivered={handleMarkDelivered}
    />
  )
}
