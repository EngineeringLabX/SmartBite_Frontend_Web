import { isUserRole, type AuthUser, type UserRole } from '@smartbite/types'
import { User, UserManager, WebStorageStateStore } from 'oidc-client-ts'
import { AuthError, type AuthClient, type SignInOptions } from '../types'

export type OidcConfig = {
  /** Issuer base URL, e.g. https://localhost:5001/ — discovery and JWKS are read from here. */
  authority: string
  clientId: string
  /** Scope the API requires, plus the OIDC basics. */
  scope: string
  /** SecurityManagement base URL, which tells us who the user is and what roles they hold. */
  securityApiUrl: string
}

/** Shape of SBResponse<UserDto> from SecurityManagement's api/User/Me. */
type MeResponse = {
  isSuccess: boolean
  message?: string | null
  data?: {
    userId: number
    externalSubjectId: string
    email: string
    displayName: string
    isActive: boolean
    roles: string[]
  } | null
}

const RETURN_TO_KEY = 'smartbite.auth.returnTo'

/**
 * Authorization Code + PKCE against an OpenID Connect provider.
 *
 * Two steps, deliberately: the provider says *who* the user is, then SecurityManagement says what
 * they may *do*. Roles are never read from the access token — it does not carry any — so an
 * administrator changing a role takes effect on the next request rather than the next login.
 */
export class OidcAuthClient implements AuthClient {
  private readonly manager: UserManager
  private readonly config: OidcConfig

  // Fields are declared and assigned separately, rather than as constructor parameter properties,
  // because this project builds with `erasableSyntaxOnly`.
  constructor(config: OidcConfig) {
    this.config = config

    this.manager = new UserManager({
      authority: config.authority,
      client_id: config.clientId,
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/`,
      response_type: 'code', // PKCE is applied automatically for this response type
      scope: config.scope,

      // Renew in the background so a long session does not bounce the user to the login page.
      automaticSilentRenew: true,

      // sessionStorage, not localStorage: the session ends with the tab, which limits the window
      // in which a stolen token is useful. Still readable by XSS — see the README on moving the
      // tokens behind a backend-for-frontend before go-live.
      userStore: new WebStorageStateStore({ store: window.sessionStorage }),
    })
  }

  async getCurrentUser(): Promise<AuthUser | null> {
    const user = await this.manager.getUser()
    if (!user || user.expired) return null

    try {
      return await this.loadProfile(user)
    } catch {
      // The token is valid but we could not establish who they are here. Treat as signed out
      // rather than leaving the app in a half-signed-in state.
      await this.manager.removeUser()
      return null
    }
  }

  async signIn(options: SignInOptions = {}): Promise<void> {
    if (options.returnTo) {
      sessionStorage.setItem(RETURN_TO_KEY, options.returnTo)
    } else {
      sessionStorage.removeItem(RETURN_TO_KEY)
    }

    // Redirects the browser. Nothing after this runs.
    await this.manager.signinRedirect(
      options.loginHint ? { login_hint: options.loginHint } : undefined,
    )
  }

  async completeSignIn(): Promise<{ user: AuthUser; returnTo?: string }> {
    let oidcUser: User
    try {
      oidcUser = await this.manager.signinCallback(window.location.href) as User
    } catch (err) {
      throw new AuthError(
        err instanceof Error && err.message
          ? `Sign-in could not be completed: ${err.message}`
          : 'Sign-in could not be completed.',
      )
    }

    if (!oidcUser) {
      throw new AuthError('Sign-in could not be completed.')
    }

    const user = await this.loadProfile(oidcUser)
    const returnTo = sessionStorage.getItem(RETURN_TO_KEY) ?? undefined
    sessionStorage.removeItem(RETURN_TO_KEY)

    return { user, returnTo }
  }

  async getAccessToken(): Promise<string | null> {
    const user = await this.manager.getUser()
    return user && !user.expired ? user.access_token : null
  }

  async signOut(): Promise<void> {
    sessionStorage.removeItem(RETURN_TO_KEY)
    try {
      // Clears the provider's session too, so the next sign-in really asks for credentials.
      await this.manager.signoutRedirect()
    } catch {
      // Provider unreachable, or no end-session endpoint: at least drop the local tokens.
      await this.manager.removeUser()
    }
  }

  /** Asks SecurityManagement who this subject is and what roles they hold. */
  private async loadProfile(oidcUser: User): Promise<AuthUser> {
    const base = this.config.securityApiUrl.replace(/\/$/, '')

    const response = await fetch(`${base}/api/User/Me`, {
      headers: {
        Authorization: `Bearer ${oidcUser.access_token}`,
        Accept: 'application/json',
      },
    })

    if (response.status === 401) {
      throw new AuthError('Your session is no longer valid. Please sign in again.')
    }

    if (response.status === 403) {
      throw new AuthError('This account does not have access to SmartBite. Contact an administrator.')
    }

    if (!response.ok) {
      throw new AuthError(`Could not load your profile (HTTP ${response.status}).`)
    }

    const body = (await response.json()) as MeResponse
    if (!body.isSuccess || !body.data) {
      throw new AuthError(body.message ?? 'Could not load your profile.')
    }

    const { userId, externalSubjectId, email, displayName, roles } = body.data

    return {
      id: String(userId),
      subjectId: externalSubjectId,
      // Fall back to the token's name claim, then the email, so the UI always has something.
      name: displayName || (oidcUser.profile.name ?? '') || email,
      email,
      // An administrator can add roles this build has never heard of; ignore those rather than
      // casting them into UserRole and breaking role lookups.
      roles: roles.filter(isUserRole) as UserRole[],
    }
  }
}
