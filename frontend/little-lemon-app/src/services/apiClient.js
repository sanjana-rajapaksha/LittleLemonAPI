import axios from 'axios'

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8001/api'

export const BACKEND_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '')

const AUTH_TOKEN_STORAGE_KEY = 'little_lemon_auth_token'

export const getStoredToken = () => {
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export const setStoredToken = (token) => {
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token)
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    }
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export const clearStoredToken = () => {
  try {
    window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

apiClient.interceptors.request.use((config) => {
  const url = String(config.url || '')
  const method = String(config.method || 'get').toLowerCase()

  const isPublicAuthMutation =
    method === 'post' &&
    (url.endsWith('/token/login/') || url === '/users/' || url === 'users/')

  if (!isPublicAuthMutation && !config.headers?.Authorization) {
    const token = getStoredToken()
    if (token) {
      config.headers = config.headers || {}
      config.headers.Authorization = `Token ${token}`
    }
  }

  return config
})

export default apiClient
