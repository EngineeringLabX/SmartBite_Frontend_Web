import type { AuthUser } from '@smartbite/types'
import { AuthError, type AuthClient, type SignInOptions } from '../types'
import { SEED_USERS } from './seedUsers'

/*
 * MOCK ONLY — for working on the UI without running the backend (VITE_AUTH_MODE=mock).
 *
 * It does not check passwords, because the real flow never shows us one: sign-in happens on the
 * identity provider's page. Here, "signing in" just picks a demo account and remembers it in
 * sessionStorage. The access token is a placeholder string and will be rejected by any real API.
 */

const SESSION_KEY = 'smartbite.mock.session'
const RETURN_TO_KEY = 'smartbite.auth.returnTo'

/** Which demo account `signIn()` picks when nothing else is specified. */
const DEFAULT_ACCOUNT = SEED_USERS[0]

const delay = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms))

const findByEmail = (email: string) =>
  SEED_USERS.find((u) => u.email.toLowerCase() === email.trim().toLowerCase())

export class MockAuthClient implements AuthClient {
  async getCurrentUser(): Promise<AuthUser | null> {
    const email = sessionStorage.getItem(SESSION_KEY)
    return email ? findByEmail(email) ?? null : null
  }

  /**
   * Signs in as a demo account, chosen by `loginHint`. Unlike the real client this does not
   * redirect, so code after awaiting it does run — the callback route is unused in mock mode.
   */
  async signIn(options: SignInOptions = {}): Promise<void> {
    await delay()

    const account = options.loginHint ? findByEmail(options.loginHint) : DEFAULT_ACCOUNT
    if (!account) {
      throw new AuthError(`No demo account for '${options.loginHint}'.`)
    }

    sessionStorage.setItem(SESSION_KEY, account.email)

    if (options.returnTo) {
      sessionStorage.setItem(RETURN_TO_KEY, options.returnTo)
    } else {
      sessionStorage.removeItem(RETURN_TO_KEY)
    }
  }

  async completeSignIn(): Promise<{ user: AuthUser; returnTo?: string }> {
    const user = await this.getCurrentUser()
    if (!user) {
      throw new AuthError('Nobody is signed in.')
    }

    const returnTo = sessionStorage.getItem(RETURN_TO_KEY) ?? undefined
    sessionStorage.removeItem(RETURN_TO_KEY)
    return { user, returnTo }
  }

  async getAccessToken(): Promise<string | null> {
    return sessionStorage.getItem(SESSION_KEY) ? 'mock-access-token' : null
  }

  async signOut(): Promise<void> {
    await delay(100)
    sessionStorage.removeItem(SESSION_KEY)
    sessionStorage.removeItem(RETURN_TO_KEY)
  }
}
