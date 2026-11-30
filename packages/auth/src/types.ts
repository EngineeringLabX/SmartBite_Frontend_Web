import type { AuthUser } from '@smartbite/types'

export type SignInOptions = {
  /** In-app path to return to after signing in. Validated by the caller before use. */
  returnTo?: string

  /**
   * Email to pre-fill on the provider's sign-in page (the OIDC `login_hint`).
   * In mock mode this selects which demo account to sign in as.
   */
  loginHint?: string
}

/**
 * What any auth backend must provide. The app only talks to this interface, so the mock can be
 * swapped for the real OpenID Connect client without touching pages.
 *
 * There is deliberately no `login(email, password)`. The password is typed on the identity
 * provider's own page and we never see it. That is what makes social sign-in, MFA and passkeys
 * possible, and what keeps the eventual move to Entra External ID a configuration change.
 */
export interface AuthClient {
  /** Restores the signed-in user on page load, or null if nobody is signed in. */
  getCurrentUser(): Promise<AuthUser | null>

  /**
   * Starts sign-in. In the real client this redirects the browser away, so the promise never
   * resolves normally — do not put code after awaiting it.
   */
  signIn(options?: SignInOptions): Promise<void>

  /** Finishes sign-in on the callback route, exchanging the authorization code for tokens. */
  completeSignIn(): Promise<{ user: AuthUser; returnTo?: string }>

  /** The current access token, for `Authorization: Bearer`. Null when signed out. */
  getAccessToken(): Promise<string | null>

  signOut(): Promise<void>
}

/** Expected failures, safe to show to the user. */
export class AuthError extends Error {
  name = 'AuthError'
}
