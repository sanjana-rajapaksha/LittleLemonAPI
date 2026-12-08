import { useMemo, useState } from 'react'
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
 * Pairs eligible active unassigned orders with available couriers while preserving
 * each order's preparation status (`assignCrewToOrder`).
 */
export function ManagerAssignCrewPage() {
  const { managerOrders, crewMembers, assignCrewToOrder } = useManager()
  const [selectedCrewByOrder, setSelectedCrewByOrder] = useState({})
  const [feedbackMessage, setFeedbackMessage] = useState('')

  const unassignedOrders = useMemo(
    () =>
      managerOrders.filter(
        (order) =>
          order.status !== 'Delivered' && order.status !== 'Cancelled' && !order.crewName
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
        value: member.id,
        label: `${member.name} (${Math.max(0, Number(member.activeCount) || 0)} active)`,
      })),
    [sortedCrewMembers]
  )

  const hasSelectableCrew = sortedCrewMembers.length > 0

  const getSelectedCrewId = (orderId) => {
    const selectedId = selectedCrewByOrder[orderId]
    if (selectedId && sortedCrewMembers.some((member) => String(member.id) === String(selectedId))) {
      return selectedId
    }
    return sortedCrewMembers[0]?.id || ''
  }

  const handleCrewChange = (orderId, nextCrewId) => {
    setSelectedCrewByOrder((prev) => ({
      ...prev,
      [orderId]: nextCrewId,
    }))
  }

  const handleAssign = (order) => {
    const isOrderEligible =
      order &&
      order.status !== 'Delivered' &&
      order.status !== 'Cancelled' &&
      !order.crewName
    if (!isOrderEligible) {
      return
    }

    const chosenCrewId = getSelectedCrewId(order.id)
    const chosenCrew = sortedCrewMembers.find(
      (member) => String(member.id) === String(chosenCrewId)
    )
    if (!chosenCrew) {
      return
    }

    assignCrewToOrder(order.id, chosenCrew.id)

    setSelectedCrewByOrder((prev) => {
      if (!prev[order.id]) {
        return prev
      }
      const next = { ...prev }
      delete next[order.id]
      return next
    })

    setFeedbackMessage(`Assigned ${chosenCrew.name} to ${order.orderCode}.`)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Assign Delivery Crew"
        subtitle="Pair ready kitchen orders with available couriers based on zone and active load."
      />

      {feedbackMessage ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-success/20 bg-success-container px-4 py-3 text-on-success-container"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon name="check_circle" className="text-title-md text-success shrink-0" />
            <span className="font-body text-body-md">{feedbackMessage}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/manager/orders"
              className="font-label text-label-md text-on-success-container underline hover:opacity-80"
            >
              View All Orders
            </Link>
            <button
              type="button"
              onClick={() => setFeedbackMessage('')}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-surface-container-lowest/60 text-on-success-container transition-colors cursor-pointer"
            >
              <Icon name="close" className="text-title-md" />
            </button>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Eligible Unassigned Orders */}
        <section className="lg:col-span-7 flex flex-col gap-4">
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
                  Every eligible kitchen order is paired with an on-duty courier.
                </p>
              </div>
              <Button to="/manager/orders" variant="outline" size="md">
                View All Orders
              </Button>
            </Card>
          ) : (
            <div className="flex flex-col gap-4">
              {unassignedOrders.map((order) => {
                const selectedCrewId = getSelectedCrewId(order.id)

                return (
                  <Card
                    key={order.id}
                    as="article"
                    padding="none"
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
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
                          {order.dispatchStatus || order.status}
                        </Badge>
                      </div>
                      <p className="font-body text-body-md text-on-surface">
                        {order.customerName} · {order.address}
                      </p>
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {order.distance} · {order.itemsSummary}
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
                        disabled={!hasSelectableCrew}
                        className="w-full sm:w-52"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="md"
                        disabled={!hasSelectableCrew || !selectedCrewId}
                        onClick={() => handleAssign(order)}
                        className="w-full sm:w-auto"
                      >
                        Assign
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>

        {/* Right: On-Duty Crew Roster */}
        <Card as="aside" padding="md" className="lg:col-span-5 flex flex-col gap-4 p-6">
          <SectionHeader title="On-Duty Crew" />

          {crewMembers.length === 0 ? (
            <p className="font-body text-body-md text-on-surface-variant py-4">
              No delivery crew members are currently on duty.
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant">
              {crewMembers.map((member) => {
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
                      <p className="font-body text-body-sm text-on-surface-variant">
                        {member.vehicle} · {member.zone}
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
    </div>
  )
}
