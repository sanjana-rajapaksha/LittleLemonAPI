import apiClient from './apiClient'

export const normalizeUser = (rawUser) => {
  if (!rawUser) return null

  const groups = Array.isArray(rawUser.groups) ? rawUser.groups : []
  const isSuperuser = Boolean(rawUser.is_superuser)
  const isManager = isSuperuser || groups.includes('Manager')
  const isDeliveryCrew = groups.includes('Delivery Crew')
  const firstName = String(rawUser.first_name || '').trim()
  const lastName = String(rawUser.last_name || '').trim()
  const fullName = [firstName, lastName].filter(Boolean).join(' ')
  const displayName = fullName || rawUser.username || 'Account'

  const roles = ['customer']
  if (isManager) roles.push('manager')
  if (isDeliveryCrew) roles.push('delivery_crew')

  const primaryRole = isManager
    ? 'manager'
    : isDeliveryCrew
      ? 'delivery_crew'
      : 'customer'

  const roleLabel = isSuperuser
    ? 'Administrator'
    : isManager
      ? 'Restaurant Manager'
      : isDeliveryCrew
        ? 'Delivery Crew'
        : 'Customer'

  return {
    id: rawUser.id,
    username: rawUser.username,
    email: rawUser.email || '',
    firstName,
    lastName,
    fullName,
    displayName,
    isSuperuser,
    groups,
    roles,
    isManager,
    isDeliveryCrew,
    primaryRole,
    roleLabel,
  }
}

export const getDefaultRouteForUser = (user) => {
  if (!user) return '/'
  if (user.isManager && !user.isDeliveryCrew) return '/manager'
  if (user.isDeliveryCrew && !user.isManager) return '/delivery'
  return '/'
}

export const loginRequest = async (username, password) => {
  const response = await apiClient.post('/token/login/', {
    username,
    password,
  })

  return response.data
}

export const registerRequest = async ({
  username,
  email,
  password,
  firstName = '',
  lastName = '',
}) => {
  const response = await apiClient.post('/users/', {
    username,
    email,
    password,
    first_name: firstName,
    last_name: lastName,
  })

  return response.data
}

export const fetchCurrentUser = async (tokenOverride) => {
  const config = tokenOverride
    ? { headers: { Authorization: `Token ${tokenOverride}` } }
    : undefined

  const response = await apiClient.get('/users/me/', config)
  return normalizeUser(response.data)
}

export const updateCurrentUserRequest = async ({
  firstName,
  lastName,
  email,
}) => {
  const payload = {}
  if (firstName !== undefined) payload.first_name = firstName
  if (lastName !== undefined) payload.last_name = lastName
  if (email !== undefined) payload.email = email

  const response = await apiClient.patch('/users/me/', payload)
  return normalizeUser(response.data)
}

export const logoutRequest = async () => {
  await apiClient.post('/token/logout/')
}

// Keep `login` alias for backwards compatibility with existing imports
export const login = loginRequest
