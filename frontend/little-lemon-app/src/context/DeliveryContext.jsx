import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  getOrderById as fetchOrderByIdRequest,
  getOrders,
  updateOrderStatus as updateOrderStatusRequest,
} from '../services'
import {
  DeliveryContext,
  filterOrdersForDeliveryCrew,
  findDeliveryOrderById,
} from './deliveryContextObject'
import { useAuth } from './useAuth'

/**
 * Delivery Crew state provider backed by the Django Orders API (`GET /api/orders`,
 * `GET /api/orders/:id`, and `PATCH /api/orders/:id`).
 */
export function DeliveryProvider({ children }) {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const userId = user?.id ?? null
  const isDeliveryCrewUser = Boolean(
    isAuthenticated && user?.isDeliveryCrew && userId !== null
  )

  const [deliveryOrders, setDeliveryOrders] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const refreshDeliveryOrders = useCallback(async () => {
    if (!isDeliveryCrewUser) {
      return []
    }

    setIsLoading(true)
    setError('')
    try {
      const fetchedOrders = await getOrders()
      const assignedOrders = filterOrdersForDeliveryCrew(fetchedOrders, userId)
      setDeliveryOrders(assignedOrders)
      return assignedOrders
    } catch (err) {
      console.error('Error loading assigned delivery orders:', err)
      setError('Unable to load assigned deliveries right now. Please try again.')
      return []
    } finally {
      setIsLoading(false)
    }
  }, [isDeliveryCrewUser, userId])

  useEffect(() => {
    if (isInitializing || !isDeliveryCrewUser) {
      return
    }

    let isMounted = true

    const loadInitialDeliveries = async () => {
      setIsLoading(true)
      setError('')
      try {
        const fetchedOrders = await getOrders()
        if (!isMounted) return
        setDeliveryOrders(filterOrdersForDeliveryCrew(fetchedOrders, userId))
      } catch (err) {
        if (!isMounted) return
        console.error('Error loading assigned delivery orders:', err)
        setError('Unable to load assigned deliveries right now. Please try again.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadInitialDeliveries()

    return () => {
      isMounted = false
    }
  }, [isInitializing, isDeliveryCrewUser, userId])

  const fetchDeliveryOrderById = useCallback(
    async (id) => {
      if (!isDeliveryCrewUser || id === null || id === undefined || String(id).trim() === '') {
        return null
      }

      const fetchedOrder = await fetchOrderByIdRequest(id)
      const isAssignedToCurrentUser =
        fetchedOrder?.deliveryCrewId !== null &&
        fetchedOrder?.deliveryCrewId !== undefined &&
        String(fetchedOrder.deliveryCrewId) === String(userId)

      if (!isAssignedToCurrentUser) {
        return null
      }

      setDeliveryOrders((prev) => {
        const exists = prev.some(
          (existing) => String(existing.id) === String(fetchedOrder.id)
        )
        if (exists) {
          return prev.map((existing) =>
            String(existing.id) === String(fetchedOrder.id) ? fetchedOrder : existing
          )
        }
        return [fetchedOrder, ...prev]
      })

      return fetchedOrder
    },
    [isDeliveryCrewUser, userId]
  )

  const markOrderDelivered = useCallback(
    async (id) => {
      if (!isDeliveryCrewUser || id === null || id === undefined || String(id).trim() === '') {
        return null
      }

      // Delivery Crew PATCH returns only `{ status: true }`, so refresh from Django afterward.
      await updateOrderStatusRequest(id, true)
      const refreshedOrders = await refreshDeliveryOrders()
      const updatedOrder = findDeliveryOrderById(refreshedOrders, id)

      if (updatedOrder) {
        return updatedOrder
      }

      return fetchDeliveryOrderById(id)
    },
    [isDeliveryCrewUser, refreshDeliveryOrders, fetchDeliveryOrderById]
  )

  const visibleDeliveryOrders = useMemo(
    () => (isDeliveryCrewUser ? deliveryOrders : []),
    [isDeliveryCrewUser, deliveryOrders]
  )

  const getDeliveryOrderById = useCallback(
    (id) => findDeliveryOrderById(visibleDeliveryOrders, id),
    [visibleDeliveryOrders]
  )

  const updateDeliveryStatus = useCallback(
    async (orderId, statusOrMilestone) => {
      if (statusOrMilestone === 'delivered' || statusOrMilestone === true) {
        return markOrderDelivered(orderId)
      }
      return null
    },
    [markOrderDelivered]
  )

  const value = useMemo(
    () => ({
      deliveryOrders: visibleDeliveryOrders,
      isLoading: isDeliveryCrewUser ? isLoading : false,
      error: isDeliveryCrewUser ? error : '',
      completedBaselineCount: 0,
      refreshDeliveryOrders,
      fetchDeliveryOrderById,
      markOrderDelivered,
      getDeliveryOrderById,
      updateDeliveryStatus,
    }),
    [
      visibleDeliveryOrders,
      isDeliveryCrewUser,
      isLoading,
      error,
      refreshDeliveryOrders,
      fetchDeliveryOrderById,
      markOrderDelivered,
      getDeliveryOrderById,
      updateDeliveryStatus,
    ]
  )

  return <DeliveryContext.Provider value={value}>{children}</DeliveryContext.Provider>
}
