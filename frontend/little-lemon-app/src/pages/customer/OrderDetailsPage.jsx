import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { OrderProgressStepper } from '../../components/domain'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { roundCurrency, useCart, useOrders } from '../../context'
import { formatLKR } from '../../utils/currency'

/**
 * Customer Order Details page displaying real Django order status,
 * progress stepper, itemized receipt, and Reorder Items action.
 */
export function OrderDetailsPage() {
  const { id } = useParams()
  const { getOrderById, fetchOrderById } = useOrders()
  const { addItem } = useCart()

  const cachedOrder = getOrderById(id)
  const [order, setOrder] = useState(cachedOrder)
  const [isLoading, setIsLoading] = useState(!cachedOrder)
  const [error, setError] = useState('')
  const [isReordering, setIsReordering] = useState(false)
  const [reorderedSummary, setReorderedSummary] = useState(null)

  useEffect(() => {
    let isMounted = true

    const loadOrder = async () => {
      if (!cachedOrder) {
        setIsLoading(true)
      }
      setError('')
      try {
        const fetched = await fetchOrderById(id)
        if (!isMounted) return
        setOrder(fetched)
      } catch (err) {
        if (!isMounted) return
        setOrder(null)
        setError(
          err?.response?.status === 404
            ? ''
            : 'Unable to load order details right now. Please try again.'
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
  }, [id, fetchOrderById]) // eslint-disable-line react-hooks/exhaustive-deps

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline self-start"
        >
          <Icon name="arrow_back" className="text-title-md" />
          <span>Back to Order History</span>
        </Link>

        <Card padding="lg" className="flex flex-col items-start gap-2 max-w-xl">
          <h1 className="font-headline text-headline-lg text-on-surface">
            Loading order…
          </h1>
          <p className="font-body text-body-md text-on-surface-variant">
            Fetching details for order #{id}.
          </p>
        </Card>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="flex flex-col gap-6">
        <Link
          to="/orders"
          className="inline-flex items-center gap-1.5 font-label text-label-lg text-primary hover:underline self-start"
        >
          <Icon name="arrow_back" className="text-title-md" />
          <span>Back to Order History</span>
        </Link>

        <Card padding="lg" className="flex flex-col items-start gap-4 max-w-xl">
          <div className="flex flex-col gap-1.5">
            <h1 className="font-headline text-headline-lg text-on-surface">
              {error ? 'Could not load order' : 'Order not found'}
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              {error || (
                <>
                  We could not find order{' '}
                  <span className="font-mono text-mono-md text-on-surface">#{id}</span>{' '}
                  in your account&apos;s order history.
                </>
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button to="/orders" variant="primary" size="md">
              <span>View Order History</span>
            </Button>
            <Button to="/menu" variant="secondary" size="md">
              <span>Return to Menu</span>
            </Button>
          </div>
        </Card>
      </div>
    )
  }

  const handleReorder = async () => {
    if (isReordering || !order.items.length) return
    setIsReordering(true)
    setReorderedSummary(null)

    let addedTotalCount = 0

    try {
      for (const orderItem of order.items) {
        const dishPayload = orderItem.menuItem || {
          id: orderItem.menuItemId,
          title: orderItem.title,
          price: orderItem.unitPrice,
          image: orderItem.image || '',
        }

        await addItem(dishPayload, orderItem.quantity)
        addedTotalCount += orderItem.quantity
      }

      setReorderedSummary({
        count: addedTotalCount,
        orderCode: order.orderCode,
      })
    } catch {
      // CartContext surfaces error state
    } finally {
      setIsReordering(false)
    }
  }

  const subtitle = order.driverName
    ? `${order.placedDetail} · Assigned Delivery Crew: ${order.driverName}`
    : order.placedDetail

  return (
    <>
      <PageHeader
        backLink={{ label: 'Back to Order History', to: '/orders' }}
        title={order.orderCode}
        titleMono
        badge={
          <Badge variant={order.statusVariant} dot>
            {order.status}
          </Badge>
        }
        subtitle={subtitle}
        actions={
          <Button
            variant="secondary"
            size="md"
            leftIcon="replay"
            disabled={isReordering || order.items.length === 0}
            onClick={handleReorder}
            className="px-5 py-2.5"
          >
            <span>{isReordering ? 'Adding to Cart...' : 'Reorder Items'}</span>
          </Button>
        }
      />

      {reorderedSummary ? (
        <div
          role="status"
          className="rounded bg-success-container border border-success/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <span className="font-body text-body-md text-on-success-container">
            Added {reorderedSummary.count}{' '}
            {reorderedSummary.count === 1 ? 'item' : 'items'} from{' '}
            {reorderedSummary.orderCode} to your cart.
          </span>
          <Link
            to="/cart"
            className="font-label text-label-lg text-on-success-container underline hover:opacity-80 shrink-0"
          >
            View Cart
          </Link>
        </div>
      ) : null}

      {/* Progress Stepper */}
      <OrderProgressStepper title="Order Progress" steps={order.progressSteps} />

      {/* Items & Order Info */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <Card
          as="section"
          radius="md"
          padding="md"
          className="md:col-span-8 flex flex-col gap-4"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Items Ordered
          </h2>

          <ul className="divide-y divide-outline-variant">
            {order.items.map((item) => {
              const lineTotal = roundCurrency(
                item.lineTotal ?? item.unitPrice * item.quantity
              )

              return (
                <li
                  key={item.id}
                  className="py-3.5 flex justify-between items-start gap-4"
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
                    {formatLKR(lineTotal)}
                  </span>
                </li>
              )
            })}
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
            <div className="flex justify-between font-title text-title-lg text-on-surface pt-2 border-t border-outline-variant">
              <span>Total</span>
              <span className="font-mono text-primary tabular-nums">
                {formatLKR(order.total)}
              </span>
            </div>
          </div>
        </Card>

        <Card
          as="aside"
          radius="md"
          padding="md"
          className="md:col-span-4 flex flex-col gap-4"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Order Details
          </h2>
          <div className="flex flex-col gap-3 text-body-md">
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Order ID</span>
              <span className="font-mono text-mono-md text-on-surface">
                {order.orderCode}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Date</span>
              <span className="text-on-surface">{order.date}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Status</span>
              <span className="text-on-surface">{order.status}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Delivery Crew</span>
              <span className="text-on-surface">
                {order.driverName || 'Unassigned'}
              </span>
            </div>
          </div>

          {order.deliveryAddress ? (
            <div className="pt-4 border-t border-outline-variant flex flex-col gap-1 text-body-md text-on-surface-variant">
              <span className="font-label text-label-md uppercase tracking-wider pb-1">
                Delivery Address
              </span>
              {order.deliveryAddress.recipient ? (
                <p className="font-title text-title-md text-on-surface">
                  {order.deliveryAddress.recipient}
                </p>
              ) : null}
              {order.deliveryAddress.street ? (
                <p>{order.deliveryAddress.street}</p>
              ) : null}
              {order.deliveryAddress.addressLine2 ? (
                <p>{order.deliveryAddress.addressLine2}</p>
              ) : null}
              {order.deliveryAddress.cityStateZip ? (
                <p>{order.deliveryAddress.cityStateZip}</p>
              ) : null}
              {order.deliveryAddress.phone ? (
                <p className="font-mono text-mono-md pt-1">
                  {order.deliveryAddress.phone}
                </p>
              ) : null}
              {order.deliveryAddress.note ? (
                <p className="font-body text-body-sm pt-2 border-t border-outline-variant mt-2">
                  Note: {order.deliveryAddress.note}
                </p>
              ) : null}
            </div>
          ) : null}
        </Card>
      </div>

      {/* Footer Navigation Links */}
      <div className="flex flex-wrap items-center gap-3 pt-2">
        <Button to="/orders" variant="secondary" size="md">
          <span>Back to Order History</span>
        </Button>
        <Button to="/menu" variant="outline" size="md">
          <span>Return to Menu</span>
        </Button>
      </div>
    </>
  )
}

export default OrderDetailsPage
