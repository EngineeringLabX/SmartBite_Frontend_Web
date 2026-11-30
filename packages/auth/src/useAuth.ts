import { useSyncExternalStore } from 'react'
import { auth } from './auth'

/** The signed-in user (re-renders on sign-in/sign-out) plus the auth actions */
export function useAuth() {
  const user = useSyncExternalStore(auth.subscribe, auth.getUser)

  return {
    user,
    isAuthenticated: user !== null,
    hasRole: auth.hasRole,
    signIn: auth.signIn,
    completeSignIn: auth.completeSignIn,
    signOut: auth.signOut,
  }
}
