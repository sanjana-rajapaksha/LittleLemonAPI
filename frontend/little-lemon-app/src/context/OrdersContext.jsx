import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  createOrder,
  getOrderById as fetchOrderByIdRequest,
  getOrders,
} from '../services'
import { OrdersContext } from './ordersContextObject'
import { useAuth } from './useAuth'

/**
 * Provides authenticated customer orders backed by the Django Orders API.
 * Handles listing orders, fetching individual order details, and creating orders.
 */
export function OrdersProvider({ children }) {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const refreshOrders = useCallback(async () => {
    if (!isAuthenticated) {
      return []
    }

    setIsLoading(true)
    setError('')
    try {
      const fetchedOrders = await getOrders()
      setOrders(fetchedOrders)
      return fetchedOrders
    } catch (err) {
      console.error('Error fetching orders:', err)
      setError('Unable to load your orders right now. Please try again.')
      return []
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isInitializing || !isAuthenticated) return

    let isMounted = true

    const loadOrders = async () => {
      setIsLoading(true)
      setError('')
      try {
        const fetchedOrders = await getOrders()
        if (!isMounted) return
        setOrders(fetchedOrders)
      } catch (err) {
        if (!isMounted) return
        console.error('Error fetching orders:', err)
        setError('Unable to load your orders right now. Please try again.')
      } finally {
        if (isMounted) {
          setIsLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, isInitializing, user?.id])

  const placeOrder = useCallback(async (deliveryPayload) => {
    const createdOrder = await createOrder(deliveryPayload)
    setOrders((prev) => [
      createdOrder,
      ...prev.filter((order) => String(order.id) !== String(createdOrder.id)),
    ])
    return createdOrder
  }, [])

  const fetchOrderById = useCallback(async (id) => {
    const order = await fetchOrderByIdRequest(id)
    setOrders((prev) => {
      const exists = prev.some((existing) => String(existing.id) === String(order.id))
      if (exists) {
        return prev.map((existing) =>
          String(existing.id) === String(order.id) ? order : existing
        )
      }
      return [order, ...prev]
    })
    return order
  }, [])

  const visibleOrders = useMemo(
    () => (isAuthenticated ? orders : []),
    [isAuthenticated, orders]
  )

  const getOrderById = useCallback(
    (id) =>
      visibleOrders.find((order) => String(order.id) === String(id)) || null,
    [visibleOrders]
  )

  const value = useMemo(
    () => ({
      orders: visibleOrders,
      isLoading: isAuthenticated ? isLoading : false,
      error: isAuthenticated ? error : '',
      refreshOrders,
      placeOrder,
      fetchOrderById,
      getOrderById,
    }),
    [
      visibleOrders,
      isAuthenticated,
      isLoading,
      error,
      refreshOrders,
      placeOrder,
      fetchOrderById,
      getOrderById,
    ]
  )

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  )
}

export default OrdersProvider
