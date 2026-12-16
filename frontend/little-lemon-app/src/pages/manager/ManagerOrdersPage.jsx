import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  DataTable,
  FilterPills,
  Icon,
  PageHeader,
} from '../../components/ui'
import { useManager } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

const STATUS_BADGE_VARIANTS = {
  Preparing: 'warning',
  'Out for Delivery': 'info',
  Delivered: 'success',
}

const STATUS_FILTER_DEFINITIONS = [
  { value: 'all', label: 'All' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Out for Delivery', label: 'Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' },
]

function getStatusVariant(order) {
  return STATUS_BADGE_VARIANTS[order.status] || order.statusVariant || 'neutral'
}

function renderDeliveryCrew(order) {
  if (order.crewName) {
    return <span className="font-body text-body-md text-on-surface">{order.crewName}</span>
  }

  if (order.rawStatus || order.status === 'Delivered') {
    return (
      <span
        className="font-body text-body-md text-on-surface-variant"
        aria-label="No delivery crew assigned"
      >
        —
      </span>
    )
  }

  return (
    <Link
      to="/manager/assign-crew"
      className="font-label text-label-md text-warning hover:underline"
    >
      Assign driver
    </Link>
  )
}

/**
 * Manager All Orders page at `/manager/orders`.
 * Connects to GET /api/orders and PATCH /api/orders/<id> via ManagerContext,
 * displaying real order details, customer info, delivery address, items,
 * status filtering, and status updates.
 */
export function ManagerOrdersPage() {
  const {
    managerOrders,
    isOrdersLoading,
    ordersError,
    refreshOrders,
    updateOrderStatus,
  } = useManager()
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [updatingOrderId, setUpdatingOrderId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    refreshOrders()
  }, [refreshOrders])

  const handleToggleStatus = async (order) => {
    if (updatingOrderId) return
    const nextDelivered = !order.rawStatus
    setUpdatingOrderId(order.id)
    setFeedback(null)

    try {
      await updateOrderStatus(order.id, nextDelivered)
      setFeedback({
        type: 'success',
        message: nextDelivered
          ? `Order ${order.orderCode} marked as Delivered.`
          : `Order ${order.orderCode} reopened as ${order.crewName ? 'Out for Delivery' : 'Preparing'}.`,
      })
    } catch (err) {
      const message =
        err?.response?.data?.detail ||
        err?.response?.data?.message ||
        `Unable to update status for order ${order.orderCode}. Please try again.`
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setUpdatingOrderId(null)
    }
  }

  const unassignedCount = useMemo(
    () =>
      managerOrders.filter((order) => !order.rawStatus && !order.crewName).length,
    [managerOrders]
  )

  const filterOptions = useMemo(
    () =>
      STATUS_FILTER_DEFINITIONS.map((definition) => ({
        value: definition.value,
        label: definition.label,
        count:
          definition.value === 'all'
            ? managerOrders.length
            : managerOrders.filter((order) => order.status === definition.value).length,
      })),
    [managerOrders]
  )

  const filteredOrders = useMemo(() => {
    if (selectedStatus === 'all') {
      return managerOrders
    }
    return managerOrders.filter((order) => order.status === selectedStatus)
  }, [managerOrders, selectedStatus])

  const renderStatusAction = (order) => {
    const isUpdating = updatingOrderId === order.id
    return (
      <button
        type="button"
        disabled={Boolean(updatingOrderId)}
        onClick={() => handleToggleStatus(order)}
        className="font-label text-label-md text-primary hover:underline cursor-pointer disabled:opacity-50 whitespace-nowrap"
      >
        {isUpdating
          ? 'Updating...'
          : order.rawStatus
            ? 'Mark In Progress'
            : 'Mark Delivered'}
      </button>
    )
  }

  const tableColumns = [
    {
      key: 'orderCode',
      header: 'Order',
      render: (order) => (
        <div className="whitespace-nowrap">
          <p className="font-mono text-mono-md tabular-nums text-on-surface">
            {order.orderCode}
          </p>
          <p className="font-mono text-mono-sm text-on-surface-variant">{order.date}</p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer & Address',
      render: (order) => (
        <div className="min-w-0 max-w-[260px] xl:max-w-[360px]">
          <p className="font-body text-body-md font-medium text-on-surface truncate">
            {order.customerName}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant truncate">
            {order.address || 'No delivery address recorded'}
          </p>
        </div>
      ),
    },
    {
      key: 'itemsSummary',
      header: 'Items',
      render: (order) => (
        <div className="min-w-0 max-w-[260px] xl:max-w-[380px]">
          <p className="font-body text-body-sm text-on-surface line-clamp-2">
            {order.itemsSummary}
          </p>
          <p className="font-body text-label-sm text-on-surface-variant">
            {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>
      ),
    },
    {
      key: 'crewName',
      header: 'Delivery Crew',
      render: (order) => renderDeliveryCrew(order),
    },
    {
      key: 'status',
      header: 'Status',
      render: (order) => (
        <Badge variant={getStatusVariant(order)} size="md" dot={false} isStatus>
          {order.status}
        </Badge>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (order) => (
        <span className="font-mono text-mono-md tabular-nums text-on-surface whitespace-nowrap">
          {formatCurrency(order.total)}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      align: 'right',
      render: (order) => renderStatusAction(order),
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="All Orders"
        subtitle="Monitor kitchen preparation, delivery dispatch, and completed orders."
        actions={
          <Button
            to="/manager/assign-crew"
            variant="outline"
            size="md"
            leftIcon={<Icon name="delivery_dining" className="text-title-md text-primary" />}
          >
            {`Assign Unassigned (${unassignedCount})`}
          </Button>
        }
      />

      {feedback?.message ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center justify-between gap-3 rounded-md border px-4 py-3 ${
            feedback.type === 'error'
              ? 'border-error/30 bg-error-container text-error'
              : 'border-success/20 bg-success-container text-on-success-container'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon
              name={feedback.type === 'error' ? 'error' : 'check_circle'}
              className={`text-title-md shrink-0 ${
                feedback.type === 'error' ? 'text-error' : 'text-success'
              }`}
            />
            <span className="font-body text-body-md">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded hover:bg-surface-container-lowest/60 transition-colors cursor-pointer shrink-0"
          >
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
      ) : null}

      <FilterPills
        ariaLabel="Filter orders by status"
        options={filterOptions}
        value={selectedStatus}
        onChange={setSelectedStatus}
      />

      {ordersError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load orders
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {ordersError}
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={refreshOrders}>
            Retry
          </Button>
        </Card>
      ) : isOrdersLoading && managerOrders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading orders…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching customer orders from Little Lemon.
          </p>
        </Card>
      ) : managerOrders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="receipt_long" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              No orders placed yet
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Customer orders will appear here automatically as soon as they are placed.
            </p>
          </div>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="receipt_long" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              No orders match this status
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              Switch back to All to inspect the rest of the order queue.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="md"
            onClick={() => setSelectedStatus('all')}
          >
            View All Orders
          </Button>
        </Card>
      ) : (
        <>
          {/* Desktop & Tablet Orders Table */}
          <div className="hidden md:block">
            <DataTable columns={tableColumns} data={filteredOrders} rowKey="id" />
          </div>

          {/* Mobile Stacked Order Cards */}
          <div className="md:hidden space-y-3">
            {filteredOrders.map((order) => (
              <Card key={order.id} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="font-mono text-mono-md tabular-nums text-on-surface">
                      {order.orderCode}
                    </span>
                    <span className="font-mono text-mono-sm text-on-surface-variant">
                      {order.date}
                    </span>
                  </div>
                  <Badge variant={getStatusVariant(order)} size="md" dot={false} isStatus>
                    {order.status}
                  </Badge>
                </div>

                <div className="space-y-1">
                  <p className="font-title text-body-md font-semibold text-on-surface">
                    {order.customerName}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {order.address || 'No delivery address recorded'}
                  </p>
                  <p className="font-body text-body-sm text-on-surface">
                    {order.itemsSummary}{' '}
                    <span className="text-on-surface-variant">
                      ({order.itemCount} {order.itemCount === 1 ? 'item' : 'items'})
                    </span>
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 border-t border-outline-variant/40 pt-3">
                  {renderDeliveryCrew(order)}
                  <span className="font-mono text-mono-md tabular-nums text-on-surface">
                    {formatCurrency(order.total)}
                  </span>
                </div>

                <div className="flex justify-end border-t border-outline-variant/30 pt-2.5">
                  {renderStatusAction(order)}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
