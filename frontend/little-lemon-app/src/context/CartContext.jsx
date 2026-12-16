import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from 'react'
import {
  addCartItem,
  clearCartItems,
  getCartItems,
  removeCartItem,
  updateCartItemQuantity,
} from '../services'
import { CartContext } from './cartContextObject'
import {
  CART_ACTIONS,
  calculateCartTotals,
  cartReducer,
  initialCartState,
} from './cartReducer'
import { useAuth } from './useAuth'

function extractCartErrorMessage(err, fallback) {
  const data = err?.response?.data
  if (data && typeof data === 'object') {
    if (Array.isArray(data.menuitem) && data.menuitem[0]) {
      return data.menuitem[0]
    }
    if (Array.isArray(data.quantity) && data.quantity[0]) {
      return data.quantity[0]
    }
    if (typeof data.message === 'string' && data.message) {
      return data.message
    }
    if (typeof data.detail === 'string' && data.detail) {
      return data.detail
    }
  }
  return err?.message || fallback
}

/**
 * Provides shopping cart items, mutation helpers, and derived pricing totals.
 * Synchronizes directly with the Django Cart API when authenticated and keeps
 * guest browsing functional before sign-in.
 */
export function CartProvider({ children, initialItems }) {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const [state, dispatch] = useReducer(
    cartReducer,
    initialItems ? { items: initialItems } : initialCartState
  )
  const [isLoading, setIsLoading] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [error, setError] = useState('')

  const itemsRef = useRef(state.items)
  const prevAuthRef = useRef(false)
  const guestItemsRef = useRef([])

  useEffect(() => {
    itemsRef.current = state.items
  }, [state.items])

  const refreshCart = useCallback(async () => {
    if (!isAuthenticated) {
      return []
    }

    setIsLoading(true)
    setError('')
    try {
      const backendItems = await getCartItems()
      dispatch({ type: CART_ACTIONS.SET_ITEMS, payload: backendItems })
      return backendItems
    } catch (err) {
      console.error('Error fetching cart items:', err)
      setError('Unable to load your cart right now. Please try again.')
      return itemsRef.current
    } finally {
      setIsLoading(false)
    }
  }, [isAuthenticated])

  useEffect(() => {
    if (isInitializing) return

    let isMounted = true

    const syncOnAuthChange = async () => {
      if (isAuthenticated) {
        setIsLoading(true)
        setError('')
        try {
          if (guestItemsRef.current.length > 0) {
            const pendingGuestItems = [...guestItemsRef.current]
            guestItemsRef.current = []
            const skippedUnavailable = []
            for (const guestItem of pendingGuestItems) {
              const menuItemId = guestItem.menuItemId ?? guestItem.id
              if (menuItemId) {
                try {
                  await addCartItem(menuItemId, guestItem.quantity)
                } catch (syncErr) {
                  if (syncErr?.response?.status === 400) {
                    skippedUnavailable.push(guestItem.title || `Item #${menuItemId}`)
                  } else {
                    throw syncErr
                  }
                }
              }
            }
            if (skippedUnavailable.length > 0 && isMounted) {
              setError(
                `Some dishes could not be added because they are currently unavailable: ${skippedUnavailable.join(', ')}.`
              )
            }
          }

          const backendItems = await getCartItems()
          if (!isMounted) return
          dispatch({ type: CART_ACTIONS.SET_ITEMS, payload: backendItems })
        } catch (err) {
          if (!isMounted) return
          console.error('Error syncing cart with Django:', err)
          setError('Unable to load your saved cart right now.')
        } finally {
          if (isMounted) {
            setIsLoading(false)
          }
        }
      } else if (prevAuthRef.current) {
        // User signed out — clear any previous customer's cart data
        guestItemsRef.current = []
        dispatch({ type: CART_ACTIONS.CLEAR_CART })
        setError('')
      }

      prevAuthRef.current = isAuthenticated
    }

    syncOnAuthChange()

    return () => {
      isMounted = false
    }
  }, [isAuthenticated, isInitializing, user?.id])

  const addItem = useCallback(
    async (item, quantity = 1, options = {}) => {
      setError('')
      const menuItemId = item.menuItemId ?? item.id
      const note = options.note ?? item.note ?? ''
      const addons = options.addons ?? item.addons ?? []

      if (item?.available === false) {
        const unavailableMessage = `"${item.title || 'This dish'}" is currently unavailable and cannot be added to your cart.`
        setError(unavailableMessage)
        throw new Error(unavailableMessage)
      }

      if (isAuthenticated && menuItemId) {
        setIsSyncing(true)
        try {
          const savedItem = await addCartItem(menuItemId, quantity)
          dispatch({
            type: CART_ACTIONS.UPSERT_ITEM,
            payload: {
              ...savedItem,
              image: savedItem.image || item.image || '',
              note: String(note || '').trim(),
              addons,
            },
          })
          return savedItem
        } catch (err) {
          console.error('Error adding item to backend cart:', err)
          setError(
            extractCartErrorMessage(
              err,
              'Unable to add item to your cart. Please try again.'
            )
          )
          throw err
        } finally {
          setIsSyncing(false)
        }
      }

      const payload = {
        ...item,
        menuItemId,
        quantity,
        note,
        addons,
      }
      dispatch({ type: CART_ACTIONS.ADD_ITEM, payload })
      guestItemsRef.current = [...guestItemsRef.current, payload]
      return payload
    },
    [isAuthenticated]
  )

  const increaseQuantity = useCallback(
    async (cartItemId) => {
      setError('')
      const target = itemsRef.current.find((item) => item.cartItemId === cartItemId)
      if (!target) return

      if (isAuthenticated && target.backendId) {
        setIsSyncing(true)
        try {
          const updated = await updateCartItemQuantity(
            target.backendId,
            target.quantity + 1
          )
          dispatch({ type: CART_ACTIONS.UPSERT_ITEM, payload: updated })
        } catch (err) {
          console.error('Error updating cart quantity:', err)
          setError(
            extractCartErrorMessage(
              err,
              'Unable to update item quantity. Please try again.'
            )
          )
          if (err?.response?.status === 400) {
            try {
              const latestItems = await getCartItems()
              dispatch({ type: CART_ACTIONS.SET_ITEMS, payload: latestItems })
            } catch {
              // Keep existing cart state if refresh also fails
            }
          }
        } finally {
          setIsSyncing(false)
        }
        return
      }

      dispatch({
        type: CART_ACTIONS.INCREASE_QUANTITY,
        payload: { cartItemId },
      })
    },
    [isAuthenticated]
  )

  const decreaseQuantity = useCallback(
    async (cartItemId) => {
      setError('')
      const target = itemsRef.current.find((item) => item.cartItemId === cartItemId)
      if (!target) return

      if (isAuthenticated && target.backendId) {
        setIsSyncing(true)
        try {
          if (target.quantity <= 1) {
            await removeCartItem(target.backendId)
            dispatch({
              type: CART_ACTIONS.REMOVE_ITEM,
              payload: { cartItemId },
            })
          } else {
            const updated = await updateCartItemQuantity(
              target.backendId,
              target.quantity - 1
            )
            dispatch({ type: CART_ACTIONS.UPSERT_ITEM, payload: updated })
          }
        } catch (err) {
          console.error('Error updating cart quantity:', err)
          setError(
            extractCartErrorMessage(
              err,
              'Unable to update item quantity. Please try again.'
            )
          )
          if (err?.response?.status === 400) {
            try {
              const latestItems = await getCartItems()
              dispatch({ type: CART_ACTIONS.SET_ITEMS, payload: latestItems })
            } catch {
              // Keep existing cart state if refresh also fails
            }
          }
        } finally {
          setIsSyncing(false)
        }
        return
      }

      dispatch({
        type: CART_ACTIONS.DECREASE_QUANTITY,
        payload: { cartItemId },
      })
    },
    [isAuthenticated]
  )

  const removeItem = useCallback(
    async (cartItemId) => {
      setError('')
      const target = itemsRef.current.find((item) => item.cartItemId === cartItemId)

      if (isAuthenticated && target?.backendId) {
        setIsSyncing(true)
        try {
          await removeCartItem(target.backendId)
          dispatch({
            type: CART_ACTIONS.REMOVE_ITEM,
            payload: { cartItemId },
          })
        } catch (err) {
          console.error('Error removing cart item:', err)
          setError('Unable to remove item from your cart. Please try again.')
        } finally {
          setIsSyncing(false)
        }
        return
      }

      dispatch({
        type: CART_ACTIONS.REMOVE_ITEM,
        payload: { cartItemId },
      })
    },
    [isAuthenticated]
  )

  const clearCart = useCallback(
    async ({ skipBackend = false } = {}) => {
      setError('')

      if (isAuthenticated && !skipBackend) {
        setIsSyncing(true)
        try {
          await clearCartItems()
        } catch (err) {
          console.error('Error clearing backend cart:', err)
          setError('Unable to clear your cart. Please try again.')
          setIsSyncing(false)
          return
        } finally {
          setIsSyncing(false)
        }
      }

      guestItemsRef.current = []
      dispatch({ type: CART_ACTIONS.CLEAR_CART })
    },
    [isAuthenticated]
  )

  const totals = useMemo(() => calculateCartTotals(state.items), [state.items])

  const value = useMemo(
    () => ({
      items: state.items,
      ...totals,
      isLoading,
      isSyncing,
      error,
      refreshCart,
      addItem,
      increaseQuantity,
      decreaseQuantity,
      removeItem,
      clearCart,
    }),
    [
      state.items,
      totals,
      isLoading,
      isSyncing,
      error,
      refreshCart,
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
