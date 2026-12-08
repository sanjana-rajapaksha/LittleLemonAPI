import { useMemo } from 'react'
import { KpiStrip } from '../../components/domain'
import { Badge, Button, Card, Icon, PageHeader } from '../../components/ui'
import { useDelivery } from '../../context'
import { DELIVERY_KPI_METRICS, DEMO_PROFILES } from '../../data'

function selectNextPriorityOrder(activeOrders) {
  if (!activeOrders || activeOrders.length === 0) {
    return null
  }

  return (
    activeOrders.find((order) => order.status === 'Out for Delivery') ||
    activeOrders.find((order) => order.status === 'Picked Up') ||
    activeOrders.find((order) => order.status === 'Ready at Kitchen') ||
    activeOrders[0]
  )
}

/**
 * Delivery Crew Dashboard page at `/delivery`.
 * Presents courier shift status, live KPI strip, and Next Priority Stop card
 * (or all-complete shift summary when all stops are delivered).
 */
export function DeliveryDashboardPage() {
  const { deliveryOrders, completedBaselineCount } = useDelivery()

  const activeOrders = useMemo(
    () => deliveryOrders.filter((order) => order.status !== 'Delivered'),
    [deliveryOrders]
  )

  const deliveredOrdersCount = useMemo(
    () => deliveryOrders.filter((order) => order.status === 'Delivered').length,
    [deliveryOrders]
  )

  const completedTodayCount = completedBaselineCount + deliveredOrdersCount
  const nextPriorityOrder = useMemo(() => selectNextPriorityOrder(activeOrders), [activeOrders])

  const kpiMetrics = useMemo(
    () =>
      DELIVERY_KPI_METRICS.map((metric) => {
        if (metric.key === 'active-dropoffs') {
          return {
            ...metric,
            value: String(activeOrders.length),
            caption: nextPriorityOrder ? metric.caption : 'All stops completed',
          }
        }

        if (metric.key === 'completed-today') {
          return {
            ...metric,
            value: String(completedTodayCount),
          }
        }

        return metric
      }),
    [activeOrders.length, completedTodayCount, nextPriorityOrder]
  )

  return (
    <div className="space-y-8">
      <PageHeader
        title="Delivery Dashboard"
        subtitle={DEMO_PROFILES.delivery.shiftSummary}
        actions={
          <Badge variant="success" size="lg" dot isStatus>
            Available for Dispatch
          </Badge>
        }
      />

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
            <span className="font-mono text-mono-md text-on-surface-variant">
              {nextPriorityOrder.distance} away · {nextPriorityOrder.etaText}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-outline-variant">
            <div>
              <p className="font-label text-label-md text-on-surface-variant">
                Customer &amp; Address
              </p>
              <p className="font-title text-title-md text-on-surface mt-0.5">
                {nextPriorityOrder.customerName}
              </p>
              <p className="font-body text-body-md text-on-surface-variant">
                {nextPriorityOrder.street}, {nextPriorityOrder.cityStateZip}
              </p>
            </div>

            <div>
              <p className="font-label text-label-md text-on-surface-variant">Handoff Note</p>
              <p className="font-body text-body-md text-on-surface mt-0.5">
                {nextPriorityOrder.handoffNote || 'No special delivery instructions.'}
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
              You have completed {completedTodayCount} deliveries on your shift today with zero active
              drop-offs remaining.
            </p>
          </div>
          <Button to="/delivery/orders" variant="outline" size="md">
            View Assigned Orders
          </Button>
        </Card>
      )}
    </div>
  )
}
