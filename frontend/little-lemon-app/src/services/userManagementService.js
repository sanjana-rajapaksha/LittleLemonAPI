import apiClient from './apiClient'

export const mapManagedUser = (apiUser) => {
  const firstName = String(apiUser?.first_name || '').trim()
  const lastName = String(apiUser?.last_name || '').trim()
  const fullName = [firstName, lastName].filter(Boolean).join(' ')
  const username = apiUser?.username || ''
  const groups = Array.isArray(apiUser?.groups) ? apiUser.groups : []
  const isManager = groups.includes('Manager')
  const isDeliveryCrew = groups.includes('Delivery Crew')
  const isActive = apiUser?.is_active !== false

  const roleKey = isManager
    ? 'manager'
    : isDeliveryCrew
      ? 'delivery_crew'
      : 'customer'

  const role = isManager
    ? 'Manager'
    : isDeliveryCrew
      ? 'Delivery Crew'
      : 'Customer'

  const roleVariant = isManager
    ? 'primary'
    : isDeliveryCrew
      ? 'secondary'
      : 'muted'

  return {
    id: apiUser.id,
    username,
    email: apiUser?.email || '',
    firstName,
    lastName,
    name: fullName || username || `User #${apiUser.id}`,
    isActive,
    status: isActive ? 'Active' : 'Inactive',
    statusVariant: isActive ? 'success' : 'muted',
    groups,
    isManager,
    isDeliveryCrew,
    roleKey,
    role,
    roleVariant,
  }
}

export const getManagerUsers = async () => {
  const allUsers = []
  let nextUrl = '/manager/users/'

  while (nextUrl) {
    const response = await apiClient.get(nextUrl)
    const data = response.data
    const pageUsers = Array.isArray(data) ? data : data?.results || []
    allUsers.push(...pageUsers)
    nextUrl = Array.isArray(data) ? null : data?.next || null
  }

  return allUsers.map(mapManagedUser)
}

export const getManagerGroupUsers = async () => {
  const response = await apiClient.get('/groups/manager/users')
  const data = response.data
  const rawList = Array.isArray(data) ? data : data?.results || []
  return rawList.map((user) =>
    mapManagedUser({ ...user, groups: ['Manager'] })
  )
}

export const addUserToManagerGroup = async (username) => {
  const response = await apiClient.post('/groups/manager/users', { username })
  return response.data
}

export const removeUserFromManagerGroup = async (username) => {
  const response = await apiClient.delete('/groups/manager/users', {
    data: { username },
  })
  return response.data
}

export const addUserToDeliveryCrewGroup = async (username) => {
  const response = await apiClient.post('/groups/delivery-crew/users', {
    username,
  })
  return response.data
}

export const removeUserFromDeliveryCrewGroup = async (username) => {
  const response = await apiClient.delete('/groups/delivery-crew/users', {
    data: { username },
  })
  return response.data
}
