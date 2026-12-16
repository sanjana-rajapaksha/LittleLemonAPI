import { createContext } from 'react'

export const DeliveryContext = createContext(null)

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
      const normalizedId = String(order.id ?? '').trim().replace(/^#/, '').toLowerCase()
      const normalizedCode = String(order.orderCode ?? '').trim().replace(/^#/, '').toLowerCase()
      return normalizedId === normalizedTarget || normalizedCode === normalizedTarget
    }) || null
  )
}

/**
 * Ensures only orders explicitly assigned to the given delivery crew user ID
 * are surfaced in DeliveryContext (guards dual-role Manager + Delivery Crew accounts).
 */
export function filterOrdersForDeliveryCrew(orders, userId) {
  if (userId === null || userId === undefined || !Array.isArray(orders)) {
    return []
  }

  const normalizedUserId = String(userId)
  return orders.filter(
    (order) =>
      order?.deliveryCrewId !== null &&
      order?.deliveryCrewId !== undefined &&
      String(order.deliveryCrewId) === normalizedUserId
  )
}
