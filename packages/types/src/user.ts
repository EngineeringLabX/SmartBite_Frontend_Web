/**
 * Roles SmartBite recognises.
 *
 * These strings are a contract with the backend: they must match the RoleName values seeded by
 * SecurityManagement's db/002_Business_Roles.sql, including the hyphen in Home-Chef and the space
 * in Delivery Partner. Roles come from that service's database, never from the access token.
 *
 * SecurityAdmin is not a business role - it governs who may manage roles and users.
 */
export type UserRole =
  | 'Consumer'
  | 'Restaurant'
  | 'Home-Chef'
  | 'Delivery Partner'
  | 'Platform Admin'
  | 'SecurityAdmin'

export const USER_ROLE_VALUES = [
  'Consumer',
  'Restaurant',
  'Home-Chef',
  'Delivery Partner',
  'Platform Admin',
  'SecurityAdmin',
] as const satisfies readonly UserRole[]

/**
 * True for a role name this frontend knows about. The backend's Roles table is editable by an
 * administrator, so it can return names we have no route or UI for; those are ignored rather than
 * being cast into UserRole and breaking lookups.
 */
export const isUserRole = (value: unknown): value is UserRole =>
  typeof value === 'string' && (USER_ROLE_VALUES as readonly string[]).includes(value)

export type AuthUser = {
  /** SecurityManagement's internal Users.UserId, as a string. */
  id: string
  /** The identity provider's subject id: "sub" today, Entra's "oid" later. */
  subjectId: string
  name: string
  email: string
  /** Every role the user holds. A user can hold several, e.g. Restaurant and Consumer. */
  roles: UserRole[]
}
