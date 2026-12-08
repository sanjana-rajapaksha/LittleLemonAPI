import { useContext } from 'react'
import { OrdersContext } from './ordersContextObject'

export function useOrders() {
  const context = useContext(OrdersContext)
  if (!context) {
    throw new Error('useOrders must be used within an OrdersProvider')
  }
  return context
}

export default useOrders
