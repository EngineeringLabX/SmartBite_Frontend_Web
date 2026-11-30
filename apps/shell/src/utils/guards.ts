import type { AuthStore } from '@smartbite/auth'
import type { AuthUser, UserRole } from '@smartbite/types'
import { redirect, type ParsedLocation } from '@tanstack/react-router'

// Where each kind of user lands after signing in
export const HOME_BY_ROLE = {
  'Platform Admin': '/admin',
  SecurityAdmin: '/admin',
  Restaurant: '/vendor',
  'Home-Chef': '/vendor',
  'Delivery Partner': '/delivery',
  Consumer: '/profile',
} as const satisfies Record<UserRole, string>

/**
 * Which home page wins when a user holds several roles — most privileged first.
 * Someone who is both a Restaurant and a Consumer lands in the vendor portal.
 */
const ROLE_PRECEDENCE = [
  'Platform Admin',
  'SecurityAdmin',
  'Restaurant',
  'Home-Chef',
  'Delivery Partner',
  'Consumer',
] as const satisfies readonly UserRole[]

/** The page this user should land on. Falls back to the public home page. */
export function homeFor(user: AuthUser): string {
  const role = ROLE_PRECEDENCE.find((candidate) => user.roles.includes(candidate))
  return role ? HOME_BY_ROLE[role] : '/'
}

/**
 * Use in a route's beforeLoad. Signed-out users go to /login (and come back afterwards);
 * signed-in users holding none of `roles` go to their own home page.
 */
export function requireRole(auth: AuthStore, location: ParsedLocation, ...roles: UserRole[]) {
  const user = auth.getUser()
  if (!user) {
    throw redirect({ to: '/login', search: { redirect: location.href } })
  }
  if (roles.length > 0 && !roles.some((role) => user.roles.includes(role))) {
    throw redirect({ to: homeFor(user) })
  }
}
