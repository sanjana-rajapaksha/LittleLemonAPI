import { createContext } from 'react'

export const DeliveryContext = createContext(null)

export const VALID_DELIVERY_MILESTONES = ['picked_up', 'out_for_delivery', 'delivered']

function getStepTimestampMeta(milestone, fallbackMeta) {
  if (!milestone?.meta || milestone.meta === 'Next step' || milestone.meta === 'Current') {
    return fallbackMeta
  }
  return milestone.meta
}

/**
 * Case-insensitive lookup matching an order by `id` or `orderCode` (with or without `#`).
 */
export function findDeliveryOrderById(orders, id) {
  if (!id || !Array.isArray(orders)) {
    return null
  }

  const normalizedTarget = String(id).trim().replace(/^#/, '').toLowerCase()
  if (!normalizedTarget) {
    return null
  }

  return (
    orders.find((order) => {
      const normalizedId = String(order.id || '').trim().replace(/^#/, '').toLowerCase()
      const normalizedCode = String(order.orderCode || '').trim().replace(/^#/, '').toLowerCase()
      return normalizedId === normalizedTarget || normalizedCode === normalizedTarget
    }) || null
  )
}

/**
 * Immutably apply a delivery milestone update (`picked_up`, `out_for_delivery`, `delivered`)
 * and optional handoff note to a matching order. Returns the original array if either the
 * order ID or milestone value is invalid.
 */
export function applyDeliveryStatusUpdate(orders, orderId, milestoneValue, handoffNote) {
  if (!VALID_DELIVERY_MILESTONES.includes(milestoneValue)) {
    return orders
  }

  const targetOrder = findDeliveryOrderById(orders, orderId)
  if (!targetOrder) {
    return orders
  }

  const nextNote =
    typeof handoffNote === 'string' && handoffNote.trim().length > 0 ? handoffNote.trim() : null

  return orders.map((order) => {
    if (order.id !== targetOrder.id) {
      return order
    }

    const existingPickedUp = order.milestones?.find((m) => m.value === 'picked_up')
    const pickedUpTimeMeta = getStepTimestampMeta(existingPickedUp, 'Completed')

    let statusUpdate
    if (milestoneValue === 'picked_up') {
      statusUpdate = {
        status: 'Picked Up',
        statusVariant: 'info',
        primaryActionLabel: 'Update Status',
        timelineNote: order.timelineNote?.startsWith('Picked up')
          ? order.timelineNote
          : 'Picked up from kitchen',
        milestones: [
          {
            value: 'picked_up',
            title: 'Picked Up from Kitchen',
            description: 'Order verified and sealed',
            meta: pickedUpTimeMeta,
            metaTone: 'primary',
            completed: true,
          },
          {
            value: 'out_for_delivery',
            title: 'Out for Delivery',
            description: 'En route to customer address',
            meta: 'Next step',
            metaTone: 'muted',
            completed: false,
          },
          {
            value: 'delivered',
            title: 'Delivered',
            description: 'Handed to customer or concierge',
            meta: '',
            metaTone: 'muted',
            completed: false,
          },
        ],
      }
    } else if (milestoneValue === 'out_for_delivery') {
      statusUpdate = {
        status: 'Out for Delivery',
        statusVariant: 'info',
        primaryActionLabel: 'Mark Delivered',
        timelineNote: order.timelineNote?.startsWith('Picked up')
          ? order.timelineNote
          : 'En route to customer',
        milestones: [
          {
            value: 'picked_up',
            title: 'Picked Up from Kitchen',
            description: 'Order verified and sealed',
            meta: pickedUpTimeMeta,
            metaTone: 'muted',
            completed: true,
          },
          {
            value: 'out_for_delivery',
            title: 'Out for Delivery',
            description: 'En route to customer address',
            meta: 'Current',
            metaTone: 'primary',
            completed: false,
          },
          {
            value: 'delivered',
            title: 'Delivered',
            description: 'Handed to customer or concierge',
            meta: '',
            metaTone: 'muted',
            completed: false,
          },
        ],
      }
    } else {
      statusUpdate = {
        status: 'Delivered',
        statusVariant: 'success',
        primaryActionLabel: 'Delivered',
        timelineNote: 'Delivered',
        milestones: [
          {
            value: 'picked_up',
            title: 'Picked Up from Kitchen',
            description: 'Order verified and sealed',
            meta: pickedUpTimeMeta,
            metaTone: 'muted',
            completed: true,
          },
          {
            value: 'out_for_delivery',
            title: 'Out for Delivery',
            description: 'En route to customer address',
            meta: 'Completed',
            metaTone: 'muted',
            completed: true,
          },
          {
            value: 'delivered',
            title: 'Delivered',
            description: 'Handed to customer or concierge',
            meta: 'Completed',
            metaTone: 'primary',
            completed: true,
          },
        ],
      }
    }

    return {
      ...order,
      ...statusUpdate,
      ...(nextNote ? { handoffNote: nextNote } : {}),
    }
  })
}
