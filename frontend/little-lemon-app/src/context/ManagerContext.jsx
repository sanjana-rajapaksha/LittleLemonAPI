import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  addUserToDeliveryCrewGroup,
  addUserToManagerGroup,
  assignOrderDeliveryCrew as assignOrderDeliveryCrewRequest,
  createCategory as createCategoryRequest,
  createMenuItem as createMenuItemRequest,
  deleteCategory as deleteCategoryRequest,
  deleteMenuItem as deleteMenuItemRequest,
  getCategories,
  getDeliveryCrewMembers,
  getManagerGroupUsers,
  getManagerUsers,
  getMenuItems,
  getOrders,
  mapMenuItem,
  removeUserFromDeliveryCrewGroup,
  removeUserFromManagerGroup,
  updateCategory as updateCategoryRequest,
  updateMenuItem as updateMenuItemRequest,
  updateOrderStatus as updateOrderStatusRequest,
} from '../services'
import { ManagerContext } from './managerContextObject'
import { useAuth } from './useAuth'

function getCrewAvailability(activeCount) {
  if (activeCount <= 0) {
    return { availabilityLabel: 'Available', availabilityVariant: 'success' }
  }
  if (activeCount >= 3) {
    return { availabilityLabel: 'Busy', availabilityVariant: 'warning' }
  }
  return { availabilityLabel: 'On Route', availabilityVariant: 'info' }
}

/**
 * Manager operations provider fully backed by Django REST Framework APIs:
 * menu catalog, categories, orders, delivery crew roster/assignment, and user group management.
 */
export function ManagerProvider({ children }) {
  const { isAuthenticated, isInitializing, user } = useAuth()
  const isManagerUser = Boolean(isAuthenticated && user?.isManager)

  const [menuItems, setMenuItems] = useState([])
  const [categories, setCategories] = useState([])
  const [isMenuLoading, setIsMenuLoading] = useState(false)
  const [menuError, setMenuError] = useState('')

  const [managerOrders, setManagerOrders] = useState([])
  const [isOrdersLoading, setIsOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')

  const [rawCrewMembers, setRawCrewMembers] = useState([])
  const [isCrewLoading, setIsCrewLoading] = useState(false)
  const [crewError, setCrewError] = useState('')

  const [users, setUsers] = useState([])
  const [managerGroupUsers, setManagerGroupUsers] = useState([])
  const [isUsersLoading, setIsUsersLoading] = useState(false)
  const [usersError, setUsersError] = useState('')

  const refreshMenu = useCallback(async () => {
    if (!isManagerUser) {
      return { menuItems: [], categories: [] }
    }

    setIsMenuLoading(true)
    setMenuError('')
    try {
      const [fetchedCategories, fetchedMenuItems] = await Promise.all([
        getCategories(),
        getMenuItems(),
      ])
      const mappedItems = fetchedMenuItems.map(mapMenuItem)
      setCategories(fetchedCategories)
      setMenuItems(mappedItems)
      return { menuItems: mappedItems, categories: fetchedCategories }
    } catch (err) {
      console.error('Error loading manager menu data:', err)
      setMenuError('Unable to load menu items right now. Please try again.')
      return { menuItems: [], categories: [] }
    } finally {
      setIsMenuLoading(false)
    }
  }, [isManagerUser])

  const refreshOrders = useCallback(async () => {
    if (!isManagerUser) {
      return []
    }

    setIsOrdersLoading(true)
    setOrdersError('')
    try {
      const fetchedOrders = await getOrders()
      setManagerOrders(fetchedOrders)
      return fetchedOrders
    } catch (err) {
      console.error('Error loading manager orders:', err)
      setOrdersError('Unable to load orders right now. Please try again.')
      return []
    } finally {
      setIsOrdersLoading(false)
    }
  }, [isManagerUser])

  const refreshCrew = useCallback(async () => {
    if (!isManagerUser) {
      return []
    }

    setIsCrewLoading(true)
    setCrewError('')
    try {
      const fetchedCrew = await getDeliveryCrewMembers()
      setRawCrewMembers(fetchedCrew)
      return fetchedCrew
    } catch (err) {
      console.error('Error loading delivery crew members:', err)
      setCrewError('Unable to load delivery crew right now. Please try again.')
      return []
    } finally {
      setIsCrewLoading(false)
    }
  }, [isManagerUser])

  const refreshUsers = useCallback(async () => {
    if (!isManagerUser) {
      return { users: [], managerGroupUsers: [] }
    }

    setIsUsersLoading(true)
    setUsersError('')
    try {
      const [fetchedUsers, fetchedManagers] = await Promise.all([
        getManagerUsers(),
        getManagerGroupUsers(),
      ])
      setUsers(fetchedUsers)
      setManagerGroupUsers(fetchedManagers)
      return { users: fetchedUsers, managerGroupUsers: fetchedManagers }
    } catch (err) {
      console.error('Error loading manager users:', err)
      setUsersError('Unable to load user groups right now. Please try again.')
      return { users: [], managerGroupUsers: [] }
    } finally {
      setIsUsersLoading(false)
    }
  }, [isManagerUser])

  useEffect(() => {
    if (isInitializing || !isManagerUser) {
      return
    }

    let isMounted = true

    const loadInitialData = async () => {
      setIsMenuLoading(true)
      setIsOrdersLoading(true)
      setIsCrewLoading(true)
      setIsUsersLoading(true)
      setMenuError('')
      setOrdersError('')
      setCrewError('')
      setUsersError('')

      const [menuResult, ordersResult, crewResult, usersResult] =
        await Promise.allSettled([
          Promise.all([getCategories(), getMenuItems()]),
          getOrders(),
          getDeliveryCrewMembers(),
          Promise.all([getManagerUsers(), getManagerGroupUsers()]),
        ])

      if (!isMounted) return

      if (menuResult.status === 'fulfilled') {
        const [fetchedCategories, fetchedMenuItems] = menuResult.value
        setCategories(fetchedCategories)
        setMenuItems(fetchedMenuItems.map(mapMenuItem))
      } else {
        console.error('Error loading manager menu data:', menuResult.reason)
        setMenuError('Unable to load menu items right now. Please try again.')
      }
      setIsMenuLoading(false)

      if (ordersResult.status === 'fulfilled') {
        setManagerOrders(ordersResult.value)
      } else {
        console.error('Error loading manager orders:', ordersResult.reason)
        setOrdersError('Unable to load orders right now. Please try again.')
      }
      setIsOrdersLoading(false)

      if (crewResult.status === 'fulfilled') {
        setRawCrewMembers(crewResult.value)
      } else {
        console.error('Error loading delivery crew members:', crewResult.reason)
        setCrewError('Unable to load delivery crew right now. Please try again.')
      }
      setIsCrewLoading(false)

      if (usersResult.status === 'fulfilled') {
        const [fetchedUsers, fetchedManagers] = usersResult.value
        setUsers(fetchedUsers)
        setManagerGroupUsers(fetchedManagers)
      } else {
        console.error('Error loading manager users:', usersResult.reason)
        setUsersError('Unable to load user groups right now. Please try again.')
      }
      setIsUsersLoading(false)
    }

    loadInitialData()

    return () => {
      isMounted = false
    }
  }, [isInitializing, isManagerUser, user?.id])

  const addMenuItem = useCallback(async (itemData) => {
    const createdItem = await createMenuItemRequest(itemData)
    setMenuItems((prev) => [
      createdItem,
      ...prev.filter((item) => String(item.id) !== String(createdItem.id)),
    ])
    return createdItem
  }, [])

  const updateMenuItem = useCallback(async (id, updates) => {
    const updatedItem = await updateMenuItemRequest(id, updates)
    setMenuItems((prev) => {
      const exists = prev.some((item) => String(item.id) === String(updatedItem.id))
      if (!exists) {
        return [updatedItem, ...prev]
      }
      return prev.map((item) =>
        String(item.id) === String(updatedItem.id) ? updatedItem : item
      )
    })
    return updatedItem
  }, [])

  const deleteMenuItem = useCallback(async (id) => {
    await deleteMenuItemRequest(id)
    setMenuItems((prev) => prev.filter((item) => String(item.id) !== String(id)))
  }, [])

  const addCategory = useCallback(
    async (categoryData) => {
      const created = await createCategoryRequest(categoryData)
      await refreshMenu()
      return created
    },
    [refreshMenu]
  )

  const updateCategory = useCallback(
    async (id, updates) => {
      const updated = await updateCategoryRequest(id, updates)
      await refreshMenu()
      return updated
    },
    [refreshMenu]
  )

  const deleteCategory = useCallback(
    async (id) => {
      await deleteCategoryRequest(id)
      await refreshMenu()
    },
    [refreshMenu]
  )

  const updateOrderStatus = useCallback(
    async (orderId, delivered) => {
      const updatedOrder = await updateOrderStatusRequest(orderId, delivered)
      setManagerOrders((prev) =>
        prev.map((order) =>
          String(order.id) === String(updatedOrder.id) ? updatedOrder : order
        )
      )
      await refreshOrders()
      return updatedOrder
    },
    [refreshOrders]
  )

  const assignCrewToOrder = useCallback(
    async (orderId, crewId) => {
      const updatedOrder = await assignOrderDeliveryCrewRequest(orderId, crewId)
      setManagerOrders((prev) =>
        prev.map((order) =>
          String(order.id) === String(updatedOrder.id) ? updatedOrder : order
        )
      )
      await Promise.all([refreshOrders(), refreshCrew()])
      return updatedOrder
    },
    [refreshOrders, refreshCrew]
  )

  const addUserToGroup = useCallback(
    async (username, groupKey) => {
      const response =
        groupKey === 'manager'
          ? await addUserToManagerGroup(username)
          : await addUserToDeliveryCrewGroup(username)
      await Promise.all([refreshUsers(), refreshCrew()])
      return response
    },
    [refreshUsers, refreshCrew]
  )

  const removeUserFromGroup = useCallback(
    async (username, groupKey) => {
      const response =
        groupKey === 'manager'
          ? await removeUserFromManagerGroup(username)
          : await removeUserFromDeliveryCrewGroup(username)
      await Promise.all([refreshUsers(), refreshCrew()])
      return response
    },
    [refreshUsers, refreshCrew]
  )

  const visibleMenuItems = useMemo(
    () => (isManagerUser ? menuItems : []),
    [isManagerUser, menuItems]
  )

  const visibleCategories = useMemo(
    () => (isManagerUser ? categories : []),
    [isManagerUser, categories]
  )

  const visibleManagerOrders = useMemo(
    () => (isManagerUser ? managerOrders : []),
    [isManagerUser, managerOrders]
  )

  const visibleUsers = useMemo(
    () => (isManagerUser ? users : []),
    [isManagerUser, users]
  )

  const visibleManagerGroupUsers = useMemo(
    () => (isManagerUser ? managerGroupUsers : []),
    [isManagerUser, managerGroupUsers]
  )

  const crewMembers = useMemo(() => {
    if (!isManagerUser) return []

    return rawCrewMembers.map((member) => {
      const activeCount = visibleManagerOrders.filter(
        (order) =>
          !order.rawStatus &&
          order.deliveryCrewId !== null &&
          String(order.deliveryCrewId) === String(member.id)
      ).length
      const availability = getCrewAvailability(activeCount)

      return {
        ...member,
        activeCount,
        ...availability,
      }
    })
  }, [isManagerUser, rawCrewMembers, visibleManagerOrders])

  const value = useMemo(
    () => ({
      menuItems: visibleMenuItems,
      categories: visibleCategories,
      isMenuLoading: isManagerUser ? isMenuLoading : false,
      menuError: isManagerUser ? menuError : '',
      refreshMenu,
      managerOrders: visibleManagerOrders,
      isOrdersLoading: isManagerUser ? isOrdersLoading : false,
      ordersError: isManagerUser ? ordersError : '',
      refreshOrders,
      updateOrderStatus,
      crewMembers,
      isCrewLoading: isManagerUser ? isCrewLoading : false,
      crewError: isManagerUser ? crewError : '',
      refreshCrew,
      users: visibleUsers,
      managerGroupUsers: visibleManagerGroupUsers,
      isUsersLoading: isManagerUser ? isUsersLoading : false,
      usersError: isManagerUser ? usersError : '',
      refreshUsers,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addCategory,
      updateCategory,
      deleteCategory,
      assignCrewToOrder,
      addUserToGroup,
      removeUserFromGroup,
    }),
    [
      visibleMenuItems,
      visibleCategories,
      isManagerUser,
      isMenuLoading,
      menuError,
      refreshMenu,
      visibleManagerOrders,
      isOrdersLoading,
      ordersError,
      refreshOrders,
      updateOrderStatus,
      crewMembers,
      isCrewLoading,
      crewError,
      refreshCrew,
      visibleUsers,
      visibleManagerGroupUsers,
      isUsersLoading,
      usersError,
      refreshUsers,
      addMenuItem,
      updateMenuItem,
      deleteMenuItem,
      addCategory,
      updateCategory,
      deleteCategory,
      assignCrewToOrder,
      addUserToGroup,
      removeUserFromGroup,
    ]
  )

  return <ManagerContext.Provider value={value}>{children}</ManagerContext.Provider>
}
