import { useParams } from 'react-router-dom'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { useDelivery } from '../../context'

/**
 * Delivery Order Details page at `/delivery/orders/:id`.
 * Displays drop-off address, delivery note, click-to-call link,
 * package checklist, payment status, and a clean not-found fallback.
 */
export function DeliveryOrderDetailsPage() {
  const { id } = useParams()
  const { getDeliveryOrderById } = useDelivery()

  const order = getDeliveryOrderById(id)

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
            <h2 className="font-title text-title-lg text-on-surface">Delivery order not found</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              No assigned delivery matching &ldquo;{id}&rdquo; was found on your route.
            </p>
          </div>
          <Button to="/delivery/orders" variant="primary" size="md">
            Back to Assigned Orders
          </Button>
        </Card>
      </div>
    )
  }

  const packageItems = order.packageItems || []
  const totalItemsCount = order.itemCount ?? packageItems.length
  const itemsHeadingLabel = totalItemsCount === 1 ? '1 Item' : `${totalItemsCount} Items`

  return (
    <div className="space-y-8">
      <PageHeader
        backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
        title={order.orderCode}
        titleMono
        badge={
          <Badge variant={order.statusVariant || 'info'} size="md" dot={false} isStatus>
            {order.status}
          </Badge>
        }
        actions={
          <Button to={`/delivery/status/${order.id}`} variant="primary" size="md">
            Update Status
          </Button>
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
          <h2 id="dropoff-location-heading" className="font-headline text-headline-md text-on-surface">
            Drop-off Location
          </h2>

          <div className="flex flex-col gap-1">
            <p className="font-title text-title-lg text-on-surface">{order.customerName}</p>
            <p className="font-body text-body-md text-on-surface-variant">{order.street}</p>
            {order.cityStateZip ? (
              <p className="font-body text-body-md text-on-surface-variant">
                {order.cityStateZip}
              </p>
            ) : null}
          </div>

          <div className="p-3.5 rounded bg-surface-container-low border border-outline-variant">
            <p className="font-label text-label-md text-on-surface-variant">Delivery Note</p>
            <p className="font-body text-body-md text-on-surface mt-0.5">
              {order.handoffNote || 'No special delivery instructions.'}
            </p>
          </div>

          {order.telHref ? (
            <div className="flex items-center gap-3 pt-2 mt-auto">
              <Button
                href={order.telHref}
                variant="outline"
                size="md"
                leftIcon={<Icon name="call" className="text-title-md text-primary" />}
              >
                Call Customer
              </Button>
            </div>
          ) : null}
        </Card>

        {/* Package Checklist Card */}
        <Card
          as="section"
          padding="none"
          aria-labelledby="package-checklist-heading"
          className="md:col-span-6 p-6 flex flex-col gap-4"
        >
          <h2
            id="package-checklist-heading"
            className="font-headline text-headline-md text-on-surface"
          >
            {`Package Checklist (${itemsHeadingLabel})`}
          </h2>

          {packageItems.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant">
              No package item breakdown listed.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {packageItems.map((item) => (
                <li
                  key={item.id}
                  className="py-3 first:pt-0 flex items-center justify-between gap-3"
                >
                  <span className="font-body text-body-md text-on-surface">{item.label}</span>
                  <span className="font-label text-label-md text-success shrink-0">
                    {item.status}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {order.paymentStatus ? (
            <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3 text-body-md mt-auto">
              <span className="text-on-surface-variant">Payment Status</span>
              <span className="font-label text-label-lg text-success text-right">
                {order.paymentStatus}
              </span>
            </div>
          ) : null}
        </Card>
      </div>
    </div>
  )
}
