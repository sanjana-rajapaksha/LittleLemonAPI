import apiClient from './apiClient'
import { mapMenuItem } from './menuService'

const roundMoney = (value) =>
  Math.round((Number(value || 0) + Number.EPSILON) * 100) / 100

export const formatOrderDate = (dateValue) => {
  if (!dateValue) return ''
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(String(dateValue))
    ? new Date(`${dateValue}T00:00:00`)
    : new Date(dateValue)

  if (Number.isNaN(parsed.getTime())) {
    return String(dateValue)
  }

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export const mapOrderItem = (apiItem) => {
  const details = apiItem?.menuitem_details
    ? mapMenuItem(apiItem.menuitem_details)
    : null
  const quantity = Math.max(1, Number(apiItem?.quantity) || 1)
  const unitPrice = Number(apiItem?.unit_price ?? details?.price ?? 0)
  const lineTotal = Number(apiItem?.price ?? roundMoney(unitPrice * quantity))

  return {
    id: apiItem.id,
    menuItemId: apiItem.menuitem,
    title: details?.title || `Menu Item #${apiItem.menuitem}`,
    image: details?.image || '',
    imageAlt: details?.imageAlt || details?.title || '',
    quantity,
    unitPrice,
    lineTotal,
    addons: [],
    note: '',
    menuItem: details,
  }
}

function buildProgressSteps(apiOrder, formattedDate) {
  const isDelivered = Boolean(apiOrder?.status)
  const hasCrew = Boolean(apiOrder?.delivery_crew)

  if (isDelivered) {
    return [
      {
        key: 'confirmed',
        label: 'Confirmed',
        timestamp: formattedDate,
        state: 'completed',
        icon: 'check',
      },
      {
        key: 'preparing',
        label: 'Preparing',
        timestamp: 'Completed',
        state: 'completed',
        icon: 'skillet',
      },
      {
        key: 'out_for_delivery',
        label: 'Out for Delivery',
        timestamp: 'Completed',
        state: 'completed',
        icon: 'delivery_dining',
      },
      {
        key: 'delivered',
        label: 'Delivered',
        timestamp: formattedDate,
        state: 'completed',
        icon: 'home',
      },
    ]
  }

  if (hasCrew) {
    return [
      {
        key: 'confirmed',
        label: 'Confirmed',
        timestamp: formattedDate,
        state: 'completed',
        icon: 'check',
      },
      {
        key: 'preparing',
        label: 'Preparing',
        timestamp: 'Completed',
        state: 'completed',
        icon: 'skillet',
      },
      {
        key: 'out_for_delivery',
        label: 'Out for Delivery',
        timestamp: 'In progress',
        state: 'current',
        icon: 'delivery_dining',
      },
      {
        key: 'delivered',
        label: 'Delivered',
        timestamp: 'Pending',
        state: 'upcoming',
        icon: 'home',
      },
    ]
  }

  return [
    {
      key: 'confirmed',
      label: 'Confirmed',
      timestamp: formattedDate,
      state: 'completed',
      icon: 'check',
    },
    {
      key: 'preparing',
      label: 'Preparing',
      timestamp: 'In progress',
      state: 'current',
      icon: 'skillet',
    },
    {
      key: 'out_for_delivery',
      label: 'Out for Delivery',
      timestamp: 'Pending',
      state: 'upcoming',
      icon: 'delivery_dining',
    },
    {
      key: 'delivered',
      label: 'Delivered',
      timestamp: 'Pending',
      state: 'upcoming',
      icon: 'home',
    },
  ]
}

export const mapOrder = (apiOrder) => {
  const items = Array.isArray(apiOrder?.items)
    ? apiOrder.items.map(mapOrderItem)
    : []
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const itemsSummary =
    items.length > 0
      ? items.map((item) => `${item.quantity}x ${item.title}`).join(', ')
      : 'No items'
  const subtotal = roundMoney(
    items.reduce((sum, item) => sum + item.lineTotal, 0)
  )
  const deliveryFee = roundMoney(Number(apiOrder?.delivery_fee ?? 0))
  const total = roundMoney(Number(apiOrder?.total ?? subtotal + deliveryFee))
  const formattedDate = formatOrderDate(apiOrder?.date)
  const isDelivered = Boolean(apiOrder?.status)
  const hasCrew = Boolean(apiOrder?.delivery_crew)

  const status = isDelivered
    ? 'Delivered'
    : hasCrew
      ? 'Out for Delivery'
      : 'Preparing'
  const statusVariant = isDelivered ? 'success' : hasCrew ? 'info' : 'warning'

  const hasDeliverySnapshot = Boolean(
    apiOrder?.delivery_address_line_1 ||
      apiOrder?.delivery_phone ||
      apiOrder?.delivery_full_name
  )

  const deliveryAddress = hasDeliverySnapshot
    ? {
        recipient: apiOrder.delivery_full_name || '',
        street: apiOrder.delivery_address_line_1 || '',
        addressLine2: apiOrder.delivery_address_line_2 || '',
        city: apiOrder.delivery_city || '',
        postalCode: apiOrder.delivery_postal_code || '',
        cityStateZip: [apiOrder.delivery_city, apiOrder.delivery_postal_code]
          .filter(Boolean)
          .join(' '),
        phone: apiOrder.delivery_phone || '',
        note: apiOrder.delivery_instructions || '',
      }
    : null

  const formattedAddress = deliveryAddress
    ? [
        deliveryAddress.street,
        deliveryAddress.addressLine2,
        deliveryAddress.cityStateZip,
      ]
        .filter(Boolean)
        .join(', ')
    : ''

  const customerUsername = apiOrder?.customer_username || ''
  const customerName =
    apiOrder?.customer_name ||
    apiOrder?.delivery_full_name ||
    customerUsername ||
    (apiOrder?.user ? `Customer #${apiOrder.user}` : 'Customer')

  return {
    id: apiOrder.id,
    orderCode: `#${apiOrder.id}`,
    userId: apiOrder.user,
    customerUsername,
    customerName,
    deliveryCrewId: apiOrder.delivery_crew ?? null,
    driverName:
      apiOrder.delivery_crew_name || apiOrder.delivery_crew_username || null,
    crewName:
      apiOrder.delivery_crew_name || apiOrder.delivery_crew_username || null,
    rawStatus: isDelivered,
    status,
    statusVariant,
    rawDate: apiOrder.date || '',
    date: formattedDate,
    time: formattedDate,
    placedAt: formattedDate,
    placedDetail: formattedDate ? `Placed on ${formattedDate}` : 'Order placed',
    items,
    itemCount,
    itemsSummary,
    subtotal,
    deliveryFee,
    total,
    deliveryAddress,
    address: formattedAddress,
    progressSteps: buildProgressSteps(apiOrder, formattedDate),
  }
}

export const getOrders = async () => {
  const allOrders = []
  let nextUrl = '/orders'

  while (nextUrl) {
    const response = await apiClient.get(nextUrl)
    const data = response.data
    const pageOrders = Array.isArray(data) ? data : data?.results || []
    allOrders.push(...pageOrders)
    nextUrl = Array.isArray(data) ? null : data?.next || null
  }

  return allOrders.map(mapOrder)
}

export const getOrderById = async (id) => {
  const response = await apiClient.get(`/orders/${id}`)
  return mapOrder(response.data)
}

export const createOrder = async (deliveryPayload) => {
  const body = deliveryPayload
    ? {
        delivery_full_name: deliveryPayload.fullName || '',
        delivery_phone: deliveryPayload.phone || '',
        delivery_address_line_1: deliveryPayload.addressLine1 || '',
        delivery_address_line_2: deliveryPayload.addressLine2 || '',
        delivery_city: deliveryPayload.city || '',
        delivery_postal_code: deliveryPayload.postalCode || '',
        delivery_instructions: deliveryPayload.deliveryInstructions || '',
      }
    : undefined

  const response = await apiClient.post('/orders', body)
  return mapOrder(response.data)
}

export const updateOrderStatus = async (id, delivered) => {
  const response = await apiClient.patch(`/orders/${id}`, {
    status: Boolean(delivered),
  })
  const data = response.data
  if (data && data.id !== undefined) {
    return mapOrder(data)
  }
  const isDelivered = Boolean(data?.status)
  return {
    id: Number(id) || id,
    rawStatus: isDelivered,
    status: isDelivered ? 'Delivered' : 'Out for Delivery',
    isPartial: true,
  }
}

export const mapDeliveryCrewMember = (member) => {
  const firstName = String(member?.first_name || '').trim()
  const lastName = String(member?.last_name || '').trim()
  const fullName = [firstName, lastName].filter(Boolean).join(' ')

  return {
    id: member.id,
    username: member.username || '',
    email: member.email || '',
    firstName,
    lastName,
    name: fullName || member.username || `Crew #${member.id}`,
  }
}

export const getDeliveryCrewMembers = async () => {
  const response = await apiClient.get('/groups/delivery-crew/users')
  const data = response.data
  const rawList = Array.isArray(data) ? data : data?.results || []
  return rawList.map(mapDeliveryCrewMember)
}

export const assignOrderDeliveryCrew = async (orderId, deliveryCrewId) => {
  const payload = {
    delivery_crew:
      deliveryCrewId !== null && deliveryCrewId !== undefined && deliveryCrewId !== ''
        ? Number(deliveryCrewId)
        : null,
  }
  const response = await apiClient.patch(`/orders/${orderId}`, payload)
  return mapOrder(response.data)
}
