import { useContext } from 'react'
import { ManagerContext } from './managerContextObject'

/**
 * Access the in-memory Manager operations state and mutation actions.
 */
export function useManager() {
  const context = useContext(ManagerContext)
  if (!context) {
    throw new Error('useManager must be used within a ManagerProvider')
  }
  return context
}
