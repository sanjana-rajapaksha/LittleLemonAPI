import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { roundCurrency, useDelivery } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

function buildTelHref(phone) {
  if (!phone) return ''
  const cleaned = String(phone).replace(/[^\d+]/g, '')
  return cleaned ? `tel:${cleaned}` : ''
}

/**
 * Delivery Order Details page at `/delivery/orders/:id`.
 * Resolves the order from DeliveryContext or fetches directly from GET /api/orders/:id
 * on refresh/direct URL navigation, displaying real drop-off info, phone link,
 * delivery instructions, order items, and total.
 */
export function DeliveryOrderDetailsPage() {
  const { id } = useParams()
  const { getDeliveryOrderById, fetchDeliveryOrderById } = useDelivery()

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
              : 'Unable to load delivery order details right now. Please try again.',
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

  if (showLoading) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
          title="Delivery Order Details"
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
          title="Delivery Order Details"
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

  const orderItems = order.items || []
  const totalItemsCount = order.itemCount ?? orderItems.reduce((sum, item) => sum + item.quantity, 0)
  const itemsHeadingLabel = totalItemsCount === 1 ? '1 Item' : `${totalItemsCount} Items`
  const phone = order.deliveryAddress?.phone || ''
  const telHref = buildTelHref(phone)
  const isDelivered = Boolean(order.rawStatus)

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
        title={order.orderCode}
        titleMono
        subtitle={order.placedDetail}
        badge={
          <Badge variant={order.statusVariant || 'info'} size="md" dot={false} isStatus>
            {order.status}
          </Badge>
        }
        actions={
          !isDelivered ? (
            <Button to={`/delivery/status/${order.id}`} variant="primary" size="md">
              Update Status
            </Button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
        {/* Drop-off Location Card */}
        <Card
          as="section"
          padding="none"
          aria-labelledby="dropoff-location-heading"
          className="md:col-span-6 p-6 flex flex-col gap-4"
        >
          <h2
            id="dropoff-location-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            Drop-off Location
          </h2>

          <div className="flex flex-col gap-1">
            <p className="font-title text-title-lg text-on-surface">
              {order.deliveryAddress?.recipient || order.customerName}
            </p>
            {order.deliveryAddress?.street ? (
              <p className="font-body text-body-md text-on-surface-variant">
                {order.deliveryAddress.street}
              </p>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">
                No delivery address recorded
              </p>
            )}
            {order.deliveryAddress?.addressLine2 ? (
              <p className="font-body text-body-md text-on-surface-variant">
                {order.deliveryAddress.addressLine2}
              </p>
            ) : null}
            {order.deliveryAddress?.cityStateZip ? (
              <p className="font-body text-body-md text-on-surface-variant">
                {order.deliveryAddress.cityStateZip}
              </p>
            ) : null}
            {phone ? (
              <p className="font-mono text-mono-md text-on-surface-variant pt-1">
                {phone}
              </p>
            ) : null}
          </div>

          <div className="p-3.5 rounded bg-surface-container-low border border-outline-variant">
            <p className="font-label text-label-md text-on-surface-variant">
              Delivery Instructions
            </p>
            <p className="font-body text-body-md text-on-surface mt-0.5">
              {order.deliveryAddress?.note || 'No special delivery instructions.'}
            </p>
          </div>

          {telHref ? (
            <div className="flex items-center gap-3 pt-2 mt-auto">
              <Button
                href={telHref}
                variant="outline"
                size="md"
                leftIcon={<Icon name="call" className="text-title-md text-primary" />}
              >
                Call Customer
              </Button>
            </div>
          ) : null}
        </Card>

        {/* Order Items Card */}
        <Card
          as="section"
          padding="none"
          aria-labelledby="order-items-heading"
          className="md:col-span-6 p-6 flex flex-col gap-4"
        >
          <h2
            id="order-items-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            {`Order Items (${itemsHeadingLabel})`}
          </h2>

          {orderItems.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No items listed for this order.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {orderItems.map((item) => {
                const lineTotal = roundCurrency(
                  item.lineTotal ?? item.unitPrice * item.quantity
                )
                return (
                  <li
                    key={item.id}
                    className="py-3 first:pt-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="font-body text-body-md font-medium text-on-surface">
                        {item.quantity}x {item.title}
                      </p>
                      <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                        {formatCurrency(item.unitPrice)} each
                      </p>
                    </div>
                    <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                      {formatCurrency(lineTotal)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}

          <div className="pt-3 border-t border-outline-variant flex flex-col gap-2 text-body-md mt-auto">
            {order.date ? (
              <div className="flex items-center justify-between gap-3 text-on-surface-variant">
                <span>Order Date</span>
                <span>{order.date}</span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="font-title text-title-md text-on-surface">Total</span>
              <span className="font-mono text-title-md font-semibold text-primary tabular-nums">
                {formatCurrency(order.total)}
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}
