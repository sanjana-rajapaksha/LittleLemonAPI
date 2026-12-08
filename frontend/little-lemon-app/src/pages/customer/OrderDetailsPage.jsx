import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { OrderProgressStepper } from '../../components/domain'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { roundCurrency, useCart, useOrders } from '../../context'
import { MENU_ITEMS } from '../../data'

/**
 * Customer Order Details page displaying demonstration order status,
 * progress stepper, itemized receipt, delivery details, and Reorder Items action.
 */
export function OrderDetailsPage() {
  const { id } = useParams()
  const { getOrderById } = useOrders()
  const { addItem } = useCart()
  const [reorderedSummary, setReorderedSummary] = useState(null)

  const order = getOrderById(id)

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
              Order not found
            </h1>
            <p className="font-body text-body-md text-on-surface-variant">
              We could not find order{' '}
              <span className="font-mono text-mono-md text-on-surface">#{id}</span>.
              Session demonstration orders are kept in memory only and reset on page
              reload.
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

  const handleReorder = () => {
    let addedTotalCount = 0

    for (const orderItem of order.items) {
      const matchedDish = MENU_ITEMS.find(
        (menuItem) => menuItem.id === orderItem.menuItemId
      )
      if (!matchedDish) continue

      addItem(matchedDish, orderItem.quantity, {
        addons: orderItem.addons || [],
        note: orderItem.note || '',
      })
      addedTotalCount += orderItem.quantity
    }

    setReorderedSummary({
      count: addedTotalCount,
      orderCode: order.orderCode,
    })
  }

  const subtitle = order.driverName
    ? `${order.placedDetail} · Sample Driver: ${order.driverName} (Demo)`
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
            onClick={handleReorder}
            className="px-5 py-2.5"
          >
            <span>Reorder Items</span>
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
      <div className="flex flex-col gap-2">
        <OrderProgressStepper
          title="Delivery Progress (Demo Preview)"
          steps={order.progressSteps}
        />
        <p className="font-body text-body-sm text-on-surface-variant">
          Static demonstration milestones only — live kitchen and courier tracking is
          not connected yet.
        </p>
      </div>

      {/* Items & Delivery Address */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <Card
          as="section"
          radius="md"
          padding="md"
          className={`${order.deliveryAddress ? 'md:col-span-7' : 'md:col-span-12'} flex flex-col gap-4`}
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Items Ordered
          </h2>

          <ul className="divide-y divide-outline-variant">
            {order.items.map((item) => {
              const addonsText =
                item.addons && item.addons.length > 0
                  ? item.addons.map((addon) => addon.label).join(', ')
                  : ''
              const noteLine = [addonsText, item.note].filter(Boolean).join(' · ')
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
                    {noteLine ? (
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {noteLine}
                      </p>
                    ) : null}
                    <p className="font-mono text-mono-sm text-on-surface-variant tabular-nums">
                      ${Number(item.unitPrice).toFixed(2)} each
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-on-surface tabular-nums shrink-0">
                    ${lineTotal.toFixed(2)}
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
                ${Number(order.tax).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between font-title text-title-lg text-on-surface pt-2 border-t border-outline-variant">
              <span>Total</span>
              <span className="font-mono text-primary tabular-nums">
                ${Number(order.total).toFixed(2)}
              </span>
            </div>
          </div>
        </Card>

        {order.deliveryAddress ? (
          <Card
            as="aside"
            radius="md"
            padding="md"
            className="md:col-span-5 flex flex-col gap-4"
          >
            <h2 className="font-headline text-headline-md text-on-surface">
              Delivery Address
            </h2>
            <div className="flex flex-col gap-1 text-body-md text-on-surface-variant">
              <p className="font-title text-title-md text-on-surface">
                {order.deliveryAddress.recipient}
              </p>
              <p>{order.deliveryAddress.street}</p>
              {order.deliveryAddress.cityStateZip ? (
                <p>{order.deliveryAddress.cityStateZip}</p>
              ) : null}
              <p className="font-mono text-mono-md pt-1">
                {order.deliveryAddress.phone}
              </p>
            </div>
            {order.deliveryAddress.note ? (
              <div className="pt-3 border-t border-outline-variant">
                <p className="font-label text-label-md text-on-surface-variant">
                  Note
                </p>
                <p className="font-body text-body-sm text-on-surface">
                  {order.deliveryAddress.note}
                </p>
              </div>
            ) : null}
            <p className="font-body text-body-sm text-on-surface-variant pt-2 border-t border-outline-variant">
              Demonstration details only — not stored on the backend.
            </p>
          </Card>
        ) : null}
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
