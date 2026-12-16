import { useMemo } from 'react'
import { KpiStrip } from '../../components/domain'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { useAuth, useDelivery } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

/**
 * Delivery Crew Dashboard page at `/delivery`.
 * Computes real route metrics from Django orders assigned to the authenticated
 * delivery crew member and highlights the next active delivery stop.
 */
export function DeliveryDashboardPage() {
  const { user } = useAuth()
  const { deliveryOrders, isLoading, error, refreshDeliveryOrders } = useDelivery()

  const activeOrders = useMemo(
    () => deliveryOrders.filter((order) => !order.rawStatus),
    [deliveryOrders]
  )

  const completedOrders = useMemo(
    () => deliveryOrders.filter((order) => Boolean(order.rawStatus)),
    [deliveryOrders]
  )

  const nextPriorityOrder = useMemo(() => {
    if (activeOrders.length === 0) return null
    return activeOrders[0]
  }, [activeOrders])

  const kpiMetrics = useMemo(
    () => [
      {
        key: 'active-dropoffs',
        label: 'Active Drop-offs',
        value: String(activeOrders.length),
        valueTone: 'primary',
        caption: nextPriorityOrder
          ? `Next stop: ${nextPriorityOrder.orderCode}`
          : 'No active drop-offs',
        captionTone: activeOrders.length > 0 ? 'info' : 'default',
        icon: 'local_shipping',
      },
      {
        key: 'completed-deliveries',
        label: 'Completed Deliveries',
        value: String(completedOrders.length),
        caption:
          completedOrders.length > 0
            ? 'Marked as delivered'
            : 'No completed deliveries yet',
        captionTone: completedOrders.length > 0 ? 'success' : 'default',
        icon: 'task_alt',
      },
      {
        key: 'total-assigned',
        label: 'Total Assigned',
        value: String(deliveryOrders.length),
        caption: 'Orders assigned to your account',
        captionTone: 'default',
        icon: 'receipt_long',
      },
    ],
    [activeOrders.length, completedOrders.length, deliveryOrders.length, nextPriorityOrder]
  )

  const showInitialLoading = isLoading && deliveryOrders.length === 0

  return (
    <div className="space-y-8">
      <PageHeader
        title="Delivery Dashboard"
        subtitle={`Signed in as ${user?.displayName || user?.username || 'Delivery Crew'} · Live assigned deliveries.`}
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isLoading}
              onClick={refreshDeliveryOrders}
              leftIcon={<Icon name="refresh" className="text-title-md" />}
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Badge
              variant={activeOrders.length > 0 ? 'info' : 'success'}
              size="lg"
              dot
              isStatus
            >
              {activeOrders.length > 0 ? 'On Active Route' : 'Available for Dispatch'}
            </Badge>
          </div>
        }
      />

      {error ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load assigned deliveries
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">{error}</p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={refreshDeliveryOrders}>
            Retry
          </Button>
        </Card>
      ) : showInitialLoading ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading delivery dashboard…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching orders assigned to your account from Little Lemon.
          </p>
        </Card>
      ) : (
        <>
          <section aria-label="Delivery Shift Metrics">
            <KpiStrip metrics={kpiMetrics} columns={3} />
          </section>

          {nextPriorityOrder ? (
            <Card
              as="section"
              highlighted
              padding="none"
              aria-label="Next Priority Stop"
              className="p-6 flex flex-col gap-5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono text-title-lg font-semibold text-on-surface">
                    {nextPriorityOrder.orderCode}
                  </span>
                  <Badge
                    variant={nextPriorityOrder.statusVariant || 'info'}
                    size="md"
                    dot={false}
                    isStatus
                  >
                    {nextPriorityOrder.status}
                  </Badge>
                </div>
                <span className="font-mono text-mono-md text-on-surface-variant tabular-nums">
                  {nextPriorityOrder.date} · {formatCurrency(nextPriorityOrder.total)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-outline-variant">
                <div>
                  <p className="font-label text-label-md text-on-surface-variant">
                    Customer &amp; Address
                  </p>
                  <p className="font-title text-title-md text-on-surface mt-0.5">
                    {nextPriorityOrder.deliveryAddress?.recipient ||
                      nextPriorityOrder.customerName}
                  </p>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {nextPriorityOrder.address || 'No delivery address recorded'}
                  </p>
                  {nextPriorityOrder.deliveryAddress?.phone ? (
                    <p className="font-mono text-mono-sm text-on-surface-variant mt-1">
                      {nextPriorityOrder.deliveryAddress.phone}
                    </p>
                  ) : null}
                </div>

                <div>
                  <p className="font-label text-label-md text-on-surface-variant">
                    Delivery Instructions
                  </p>
                  <p className="font-body text-body-md text-on-surface mt-0.5">
                    {nextPriorityOrder.deliveryAddress?.note ||
                      'No special delivery instructions.'}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant mt-2">
                    {nextPriorityOrder.itemCount}{' '}
                    {nextPriorityOrder.itemCount === 1 ? 'item' : 'items'}:{' '}
                    {nextPriorityOrder.itemsSummary}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  to={`/delivery/status/${nextPriorityOrder.id}`}
                  variant="primary"
                  size="md"
                  leftIcon={<Icon name="check_circle" className="text-title-md" />}
                >
                  Update Delivery Status
                </Button>
                <Button
                  to={`/delivery/orders/${nextPriorityOrder.id}`}
                  variant="outline"
                  size="md"
                >
                  View Order Details
                </Button>
              </div>
            </Card>
          ) : deliveryOrders.length === 0 ? (
            <Card
              as="section"
              padding="lg"
              aria-label="No Assigned Deliveries"
              className="flex flex-col items-center justify-center text-center gap-4 py-12"
            >
              <Icon name="local_shipping" className="text-3xl text-on-surface-variant" />
              <div className="space-y-1">
                <h2 className="font-title text-title-lg text-on-surface">
                  No deliveries assigned yet
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  Orders assigned to you by a restaurant manager will appear here automatically.
                </p>
              </div>
              <Button to="/delivery/orders" variant="outline" size="md">
                View Assigned Orders
              </Button>
            </Card>
          ) : (
            <Card
              as="section"
              padding="lg"
              aria-label="Shift Completion Summary"
              className="flex flex-col items-center justify-center text-center gap-4 py-12"
            >
              <Icon name="check_circle" className="text-3xl text-success" />
              <div className="space-y-1">
                <h2 className="font-title text-title-lg text-on-surface">
                  All assigned deliveries completed
                </h2>
                <p className="font-body text-body-md text-on-surface-variant">
                  You have completed {completedOrders.length}{' '}
                  {completedOrders.length === 1 ? 'delivery' : 'deliveries'} with zero active
                  drop-offs remaining.
                </p>
              </div>
              <Button to="/delivery/orders" variant="outline" size="md">
                View Completed Orders
              </Button>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
