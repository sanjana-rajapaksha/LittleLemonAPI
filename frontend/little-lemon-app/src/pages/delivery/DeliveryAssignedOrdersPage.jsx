import { useMemo, useState } from 'react'
import { Badge, Button, Card, FilterPills, Icon, PageHeader } from '../../components/ui'
import { useDelivery } from '../../context'

function formatOrderMeta(order) {
  const parts = [
    order.itemCount !== undefined && order.itemCount !== null
      ? `${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`
      : null,
    order.timelineNote || null,
    order.distance || null,
  ]

  return parts.filter(Boolean).join(' · ')
}

function getPrimaryActionLabel(order) {
  if (order.primaryActionLabel && order.status !== 'Delivered') {
    return order.primaryActionLabel
  }

  if (order.status === 'Out for Delivery') {
    return 'Mark Delivered'
  }
  if (order.status === 'Ready at Kitchen') {
    return 'Confirm Pickup'
  }
  return 'Update Status'
}

/**
 * Delivery Assigned Orders page at `/delivery/orders`.
 * Displays Active and Completed route order cards sourced from DeliveryContext
 * with live counts, empty states, and links to details and status update workflows.
 */
export function DeliveryAssignedOrdersPage() {
  const { deliveryOrders } = useDelivery()
  const [activeTab, setActiveTab] = useState('active')

  const activeOrders = useMemo(
    () => deliveryOrders.filter((order) => order.status !== 'Delivered'),
    [deliveryOrders]
  )

  const completedOrders = useMemo(
    () => deliveryOrders.filter((order) => order.status === 'Delivered'),
    [deliveryOrders]
  )

  const filterOptions = useMemo(
    () => [
      { value: 'active', label: 'Active', count: activeOrders.length },
      { value: 'completed', label: 'Completed', count: completedOrders.length },
    ],
    [activeOrders.length, completedOrders.length]
  )

  const displayedOrders = activeTab === 'completed' ? completedOrders : activeOrders

  return (
    <div className="space-y-8">
      <PageHeader
        title="Assigned Orders"
        subtitle="Orders currently assigned to your route."
        actions={
          <FilterPills
            ariaLabel="Filter assigned orders"
            options={filterOptions}
            value={activeTab}
            onChange={setActiveTab}
          />
        }
      />

      {displayedOrders.length === 0 ? (
        activeTab === 'completed' ? (
          <Card
            padding="lg"
            className="flex flex-col items-center justify-center text-center gap-4 py-12"
          >
            <Icon name="local_shipping" className="text-3xl text-on-surface-variant" />
            <div className="space-y-1">
              <h2 className="font-title text-title-md text-on-surface">
                No completed deliveries yet
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                Orders you mark as delivered during this shift will appear here.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setActiveTab('active')}
            >
              {`View Active Orders (${activeOrders.length})`}
            </Button>
          </Card>
        ) : (
          <Card
            padding="lg"
            className="flex flex-col items-center justify-center text-center gap-4 py-12"
          >
            <Icon name="check_circle" className="text-3xl text-success" />
            <div className="space-y-1">
              <h2 className="font-title text-title-md text-on-surface">
                No active deliveries remaining
              </h2>
              <p className="font-body text-body-sm text-on-surface-variant">
                All assigned stops on your current route have been delivered.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setActiveTab('completed')}
            >
              {`View Completed Orders (${completedOrders.length})`}
            </Button>
          </Card>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {displayedOrders.map((order) => {
            const isCompleted = order.status === 'Delivered'
            const metaSummary = formatOrderMeta(order)

            return (
              <Card
                key={order.id}
                as="article"
                padding="none"
                className="p-6 flex flex-col justify-between gap-5"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-title-md font-semibold text-on-surface">
                      {order.orderCode}
                    </span>
                    <Badge
                      variant={order.statusVariant || (isCompleted ? 'success' : 'info')}
                      size="md"
                      dot={false}
                      isStatus
                    >
                      {order.status}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="font-title text-title-lg text-on-surface">
                      {order.customerName}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {order.street}
                    </p>
                  </div>

                  {metaSummary ? (
                    <p className="font-body text-body-sm text-on-surface-variant">{metaSummary}</p>
                  ) : null}
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-4 border-t border-outline-variant">
                  <Button
                    to={`/delivery/orders/${order.id}`}
                    variant="outline"
                    size="md"
                    className="flex-1"
                  >
                    Order Details
                  </Button>

                  {!isCompleted ? (
                    <Button
                      to={`/delivery/status/${order.id}`}
                      variant="primary"
                      size="md"
                      className="flex-1"
                    >
                      {getPrimaryActionLabel(order)}
                    </Button>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
