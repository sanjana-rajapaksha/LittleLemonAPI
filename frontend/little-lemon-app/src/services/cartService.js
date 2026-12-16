import apiClient from './apiClient'
import { mapMenuItem } from './menuService'

export const mapCartItem = (apiItem) => {
  const details = apiItem?.menuitem_details
    ? mapMenuItem(apiItem.menuitem_details)
    : null
  const unitPrice = Number(apiItem?.unit_price ?? details?.price ?? 0)
  const quantity = Math.max(1, Number(apiItem?.quantity) || 1)

  return {
    cartItemId: String(apiItem.id),
    backendId: apiItem.id,
    menuItemId: apiItem.menuitem,
    title: details?.title || `Menu Item #${apiItem.menuitem}`,
    basePrice: unitPrice,
    price: unitPrice,
    lineTotal: Number(apiItem?.price) || unitPrice * quantity,
    quantity,
    available: details ? details.available !== false : true,
    image: details?.image || '',
    imageAlt: details?.imageAlt || details?.title || '',
    note: '',
    addons: [],
  }
}

export const getCartItems = async () => {
  const allItems = []
  let nextUrl = '/cart/menu-items'

  while (nextUrl) {
    const response = await apiClient.get(nextUrl)
    const data = response.data
    const pageItems = Array.isArray(data) ? data : data?.results || []
    allItems.push(...pageItems)
    nextUrl = Array.isArray(data) ? null : data?.next || null
  }

  return allItems.map(mapCartItem)
}

export const addCartItem = async (menuItemId, quantity = 1) => {
  const response = await apiClient.post('/cart/menu-items', {
    menuitem: Number(menuItemId),
    quantity: Math.max(1, Number(quantity) || 1),
  })
  return mapCartItem(response.data)
}

export const updateCartItemQuantity = async (cartItemId, quantity) => {
  const response = await apiClient.patch(`/cart/menu-items/${cartItemId}`, {
    quantity: Math.max(1, Number(quantity) || 1),
  })
  return mapCartItem(response.data)
}

export const removeCartItem = async (cartItemId) => {
  await apiClient.delete(`/cart/menu-items/${cartItemId}`)
}

export const clearCartItems = async () => {
  await apiClient.delete('/cart/menu-items')
}
