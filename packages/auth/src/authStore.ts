import type { AuthUser, UserRole } from '@smartbite/types'
import type { AuthClient, SignInOptions } from './types'

/**
 * Holds the signed-in user for the whole app. The router reads it in beforeLoad,
 * React reads it through useAuth(). Shared as a singleton, so remotes see the same user.
 */
export function createAuthStore(client: AuthClient) {
  let user: AuthUser | null = null
  const listeners = new Set<() => void>()

  const setUser = (next: AuthUser | null) => {
    user = next
    listeners.forEach((listener) => listener())
  }

  return {
    getUser: () => user,

    /** True when the user holds at least one of `roles`. No roles given means "any signed-in user". */
    hasRole: (...roles: UserRole[]) =>
      user !== null && (roles.length === 0 || roles.some((role) => user!.roles.includes(role))),

    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },

    /** Call once before the app renders */
    async init() {
      setUser(await client.getCurrentUser())
    },

    /** Sends the user to the identity provider. Redirects, so nothing after this runs. */
    signIn(options?: SignInOptions) {
      return client.signIn(options)
    },

    /** Finishes sign-in on the callback route. */
    async completeSignIn() {
      const result = await client.completeSignIn()
      setUser(result.user)
      return result
    },

    getAccessToken() {
      return client.getAccessToken()
    },

    async signOut() {
      await client.signOut()
      setUser(null)
    },
  }
}

export type AuthStore = ReturnType<typeof createAuthStore>
