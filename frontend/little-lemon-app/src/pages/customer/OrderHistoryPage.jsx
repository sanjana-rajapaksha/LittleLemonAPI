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
import { useOrders } from '../../context'
import { formatLKR } from '../../utils/currency'

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'in_progress', label: 'In Progress' },
  { value: 'delivered', label: 'Delivered' },
]

function getOrderItemCount(order) {
  if (typeof order.itemCount === 'number') return order.itemCount
  return (order.items || []).reduce((sum, item) => sum + item.quantity, 0)
}

/**
 * Customer Order History page displaying real Django orders in a DataTable
 * on tablet/desktop and stacked Cards on mobile, with status filtering.
 */
export function OrderHistoryPage() {
  const { orders, isLoading, error, refreshOrders } = useOrders()
  const [statusFilter, setStatusFilter] = useState('all')

  useEffect(() => {
    refreshOrders()
  }, [refreshOrders])

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'in_progress') {
      return orders.filter((order) => !order.rawStatus)
    }
    if (statusFilter === 'delivered') {
      return orders.filter((order) => Boolean(order.rawStatus))
    }
    return orders
  }, [orders, statusFilter])

  const columns = useMemo(
    () => [
      {
        key: 'orderCode',
        header: 'Order ID',
        cellClassName: 'font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap',
        render: (order) => <span>{order.orderCode}</span>,
      },
      {
        key: 'placedAt',
        header: 'Date',
        cellClassName: 'font-body text-body-md text-on-surface-variant whitespace-nowrap',
      },
      {
        key: 'itemsSummary',
        header: 'Items',
        cellClassName: 'font-body text-body-md text-on-surface',
        render: (order) => {
          const count = getOrderItemCount(order)
          return (
            <span>
              {order.itemsSummary}{' '}
              <span className="text-on-surface-variant text-body-sm">
                ({count} {count === 1 ? 'item' : 'items'})
              </span>
            </span>
          )
        },
      },
      {
        key: 'status',
        header: 'Status',
        render: (order) => (
          <Badge variant={order.statusVariant} dot>
            {order.status}
          </Badge>
        ),
      },
      {
        key: 'total',
        header: 'Total',
        align: 'right',
        cellClassName: 'font-mono text-mono-md text-on-surface tabular-nums whitespace-nowrap',
        render: (order) => formatLKR(order.total),
      },
      {
        key: 'action',
        header: 'Action',
        align: 'right',
        cellClassName: 'whitespace-nowrap',
        render: (order) => (
          <Link
            to={`/orders/${order.id}`}
            className="font-label text-label-lg text-primary hover:underline"
          >
            View Details
          </Link>
        ),
      },
    ],
    []
  )

  return (
    <>
      <PageHeader
        title="Order History"
        subtitle="Track active deliveries or reorder your Mediterranean favorites."
        actions={
          <FilterPills
            ariaLabel="Filter orders by status"
            options={FILTER_OPTIONS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        }
      />

      {error ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              Could not load orders
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              {error}
            </p>
          </div>
          <Button variant="secondary" size="md" onClick={refreshOrders}>
            <span>Retry</span>
          </Button>
        </Card>
      ) : isLoading && orders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center text-center gap-3 py-12 max-w-xl mx-auto w-full"
        >
          <h2 className="font-headline text-headline-md text-on-surface">
            Loading order history…
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Fetching your past and active Little Lemon orders.
          </p>
        </Card>
      ) : orders.length === 0 ? (
        <Card
          padding="lg"
          className="flex flex-col items-center text-center gap-5 py-12 max-w-xl mx-auto w-full"
        >
          <span className="w-14 h-14 rounded-full bg-surface-container-low border border-outline-variant text-on-surface-variant flex items-center justify-center">
            <Icon name="receipt_long" className="text-headline-md" />
          </span>
          <div className="flex flex-col gap-1.5">
            <h2 className="font-headline text-headline-md text-on-surface">
              No orders yet
            </h2>
            <p className="font-body text-body-md text-on-surface-variant max-w-md">
              Explore our Mediterranean dishes and place an order to see it appear
              here.
            </p>
          </div>
          <Button to="/menu" variant="primary" size="lg" rightIcon="arrow_forward">
            <span>Browse the Menu</span>
          </Button>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-headline-md text-on-surface">
              No orders in this status
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Switch back to All orders or browse the menu to place a new order.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              size="md"
              onClick={() => setStatusFilter('all')}
            >
              <span>Show All Orders</span>
            </Button>
            <Button to="/menu" variant="primary" size="md">
              <span>Browse the Menu</span>
            </Button>
          </div>
        </Card>
      ) : (
        <>
          {/* Mobile Stacked Order Cards */}
          <div className="md:hidden flex flex-col gap-4">
            {filteredOrders.map((order) => {
              const count = getOrderItemCount(order)
              return (
                <Card
                  key={order.id}
                  as="article"
                  radius="md"
                  padding="sm"
                  className="flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-mono-md font-semibold text-on-surface tabular-nums">
                      {order.orderCode}
                    </span>
                    <Badge variant={order.statusVariant} dot>
                      {order.status}
                    </Badge>
                  </div>

                  <p className="font-body text-body-sm text-on-surface-variant">
                    {order.placedAt}
                  </p>

                  <p className="font-body text-body-md text-on-surface">
                    {order.itemsSummary}{' '}
                    <span className="text-on-surface-variant text-body-sm">
                      ({count} {count === 1 ? 'item' : 'items'})
                    </span>
                  </p>

                  <div className="pt-3 border-t border-outline-variant flex items-center justify-between gap-3">
                    <span className="font-mono text-title-md text-on-surface tabular-nums">
                      {formatLKR(order.total)}
                    </span>
                    <Link
                      to={`/orders/${order.id}`}
                      className="font-label text-label-lg text-primary hover:underline"
                    >
                      View Details
                    </Link>
                  </div>
                </Card>
              )
            })}
          </div>

          {/* Tablet & Desktop Orders Table */}
          <div className="hidden md:block">
            <DataTable
              columns={columns}
              data={filteredOrders}
              rowKey="id"
            />
          </div>
        </>
      )}
    </>
  )
}

export default OrderHistoryPage
