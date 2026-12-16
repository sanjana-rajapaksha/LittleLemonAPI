import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { KpiStrip } from '../../components/domain'
import { Badge, Button, Card, DataTable, Icon, PageHeader, SectionHeader } from '../../components/ui'
import { roundCurrency, useManager } from '../../context'
import { formatLKR as formatCurrency } from '../../utils/currency'

const RECENT_ORDERS_LIMIT = 10

function renderCrewAssignment(order) {
  if (order.crewName) {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-medium text-on-surface">
        <span
          className="h-1.5 w-1.5 rounded-full bg-emerald-600 shrink-0"
          aria-hidden="true"
        />
        {order.crewName}
      </span>
    )
  }

  if (order.rawStatus || order.status === 'Delivered') {
    return <span className="text-xs font-medium text-outline">Unassigned</span>
  }

  return (
    <Link
      to="/manager/assign-crew"
      className="inline-flex items-center gap-1 rounded-md bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-200/80 transition-colors"
    >
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
        warning
      </span>
      Unassigned
    </Link>
  )
}

/**
 * Manager Operations Overview dashboard at `/manager`.
 * Computes real operational KPIs from Django orders and crew state via ManagerContext
 * and presents the most recent orders with quick links into menu and order management.
 */
export function ManagerDashboardPage() {
  const {
    managerOrders,
    crewMembers,
    isOrdersLoading,
    isCrewLoading,
    ordersError,
    refreshOrders,
    refreshCrew,
  } = useManager()

  const sortedOrders = useMemo(
    () =>
      [...managerOrders].sort(
        (a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)
      ),
    [managerOrders]
  )

  const recentOrders = useMemo(
    () => sortedOrders.slice(0, RECENT_ORDERS_LIMIT),
    [sortedOrders]
  )

  const metricsSummary = useMemo(() => {
    const totalOrders = managerOrders.length
    const activeOrders = managerOrders.filter((order) => !order.rawStatus)
    const deliveredOrders = managerOrders.filter((order) => Boolean(order.rawStatus))
    const unassignedActiveCount = activeOrders.filter(
      (order) => !order.deliveryCrewId && !order.crewName
    ).length
    const totalRevenue = roundCurrency(
      deliveredOrders.reduce((sum, order) => sum + (Number(order.total) || 0), 0)
    )
    const crewOnRoutesCount = crewMembers.filter(
      (member) => (Number(member.activeCount) || 0) > 0
    ).length

    return {
      totalOrders,
      activeCount: activeOrders.length,
      deliveredCount: deliveredOrders.length,
      unassignedActiveCount,
      totalRevenue,
      crewOnRoutesCount,
    }
  }, [managerOrders, crewMembers])

  const kpiMetrics = useMemo(
    () => [
      {
        key: 'total-revenue',
        label: 'Total Revenue',
        value: formatCurrency(metricsSummary.totalRevenue),
        caption:
          metricsSummary.deliveredCount > 0
            ? `From ${metricsSummary.deliveredCount} delivered ${
                metricsSummary.deliveredCount === 1 ? 'order' : 'orders'
              }`
            : 'No delivered orders yet',
        captionTone: metricsSummary.deliveredCount > 0 ? 'success' : 'default',
        icon: 'payments',
      },
      {
        key: 'total-orders',
        label: 'Total Orders',
        value: String(metricsSummary.totalOrders),
        caption: `${metricsSummary.activeCount} active · ${metricsSummary.deliveredCount} delivered`,
        captionTone: 'default',
        icon: 'receipt_long',
      },
      {
        key: 'active-orders',
        label: 'Active Orders',
        value: String(metricsSummary.activeCount),
        caption:
          metricsSummary.unassignedActiveCount > 0
            ? `${metricsSummary.unassignedActiveCount} awaiting driver`
            : metricsSummary.activeCount > 0
              ? 'All active orders assigned'
              : 'No active orders',
        captionTone:
          metricsSummary.unassignedActiveCount > 0
            ? 'warning'
            : metricsSummary.activeCount > 0
              ? 'success'
              : 'default',
        icon: 'skillet',
      },
      {
        key: 'delivered-orders',
        label: 'Delivered Orders',
        value: String(metricsSummary.deliveredCount),
        caption:
          crewMembers.length > 0
            ? `${metricsSummary.crewOnRoutesCount} of ${crewMembers.length} crew on routes`
            : 'Completed deliveries',
        captionTone: 'default',
        icon: 'task_alt',
      },
    ],
    [metricsSummary, crewMembers.length]
  )

  const handleRefresh = () => {
    refreshOrders()
    refreshCrew()
  }

  const isRefreshing = isOrdersLoading || isCrewLoading
  const showInitialLoading = isOrdersLoading && managerOrders.length === 0

  const tableColumns = [
    {
      key: 'orderCode',
      header: 'Order',
      render: (order) => (
        <div>
          <p className="font-mono text-xs font-semibold text-on-surface">{order.orderCode}</p>
          <p className="text-xs text-outline mt-0.5">{order.date}</p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (order) => (
        <div className="min-w-0">
          <p className="font-medium text-on-surface">{order.customerName}</p>
          <p className="text-xs text-on-surface-variant truncate max-w-[260px] xl:max-w-[420px] mt-0.5">
            {order.itemsSummary}
          </p>
        </div>
      ),
    },
    {
      key: 'crewName',
      header: 'Crew',
      render: (order) => renderCrewAssignment(order),
    },
    {
      key: 'status',
      header: 'Status',
      render: (order) => (
        <Badge variant={order.statusVariant} size="sm" dot isStatus>
          {order.status}
        </Badge>
      ),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      render: (order) => (
        <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
          {formatCurrency(order.total)}
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-8">
      <PageHeader
        title="Operations Overview"
        subtitle="Live restaurant performance, delivered revenue, and recent customer orders."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="md"
              disabled={isRefreshing}
              onClick={handleRefresh}
              leftIcon={<Icon name="refresh" className="text-title-md" />}
            >
              {isRefreshing ? 'Refreshing...' : 'Refresh'}
            </Button>
            <Button
              to="/manager/menu/new"
              variant="primary"
              size="md"
              leftIcon={
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
              }
            >
              New Dish
            </Button>
          </div>
        }
      />

      {ordersError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load operations data
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {ordersError}
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={handleRefresh}>
            Retry
          </Button>
        </Card>
      ) : showInitialLoading ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading operations overview…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching live orders and delivery metrics from Little Lemon.
          </p>
        </Card>
      ) : (
        <>
          <section aria-label="Operational Key Metrics">
            <KpiStrip metrics={kpiMetrics} columns={4} />
          </section>

          <section aria-labelledby="recent-orders-heading" className="space-y-4">
            <SectionHeader
              title="Recent Orders"
              subtitle="Most recent customer orders, delivery status, and crew assignments."
              action={
                <Link
                  to="/manager/orders"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-container hover:text-primary transition-colors"
                >
                  Manage all orders
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </Link>
              }
            />

            {recentOrders.length === 0 ? (
              <Card
                padding="lg"
                className="flex flex-col items-center justify-center text-center gap-3 py-12"
              >
                <Icon name="receipt_long" className="text-3xl text-on-surface-variant" />
                <div className="space-y-1">
                  <h3 className="font-title text-title-md text-on-surface">
                    No orders yet
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    New customer orders will appear here automatically once placed.
                  </p>
                </div>
                <Button to="/manager/orders" variant="outline" size="md">
                  View Orders Page
                </Button>
              </Card>
            ) : (
              <>
                {/* Desktop & Tablet Queue Table */}
                <div className="hidden md:block">
                  <DataTable
                    columns={tableColumns}
                    data={recentOrders}
                    rowKey="id"
                    emptyMessage="No recent orders."
                  />
                </div>

                {/* Mobile Stacked Order Cards */}
                <div className="md:hidden space-y-3">
                  {recentOrders.map((order) => (
                    <Card key={order.id} padding="md" className="space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-xs font-semibold text-on-surface">
                            {order.orderCode}
                          </p>
                          <p className="text-xs text-outline mt-0.5">{order.date}</p>
                        </div>
                        <Badge variant={order.statusVariant} size="sm" dot isStatus>
                          {order.status}
                        </Badge>
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-on-surface">
                          {order.customerName}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {order.itemsSummary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-3 border-t border-outline-variant/20 pt-3">
                        {renderCrewAssignment(order)}
                        <span className="font-mono text-sm font-semibold text-on-surface tabular-nums">
                          {formatCurrency(order.total)}
                        </span>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}
