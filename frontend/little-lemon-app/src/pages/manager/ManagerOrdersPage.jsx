import { useMemo, useState } from 'react'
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

const STATUS_BADGE_VARIANTS = {
  Preparing: 'warning',
  'Out for Delivery': 'info',
  Delivered: 'success',
  Cancelled: 'error',
}

const STATUS_FILTER_DEFINITIONS = [
  { value: 'all', label: 'All' },
  { value: 'Preparing', label: 'Preparing' },
  { value: 'Out for Delivery', label: 'Out for Delivery' },
  { value: 'Delivered', label: 'Delivered' },
  { value: 'Cancelled', label: 'Cancelled' },
]

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

function getStatusVariant(order) {
  return STATUS_BADGE_VARIANTS[order.status] || order.statusVariant || 'neutral'
}

function renderDeliveryCrew(order) {
  if (order.crewName) {
    return <span className="font-body text-body-md text-on-surface">{order.crewName}</span>
  }

  if (order.status === 'Delivered' || order.status === 'Cancelled') {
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
 * Displays live orders from ManagerContext with dynamic status filter pills,
 * crew assignment links, and responsive table/card views.
 */
export function ManagerOrdersPage() {
  const { managerOrders } = useManager()
  const [selectedStatus, setSelectedStatus] = useState('all')

  const unassignedCount = useMemo(
    () =>
      managerOrders.filter(
        (order) =>
          order.status !== 'Delivered' && order.status !== 'Cancelled' && !order.crewName
      ).length,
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

  const tableColumns = [
    {
      key: 'orderCode',
      header: 'Order ID',
      render: (order) => (
        <span className="font-mono text-mono-md tabular-nums text-on-surface">
          {order.orderCode}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'Time',
      render: (order) => (
        <span className="font-mono text-mono-sm text-on-surface-variant">{order.time}</span>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (order) => (
        <span className="font-body text-body-md text-on-surface">{order.customerName}</span>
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
        <span className="font-mono text-mono-md tabular-nums text-on-surface">
          {formatCurrency(order.total)}
        </span>
      ),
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

      <FilterPills
        ariaLabel="Filter orders by status"
        options={filterOptions}
        value={selectedStatus}
        onChange={setSelectedStatus}
      />

      {filteredOrders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-3 py-12"
        >
          <Icon name="receipt_long" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">No orders match this status</h2>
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
                      {order.time}
                    </span>
                  </div>
                  <Badge variant={getStatusVariant(order)} size="md" dot={false} isStatus>
                    {order.status}
                  </Badge>
                </div>

                <p className="font-title text-body-md font-semibold text-on-surface">
                  {order.customerName}
                </p>

                <div className="flex items-center justify-between gap-3 border-t border-outline-variant/40 pt-3">
                  {renderDeliveryCrew(order)}
                  <span className="font-mono text-mono-md tabular-nums text-on-surface">
                    {formatCurrency(order.total)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
