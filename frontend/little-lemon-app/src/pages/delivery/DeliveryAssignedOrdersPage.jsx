import { useMemo, useState } from 'react'
import { Badge, Button, Card, FilterPills, Icon, PageHeader } from '../../components/ui'
import { useDelivery } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

function formatOrderMeta(order) {
  const parts = [
    `${order.itemCount} ${order.itemCount === 1 ? 'item' : 'items'}`,
    order.date || null,
    formatCurrency(order.total),
  ]

  return parts.filter(Boolean).join(' · ')
}

/**
 * Delivery Assigned Orders page at `/delivery/orders`.
 * Displays real Active and Completed orders assigned to the authenticated
 * delivery crew member via DeliveryContext.
 */
export function DeliveryAssignedOrdersPage() {
  const { deliveryOrders, isLoading, error, refreshDeliveryOrders } = useDelivery()
  const [activeTab, setActiveTab] = useState('active')

  const activeOrders = useMemo(
    () => deliveryOrders.filter((order) => !order.rawStatus),
    [deliveryOrders]
  )

  const completedOrders = useMemo(
    () => deliveryOrders.filter((order) => Boolean(order.rawStatus)),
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
  const showInitialLoading = isLoading && deliveryOrders.length === 0

  return (
    <div className="space-y-8">
      <PageHeader
        title="Assigned Orders"
        subtitle="Orders currently assigned to your delivery account."
        actions={
          <div className="flex flex-wrap items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={refreshDeliveryOrders}
              leftIcon={<Icon name="refresh" className="text-title-sm" />}
            >
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
            <FilterPills
              ariaLabel="Filter assigned orders"
              options={filterOptions}
              value={activeTab}
              onChange={setActiveTab}
            />
          </div>
        }
      />

      {error ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load assigned orders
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
            Loading assigned orders…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching your assigned deliveries from Little Lemon.
          </p>
        </Card>
      ) : displayedOrders.length === 0 ? (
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
                Orders you mark as delivered will appear here.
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
                {completedOrders.length > 0
                  ? 'All assigned stops on your route have been delivered.'
                  : 'No active deliveries are currently assigned to your account.'}
              </p>
            </div>
            {completedOrders.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => setActiveTab('completed')}
              >
                {`View Completed Orders (${completedOrders.length})`}
              </Button>
            ) : null}
          </Card>
        )
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
          {displayedOrders.map((order) => {
            const isCompleted = Boolean(order.rawStatus)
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
                      {order.deliveryAddress?.recipient || order.customerName}
                    </h2>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {order.address || 'No delivery address recorded'}
                    </p>
                  </div>

                  <p className="font-body text-body-sm text-on-surface-variant">
                    {metaSummary}
                  </p>

                  {order.itemsSummary ? (
                    <p className="font-body text-body-sm text-on-surface line-clamp-2">
                      {order.itemsSummary}
                    </p>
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
                      Mark Delivered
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
