export const DELIVERY_FEE = 3.5
export const TAX_RATE = 0.09

export const CART_ACTIONS = {
  SET_ITEMS: 'SET_ITEMS',
  UPSERT_ITEM: 'UPSERT_ITEM',
  ADD_ITEM: 'ADD_ITEM',
  INCREASE_QUANTITY: 'INCREASE_QUANTITY',
  DECREASE_QUANTITY: 'DECREASE_QUANTITY',
  REMOVE_ITEM: 'REMOVE_ITEM',
  CLEAR_CART: 'CLEAR_CART',
}

export const roundCurrency = (value) =>
  Math.round((Number(value) + Number.EPSILON) * 100) / 100

export const DEFAULT_CART_ITEMS = []

export const initialCartState = {
  items: DEFAULT_CART_ITEMS,
}

const buildCartItemId = (menuItemId, addons = [], note = '') => {
  const addonKey = [...addons]
    .map((addon) => addon.id || addon.label)
    .sort()
    .join(',')
  const normalizedNote = String(note || '')
    .trim()
    .toLowerCase()
  return `${menuItemId}:${addonKey}:${normalizedNote}`
}

export function calculateCartTotals(items = []) {
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = roundCurrency(
    items.reduce((sum, item) => sum + roundCurrency(item.price * item.quantity), 0)
  )
  const deliveryFee = itemCount > 0 ? DELIVERY_FEE : 0
  const estimatedTax = itemCount > 0 ? roundCurrency(subtotal * TAX_RATE) : 0
  const total = roundCurrency(subtotal + deliveryFee + estimatedTax)

  return {
    itemCount,
    subtotal,
    deliveryFee,
    estimatedTax,
    total,
  }
}

export function cartReducer(state, action) {
  switch (action.type) {
    case CART_ACTIONS.SET_ITEMS: {
      const nextItems = Array.isArray(action.payload) ? action.payload : []
      return { ...state, items: nextItems }
    }

    case CART_ACTIONS.UPSERT_ITEM: {
      const incoming = action.payload
      if (!incoming) return state

      const existingIndex = state.items.findIndex(
        (item) =>
          item.cartItemId === incoming.cartItemId ||
          (incoming.backendId && item.backendId === incoming.backendId) ||
          (incoming.menuItemId && item.menuItemId === incoming.menuItemId)
      )

      if (existingIndex !== -1) {
        const updatedItems = state.items.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                ...incoming,
                image: incoming.image || item.image || '',
                note: incoming.note || item.note || '',
                addons:
                  incoming.addons && incoming.addons.length > 0
                    ? incoming.addons
                    : item.addons || [],
              }
            : item
        )
        return { ...state, items: updatedItems }
      }

      return { ...state, items: [...state.items, incoming] }
    }

    case CART_ACTIONS.ADD_ITEM: {
      const {
        menuItemId,
        id,
        title,
        price,
        basePrice,
        image,
        note = '',
        addons = [],
        quantity = 1,
      } = action.payload

      const resolvedMenuItemId = menuItemId ?? id
      const resolvedBasePrice = Number(basePrice ?? price ?? 0)
      const addonsTotal = addons.reduce(
        (sum, addon) => sum + Number(addon.price || 0),
        0
      )
      const unitPrice = roundCurrency(resolvedBasePrice + addonsTotal)
      const normalizedQuantity = Math.max(1, Number(quantity) || 1)
      const cartItemId = buildCartItemId(resolvedMenuItemId, addons, note)

      const existingIndex = state.items.findIndex(
        (item) => item.cartItemId === cartItemId
      )

      if (existingIndex !== -1) {
        const updatedItems = state.items.map((item, idx) =>
          idx === existingIndex
            ? {
                ...item,
                quantity: item.quantity + normalizedQuantity,
                image: image || item.image || '',
              }
            : item
        )
        return { ...state, items: updatedItems }
      }

      const newItem = {
        cartItemId,
        menuItemId: resolvedMenuItemId,
        title,
        basePrice: resolvedBasePrice,
        price: unitPrice,
        quantity: normalizedQuantity,
        image: image || '',
        note: String(note || '').trim(),
        addons,
      }

      return { ...state, items: [...state.items, newItem] }
    }

    case CART_ACTIONS.INCREASE_QUANTITY: {
      const { cartItemId } = action.payload
      return {
        ...state,
        items: state.items.map((item) =>
          item.cartItemId === cartItemId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        ),
      }
    }

    case CART_ACTIONS.DECREASE_QUANTITY: {
      const { cartItemId } = action.payload
      const updatedItems = state.items.reduce((acc, item) => {
        if (item.cartItemId !== cartItemId) {
          acc.push(item)
          return acc
        }
        if (item.quantity > 1) {
          acc.push({ ...item, quantity: item.quantity - 1 })
        }
        return acc
      }, [])

      return { ...state, items: updatedItems }
    }

    case CART_ACTIONS.REMOVE_ITEM: {
      const { cartItemId } = action.payload
      return {
        ...state,
        items: state.items.filter((item) => item.cartItemId !== cartItemId),
      }
    }

    case CART_ACTIONS.CLEAR_CART:
      return { ...state, items: [] }

    default:
      return state
  }
}
