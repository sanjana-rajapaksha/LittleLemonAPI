import { useEffect, useState } from 'react'
import { useLocation, useParams } from 'react-router-dom'
import { Badge, Button, Card, Icon } from '../../components/ui'
import { useOrders } from '../../context'
import { formatLKR } from '../../utils/currency'

/**
 * Customer Order Confirmation page displaying the confirmed Django order
 * returned by POST /api/orders, with direct fetch fallback on page refresh.
 */
export function OrderConfirmationPage() {
  const { id } = useParams()
  const location = useLocation()
  const { fetchOrderById } = useOrders()

  const stateOrder =
    location.state?.order && String(location.state.order.id) === String(id)
      ? location.state.order
      : null

  const [fetchedOrder, setFetchedOrder] = useState(null)
  const [isLoading, setIsLoading] = useState(!stateOrder)
  const [error, setError] = useState('')

  useEffect(() => {
    if (stateOrder) {
      return
    }

    let isMounted = true

    const loadOrder = async () => {
      setIsLoading(true)
      setError('')
      try {
        const fetched = await fetchOrderById(id)
        if (!isMounted) return
        setFetchedOrder(fetched)
      } catch (err) {
        if (!isMounted) return
        setFetchedOrder(null)
        setError(
          err?.response?.status === 404
            ? ''
            : 'Unable to load order confirmation right now.'
        )
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadOrder()
    return () => {
      isMounted = false
    }
  }, [id, stateOrder, fetchOrderById])

  const order = stateOrder || (fetchedOrder && String(fetchedOrder.id) === String(id) ? fetchedOrder : null)
  const showLoading = !stateOrder && isLoading

  if (showLoading) {
    return (
      <Card
        padding="lg"
        className="flex flex-col items-center text-center gap-3 py-12 max-w-xl mx-auto w-full"
      >
        <h1 className="font-headline text-headline-lg text-on-surface">
          Loading order confirmation…
        </h1>
        <p className="font-body text-body-md text-on-surface-variant">
          Retrieving order #{id} from Little Lemon.
        </p>
      </Card>
    )
  }

  if (!order) {
    return (
      <Card
        padding="lg"
        className="flex flex-col items-center text-center gap-5 py-12 max-w-xl mx-auto w-full"
      >
        <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center">
          <Icon name="receipt_long" className="text-headline-md" />
        </span>
        <div className="flex flex-col gap-2">
          <h1 className="font-headline text-headline-lg text-on-surface">
            {error ? 'Could not load confirmation' : 'Order confirmation unavailable'}
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            {error || (
              <>
                We could not find order{' '}
                <span className="font-mono text-mono-md text-on-surface">#{id}</span>{' '}
                for your account.
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button to="/orders" variant="primary" size="md">
            <span>View Order History</span>
          </Button>
          <Button to="/menu" variant="secondary" size="md">
            <span>Return to Menu</span>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Green Confirmation Banner */}
      <section className="rounded-lg bg-success-container border border-success/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="w-10 h-10 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
            <Icon name="check" className="text-title-lg" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-on-success-container">
              Order #{order.id} Confirmed
            </h1>
            <p className="font-body text-body-md text-on-success-container">
              Placed on {order.date} · Your order has been received by the Little Lemon
              kitchen.
            </p>
          </div>
        </div>
        <Button
          to={`/orders/${order.id}`}
          variant="success"
          size="md"
          className="shrink-0 self-start sm:self-auto"
        >
          <span>Track Order</span>
        </Button>
      </section>

      {/* Ordered Items & Confirmation Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <Card
          as="section"
          radius="md"
          padding="md"
          className="lg:col-span-7 flex flex-col gap-4"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Items Confirmed ({order.itemCount})
          </h2>

          <ul className="divide-y divide-outline-variant text-body-md">
            {order.items.map((item) => (
              <li
                key={item.id}
                className="py-3.5 flex items-start justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-title text-title-md text-on-surface">
                    {item.quantity}x {item.title}
                  </p>
                  <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                    {formatLKR(item.unitPrice)} each
                  </p>
                </div>
                <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                  {formatLKR(item.lineTotal)}
                </span>
              </li>
            ))}
          </ul>

          <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-body-md">
            <div className="flex justify-between text-on-surface-variant">
              <span>Items Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatLKR(order.subtotal)}
              </span>
            </div>
            {order.deliveryFee > 0 ? (
              <div className="flex justify-between text-on-surface-variant">
                <span>Delivery Fee</span>
                <span className="font-mono tabular-nums">
                  {formatLKR(order.deliveryFee)}
                </span>
              </div>
            ) : null}
            <div className="flex justify-between items-baseline pt-2 border-t border-outline-variant">
              <span className="font-title text-title-lg text-on-surface">Total</span>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                {formatLKR(order.total)}
              </span>
            </div>
          </div>
        </Card>

        <Card
          as="aside"
          radius="md"
          padding="md"
          className="lg:col-span-5 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-on-surface">
              Order Summary
            </h2>
            <Badge variant={order.statusVariant} dot>
              {order.status}
            </Badge>
          </div>

          <div className="flex flex-col gap-3 text-body-md border-b border-outline-variant pb-4">
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Order Reference</span>
              <span className="font-mono text-mono-md text-on-surface">
                #{order.id}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Order Date</span>
              <span className="text-on-surface">{order.date}</span>
            </div>
            {order.driverName ? (
              <div className="flex justify-between gap-3">
                <span className="text-on-surface-variant">Delivery Crew</span>
                <span className="text-on-surface">{order.driverName}</span>
              </div>
            ) : null}
          </div>

          {order.deliveryAddress ? (
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
                Delivery Details
              </span>
              {order.deliveryAddress.recipient ? (
                <p className="font-title text-title-md text-on-surface">
                  {order.deliveryAddress.recipient}
                </p>
              ) : null}
              {order.deliveryAddress.street ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  {order.deliveryAddress.street}
                </p>
              ) : null}
              {order.deliveryAddress.addressLine2 ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  {order.deliveryAddress.addressLine2}
                </p>
              ) : null}
              {order.deliveryAddress.cityStateZip ? (
                <p className="font-body text-body-md text-on-surface-variant">
                  {order.deliveryAddress.cityStateZip}
                </p>
              ) : null}
              {order.deliveryAddress.phone ? (
                <p className="font-mono text-mono-md text-on-surface-variant">
                  {order.deliveryAddress.phone}
                </p>
              ) : null}
              {order.deliveryAddress.note ? (
                <p className="font-body text-body-sm text-on-surface-variant pt-1">
                  Note: {order.deliveryAddress.note}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              You can check live order status updates anytime from your Order History.
            </p>
          )}
        </Card>
      </div>

      {/* Navigation Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Button to={`/orders/${order.id}`} variant="primary" size="md">
          <span>Track Order</span>
        </Button>
        <Button to="/orders" variant="secondary" size="md">
          <span>View Order History</span>
        </Button>
        <Button to="/menu" variant="outline" size="md">
          <span>Return to Menu</span>
        </Button>
      </div>
    </div>
  )
}

export default OrderConfirmationPage
