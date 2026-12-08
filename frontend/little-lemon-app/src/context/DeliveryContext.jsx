import { useCallback, useMemo, useState } from 'react'
import { DELIVERY_ASSIGNED_ORDERS, DELIVERY_KPI_METRICS } from '../data'
import {
  applyDeliveryStatusUpdate,
  DeliveryContext,
  findDeliveryOrderById,
} from './deliveryContextObject'

function getInitialCompletedBaseline() {
  const metric = DELIVERY_KPI_METRICS.find((item) => item.key === 'completed-today')
  const parsed = Number.parseInt(metric?.value, 10)
  return Number.isFinite(parsed) ? parsed : 9
}

const COMPLETED_BASELINE_COUNT = getInitialCompletedBaseline()

function createInitialDeliveryOrders() {
  return DELIVERY_ASSIGNED_ORDERS.map((order) => ({
    ...order,
    packageItems: (order.packageItems || []).map((item) => ({ ...item })),
    milestones: (order.milestones || []).map((milestone) => ({ ...milestone })),
  }))
}

/**
 * In-memory Delivery Crew state provider seeded from static DELIVERY_ASSIGNED_ORDERS
 * and DELIVERY_KPI_METRICS baseline without browser storage or backend API calls.
 */
export function DeliveryProvider({ children }) {
  const [deliveryOrders, setDeliveryOrders] = useState(createInitialDeliveryOrders)

  const getDeliveryOrderById = useCallback(
    (id) => findDeliveryOrderById(deliveryOrders, id),
    [deliveryOrders]
  )

  const updateDeliveryStatus = useCallback((orderId, milestoneValue, handoffNote) => {
    setDeliveryOrders((prev) =>
      applyDeliveryStatusUpdate(prev, orderId, milestoneValue, handoffNote)
    )
  }, [])

  const value = useMemo(
    () => ({
      deliveryOrders,
      completedBaselineCount: COMPLETED_BASELINE_COUNT,
      getDeliveryOrderById,
      updateDeliveryStatus,
    }),
    [deliveryOrders, getDeliveryOrderById, updateDeliveryStatus]
  )

  return <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>
}
