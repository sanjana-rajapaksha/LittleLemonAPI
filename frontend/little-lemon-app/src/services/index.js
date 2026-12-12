export {
  apiClient,
  API_BASE_URL,
  BACKEND_ORIGIN,
  getStoredToken,
  setStoredToken,
  clearStoredToken,
} from './apiClient'
export {
  login,
  loginRequest,
  registerRequest,
  fetchCurrentUser,
  updateCurrentUserRequest,
  logoutRequest,
  normalizeUser,
  getDefaultRouteForUser,
} from './authService'
export {
  getCustomerProfile,
  updateCustomerProfile,
  mapCustomerProfile,
  hasSavedDeliveryAddress,
} from './profileService'
export { getCategories } from './categoryService'
export { getMenuItems, getMenuItemById, mapMenuItem } from './menuService'
export {
  getCartItems,
  addCartItem,
  updateCartItemQuantity,
  removeCartItem,
  clearCartItems,
  mapCartItem,
} from './cartService'
export {
  getOrders,
  getOrderById,
  createOrder,
  mapOrder,
  mapOrderItem,
  formatOrderDate,
} from './orderService'
