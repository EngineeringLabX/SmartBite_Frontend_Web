import { auth } from './auth'
import { AuthError } from './types'

/**
 * `fetch` with the signed-in user's access token attached.
 *
 * Use this for every call to a SmartBite service, so no page has to know how tokens are stored.
 * It does not retry or redirect — a 401 means the session is gone, and the caller decides whether
 * to send the user to /login.
 */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await auth.getAccessToken()
  if (!token) {
    throw new AuthError('You are not signed in.')
  }

  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${token}`)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')

  return fetch(url, { ...init, headers })
}

/** Shape every SmartBite service wraps its responses in (SBResponse&lt;T&gt;). */
export type SBResponse<T> = {
  isSuccess: boolean
  message?: string | null
  data?: T | null
  statusCode: number
}

/**
 * `apiFetch` plus SBResponse unwrapping. Throws an AuthError carrying the service's own message,
 * which is written to be safe to show to the user.
 */
export async function apiJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await apiFetch(url, init)
  const body = (await response.json().catch(() => null)) as SBResponse<T> | null

  if (!response.ok || !body?.isSuccess) {
    throw new AuthError(body?.message ?? `Request failed (HTTP ${response.status}).`)
  }

  return body.data as T
}
