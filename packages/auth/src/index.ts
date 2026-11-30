export { auth, isMockAuth } from './auth'
// Demo accounts, for the dev-only user switcher. Mock mode only.
export { SEED_USERS as DEMO_ACCOUNTS } from './mock/seedUsers'
export type { AuthStore } from './authStore'
export { AuthError, type AuthClient, type SignInOptions } from './types'
export { useAuth } from './useAuth'
export { apiFetch, apiJson, type SBResponse } from './apiFetch'
