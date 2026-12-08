import { useCallback, useMemo, useReducer } from 'react'
import { CartContext } from './cartContextObject'
import {
  CART_ACTIONS,
  calculateCartTotals,
  cartReducer,
  initialCartState,
} from './cartReducer'

/**
 * Provides cart items, mutation helpers, and derived pricing totals
 * across customer-facing routes.
 */
export function CartProvider({ children, initialItems }) {
  const [state, dispatch] = useReducer(
    cartReducer,
    initialItems ? { items: initialItems } : initialCartState
  )

  const addItem = useCallback((item, quantity = 1, options = {}) => {
    dispatch({
      type: CART_ACTIONS.ADD_ITEM,
      payload: {
        ...item,
        quantity,
        note: options.note ?? item.note ?? '',
        addons: options.addons ?? item.addons ?? [],
      },
    })
  }, [])

  const increaseQuantity = useCallback((cartItemId) => {
    dispatch({
      type: CART_ACTIONS.INCREASE_QUANTITY,
      payload: { cartItemId },
    })
  }, [])

  const decreaseQuantity = useCallback((cartItemId) => {
    dispatch({
      type: CART_ACTIONS.DECREASE_QUANTITY,
      payload: { cartItemId },
    })
  }, [])

  const removeItem = useCallback((cartItemId) => {
    dispatch({
      type: CART_ACTIONS.REMOVE_ITEM,
      payload: { cartItemId },
    })
  }, [])

  const clearCart = useCallback(() => {
    dispatch({ type: CART_ACTIONS.CLEAR_CART })
  }, [])

  const totals = useMemo(() => calculateCartTotals(state.items), [state.items])

  const value = useMemo(
    () => ({
      items: state.items,
      ...totals,
      addItem,
      increaseQuantity,
      decreaseQuantity,
      removeItem,
      clearCart,
    }),
    [
      state.items,
      totals,
      addItem,
      increaseQuantity,
      decreaseQuantity,
      removeItem,
      clearCart,
    ]
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export default CartProvider
