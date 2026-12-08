import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Badge,
  Button,
  Card,
  Icon,
  InputField,
  PageHeader,
  RadioStepCard,
} from '../../components/ui'
import { useDelivery } from '../../context'

const MILESTONE_ORDER = ['picked_up', 'out_for_delivery', 'delivered']

const DEFAULT_MILESTONES = [
  {
    value: 'picked_up',
    title: 'Picked Up from Kitchen',
    description: 'Order verified and sealed',
  },
  {
    value: 'out_for_delivery',
    title: 'Out for Delivery',
    description: 'En route to customer address',
  },
  {
    value: 'delivered',
    title: 'Delivered',
    description: 'Handed to customer or concierge',
  },
]

function getCurrentMilestoneIndex(order) {
  if (!order) return -1
  if (order.status === 'Delivered') return 2
  if (order.status === 'Out for Delivery') return 1
  if (order.status === 'Picked Up') return 0
  return -1
}

function getMilestoneLabel(value) {
  return DEFAULT_MILESTONES.find((step) => step.value === value)?.title || value
}

function DeliveryStatusForm({ order, onUpdateStatus }) {
  const currentIndex = getCurrentMilestoneIndex(order)
  const isAlreadyDelivered = currentIndex === 2
  const initialMilestone = currentIndex >= 0 ? MILESTONE_ORDER[currentIndex] : ''

  const [selectedMilestone, setSelectedMilestone] = useState(initialMilestone)
  const [handoffNote, setHandoffNote] = useState(order.handoffNote || '')
  const [feedbackMessage, setFeedbackMessage] = useState('')

  const selectedIndex = MILESTONE_ORDER.indexOf(selectedMilestone)
  const canSubmit = !isAlreadyDelivered && selectedIndex > currentIndex

  const handleSelectMilestone = (milestoneValue) => {
    const nextIndex = MILESTONE_ORDER.indexOf(milestoneValue)
    if (isAlreadyDelivered || nextIndex < currentIndex) {
      return
    }
    setSelectedMilestone(milestoneValue)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!canSubmit) {
      return
    }

    onUpdateStatus(order.id, selectedMilestone, handoffNote)
    setFeedbackMessage(`Updated ${order.orderCode} status to ${getMilestoneLabel(selectedMilestone)}.`)
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Delivery Status Management"
        subtitle={
          <span>
            Update live fulfillment milestones for order{' '}
            <span className="font-mono text-on-surface">{order.orderCode}</span>.
          </span>
        }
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
              to={`/delivery/orders/${order.id}`}
              className="font-label text-label-md text-on-success-container underline hover:opacity-80"
            >
              View Order Details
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

      <Card as="form" padding="lg" onSubmit={handleSubmit} className="flex flex-col gap-6">
        {/* Order Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant pb-4">
          <div className="min-w-0">
            <h2 className="font-title text-title-lg text-on-surface">{order.customerName}</h2>
            <p className="font-body text-body-md text-on-surface-variant">{order.street}</p>
          </div>
          <Badge variant={order.statusVariant || 'info'} size="md" dot={false} isStatus>
            {order.status}
          </Badge>
        </div>

        {isAlreadyDelivered ? (
          <div className="rounded bg-surface-container-low border border-outline-variant px-4 py-3 flex items-center gap-2.5 text-on-surface-variant">
            <Icon name="check_circle" className="text-title-md text-success shrink-0" />
            <span className="font-body text-body-sm">
              This order has already been delivered. Earlier milestones are locked.
            </span>
          </div>
        ) : null}

        {/* Status Radio Steps */}
        <fieldset className="flex flex-col gap-3">
          <legend className="font-label text-label-lg text-on-surface mb-2">
            Select current delivery milestone
          </legend>

          {DEFAULT_MILESTONES.map((step, stepIndex) => {
            const orderMilestone = order.milestones?.find((item) => item.value === step.value)
            const isEarlier = stepIndex < currentIndex
            const isDisabled = isAlreadyDelivered ? stepIndex < 2 : isEarlier
            const isChecked = selectedMilestone === step.value
            const isCompleted = Boolean(orderMilestone?.completed) || isEarlier

            return (
              <RadioStepCard
                key={step.value}
                id={`milestone-${order.id}-${step.value}`}
                name="delivery-status"
                value={step.value}
                checked={isChecked}
                completed={isCompleted}
                disabled={isDisabled}
                title={step.title}
                description={step.description}
                meta={orderMilestone?.meta}
                metaTone={orderMilestone?.metaTone}
                onChange={() => handleSelectMilestone(step.value)}
                className={isDisabled ? 'opacity-60 cursor-not-allowed' : ''}
              />
            )
          })}
        </fieldset>

        {/* Optional Handoff Note */}
        <InputField
          id="delivery-handoff-note"
          label="Handoff note (optional)"
          placeholder="Left with front desk concierge..."
          value={handoffNote}
          onChange={(event) => setHandoffNote(event.target.value)}
          disabled={isAlreadyDelivered}
        />

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          <Button to="/delivery/orders" variant="outline" size="md">
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="md" disabled={!canSubmit}>
            Update Status
          </Button>
        </div>
      </Card>
    </div>
  )
}

/**
 * Delivery Status Management page at `/delivery/status/:id`.
 * Lets couriers advance fulfillment milestones forward, add optional handoff notes,
 * and updates shared DeliveryContext immediately across all delivery screens.
 */
export function DeliveryStatusPage() {
  const { id } = useParams()
  const { getDeliveryOrderById, updateDeliveryStatus } = useDelivery()

  const order = getDeliveryOrderById(id)

  if (!order) {
    return (
      <div className="space-y-8">
        <PageHeader
          backLink={{ label: 'Back to Assigned Orders', to: '/delivery/orders' }}
          title="Delivery Status Management"
        />

        <Card
          padding="lg"
          className="flex flex-col items-center justify-center text-center gap-4 py-12"
        >
          <Icon name="local_shipping" className="text-3xl text-on-surface-variant" />
          <div className="space-y-1">
            <h2 className="font-title text-title-lg text-on-surface">Delivery order not found</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              No assigned delivery matching &ldquo;{id}&rdquo; was found on your route.
            </p>
          </div>
          <Button to="/delivery/orders" variant="primary" size="md">
            Back to Assigned Orders
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <DeliveryStatusForm
      key={order.id}
      order={order}
      onUpdateStatus={updateDeliveryStatus}
    />
  )
}
