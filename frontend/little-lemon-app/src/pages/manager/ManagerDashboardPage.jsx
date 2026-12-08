import { Link } from 'react-router-dom'
import { KpiStrip } from '../../components/domain'
import { Badge, Button, Card, DataTable, PageHeader, SectionHeader } from '../../components/ui'
import { useManager } from '../../context'
import { MANAGER_KPI_METRICS } from '../../data'

function formatCurrency(amount) {
  return `$${Number(amount || 0).toFixed(2)}`
}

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

  if (order.status === 'Delivered' || order.status === 'Cancelled') {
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
 * Presents operational KPIs, live dispatch queue, and quick links into menu and order management.
 */
export function ManagerDashboardPage() {
  const { managerOrders, crewMembers } = useManager()

  const activeOrders = managerOrders.filter(
    (order) => order.status !== 'Delivered' && order.status !== 'Cancelled'
  )
  const unassignedCount = activeOrders.filter((order) => !order.crewName).length
  const crewOnRoutesCount = crewMembers.filter(
    (member) => (Number(member.activeCount) || 0) > 0
  ).length

  const kpiMetrics = MANAGER_KPI_METRICS.map((metric) => {
    if (metric.key === 'active-orders') {
      return {
        ...metric,
        value: String(activeOrders.length),
        caption:
          unassignedCount > 0 ? `${unassignedCount} awaiting driver` : 'All active orders assigned',
        captionTone: unassignedCount > 0 ? 'warning' : 'success',
      }
    }

    if (metric.key === 'crew-online') {
      return {
        ...metric,
        value: `${crewMembers.length} On Shift`,
        caption: `${crewOnRoutesCount} out on routes`,
      }
    }

    return metric
  })

  const tableColumns = [
    {
      key: 'orderCode',
      header: 'Order',
      render: (order) => (
        <div>
          <p className="font-mono text-xs font-semibold text-on-surface">{order.orderCode}</p>
          <p className="text-xs text-outline mt-0.5">{order.time}</p>
        </div>
      ),
    },
    {
      key: 'customerName',
      header: 'Customer',
      render: (order) => (
        <div className="min-w-0">
          <p className="font-medium text-on-surface">{order.customerName}</p>
          <p className="text-xs text-on-surface-variant truncate max-w-[260px] mt-0.5">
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
        subtitle="Today's restaurant performance and live order queue."
        actions={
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
        }
      />

      <section aria-label="Operational Key Metrics">
        <KpiStrip metrics={kpiMetrics} columns={4} />
      </section>

      <section aria-labelledby="live-order-queue-heading" className="space-y-4">
        <SectionHeader
          title="Live Order Queue"
          subtitle="Monitor active kitchen preparation and crew assignments in real time."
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

        {/* Desktop & Tablet Queue Table */}
        <div className="hidden md:block">
          <DataTable
            columns={tableColumns}
            data={managerOrders}
            rowKey="id"
            emptyMessage="No orders in the live queue."
          />
        </div>

        {/* Mobile Stacked Order Cards */}
        <div className="md:hidden space-y-3">
          {managerOrders.map((order) => (
            <Card key={order.id} padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs font-semibold text-on-surface">
                    {order.orderCode}
                  </p>
                  <p className="text-xs text-outline mt-0.5">{order.time}</p>
                </div>
                <Badge variant={order.statusVariant} size="sm" dot isStatus>
                  {order.status}
                </Badge>
              </div>

              <div>
                <p className="text-sm font-semibold text-on-surface">{order.customerName}</p>
                <p className="text-xs text-on-surface-variant mt-0.5">{order.itemsSummary}</p>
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
      </section>
    </div>
  )
}
