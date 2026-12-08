import { useLocation, useParams } from 'react-router-dom'
import { Badge, Button, Card, Icon } from '../../components/ui'

/**
 * Customer Order Confirmation page (Phase 4.2.5 UI-First Demo Workflow).
 * Displays demonstration order confirmation details passed from CheckoutPage,
 * and handles direct visits or refreshes gracefully without inventing data.
 */
export function OrderConfirmationPage() {
  const { id } = useParams()
  const location = useLocation()

  const candidateOrder = location.state?.order
  const order =
    candidateOrder && String(candidateOrder.id) === String(id)
      ? candidateOrder
      : null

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
            Order confirmation unavailable
          </h1>
          <p className="font-body text-body-md text-on-surface-variant max-w-md">
            Confirmation details for reference{' '}
            <span className="font-mono text-mono-md text-on-surface">#{id}</span> are
            only held for the active checkout session and are not saved in Django yet.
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
      {/* Green Confirmation Banner (Stitch design) */}
      <section className="rounded-lg bg-success-container border border-success/30 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <span className="w-10 h-10 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
            <Icon name="check" className="text-title-lg" />
          </span>
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-md text-on-success-container">
              Demo Order #{order.id} Confirmed
            </h1>
            <p className="font-body text-body-md text-on-success-container">
              Confirmed on {order.date} · Demonstration preview only — no real Django
              order was created.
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
        <Card as="section" radius="md" padding="md" className="lg:col-span-7 flex flex-col gap-4">
          <h2 className="font-headline text-headline-md text-on-surface">
            Items Confirmed ({order.itemCount})
          </h2>

          <ul className="divide-y divide-outline-variant text-body-md">
            {order.items.map((item) => {
              const addonsText =
                item.addons && item.addons.length > 0
                  ? item.addons.map((addon) => addon.label).join(', ')
                  : ''
              const detailText = [addonsText, item.note].filter(Boolean).join(' · ')

              return (
                <li
                  key={item.id}
                  className="py-3.5 flex items-start justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-title text-title-md text-on-surface">
                      {item.quantity}x {item.title}
                    </p>
                    {detailText ? (
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {detailText}
                      </p>
                    ) : null}
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      ${Number(item.unitPrice).toFixed(2)} each
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                    ${Number(item.lineTotal).toFixed(2)}
                  </span>
                </li>
              )
            })}
          </ul>

          <div className="border-t border-outline-variant pt-4 flex flex-col gap-2 text-body-md">
            <div className="flex justify-between text-on-surface-variant">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">
                ${Number(order.subtotal).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-on-surface-variant">
              <span>Delivery Fee</span>
              <span className="font-mono tabular-nums">
                ${Number(order.deliveryFee).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-on-surface-variant">
              <span>Estimated Tax</span>
              <span className="font-mono tabular-nums">
                ${Number(order.estimatedTax).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between items-baseline pt-2 border-t border-outline-variant">
              <span className="font-title text-title-lg text-on-surface">Total</span>
              <span className="font-headline text-headline-md text-primary tabular-nums">
                ${Number(order.total).toFixed(2)}
              </span>
            </div>
          </div>
        </Card>

        <Card as="aside" radius="md" padding="md" className="lg:col-span-5 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-headline text-headline-md text-on-surface">
              Demo Summary
            </h2>
            <Badge variant="info" isStatus={false}>
              Demo Preview
            </Badge>
          </div>

          <div className="flex flex-col gap-3 text-body-md border-b border-outline-variant pb-4">
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Demo Reference</span>
              <span className="font-mono text-mono-md text-on-surface">
                #{order.id}
              </span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-on-surface-variant">Confirmation Date</span>
              <span className="text-on-surface">{order.date}</span>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-on-surface-variant uppercase tracking-wider">
              Delivery Preview (Not Saved to Backend)
            </span>
            <p className="font-title text-title-md text-on-surface">
              {order.delivery.fullName}
            </p>
            <p className="font-body text-body-md text-on-surface-variant">
              {order.delivery.streetAddress}
            </p>
            <p className="font-mono text-mono-md text-on-surface-variant">
              {order.delivery.phone}
            </p>
            {order.delivery.deliveryInstructions ? (
              <p className="font-body text-body-sm text-on-surface-variant pt-1">
                Note: {order.delivery.deliveryInstructions}
              </p>
            ) : null}
          </div>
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
