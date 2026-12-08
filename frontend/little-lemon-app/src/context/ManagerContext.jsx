import { useCallback, useMemo, useRef, useState } from 'react'
import {
  DELIVERY_CREW_MEMBERS,
  MANAGER_ORDERS,
  MENU_ITEMS,
  USER_ROLES,
  USERS_LIST,
} from '../data'
import { ManagerContext } from './managerContextObject'

const ROLE_VARIANT_MAP = {
  manager: 'primary',
  delivery_crew: 'secondary',
  customer: 'muted',
}

function createSlug(title) {
  return String(title || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function getRoleMeta(roleKey) {
  const matchedRole = USER_ROLES.find((role) => role.id === roleKey)
  const resolvedKey = matchedRole ? matchedRole.id : 'customer'
  return {
    roleKey: resolvedKey,
    role: matchedRole ? matchedRole.label : 'Customer',
    roleVariant: ROLE_VARIANT_MAP[resolvedKey] || 'muted',
  }
}

function getCrewAvailability(activeCount) {
  if (activeCount <= 0) {
    return { availabilityLabel: 'Available', availabilityVariant: 'success' }
  }
  if (activeCount >= 3) {
    return { availabilityLabel: 'Busy', availabilityVariant: 'warning' }
  }
  return { availabilityLabel: 'On Route', availabilityVariant: 'info' }
}

function createInitialManagerState() {
  return {
    menuItems: MENU_ITEMS.map((item) => ({
      ...item,
      addons: (item.addons || []).map((addon) => ({ ...addon })),
    })),
    managerOrders: MANAGER_ORDERS.map((order) => ({ ...order })),
    crewMembers: DELIVERY_CREW_MEMBERS.map((member) => ({ ...member })),
    users: USERS_LIST.map((user) => ({ ...user })),
  }
}

/**
 * In-memory Manager operations provider seeded from static mock data.
 * Holds menu catalog, live dispatch queue, delivery crew roster, and staff/customer users
 * without browser storage or backend persistence (Phase 5 integration ready).
 */
export function ManagerProvider({ children }) {
  const [state, setState] = useState(createInitialManagerState)
  const nextMenuIdRef = useRef(
    MENU_ITEMS.reduce((maxId, item) => Math.max(maxId, Number(item.id) || 0), 0) + 1
  )
  const nextUserIdRef = useRef(
    USERS_LIST.reduce((maxId, user) => Math.max(maxId, Number(user.id) || 0), 0) + 1
  )

  const addMenuItem = useCallback((itemData) => {
    const nextId = nextMenuIdRef.current
    nextMenuIdRef.current += 1

    const available = itemData.available !== undefined ? Boolean(itemData.available) : true
    const title = String(itemData.title || '').trim()
    const slug = itemData.slug || createSlug(title) || `dish-${nextId}`

    const createdItem = {
      ...itemData,
      id: nextId,
      slug,
      title,
      price: Number(itemData.price) || 0,
      featured: Boolean(itemData.featured),
      available,
      stockStatus: itemData.stockStatus || (available ? 'In Stock' : 'Out of Stock'),
      addons: Array.isArray(itemData.addons)
        ? itemData.addons.map((addon) => ({ ...addon }))
        : [],
    }

    setState((prev) => ({
      ...prev,
      menuItems: [createdItem, ...prev.menuItems],
    }))

    return createdItem
  }, [])

  const updateMenuItem = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) => {
        if (String(item.id) !== String(id) && item.slug !== id) {
          return item
        }

        const nextAvailable =
          updates.available !== undefined ? Boolean(updates.available) : item.available
        const nextStockStatus =
          updates.stockStatus !== undefined
            ? updates.stockStatus
            : updates.available !== undefined
              ? nextAvailable
                ? 'In Stock'
                : 'Out of Stock'
              : item.stockStatus

        return {
          ...item,
          ...updates,
          price: updates.price !== undefined ? Number(updates.price) || 0 : item.price,
          available: nextAvailable,
          stockStatus: nextStockStatus,
          addons: Array.isArray(updates.addons)
            ? updates.addons.map((addon) => ({ ...addon }))
            : item.addons,
        }
      }),
    }))
  }, [])

  const assignCrewToOrder = useCallback((orderId, crewId) => {
    setState((prev) => {
      const targetOrder = prev.managerOrders.find(
        (order) => String(order.id) === String(orderId) || order.orderCode === orderId
      )
      if (!targetOrder) {
        return prev
      }

      const targetCrew =
        crewId !== null && crewId !== undefined && crewId !== ''
          ? prev.crewMembers.find(
              (member) => String(member.id) === String(crewId) || member.name === crewId
            ) || null
          : null

      if (crewId && !targetCrew) {
        return prev
      }

      const nextCrewName = targetCrew ? targetCrew.name : null
      const previousCrewName = targetOrder.crewName || null

      if (previousCrewName === nextCrewName) {
        return prev
      }

      const nextOrders = prev.managerOrders.map((order) => {
        if (order.id !== targetOrder.id) {
          return order
        }
        return {
          ...order,
          crewName: nextCrewName,
          dispatchStatus: nextCrewName ? `Assigned to ${nextCrewName}` : 'Unassigned',
        }
      })

      const nextCrewMembers = prev.crewMembers.map((member) => {
        let delta = 0
        if (previousCrewName && member.name === previousCrewName) {
          delta -= 1
        }
        if (targetCrew && member.id === targetCrew.id) {
          delta += 1
        }
        if (delta === 0) {
          return member
        }

        const nextActiveCount = Math.max(0, (Number(member.activeCount) || 0) + delta)
        const { availabilityLabel, availabilityVariant } = getCrewAvailability(nextActiveCount)

        return {
          ...member,
          activeCount: nextActiveCount,
          availabilityLabel,
          availabilityVariant,
        }
      })

      return {
        ...prev,
        managerOrders: nextOrders,
        crewMembers: nextCrewMembers,
      }
    })
  }, [])

  const addUser = useCallback((userData) => {
    const nextId = nextUserIdRef.current
    nextUserIdRef.current += 1
    const roleMeta = getRoleMeta(userData.roleKey)

    const createdUser = {
      id: nextId,
      name: String(userData.name || '').trim(),
      email: String(userData.email || '').trim(),
      ...roleMeta,
      status: userData.status || 'Active',
      statusVariant: userData.statusVariant || 'success',
    }

    setState((prev) => ({
      ...prev,
      users: [createdUser, ...prev.users],
    }))

    return createdUser
  }, [])

  const updateUserRole = useCallback((userId, nextRoleKey) => {
    const roleMeta = getRoleMeta(nextRoleKey)

    setState((prev) => ({
      ...prev,
      users: prev.users.map((user) => {
        if (String(user.id) !== String(userId)) {
          return user
        }
        return {
          ...user,
          ...roleMeta,
        }
      }),
    }))
  }, [])

  const value = useMemo(
    () => ({
      menuItems: state.menuItems,
      managerOrders: state.managerOrders,
      crewMembers: state.crewMembers,
      users: state.users,
      addMenuItem,
      updateMenuItem,
      assignCrewToOrder,
      addUser,
      updateUserRole,
    }),
    [state, addMenuItem, updateMenuItem, assignCrewToOrder, addUser, updateUserRole]
  )

  return <ManagerContext.Provider value={value}>{children}</ManagerContext.Provider>
}
