import { useCallback, useMemo, useState } from 'react'
import { CUSTOMER_ORDERS } from '../data'
import { OrdersContext } from './ordersContextObject'

function normalizeDemoOrder(snapshot) {
  const itemsSummary = (snapshot.items || [])
    .map((item) => `${item.quantity}x ${item.title}`)
    .join(', ')

  return {
    id: snapshot.id,
    orderCode: `#${snapshot.id}`,
    isDemoSessionOrder: true,
    placedAt: `${snapshot.date} · Demo session`,
    placedDetail: `Confirmed ${snapshot.date} · Demonstration preview`,
    itemsSummary,
    itemCount: snapshot.itemCount,
    status: 'Demo Confirmed',
    statusVariant: 'info',
    driverName: null,
    subtotal: snapshot.subtotal,
    deliveryFee: snapshot.deliveryFee,
    tax: snapshot.estimatedTax,
    total: snapshot.total,
    items: (snapshot.items || []).map((item) => ({
      id: item.id,
      menuItemId: item.menuItemId,
      title: item.title,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.lineTotal,
      addons: item.addons || [],
      note: item.note || '',
    })),
    deliveryAddress: snapshot.delivery
      ? {
          recipient: snapshot.delivery.fullName,
          street: snapshot.delivery.streetAddress,
          cityStateZip: '',
          phone: snapshot.delivery.phone,
          note: snapshot.delivery.deliveryInstructions || '',
        }
      : null,
    progressSteps: [
      {
        key: 'confirmed',
        label: 'Confirmed',
        timestamp: snapshot.date,
        state: 'completed',
        icon: 'check',
      },
      {
        key: 'preparing',
        label: 'Preparing',
        timestamp: 'Demo preview',
        state: 'upcoming',
        icon: 'skillet',
      },
      {
        key: 'out_for_delivery',
        label: 'Out for Delivery',
        timestamp: 'Demo preview',
        state: 'upcoming',
        icon: 'delivery_dining',
      },
      {
        key: 'delivered',
        label: 'Delivered',
        timestamp: 'Demo preview',
        state: 'upcoming',
        icon: 'home',
      },
    ],
  }
}

/**
 * In-memory demonstration orders provider seeded with sample CUSTOMER_ORDERS.
 * Registers session demo orders without browser storage; designed to be swapped
 * for Django API queries in Phase 5.
 */
export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState(CUSTOMER_ORDERS)

  const addDemoOrder = useCallback((snapshot) => {
    const normalized = normalizeDemoOrder(snapshot)
    setOrders((prev) => [normalized, ...prev])
    return normalized
  }, [])

  const getOrderById = useCallback(
    (id) => orders.find((order) => String(order.id) === String(id)) || null,
    [orders]
  )

  const value = useMemo(
    () => ({
      orders,
      addDemoOrder,
      getOrderById,
    }),
    [orders, addDemoOrder, getOrderById]
  )

  return (
    <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>
  )
}

export default OrdersProvider
