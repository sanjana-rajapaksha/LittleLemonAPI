import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  loginRequest,
  logoutRequest,
  registerRequest,
  setStoredToken,
  updateCurrentUserRequest,
} from '../services'
import { AuthContext } from './authContextObject'

/**
 * Provides Django Token Authentication state, current user profile & roles,
 * login/register/logout actions, and initial session restoration on refresh.
 */
export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken())
  const [user, setUser] = useState(null)
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()))

  useEffect(() => {
    let isMounted = true

    const restoreSession = async () => {
      const storedToken = getStoredToken()
      if (!storedToken) {
        if (isMounted) {
          setToken('')
          setUser(null)
          setIsInitializing(false)
        }
        return
      }

      try {
        const profile = await fetchCurrentUser(storedToken)
        if (!isMounted) return
        setToken(storedToken)
        setUser(profile)
      } catch {
        clearStoredToken()
        if (!isMounted) return
        setToken('')
        setUser(null)
      } finally {
        if (isMounted) {
          setIsInitializing(false)
        }
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  const login = useCallback(async (username, password) => {
    const data = await loginRequest(username, password)
    const authToken = data?.auth_token

    if (!authToken) {
      throw new Error('Authentication token was not returned by the server.')
    }

    setStoredToken(authToken)

    try {
      const profile = await fetchCurrentUser(authToken)
      setToken(authToken)
      setUser(profile)
      return profile
    } catch (error) {
      clearStoredToken()
      setToken('')
      setUser(null)
      throw error
    }
  }, [])

  const register = useCallback(
    async ({ username, email, password, firstName = '', lastName = '' }) => {
      await registerRequest({
        username,
        email,
        password,
        firstName,
        lastName,
      })

      return login(username, password)
    },
    [login]
  )

  const updateUser = useCallback(async (payload) => {
    const updatedUser = await updateCurrentUserRequest(payload)
    setUser(updatedUser)
    return updatedUser
  }, [])

  const logout = useCallback(async () => {
    const activeToken = getStoredToken()

    if (activeToken) {
      try {
        await logoutRequest()
      } catch {
        // Always clear local session even if server token was already invalidated
      }
    }

    clearStoredToken()
    setToken('')
    setUser(null)
  }, [])

  const hasRole = useCallback(
    (allowedRoles) => {
      if (!user) return false
      if (!allowedRoles || allowedRoles.length === 0) return true
      return allowedRoles.some((role) => user.roles.includes(role))
    },
    [user]
  )

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isInitializing,
      login,
      register,
      updateUser,
      logout,
      hasRole,
    }),
    [user, token, isInitializing, login, register, updateUser, logout, hasRole]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
