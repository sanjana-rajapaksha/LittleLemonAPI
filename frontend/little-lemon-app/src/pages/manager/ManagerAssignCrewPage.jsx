import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  Icon,
  PageHeader,
  SectionHeader,
  SelectField,
} from '../../components/ui'
import { useManager } from '../../context'

import { formatLKR as formatCurrency } from '../../utils/currency'

function getCrewLoadBadge(activeCount) {
  const count = Math.max(0, Number(activeCount) || 0)
  if (count === 0) {
    return { label: 'Available', variant: 'success' }
  }
  if (count === 1) {
    return { label: '1 Active', variant: 'info' }
  }
  return { label: `${count} Active`, variant: 'warning' }
}

/**
 * Manager Assign Delivery Crew page at `/manager/assign-crew`.
 * Connects to GET /api/groups/delivery-crew/users, GET /api/orders, and
 * PATCH /api/orders/<id> to assign or reassign delivery crew members.
 */
export function ManagerAssignCrewPage() {
  const {
    managerOrders,
    crewMembers,
    isOrdersLoading,
    isCrewLoading,
    ordersError,
    crewError,
    refreshOrders,
    refreshCrew,
    assignCrewToOrder,
  } = useManager()
  const [selectedCrewByOrder, setSelectedCrewByOrder] = useState({})
  const [assigningOrderId, setAssigningOrderId] = useState(null)
  const [feedback, setFeedback] = useState(null)

  useEffect(() => {
    refreshOrders()
    refreshCrew()
  }, [refreshOrders, refreshCrew])

  const unassignedOrders = useMemo(
    () =>
      managerOrders.filter(
        (order) => !order.rawStatus && !order.deliveryCrewId
      ),
    [managerOrders]
  )

  const assignedActiveOrders = useMemo(
    () =>
      managerOrders.filter(
        (order) => !order.rawStatus && Boolean(order.deliveryCrewId)
      ),
    [managerOrders]
  )

  const sortedCrewMembers = useMemo(
    () =>
      [...crewMembers].sort(
        (a, b) => (Number(a.activeCount) || 0) - (Number(b.activeCount) || 0)
      ),
    [crewMembers]
  )

  const crewSelectOptions = useMemo(
    () =>
      sortedCrewMembers.map((member) => ({
        value: String(member.id),
        label: `${member.name} (${Math.max(0, Number(member.activeCount) || 0)} active)`,
      })),
    [sortedCrewMembers]
  )

  const hasSelectableCrew = sortedCrewMembers.length > 0
  const isInitialLoading =
    (isOrdersLoading && managerOrders.length === 0) ||
    (isCrewLoading && crewMembers.length === 0)
  const combinedLoadError = ordersError || crewError

  const getSelectedCrewId = (order) => {
    const selectedId = selectedCrewByOrder[order.id]
    if (
      selectedId &&
      sortedCrewMembers.some((member) => String(member.id) === String(selectedId))
    ) {
      return String(selectedId)
    }
    if (
      order.deliveryCrewId &&
      sortedCrewMembers.some(
        (member) => String(member.id) === String(order.deliveryCrewId)
      )
    ) {
      return String(order.deliveryCrewId)
    }
    return sortedCrewMembers[0]?.id != null ? String(sortedCrewMembers[0].id) : ''
  }

  const handleCrewChange = (orderId, nextCrewId) => {
    setSelectedCrewByOrder((prev) => ({
      ...prev,
      [orderId]: nextCrewId,
    }))
  }

  const handleAssignOrReassign = async (order, isReassign = false) => {
    if (!order || order.rawStatus || assigningOrderId) {
      return
    }

    const chosenCrewId = getSelectedCrewId(order)
    const chosenCrew = sortedCrewMembers.find(
      (member) => String(member.id) === String(chosenCrewId)
    )
    if (!chosenCrew) {
      return
    }

    if (
      isReassign &&
      order.deliveryCrewId &&
      String(order.deliveryCrewId) === String(chosenCrew.id)
    ) {
      setFeedback({
        type: 'error',
        message: `${chosenCrew.name} is already assigned to ${order.orderCode}. Select another crew member to reassign.`,
      })
      return
    }

    setAssigningOrderId(order.id)
    setFeedback(null)

    try {
      await assignCrewToOrder(order.id, chosenCrew.id)
      setSelectedCrewByOrder((prev) => {
        if (!prev[order.id]) {
          return prev
        }
        const next = { ...prev }
        delete next[order.id]
        return next
      })
      setFeedback({
        type: 'success',
        message: isReassign
          ? `Reassigned ${order.orderCode} to ${chosenCrew.name}.`
          : `Assigned ${chosenCrew.name} to ${order.orderCode}.`,
      })
    } catch (err) {
      const responseData = err?.response?.data
      const message =
        responseData?.delivery_crew?.[0] ||
        responseData?.detail ||
        responseData?.message ||
        `Unable to assign ${chosenCrew.name} to ${order.orderCode}. Please try again.`
      setFeedback({
        type: 'error',
        message,
      })
    } finally {
      setAssigningOrderId(null)
    }
  }

  const handleRetryLoad = () => {
    refreshOrders()
    refreshCrew()
  }

  const renderOrderCard = (order, isReassign = false) => {
    const selectedCrewId = getSelectedCrewId(order)
    const isAssigningThis = assigningOrderId === order.id
    const isSameCrew =
      isReassign &&
      order.deliveryCrewId &&
      String(order.deliveryCrewId) === String(selectedCrewId)

    return (
      <Card
        key={order.id}
        as="article"
        padding="none"
        className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 max-w-4xl"
      >
        <div className="flex flex-col gap-1 min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="font-mono text-mono-md font-semibold text-on-surface">
              {order.orderCode}
            </span>
            <Badge
              variant={order.statusVariant || 'warning'}
              size="sm"
              dot={false}
              isStatus
            >
              {order.status}
            </Badge>
            <span className="font-mono text-mono-sm font-semibold text-on-surface tabular-nums">
              {formatCurrency(order.total)}
            </span>
          </div>

          <p className="font-body text-body-md text-on-surface">
            {order.customerName} · {order.address || 'No delivery address recorded'}
          </p>

          <p className="font-body text-body-sm text-on-surface-variant">
            {order.itemsSummary}
          </p>

          <p className="font-label text-label-sm text-on-surface-variant pt-0.5">
            Current crew:{' '}
            <span className="text-on-surface font-medium">
              {order.crewName || 'Unassigned'}
            </span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
          <SelectField
            id={`assign-crew-${order.id}`}
            label={`Select driver for ${order.orderCode}`}
            srOnlyLabel
            aria-label={`Select driver for ${order.orderCode}`}
            value={selectedCrewId}
            onChange={(event) => handleCrewChange(order.id, event.target.value)}
            options={
              hasSelectableCrew
                ? crewSelectOptions
                : [{ value: '', label: 'No couriers available' }]
            }
            disabled={!hasSelectableCrew || Boolean(assigningOrderId)}
            className="w-full sm:w-52"
          />
          <Button
            type="button"
            variant={isReassign ? 'secondary' : 'primary'}
            size="md"
            disabled={
              !hasSelectableCrew ||
              !selectedCrewId ||
              Boolean(assigningOrderId) ||
              isSameCrew
            }
            onClick={() => handleAssignOrReassign(order, isReassign)}
            className="w-full sm:w-auto"
          >
            {isAssigningThis
              ? isReassign
                ? 'Reassigning...'
                : 'Assigning...'
              : isReassign
                ? 'Reassign'
                : 'Assign'}
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Assign Delivery Crew"
        subtitle="Pair active orders with available delivery crew members or reassign active deliveries."
      />

      {feedback?.message ? (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 ${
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

          <div className="flex items-center gap-3 shrink-0">
            {feedback.type === 'success' ? (
              <Link
                to="/manager/orders"
                className="font-label text-label-md text-on-success-container underline hover:opacity-80"
              >
                View All Orders
              </Link>
            ) : null}
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-surface-container-lowest/60 transition-colors cursor-pointer"
            >
              <Icon name="close" className="text-title-md" />
            </button>
          </div>
        </div>
      ) : null}

      {combinedLoadError ? (
        <Card padding="lg" className="flex flex-col items-start gap-4">
          <div className="space-y-1">
            <h2 className="font-title text-title-md text-on-surface">
              Could not load dispatch data
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant">
              {combinedLoadError}
            </p>
          </div>
          <Button type="button" variant="secondary" size="md" onClick={handleRetryLoad}>
            Retry
          </Button>
        </Card>
      ) : isInitialLoading ? (
        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-2 py-12"
        >
          <h2 className="font-title text-title-md text-on-surface">
            Loading dispatch queue…
          </h2>
          <p className="font-body text-body-sm text-on-surface-variant">
            Fetching active orders and available delivery crew members from Little Lemon.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 xl:grid-cols-[minmax(0,1fr)_360px] 2xl:grid-cols-[minmax(0,1fr)_400px] gap-6 xl:gap-8 items-start">
          {/* Left: Unassigned + Assigned Active Orders */}
          <div className="lg:col-span-8 xl:col-span-1 min-w-0 flex flex-col gap-8">
            <section className="flex flex-col gap-4">
              <SectionHeader title={`Orders Awaiting Dispatch (${unassignedOrders.length})`} />

              {unassignedOrders.length === 0 ? (
                <Card
                  padding="lg"
                  className="flex flex-col items-center justify-center text-center gap-4 py-12"
                >
                  <Icon name="check_circle" className="text-3xl text-success" />
                  <div className="space-y-1">
                    <h3 className="font-title text-title-md text-on-surface">
                      All active orders have an assigned driver
                    </h3>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      Every active kitchen order is paired with a delivery crew member.
                    </p>
                  </div>
                  <Button to="/manager/orders" variant="outline" size="md">
                    View All Orders
                  </Button>
                </Card>
              ) : (
                <div className="flex flex-col gap-4">
                  {unassignedOrders.map((order) => renderOrderCard(order, false))}
                </div>
              )}
            </section>

            {assignedActiveOrders.length > 0 ? (
              <section className="flex flex-col gap-4">
                <SectionHeader
                  title={`Assigned Active Orders (${assignedActiveOrders.length})`}
                  subtitle="Reassign an active order to another delivery crew member if needed."
                />
                <div className="flex flex-col gap-4">
                  {assignedActiveOrders.map((order) => renderOrderCard(order, true))}
                </div>
              </section>
            ) : null}
          </div>

          {/* Right: Delivery Crew Roster */}
          <Card
            as="aside"
            padding="md"
            className="lg:col-span-4 xl:col-span-1 lg:sticky lg:top-8 flex flex-col gap-4 p-6"
          >
            <SectionHeader title={`Delivery Crew (${crewMembers.length})`} />

            {crewMembers.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant py-4">
                No delivery crew members are currently registered in the Delivery Crew group.
              </p>
            ) : (
              <ul className="divide-y divide-outline-variant">
                {sortedCrewMembers.map((member) => {
                  const loadBadge = getCrewLoadBadge(member.activeCount)
                  return (
                    <li
                      key={member.id}
                      className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-title text-title-md text-on-surface truncate">
                          {member.name}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-variant truncate">
                          @{member.username}
                          {member.email ? ` · ${member.email}` : ''}
                        </p>
                      </div>

                      <Badge variant={loadBadge.variant} size="sm" dot={false} isStatus>
                        {loadBadge.label}
                      </Badge>
                    </li>
                  )
                })}
              </ul>
            )}
          </Card>
        </div>
      )}
    </div>
  )
}
