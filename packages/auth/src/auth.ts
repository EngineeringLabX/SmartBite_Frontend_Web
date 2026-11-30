import { createAuthStore } from './authStore'
import { MockAuthClient } from './mock/mockAuthClient'
import { OidcAuthClient } from './oidc/oidcAuthClient'
import type { AuthClient } from './types'

// The ONE place that picks the auth backend.
//
//   VITE_AUTH_MODE=oidc  real Authorization Code + PKCE against the identity provider (default)
//   VITE_AUTH_MODE=mock  demo accounts in sessionStorage, for UI work with no backend running
//
// Moving from the local POC server to Entra External ID is a change to the VITE_AUTH_* values
// only — no code change here.

/** True when the app is running against demo accounts rather than a real identity provider. */
export const isMockAuth = import.meta.env.VITE_AUTH_MODE === 'mock'

const required = (name: string, value: string | undefined) => {
  if (!value) {
    throw new Error(
      `${name} is not set. Copy apps/shell/.env.example to .env, or set VITE_AUTH_MODE=mock to ` +
        `work without a backend.`,
    )
  }
  return value
}

const createClient = (): AuthClient => {
  if (isMockAuth) return new MockAuthClient()

  return new OidcAuthClient({
    authority: required('VITE_AUTH_AUTHORITY', import.meta.env.VITE_AUTH_AUTHORITY),
    clientId: required('VITE_AUTH_CLIENT_ID', import.meta.env.VITE_AUTH_CLIENT_ID),
    securityApiUrl: required('VITE_SECURITY_API_URL', import.meta.env.VITE_SECURITY_API_URL),
    // offline_access buys a refresh token, so a long session does not bounce to the login page.
    scope:
      import.meta.env.VITE_AUTH_SCOPE ?? 'openid email profile smartbite.api offline_access',
  })
}

export const auth = createAuthStore(createClient())
